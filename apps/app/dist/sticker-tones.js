/* Recolor selected lettering locally; preserve the authorized original and its illustrations. */
let stickerTone=null;
function closeStickerTone(){
  const state=stickerTone;stickerTone=null;
  if(state){state.image?.close();if(state.url)URL.revokeObjectURL(state.url);}
}
function toneCurrent(state){return stickerTone===state&&catalogState.user?.id===state.uid&&$('#detail').open;}
function toneControls(){
  return `<section class="sticker-tones" aria-label="Personalizar cor"><div class="tone-heading"><h3>Seu tom.</h3><button data-tone-background aria-pressed="false">Fundo claro</button></div>
    <div class="tone-options" role="group" aria-label="Nova cor do texto"><button class="tone-original" data-sticker-tone="original" aria-pressed="true">Original</button>
    ${[['#ffffff','Branco'],['#EDE3D6','Creme'],['#3B0A10','Bordô'],['#d5b8a0','Areia'],['#171117','Preto']].map(([color,label])=>`<button class="tone-swatch" data-sticker-tone="${color}" style="--tone:${color}" aria-label="${label}" aria-pressed="false"></button>`).join('')}
    <label class="tone-custom" title="Escolher outra cor">${icon('palette')}<input id="sticker-tone-picker" type="color" value="#ffffff" aria-label="Escolher outra cor"></label></div>
    <p>Mude só o escrito. Marque a área do texto; emojis e imagens fora dela mantêm as cores originais.</p>
    <details class="tone-editor"><summary>Área do texto</summary>
      <div class="tone-tools" role="group" aria-label="Selecionar partes da figurinha">
        <button data-tone-tool="text" aria-pressed="false">Marcar texto</button>
        <button data-tone-tool="protect" aria-pressed="false">Proteger emoji</button>
        <button data-tone-tool="sample" aria-pressed="false">Pegar cor da letra</button>
        <button data-tone-undo>Desfazer área</button>
      </div>
      <p id="tone-selection-help">Arraste sobre o escrito na prévia. Não marque desenhos. Para uma imagem sem texto, mantenha Original.</p>
      <label class="tone-source">Cor atual das letras <input type="color" id="tone-source-color" value="#ffffff" aria-label="Cor atual das letras"></label>
      <p id="tone-selection-count">Nenhuma área marcada.</p>
      <details class="tone-coordinates"><summary>Selecionar por posição</summary><p>Posição e tamanho em porcentagem da imagem. Alternativa ao arrastar.</p>
        <div class="tone-fields">${[['x','Esquerda',0],['y','Topo',0],['w','Largura',100],['h','Altura',35]].map(([key,label,value])=>`<label>${label}<input data-tone-coordinate="${key}" type="number" min="${key==='w'||key==='h'?1:0}" max="100" value="${value}" inputmode="decimal"></label>`).join('')}</div>
        <div class="tone-tools"><button data-tone-add="text">Adicionar texto</button><button data-tone-add="protect">Adicionar proteção</button></div>
      </details>
    </details></section>`;
}
function initStickerTone(id){closeStickerTone();stickerTone={id,uid:catalogState.user?.id,color:null,blob:null,image:null,source:null,url:null,request:0,working:false,exporting:false,regions:[],protectedRegions:[],history:[],ink:"#ffffff",mode:null,pendingColor:null,pixels:null};$('#detail').classList.add('tone-detail');}
async function toneSource(state){
  if(!state.source)state.source=(async()=>{
    const blob=await stickerBlob(stickers.find(s=>s.id===state.id));
    if(!toneCurrent(state))throw new Error('Account changed');
    const image=await createImageBitmap(blob);
    if(!toneCurrent(state)){image.close();throw new Error('Account changed');}
    if(image.width*image.height>16000000){image.close();throw new Error('Image too large');}
    state.image=image;const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);state.pixels=ctx.getImageData(0,0,image.width,image.height);return blob;
  })().catch(error=>{state.source=null;throw error;});
  return state.source;
}
function toneBusy(state){
  if(!toneCurrent(state))return;
  document.querySelectorAll('[data-tone-export]').forEach(button=>{button.disabled=state.working||state.exporting;button.setAttribute('aria-busy',String(state.working||state.exporting));});
}
async function chooseStickerTone(color){
  const state=stickerTone;if(!state||!toneCurrent(state)||state.exporting)return;
  if(color!=='original'&&!/^#[a-f0-9]{6}$/i.test(color))return;
  if(color!=='original'&&!state.regions.length){
    state.pendingColor=color;
    await setToneTool('text');
    if(toneCurrent(state))$('#tone-feedback').textContent='Marque primeiro o escrito na prévia. Imagens e emojis devem ficar fora da seleção.';
    return;
  }
  const token=++state.request;state.color=color==='original'?null:color;state.blob=null;
  if(state.color&&!/^#[a-f0-9]{6}$/i.test(state.color))return;
  document.querySelectorAll('[data-sticker-tone]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.stickerTone==='original'?!state.color:button.dataset.stickerTone.toLowerCase()===state.color?.toLowerCase())));
  const feedback=$('#tone-feedback');
  if(!state.color){
    state.pendingColor=null;
    state.working=false;toneBusy(state);if(state.url){URL.revokeObjectURL(state.url);state.url=null;}
    $('#tone-art').innerHTML=svg(stickers.find(s=>s.id===state.id));$('#tone-art').classList.remove('tone-light');
    $('[data-tone-background]').setAttribute('aria-pressed','false');feedback.textContent='Cor original.';drawToneSelection(state);return;
  }
  $('#sticker-tone-picker').value=state.color;state.working=true;toneBusy(state);feedback.textContent='Preparando a nova cor…';
  try{
    await toneSource(state);
    if(!toneCurrent(state)||token!==state.request)return;
    const canvas=document.createElement('canvas');canvas.width=state.image.width;canvas.height=state.image.height;
    const ctx=canvas.getContext('2d'),pixels=new ImageData(new Uint8ClampedArray(state.pixels.data),canvas.width,canvas.height);
    const changed=StickerTextMask.recolor(pixels.data,canvas.width,canvas.height,state.regions,state.protectedRegions,state.ink,state.color);
    ctx.putImageData(pixels,0,0);
    const blob=await canvasBlob(canvas);
    if(!toneCurrent(state)||token!==state.request)return;
    if(state.url)URL.revokeObjectURL(state.url);state.url=URL.createObjectURL(blob);state.blob=blob;
    const image=document.createElement('img');image.src=state.url;image.alt=stickers.find(s=>s.id===state.id)?.title||'Sticker';image.width=canvas.width;image.height=canvas.height;
    $('#tone-art').replaceChildren(image);drawToneSelection(state);
    const rgb=state.color.slice(1).match(/../g).map(hex=>parseInt(hex,16)),light=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)<140;
    $('#tone-art').classList.toggle('tone-light',light);$('[data-tone-background]').setAttribute('aria-pressed',String(light));
    feedback.textContent=changed?'Texto pronto. Confira a prévia antes de copiar ou baixar.':'Nenhuma letra dessa cor na seleção. Use Pegar cor da letra e toque no escrito original.';
  }catch{
    if(toneCurrent(state)&&token===state.request)feedback.textContent='Não foi possível aplicar a cor. Confira a conexão e toque na cor para tentar novamente.';
  }finally{
    if(toneCurrent(state)&&token===state.request){state.working=false;toneBusy(state);if(state.color&&!state.blob)document.querySelectorAll('[data-tone-export]').forEach(b=>b.disabled=true);}
  }
}
async function exportStickerTone(button){
  const state=stickerTone;if(!state||!toneCurrent(state)||state.working||state.exporting)return;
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
  if(button.dataset.toneTool)await setToneTool(button.dataset.toneTool);
  if(button.hasAttribute('data-tone-undo')&&stickerTone&&!stickerTone.exporting){
    const state=stickerTone,kind=state.history.pop();
    if(kind)(kind==='text'?state.regions:state.protectedRegions).pop();
    await refreshToneSelection(state);
  }
  if(button.dataset.toneAdd&&stickerTone&&!stickerTone.exporting){
    const r={};document.querySelectorAll('[data-tone-coordinate]').forEach(input=>r[input.dataset.toneCoordinate]=Number(input.value)/100);
    if(Object.values(r).every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=1&&r.y+r.h<=1)await addToneRegion(stickerTone,button.dataset.toneAdd,r);
    else $('#tone-feedback').textContent='A área precisa ficar dentro de 0 a 100% da imagem.';
  }
  if(button.dataset.stickerTone)await chooseStickerTone(button.dataset.stickerTone);
  if(button.dataset.toneExport)await exportStickerTone(button);
  if(button.hasAttribute('data-tone-background')&&stickerTone){const light=$('#tone-art').classList.toggle('tone-light');button.setAttribute('aria-pressed',String(light));}
});
document.addEventListener('input',event=>{
  if(event.target.id==='sticker-tone-picker')void chooseStickerTone(event.target.value);
  if(event.target.id==='tone-source-color'&&stickerTone&&!stickerTone.exporting){stickerTone.ink=event.target.value;void refreshToneSelection(stickerTone);}
});
$('#detail').addEventListener('close',()=>{if(!$('#detail').open){closeStickerTone();$('#detail').classList.remove('tone-detail');}});

function tonePoint(event,canvas,state){
  const box=canvas.getBoundingClientRect(),scale=Math.min(box.width/state.image.width,box.height/state.image.height);
  const width=state.image.width*scale,height=state.image.height*scale;
  return {x:Math.max(0,Math.min(1,(event.clientX-box.left-(box.width-width)/2)/width)),y:Math.max(0,Math.min(1,(event.clientY-box.top-(box.height-height)/2)/height))};
}
function drawToneSelection(state,draft){
  if(!toneCurrent(state)||!state.image)return;
  const art=$('#tone-art');art.querySelector('.tone-selection')?.remove();
  const overlay=document.createElement('canvas');overlay.className='tone-selection';overlay.width=state.image.width;overlay.height=state.image.height;
  overlay.setAttribute('aria-hidden','true');overlay.style.pointerEvents=state.mode?'auto':'none';overlay.style.touchAction=state.mode?'none':'auto';
  art.append(overlay);const ctx=overlay.getContext('2d');
  const stroke=(r,protect)=>{ctx.strokeStyle=protect?'#f8b37c':'#80e0ca';ctx.fillStyle=protect?'#f8b37c22':'#80e0ca18';ctx.lineWidth=Math.max(2,state.image.width/180);ctx.setLineDash(protect?[ctx.lineWidth*3,ctx.lineWidth*2]:[]);ctx.fillRect(r.x*overlay.width,r.y*overlay.height,r.w*overlay.width,r.h*overlay.height);ctx.strokeRect(r.x*overlay.width,r.y*overlay.height,r.w*overlay.width,r.h*overlay.height);};
  if($('.tone-editor')?.open){state.regions.forEach(r=>stroke(r,false));state.protectedRegions.forEach(r=>stroke(r,true));if(draft)stroke(draft,state.mode==='protect');}
  let start=null,drag=null;
  overlay.addEventListener('pointerdown',event=>{
    if(!state.mode||state.exporting||event.button!==0)return;
    event.preventDefault();overlay.setPointerCapture(event.pointerId);start=tonePoint(event,overlay,state);
    if(state.mode==='sample'){
      const x=Math.min(state.image.width-1,Math.floor(start.x*state.image.width)),y=Math.min(state.image.height-1,Math.floor(start.y*state.image.height)),i=(y*state.image.width+x)*4;
      if(state.pixels.data[i+3]<100){$('#tone-feedback').textContent='Toque no centro de uma letra, fora da transparência.';start=null;return;}
      state.ink='#'+Array.from(state.pixels.data.slice(i,i+3)).map(v=>v.toString(16).padStart(2,'0')).join('');
      $('#tone-source-color').value=state.ink;state.mode=null;start=null;void refreshToneSelection(state);
    }
  });
  const draftRect=end=>({x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(start.x-end.x),h:Math.abs(start.y-end.y)});
  overlay.addEventListener('pointermove',event=>{
    if(!start||!overlay.hasPointerCapture(event.pointerId))return;
    drag=draftRect(tonePoint(event,overlay,state));ctx.clearRect(0,0,overlay.width,overlay.height);
    state.regions.forEach(r=>stroke(r,false));state.protectedRegions.forEach(r=>stroke(r,true));stroke(drag,state.mode==='protect');
  });
  overlay.addEventListener('pointerup',event=>{
    if(!start)return;const r=draftRect(tonePoint(event,overlay,state));start=null;
    if(r.w*overlay.width<3||r.h*overlay.height<3){drawToneSelection(state);return;}
    void addToneRegion(state,state.mode,r);
  });
  overlay.addEventListener('pointercancel',()=>{start=null;drawToneSelection(state);});
}
async function setToneTool(mode){
  const state=stickerTone;if(!state||state.exporting)return;
  $('.tone-editor').open=true;$('#tone-feedback').textContent='Carregando a arte original…';
  try{await toneSource(state);if(!toneCurrent(state))return;
    state.mode=state.mode===mode?null:mode;drawToneSelection(state);
    if(state.mode)$('#tone-art').scrollIntoView({block:'nearest'});
    document.querySelectorAll('[data-tone-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.toneTool===state.mode)));
    $('#tone-feedback').textContent=state.mode==='sample'?'Toque no centro de uma letra na prévia.':state.mode==='protect'?'Arraste em volta do emoji ou desenho que deve manter as cores.':state.mode==='text'?'Arraste um retângulo em volta do escrito.':'Seleção pausada. Você pode rolar a página.';
  }catch{if(toneCurrent(state))$('#tone-feedback').textContent='Não foi possível abrir a arte. Confira a conexão e tente novamente.';}
}
async function addToneRegion(state,kind,r){
  if(!toneCurrent(state)||state.exporting)return;
  if(state.history.length>=30){$('#tone-feedback').textContent='Limite de 30 áreas. Desfaça uma área para continuar.';return;}
  if(!state.image){try{await toneSource(state);}catch{if(toneCurrent(state))$('#tone-feedback').textContent='Não foi possível abrir a arte. Tente novamente.';return;}}
  if(!toneCurrent(state))return;
  (kind==='protect'?state.protectedRegions:state.regions).push(r);state.history.push(kind);state.mode=null;
  await refreshToneSelection(state);
  if(toneCurrent(state))$('#tone-art').scrollIntoView({block:'nearest'});
}
async function refreshToneSelection(state){
  if(!toneCurrent(state))return;
  document.querySelectorAll('[data-tone-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.toneTool===state.mode)));
  $('#tone-selection-count').textContent=state.regions.length?state.regions.length+' área(s) de texto · '+state.protectedRegions.length+' proteção(ões).':'Nenhuma área marcada. A imagem permanece original.';
  const color=state.color||state.pendingColor;
  if(state.regions.length&&color){state.pendingColor=null;await chooseStickerTone(color);}
  else{await chooseStickerTone('original');if(toneCurrent(state))drawToneSelection(state);}
}
document.addEventListener('toggle',event=>{
  if(event.target.matches?.('.tone-editor')&&stickerTone){if(!event.target.open)stickerTone.mode=null;drawToneSelection(stickerTone);}
},true);
