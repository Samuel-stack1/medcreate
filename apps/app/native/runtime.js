import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { CameraPreview } from '@capgo/camera-preview';
import { Media } from '@capacitor-community/media';

// Only the signed app has native privileges. Ordinary browsers keep their web flows.
const native=Capacitor.isNativePlatform()&&!!document.querySelector('meta[name="medcreate-native-build"]');
window.MedNative={enabled:native};
if(native){
 const platform=Capacitor.getPlatform(),emit=(name,detail)=>window.dispatchEvent(new CustomEvent('medcreate:'+name,{detail}));
 document.documentElement.classList.add('native-app','native-'+platform);
 let cameraOpen=false,cameraQueue=Promise.resolve(),record=null;
 const serial=fn=>{const next=cameraQueue.then(fn);cameraQueue=next.catch(()=>{});return next;};
 const filePath=path=>path.startsWith('file:')?path:'file://'+path;
 const remove=path=>Filesystem.deleteFile({path:filePath(path)}).catch(()=>{});
 async function finished(event){
  const active=record;if(!active||active.done)return;
  active.done=true;record=null;
  active.resolve(event);
  emit('recording-finished',{...event,token:active.token});
 }
 const camera={
  open:options=>serial(async()=>{
   const status=await CameraPreview.requestPermissions({disableAudio:false,showSettingsAlert:true,title:'Câmera e microfone',message:'Permita a câmera e o microfone para gravar seu vídeo.',openSettingsButtonTitle:'Abrir ajustes',cancelButtonTitle:'Agora não'});
   if(status.camera!=='granted'||status.microphone!=='granted')throw new Error('Permita câmera e microfone nos ajustes do aparelho.');
   await ScreenOrientation.lock({orientation:'portrait'});
   try{
    await CameraPreview.start({position:options.facing==='user'?'front':'rear',aspectRatio:'16:9',aspectMode:'cover',toBack:true,disableAudio:false,enableVideoMode:true,videoQuality:options.resolution===720?'720p':'1080p',rotateWhenOrientationChanged:false,lockAndroidOrientation:true,disableFocusIndicator:true});
    cameraOpen=true;
    if(!(await App.getState()).isActive){await CameraPreview.stop();cameraOpen=false;throw new Error('Volte ao app e abra a câmera novamente.');}
   }catch(error){await ScreenOrientation.unlock().catch(()=>{});throw error;}
  }),
  start:options=>serial(async()=>{
   if(!cameraOpen||record)throw new Error('Abra a câmera antes de gravar.');
   let resolve;const completion=new Promise(r=>resolve=r);
   record={token:options.token,resolve,completion,done:false};
   try{await CameraPreview.startRecordVideo({disableAudio:false,mirrorFrontCamera:true,videoQuality:options.resolution===720?'720p':'1080p',videoCodec:'avc1',frameRate:30,videoBitrate:options.resolution===720?6000000:10000000,maxDuration:300,maxFileSize:250*1048576});}
   catch(error){record=null;resolve(null);throw error;}
  }),
  stop:async()=>{
   // Wait for an in-flight start before requesting stop.
   await cameraQueue;const active=record;if(!active)return null;
   if(!active.stopping){active.stopping=true;try{await finished(await CameraPreview.stopRecordVideo());}catch(error){active.done=true;record=null;active.resolve(null);throw error;}}
   return active.completion;
  },
  close:()=>serial(async()=>{
   if(record){const active=record;try{await finished(await CameraPreview.stopRecordVideo());}catch{record=null;active.resolve(null);}}
   if(cameraOpen){cameraOpen=false;await CameraPreview.stop().catch(()=>{});}
   await ScreenOrientation.unlock().catch(()=>{});
  }),
  async info(path){const stat=await Filesystem.stat({path:filePath(path)});return {size:stat.size,url:Capacitor.convertFileSrc(filePath(path))};},
  remove
 };
 void CameraPreview.addListener('recordingFinished',finished);
 void CameraPreview.addListener('cameraInterrupted',()=>emit('camera-interrupted'));

 let mediaBusy=false,album;
 async function saveFiles(files,{isCurrent=()=>true}={}){
  if(mediaBusy)throw new Error('Aguarde o salvamento atual.');
  mediaBusy=true;let saved=0;
  try{
   for(const file of files){
    if(!isCurrent())throw new Error('A conta foi alterada.');
    if(!/^(image|video)\//.test(file.type||''))throw new Error('Este formato não pode ser salvo na galeria.');
    let path=file.path,temporary=false;
    try{
     if(!path){
      // Photos are bounded 1080×1920 outputs; native recordings use a file path, never base64.
      const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});
      const result=await Filesystem.writeFile({directory:Directory.Cache,path:'medcreate-export/'+crypto.randomUUID()+(/png/.test(file.type)?'.png':'.jpg'),data,recursive:true});path=result.uri;temporary=true;
     }
     if(!isCurrent())throw new Error('A conta foi alterada.');
     const options={path:filePath(path)};
     if(platform==='android'){
      if(!album){
       try{await Media.createAlbum({name:'MEDCREATE'});}
       catch(error){if(error?.message!=='Album already exists')throw error;}
       const result=await Media.getAlbumsPath();album=result.path.replace(/\/$/,'')+'/MEDCREATE';
      }
      // The plugin overwrites matching names; each export must preserve earlier saves.
      options.albumIdentifier=album;options.fileName=(file.name||'medcreate').replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_-]/gu,'-').slice(0,100)+'-'+crypto.randomUUID();
     }
     await (/^video\//.test(file.type)?Media.saveVideo(options):Media.savePhoto(options));saved++;
    }finally{if(temporary&&path)await remove(path);}
   }
   return saved;
  }catch(error){throw new Error(saved?`${saved} arquivo(s) salvo(s). Os demais não foram salvos. Confira a permissão de Fotos e tente os restantes.`:'Não foi possível salvar na galeria. Confira a permissão de Fotos nos ajustes do aparelho e tente novamente.');}
  finally{mediaBusy=false;}
 }

 // One serialized reconciliation owns all notification IDs. Account changes invalidate queued work.
 let remindersEpoch=0,remindersQueue=Promise.resolve();
 const reminders={
  enabled:uid=>!!uid&&localStorage.getItem('medcreate-native-reminders:'+uid)==='on',
  async permission(){return (await LocalNotifications.checkPermissions()).display==='granted';},
  async enable(uid){const p=await LocalNotifications.requestPermissions();if(p.display!=='granted')throw new Error('Permita notificações nos ajustes do aparelho para receber os lembretes.');localStorage.setItem('medcreate-native-reminders:'+uid,'on');},
  async disable(uid){localStorage.removeItem('medcreate-native-reminders:'+uid);return reminders.clear();},
  clear(){
   const epoch=++remindersEpoch;
   const run=async()=>{const {notifications}=await LocalNotifications.getPending();const own=notifications.filter(n=>n.extra?.medcreate===true);if(own.length)await LocalNotifications.cancel({notifications:own.map(({id})=>({id}))});await LocalNotifications.removeAllDeliveredNotifications();};
   remindersQueue=remindersQueue.then(run,run);return remindersQueue;
  },
  sync(uid,rows,isCurrent=()=>true){
   const epoch=++remindersEpoch;
   const run=async()=>{
    if(epoch!==remindersEpoch||!isCurrent())return;
    const {notifications}=await LocalNotifications.getPending();
    const own=notifications.filter(n=>n.extra?.medcreate===true);
    if(own.length)await LocalNotifications.cancel({notifications:own.map(({id})=>({id}))});
    if(epoch!==remindersEpoch||!isCurrent()||!reminders.enabled(uid)||!await reminders.permission())return;
    const scheduled=rows.filter(r=>r.status!=='posted'&&r.reminder_at&&new Date(r.reminder_at).getTime()>Date.now())
     .sort((a,b)=>new Date(a.reminder_at)-new Date(b.reminder_at)).slice(0,60);
    const next=scheduled.map((row,i)=>({id:730000+i,title:'Hora do seu Story',body:'Você tem um conteúdo na agenda do MEDCREATE.',schedule:{at:new Date(row.reminder_at)},extra:{medcreate:true,uid,planId:row.id},channelId:'medcreate-content'}));
    if(epoch!==remindersEpoch||!isCurrent())return;
    if(next.length)await LocalNotifications.schedule({notifications:next});
    // A logout while the native call was in flight queues a cancellation after this operation.
    if(rows.filter(r=>r.status!=='posted'&&new Date(r.reminder_at).getTime()>Date.now()).length>60)emit('reminder-limit');
   };
   remindersQueue=remindersQueue.then(run,run);return remindersQueue;
  }
 };
 if(platform==='android')void LocalNotifications.createChannel({id:'medcreate-content',name:'Lembretes de conteúdo',description:'Seus horários da agenda',importance:3,visibility:0});
 void LocalNotifications.addListener('localNotificationActionPerformed',event=>{window.MedNative.pendingPlan=event.notification.extra;emit('open-plan',event.notification.extra);});

 Object.assign(window.MedNative,{platform,camera,saveFiles,reminders,
  shareVideo:path=>Share.share({url:filePath(path),title:'Meu vídeo MEDCREATE'}),
  keyboardHide:()=>Keyboard.hide().catch(()=>{}),
  minimize:()=>platform==='android'?App.minimizeApp():Promise.resolve()
 });
 void Keyboard.addListener('keyboardWillShow',()=>document.documentElement.classList.add('keyboard-open'));
 void Keyboard.addListener('keyboardDidShow',()=>{document.documentElement.classList.add('keyboard-open');document.activeElement?.scrollIntoView?.({block:'nearest',behavior:'smooth'});});
 for(const name of ['keyboardWillHide','keyboardDidHide'])void Keyboard.addListener(name,()=>document.documentElement.classList.remove('keyboard-open'));
 void App.addListener('backButton',()=>emit('back'));
 void App.addListener('appStateChange',({isActive})=>emit(isActive?'resume':'pause'));
 void App.getLaunchUrl().then(result=>{if(result?.url)emit('launch-url',result.url);});
 void App.addListener('appUrlOpen',({url})=>emit('launch-url',url));
}
