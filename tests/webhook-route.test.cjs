const {test}=require('node:test');const assert=require('node:assert/strict');const crypto=require('node:crypto');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function compile(path,requires,extras={}) {const api={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,{exports:api,Buffer,Headers,URL,Request,Response,Date,console:{error(){}},require:n=>requires[n]||require(n),...extras});return api;}
const security=compile('lib/payment-security.ts',{});
const secret='whsec_'+Buffer.from('route-test-key').toString('base64');
function setup(error=null) {const calls=[];return {calls,route:compile('app/api/yoco/webhook/route.ts',{'next/server':{NextResponse:Response},'@/lib/payment-security':security,'@/utils/supabase/admin':{createAdminClient:()=>({rpc:async(n,args)=>{calls.push({n,args});return {error};}})}},{process:{env:{YOCO_WEBHOOK_SECRET:secret}}})};}
function request(event,signed=true) {const body=JSON.stringify(event),timestamp=String(Math.floor(Date.now()/1000)),id='webhook-1';const headers={'webhook-id':id,'webhook-timestamp':timestamp};if(signed)headers['webhook-signature']='v1,'+crypto.createHmac('sha256',Buffer.from(secret.slice(6),'base64')).update(`${id}.${timestamp}.${body}`).digest('base64');return new Request('https://example.test/api/yoco/webhook',{method:'POST',body,headers});}
const payment=()=>({id:'evt-1',type:'payment.succeeded',payload:{id:'p-1',status:'succeeded',amount:300,currency:'ZAR',mode:'test',metadata:{checkoutId:'checkout-1'}}});
test('unsigned webhook cannot reach the settlement database',async()=>{const {route,calls}=setup();assert.equal((await route.POST(request(payment(),false))).status,403);assert.equal(calls.length,0);});
test('signed webhook passes exact cents and currency to the checked settlement RPC',async()=>{const {route,calls}=setup();assert.equal((await route.POST(request(payment()))).status,200);assert.equal(calls[0].n,'settle_yoco_checkout_verified');assert.equal(calls[0].args.p_amount_cents,300);assert.equal(calls[0].args.p_currency,'ZAR');});
test('malformed success payload cannot reach settlement',async()=>{const {route,calls}=setup();const e=payment();e.payload.amount='300';assert.equal((await route.POST(request(e))).status,400);assert.equal(calls.length,0);});
test('database rejection returns a retryable failure, never payment success',async()=>{const {route}=setup({code:'P0001'});assert.equal((await route.POST(request(payment()))).status,500);});
test('oversized webhook is rejected even without a Content-Length header',async()=>{const {route,calls}=setup();assert.equal((await route.POST(new Request('https://example.test',{method:'POST',body:'x'.repeat(65537)}))).status,413);assert.equal(calls.length,0);});
const refund=(outcome='succeeded')=>({id:'evt-refund',createdDate:'2026-12-08T10:00:00Z',type:'refund.'+outcome,
  payload:{id:'refund-one',type:'refund',status:outcome,amount:100,currency:'ZAR',mode:'test',metadata:{checkoutId:'checkout-1'},refundableAmount:200}});
test('signed full/partial refund success and failure are captured without settling or sending money',async()=>{
  for(const outcome of ['succeeded','failed']) {
    const {route,calls}=setup();const event=refund(outcome);
    assert.equal((await route.POST(request(event))).status,200);
    assert.equal(calls.length,1);assert.equal(calls[0].n,'capture_yoco_refund_notification');
    assert.equal(calls[0].args.p_amount_cents,100);assert.equal(calls[0].args.p_refundable_amount_cents,200);
    assert.equal(calls[0].args.p_outcome,outcome);
    assert.equal(calls[0].args.p_body_hash,crypto.createHash('sha256').update(JSON.stringify(event)).digest('hex'));
  }
  const event=refund();delete event.payload.refundableAmount;
  const {route,calls}=setup();assert.equal((await route.POST(request(event))).status,200);
  assert.equal(calls[0].args.p_refundable_amount_cents,null);
});
test('unsigned or malformed refunds never reach the database',async()=>{
  const unsigned=setup();assert.equal((await unsigned.route.POST(request(refund(),false))).status,403);assert.equal(unsigned.calls.length,0);
  for(const mutate of [e=>e.payload.amount='100',e=>e.payload.amount=-1,e=>e.payload.status='failed',e=>e.payload.mode='unknown',
    e=>e.payload.currency='USD',e=>e.payload.metadata={},e=>e.createdDate='invalid',e=>e.payload.refundableAmount=-1,e=>e.payload.type='payment']) {
    const {route,calls}=setup();const event=refund();mutate(event);
    assert.equal((await route.POST(request(event))).status,400);assert.equal(calls.length,0);
  }
});
test('refund persistence failure requests a retry instead of acknowledging lost evidence',async()=>{
  const {route}=setup({code:'P0001'});assert.equal((await route.POST(request(refund()))).status,500);
});
