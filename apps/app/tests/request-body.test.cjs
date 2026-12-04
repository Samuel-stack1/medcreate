const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const moduleUrl=pathToFileURL(path.join(__dirname,'../../../backend/supabase/functions/request-body.ts'));
test('bounded JSON rejects forged size, streaming overflow and invalid JSON',async()=>{
 const {boundedJson,PayloadTooLarge}=await import(moduleUrl);
 assert.deepEqual(await boundedJson(new Request('https://example.invalid',{method:'POST',body:'{"ok":true}'}),64),{ok:true});
 await assert.rejects(boundedJson(new Request('https://example.invalid',{method:'POST',headers:{'content-length':'1000'},body:'{}'}),64),PayloadTooLarge);
 await assert.rejects(boundedJson(new Request('https://example.invalid',{method:'POST',body:'x'.repeat(65)}),64),PayloadTooLarge);
 await assert.rejects(boundedJson(new Request('https://example.invalid',{method:'POST',body:'{'}),64),SyntaxError);
});
