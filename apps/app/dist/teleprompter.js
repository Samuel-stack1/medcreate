/* MEDCREATE teleprompter. Camera and recordings stay on this device; no upload. */
const tp={uid:null,epoch:0,request:0,text:'',speed:32,size:28,mirror:true,facing:'user',resolution:1080,position:'middle',review:false,output:null,recordSize:null,stream:null,recorder:null,chunks:[],bytes:0,blob:null,url:'',file:null,exported:false,phase:'idle',error:'',note:'',quality:'',validated:false,verifyTimer:0,reading:false,offset:0,last:0,raf:0,tick:0,countTimer:0,count:0,started:0,seconds:0,expanded:false,wake:null,loadingPlans:false};
const tpBusy=()=>['countdown','starting','recording','stopping'].includes(tp.phase);
const tpCurrent=()=>tp.uid&&tp.uid===catalogState.user?.id;
function tpStopRead(){tp.reading=false;cancelAnimationFrame(tp.raf);tp.raf=0;tp.last=0;}
function tpTracks(){const stream=tp.stream;tp.stream=null;if(stream?.native){document.documentElement.classList.remove("native-camera");void MedNative.camera.close();}if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()});tp.request++;}
function tpReleaseWake(){if(tp.wake){void tp.wake.release().catch(()=>{});tp.wake=null;}}
function tpRevoke(){if(tp.nativePath){void MedNative.camera.remove(tp.nativePath);tp.nativePath=null;}clearTimeout(tp.verifyTimer);tp.validated=false;if(tp.url)URL.revokeObjectURL(tp.url);tp.url='';tp.blob=null;tp.file=null;tp.exported=false;}
function resetTeleprompter(){
 tp.epoch++;clearTimeout(tp.countTimer);clearInterval(tp.tick);tpStopRead();tpReleaseWake();
 const rec=tp.recorder;tp.recorder=null;if(rec&&rec.state!=='inactive'){try{rec.stop()}catch{}}
 tpStopOutput();tpTracks();tpRevoke();Object.assign(tp,{uid:null,text:'',phase:'idle',error:'',note:'',quality:'',chunks:[],bytes:0,seconds:0,offset:0,expanded:false,loadingPlans:false,recordSize:null,position:'middle',review:false,saving:false,nativeToken:null});document.body.classList.remove('tp-expanded');
}
function tpEnsure(){const uid=catalogState.user?.id;if(tp.uid!==uid){resetTeleprompter();tp.uid=uid;}}
function tpLeave(){
 if(tp.phase==='opening'||tp.phase==='ready')tp.phase='idle';
 if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='idle';}
 if(tp.phase==='recording')tpStop('Gravação concluída ao sair da tela.');
 tpStopRead();tpTracks();tpReleaseWake();tp.expanded=false;document.body.classList.remove('tp-expanded');
}
function teleprompterPage(){
 tpEnsure();
 return `<section class="tp-page"><div class="tp-heading"><h1>Fale do seu jeito.</h1><p>Seu roteiro perto da câmera. Seu vídeo, sem o texto.</p></div><div class="tp-layout"><section class="tp-setup" aria-label="Preparar o roteiro"><label for="tp-script">Seu roteiro</label><textarea id="tp-script" maxlength="12000" rows="7" placeholder="Cole ou escreva o que você vai falar…">${escapeHTML(tp.text)}</textarea><div class="tp-script-meta"><span id="tp-words"></span><button class="tp-text-button" data-tp="plans">Trazer da agenda</button></div><p class="tp-help tp-draft-note">O roteiro desta tela fica nesta aba. Para guardá-lo na conta, use a Agenda.</p><div id="tp-import" hidden><label for="tp-plan">Escolha um roteiro salvo</label><select id="tp-plan"><option value="">Selecione um roteiro</option></select><p id="tp-import-status" role="status"></p></div><div class="tp-settings"><label for="tp-resolution">Qualidade da câmera</label><select id="tp-resolution"><option value="1080" ${tp.resolution===1080?'selected':''}>Full HD · até 1080 × 1920</option><option value="720" ${tp.resolution===720?'selected':''}>HD · até 720 × 1280</option></select><label for="tp-speed">Velocidade <output id="tp-speed-value">${tp.speed}</output></label><input id="tp-speed" type="range" min="10" max="80" value="${tp.speed}" aria-label="Velocidade da leitura"><label for="tp-size">Tamanho do texto <output id="tp-size-value">${tp.size}</output></label><input id="tp-size" type="range" min="20" max="44" value="${tp.size}" aria-label="Tamanho do texto"><p class="tp-help">Vídeo espelhado automaticamente, igual à prévia.</p></div><div class="tp-setup-actions"><button class="primary" data-tp="camera">Abrir câmera</button><button class="secondary" data-tp="practice">Ensaiar leitura</button></div><p class="tp-help">A câmera só abre com sua permissão. Vídeos ficam neste aparelho, sem envio para a nuvem. Salve antes de fechar a página.</p><p class="tp-help">Gravações de até 5 minutos. Saída vertical 9:16 preenchida, sem faixas. O enquadramento central pode recortar as laterais.</p></section><section class="tp-record-panel" aria-label="Câmera e gravação"><div class="tp-stage"><video id="tp-camera" autoplay muted playsinline disablepictureinpicture></video><div class="tp-placeholder" id="tp-placeholder">${icon('camera')}<span>Um espaço para a sua voz.</span></div><div class="tp-reader" id="tp-reader" tabindex="0" aria-label="Texto para leitura; role para ajustar a posição"><div id="tp-reader-text"></div></div><div class="tp-stage-bar"><span id="tp-record-state">Prévia</span><span id="tp-clock" role="timer">00:00</span><button class="tp-stage-button" data-tp="expand" aria-label="Ampliar câmera">${icon('frames')}</button></div><span class="tp-count" id="tp-count" hidden aria-live="assertive"></span></div><div class="tp-live-actions"><button class="tp-record-button" data-tp="record">Gravar vídeo</button><button class="secondary" data-tp="read" aria-pressed="false">Iniciar leitura</button><button class="tp-text-button" data-tp="rewind">Voltar ao início</button></div><div class="tp-camera-actions"><button class="tp-text-button" data-tp="switch">Trocar câmera</button><button class="tp-text-button" data-tp="close">Desligar câmera</button></div><p id="tp-quality" class="tp-help"></p><p id="tp-feedback" class="tp-feedback" role="status" aria-live="polite"></p><section class="tp-result" id="tp-result" hidden aria-labelledby="tp-result-title"><div class="tp-review-heading"><h2 id="tp-result-title" tabindex="-1">Seu vídeo</h2><button class="tp-text-button" data-tp="review-close">Voltar</button></div><video id="tp-playback" controls playsinline preload="metadata"></video><div id="tp-review-loading" aria-hidden="true" hidden>Preparando seu vídeo…</div><p id="tp-file-info" class="tp-help"></p><p id="tp-review-status" role="status" aria-live="polite"></p><div class="tp-result-actions"><button class="secondary" data-tp="play">Reproduzir</button><button class="primary" data-tp="download">Baixar vídeo</button><button class="secondary" data-tp="discard">Descartar</button></div><div class="tp-review-more"><button class="tp-text-button" data-tp="share">Salvar / compartilhar</button><button class="tp-text-button" data-tp="again">Gravar outro</button></div><p class="tp-help">Vídeo vertical 9:16 e espelhado, igual à prévia, gerado em uma única gravação. O texto não faz parte do vídeo.</p></section></section></div></section>`;
}
function mountTeleprompter(){
 const reader=$('#tp-reader');if(!reader)return;if(tp.review)tp.expanded=true;
 $('#tp-reader-text').textContent=tp.text;reader.scrollTop=tp.offset;reader.addEventListener('scroll',()=>{tp.offset=reader.scrollTop},{passive:true});
 if(tp.stream&&!tp.stream.native){$('#tp-camera').srcObject=tp.stream;void $('#tp-camera').play().catch(()=>{});}tpSync();
}
function tpSync(){
 if(page!=='teleprompter'||!$('#tp-script')||!tpCurrent())return;
 const busy=tpBusy(),live=tp.phase==='recording',camera=!!tp.stream;document.documentElement.classList.toggle('native-camera',!!tp.stream?.native&&!tp.review&&tp.expanded);
 document.body.classList.toggle('tp-expanded',tp.expanded);const panel=$('.tp-record-panel');panel?.classList.toggle('is-expanded',tp.expanded);panel?.classList.toggle('is-review',tp.review);
 $('#tp-script').disabled=busy;$('#tp-resolution').disabled=busy||tp.phase==='opening';$('#tp-camera').classList.add('is-mirrored');
 $('.tp-stage').dataset.position='middle';$('#tp-reader-text').style.fontSize=tp.size+'px';$('#tp-reader').hidden=!tp.text.trim()||(!camera&&!!tp.blob);$('.tp-stage').hidden=!!tp.blob&&!camera&&!busy;
 $('#tp-placeholder').hidden=camera||!!tp.blob;$('#tp-words').textContent=tp.text.trim()?tp.text.trim().split(/\s+/u).length+' palavras':'Escreva para começar';
 $('#tp-quality').textContent=(tp.output?tp.output.canvas.width+' × '+tp.output.canvas.height+' · vertical 9:16':tp.quality);$('#tp-feedback').textContent=tp.error||tp.note;
 $('#tp-record-state').textContent=live?'Gravando':tp.phase==='countdown'?'Prepare-se':tp.phase==='opening'?'Abrindo câmera…':camera?'Câmera pronta':'Prévia';$('#tp-record-state').classList.toggle('is-recording',live);
 $('#tp-clock').textContent=Math.floor(tp.seconds/60).toString().padStart(2,'0')+':'+(tp.seconds%60).toString().padStart(2,'0');
 $('#tp-count').hidden=tp.phase!=='countdown';$('#tp-count').textContent=tp.count;
 const button=action=>document.querySelector('[data-tp="'+action+'"]');
 button('camera').disabled=busy||tp.phase==='opening'||camera;button('camera').textContent=tp.phase==='opening'?'Abrindo câmera…':'Abrir câmera';
 button('record').disabled=tp.phase==='opening'||tp.phase==='stopping'||(!camera&&!live&&tp.phase!=='countdown');button('record').textContent=live?'Concluir vídeo':tp.phase==='countdown'?'Cancelar contagem':tp.phase==='stopping'?'Preparando vídeo…':'Gravar vídeo';button('record').classList.toggle('is-recording',live);
 button('practice').disabled=busy||!tp.text.trim();button('read').disabled=!tp.text.trim()||tp.phase==='countdown'||tp.phase==='stopping';button('read').textContent=tp.reading?'Pausar leitura':'Iniciar leitura';button('read').setAttribute('aria-pressed',String(tp.reading));
 button('rewind').disabled=tp.phase==='countdown';button('switch').disabled=busy||tp.phase==='opening'||!camera;button('close').disabled=busy||!camera;button('plans').disabled=busy||tp.loadingPlans;
 button('expand').setAttribute('aria-label',tp.expanded?'Reduzir câmera':'Ampliar câmera');
 $('#tp-result').hidden=!tp.blob&&!tp.review;$('#tp-playback').hidden=!tp.blob;$('#tp-review-loading').hidden=!!tp.blob||!busy;$('#tp-file-info').hidden=!tp.blob;$('#tp-review-status').textContent=tp.error||(tp.phase==='opening'?'Abrindo câmera…':tp.validated?(tp.exported&&tp.note?tp.note:'Confira o vídeo e escolha o que fazer.'):busy||tp.blob?'Preparando seu vídeo…':'Não foi possível gerar o vídeo. Grave novamente.');
 if(tp.blob){const player=$('#tp-playback');if(player.getAttribute('src')!==tp.url){const url=tp.url,epoch=tp.epoch;player.onplay=player.onpause=player.onended=()=>tpSync();player.onloadedmetadata=()=>{if(epoch!==tp.epoch||tp.url!==url)return;clearTimeout(tp.verifyTimer);tp.validated=player.videoWidth>0&&player.videoHeight>0&&player.videoWidth*16===player.videoHeight*9&&(!tp.recordSize||(player.videoWidth===tp.recordSize[0]&&player.videoHeight===tp.recordSize[1]));if(tp.validated){if(/^(Este arquivo não foi gerado|Não foi possível verificar|O navegador não conseguiu verificar)/.test(tp.error))tp.error='';tp.recordQuality=player.videoWidth+' × '+player.videoHeight;}else tp.error='Este arquivo não foi gerado no formato vertical correto. Tente gravar em HD ou use outro navegador.';tpSync();};player.onerror=()=>{if(epoch===tp.epoch&&tp.url===url){clearTimeout(tp.verifyTimer);tp.validated=false;tp.error='Não foi possível verificar o vídeo neste navegador. Tente uma nova gravação.';tpSync();}};player.src=url;tp.verifyTimer=setTimeout(()=>{if(epoch===tp.epoch&&tp.url===url&&!tp.validated){tp.error='O navegador não conseguiu verificar o vídeo. Tente gravar em HD ou use outro navegador.';tpSync();}},15000);}$('#tp-file-info').textContent=`${(tp.blob.size/1048576).toFixed(1)} MB · ${tp.recordQuality||tp.quality}`;}
 button('play').disabled=!tp.validated;button('play').textContent=$('#tp-playback').paused?'Reproduzir':'Pausar';button('play').setAttribute('aria-pressed',String(!$('#tp-playback').paused));button('review-close').disabled=busy||!!tp.saving||tp.phase==='opening';button('again').disabled=busy||!!tp.saving||tp.phase==='opening';button('download').disabled=!tp.validated||!!tp.saving;button('download').textContent=tp.saving?'Salvando…':window.MedNative?.enabled?'Salvar vídeo':'Baixar vídeo';button('share').disabled=!tp.validated||!!tp.saving;button('share').hidden=!tpCanShare();button('discard').disabled=busy||!!tp.saving||tp.phase==='opening';
}
function tpRead(){
 if(tp.reading){tpStopRead();tpSync();return;}
 const el=$('#tp-reader');if(!el||!tp.text.trim())return;
 if(tp.offset>=el.scrollHeight-el.clientHeight-2){tp.offset=0;el.scrollTop=0;}
 tp.reading=true;tp.last=0;
 function frame(time){if(!tp.reading||!tpCurrent()||page!=='teleprompter')return tpStopRead();const el=$('#tp-reader');if(!el)return tpStopRead();if(tp.last){tp.offset=Math.min(el.scrollHeight-el.clientHeight,tp.offset+Math.min(100,time-tp.last)*tp.speed/1000);el.scrollTop=tp.offset;}tp.last=time;if(tp.offset>=el.scrollHeight-el.clientHeight-1){tpStopRead();tpSync();return;}tp.raf=requestAnimationFrame(frame);}
 tp.raf=requestAnimationFrame(frame);tpSync();
}
function tpError(error){
 const messages={NotAllowedError:'Permita o uso da câmera e do microfone nas configurações deste site e tente novamente.',NotFoundError:'Não encontramos câmera e microfone neste aparelho.',NotReadableError:'A câmera ou o microfone está em uso. Feche outros apps de gravação e tente novamente.',OverconstrainedError:'Esta câmera não aceitou a configuração. Tente outra câmera.',SecurityError:'A câmera precisa de uma conexão segura. Abra o link HTTPS do MEDCREATE.'};
 return messages[error?.name]||'Não foi possível abrir ou gravar. Confira as permissões de câmera e microfone e tente novamente.';
}
async function tpOpenCamera(){
 tpEnsure();if(tpBusy()||tp.phase==='opening')return;if(window.MedNative?.enabled)return tpNativeOpen();
 if(!navigator.mediaDevices?.getUserMedia||(typeof MediaRecorder==='undefined'||typeof document.createElement('canvas').captureStream!=='function')){tp.error='Este navegador não oferece gravação de vídeo. Abra o MEDCREATE no Safari do iPhone ou em um navegador atualizado.';tpSync();return;}
 tpTracks();const uid=tp.uid,epoch=tp.epoch,request=++tp.request;tp.phase='opening';tp.error='';tp.note='';tpSync();
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:tp.facing},resizeMode:{ideal:'none'},width:{ideal:tp.resolution},height:{ideal:Math.round(tp.resolution*16/9)},aspectRatio:{ideal:9/16},frameRate:{ideal:30,max:30}},audio:{echoCancellation:true,noiseSuppression:true}});
  if(epoch!==tp.epoch||uid!==catalogState.user?.id||request!==tp.request||page!=='teleprompter'){stream.getTracks().forEach(t=>t.stop());return;}
  if(!stream.getAudioTracks().length||!stream.getVideoTracks().length){stream.getTracks().forEach(t=>t.stop());throw Error('Missing tracks');}
  tp.stream=stream;const settings=stream.getVideoTracks()[0].getSettings();tp.quality=settings.width&&settings.height?`${settings.width} × ${settings.height}${settings.frameRate?' · '+Math.round(settings.frameRate)+' fps':''}`:'Resolução definida pela câmera';
  stream.getTracks().forEach(track=>track.onended=()=>{if(tp.stream===stream){if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='idle';}if(tp.phase==='recording')tpStop('A câmera ou o microfone foi interrompido. Confira o vídeo antes de salvar.');else if(tp.phase!=='stopping')tp.phase='idle';tpTracks();tp.error='A câmera ou o microfone foi interrompido. Abra a câmera para tentar de novo.';tpSync();}});
  tp.review=false;tpSync();$('#tp-camera').srcObject=stream;await $('#tp-camera').play();
  if(epoch!==tp.epoch||request!==tp.request)return;
  tp.review=false;tp.phase='ready';tp.expanded=innerWidth<=760;tpSync();if(innerWidth<=760)$('.tp-record-panel')?.scrollIntoView({behavior:'smooth',block:'start'});
 }catch(error){if(epoch!==tp.epoch||request!==tp.request)return;tpTracks();tp.phase='idle';tp.review=!!tp.blob;tp.expanded=tp.review;tp.error=tpError(error);tpSync();}
}
function tpMime(){const mp4=['video/mp4'],webm=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'];const types=/Apple/i.test(navigator.vendor||'')?[...mp4,...webm]:[...webm,...mp4];return types.find(type=>MediaRecorder.isTypeSupported(type))||'';}
async function tpRecord(){
 if(tp.phase==='recording')return tpStop();
 if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='ready';tpSync();return;}
 if(!tp.stream||tpBusy())return;
 if(!tp.text.trim()){tp.error='Escreva ou importe um roteiro antes de gravar.';tpSync();$('#tp-script')?.focus();return;}
 if(tp.blob&&!confirm('Gravar outro vídeo? Salve o atual antes de continuar.'))return;
 tp.error='';tp.note='';tpStopRead();tp.offset=0;$('#tp-reader').scrollTop=0;tp.phase='countdown';tp.count=3;const epoch=tp.epoch;tpSync();
 function next(){if(epoch!==tp.epoch||tp.phase!=='countdown'||page!=='teleprompter')return;if(--tp.count>0){tpSync();tp.countTimer=setTimeout(next,1000);}else tpStart();}
 tp.countTimer=setTimeout(next,1000);
}
function tpStopOutput(){
 const output=tp.output;if(!output)return;tp.output=null;
 cancelAnimationFrame(output.raf);if(output.vfc&&output.video?.cancelVideoFrameCallback)output.video.cancelVideoFrameCallback(output.vfc);
 output.stream?.getTracks().forEach(t=>t.stop());output.canvas.width=output.canvas.height=1;
}
function tpPortraitSize(width,height,target){
 const unit=Math.floor(Math.min(target,Math.min(width,height))/18)*2;
 if(unit<2)throw Error('Camera not ready');return [unit*9,unit*16];
}
function tpCoverRect(sourceWidth,sourceHeight,width,height){
 const scale=Math.max(width/sourceWidth,height/sourceHeight),w=sourceWidth*scale,h=sourceHeight*scale;
 return {x:(width-w)/2,y:(height-h)/2,w,h};
}
function tpCreateOutput(){
 tpStopOutput();const video=$('#tp-camera');if(!video||video.readyState<2||!video.videoWidth||!video.videoHeight)throw Error('Camera not ready');
 const canvas=document.createElement('canvas'),[width,height]=tpPortraitSize(video.videoWidth,video.videoHeight,tp.resolution);canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('No canvas');
 const fps=Math.max(10,Math.min(30,tp.stream.getVideoTracks()[0].getSettings().frameRate||30));
 const output={canvas,ctx,stream:null,video,raf:0,vfc:0,last:0,frames:0,epoch:tp.epoch};tp.output=output;
 const paint=()=>{if(tp.output!==output||!tpCurrent())return;const source=$('#tp-camera');if(!source||source.readyState<2||!source.videoWidth||!source.videoHeight)return;
  ctx.fillStyle='#13080a';ctx.fillRect(0,0,width,height);const box=tpCoverRect(source.videoWidth,source.videoHeight,width,height);ctx.save();ctx.translate(width,0);ctx.scale(-1,1);ctx.drawImage(source,box.x,box.y,box.w,box.h);ctx.restore();output.frames++;
 };
 try{
  paint();output.stream=canvas.captureStream(fps);tp.stream.getAudioTracks().forEach(track=>output.stream.addTrack(track.clone()));
  if(typeof video.requestVideoFrameCallback==='function'){
   const frame=()=>{if(tp.output!==output)return;paint();output.vfc=video.requestVideoFrameCallback(frame);};output.vfc=video.requestVideoFrameCallback(frame);
  }else{
   const frame=time=>{if(tp.output!==output)return;if(time-output.last>=1000/fps){paint();output.last=time;}output.raf=requestAnimationFrame(frame);};output.raf=requestAnimationFrame(frame);
  }
  return output;
 }catch(error){tpStopOutput();throw error;}
}
function tpStartFailure(message){tp.recorder=null;tpStopOutput();if(tp.blob){tpTracks();tp.phase='idle';tp.review=true;tp.expanded=page==='teleprompter';tp.error=message+' Seu vídeo anterior continua disponível.';}else{tp.phase='ready';tp.error=message;}tpSync();}
function tpStart(){
 if(tp.stream?.native)return void tpNativeStart();
 if(!tp.stream||tp.phase!=='countdown'||!tpCurrent()){if(tp.phase==='countdown'){tp.phase='idle';clearTimeout(tp.countTimer);tpSync();}return;}
 const epoch=tp.epoch,uid=tp.uid;let recorder;
 try{const output=tpCreateOutput();const mime=tpMime();const options={videoBitsPerSecond:tp.resolution===720?6000000:10000000,audioBitsPerSecond:128000};if(mime)options.mimeType=mime;try{recorder=new MediaRecorder(output.stream,options);}catch{const alternatives=['video/webm;codecs=vp8,opus','video/mp4','video/webm'].filter(t=>t!==mime&&MediaRecorder.isTypeSupported(t));for(const type of alternatives){try{recorder=new MediaRecorder(output.stream,{...options,mimeType:type});break;}catch{}}if(!recorder)throw Error('No recorder');}}catch{tpStartFailure('O navegador não conseguiu iniciar o gravador. Tente fechar outros apps ou usar outro navegador.');return;}
 const nextSize=[tp.output.canvas.width,tp.output.canvas.height];tp.chunks=[];tp.bytes=0;tp.seconds=0;tp.recorder=recorder;
 recorder.ondataavailable=event=>{if(epoch!==tp.epoch||uid!==catalogState.user?.id||tp.recorder!==recorder)return;if(event.data.size){tp.chunks.push(event.data);tp.bytes+=event.data.size;if(tp.bytes>=250*1048576&&tp.phase==='recording')tpStop('Limite de tamanho atingido. Salve este vídeo e grave a próxima parte.');}};
 recorder.onstop=()=>{
  if(epoch!==tp.epoch||uid!==catalogState.user?.id||tp.recorder!==recorder)return;
  clearInterval(tp.tick);tpStopRead();tpReleaseWake();tp.recorder=null;tpStopOutput();tpTracks();tp.phase='idle';
  const type=tp.chunks.find(b=>b.type)?.type||recorder.mimeType||'video/webm';const blob=new Blob(tp.chunks,{type});tp.chunks=[];
  if(blob.size){tp.blob=blob;tp.url=URL.createObjectURL(blob);const ext=/mp4/i.test(type)?'mp4':'webm';tp.file=new File([blob],'medcreate-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext,{type});tp.note=tp.note||'Gravação pronta. Confira o vídeo e salve neste aparelho.';}
  else tp.error='Nenhum vídeo foi gerado. Abra a câmera e tente novamente.';
  tp.review=true;tp.expanded=page==='teleprompter';tpSync();if(page==='teleprompter'&&tpCurrent())requestAnimationFrame(()=>{if(tp.review&&page==='teleprompter')$('#tp-result-title')?.focus({preventScroll:true});});
 };
 recorder.onerror=()=>{if(epoch===tp.epoch){tp.error='A gravação foi interrompida. Salve a parte recuperada, se disponível.';tpStop();}};
 try{recorder.start(1000);tpRevoke();tp.recordSize=nextSize;tp.recordQuality=nextSize.join(' × ');tp.phase='recording';tp.started=performance.now();tpRead();tp.tick=setInterval(()=>{tp.seconds=Math.floor((performance.now()-tp.started)/1000);if(tp.seconds>=300)tpStop('Cinco minutos concluídos. Salve o vídeo e continue em uma nova gravação.');tpSync();},500);if(navigator.wakeLock?.request){navigator.wakeLock.request('screen').then(lock=>{if(epoch===tp.epoch&&tp.phase==='recording')tp.wake=lock;else void lock.release().catch(()=>{});}).catch(()=>{});}tpSync();}
 catch{tpStartFailure('Não foi possível iniciar a gravação. Tente novamente.');}
}
function tpStop(note=''){
 if(window.MedNative?.enabled&&['starting','recording'].includes(tp.phase))return void tpNativeStop(note);
 if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='ready';tpSync();return;}
 if(!tp.recorder||tp.recorder.state==='inactive')return;
 tp.phase='stopping';tp.review=true;tp.expanded=page==='teleprompter';if(note)tp.note=note;clearInterval(tp.tick);tpStopRead();try{tp.recorder.stop()}catch{tp.phase='idle';tp.recorder=null;tpStopOutput();tpTracks();tp.error='A gravação foi interrompida.';}tpSync();
}
function tpCanShare(){if(window.MedNative?.enabled&&tp.nativePath)return true;try{return !!tp.file&&typeof navigator.share==='function'&&navigator.canShare?.({files:[tp.file]});}catch{return false;}}
async function tpDeliver(share){
 if(!tp.file||!tp.validated||!tpCurrent()||tp.saving)return;const file=tp.file,epoch=tp.epoch;
 if(window.MedNative?.enabled&&tp.nativePath){tp.saving=true;tpSync();try{if(share)await MedNative.shareVideo(tp.nativePath);else await MedNative.saveFiles([file],{isCurrent:()=>epoch===tp.epoch&&tpCurrent()});if(epoch===tp.epoch){tp.exported=true;tp.note=share?'Vídeo compartilhado.':'Vídeo salvo na galeria.';tp.error='';}}catch(error){if(epoch===tp.epoch)tp.error=error.message||'Não foi possível salvar. Seu vídeo continua aqui.';}finally{if(epoch===tp.epoch){tp.saving=false;tpSync();}}return;}
 try{if(share){if(!tpCanShare())return;navigator.share({files:[file],title:'Meu vídeo MEDCREATE'}).then(()=>{if(epoch===tp.epoch){tp.exported=true;tp.note='Compartilhamento concluído. Confira o destino escolhido.';tpSync();}}).catch(error=>{if(epoch===tp.epoch){tp.note=error.name==='AbortError'?'Vídeo mantido. Você pode tentar compartilhar novamente.':'Não foi possível compartilhar. Use Baixar vídeo.';tpSync();}});}else{const a=document.createElement('a');a.href=tp.url;a.download=file.name;document.body.append(a);a.click();a.remove();tp.exported=true;tp.note='Download solicitado. Confira o arquivo nos downloads do aparelho.';tpSync();}}
 catch{tp.error='Não foi possível exportar. Seu vídeo continua nesta tela para tentar novamente.';tpSync();}
}
async function tpWaitPlans(){
 const uid=tp.uid,epoch=tp.epoch,deadline=Date.now()+15000;
 if(!planner.loading)await loadPlans();
 while(planner.loading&&tp.uid===uid&&tp.epoch===epoch&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,100));
 return tpCurrent()&&tp.epoch===epoch&&planner.uid===uid&&planner.loaded&&!planner.loading;
}
async function tpPlans(){
 tp.loadingPlans=true;tpSync();const epoch=tp.epoch;try{const loaded=await tpWaitPlans();if(epoch!==tp.epoch||page!=='teleprompter'||!tpCurrent())return;const select=$('#tp-plan');select.replaceChildren(new Option('Selecione um roteiro',''));if(planner.uid===tp.uid)planner.rows.forEach(row=>{if(row.scenes?.some(s=>s.text?.trim()))select.add(new Option(row.title,String(row.id)))});$('#tp-import').hidden=false;$('#tp-import-status').textContent=planner.error||(!loaded?'A agenda ainda não terminou de carregar. Toque em Trazer da agenda para tentar novamente.':!select.options[1]?'Você ainda não tem roteiros salvos com texto. Crie um na Agenda ou escreva acima.':'Importa o texto dos Stories, na ordem do roteiro.');}finally{if(epoch===tp.epoch){tp.loadingPlans=false;tpSync();}}
}
async function tpImport(id){
 if(tpBusy())return;tpEnsure();const epoch=tp.epoch;if(!await tpWaitPlans()||epoch!==tp.epoch||tpBusy())return;
 const row=planner.rows.find(row=>row.id===id);if(!row)return;
 if(tp.text.trim()&&!confirm('Substituir o texto atual pelo roteiro da agenda?'))return;
 tp.text=row.scenes.map(s=>s.text?.trim()||'').filter(Boolean).join('\n\n').slice(0,12000);tp.offset=0;tpStopRead();$('#plan-dialog')?.close();if(page!=='teleprompter')navigate('teleprompter');else{const input=$('#tp-script');input.value=tp.text;$('#tp-reader-text').textContent=tp.text;$('#tp-reader').scrollTop=0;tpSync();}tp.note='Roteiro importado. As alterações aqui não modificam a agenda.';tpSync();
}
document.addEventListener('input',event=>{
 if(page!=='teleprompter')return;const input=event.target;
 if(input.id==='tp-script'){tp.text=input.value.slice(0,12000);$('#tp-reader-text').textContent=tp.text;tpStopRead();tp.offset=0;$('#tp-reader').scrollTop=0;tpSync();}
 if(input.id==='tp-speed'){tp.speed=Number(input.value);$('#tp-speed-value').textContent=tp.speed;}
 if(input.id==='tp-size'){tp.size=Number(input.value);$('#tp-size-value').textContent=tp.size;tpSync();}
});
document.addEventListener('change',event=>{if(event.target.id==='tp-resolution'&&!tpBusy()){tp.resolution=event.target.value==='720'?720:1080;if(tp.stream){tpTracks();tpStopRead();tp.phase='idle';tp.note='Abra a câmera novamente para aplicar a qualidade escolhida.';}tpSync();}if(event.target.id==='tp-plan'&&event.target.value)void tpImport(event.target.value);});
document.addEventListener('click',event=>{
 const planButton=event.target.closest('[data-tp-plan]');if(planButton){void tpImport(planButton.dataset.tpPlan);return;}
 const button=event.target.closest('[data-tp]');if(!button||page!=='teleprompter')return;
 const action=button.dataset.tp;
 if(action==='camera')void tpOpenCamera();if(action==='record')void tpRecord();if(action==='plans')void tpPlans();
 if(action==='practice'||action==='read'){tpRead();if(action==='practice')$('.tp-record-panel')?.scrollIntoView({behavior:'smooth',block:'start'});}
 if(action==='rewind'){tp.offset=0;const reader=$('#tp-reader');if(reader)reader.scrollTop=0;}
 if(action==='switch'){tp.facing=tp.facing==='user'?'environment':'user';void tpOpenCamera();}
 if(action==='close'){tpTracks();tpStopRead();tp.phase='idle';tp.review=!!tp.blob;tp.expanded=tp.review;tpSync();}
 if(action==='expand'){tp.expanded=!tp.expanded;tpSync();}
 if(action==='play'&&tp.validated){const player=$('#tp-playback');if(player.paused)void player.play().catch(()=>{tp.error='Não foi possível reproduzir agora. Tente novamente ou baixe o vídeo.';tpSync();});else player.pause();}
 if(action==='review-close'&&!tpBusy()){tp.review=false;tp.expanded=false;$('#tp-playback').pause();tpSync();$('.tp-record-panel')?.scrollIntoView({block:'start'});}
 if(action==='again'&&!tpBusy()){$('#tp-playback').pause();void tpOpenCamera();}
 if(action==='download')void tpDeliver(false);if(action==='share')void tpDeliver(true);
 if(action==='discard'&&!tpBusy()&&(tp.blob||tp.review)&&(!tp.blob||confirm('Descartar este vídeo? Esta ação não pode ser desfeita.'))){$('#tp-playback').pause();tpRevoke();tp.review=false;tp.expanded=false;tp.error='';tp.note='Gravação descartada. Seu roteiro continua aqui.';tpSync();$('.tp-setup')?.scrollIntoView({block:'start'});$('[data-tp="camera"]')?.focus({preventScroll:true});}
});
window.addEventListener('beforeunload',event=>{if(tp.phase==='recording'||tp.phase==='countdown'||(tp.blob&&!tp.exported)){event.preventDefault();event.returnValue='';}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!window.MedNative?.enabled){if(tp.phase==='recording')tpStop('Gravação concluída ao sair do app. Confira o vídeo antes de salvar.');else if(tp.phase==='countdown'){clearTimeout(tp.countTimer);tp.phase='ready';}tpStopRead();tpTracks();tpReleaseWake();if(tp.phase==='ready'||tp.phase==='opening')tp.phase='idle';tpSync();}});
window.addEventListener('pagehide',tpLeave);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&tp.expanded){tp.expanded=false;tpSync();}});
