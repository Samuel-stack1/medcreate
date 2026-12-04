const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../dist/teleprompter-native.js'),'utf8');
function fixture(){
 let release;const started=new Promise(r=>release=r),removed=[],timers=[];
 const tp={epoch:1,uid:'a',phase:'ready',resolution:1080,blob:{size:10},nativeToken:null};
 const ctx={tp,catalogState:{user:{id:'a'}},page:'teleprompter',performance:{now:()=>0},setInterval:fn=>(timers.push(fn),1),clearInterval(){},clearTimeout(){},window:{addEventListener(){}},$:()=>null,
  tpSync(){},tpCurrent:()=>tp.uid===ctx.catalogState.user?.id,tpRead(){},tpStopRead(){},tpTracks(){tp.stream=null;},tpRevoke(){tp.blob=null;},tpStartFailure(message){tp.error=message;tp.phase='idle';},
  MedNative:{camera:{start:()=>started,close:async()=>{},remove:p=>(removed.push(p),Promise.resolve()),info:async()=>({size:123,url:'app://take.mp4'})}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,tp,removed,timers,release};
}
(async()=>{
 // OS stops recording before the plugin acknowledges that recording began.
 let f=fixture(),start=f.ctx.tpNativeStart();await f.ctx.tpNativeFinish({token:1,videoFilePath:'/take.mp4'});
 assert.equal(f.removed.length,0);assert.equal(f.tp.blob.size,10);f.release();await start;
 assert.equal(f.tp.phase,'idle');assert.equal(f.tp.nativePath,'/take.mp4');assert.equal(f.tp.blob.size,123);assert.equal(f.timers.length,0);
 await f.ctx.tpNativeFinish({token:1,videoFilePath:'/take.mp4'});assert.equal(f.removed.length,0);
 // Switching accounts while native start is pending must discard only the stale new file.
 f=fixture();start=f.ctx.tpNativeStart();await f.ctx.tpNativeFinish({token:1,videoFilePath:'/stale.mp4'});f.tp.epoch++;f.ctx.catalogState.user={id:'b'};f.release();await start;
 assert.deepEqual(f.removed,['/stale.mp4']);assert.equal(f.tp.blob.size,10);
 // A normal recording still starts its clock and enters immediate review after finishing.
 f=fixture();start=f.ctx.tpNativeStart();f.release();await start;assert.equal(f.tp.phase,'recording');assert.equal(f.timers.length,1);
 await f.ctx.tpNativeFinish({token:1,videoFilePath:'/normal.mp4'});assert.equal(f.tp.phase,'idle');assert.equal(f.tp.review,true);assert.equal(f.tp.nativePath,'/normal.mp4');
 console.log('PASS native teleprompter: early recording completion, account change, duplicate completion and normal immediate review. Native camera mocked.');
})().catch(error=>{console.error(error);process.exitCode=1;});
