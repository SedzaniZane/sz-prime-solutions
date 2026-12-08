const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {PGlite}=require('@electric-sql/pglite');
const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/refund-notifications.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:api});
test('conflicting and out-of-order evidence stays visible and is never summed into ledger totals',()=>{
  const base={mode:'test',event_id:'event',refund_id:'refund',body_hash:'aaa',checkout_reference:'checkout',outcome:'succeeded',amount_cents:100,match_issue:'Receipt matched'};
  const rows=api.reviewRefundNotifications([base,{...base,body_hash:'bbb',outcome:'failed'},{...base,mode:'live'}]);
  assert.ok(rows[0].warnings.includes('Conflicting bodies for one event ID'));
  assert.ok(rows[1].warnings.includes('Conflicting outcomes or details for one refund ID'));
  assert.equal(rows[2].warnings.length,2);
  assert.equal(api.reviewRefundNotifications([]).length,0);
});
test('notification page denies non-admin and failed authorisation before reading evidence',async()=>{
  for(const auth of [{data:false,error:null},{data:null,error:{}}]) {
    const exports={};let reads=0;
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/ops/refund-notifications/page.tsx','utf8'),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,
      {exports,require:name=>name==='@/utils/supabase/server'?{createClient:async()=>({rpc:async()=>auth,from:()=>{reads++;throw Error('read');}})}:
        name==='next/navigation'?{redirect:p=>{throw Error('redirect:'+p);}}:name==='@/lib/refund-notifications'?api:name.endsWith('.css')?{}:require(name)});
    await assert.rejects(exports.default({searchParams:Promise.resolve({})}),/redirect:\/access-denied/);assert.equal(reads,0);
  }
});
test('PostgreSQL intake deduplicates, preserves conflicting/orphan evidence and denies client mutation',async()=>{
  const db=new PGlite();try {
    await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
      create function auth.role() returns text language sql as $$select current_setting('test.role',true)$$;
      create function public.is_admin_staff() returns boolean language sql as $$select current_setting('test.admin',true)='yes'$$;
      create table public.payments(id uuid primary key,provider text,provider_reference text,amount numeric,currency text,status text,metadata jsonb);
      insert into public.payments values('00000000-0000-0000-0000-000000000001','yoco','checkout',3,'ZAR','paid','{"processing_mode":"test"}');`);
    await db.exec(fs.readFileSync('supabase/migrations/202612080003_yoco_refund_notifications.sql','utf8'));
    await db.exec("set role service_role;select set_config('test.role','service_role',false)");
    const capture=async(overrides={})=>{
      const p={event:'event',refund:'refund',checkout:'checkout',mode:'test',outcome:'succeeded',amount:100,currency:'ZAR',remaining:200,date:'2026-12-08T10:00:00Z',hash:'a'.repeat(64),...overrides};
      return (await db.query('select public.capture_yoco_refund_notification($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) id',Object.values(p))).rows[0].id;
    };
    const first=await capture();assert.equal(await capture(),first);
    await assert.rejects(capture({amount:101}),/Conflicting evidence hash/);
    const conflict=await capture({outcome:'failed',hash:'b'.repeat(64)});assert.notEqual(conflict,first);
    await capture({event:'orphan',checkout:'missing',hash:'c'.repeat(64)});
    await capture({event:'mode-mismatch',mode:'live',hash:'d'.repeat(64)});
    await capture({event:'over-amount',amount:400,hash:'e'.repeat(64)});
    for(const changes of [{amount:0},{amount:-1},{currency:'USD'},{mode:'other'},{outcome:'pending'},{remaining:-1},{date:'infinity'},{hash:'invalid'}]) await assert.rejects(capture(changes));
    await db.exec('reset role');
    const rows=(await db.query('select * from public.yoco_refund_notifications order by event_id')).rows;
    assert.equal(rows.length,5);assert.equal(rows.find(r=>r.event_id==='orphan').payment_id,null);
    assert.equal(rows.find(r=>r.event_id==='mode-mismatch').payment_id,null);
    assert.equal(rows.find(r=>r.event_id==='over-amount').match_issue,'Refund exceeds original receipt');
    assert.equal(Number((await db.query('select amount from public.payments')).rows[0].amount),3);
    await db.exec("set role authenticated;select set_config('test.admin','no',false)");
    assert.equal((await db.query('select * from public.yoco_refund_notifications')).rows.length,0);
    await assert.rejects(capture(),/permission denied/);
    await db.exec("select set_config('test.admin','yes',false)");
    assert.equal((await db.query('select * from public.yoco_refund_notifications')).rows.length,5);
    for(const sql of ['delete from public.yoco_refund_notifications',"update public.yoco_refund_notifications set outcome='failed'",
      "insert into public.yoco_refund_notifications(event_id) values('forged')"]) await assert.rejects(db.exec(sql),/permission denied/);
    await db.exec('reset role;set role anon');await assert.rejects(capture(),/permission denied/);
    await assert.rejects(db.query('select * from public.yoco_refund_notifications'),/permission denied/);
    await db.exec("reset role;set role service_role;select set_config('test.role','authenticated',false)");
    await assert.rejects(capture(),/Verified server/);
  }finally{await db.close();}
});
