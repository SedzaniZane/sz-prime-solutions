const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {PGlite}=require('@electric-sql/pglite');
const api={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/payment-adjustments.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:api});
test('summary uses latest event rather than counting each status as another refund',()=>{
  const c=[{id:'r',kind:'refund',amount:'2.00'},{id:'d',kind:'dispute',amount:'3.00'},{id:'f',kind:'refund',amount:'1.00'}];
  const events=[{id:1,case_id:'r',status:'requested'},{id:3,case_id:'r',status:'confirmed'},{id:2,case_id:'r',status:'processing'},
    {id:4,case_id:'d',status:'lost'},{id:5,case_id:'f',status:'failed'}];
  const summary=api.adjustmentSummary(c,events);
  assert.equal(summary.confirmedRefundCents,200);assert.equal(summary.reservedRefundCents,0);
  assert.equal(summary.lostDisputeCents,300);assert.equal(summary.disputedCents,0);
  assert.equal(summary.rows[0].history.length,3);
  assert.equal(api.adjustmentTransitions('refund','confirmed').length,0);
});

test('adjustment page and action reject non-admins before reading or writing finance data',async()=>{
  for(const auth of [{data:false,error:null},{data:null,error:{message:'unavailable'}}]) {
    for(const file of ['app/ops/payments/[id]/adjustments/page.tsx','app/ops/payments/[id]/adjustments/actions.ts']) {
      const exports={};const calls=[];
      vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,
        {exports,require:name=>name==='@/utils/supabase/server'?{createClient:async()=>({rpc:async n=>{calls.push(n);return auth;},from:()=>{throw Error('unexpected read');}})}:
          name==='next/navigation'?{redirect:path=>{throw Error('redirect:'+path);},notFound:()=>{throw Error('not-found');}}:
          name==='next/cache'?{revalidatePath:()=>{throw Error('unexpected invalidation');}}:
          name==='@/lib/payment-adjustments'?api:name==='./actions'?{}:name.endsWith('.css')?{}:require(name)});
      if(exports.default) await assert.rejects(exports.default({params:Promise.resolve({id:'receipt'}),searchParams:Promise.resolve({})}),/redirect:\/access-denied/);
      else {
        const form=new FormData();form.set('confirmed','yes');
        await assert.rejects(exports.recordAdjustment('receipt',form),/Admin%20access%20required/);
      }
      assert.deepEqual(calls,['is_admin_staff']);
    }
  }
});

test('real PostgreSQL migration enforces limits, transitions, evidence, isolation and append-only access',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.user',true),'')::uuid$$;
      create function public.is_admin_staff() returns boolean language sql as $$select current_setting('test.admin',true)='yes'$$;
      create table public.payments(id uuid primary key,amount numeric,status text,currency text,metadata jsonb);
      insert into auth.users values('00000000-0000-0000-0000-000000000001');
      insert into public.payments values ('00000000-0000-0000-0000-000000000002',5,'paid','ZAR','{"processing_mode":"test"}'),
        ('00000000-0000-0000-0000-000000000003',3,'pending','ZAR','{"processing_mode":"test"}');
      select set_config('test.user','00000000-0000-0000-0000-000000000001',false);
      select set_config('test.admin','yes',false);`);
    await db.exec(fs.readFileSync('supabase/migrations/202612080002_payment_adjustment_register.sql','utf8'));
    const payment='00000000-0000-0000-0000-000000000002';
    const open=async(ref,amount='2',kind='refund',id=payment)=>
      (await db.query('select public.open_payment_adjustment($1,$2,$3,$4,$5) id',[id,kind,amount,ref,'Cancellation before work'])).rows[0].id;
    const event=(id,status,evidence='provider-reference',note='Evidence verified')=>db.query('select public.record_payment_adjustment_event($1,$2,$3,$4)',[id,status,evidence,note]);
    const refund=await open('CASE-ONE');
    assert.equal(await open('case-one'),refund,'case retries are idempotent');
    await assert.rejects(open('CASE-ONE','3'),/different details/);
    for(const amount of ['-1','0','NaN','Infinity','1.001','6']) await assert.rejects(open('INVALID',amount));
    await assert.rejects(open('PENDING','1','refund','00000000-0000-0000-0000-000000000003'),/paid ZAR/);
    await assert.rejects(open('OVER-LIMIT','4'),/unallocated/);
    await assert.rejects(event(refund,'confirmed'),/transition/);
    await event(refund,'approved');await event(refund,'processing');
    const dispute=await open('DISPUTE-ONE','5','dispute'); // A dispute can arrive while a refund is processing.
    await assert.rejects(open('BLOCKED','1'),/dispute/);
    await event(refund,'confirmed'); // Preserve a genuine late outcome instead of dropping it.
    await event(refund,'confirmed');
    await assert.rejects(event(refund,'confirmed','different'),/different evidence/);
    await assert.rejects(event(refund,'failed'),/transition/);
    await event(dispute,'won');
    const second=await open('PARTIAL-TWO','3');
    await assert.rejects(open('OVER-AGGREGATE','0.01'),/unallocated/);
    await assert.rejects(event(second,'approved',''),/evidence/);
    await event(second,'cancelled');
    const retry=await open('RETRY-THREE','3');await event(retry,'approved');await event(retry,'processing');await event(retry,'failed');
    const lost=await open('LOST-DISPUTE','1','dispute');await event(lost,'lost');
    await assert.rejects(open('LOST-BLOCK','1'),/dispute/);
    const receipt=(await db.query('select amount,status from public.payments where id=$1',[payment])).rows[0];
    assert.equal(Number(receipt.amount),5);assert.equal(receipt.status,'paid');
    await db.exec("set role authenticated; select set_config('test.admin','no',false)");
    assert.equal((await db.query('select * from public.payment_adjustment_cases')).rows.length,0);
    assert.equal((await db.query('select * from public.payment_adjustment_events')).rows.length,0);
    await assert.rejects(open('UNAUTHORISED'),/Admin/);
    await assert.rejects(event(refund,'confirmed'),/Admin/);
    await db.exec("select set_config('test.admin','yes',false)");
    assert.ok((await db.query('select * from public.payment_adjustment_events')).rows.length>0);
    for(const sql of ['delete from public.payment_adjustment_events','update public.payment_adjustment_cases set reason=\'changed\'',
      "insert into public.payment_adjustment_events(case_id,status,evidence_reference,note,recorded_by) values('"+refund+"','failed','abc','abc','00000000-0000-0000-0000-000000000001')"])
      await assert.rejects(db.exec(sql),/permission denied/);
    await db.exec('reset role; set role anon');
    await assert.rejects(open('ANON'),/permission denied/);
    await assert.rejects(db.query('select * from public.payment_adjustment_cases'),/permission denied/);
  } finally { await db.close(); }
});
