/* Native camera adapter: recorded files stay on the device, outside WebView memory. */
let tpNativeToken=0,tpNativeFinishedToken=0,tpNativeStarting=null;
async function tpNativeOpen(){
 tpTracks();const uid=tp.uid,epoch=tp.epoch,request=++tp.request;
 tp.phase='opening';tp.error='';tp.note='';tpSync();
 try{
  await MedNative.camera.open({facing:tp.facing,resolution:tp.resolution});
  if(epoch!==tp.epoch||uid!==catalogState.user?.id||request!==tp.request||page!=='teleprompter'){await MedNative.camera.close();return;}
  tp.stream={native:true,getTracks:()=>[]};tp.review=false;tp.phase='ready';tp.expanded=true;
  tp.quality=(tp.resolution===720?'HD':'Full HD')+' · câmera nativa · vertical 9:16';tpSync();
 }catch(error){if(epoch!==tp.epoch||request!==tp.request)return;tp.phase='idle';tp.review=!!tp.blob;tp.expanded=tp.review;tp.error=error.message||'Não foi possível abrir a câmera. Confira câmera e microfone nos ajustes.';tpSync();}
}
async function tpNativeStart(){
 const epoch=tp.epoch,uid=tp.uid,token=++tpNativeToken,attempt={token,event:null};tpNativeStarting=attempt;tp.phase='starting';tpSync();
 try{
  await MedNative.camera.start({token,resolution:tp.resolution});
  if(epoch!==tp.epoch||uid!==catalogState.user?.id||page!=='teleprompter'||tp.phase!=='starting'){await MedNative.camera.close();if(epoch===tp.epoch){tp.phase='idle';tpTracks();tpSync();}return;}
  tpRevoke();tp.nativeToken=token;tp.recordSize=null;tp.recordQuality='';tp.seconds=0;tp.phase='recording';tp.started=performance.now();tpRead();
  if(attempt.event){const event=attempt.event;attempt.event=null;await tpNativeFinish(event);return;}
  tp.tick=setInterval(()=>{tp.seconds=Math.floor((performance.now()-tp.started)/1000);tpSync();},500);tpSync();
 }catch{if(epoch!==tp.epoch)return;tpStartFailure('Não foi possível iniciar a gravação nativa. Abra a câmera e tente novamente.');}
 finally{if(tpNativeStarting===attempt)tpNativeStarting=null;if(attempt.event)void MedNative.camera.remove(attempt.event.videoFilePath);}
}
async function tpNativeFinish(event){
 const {token,videoFilePath}=event;
 if(!videoFilePath)return;
 // A native interruption can finish before startRecordVideo resolves to JavaScript.
 if(token===tpNativeStarting?.token&&tp.nativeToken!==token){tpNativeStarting.event=event;return;}
 if(token!==tpNativeToken||token!==tp.nativeToken||!tpCurrent())return void MedNative.camera.remove(videoFilePath);
 if(tpNativeFinishedToken===token)return;tpNativeFinishedToken=token;
 const epoch=tp.epoch;clearInterval(tp.tick);tpStopRead();tp.phase='stopping';tp.review=true;tp.expanded=page==='teleprompter';tpSync();
 try{
  const info=await MedNative.camera.info(videoFilePath);
  if(epoch!==tp.epoch||!tpCurrent()){void MedNative.camera.remove(videoFilePath);return;}
  tp.nativePath=videoFilePath;tp.url=info.url;tp.blob={size:info.size};
  const type=/\.mov$/i.test(videoFilePath)?'video/quicktime':'video/mp4';
  tp.file={path:videoFilePath,type,name:'medcreate-'+Date.now()+(/quicktime/.test(type)?'.mov':'.mp4')};
  tp.note='Vídeo pronto. Reproduza ou salve na galeria.';tp.error='';
 }catch{if(epoch===tp.epoch)tp.error='Não foi possível preparar o vídeo. Grave novamente.';}
 finally{if(epoch===tp.epoch){tpTracks();tp.phase='idle';tpSync();if(page==='teleprompter')$('#tp-result-title')?.focus({preventScroll:true});}}
}
async function tpNativeStop(note=''){
 if(tp.phase==='stopping')return;
 tp.phase='stopping';tp.review=true;tp.expanded=page==='teleprompter';if(note)tp.note=note;clearInterval(tp.tick);tpStopRead();tpSync();
 try{await MedNative.camera.stop();}
 catch{tpTracks();tp.phase='idle';tp.error='A gravação foi interrompida. Tente gravar novamente.';tpSync();}
}
window.addEventListener('medcreate:recording-finished',event=>void tpNativeFinish(event.detail));
window.addEventListener('medcreate:camera-interrupted',()=>{if(tp.phase==='recording')void tpNativeStop('Gravação interrompida. Confira o vídeo antes de salvar.');else if(tp.stream?.native){tpTracks();tp.phase='idle';tp.error='A câmera foi interrompida. Abra novamente para continuar.';tpSync();}});
window.addEventListener('medcreate:pause',()=>{
 if(tp.phase==='opening')return; // Native permission prompts can temporarily deactivate the app.
 if(tp.phase==='recording'||tp.phase==='starting')void tpNativeStop('Gravação concluída ao sair do app. Confira o vídeo.');
 else if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='idle';tpTracks();tpSync();}
 else if(tp.stream?.native){tpTracks();tp.phase='idle';tpStopRead();tpSync();}
});
