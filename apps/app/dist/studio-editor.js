/* Manual composition studio. Preview surfaces never enter the exported PNG. */
const studioDefaults={layout:'plain',align:'center',tracking:0,lineHeight:1.15,rotation:0,strokeWidth:4,strokeColor:'#3B0A10',shadow:false,uppercase:false};
const studioLayouts={plain:'Livre',mixed:'Duas fontes',pill:'Etiqueta',underline:'Sublinhado'};
const studioFonts=Object.fromEntries(Object.entries(creationFonts).map(([key,f])=>[key,f.label]));
const studioHistory={uid:null,items:[],index:-1,restoring:false};
let studioTab='text',studioBackground='dark';
const studioFontLoads=new Set();
async function loadStudioFonts(){
  await Promise.all([...new Set([studioFont(0,80),studioFont(1,80)])].map(async font=>{const faces=await document.fonts.load(font,'Sua criação, coração e propósito.');if(!faces.length)throw new Error('Font unavailable');}));
}
function validEditorDesign(d){
  return d&&typeof d==='object'&&!Array.isArray(d)&&Object.keys(d).length===9&&Object.hasOwn(studioLayouts,d.layout)&&['left','center','right'].includes(d.align)&&
    Number.isFinite(d.tracking)&&d.tracking>=-4&&d.tracking<=16&&Number.isFinite(d.lineHeight)&&d.lineHeight>=.9&&d.lineHeight<=1.8&&
    Number.isFinite(d.rotation)&&d.rotation>=-15&&d.rotation<=15&&Number.isInteger(d.strokeWidth)&&d.strokeWidth>=0&&d.strokeWidth<=12&&
    /^#[a-f0-9]{6}$/i.test(d.strokeColor)&&typeof d.shadow==='boolean'&&typeof d.uppercase==='boolean';
}
function studioDesign(){
  if(!validEditorDesign(editor.design))editor.design={...studioDefaults};
  return editor.design;
}
function resetEditorHistory(){studioHistory.items=[];studioHistory.index=-1;}
function recordStudioHistory(){
  if(studioHistory.uid!==localAccountId){studioHistory.uid=localAccountId;resetEditorHistory();studioTab='text';studioBackground='dark';}
  if(studioHistory.restoring)return;
  const snapshot=JSON.stringify({text:editor.text,font:editor.font,size:editor.size,color:editor.color,outline:editor.outline,design:studioDesign()});
  if(studioHistory.items[studioHistory.index]===snapshot)return;
  studioHistory.items.splice(studioHistory.index+1);studioHistory.items.push(snapshot);
  if(studioHistory.items.length>60)studioHistory.items.shift();
  studioHistory.index=studioHistory.items.length-1;
}
function studioRange(id,label,value,min,max,step=1,unit=''){
  return `<label class="studio-range" for="${id}"><span>${label}<output for="${id}" id="${id}-value">${value}${unit}</output></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
}
editorPage=function(){
  const d=studioDesign();recordStudioHistory();
  return `<section class="creation-studio">
    <div class="creation-studio-heading"><div><h1>Seu ateliê.</h1><p>Uma frase sua, com o acabamento que você escolher.</p></div></div>
    <div class="creation-studio-layout">
      <section class="studio-workbench" aria-label="Prévia do sticker">
        <div class="studio-preview-toolbar"><span>Prévia</span><div role="group" aria-label="Fundo da prévia">${[['dark','Preto'],['light','Claro'],['grid','Transparência']].map(([key,label])=>`<button data-studio-background="${key}" class="studio-bg studio-bg-${key}" aria-label="${label}" aria-pressed="${studioBackground===key}"></button>`).join('')}</div></div>
        <div class="studio-preview studio-preview-${studioBackground}" id="preview-surface"><canvas id="canvas" width="1600" height="1000" aria-label="Prévia da sua criação"></canvas><p id="canvas-empty" hidden>Escreva sua primeira frase.</p></div>
        <div class="studio-preview-footer"><span>${icon('check')} PNG transparente</span><div role="group" aria-label="Histórico da criação"><button data-studio-undo aria-label="Desfazer">${icon('undo')}</button><button data-studio-redo aria-label="Refazer">${icon('redo')}</button></div></div>
        <div class="studio-export"><button class="primary" id="download-creation">${icon('download')} ${window.MedNative?.enabled?'Salvar PNG':'Baixar PNG'}</button><button class="secondary" id="copy-creation">${icon('copy')} Copiar</button></div>
        <p class="studio-export-note">O fundo é só uma prévia. A imagem sai sem fundo e com as bordas ajustadas.</p>
      </section>
      <section class="studio-toolbox" aria-label="Personalizar criação">
        <div class="studio-tool-tabs" role="tablist" aria-label="Ferramentas de criação">${[['text','Texto'],['style','Estilo'],['finish','Ajustes']].map(([key,label])=>`<button role="tab" id="studio-tab-${key}" data-studio-tab="${key}" aria-controls="studio-panel-${key}" aria-selected="${studioTab===key}" tabindex="${studioTab===key?0:-1}">${label}</button>`).join('')}</div>
        <div id="studio-panel-text" class="studio-tool-panel" role="tabpanel" aria-labelledby="studio-tab-text" ${studioTab==='text'?'':'hidden'}>
          <label for="sticker-text" class="studio-field-label">Sua frase <small id="text-count">${editor.text.length}/240</small></label>
          <textarea class="studio-text" id="sticker-text" rows="4" maxlength="240" placeholder="O que você quer contar?">${escapeHTML(editor.text)}</textarea>
          <p class="studio-field-help">Use Enter para separar as linhas.</p>
          <label for="font-trigger" class="studio-field-label">Fonte</label>${creationFontControl('font',editor.font)}
          <label class="studio-field-label">Alinhamento</label><div class="studio-alignments" role="group" aria-label="Alinhamento do texto">${[['left','Esquerda'],['center','Centro'],['right','Direita']].map(([key,label])=>`<button data-studio-align="${key}" aria-pressed="${d.align===key}">${icon('align'+key)}<span>${label}</span></button>`).join('')}</div>
          <label class="studio-check"><input id="studio-uppercase" type="checkbox" ${d.uppercase?'checked':''}>Letras maiúsculas</label>
        </div>
        <div id="studio-panel-style" class="studio-tool-panel" role="tabpanel" aria-labelledby="studio-tab-style" ${studioTab==='style'?'':'hidden'}>
          <p class="studio-field-label">Composição</p><div class="studio-compositions" role="group" aria-label="Composição">${Object.entries(studioLayouts).map(([key,label])=>`<button data-studio-layout="${key}" aria-pressed="${d.layout===key}"><span class="studio-composition-${key}" aria-hidden="true">${key==='mixed'?'<b>Aa</b><i>Aa</i>':'Aa'}</span><small>${label}</small></button>`).join('')}</div>
          <p class="studio-field-help">Em Duas fontes, a fonte escolhida aparece na primeira linha. As seguintes usam Poppins leve.</p>
          <label for="custom-color" class="studio-field-label">Cor do sticker</label><div class="studio-colors">${[['#ffffff','Branco'],['#EDE3D6','Creme'],['#3B0A10','Bordô'],['#d5b8a0','Areia'],['#171117','Preto']].map(([color,name])=>`<button data-color="${color}" style="--tone:${color}" aria-label="${name}" aria-pressed="${editor.color.toLowerCase()===color.toLowerCase()}"></button>`).join('')}<label class="studio-custom-color" title="Escolher outra cor"><input id="custom-color" type="color" value="${editor.color}" aria-label="Escolher outra cor">${icon('palette')}</label></div>
          <p class="studio-field-help">Experimente o fundo claro para visualizar cores escuras.</p>
        </div>
        <div id="studio-panel-finish" class="studio-tool-panel" role="tabpanel" aria-labelledby="studio-tab-finish" ${studioTab==='finish'?'':'hidden'}>
          ${studioRange('size','Tamanho',editor.size,32,100)}
          ${studioRange('studio-line','Entre linhas',d.lineHeight,.9,1.8,.05)}
          ${studioRange('studio-tracking','Entre letras',d.tracking,-4,16,1)}
          ${studioRange('studio-rotation','Inclinação',d.rotation,-15,15,1,'°')}
          <label class="studio-check"><input id="outline" type="checkbox" ${editor.outline?'checked':''}>Contorno</label>
          <div class="studio-outline-controls"><label for="studio-stroke-color">Cor<input id="studio-stroke-color" type="color" value="${d.strokeColor}"></label>${studioRange('studio-stroke','Espessura',d.strokeWidth,0,12)}</div>
          <label class="studio-check"><input id="studio-shadow" type="checkbox" ${d.shadow?'checked':''}>Sombra suave</label>
          <button class="studio-reset" data-studio-reset>Restaurar ajustes</button>
        </div>
        <div class="studio-save-area"><button class="primary" id="save-creation">${icon('bag')} Salvar criação</button><p id="studio-save-note" role="status">Guarde uma cópia editável na sua conta.</p></div>
      </section>
    </div>
  </section>`;
};

icons.undo='<path d="M3 10h11a7 7 0 0 1 0 14M3 10l5-5M3 10l5 5" transform="translate(0 -3)"/>';
icons.redo='<path d="M21 10H10a7 7 0 0 0 0 14M21 10l-5-5M21 10l-5 5" transform="translate(0 -3)"/>';
icons.alignleft='<path d="M3 5h18M3 10h12M3 15h18M3 20h12"/>';
icons.aligncenter='<path d="M3 5h18M6 10h12M3 15h18M6 20h12"/>';
icons.alignright='<path d="M3 5h18M9 10h12M3 15h18M9 20h12"/>';
icons.palette='<circle cx="12" cy="12" r="9"/><circle cx="8" cy="8" r="1"/><circle cx="15" cy="7" r="1"/><circle cx="7" cy="14" r="1"/><path d="M20 15h-4a2 2 0 0 0-2 2v3"/>';

function studioFont(index,size){
  const d=studioDesign();
  if(d.layout==='mixed'&&index>0)return `300 ${size*.82}px Poppins,Arial`;
  return creationFont(editor.font,size);
}
function studioMeasure(ctx,text,tracking){
  if(!tracking)return ctx.measureText(text).width;
  const chars=Array.from(text);return chars.reduce((sum,c)=>sum+ctx.measureText(c).width,0)+Math.max(0,chars.length-1)*tracking;
}
function studioPaintText(ctx,text,x,y,tracking,stroke=false){
  if(!tracking){if(stroke)ctx.strokeText(text,x,y);ctx.fillText(text,x,y);return;}
  for(const char of Array.from(text)){if(stroke)ctx.strokeText(char,x,y);ctx.fillText(char,x,y);x+=ctx.measureText(char).width+tracking;}
}
drawEditor=function(){
  const canvas=$('#canvas');if(!canvas)return;
  const d=studioDesign();recordStudioHistory();
  for(const font of [studioFont(0,80),studioFont(1,80)])if(!studioFontLoads.has(font)){
    studioFontLoads.add(font);const uid=localAccountId;
    document.fonts.load(font).then(()=>{if(uid===localAccountId&&page==='criar')drawEditor();}).catch(()=>{});
  }
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!editor.text.trim()){syncEditorUI();return;}
  const size=editor.size*2.7,tracking=d.tracking*2,text=d.uppercase?editor.text.toLocaleUpperCase('pt-BR'):editor.text;
  const lines=[];
  const paragraphs=text.split('\n');
  for(const paragraph of paragraphs){
    if(paragraphs.length>1){lines.push(paragraph);continue;}
    let line='';
    for(const word of paragraph.split(/\s+/)){
      ctx.font=studioFont(lines.length,size);const next=line?line+' '+word:word;
      if(studioMeasure(ctx,next,tracking)>1240&&line){lines.push(line);line=word;}else line=next;
    }
    lines.push(line);
  }
  const widths=lines.map((line,index)=>{ctx.font=studioFont(index,size);return studioMeasure(ctx,line,tracking);});
  const width=Math.max(1,...widths),step=size*d.lineHeight,height=size+Math.max(0,lines.length-1)*step;
  const padding=d.layout==='pill'?65:36,boxW=width+padding*2,boxH=height+padding*2+(d.layout==='underline'?35:0);
  const angle=d.rotation*Math.PI/180,extentW=Math.abs(boxW*Math.cos(angle))+Math.abs(boxH*Math.sin(angle)),extentH=Math.abs(boxW*Math.sin(angle))+Math.abs(boxH*Math.cos(angle));
  const scale=Math.min(1,(canvas.width-160)/extentW,(canvas.height-160)/extentH);
  ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle);ctx.scale(scale,scale);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=editor.color;ctx.strokeStyle=d.strokeColor;ctx.lineWidth=d.strokeWidth*2;ctx.lineJoin='round';
  if(d.shadow){ctx.shadowColor='#00000080';ctx.shadowBlur=16;ctx.shadowOffsetY=8;}
  lines.forEach((line,index)=>{
    ctx.font=studioFont(index,size);
    const x=d.align==='left'?-width/2:d.align==='right'?width/2-widths[index]:-widths[index]/2;
    const y=-height/2+size*.82+index*step;
    studioPaintText(ctx,line,x,y,tracking,editor.outline&&d.strokeWidth>0);
  });
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle=editor.color;ctx.lineWidth=4;
  if(d.layout==='pill'){
    const x=-boxW/2,y=-boxH/2,r=Math.min(boxH/2,80),w=boxW,h=boxH;
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.stroke();
  }else if(d.layout==='underline'){
    ctx.beginPath();ctx.moveTo(-width*.35,height/2+20);ctx.lineTo(width*.35,height/2+20);ctx.stroke();
  }
  ctx.restore();syncEditorUI();
};
syncEditorUI=function(){
  const empty=!editor.text.trim();
  for(const id of ['copy-creation','download-creation','save-creation']){const button=document.getElementById(id);if(button&&!button.hasAttribute('aria-busy'))button.disabled=empty;}
  if($('#text-count'))$('#text-count').textContent=editor.text.length+'/240';
  if($('#canvas-empty'))$('#canvas-empty').hidden=!empty;
  const undo=$('[data-studio-undo]'),redo=$('[data-studio-redo]');if(undo)undo.disabled=studioHistory.index<=0;if(redo)redo.disabled=studioHistory.index>=studioHistory.items.length-1;
};
function studioExportCanvas(){
  const source=$('#canvas'),ctx=source.getContext('2d'),{width,height}=source,pixels=ctx.getImageData(0,0,width,height).data;
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>0){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right<left)throw new Error('Empty creation');
  const pad=24,output=document.createElement('canvas');output.width=right-left+1+pad*2;output.height=bottom-top+1+pad*2;
  output.getContext('2d').drawImage(source,left,top,right-left+1,bottom-top+1,pad,pad,right-left+1,bottom-top+1);return output;
}
saveCreation=async function(){
  if(!editor.text.trim())return;
  const item={text:editor.text,font:editor.font,color:editor.color,size:editor.size,outline:editor.outline,design:{...studioDesign()},id:crypto.randomUUID(),image:studioExportCanvas().toDataURL('image/png')};
  const saved=await saveAccountCreation(item);if(saved&&$('#studio-save-note'))$('#studio-save-note').textContent='Criação salva. Você pode reabrir e editar em Minhas criações.';
};
editorAction=async function(button,action){
  if(!editor.text.trim()||!localAccountId||button.hasAttribute('aria-busy'))return;
  const uid=localAccountId,markup=button.innerHTML;button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Preparando…';
  const prepare=async()=>{await loadStudioFonts();await document.fonts.ready;if(uid!==localAccountId||!button.isConnected)throw new Error('Account changed');drawEditor();return canvasBlob(studioExportCanvas());};
  try{
    if(action==='copy'){if(await copyImage(prepare()))toast('Sticker copiado.');}
    else if(action==='save'){await loadStudioFonts();await document.fonts.ready;if(uid===localAccountId&&button.isConnected){drawEditor();await saveCreation();}}
    else{const png=await prepare();if(uid===localAccountId){await download(png,'meu-sticker-medcreate.png');toast(window.MedNative?.enabled?'Sticker salvo na galeria.':'PNG transparente pronto.');}}
  }catch(error){if(uid===localAccountId)toast(window.MedNative?.enabled&&error.message?error.message:'Não foi possível preparar o sticker. Tente novamente.');}
  finally{if(button.isConnected){button.innerHTML=markup;button.removeAttribute('aria-busy');syncEditorUI();}}
};
function refreshStudioControls(){
  const d=studioDesign();
  syncCreationFontControl('font',editor.font);
  for(const [id,value] of Object.entries({'sticker-text':editor.text,font:editor.font,'custom-color':editor.color,size:editor.size,'studio-line':d.lineHeight,'studio-tracking':d.tracking,'studio-rotation':d.rotation,'studio-stroke':d.strokeWidth,'studio-stroke-color':d.strokeColor})){
    const input=document.getElementById(id);if(input)input.value=value;
  }
  for(const [id,value] of Object.entries({outline:editor.outline,'studio-shadow':d.shadow,'studio-uppercase':d.uppercase})){if(document.getElementById(id))document.getElementById(id).checked=value;}
  document.querySelectorAll('[data-studio-font]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studioFont===editor.font)));
  document.querySelectorAll('[data-studio-align]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studioAlign===d.align)));
  document.querySelectorAll('[data-studio-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studioLayout===d.layout)));
  document.querySelectorAll('.studio-colors [data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color.toLowerCase()===editor.color.toLowerCase())));
  for(const id of ['size','studio-line','studio-tracking','studio-rotation','studio-stroke']){const input=document.getElementById(id),output=document.getElementById(id+'-value');if(input&&output)output.value=input.value+(id==='studio-rotation'?'°':'');}
}
function selectStudioTab(key){
  studioTab=key;document.querySelectorAll('[data-studio-tab]').forEach(b=>{const active=b.dataset.studioTab===key;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});
  for(const key of ['text','style','finish'])document.getElementById('studio-panel-'+key).hidden=key!==studioTab;
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b||page!=='criar')return;
  const d=studioDesign();
  if(b.dataset.studioTab){selectStudioTab(b.dataset.studioTab);return;}
  if(b.dataset.studioBackground){studioBackground=b.dataset.studioBackground;$('#preview-surface').className='studio-preview studio-preview-'+studioBackground;document.querySelectorAll('[data-studio-background]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));return;}
  if(b.dataset.studioFont)editor.font=b.dataset.studioFont;
  else if(b.dataset.studioAlign)d.align=b.dataset.studioAlign;
  else if(b.dataset.studioLayout)d.layout=b.dataset.studioLayout;
  else if(b.hasAttribute('data-studio-undo')||b.hasAttribute('data-studio-redo')){
    const direction=b.hasAttribute('data-studio-undo')?-1:1,index=studioHistory.index+direction;
    if(index<0||index>=studioHistory.items.length)return;
    studioHistory.index=index;studioHistory.restoring=true;editor=JSON.parse(studioHistory.items[index]);refreshStudioControls();drawEditor();studioHistory.restoring=false;return;
  }else if(b.hasAttribute('data-studio-reset')){editor.design={...studioDefaults};editor.outline=false;editor.size=68;}
  else return;
  refreshStudioControls();drawEditor();
});
document.addEventListener('input',event=>{
  if(page!=='criar')return;const id=event.target.id,d=studioDesign();
  const keys={'studio-line':'lineHeight','studio-tracking':'tracking','studio-rotation':'rotation','studio-stroke':'strokeWidth'};
  if(keys[id])d[keys[id]]=Number(event.target.value);
  else if(id==='studio-stroke-color')d.strokeColor=event.target.value;
  else if(id==='studio-shadow')d.shadow=event.target.checked;
  else if(id==='studio-uppercase')d.uppercase=event.target.checked;
  else if(!['font','custom-color','sticker-text','size','outline'].includes(id))return;
  refreshStudioControls();drawEditor();
});
document.addEventListener('keydown',event=>{
  const tab=event.target.closest('[data-studio-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const keys=['text','style','finish'],index=keys.indexOf(studioTab),next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
  selectStudioTab(keys[next]);document.getElementById('studio-tab-'+keys[next]).focus();
});
