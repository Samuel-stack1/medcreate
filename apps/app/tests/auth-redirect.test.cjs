const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../dist/catalog-client.js'),'utf8');
const fn=source.slice(source.indexOf('function authRedirect('),source.indexOf('function recoverySessionId('));
for(const native of [true,false]){
 const ctx={URL,encodeURIComponent,window:{MedNative:{enabled:native}},location:{origin:native?'capacitor://localhost':'https://example.invalid'}};vm.createContext(ctx);vm.runInContext(fn,ctx);
 const result=new URL(ctx.authRedirect('recovery'));assert.equal(result.origin,native?'https://studio-med-stickers.studiomed1231.chatgpt.site':'https://example.invalid');assert.equal(result.searchParams.get('auth'),'recovery');
 assert.equal(new URL(ctx.authRedirect('recovery&other=x')).searchParams.get('other'),null);
}
console.log('PASS auth redirects: native email links use the published HTTPS page; browser uses its own origin; query values encoded. No email sent.');
