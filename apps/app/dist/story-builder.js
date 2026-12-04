/* MEDCREATE manual Story projects. Output coordinates always use 1080 × 1920. */
const storyStudio={uid:null,epoch:0,project:null,index:0,selection:null,tab:'photo',view:'editor',rows:[],loaded:false,loading:false,error:'',busy:false,dirty:false,revision:0,draw:0,cache:new Map(),pending:new Map(),query:'',format:'png',history:[],historyIndex:-1,restoring:false};
const storyUUID=()=>crypto.randomUUID(),storyClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const storyFontPromises=new Map();
const storyDelivery={ready:null,feedback:''};
function clearStoryDelivery(){storyDelivery.ready=null;storyDelivery.feedback='';const feedback=$('#story-delivery-status');if(feedback)feedback.textContent='';}
function storyCanShareFiles(){if(window.MedNative?.enabled)return true;try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[new File([''], 'story.jpg',{type:'image/jpeg'})]});}catch{return false;}}
function storyDeliveryKey(all){return [storyStudio.uid,storyStudio.epoch,storyStudio.project?.id,storyStudio.revision,storyStudio.format,all?'all':currentStory()?.id].join(':');}
const storyPageData=()=>({id:storyUUID(),background:'#3B0A10',photo:null,layers:[],thumb:''});
function resetStoryBuilder(){
  clearStoryDelivery();
  storyStudio.epoch++;storyStudio.draw++;for(const entry of storyStudio.cache.values())entry.image?.close?.();
  Object.assign(storyStudio,{uid:null,project:null,index:0,selection:null,view:'editor',rows:[],loaded:false,loading:false,error:'',busy:false,dirty:false,history:[],historyIndex:-1});storyStudio.cache.clear();storyStudio.pending.clear();
}
function storyEnsure(){
  const uid=catalogState.user?.id;if(storyStudio.uid!==uid){resetStoryBuilder();storyStudio.uid=uid;}
  if(!storyStudio.project&&uid)storyStudio.project={id:storyUUID(),title:'Minha sequência',document:{version:1,pages:[storyPageData()]}};
}
function currentStory(){return storyStudio.project?.document.pages[storyStudio.index];}
function selectedStoryLayer(){return currentStory()?.layers.find(l=>l.id===storyStudio.selection);}
function storyChanged(record=true){clearStoryDelivery();storyStudio.dirty=true;storyStudio.revision++;if(record)recordStoryHistory();const out=$('#story-save-status');if(out)out.textContent='Alterações ainda não salvas.';}
function recordStoryHistory(){
  if(storyStudio.restoring||!storyStudio.project)return;
  const value=JSON.stringify({document:storyStudio.project.document,index:storyStudio.index});
  if(storyStudio.history[storyStudio.historyIndex]===value)return;
  storyStudio.history.splice(storyStudio.historyIndex+1);storyStudio.history.push(value);
  if(storyStudio.history.length>30)storyStudio.history.shift();storyStudio.historyIndex=storyStudio.history.length-1;
}
function refreshStoryScreen(){if(page==='stories'){const y=window.scrollY;$('#main').innerHTML=sectionNavigation('stories')+storyBuilderPage();mountStoryBuilder();window.scrollTo(0,y);}}
function newStoryProject(){
  if(storyStudio.busy)return;
  if(storyStudio.dirty&&!confirm('Começar outra sequência? Salve o projeto atual para guardar as alterações.'))return;
  clearStoryDelivery();storyStudio.pending.clear();
  storyStudio.project={id:storyUUID(),title:'Minha sequência',document:{version:1,pages:[storyPageData()]}};
  Object.assign(storyStudio,{index:0,selection:null,view:'editor',dirty:false,history:[],historyIndex:-1});recordStoryHistory();refreshStoryScreen();
}
function storyThumbs(){return storyStudio.project.document.pages.map((p,i)=>`<button class="story-thumb" data-story-page="${i}" aria-label="Abrir Story ${i+1}" aria-pressed="${i===storyStudio.index}" draggable="true" data-story-drag="${i}">${p.thumb?`<img src="${escapeHTML(p.thumb)}" alt="">`:'<span class="story-thumb-empty"></span>'}<strong>${i+1}</strong></button>`).join('');}
function storyBuilderPage(){
  storyEnsure();if(!storyStudio.project)return '';
  const p=currentStory(),layer=selectedStoryLayer(),s=storyStudio;
  const projects=`<div class="story-projects"><div class="story-section-heading"><h2>Meus projetos</h2><button class="primary" data-story-new>Nova sequência</button></div>${s.loading?'<p role="status">Carregando projetos…</p>':s.error?`<p role="alert">${escapeHTML(s.error)}</p><button class="secondary" data-story-reload>Tentar novamente</button>`:s.rows.length?s.rows.map(row=>`<article><button data-story-open="${escapeHTML(row.id)}"><strong>${escapeHTML(row.title)}</strong><span>${row.page_count} Stories · ${new Date(row.updated_at).toLocaleDateString('pt-BR')}</span></button><button class="story-icon" data-story-delete="${escapeHTML(row.id)}" aria-label="Excluir ${escapeHTML(row.title)}">${icon('trash')}</button></article>`).join(''):'<div class="story-empty"><h3>Sua próxima sequência começa aqui.</h3><p>Monte os Stories e salve o projeto para continuar em outro aparelho.</p><button class="secondary" data-story-new>Começar sequência</button></div>'}</div>`;
  return `<section class="story-builder" id="story-builder"><div class="story-heading"><div><h1>Montar Stories.</h1><p>Suas fotos, seu texto e seus stickers. Tudo no seu lugar.</p></div><button class="story-text-button" data-story-view="${s.view==='projects'?'editor':'projects'}">${icon(s.view==='projects'?'pen':'folder')}${s.view==='projects'?'Voltar ao editor':'Meus projetos'}</button></div>
  ${s.view==='projects'?projects:`<div class="story-project-bar"><label for="story-title">Nome do projeto<input id="story-title" maxlength="100" value="${escapeHTML(s.project.title)}" placeholder="Nome da sequência"></label><button class="primary" data-story-save>${icon('bag')} Salvar projeto</button></div><p class="story-status" id="story-save-status" role="status">${s.dirty?'Alterações ainda não salvas.':s.project.updated_at?'Projeto salvo na sua conta.':'Monte sua sequência e salve para continuar depois.'}</p>
    <div class="story-editor-grid"><div class="story-stage-column"><div class="story-pages"><div class="story-thumb-rail">${storyThumbs()}</div><button class="story-add-page" data-story-add aria-label="Adicionar Story" ${s.project.document.pages.length>=10?'disabled':''}>+</button></div>
      <div class="story-canvas-wrap" id="story-canvas-wrap" tabindex="0" role="group" aria-label="Área de montagem. Arraste os elementos ou use as setas para mover a seleção."><canvas id="story-canvas" width="1080" height="1920" aria-label="Prévia do Story ${s.index+1}"></canvas><div id="story-selection" aria-hidden="true" hidden></div><div class="story-canvas-message" id="story-canvas-message" role="status">Preparando prévia…</div></div>
      <div class="story-page-actions"><span id="story-page-count">Story ${s.index+1} de ${s.project.document.pages.length}</span><div><button data-story-move="-1" aria-label="Mover Story para antes" ${s.index===0?'disabled':''}>${icon('arrowleft')}</button><button data-story-move="1" aria-label="Mover Story para depois" ${s.index===s.project.document.pages.length-1?'disabled':''}>${icon('arrowright')}</button><button data-story-duplicate-page aria-label="Duplicar Story">${icon('copy')}</button><button data-story-remove-page aria-label="Remover Story" ${s.project.document.pages.length===1?'disabled':''}>${icon('trash')}</button></div></div>
      ${storyExportControls()}
    </div><section class="story-tools" aria-label="Ferramentas de montagem"><div class="story-tool-tabs" role="tablist" aria-label="Conteúdo do Story">${[['photo','Foto'],['text','Texto'],['stickers','Stickers']].map(([key,label])=>`<button role="tab" id="story-tab-${key}" data-story-tab="${key}" aria-selected="${s.tab===key}" aria-controls="story-panel-${key}" tabindex="${s.tab===key?0:-1}">${label}</button>`).join('')}</div>
      <div id="story-panel-photo" role="tabpanel" aria-labelledby="story-tab-photo" ${s.tab==='photo'?'':'hidden'}><h2>Sua imagem</h2><button class="secondary story-wide" data-story-photo>${icon('image')} ${p.photo?'Trocar foto':'Escolher foto'}</button><button class="story-text-button" data-story-import>Importar várias fotos</button><p class="story-help">JPG, PNG ou WebP, até 15 MB por foto. Cada foto importada pode virar um Story.</p>
      ${p.photo?`<label class="story-slider" for="story-photo-zoom">Zoom<input id="story-photo-zoom" type="range" min="1" max="3" step="0.01" value="${p.photo.zoom}"></label><label class="story-slider" for="story-photo-x">Posição horizontal<input id="story-photo-x" type="range" min="0" max="1" step="0.01" value="${p.photo.x}"></label><label class="story-slider" for="story-photo-y">Posição vertical<input id="story-photo-y" type="range" min="0" max="1" step="0.01" value="${p.photo.y}"></label><button class="story-text-button" data-story-photo-remove>Remover foto</button>`:''}<label class="story-color-field">Cor do fundo<input id="story-background" type="color" value="${p.background}"></label></div>
      <div id="story-panel-text" role="tabpanel" aria-labelledby="story-tab-text" ${s.tab==='text'?'':'hidden'}><label class="story-label" for="story-text">${layer?.type==='text'?'Editar texto':'Adicionar texto'}</label><textarea id="story-text" maxlength="1800" rows="4" placeholder="O que você quer contar?">${layer?.type==='text'?escapeHTML(layer.text):''}</textarea><button class="secondary story-wide" data-story-text-add>Adicionar texto</button><p class="story-help">O texto aparece na imagem final. Use as quebras de linha para compor.</p></div>
      <div id="story-panel-stickers" role="tabpanel" aria-labelledby="story-tab-stickers" ${s.tab==='stickers'?'':'hidden'}><label class="story-label" for="story-sticker-search">Buscar sticker</label><input id="story-sticker-search" type="search" value="${escapeHTML(s.query)}" placeholder="Encontre no catálogo"><div class="story-sticker-picker" id="story-sticker-picker">${storyStickerPicker()}</div></div>
      <button class="secondary story-preview-link" data-story-preview>Ver meu Story</button><div id="story-layer-tools">${storyLayerTools()}</div>
      <div class="story-layer-list"><h2>Elementos</h2><div id="story-layer-list">${storyLayersList()}</div></div>
      <div class="story-history"><button data-story-undo ${s.historyIndex<=0?'disabled':''}>${icon('undo')} Desfazer</button><button data-story-redo ${s.historyIndex>=s.history.length-1?'disabled':''}>${icon('redo')} Refazer</button><button data-story-new>Nova sequência</button></div>
    </section></div><input id="story-photo-input" type="file" accept="image/jpeg,image/png,image/webp" hidden multiple>`}
  </section>`;
}
function storyStickerPicker(){const q=normalize(storyStudio.query);const list=stickers.filter(s=>!q||normalize(s.title+' '+(s.tags||[]).join(' ')).includes(q));return list.length?list.map(s=>`<button data-story-sticker="${escapeHTML(s.id)}" aria-label="Adicionar ${escapeHTML(s.title)}">${svg(s)}</button>`).join(''):'<p>Nenhum sticker encontrado.</p>';}
function storyExportControls(){
  const share=storyCanShareFiles(),downloads='<button class="secondary" data-story-export="one">Baixar imagem</button><button class="secondary" data-story-export="all">Baixar ZIP</button>';
  return `<div class="story-export"><label for="story-format">Formato<select id="story-format"><option value="png" ${storyStudio.format==='png'?'selected':''}>PNG · maior nitidez</option><option value="jpeg" ${storyStudio.format==='jpeg'?'selected':''}>JPG · arquivo menor</option></select></label>${share?`<button class="primary" data-story-share="all">${icon('download')} Salvar sequência</button><button class="secondary" data-story-share="one">Salvar este Story</button>${window.MedNative?.enabled?'<p class="story-export-help">Salve as imagens direto na galeria do aparelho.</p>':`<p class="story-export-help">No iPhone, escolha <strong>Salvar imagens</strong> no menu para colocar a sequência no Fotos, sem ZIP.</p><details class="story-export-downloads"><summary>Outras formas de baixar</summary><div>${downloads}</div></details>`}`:downloads}</div><p id="story-delivery-status" class="story-status" role="status">${escapeHTML(storyDelivery.feedback)}</p><p id="story-export-status" class="story-status" role="status">1080 × 1920. Adicione músicas, links e enquetes no Instagram.</p>`;
}
function storyLayerTools(){
  const l=selectedStoryLayer();if(!l)return '<p class="story-help">Selecione um elemento na prévia para ajustar tamanho, cor e posição.</p>';
  return `<div class="story-selected-tools"><h2>${l.type==='text'?'Texto selecionado':'Sticker selecionado'}</h2>${l.type==='text'?`<label for="story-layer-font-trigger" class="story-label">Fonte</label>${creationFontControl('story-layer-font',l.font)}<label class="story-slider" for="story-layer-size">Tamanho<input id="story-layer-size" type="range" min="24" max="140" value="${l.size}"></label><label for="story-layer-align" class="story-label">Alinhamento<select id="story-layer-align">${[['left','Esquerda'],['center','Centro'],['right','Direita']].map(([k,v])=>`<option value="${k}" ${l.align===k?'selected':''}>${v}</option>`).join('')}</select></label>`:''}
    <label class="story-slider" for="story-layer-width">${l.type==='text'?'Largura do texto':'Tamanho'}<input id="story-layer-width" type="range" min="0.1" max="1.5" step="0.01" value="${l.w}"></label><label class="story-slider" for="story-layer-rotation">Rotação<input id="story-layer-rotation" type="range" min="-180" max="180" step="1" value="${l.rotation}"></label>
    <label class="story-color-field">Cor<input id="story-layer-color" type="color" value="${l.color||'#ffffff'}"></label>${l.type==='sticker'?'<button class="story-text-button" data-story-original-color>Cor original do sticker</button>':''}
    <div class="story-layer-actions"><button data-story-layer-step="1">Trazer à frente</button><button data-story-layer-step="-1">Enviar para trás</button><button data-story-layer-copy>Duplicar</button><button data-story-layer-remove>Excluir</button></div></div>`;
}
function storyLayersList(){const p=currentStory();return p.layers.length?[...p.layers].reverse().map(l=>`<button data-story-select="${l.id}" aria-pressed="${storyStudio.selection===l.id}">${icon(l.type==='text'?'pen':'spark')}<span>${escapeHTML(l.type==='text'?l.text.slice(0,40):stickers.find(s=>s.id===l.sticker_id)?.title||'Sticker')}</span></button>`).join(''):'<p class="story-help">Adicione textos e stickers pelas abas acima.</p>';}
function updateStoryLayersUI(){if(!$('#story-layer-tools'))return;$('#story-layer-tools').innerHTML=storyLayerTools();$('#story-layer-list').innerHTML=storyLayersList();}
async function loadStoryProjects(force=false){
  if(!catalogState.user||storyStudio.loading||(!force&&storyStudio.loaded))return;storyEnsure();const uid=storyStudio.uid,epoch=storyStudio.epoch;storyStudio.loading=true;storyStudio.error='';
  try{
    const rows=[];for(let offset=0;;offset+=100){const {data,error}=await catalogClient.from('story_projects').select('id,title,page_count,updated_at').eq('user_id',uid).order('updated_at',{ascending:false}).order('id').range(offset,offset+99);if(error)throw error;rows.push(...data);if(data.length<100)break;}
    if(uid!==catalogState.user?.id||epoch!==storyStudio.epoch)return;storyStudio.rows=rows;storyStudio.loaded=true;
  }catch{if(epoch===storyStudio.epoch)storyStudio.error='Não foi possível carregar os projetos. Confira a conexão e tente novamente.';}
  finally{if(epoch===storyStudio.epoch){storyStudio.loading=false;if(page==='stories'&&storyStudio.view==='projects')refreshStoryScreen();}}
}
async function openStoryProject(id){
  if(storyStudio.busy)return;if(storyStudio.dirty&&!confirm('Abrir outro projeto? Salve as alterações atuais para guardá-las.'))return;
  const uid=storyStudio.uid,epoch=storyStudio.epoch;setStoryBusy(true);
  try{const {data,error}=await catalogClient.from('story_projects').select('id,title,document,updated_at').eq('user_id',uid).eq('id',id).maybeSingle();if(error||!data)throw error||new Error();
    if(uid!==catalogState.user?.id||epoch!==storyStudio.epoch)return;clearStoryDelivery();storyStudio.pending.clear();Object.assign(storyStudio,{project:data,index:0,selection:null,view:'editor',dirty:false,history:[],historyIndex:-1});recordStoryHistory();
  }catch{if(epoch===storyStudio.epoch)toast('Não foi possível abrir o projeto. Tente novamente.');}
  finally{if(epoch===storyStudio.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
function setStoryBusy(value){storyStudio.busy=value;document.querySelectorAll('#story-builder button,#story-builder input,#story-builder textarea,#story-builder select').forEach(el=>el.disabled=value);}
async function saveStoryProject(){
  if(storyStudio.busy)return;const state=storyStudio,uid=state.uid,epoch=state.epoch,project=structuredClone(state.project),revision=state.revision;
  project.title=project.title.trim();if(!project.title)return toast('Dê um nome ao projeto antes de salvar.');setStoryBusy(true);$('#story-save-status').textContent='Salvando fotos e projeto na sua conta…';
  try{
    for(const path of [...new Set(project.document.pages.map(p=>p.photo?.path).filter(Boolean))]){
      const local=state.pending.get(path);if(!local||local.uploaded)continue;
      const {error}=await catalogClient.storage.from('story-photos').upload(path,local.blob,{contentType:'image/jpeg',cacheControl:'3600',upsert:false});
      if(uid!==catalogState.user?.id||epoch!==state.epoch)return;
      if(error){if(String(error.statusCode)!=='409')throw error;const check=await catalogClient.storage.from('story-photos').download(path);if(check.error)throw check.error;const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))).join(',');if(await digest(check.data)!==await digest(local.blob))throw new Error('Photo conflict');}
      local.uploaded=true;
    }
    const values={user_id:uid,title:project.title,document:project.document};
    const query=project.updated_at?catalogClient.from('story_projects').update(values).eq('user_id',uid).eq('id',project.id).eq('updated_at',project.updated_at):catalogClient.from('story_projects').insert({id:project.id,...values});
    let {data,error}=await query.select('id,title,page_count,updated_at').maybeSingle();
    if(error?.code==='23505'&&!project.updated_at){const found=await catalogClient.from('story_projects').select('id,title,page_count,document,updated_at').eq('user_id',uid).eq('id',project.id).maybeSingle();if(found.data?.title===project.title&&JSON.stringify(found.data.document)===JSON.stringify(project.document)){data=found.data;error=null;}}
    if(error)throw error;if(uid!==catalogState.user?.id||epoch!==state.epoch)return;
    if(!data){toast('Este projeto mudou em outro aparelho. Sua montagem continua aqui; atualize os projetos antes de substituir a outra versão.',8000);return;}
    state.project.updated_at=data.updated_at;state.project.title=data.title;state.rows=[data,...state.rows.filter(row=>row.id!==data.id)];if(state.revision===revision)state.dirty=false;toast('Projeto salvo na sua conta.');
  }catch{if(epoch===state.epoch)toast('Não foi possível salvar. Sua montagem continua aberta. Confira a conexão e tente novamente.',7000);}
  finally{if(epoch===state.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
async function removeStoryPhotos(projectId){
  const uid=storyStudio.uid,prefix=uid+'/'+projectId;if(!/^[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(prefix))throw new Error('Invalid path');
  for(;;){const {data,error}=await catalogClient.storage.from('story-photos').list(prefix,{limit:100,offset:0});if(error)throw error;if(uid!==catalogState.user?.id)throw new Error('Account changed');const paths=data.filter(item=>item.id).map(item=>prefix+'/'+item.name);if(!paths.length)break;const result=await catalogClient.storage.from('story-photos').remove(paths);if(result.error)throw result.error;}
}
async function deleteStoryProject(id){
  const row=storyStudio.rows.find(r=>r.id===id);if(!row||storyStudio.busy||!confirm('Excluir este projeto e suas fotos? Essa ação não pode ser desfeita.'))return;
  const uid=storyStudio.uid,epoch=storyStudio.epoch;setStoryBusy(true);
  try{const {data,error}=await catalogClient.from('story_projects').delete().eq('user_id',uid).eq('id',id).eq('updated_at',row.updated_at).select('id');if(error)throw error;if(uid!==catalogState.user?.id||epoch!==storyStudio.epoch)return;if(!data.length)return toast('O projeto mudou em outro aparelho. Atualize a lista antes de excluir.');
    storyStudio.rows=storyStudio.rows.filter(r=>r.id!==id);if(storyStudio.project.id===id){storyStudio.dirty=false;storyStudio.project=null;storyEnsure();}
    try{await removeStoryPhotos(id);}catch{if(uid===catalogState.user?.id&&epoch===storyStudio.epoch)queueStoryCleanup(id);}
    toast('Projeto excluído.');
  }catch{if(epoch===storyStudio.epoch)toast('Não foi possível excluir. Confira a conexão e tente novamente.');}
  finally{if(epoch===storyStudio.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
function queueStoryCleanup(id){try{const key='medcreate-story-cleanup:'+storyStudio.uid,ids=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...new Set([...ids,id])]));}catch{}}
async function retryStoryCleanup(){const uid=storyStudio.uid;try{const key='medcreate-story-cleanup:'+uid,ids=JSON.parse(localStorage.getItem(key)||'[]');for(const id of ids){if(!/^[a-f0-9-]{36}$/.test(id))continue;const check=await catalogClient.from('story_projects').select('id').eq('user_id',uid).eq('id',id).maybeSingle();if(check.error||uid!==catalogState.user?.id)return;if(!check.data)await removeStoryPhotos(id);localStorage.setItem(key,JSON.stringify(JSON.parse(localStorage.getItem(key)||'[]').filter(v=>v!==id)));}}catch{}}
async function storyImage(key){
  const state=storyStudio,uid=state.uid,epoch=state.epoch;
  if(state.cache.has(key))return state.cache.get(key).promise;
  const entry={image:null,promise:null};entry.promise=(async()=>{
    let blob;if(key.startsWith('photo:')){const path=key.slice(6);blob=state.pending.get(path)?.blob;if(!blob){const result=await catalogClient.storage.from('story-photos').download(path);if(result.error)throw result.error;blob=result.data;}}
    else{const sticker=stickers.find(s=>s.id===key.slice(8));if(!sticker)throw new Error('Sticker unavailable');blob=await stickerBlob(sticker);}
    if(uid!==catalogState.user?.id||epoch!==state.epoch)throw new Error('Account changed');const image=await createImageBitmap(blob);
    if(uid!==catalogState.user?.id||epoch!==state.epoch){image.close();throw new Error('Account changed');}entry.image=image;
    if(key.startsWith('photo:')){const photos=[...state.cache.keys()].filter(k=>k.startsWith('photo:')&&k!==key&&state.cache.get(k).image);while(photos.length>2){const old=photos.shift();state.cache.get(old).image.close();state.cache.delete(old);}}
    return image;
  })().catch(error=>{state.cache.delete(key);throw error;});state.cache.set(key,entry);return entry.promise;
}
function storyTextFont(layer){return creationFont(layer.font,layer.size);}
function storyTextLines(ctx,l){ctx.font=storyTextFont(l);const lines=[];for(const paragraph of l.text.split('\n')){let current='';for(const word of paragraph.split(/\s+/)){const test=current?current+' '+word:word;if(current&&ctx.measureText(test).width>l.w*1080){lines.push(current);current=word;}else current=test;}lines.push(current);}return lines;}
function storyLayerBox(ctx,l,images){if(l.type==='text'){const lines=storyTextLines(ctx,l);return {width:l.w*1080,height:Math.max(1,lines.length)*l.size*1.2,lines};}const image=images.get(l.id);return {width:l.w*1080,height:l.w*1080*(image.height/image.width)};}
async function renderStoryToCanvas(p,canvas){
  const uid=storyStudio.uid,epoch=storyStudio.epoch;
  await Promise.all([...new Set(p.layers.filter(l=>l.type==='text').map(storyTextFont))].map(font=>{if(!storyFontPromises.has(font))storyFontPromises.set(font,document.fonts.load(font).catch(()=>[]));return storyFontPromises.get(font);}));
  if(uid!==catalogState.user?.id||epoch!==storyStudio.epoch)throw new Error('Account changed');
  const images=new Map();await Promise.all(p.layers.filter(l=>l.type==='sticker').map(async l=>images.set(l.id,await storyImage('sticker:'+l.sticker_id))));
  if(uid!==catalogState.user?.id||epoch!==storyStudio.epoch)throw new Error('Account changed');
  const photo=p.photo?await storyImage('photo:'+p.photo.path):null;
  const ctx=canvas.getContext('2d');canvas.width=1080;canvas.height=1920;ctx.fillStyle=p.background;ctx.fillRect(0,0,1080,1920);
  if(photo){const scale=Math.max(1080/photo.width,1920/photo.height)*p.photo.zoom,w=photo.width*scale,h=photo.height*scale;ctx.drawImage(photo,(1080-w)*p.photo.x,(1920-h)*p.photo.y,w,h);}
  const boxes=[];
  for(const l of p.layers){const box=storyLayerBox(ctx,l,images);boxes.push({id:l.id,...box,x:l.x*1080,y:l.y*1920,rotation:l.rotation});ctx.save();ctx.translate(l.x*1080,l.y*1920);ctx.rotate(l.rotation*Math.PI/180);
    if(l.type==='text'){ctx.font=storyTextFont(l);ctx.fillStyle=l.color;ctx.textAlign=l.align;ctx.textBaseline='top';const x=l.align==='left'?-box.width/2:l.align==='right'?box.width/2:0;box.lines.forEach((line,i)=>ctx.fillText(line,x,-box.height/2+i*l.size*1.2,box.width));}
    else{const image=images.get(l.id);if(l.color){const colorCanvas=document.createElement('canvas');colorCanvas.width=image.width;colorCanvas.height=image.height;const c=colorCanvas.getContext('2d');c.drawImage(image,0,0);c.globalCompositeOperation='source-in';c.fillStyle=l.color;c.fillRect(0,0,image.width,image.height);ctx.drawImage(colorCanvas,-box.width/2,-box.height/2,box.width,box.height);}else ctx.drawImage(image,-box.width/2,-box.height/2,box.width,box.height);}
    ctx.restore();
  }return boxes;
}
async function drawStoryPreview(){
  if(page!=='stories'||!$('#story-canvas')||storyStudio.view!=='editor')return;
  const token=++storyStudio.draw,epoch=storyStudio.epoch,p=currentStory(),canvas=$('#story-canvas');
  try{const off=document.createElement('canvas'),boxes=await renderStoryToCanvas(p,off);if(token!==storyStudio.draw||epoch!==storyStudio.epoch||!canvas.isConnected)return;
    canvas.getContext('2d').drawImage(off,0,0);storyStudio.boxes=boxes;const message=$('#story-canvas-message');message.textContent=!p.photo&&!p.layers.length?'Escolha uma foto ou adicione seu primeiro elemento.':'';message.hidden=!!p.photo||!!p.layers.length;updateStorySelection();
    const thumb=document.createElement('canvas');thumb.width=90;thumb.height=160;thumb.getContext('2d').drawImage(off,0,0,90,160);p.thumb=thumb.toDataURL('image/jpeg',.7);const button=$(`[data-story-page="${storyStudio.index}"]`);if(button){let img=button.querySelector('img');if(!img){img=new Image();img.alt='';button.prepend(img);}img.src=p.thumb;button.querySelector('.story-thumb-empty')?.remove();}
  }catch{if(token===storyStudio.draw&&epoch===storyStudio.epoch&&$('#story-canvas-message')){$('#story-canvas-message').hidden=false;$('#story-canvas-message').textContent='Não foi possível carregar uma imagem. Confira a conexão e toque em Foto ou no Story para tentar de novo.';}}
}
function updateStorySelection(){const el=$('#story-selection');if(!el)return;const box=storyStudio.boxes?.find(b=>b.id===storyStudio.selection);el.hidden=!box;if(box){Object.assign(el.style,{left:box.x/1080*100+'%',top:box.y/1920*100+'%',width:box.width/1080*100+'%',height:box.height/1920*100+'%',transform:`translate(-50%,-50%) rotate(${box.rotation}deg)`});}}
function mountStoryBuilder(){
  if(storyStudio.view!=='editor')return;recordStoryHistory();void drawStoryPreview();const wrap=$('#story-canvas-wrap');if(!wrap)return;let drag=null;
  wrap.addEventListener('pointerdown',event=>{
    if(storyStudio.busy)return;const r=wrap.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*1080,y=(event.clientY-r.top)/r.height*1920;
    const hit=[...(storyStudio.boxes||[])].reverse().find(b=>{const a=-b.rotation*Math.PI/180,dx=x-b.x,dy=y-b.y;return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=b.width/2&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=b.height/2;});
    storyStudio.selection=hit?.id||null;const layer=selectedStoryLayer();if(layer){storyStudio.tab=layer.type==='text'?'text':'stickers';selectStoryTab(storyStudio.tab);}updateStoryLayersUI();updateStorySelection();
    if(layer)drag={id:layer.id,x:layer.x,y:layer.y,cx:event.clientX,cy:event.clientY,moved:false};else if(currentStory().photo)drag={photo:true,x:currentStory().photo.x,y:currentStory().photo.y,cx:event.clientX,cy:event.clientY,moved:false};
    wrap.setPointerCapture(event.pointerId);wrap.focus({preventScroll:true});
  });
  wrap.addEventListener('pointermove',event=>{if(!drag||storyStudio.busy)return;const r=wrap.getBoundingClientRect(),dx=(event.clientX-drag.cx)/r.width,dy=(event.clientY-drag.cy)/r.height;
    if(Math.abs(dx)+Math.abs(dy)<.005&&!drag.moved)return;drag.moved=true;
    if(drag.photo){const photo=currentStory().photo;photo.x=storyClamp(drag.x-dx,0,1);photo.y=storyClamp(drag.y-dy,0,1);for(const key of ['x','y'])if($('#story-photo-'+key))$('#story-photo-'+key).value=photo[key];}
    else{const l=selectedStoryLayer();if(!l)return;l.x=storyClamp(drag.x+dx,0,1);l.y=storyClamp(drag.y+dy,0,1);}storyChanged(false);void drawStoryPreview();
  });
  const release=()=>{if(drag?.moved)recordStoryHistory();drag=null;};wrap.addEventListener('pointerup',release);wrap.addEventListener('pointercancel',release);
  wrap.addEventListener('keydown',event=>{const l=selectedStoryLayer();if(!l||storyStudio.busy)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();const n=event.shiftKey?10:2;if(event.key==='ArrowLeft')l.x=storyClamp(l.x-n/1080,0,1);if(event.key==='ArrowRight')l.x=storyClamp(l.x+n/1080,0,1);if(event.key==='ArrowUp')l.y=storyClamp(l.y-n/1920,0,1);if(event.key==='ArrowDown')l.y=storyClamp(l.y+n/1920,0,1);storyChanged();void drawStoryPreview();}if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();removeStoryLayer();}});
}
function selectStoryTab(key){storyStudio.tab=key;for(const name of ['photo','text','stickers']){const panel=$('#story-panel-'+name),button=$('#story-tab-'+name);if(panel)panel.hidden=name!==key;if(button){button.setAttribute('aria-selected',String(name===key));button.tabIndex=name===key?0:-1;}}const l=selectedStoryLayer();if($('#story-text'))$('#story-text').value=l?.type==='text'?l.text:'';}
function addStoryText(){const input=$('#story-text'),text=input.value.trim(),p=currentStory();if(!text)return toast('Escreva o texto que deseja adicionar.');if(p.layers.length>=12)return toast('Use até 12 elementos em cada Story.');const l={id:storyUUID(),type:'text',text,font:'sans',size:64,color:'#ffffff',align:'center',x:.5,y:.4,w:.8,rotation:0};p.layers.push(l);storyStudio.selection=l.id;storyChanged();updateStoryLayersUI();void drawStoryPreview();}
function addStorySticker(id){const p=currentStory();if(p.layers.length>=12)return toast('Use até 12 elementos em cada Story.');const l={id:storyUUID(),type:'sticker',sticker_id:id,x:.5,y:.6,w:.45,rotation:0,color:null};p.layers.push(l);storyStudio.selection=l.id;storyChanged();updateStoryLayersUI();void drawStoryPreview();}
function removeStoryLayer(){const p=currentStory();p.layers=p.layers.filter(l=>l.id!==storyStudio.selection);storyStudio.selection=null;storyChanged();updateStoryLayersUI();void drawStoryPreview();}
async function prepareStoryPhoto(file,projectId){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw new Error('Use fotos JPG, PNG ou WebP com até 15 MB cada.');
  const image=await createImageBitmap(file);try{
    if(image.width*image.height>48000000)throw new Error('Esta foto tem resolução muito alta. Escolha uma versão menor.');
    const scale=Math.min(1,2560/Math.max(image.width,image.height)),c=document.createElement('canvas');c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);const ctx=c.getContext('2d');ctx.fillStyle='#EDE3D6';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);
    let blob;for(const quality of [.88,.76,.62]){blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality));if(blob?.size<=2097152)break;}if(!blob||blob.size>2097152)throw new Error('Escolha uma foto menor para continuar.');
    const thumb=document.createElement('canvas');thumb.width=90;thumb.height=160;const ts=Math.max(90/c.width,160/c.height);thumb.getContext('2d').drawImage(c,(90-c.width*ts)/2,(160-c.height*ts)/2,c.width*ts,c.height*ts);
    return {path:storyStudio.uid+'/'+projectId+'/'+storyUUID()+'.jpg',blob,thumb:thumb.toDataURL('image/jpeg',.7)};
  }finally{image.close();}
}
async function importStoryPhotos(files,mode){
  if(storyStudio.busy||!files.length)return;const state=storyStudio,uid=state.uid,epoch=state.epoch,project=state.project,room=mode==='replace'?1:10-project.document.pages.length+(!currentStory().photo&&!currentStory().layers.length?1:0);
  if(files.length>room)return toast('Esta sequência comporta até 10 Stories. Selecione menos fotos.');setStoryBusy(true);
  try{const prepared=[];for(const file of files){prepared.push(await prepareStoryPhoto(file,project.id));if(uid!==catalogState.user?.id||epoch!==state.epoch)return;}
    const initial=state.index;let first=true;for(const photo of prepared){state.pending.set(photo.path,{blob:photo.blob,uploaded:false});let p;if(mode==='replace'||(first&&!currentStory().photo&&!currentStory().layers.length))p=currentStory();else{p=storyPageData();project.document.pages.push(p);}p.photo={path:photo.path,x:.5,y:.5,zoom:1};p.thumb=photo.thumb;first=false;}state.index=initial;state.selection=null;storyChanged();toast('Fotos adicionadas. Salve o projeto para guardar na conta.');
  }catch(error){if(epoch===state.epoch)toast(error.message?.startsWith('Use fotos')||error.message?.startsWith('Escolha')||error.message?.startsWith('Esta foto')?error.message:'Não foi possível abrir a foto. Tente outra imagem.');}
  finally{if(epoch===state.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
function storyReorder(from,to){const pages=storyStudio.project.document.pages;if(from===to||to<0||to>=pages.length)return;const [p]=pages.splice(from,1);pages.splice(to,0,p);storyStudio.index=to;storyStudio.selection=null;storyChanged();refreshStoryScreen();}
let storyDragging=null;
document.addEventListener('dragstart',e=>{const b=e.target.closest('[data-story-drag]');if(!b||storyStudio.busy)return;storyDragging=Number(b.dataset.storyDrag);e.dataTransfer.setData('text/plain',String(storyDragging));e.dataTransfer.effectAllowed='move';});
document.addEventListener('dragover',e=>{if(storyDragging!==null&&e.target.closest('[data-story-page]'))e.preventDefault();});
document.addEventListener('drop',e=>{const b=e.target.closest('[data-story-page]');if(storyDragging===null||!b)return;e.preventDefault();const from=storyDragging;storyDragging=null;storyReorder(from,Number(b.dataset.storyPage));});
document.addEventListener('dragend',()=>storyDragging=null);
function storyUndo(direction){const i=storyStudio.historyIndex+direction;if(i<0||i>=storyStudio.history.length)return;storyStudio.historyIndex=i;const saved=JSON.parse(storyStudio.history[i]);storyStudio.project.document=saved.document;storyStudio.index=saved.index;storyStudio.selection=null;storyStudio.dirty=true;storyStudio.revision++;refreshStoryScreen();}
const storyCrcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function storyZip(files){
  let offset=0;const pieces=[],directory=[];const encoder=new TextEncoder();
  for(const {name,bytes} of files){const filename=encoder.encode(name);let crc=0xffffffff;for(const byte of bytes)crc=storyCrcTable[(crc^byte)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
    const local=new Uint8Array(30+filename.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,filename.length,true);local.set(filename,30);pieces.push(local,bytes);
    const central=new Uint8Array(46+filename.length),c=new DataView(central.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,filename.length,true);c.setUint32(42,offset,true);central.set(filename,46);directory.push(central);offset+=local.length+bytes.length;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer),length=directory.reduce((sum,b)=>sum+b.length,0);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,length,true);e.setUint32(16,offset,true);return new Blob([...pieces,...directory,end],{type:'application/zip'});
}
async function prepareStoryImages(all){
  const state=storyStudio,uid=state.uid,epoch=state.epoch,key=storyDeliveryKey(all),index=state.index,pages=structuredClone(all?state.project.document.pages:[currentStory()]),format=state.format,files=[];
  const check=()=>{if(uid!==catalogState.user?.id||epoch!==state.epoch||key!==storyDeliveryKey(all))throw new Error('Story changed');};
  for(let i=0;i<pages.length;i++){
    check();const status=$('#story-export-status');if(status)status.textContent=`Preparando imagem ${i+1} de ${pages.length}…`;
    const c=document.createElement('canvas');try{
      await renderStoryToCanvas(pages[i],c);check();const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error()),'image/'+format,.95));check();
      const name='medcreate-story-'+String(all?i+1:index+1).padStart(2,'0')+'.'+(format==='jpeg'?'jpg':'png');
      files.push(new File([blob],name,{type:blob.type,lastModified:Date.now()+i*1000}));
    }finally{c.width=c.height=1;}
  }
  check();return {key,all,files};
}
async function saveNativeStoryPages(all){
 if(storyStudio.busy)return;if(storyHasEmptyPages(all))return toast('Adicione uma foto, texto ou sticker em cada Story antes de salvar.');
 const uid=storyStudio.uid,epoch=storyStudio.epoch;setStoryBusy(true);storyDeliveryFeedback('Salvando na galeria…');
 try{const {files}=await prepareStoryImages(all);const count=await MedNative.saveFiles(files,{isCurrent:()=>uid===catalogState.user?.id&&epoch===storyStudio.epoch});if(epoch===storyStudio.epoch)storyDeliveryFeedback(count===1?'Story salvo na galeria.':count+' Stories salvos na galeria.');}
 catch(error){if(epoch===storyStudio.epoch)storyDeliveryFeedback(error.message||'Não foi possível salvar. Sua montagem continua aqui.');}
 finally{if(epoch===storyStudio.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
function storyHasEmptyPages(all){return (all?storyStudio.project.document.pages:[currentStory()]).some(p=>!p.photo&&!p.layers.length);}
function storyDeliveryFeedback(message){storyDelivery.feedback=message;const el=$('#story-delivery-status');if(el)el.textContent=message;}
async function shareReadyStoryImages(batch){
  if(batch.key!==storyDeliveryKey(batch.all))return;
  const epoch=storyStudio.epoch;
  if(!navigator.canShare?.({files:batch.files}))return storyDeliveryFeedback('Este navegador não consegue enviar essas imagens juntas. Tente salvar um Story por vez ou use as outras formas de baixar.');
  try{
    // Do not await anything before share: WebKit requires an active user gesture.
    // The OS owns this menu. Do not lock editing while awaiting its result: some
    // iOS versions do not settle the promise after saving to Photos.
    await navigator.share({files:batch.files});
    if(epoch===storyStudio.epoch&&batch.key===storyDeliveryKey(batch.all))storyDeliveryFeedback('Menu fechado. Se escolheu Salvar imagens, confira a sequência no Fotos.');
  }catch(error){
    if(epoch!==storyStudio.epoch||batch.key!==storyDeliveryKey(batch.all))return;
    if(error.name==='AbortError')storyDeliveryFeedback('Envio cancelado. As imagens continuam prontas para tentar novamente.');
    else storyDeliveryFeedback('As imagens estão prontas. Toque em Salvar sequência ou Salvar este Story novamente para abrir o menu. Se não abrir, tente pelo Safari.');
  }
}
async function shareStoryPages(all){
  if(window.MedNative?.enabled)return saveNativeStoryPages(all);
  if(storyStudio.busy)return;
  if(storyHasEmptyPages(all))return toast('Adicione uma foto, texto ou sticker em cada Story antes de salvar.');
  if(!storyCanShareFiles())return storyDeliveryFeedback('O compartilhamento de imagens não está disponível neste navegador. Abra no Safari do iPhone ou use as opções de download.');
  const cached=storyDelivery.ready;
  if(cached?.key===storyDeliveryKey(all))return shareReadyStoryImages(cached);
  const epoch=storyStudio.epoch;let batch;setStoryBusy(true);storyDeliveryFeedback('Preparando suas imagens…');
  try{batch=await prepareStoryImages(all);storyDelivery.ready=batch;}
  catch{if(epoch===storyStudio.epoch)storyDeliveryFeedback('Não foi possível preparar as imagens. Confira a conexão e tente novamente. Sua montagem continua aqui.');}
  finally{if(epoch===storyStudio.epoch){setStoryBusy(false);refreshStoryScreen();}}
  if(!batch||epoch!==storyStudio.epoch)return;
  // A slow render can outlive iOS activation. Keep the files and request a fresh tap.
  if(navigator.userActivation?.isActive===false){storyDeliveryFeedback('Imagens prontas. Toque novamente em '+(all?'Salvar sequência':'Salvar este Story')+' para abrir o menu do celular.');return;}
  return shareReadyStoryImages(batch);
}
async function exportStoryPages(all){
  if(window.MedNative?.enabled)return saveNativeStoryPages(all);
  if(storyStudio.busy)return;const epoch=storyStudio.epoch;
  if(storyHasEmptyPages(all))return toast('Adicione uma foto, texto ou sticker em cada Story antes de baixar.');setStoryBusy(true);
  try{
    const {files}=await prepareStoryImages(all);
    const archive=all?await Promise.all(files.map(async file=>({name:file.name,bytes:new Uint8Array(await file.arrayBuffer())}))):null;
    if(epoch!==storyStudio.epoch)return;download(all?storyZip(archive):files[0],all?'medcreate-stories.zip':files[0].name);toast(all?'Sequência pronta. Os arquivos estão numerados no ZIP.':'Story pronto para publicar.');
  }catch{if(epoch===storyStudio.epoch)toast('Não foi possível exportar. Confira a conexão e tente novamente. Sua montagem continua aqui.',7000);}
  finally{if(epoch===storyStudio.epoch){setStoryBusy(false);refreshStoryScreen();}}
}
async function storyFromPlan(id){
  if(storyStudio.busy)return;const row=planner.rows.find(r=>r.id===id);if(!row)return;capturePlanForm();if(planner.draft&&['title','scenes','topic'].some(k=>JSON.stringify(row[k])!==JSON.stringify(planner.draft[k])))return toast('Salve as alterações do roteiro antes de montar a sequência.');
  storyEnsure();if(storyStudio.dirty&&!confirm('Abrir a sequência deste roteiro? Salve o projeto atual para guardá-lo.'))return;
  const pages=row.scenes.map(scene=>{const p=storyPageData();if(scene.text.trim())p.layers.push({id:storyUUID(),type:'text',text:scene.text,font:'sans',size:Math.max(24,Math.min(64,Math.floor(1200/Math.max(1,Math.ceil(scene.text.length/30))))),color:'#ffffff',align:'center',x:.5,y:.4,w:.8,rotation:0});if(scene.sticker_id&&stickers.some(s=>s.id===scene.sticker_id))p.layers.push({id:storyUUID(),type:'sticker',sticker_id:scene.sticker_id,x:.5,y:.7,w:.45,rotation:0,color:null});return p;});
  clearStoryDelivery();Object.assign(storyStudio,{project:{id:storyUUID(),title:row.title.slice(0,100),document:{version:1,pages}},index:0,selection:null,view:'editor',dirty:true,history:[],historyIndex:-1});recordStoryHistory();$('#plan-dialog').close();navigate('stories');toast('Roteiro importado. Adicione fotos e ajuste cada Story.');
}
document.addEventListener('click',async event=>{
  const b=event.target.closest('button');if(!b)return;if(b.dataset.storyFromPlan){await storyFromPlan(b.dataset.storyFromPlan);return;}
  if(page!=='stories'||!storyStudio.project||storyStudio.busy)return;const p=currentStory(),l=selectedStoryLayer();
  if(b.dataset.storyView){storyStudio.view=b.dataset.storyView;refreshStoryScreen();if(storyStudio.view==='projects')void loadStoryProjects(true);return;}
  if(b.hasAttribute('data-story-reload'))return void loadStoryProjects(true);
  if(b.hasAttribute('data-story-new'))return newStoryProject();
  if(b.dataset.storyOpen)return void openStoryProject(b.dataset.storyOpen);
  if(b.dataset.storyDelete)return void deleteStoryProject(b.dataset.storyDelete);
  if(b.hasAttribute('data-story-save'))return void saveStoryProject();
  if(b.dataset.storyExport)return void exportStoryPages(b.dataset.storyExport==='all');
  if(b.dataset.storyShare)return void shareStoryPages(b.dataset.storyShare==='all');
  if(b.dataset.storyTab){selectStoryTab(b.dataset.storyTab);if(b.dataset.storyTab==='photo')void drawStoryPreview();return;}
  if(b.hasAttribute('data-story-preview')){$('#story-canvas-wrap')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return;}
  if(b.hasAttribute('data-story-page')){storyStudio.index=Number(b.dataset.storyPage);storyStudio.selection=null;refreshStoryScreen();return;}
  if(b.hasAttribute('data-story-add')){if(storyStudio.project.document.pages.length>=10)return toast('Use até 10 Stories por sequência.');storyStudio.project.document.pages.push(storyPageData());storyStudio.index=storyStudio.project.document.pages.length-1;storyStudio.selection=null;storyChanged();refreshStoryScreen();return;}
  if(b.hasAttribute('data-story-duplicate-page')){if(storyStudio.project.document.pages.length>=10)return toast('Use até 10 Stories por sequência.');const copy=structuredClone(p);copy.id=storyUUID();copy.layers.forEach(l=>l.id=storyUUID());storyStudio.project.document.pages.splice(++storyStudio.index,0,copy);storyStudio.selection=null;storyChanged();refreshStoryScreen();return;}
  if(b.hasAttribute('data-story-remove-page')){if(storyStudio.project.document.pages.length<=1)return;if((p.photo||p.layers.length)&&!confirm('Remover este Story da sequência?'))return;storyStudio.project.document.pages.splice(storyStudio.index,1);storyStudio.index=Math.min(storyStudio.index,storyStudio.project.document.pages.length-1);storyStudio.selection=null;storyChanged();refreshStoryScreen();return;}
  if(b.dataset.storyMove)return storyReorder(storyStudio.index,storyStudio.index+Number(b.dataset.storyMove));
  if(b.hasAttribute('data-story-photo')||b.hasAttribute('data-story-import')){const input=$('#story-photo-input');input.dataset.mode=b.hasAttribute('data-story-import')?'sequence':'replace';input.multiple=input.dataset.mode==='sequence';input.click();return;}
  if(b.hasAttribute('data-story-photo-remove')){p.photo=null;storyChanged();refreshStoryScreen();return;}
  if(b.hasAttribute('data-story-text-add'))return addStoryText();
  if(b.dataset.storySticker)return addStorySticker(b.dataset.storySticker);
  if(b.dataset.storySelect){storyStudio.selection=b.dataset.storySelect;selectStoryTab(selectedStoryLayer().type==='text'?'text':'stickers');updateStoryLayersUI();updateStorySelection();return;}
  if(b.hasAttribute('data-story-original-color')&&l){l.color=null;storyChanged();updateStoryLayersUI();void drawStoryPreview();return;}
  if(b.hasAttribute('data-story-layer-remove'))return removeStoryLayer();
  if(b.hasAttribute('data-story-layer-copy')&&l){if(p.layers.length>=12)return toast('Use até 12 elementos em cada Story.');const copy={...structuredClone(l),id:storyUUID(),x:storyClamp(l.x+.04,0,1),y:storyClamp(l.y+.04,0,1)};p.layers.push(copy);storyStudio.selection=copy.id;storyChanged();updateStoryLayersUI();void drawStoryPreview();return;}
  if(b.dataset.storyLayerStep&&l){const from=p.layers.indexOf(l),to=storyClamp(from+Number(b.dataset.storyLayerStep),0,p.layers.length-1);p.layers.splice(from,1);p.layers.splice(to,0,l);storyChanged();updateStoryLayersUI();void drawStoryPreview();return;}
  if(b.hasAttribute('data-story-undo'))storyUndo(-1);if(b.hasAttribute('data-story-redo'))storyUndo(1);
});
document.addEventListener('input',event=>{
  if(page!=='stories'||storyStudio.busy)return;const t=event.target,p=currentStory(),l=selectedStoryLayer();if(!p)return;
  if(t.id==='story-title'){storyStudio.project.title=t.value;storyChanged(false);return;}
  if(t.id==='story-sticker-search'){storyStudio.query=t.value;$('#story-sticker-picker').innerHTML=storyStickerPicker();return;}
  if(t.id==='story-format'){clearStoryDelivery();storyStudio.format=t.value;return;}
  if(t.id==='story-text'){if(l?.type!=='text')return;l.text=t.value;if(!l.text.trim()){l.text=' ';}storyChanged();$('#story-layer-list').innerHTML=storyLayersList();void drawStoryPreview();return;}
  if(t.id==='story-background')p.background=t.value;
  else if(t.id.startsWith('story-photo-')&&p.photo){const key=t.id.slice(12);if(['x','y','zoom'].includes(key))p.photo[key]=Number(t.value);else return;}
  else if(t.id.startsWith('story-layer-')&&l){const key=t.id.slice(12),map={width:'w',rotation:'rotation',size:'size',font:'font',align:'align',color:'color'};if(!map[key])return;l[map[key]]=['width','rotation','size'].includes(key)?Number(t.value):t.value;}
  else return;storyChanged();void drawStoryPreview();
});
document.addEventListener('change',event=>{if(event.target.id==='story-photo-input')void importStoryPhotos([...event.target.files],event.target.dataset.mode);});
document.addEventListener('keydown',event=>{const tab=event.target.closest('[data-story-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const names=['photo','text','stickers'],index=names.indexOf(storyStudio.tab),next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;selectStoryTab(names[next]);$('#story-tab-'+names[next]).focus();});
window.addEventListener('beforeunload',event=>{if(storyStudio.dirty){event.preventDefault();event.returnValue='';}});
