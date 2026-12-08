const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {PGlite}=require('@electric-sql/pglite');
function compile(file,requires={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,
  {exports,require:n=>requires[n]??require(n)});return exports;}
test('credit loader sums all pages and fails closed on unreadable credits',async()=>{
  const api=compile('lib/credit-notes.ts',{'next/navigation':{notFound:()=>{throw Error('404')}}});
  const pages=[Array.from({length:500},(_,n)=>({id:String(n),amount:'0.01'})),[{id:'last',amount:'1.00'}]];
  let calls=0;
  const client={from:()=>{const q={select:()=>q,eq:()=>q,order:()=>q,range:async()=>({data:pages[calls++],error:null})};return q;}};
  const summary=await api.loadInvoiceCredits(client,'invoice');assert.equal(summary.credits.length,501);
  assert.equal(summary.creditedCents,600);assert.equal(summary.creditHold,true);
  calls=0;pages[0]=[];assert.equal((await api.loadInvoiceCredits(client,'invoice')).creditHold,false);
  const failure={from:()=>{const q={select:()=>q,eq:()=>q,order:()=>q,range:async()=>({error:{}})};return q;}};
  await assert.rejects(api.loadInvoiceCredits(failure,'invoice'),/collection is unavailable/);
});
test('non-admin credit issuance cannot reach write RPCs',async()=>{
  for(const auth of [{data:false,error:null},{data:null,error:{}}]){
    const calls=[];const api=compile('app/ops/invoices/[id]/credits/actions.ts',{
      'next/navigation':{redirect:p=>{throw Error('redirect:'+p)}},'next/cache':{revalidatePath:()=>{throw Error('unexpected invalidation')}},
      '@/utils/supabase/server':{createClient:async()=>({rpc:async n=>{calls.push(n);return auth;}})}});
    const form=new FormData();form.set('confirmed','yes');form.set('amount','1.00');
    await assert.rejects(api.issueCredit('invoice',form),/Admin%20access%20required/);assert.deepEqual(calls,['is_admin_staff']);
  }
});
test('PostgreSQL enforces immutable credits, cumulative caps, audit atomicity and both collection holds',async()=>{
  const db=new PGlite();try{
    await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
      create table auth.users(id uuid primary key);insert into auth.users values('00000000-0000-0000-0000-000000000001');
      create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
      create function public.is_active_staff() returns boolean language sql as $$select current_setting('test.staff',true)='yes'$$;
      create function public.is_admin_staff() returns boolean language sql as $$select public.is_active_staff() and current_setting('test.admin',true)='yes'$$;
      create table public.quotations(id uuid primary key,service_request_id uuid);
      insert into public.quotations values('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000009');
      create table public.invoices(id uuid primary key,quotation_id uuid,total numeric,mode text,currency text,invoice_number text,customer_name text);
      insert into public.invoices values('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002',5,'test','ZAR','TEST-INVOICE','Original customer');
      create table public.payments(id uuid primary key,quotation_id uuid,provider text,status text);
      create table public.request_events(service_request_id uuid,event_type text,detail jsonb,created_by text);
      create table public.test_delegate_calls(action text);
      create function public.reserve_invoice_checkout(uuid,text) returns uuid language plpgsql security definer as $$begin
        insert into public.test_delegate_calls values('checkout');return $1;end$$;
      create function public.record_invoice_eft(uuid,numeric,text,timestamptz) returns uuid language plpgsql security definer as $$begin
        insert into public.test_delegate_calls values('eft');return $1;end$$;
      select set_config('test.staff','yes',false);select set_config('test.admin','yes',false);`);
    await db.exec(fs.readFileSync('supabase/migrations/202612080004_invoice_credit_notes.sql','utf8'));
    const invoice='00000000-0000-0000-0000-000000000003';
    const issue=async(ref='CREDIT-ONE',amount='1.00',reason='Cancellation before work')=>
      (await db.query('select public.issue_invoice_credit_note($1,$2,$3,$4) id',[invoice,amount,ref,reason])).rows[0].id;
    await db.query('select public.reserve_invoice_checkout($1,$2)',[invoice,'test']);
    await db.query('select public.record_invoice_eft($1,$2,$3,now())',[invoice,1,'BANK-TEST']);
    assert.equal((await db.query('select * from public.test_delegate_calls')).rows.length,2);
    await db.exec("insert into public.payments values('00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000002','yoco','pending')");
    await assert.rejects(issue(),/pending Yoco/);await db.exec("update public.payments set status='voided'");
    for(const amount of ['0','-1','NaN','Infinity','1.001','6'])await assert.rejects(issue('INVALID',amount));
    const first=await issue();assert.equal(await issue('credit-one'),first);
    await assert.rejects(issue('CREDIT-ONE','2'),/different details/);
    await assert.rejects(issue('OVER','4.01'),/remaining invoice/);
    await db.exec("alter table public.request_events add constraint test_audit_failure check(event_type<>'credit_note_issued') not valid");
    await assert.rejects(issue('MUST-ROLLBACK','1'),/test_audit_failure/);
    assert.equal((await db.query('select * from public.invoice_credit_notes')).rows.length,1);
    await db.exec('alter table public.request_events drop constraint test_audit_failure');
    await issue('REST-OF-INVOICE','4');await assert.rejects(issue('OVER-TOTAL','0.01'),/remaining invoice/);
    assert.equal((await db.query('select * from public.request_events')).rows.length,2);
    const row=(await db.query('select * from public.invoice_credit_notes where id=$1',[first])).rows[0];
    assert.equal(row.mode,'test');assert.equal(row.invoice_snapshot.customer_name,'Original customer');assert.match(row.credit_note_number,/^SZC-\d{6}-\d{4,}$/);
    assert.equal(Number((await db.query('select total from public.invoices')).rows[0].total),5);
    await assert.rejects(db.query('select public.reserve_invoice_checkout($1,$2)',[invoice,'test']),/collection is on hold/);
    await assert.rejects(db.query('select public.record_invoice_eft($1,$2,$3,now())',[invoice,1,'BANK-NEW']),/collection is on hold/);
    assert.equal((await db.query('select * from public.test_delegate_calls')).rows.length,2);
    await db.exec("set role authenticated;select set_config('test.admin','no',false)");
    assert.equal((await db.query('select * from public.invoice_credit_notes')).rows.length,2);
    await assert.rejects(issue('NONADMIN'),/Admin access/);
    await assert.rejects(db.query('select public.reserve_invoice_checkout_before_credits($1,$2)',[invoice,'test']),/permission denied/);
    await assert.rejects(db.query('select public.record_invoice_eft_before_credits($1,$2,$3,now())',[invoice,1,'BANK']),/permission denied/);
    for(const sql of ['delete from public.invoice_credit_notes',"update public.invoice_credit_notes set amount=0",
      "insert into public.invoice_credit_notes(invoice_id) values('"+invoice+"')"]) await assert.rejects(db.exec(sql),/permission denied/);
    await db.exec("select set_config('test.staff','no',false)");
    assert.equal((await db.query('select * from public.invoice_credit_notes')).rows.length,0);
    await db.exec('reset role;set role anon');await assert.rejects(issue(),/permission denied/);
    await assert.rejects(db.query('select * from public.invoice_credit_notes'),/permission denied/);
  }finally{await db.close();}
});
