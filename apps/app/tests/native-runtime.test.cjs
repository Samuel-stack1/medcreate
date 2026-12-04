const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=require("node:path").resolve(__dirname,"..");
const {build}=require(root+'/node_modules/esbuild');
async function fixture({native=true,platform='ios',albumError=null}={}){
 const calls=[],listeners={},store=new Map(),pending=[];let permission='granted',cameraPermission='granted',failMedia=false,blockSchedule=null;
 const plugin=name=>new Proxy({}, {get(_,method){return async options=>{
  calls.push([name,method,options]);if(method==='addListener'){listeners[name+':'+arguments[1]]=arguments[2];return {remove:async()=>{}};}
  if(name==='App'&&method==='getState')return {isActive:true};
  if(name==='App'&&method==='getLaunchUrl')return {};
  if(name==='CameraPreview'&&method==='requestPermissions')return {camera:cameraPermission,microphone:cameraPermission};
  if(name==='CameraPreview'&&method==='stopRecordVideo')return {videoFilePath:'/private/record.mp4',reason:'manual'};
  if(name==='LocalNotifications'){
   if(/Permissions/.test(method))return {display:permission};
   if(method==='getPending')return {notifications:pending.slice()};
   if(method==='cancel')for(const item of options.notifications){const i=pending.findIndex(n=>n.id===item.id);if(i>=0)pending.splice(i,1);}
   if(method==='schedule'){if(blockSchedule)await blockSchedule;pending.push(...options.notifications);}
  }
  if(name==='Filesystem'&&method==='stat')return {size:1024};
  if(name==='Filesystem'&&method==='writeFile')return {uri:'file:///cache/output.png'};
  if(name==='Media'&&method==='getAlbumsPath')return {path:'/gallery'};
  if(name==='Media'&&method==='createAlbum'&&albumError)throw Error(albumError);
  if(name==='Media'&&/^save/.test(method)&&failMedia)throw Error('denied');
  return {};
 };}});
 const modules={};for(const name of ['App','Keyboard','LocalNotifications','Filesystem','Share','ScreenOrientation','CameraPreview','Media'])modules[name]=plugin(name);
 // Listener functions need ordinary arguments, not the proxy's lexical arguments.
 for(const name of ['App','Keyboard','LocalNotifications','CameraPreview']){
  const raw=modules[name];modules[name]=new Proxy(raw,{get(target,key){if(key==='addListener')return async(event,fn)=>{listeners[name+':'+event]=fn;return {remove:async()=>{}};};return target[key];}});
 }
 const events=[],classes=new Set(),context={console,Promise,setTimeout,clearTimeout,crypto:require('node:crypto').webcrypto,File,Blob,FileReader:class{readAsDataURL(file){file.arrayBuffer().then(b=>{this.result='data:'+file.type+';base64,'+Buffer.from(b).toString('base64');this.onload();});}},__plugins:modules,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},document:{querySelector:()=>native?{}:null,documentElement:{classList:{add:(...v)=>v.forEach(x=>classes.add(x)),remove:v=>classes.delete(v)}},activeElement:null},window:null};
 context.window={dispatchEvent:e=>events.push(e)};
 const exported={ '@capacitor/core':'export const Capacitor={isNativePlatform:()=>'+native+',getPlatform:()=>"'+platform+'",convertFileSrc:p=>"app://"+p};', '@capacitor/filesystem':'export const Filesystem=globalThis.__plugins.Filesystem;export const Directory={Cache:"CACHE"};' };
 const out=await build({entryPoints:[root+'/native/runtime.js'],bundle:true,write:false,format:'iife',plugins:[{name:'native-mocks',setup(b){b.onResolve({filter:/^@/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>{const names={'@capacitor/app':'App','@capacitor/keyboard':'Keyboard','@capacitor/local-notifications':'LocalNotifications','@capacitor/share':'Share','@capacitor/screen-orientation':'ScreenOrientation','@capgo/camera-preview':'CameraPreview','@capacitor-community/media':'Media'};return {contents:exported[a.path]||'export const '+names[a.path]+'=globalThis.__plugins.'+names[a.path]+';'};});}}]});
 vm.runInNewContext(out.outputFiles[0].text,context);await new Promise(r=>setTimeout(r,0));
 return {api:context.window.MedNative,calls,listeners,events,pending,classes,permission:v=>permission=v,cameraPermission:v=>cameraPermission=v,mediaFail:v=>failMedia=v,holdSchedule:()=>{let resolve;blockSchedule=new Promise(r=>resolve=r);return resolve;}};
}
(async()=>{
 let f=await fixture({native:false});assert.equal(f.api.enabled,false);assert.equal(f.calls.length,0);
 f=await fixture();f.cameraPermission('denied');await assert.rejects(f.api.camera.open({facing:'user',resolution:1080}),/Permita/);assert(!f.calls.some(c=>c[0]==='CameraPreview'&&c[1]==='start'));
 f.cameraPermission('granted');await f.api.camera.open({facing:'user',resolution:1080});const preview=f.calls.find(c=>c[1]==='start')[2];assert.equal(preview.disableAudio,false);assert.equal(preview.aspectRatio,'16:9');assert.equal(preview.aspectMode,'cover');assert.equal(preview.position,'front');
 await f.api.camera.start({token:1,resolution:1080});const options=f.calls.find(c=>c[1]==='startRecordVideo')[2];assert.equal(options.mirrorFrontCamera,true);assert.equal(options.videoCodec,'avc1');assert.equal(options.maxDuration,300);
 await f.api.camera.stop();await f.api.camera.close();assert.equal(f.events.filter(e=>e.type==='medcreate:recording-finished').length,1);assert.equal(f.events.find(e=>e.type==='medcreate:recording-finished').detail.token,1);
 assert.equal(await f.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]),1);assert(f.calls.some(c=>c[1]==='deleteFile'));assert(!f.calls.some(c=>c[1]==='getAlbums'||c[1]==='createAlbum'));
 f.calls.length=0;assert.equal(await f.api.saveFiles([{path:'/private/video.mp4',name:'v.mp4',type:'video/mp4'}]),1);assert(!f.calls.some(c=>c[1]==='writeFile'));assert.equal(f.calls.find(c=>c[1]==='saveVideo')[2].path,'file:///private/video.mp4');
 f.mediaFail(true);await assert.rejects(f.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]),/permissão/);assert.equal(f.calls.filter(c=>c[1]==='deleteFile').length,1);
 f=await fixture({platform:'android'});await f.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]);assert.equal(f.calls.find(c=>c[1]==='savePhoto')[2].albumIdentifier,'/gallery/MEDCREATE');
 await f.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]);
 const names=f.calls.filter(c=>c[1]==='savePhoto').map(c=>c[2].fileName);assert.notEqual(names[0],names[1]);assert(names.every(n=>n.startsWith('a-')));
 const existing=await fixture({platform:'android',albumError:'Album already exists'});assert.equal(await existing.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]),1);
 const deniedAlbum=await fixture({platform:'android',albumError:'Cant create album'});await assert.rejects(deniedAlbum.api.saveFiles([new File(['png'],'a.png',{type:'image/png'})]));assert(!deniedAlbum.calls.some(c=>c[1]==='savePhoto'));
 f.permission('denied');await assert.rejects(f.api.reminders.enable('a'),/Permita/);assert(!f.api.reminders.enabled('a'));
 f.permission('granted');await f.api.reminders.enable('a');const rows=[{id:'1',title:'private',status:'ready',reminder_at:new Date(Date.now()+60000).toISOString()},{id:'2',status:'posted',reminder_at:new Date(Date.now()+60000).toISOString()}];
 await f.api.reminders.sync('a',rows);assert.equal(f.pending.length,1);assert(!f.pending[0].body.includes('private'));assert.equal(f.pending[0].extra.uid,'a');
 await f.api.reminders.sync('a',[]);assert.equal(f.pending.length,0);
 await f.api.reminders.sync('a',Array.from({length:70},(_,i)=>({...rows[0],id:String(i)})));assert.equal(f.pending.length,60);assert.equal(new Set(f.pending.map(n=>n.id)).size,60);
 await f.api.reminders.clear();assert.equal(f.pending.length,0);
 const release=f.holdSchedule();const scheduling=f.api.reminders.sync('a',rows);await new Promise(r=>setTimeout(r,1));const clearing=f.api.reminders.clear();release();await Promise.all([scheduling,clearing]);assert.equal(f.pending.length,0);
 f.listeners['LocalNotifications:localNotificationActionPerformed']({notification:{extra:{uid:'a',planId:'1'}}});assert.equal(f.api.pendingPlan.planId,'1');
 console.log('PASS native bridge: web isolation; camera permissions, portrait, audio, mirror; file-path video saving and image cleanup; gallery denial; reminder opt-in, reschedule/delete/limit, logout race and notification tap. Native calls mocked; no device claim.');
})().catch(e=>{console.error(e);process.exitCode=1;});
