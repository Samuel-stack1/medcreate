/* Recolor authorized originals locally; the catalogue file stays untouched. */
let stickerTone=null;
function closeStickerTone(){
  const state=stickerTone;stickerTone=null;
  if(state){state.image?.close();if(state.url)URL.revokeObjectURL(state.url);}
}
function toneCurrent(state){return stickerTone===state&&catalogState.user?.id===state.uid&&$('#detail').open;}
function toneControls(){
  return `<section class="sticker-tones" aria-label="Personalizar cor"><div class="tone-heading"><h3>Seu tom.</h3><button data-tone-background aria-pressed="false">Fundo claro</button></div>
    <div class="tone-options" role="group" aria-label="Cor do sticker"><button class="tone-original" data-sticker-tone="original" aria-pressed="true">Original</button>
    ${[['#ffffff','Branco'],['#EDE3D6','Creme'],['#3B0A10','Bordô'],['#d5b8a0','Areia'],['#171117','Preto']].map(([color,label])=>`<button class="tone-swatch" data-sticker-tone="${color}" style="--tone:${color}" aria-label="${label}" aria-pressed="false"></button>`).join('')}
    <label class="tone-custom" title="Escolher outra cor">${icon('palette')}<input id="sticker-tone-picker" type="color" value="#ffffff" aria-label="Escolher outra cor"></label></div>
    <p>Aplica uma cor única à arte, mantendo o fundo transparente.</p></section>`;
}
function initStickerTone(id){closeStickerTone();stickerTone={id,uid:catalogState.user?.id,color:null,blob:null,image:null,source:null,url:null,request:0,working:false,exporting:false};$('#detail').classList.add('tone-detail');}
async function toneSource(state){
  if(!state.source)state.source=(async()=>{
    const blob=await stickerBlob(stickers.find(s=>s.id===state.id));
    if(!toneCurrent(state))throw new Error('Account changed');
    const image=await createImageBitmap(blob);
    if(!toneCurrent(state)){image.close();throw new Error('Account changed');}
    if(image.width*image.height>16000000){image.close();throw new Error('Image too large');}
    state.image=image;return blob;
  })().catch(error=>{state.source=null;throw error;});
  return state.source;
}
function toneBusy(state){
  if(!toneCurrent(state))return;
  document.querySelectorAll('[data-tone-export]').forEach(button=>{button.disabled=state.working||state.exporting;button.setAttribute('aria-busy',String(state.working||state.exporting));});
}
async function chooseStickerTone(color){
  const state=stickerTone;if(!state||state.exporting)return;
  const token=++state.request;state.color=color==='original'?null:color;state.blob=null;
  if(state.color&&!/^#[a-f0-9]{6}$/i.test(state.color))return;
  document.querySelectorAll('[data-sticker-tone]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.stickerTone==='original'?!state.color:button.dataset.stickerTone.toLowerCase()===state.color?.toLowerCase())));
  const feedback=$('#tone-feedback');
  if(!state.color){
    state.working=false;toneBusy(state);if(state.url){URL.revokeObjectURL(state.url);state.url=null;}
    $('#tone-art').innerHTML=svg(stickers.find(s=>s.id===state.id));$('#tone-art').classList.remove('tone-light');
    $('[data-tone-background]').setAttribute('aria-pressed','false');feedback.textContent='Cor original.';return;
  }
  $('#sticker-tone-picker').value=state.color;state.working=true;toneBusy(state);feedback.textContent='Preparando a nova cor…';
  try{
    await toneSource(state);
    if(!toneCurrent(state)||token!==state.request)return;
    const canvas=document.createElement('canvas');canvas.width=state.image.width;canvas.height=state.image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(state.image,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=state.color;ctx.fillRect(0,0,canvas.width,canvas.height);
    const blob=await canvasBlob(canvas);
    if(!toneCurrent(state)||token!==state.request)return;
    if(state.url)URL.revokeObjectURL(state.url);state.url=URL.createObjectURL(blob);state.blob=blob;
    const image=document.createElement('img');image.src=state.url;image.alt=stickers.find(s=>s.id===state.id)?.title||'Sticker';image.width=canvas.width;image.height=canvas.height;
    $('#tone-art').replaceChildren(image);
    const rgb=state.color.slice(1).match(/../g).map(hex=>parseInt(hex,16)),light=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)<140;
    $('#tone-art').classList.toggle('tone-light',light);$('[data-tone-background]').setAttribute('aria-pressed',String(light));
    feedback.textContent='Cor pronta para copiar ou baixar.';
  }catch{
    if(toneCurrent(state)&&token===state.request)feedback.textContent='Não foi possível aplicar a cor. Confira a conexão e toque na cor para tentar novamente.';
  }finally{
    if(toneCurrent(state)&&token===state.request){state.working=false;toneBusy(state);if(state.color&&!state.blob)document.querySelectorAll('[data-tone-export]').forEach(b=>b.disabled=true);}
  }
}
async function exportStickerTone(button){
  const state=stickerTone;if(!state||state.working||state.exporting)return;
  state.exporting=true;toneBusy(state);const feedback=$('#tone-feedback');feedback.textContent='Preparando seu PNG…';
  const prepared=(async()=>{
    const blob=state.color?state.blob:await toneSource(state);
    if(!blob||!toneCurrent(state))throw new Error('Sticker unavailable');return blob;
  })();
  try{
    if(button.dataset.toneExport==='copy'){
      const success=await copyImage(prepared);if(toneCurrent(state))feedback.textContent=success?'Sticker copiado.':'Neste aparelho, use Baixar PNG se a cópia não funcionar.';
    }else{
      const blob=await prepared;if(!toneCurrent(state))return;await download(blob,state.color?'medcreate-sticker-colorido.png':'medcreate-sticker.png');feedback.textContent=window.MedNative?.enabled?'Sticker salvo na galeria.':'PNG transparente pronto.';
    }
  }catch(error){if(toneCurrent(state))feedback.textContent=window.MedNative?.enabled&&error.message?error.message:'Não foi possível preparar o PNG. Confira a conexão e tente novamente.';}
  finally{if(toneCurrent(state)){state.exporting=false;toneBusy(state);}}
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.stickerTone)await chooseStickerTone(button.dataset.stickerTone);
  if(button.dataset.toneExport)await exportStickerTone(button);
  if(button.hasAttribute('data-tone-background')&&stickerTone){const light=$('#tone-art').classList.toggle('tone-light');button.setAttribute('aria-pressed',String(light));}
});
document.addEventListener('input',event=>{if(event.target.id==='sticker-tone-picker')void chooseStickerTone(event.target.value);});
$('#detail').addEventListener('close',()=>{if(!$('#detail').open){closeStickerTone();$('#detail').classList.remove('tone-detail');}});
