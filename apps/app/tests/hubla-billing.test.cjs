const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const modulePath=pathToFileURL(path.join(__dirname,'../../../backend/supabase/functions/hubla-webhook/event.ts'));
const offers=[{id:'monthly',months:1},{id:'annual',months:12},{id:'defaultMonthly',months:1}];
function fixture(offer='monthly'){
 return {type:'invoice.payment_succeeded',version:'2.0.0',event:{products:[{offers:[{id:offer}]}],invoice:{id:'invoice1',subscriptionId:'sub1',sellerId:'seller1',version:1,modifiedAt:'2026-12-03T10:00:00Z',type:'sell',currency:'BRL',status:'paid',payer:{email:' TEST@EXAMPLE.COM '},amount:{totalCents:5000},statusAt:[{status:'paid',when:'2026-12-03T10:00:00Z'}]}}};
}
test('accepts the two plans plus the corrected default monthly offer',async()=>{
 const {configuredOffers,readEvent}=await import(modulePath);
 assert.deepEqual(configuredOffers(JSON.stringify(offers)),offers);
 for(const [id,months] of [['monthly',1],['annual',12],['defaultMonthly',1]]){
  const result=readEvent(fixture(id),offers,'seller1');
  assert.equal(result.months,months);assert.equal(result.email,'test@example.com');assert.equal(result.status,'paid');
 }
 assert.throws(()=>configuredOffers(JSON.stringify([...offers,offers[0]])));
});
test('ignores other sellers and unrecognized offers',async()=>{
 const {readEvent}=await import(modulePath);
 assert.equal(readEvent(fixture(),offers,'anotherSeller'),null);
 assert.equal(readEvent(fixture('unrelatedOffer'),offers,'seller1'),null);
});
test('rejects incompatible payloads and ambiguous purchases',async()=>{
 const {readEvent}=await import(modulePath);
 const bad=fixture();bad.version='1.0.0';assert.throws(()=>readEvent(bad,offers,'seller1'));
 const multiple=fixture();multiple.event.products[0].offers.push({id:'annual'});
 assert.throws(()=>readEvent(multiple,offers,'seller1'));
 const missingEmail=fixture();missingEmail.event.invoice.payer={};assert.throws(()=>readEvent(missingEmail,offers,'seller1'));
});
test('does not grant access for unpaid invoices or child installments',async()=>{
 const {readEvent}=await import(modulePath);
 const unpaid=fixture();unpaid.event.invoice.status='pending';assert.equal(readEvent(unpaid,offers,'seller1'),null);
 const child=fixture();child.event.invoice.parentInvoiceId='parent';assert.equal(readEvent(child,offers,'seller1'),null);
});
test('recognizes refunds and chargebacks without paid dates',async()=>{
 const {readEvent}=await import(modulePath);
 for(const status of ['refunded','chargeback']){
  const data=fixture();data.type=status==='refunded'?'invoice.refunded':'invoice.status_updated';data.event.invoice.status=status;delete data.event.invoice.statusAt;
  assert.equal(readEvent(data,offers,'seller1').status,status);
 }
});
test('early renewal starts at due date instead of shortening access',async()=>{
 const {readEvent}=await import(modulePath);
 const data=fixture('annual');data.event.invoice.type='renewal';data.event.invoice.dueDate='2027-01-03T10:00:00Z';
 assert.equal(readEvent(data,offers,'seller1').startsAt,'2027-01-03T10:00:00.000Z');
 delete data.event.invoice.dueDate;assert.throws(()=>readEvent(data,offers,'seller1'));
});
test('disabling renewal preserves paid period while deactivation is recorded',async()=>{
 const {readEvent}=await import(modulePath);
 const data=fixture();data.type='subscription.renewal_disabled';data.event.subscription={id:'sub1',sellerId:'seller1',type:'recurring',billingCycleMonths:1,version:2,modifiedAt:'2026-12-03T11:00:00Z',autoRenew:false,status:'active'};
 const result=readEvent(data,offers,'seller1');assert.equal(result.autoRenew,false);assert.equal(result.deactivatedAt,null);
 data.type='subscription.deactivated';data.event.subscription.status='inactive';
 assert.equal(readEvent(data,offers,'seller1').deactivatedAt,'2026-12-03T11:00:00.000Z');
});
test('official sandbox deliveries authenticate but never write billing or send email',async()=>{
 let handler;let calls=0;
 const oldDeno=globalThis.Deno,oldFetch=globalThis.fetch;
 const env={HUBLA_WEBHOOK_TOKEN:'fake-unit-test-token',HUBLA_SELLER_ID:'seller1',SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake-unit-test-key',HUBLA_OFFERS:JSON.stringify(offers)};
 globalThis.Deno={env:{get:name=>env[name]},serve:fn=>{handler=fn;}};
 globalThis.fetch=async()=>{calls++;throw new Error('Sandbox must not call downstream services');};
 try{
  await import(pathToFileURL(path.join(__dirname,'../../../backend/supabase/functions/hubla-webhook/index.ts')));
  const headers={'x-hubla-token':env.HUBLA_WEBHOOK_TOKEN,'x-hubla-idempotency':'qa-sandbox','x-hubla-delivery-mode':'standard','x-hubla-sandbox':'true'};
  const response=await handler(new Request('https://example.invalid',{method:'POST',headers,body:'{}'}));
  assert.equal(response.status,200);assert.equal((await response.json()).code,'test_ignored');assert.equal(calls,0);
  const invalid=await handler(new Request('https://example.invalid',{method:'POST',headers:{...headers,'x-hubla-token':'wrong'},body:'{}'}));
  assert.equal(invalid.status,401);assert.equal(calls,0);
 }finally{globalThis.Deno=oldDeno;globalThis.fetch=oldFetch;}
});
