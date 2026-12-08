const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const api = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/payment-review.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: api });
const now = Date.parse('2026-12-08T10:00:00Z');
const invoice = { id:'invoice', quotation_id:'quote', invoice_number:'TEST', mode:'test', currency:'ZAR', total:'5.00' };
const payment = (values={}) => ({ id:'payment', quotation_id:'quote', mode:'test', provider:'yoco',
  provider_reference:'ch_test', payment_reference:'p_test', bank_reference:null, amount:'3.00', currency:'ZAR',
  status:'paid', created_at:'2026-12-08T09:00:00Z', paid_at:'2026-12-08T09:01:00Z', ...values });
test('mixed sandbox receipts match an invoice without becoming live revenue', () => {
  const payments=[payment(),payment({id:'eft',provider:'eft',amount:'2.00',provider_reference:null,payment_reference:null,bank_reference:'BANK-TEST'})];
  const result=api.reviewPayments(payments,[invoice],'test',now);
  assert.equal(result.grossCents,500); assert.equal(result.needsReview,0);
  assert.equal(api.reviewPayments(payments,[invoice],'live',now).grossCents,0);
});
test('unknown modes and foreign currencies are visible exceptions and excluded from ZAR totals', () => {
  const result=api.reviewPayments([payment({mode:null}),payment({id:'usd',currency:'USD'})],[invoice],'test',now);
  assert.equal(result.rows.length,2); assert.equal(result.grossCents,0); assert.equal(result.needsReview,2);
});
test('pending and failed transactions are not receipts; old pending checkouts require review', () => {
  const result=api.reviewPayments([payment({status:'pending',paid_at:null,created_at:'2026-12-06T09:00:00Z'}),payment({id:'failed',status:'failed'})],[invoice],'test',now);
  assert.equal(result.grossCents,0); assert.equal(result.pending,1);
  assert.ok(result.rows[0].issues.includes('Pending over 24 hours: check provider'));
});
test('duplicate Yoco checkout or transaction references are flagged even across different invoices', () => {
  const result=api.reviewPayments([payment(),payment({id:'duplicate',quotation_id:'other'})],[invoice],'test',now);
  for(const row of result.rows) {
    assert.ok(row.issues.includes('Duplicate checkout reference'));
    assert.ok(row.issues.includes('Duplicate Yoco payment reference'));
  }
  assert.ok(result.rows[0].issues.includes('Invoice receipts exceed total') === false);
  assert.ok(result.rows[1].issues.includes('No invoice matched'));
});
test('invoice overpayments are surfaced instead of being hidden by a zero balance', () => {
  const result=api.reviewPayments([payment({amount:'6.00'})],[invoice],'test',now);
  assert.ok(result.rows[0].issues.includes('Invoice receipts exceed total'));
});
test('invalid amounts and missing evidence cannot produce a clean review', () => {
  for(const amount of ['','NaN','Infinity','-1','0','1.001']) {
    const result=api.reviewPayments([payment({amount,provider_reference:null,payment_reference:null,paid_at:null})],[invoice],'test',now);
    assert.ok(result.rows[0].issues.includes('Invalid payment amount'));
    assert.equal(result.grossCents,0);
    assert.ok(result.rows[0].issues.includes('Missing Yoco payment reference'));
  }
});
test('EFT needs bank evidence and a same-mode invoice', () => {
  const result=api.reviewPayments([payment({provider:'eft',bank_reference:null})],[{...invoice,mode:'live'}],'test',now);
  assert.ok(result.rows[0].issues.includes('Missing bank reference'));
  assert.ok(result.rows[0].issues.includes('No invoice matched'));
});
test('payment review page denies non-admins or failed authorisation before reading ledger data', async () => {
  for(const response of [{data:false,error:null},{data:null,error:{message:'unavailable'}}]) {
    const exports={}; let reads=0;
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/ops/reconciliation/page.tsx','utf8'), {
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX},
    }).outputText,{exports,require:name=>name==='@/utils/supabase/server'?{createClient:async()=>({rpc:async()=>response,from(){reads++;throw Error('unexpected ledger read');}})}:
      name==='next/navigation'?{redirect:path=>{throw Error('redirect:'+path);}}:name==='@/lib/payment-review'?api:name==='@/lib/payment-adjustments'?{}:name.endsWith('.css')?{}:require(name)});
    await assert.rejects(exports.default({searchParams:Promise.resolve({})}),/redirect:\/access-denied/);
    assert.equal(reads,0);
  }
});
