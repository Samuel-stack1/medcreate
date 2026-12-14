const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/account-library.js'),'utf8');
const cache=source.slice(source.indexOf('function cacheLibrary('),source.indexOf('function validCreation('));
const apply=source.slice(source.indexOf('function applyAccountLibrary('),source.indexOf('async function accountMutation('));
const load=source.slice(source.indexOf('async function loadAccountLibrary('),source.indexOf('function applyAccountLibrary('));
function setup(mode){
 const calls=[],stored=new Map([['studiomed-library-device','00000000-0000-4000-8000-000000000001']]);
 const ctx={accountLibrary:{loaded:false,importWarning:''},localAccountId:'account',switchLocalAccount:()=>{},syncProfileChrome:()=>{},catalogState:{admin:false,access:true},validCreation:()=>true,creationPayload:x=>x,crypto:{randomUUID:()=>{throw Error('Unexpected new device');}},localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},catalogClient:{
  rpc:async()=>{calls.push('import');if(mode==='network')throw Error('Offline');return {error:mode==='quota'?{message:'account_quota_exceeded'}:null};},
  from:name=>({select(){return this},eq(){return this},order(){return this},maybeSingle:async()=>({data:{name:'Existing profile'},error:mode==='read-error'?Error('Read failed'):null}),range:async()=>({data:[{id:'saved',creation:{text:'Minha frase'}}],error:null}),then(resolve){resolve({data:[{slug:'rotina'}],error:null})}})
 }};
 vm.createContext(ctx);vm.runInContext(cache+load+apply,ctx);return {ctx,calls,stored};
}
(async()=>{
 for(const mode of ['quota','network','success']){
  const {ctx,calls,stored}=setup(mode),before=JSON.stringify([...stored]);const library=await ctx.loadAccountLibrary('account');
  assert.equal(library.profile.name,'Existing profile');assert.equal(library.creations[0].id,'saved');assert.equal(library.favorites[0],'rotina');assert.equal(calls.length,1);
  assert.equal(Boolean(library.importWarning),mode!=='success');assert.equal(JSON.stringify([...stored]),before);
  ctx.applyAccountLibrary('account',library);if(mode!=='success')assert.equal(JSON.stringify([...stored]),before,'Failed import must not overwrite cached local items');else assert.equal(JSON.parse(stored.get('studiomed-user:account:creations'))[0].id,'saved');
 }
 const skipped=setup('quota');await skipped.ctx.loadAccountLibrary('account',false);assert.equal(skipped.calls.length,0);
 const failure=setup('read-error');await assert.rejects(()=>failure.ctx.loadAccountLibrary('account'),/Read failed/);
 console.log('PASS: failed device import preserves access to saved library and local items; read/auth failures still propagate.');
})().catch(e=>{console.error(e);process.exitCode=1});
