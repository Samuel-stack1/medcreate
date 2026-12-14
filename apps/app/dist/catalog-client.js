/* MEDCREATE: publishable key only. Authorization is enforced by Supabase RLS. */
const catalogOrigin='https://lufigftqdgksjvacpllq.supabase.co';
const publishableKey='sb_publishable_u_wvq0w_bpjMmRiqQtDn4g_wMT3R2FQ';
const authStorageKey='sb-lufigftqdgksjvacpllq-auth-token';
const catalogClient=window.supabase.createClient(catalogOrigin,publishableKey,{
  auth:{storageKey:authStorageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
});
const catalogState={user:null,admin:false,access:false,loading:true,error:'',collections:[],rows:[],authMode:'login',request:0,urls:new Map()};
const originalRender=render,originalSvg=svg,originalProfilePage=profilePage,originalMorePage=morePage;
const approvedCollectionCovers=collections.map(c=>({...c}));
function restoreCollectionCovers(){collections.splice(0,collections.length,...approvedCollectionCovers.map(c=>({...c})));}
stickers.splice(0);favorites=[];
const safe=escapeHTML;
const recoveryKey='studiomed-password-recovery';
const callbackUrl=new URL(location.href);
const callbackHash=new URLSearchParams(callbackUrl.hash.slice(1));
const callbackError=callbackHash.has('error')?callbackHash:callbackUrl.searchParams;
let authFormBusy=false;
function authRedirect(type){
  // Email links open in the browser. A local Capacitor origin cannot receive them.
  const origin=window.MedNative?.enabled?'https://app.sejamedcreate.com.br':location.origin;
  return new URL('/?auth='+encodeURIComponent(type),origin).href;
}
function recoverySessionId(session){
  try{return JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).session_id||null;}
  catch{return null;}
}
function recoveryRequired(session){
  const id=recoverySessionId(session);
  return id&&sessionStorage.getItem(recoveryKey)===id;
}
function requirePassword(session){
  const id=recoverySessionId(session);
  if(id)sessionStorage.setItem(recoveryKey,id);
  catalogState.authMode='password';
}
function cleanAuthUrl(){
  const url=new URL(location.href);
  ['auth','token_hash','type','code','error','error_code','error_description'].forEach(key=>url.searchParams.delete(key));
  url.hash='acesso';history.replaceState(null,'',url);
}
function clearAccount(){
  if(window.MedNative?.enabled&&catalogState.user?.id)void MedNative.reminders.clear().catch(()=>{});
  closeFontPicker();
  resetStoryBuilder();
  resetTeleprompter();
  planReset();
  accountLibrary.epoch++;accountLibrary.loaded=false;accountLibrary.busy.clear();
  catalogState.user=null;catalogState.admin=false;catalogState.access=false;catalogState.subscription=null;
  catalogState.rows=[];catalogState.collections=[];catalogState.urls.clear();
  switchLocalAccount(null);restoreCollectionCovers();stickers.splice(0);favorites=[];
  $('#detail').close();$('#detail-content').replaceChildren();
  $('#delete-account-dialog').close();$('#delete-account-form').reset();
}
function previewSource(value){
  try{
    const url=new URL(value);
    if(url.origin===catalogOrigin&&/^\/storage\/v1\/object\/(?:public\/sticker-previews|sign\/sticker-originals)\//.test(url.pathname))return url.href;
  }catch{}
  return '';
}

function remoteMessage(error){
  const code=error?.code||'',msg=error?.message||'';
  if(code==='captcha_required')return 'Aguarde a verificação de segurança e confirme, se solicitado.';
  if(code==='captcha_failed'||code==='captcha_verification_failed')return 'A verificação expirou. Confirme novamente e tente de novo.';
  if(code==='account_rate_limit')return 'Muitas alterações em pouco tempo. Aguarde um minuto e tente novamente.';
  if(msg==='account_quota_exceeded')return 'Não foi possível sincronizar os itens da conta. Seus itens continuam salvos. Tente novamente.';
  if(msg==='active_access_required')return 'Seu acesso não está ativo. Seus itens salvos continuam na sua conta.';
  if(code==='invalid_credentials'||/invalid login credentials/i.test(msg))return 'E-mail ou senha incorretos.';
  if(code==='email_not_confirmed'||/email not confirmed/i.test(msg))return 'Confirme seu e-mail antes de entrar. Você pode usar o link recebido abaixo.';
  if(code==='over_email_send_rate_limit'||/rate limit/i.test(msg))return 'Aguarde um pouco antes de pedir outro e-mail.';
  if(code==='email_address_not_authorized')return 'O envio de e-mails precisa ser configurado pelo administrador do MEDCREATE.';
  if(['otp_expired','flow_state_expired','flow_state_not_found','bad_code_verifier','invalid_confirmation'].includes(code))return 'Esse link ou código expirou, já foi usado ou é inválido. Peça um novo e-mail.';
  if(code==='same_password')return 'Escolha uma senha diferente da anterior.';
  if(code==='weak_password')return 'Use uma senha mais forte, com pelo menos 8 caracteres.';
  if(code==='user_already_exists')return 'Já existe uma conta com esse e-mail. Entre ou recupere a senha.';
  if(code==='40001')return 'Este sticker mudou em outra janela. Atualize o catálogo antes de editar novamente.';
  if(code==='42501')return 'Sua conta não tem permissão para esta ação.';
  if(error?.name==='AuthRetryableFetchError'||/fetch|network/i.test(msg))return 'Sem conexão com o MEDCREATE. Confira sua internet e tente de novo.';

  return 'Não foi possível concluir. Tente novamente em instantes.';
}
function accessLogo(){return '<div class="access-logo"><img class="medcreate-logo" src="assets/medcreate-logo.svg?v=20261126" alt="MEDCREATE" width="2428" height="376"></div>';}
accessPage=function(){
  const mode=catalogState.authMode;
  const titles={recovery:'Recuperar senha',confirm:'Confirmar e-mail',password:'Nova senha'};
  return `<section class="access-screen">${accessLogo()}<form class="account-form" id="catalog-auth-form" data-mode="${mode}" aria-label="${titles[mode]||'Entrar'}">
  ${mode!=='login'?`<h1>${titles[mode]}</h1>`:''}
  ${mode!=='password'?'<label for="auth-email">E-mail</label><input class="field" id="auth-email" name="email" type="email" autocomplete="email" required placeholder="Seu e-mail">':''}
  ${['login','password'].includes(mode)?`<label for="auth-password">${mode==='password'?'Nova senha':'Senha'}</label><input class="field" id="auth-password" name="password" type="password" autocomplete="${mode==='login'?'current-password':'new-password'}" minlength="${mode==='login'?1:8}" maxlength="128" required placeholder="${mode==='login'?'Sua senha':'Pelo menos 8 caracteres'}">`:''}
  ${mode==='confirm'?'<label for="auth-token">Código ou link do e-mail</label><input class="field" id="auth-token" name="token" required autocomplete="one-time-code" placeholder="Cole aqui">':''}
  <p id="auth-feedback" role="status" aria-live="polite">${safe(catalogState.error)}</p><button class="primary" type="submit">${({login:'Entrar',recovery:'Enviar',confirm:'Confirmar',password:'Salvar senha'})[mode]}</button>
  <div class="account-options">${mode==='login'?'<button type="button" data-auth-mode="recovery">Esqueci minha senha</button>':mode==='password'?'<button type="button" data-account="logout">Sair</button>':'<button type="button" data-auth-mode="login">Voltar para entrar</button>'}</div>
  ${mode==='recovery'?'<button class="access-confirm-link" type="button" data-auth-mode="confirm">Já recebi o e-mail</button>':''}
  </form></section>`;
};
function renderAccessGate(content,gate='auth'){
  page='acesso';document.body.dataset.view='acesso';document.body.dataset.gate=gate;
  $('#nav').innerHTML='';$('#main').innerHTML=content;
}
function accessPendingPage(){
  const status=accessStatus();
  const message=status.label==='Acesso pendente'?'Entre com o mesmo e-mail usado na compra.':'Confira a situação do seu acesso no perfil.';
  return `<section class="access-screen access-pending">${accessLogo()}<h1>${safe(status.label)}</h1>
    <p>${safe(message)}</p>
    <button class="primary" data-catalog-retry>Verificar acesso</button>
    <button class="text-link" data-page="perfil">Meu perfil</button>
    <button class="text-link" data-account="logout">Sair da conta</button>
  </section>`;
}
function accessUnavailablePage(){
  return `<section class="access-screen access-pending">${accessLogo()}<h1>Não deu para verificar seu acesso</h1>
    <p role="alert">${safe(catalogState.error)}</p>
    <button class="primary" data-catalog-retry>Tentar novamente</button>
    ${catalogState.user?'<button class="text-link" data-page="perfil">Meu perfil</button>':''}
  </section>`;
}
function accessStatus(){
  const {user,admin,access,error,subscription}=catalogState;
  const open=admin||access;
  const labels={ending:'Renovação desativada',expired:'Assinatura vencida',overdue:'Pagamento pendente',
    refunded:'Pagamento estornado',canceled:'Assinatura encerrada',scheduled:'Aguardando início'};
  const label=admin?'Acesso administrativo':error?'Acesso indisponível':
    (access?subscription?.status==='ending'?labels.ending:'Acesso ativo':labels[subscription?.status]||'Acesso pendente');
  const plan=subscription?.months===1?'Mensal':subscription?.months===12?'Anual':'';
  const endDate=subscription?.ends_at?new Date(subscription.ends_at):null;
  const period=endDate&&Number.isFinite(endDate.getTime())
    ?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeZone:'America/Sao_Paulo'}).format(endDate):'';
  const periodLabel=['active','ending','scheduled'].includes(subscription?.status)?'Acesso até':'Período encerrado em';
  return {open,admin,email:user?.email||'',label,plan,period,periodLabel};
}
profilePage=function(){return originalProfilePage(accessStatus());};
morePage=function(){return originalMorePage(accessStatus());};
svg=function(s){if(!s?.remote)return originalSvg(s);const src=previewSource(s.previewUrl);return src?`<img class="remote-sticker" src="${safe(src)}" alt="${safe(s.title)}" loading="lazy" width="${safe(s.width_px)}" height="${safe(s.height_px)}">`:'<span class="asset-unavailable">Prévia indisponível</span>';};
filtered=function(){return stickers.filter(s=>(filter==='Todos'||s.categories.includes(filter))&&(sort==='Todos'||(sort==='Favoritos'?favorites.includes(s.id):sort==='Novidades'?s.tag==='Novidades':favorites.includes(s.id)))&&(!query||normalize(s.title+' '+s.categories.join(' ')+' '+s.tags.join(' ')).includes(normalize(query)))&&(page!=='favoritos'||favorites.includes(s.id)));};
card=function(s,i=0){return `<article class="sticker-card" style="--card-delay:${Math.min(i,8)*35}ms"><button class="sticker-art" data-detail="${safe(s.id)}" aria-label="Ampliar ${safe(s.title)}">${svg(s)}<span class="preview-hint">Ampliar ↗</span></button><button class="favorite ${favorites.includes(s.id)?'selected':''}" data-fav="${safe(s.id)}" aria-label="${favorites.includes(s.id)?'Remover dos':'Adicionar aos'} favoritos" aria-pressed="${favorites.includes(s.id)}">${icon('heart')}</button><div class="card-info"><button class="copy-small" data-copy="${safe(s.id)}" aria-label="Copiar ${safe(s.title)}">${icon('copy')}<span>Copiar</span></button><button class="sticker-tone-open" data-detail="${safe(s.id)}" aria-label="Alterar cor de ${safe(s.title)}">${icon('palette')}<span>Cor</span></button></div></article>`;};
function catalogNotice(){return `<div class="catalog-notice" role="status">${catalogState.loading?'<span class="catalog-spinner" aria-hidden="true"></span>Carregando seu catálogo…':catalogState.error?`${safe(catalogState.error)} <button data-catalog-retry>Tentar novamente</button>`:!stickers.length?'As primeiras coleções estão sendo preparadas. Em breve, seus stickers estarão aqui.':''}</div>`;}
render=function(p){
  if(p==='colecao/harmonizacao'){p='colecao/procedimentos';history.replaceState(null,'',location.pathname+location.search+'#'+p);}
  if(page==='teleprompter'&&(p!=='teleprompter'||catalogState.loading||(!catalogState.admin&&!catalogState.access)))tpLeave();
  if(catalogState.loading){
    page=p||'acesso';document.body.dataset.gate='checking';document.body.dataset.view='acesso';$('#nav').innerHTML='';
    $('#main').innerHTML=`<section class="access-screen access-checking">${accessLogo()}<span class="catalog-spinner" role="status" aria-label="Verificando acesso"></span></section>`;return;
  }
  if(p==='ajuda'&&catalogState.authMode!=='password'&&!catalogState.admin&&!catalogState.access){
    renderAccessGate(helpPage(),'pending');page='ajuda';document.body.dataset.view='ajuda';window.scrollTo(0,0);return;
  }
  if(catalogState.authMode==='password'||(!catalogState.user&&!catalogState.unavailable)){
    renderAccessGate(accessPage());
    if(location.hash!=='#acesso')history.replaceState(null,'',location.pathname+location.search+'#acesso');
    return;
  }
  if(!catalogState.admin&&!catalogState.access){
    if(p==='perfil'&&catalogState.user){
      renderAccessGate(profilePage(),'pending');page='perfil';document.body.dataset.view='perfil';window.scrollTo(0,0);
    }else if(catalogState.unavailable){
      renderAccessGate(accessUnavailablePage(),'pending');page=p;
    }else{
      renderAccessGate(accessPendingPage(),'pending');
      if(location.hash!=='#acesso')history.replaceState(null,'',location.pathname+location.search+'#acesso');
    }
    return;
  }
  const legacyDestination={embaixadoras:'catalogo',comunidade:'inicio',mais:'perfil'};
  if(Object.hasOwn(legacyDestination,p)){
    p=legacyDestination[p];
    history.replaceState(null,'',location.pathname+location.search+'#'+p);
  }
  document.body.dataset.gate='open';
  if(p==='acesso')p=catalogState.admin?'administrar':'inicio';
  if(p==='administrar'){
    originalRender('perfil');page='administrar';document.body.dataset.view='administrar';$('#crumb').textContent='Administrar stickers';
    $('#main').innerHTML=catalogState.loading?catalogNotice():!catalogState.user?accessPage():!catalogState.admin?'<section class="account-page"><h1>Acesso reservado.</h1><p>Esta conta não tem permissão para administrar o catálogo.</p><button class="secondary" data-page="catalogo">Voltar ao catálogo</button></section>':adminPage();
    if(catalogState.admin)drawAdminRows();return;
  }
  if(p==='teleprompter'&&page==='teleprompter'&&tpBusy()&&$('#tp-camera')){tpSync();return;}
  originalRender(p);
  if(p==='stories'){void loadStoryProjects();void retryStoryCleanup();}
  if((window.MedNative?.enabled||['planejar','inicio'].includes(page))&&!planner.loading&&!planner.error)void loadPlans();
  if(['inicio','buscar','catalogo','favoritos'].includes(page)||page.startsWith('colecao/')){
    if(catalogState.loading||catalogState.error||!stickers.length)$('#main').insertAdjacentHTML('afterbegin',catalogNotice());
  }
};
async function signedAsset(path){
  const uid=catalogState.user?.id;if(!uid||!path)throw new Error('Sticker unavailable');
  const cached=catalogState.urls.get(path);if(cached&&cached.expires>Date.now())return cached.url;
  const lifetime=catalogState.subscription?.ends_at&&!catalogState.admin?60:600;
  const {data,error}=await catalogClient.storage.from('sticker-originals').createSignedUrl(path,lifetime);if(error)throw error;
  if(catalogState.user?.id!==uid)throw new Error('Account changed');
  catalogState.urls.set(path,{url:data.signedUrl,expires:Date.now()+(lifetime-10)*1000});return data.signedUrl;
}
stickerBlob=async function(sticker){
  const uid=catalogState.user?.id;
  if(!sticker?.remote||!uid)throw new Error('Sticker unavailable');
  const path=sticker.original_path;
  const fetchOriginal=async()=>fetch(await signedAsset(path),{cache:'no-store'});
  let response=await fetchOriginal();
  if([401,403,404].includes(response.status)&&catalogState.user?.id===uid){
    catalogState.urls.delete(path);
    response=await fetchOriginal();
  }
  if(!response.ok)throw new Error('Download failed');
  const blob=await response.blob();
  if(catalogState.user?.id!==uid||blob.type!=='image/png')throw new Error('Invalid image');
  return blob;
};
showDetail=function(id){
  const s=stickers.find(x=>x.id===id);if(!s)return;
  $('#detail-content').innerHTML=`<div class="sticker-detail-eyebrow">${safe(s.cat)}</div><div class="detail-art" id="tone-art">${svg(s)}</div><div class="detail-title-row"><h2>${safe(s.title)}</h2><button class="detail-favorite ${favorites.includes(id)?'selected':''}" data-fav="${safe(id)}" aria-pressed="${favorites.includes(id)}" aria-label="Salvar nos favoritos">${icon('heart')}</button></div>${toneControls()}<div class="detail-actions"><button class="primary" data-tone-export="copy">${icon('copy')} Copiar sticker</button><button class="secondary" data-tone-export="download">${icon('download')} Baixar PNG</button></div><p class="notice">O fundo aparece só na prévia. O PNG continua transparente.</p><p class="asset-feedback" id="tone-feedback" role="status"></p>`;$('#detail').showModal();initStickerTone(id);
};
async function downloadCatalogSticker(button){
  if(button.disabled)return;
  const userId=catalogState.user?.id;
  const feedback=$('.asset-feedback');
  button.disabled=true;button.setAttribute('aria-busy','true');
  feedback.textContent='Preparando seu PNG…';
  try{
    const blob=await stickerBlob(stickers.find(sticker=>sticker.id===button.dataset.download));
    if(catalogState.user?.id!==userId||!button.isConnected)return;
    await download(blob,'medcreate-sticker.png');feedback.textContent=window.MedNative?.enabled?'Sticker salvo na galeria.':'PNG pronto.';
  }catch(error){
    if(button.isConnected&&catalogState.user?.id===userId){
      feedback.textContent=error instanceof TypeError||!navigator.onLine
        ?'A conexão caiu. Quando voltar, toque em Baixar PNG de novo.'
        :'Não foi possível baixar o PNG. Tente novamente.';
    }
  }finally{
    button.disabled=false;button.removeAttribute('aria-busy');
  }
}
function catalogVisibleSlugs(collectionRows,stickerRows,memberships){
  const published=new Set(stickerRows.filter(s=>s.status==='published').map(s=>s.id));
  const populated=new Set(memberships.filter(link=>published.has(link.sticker_id)).map(link=>link.collection_id));
  return new Set(collectionRows.filter(c=>c.status==='published'&&populated.has(c.id)&&!['odonto','odontologia','harmonizacao'].includes(c.slug)).map(c=>c.slug));
}
async function catalogFetchAll(makePage,pageSize=500){
  const data=[];
  for(let from=0;;from+=pageSize){
    const result=await makePage(from,from+pageSize-1);
    if(result.error)return {data:null,error:result.error};
    if(!Array.isArray(result.data))return {data:null,error:new Error('Invalid catalog response')};
    data.push(...result.data);
    if(result.data.length<pageSize)return {data,error:null};
  }
}
async function refreshCatalog(){
  const request=++catalogState.request;catalogState.loading=true;if(catalogState.user)catalogState.error='';catalogState.unavailable=false;render(page);
  try{
    const {data:{session},error:sessionError}=await catalogClient.auth.getSession();
    if(sessionError)throw sessionError;
    if(request!==catalogState.request)return;
    if(catalogState.user?.id!==session?.user.id)clearAccount();
    catalogState.user=session?.user||null;
    if(session&&recoveryRequired(session))catalogState.authMode='password';
    if(!session||catalogState.authMode==='password'){
      switchLocalAccount(null);catalogState.loading=false;render(page);return;
    }
    const {data:capabilities,error}=await catalogClient.rpc('catalog_session');
    if(error)throw error;
    if(request!==catalogState.request)return;
    const libraryEpoch=accountLibrary.epoch,libraryRevision=accountLibrary.revision;
    const library=await loadAccountLibrary(session.user.id,!!capabilities.is_admin||!!capabilities.has_access);
    if(request!==catalogState.request||libraryEpoch!==accountLibrary.epoch)return;
    catalogState.admin=!!capabilities.is_admin;catalogState.access=!!capabilities.has_access;catalogState.subscription=capabilities.subscription||null;
    if(!catalogState.admin&&!catalogState.access){
      clearAccount();catalogState.user=session.user;catalogState.subscription=capabilities.subscription||null;applyAccountLibrary(session.user.id,library);catalogState.loading=false;render(page);return;
    }
    const [cs,ss,links,fs,files]=await Promise.all([
      catalogClient.from('collections').select('id,slug,title,description,cover_path,status').order('sort_order'),
      catalogFetchAll((from,to)=>catalogClient.from('stickers').select('id,title,tags,original_path,preview_path,width_px,height_px,status,updated_at').order('created_at',{ascending:false}).order('id').range(from,to)),
      catalogFetchAll((from,to)=>catalogClient.from('collection_stickers').select('sticker_id,collection_id').order('collection_id').order('sticker_id').range(from,to)),
      catalogFetchAll((from,to)=>catalogClient.from('sticker_favorites').select('sticker_id').eq('user_id',session.user.id).order('sticker_id').range(from,to)),
      catalogState.admin?catalogFetchAll((from,to)=>catalogClient.rpc('catalog_admin_filenames').order('id').range(from,to)):Promise.resolve({data:[]})
    ]);
    for(const r of [cs,ss,links,fs])if(r.error)throw r.error;
    if(files.error&&files.error.code!=='PGRST202')throw files.error;
    if(request!==catalogState.request)return;
    const filenames=new Map((files.data||[]).map(row=>[row.id,row.source_filename]));
    catalogState.collections=cs.data;catalogState.rows=ss.data;
    // Keep the approved photographic covers. No private metadata is shipped in HTML.
    restoreCollectionCovers();
    for(const c of cs.data){if(c.status!=='published'||['odonto','odontologia','harmonizacao'].includes(c.slug))continue;if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug))continue;let local=collections.find(x=>x.slug===c.slug);if(!local){const cover=typeof c.cover_path==='string'&&/^[a-zA-Z0-9_/-]+\.png$/.test(c.cover_path)?catalogClient.storage.from('collection-covers').getPublicUrl(c.cover_path).data.publicUrl:'assets/user-toxina-v1.jpg';local={slug:c.slug,name:c.title,desc:c.description||'Detalhes para os seus stories.',family:['natal','verao','rotina'].includes(c.slug)?'Seu dia':'Especialidades',image:cover,alt:c.title,position:'50% 45%'};collections.push(local);}local.name=c.title;local.dbId=c.id;local.dbStatus=c.status;}
    const visibleSlugs=catalogVisibleSlugs(cs.data,ss.data,links.data);
    collections.splice(0,collections.length,...collections.filter(c=>visibleSlugs.has(c.slug)));
    categories.splice(0,categories.length,...collections.map(c=>[c.name,'spark']));
    const remote=await Promise.all(ss.data.map(async(s,i)=>{
      const memberIds=links.data.filter(l=>l.sticker_id===s.id).map(l=>l.collection_id);const cats=cs.data.filter(c=>memberIds.includes(c.id)&&c.status==='published');let previewUrl='';
      try{previewUrl=s.status==='draft'?await signedAsset(s.preview_path):catalogClient.storage.from('sticker-previews').getPublicUrl(s.preview_path).data.publicUrl;}catch{}
      return {...s,source_filename:filenames.get(s.id)||'',remote:true,sortKey:ss.data.length-i,previewUrl,categoryIds:memberIds,categories:cats.map(c=>c.title),cat:cats[0]?.title||'MEDCREATE',tag:i<12?'Novidades':''};
    }));
    if(request!==catalogState.request)return;
    if(libraryRevision===accountLibrary.revision)applyAccountLibrary(session.user.id,library);stickers.splice(0,stickers.length,...remote);favorites=fs.data.map(f=>f.sticker_id);catalogState.loading=false;render(page);if(library.importWarning)toast(library.importWarning,10000);
  }catch(error){if(request!==catalogState.request)return;catalogState.loading=false;catalogState.error=remoteMessage(error);catalogState.unavailable=true;const user=catalogState.user;clearAccount();catalogState.user=user;render(page);}
}
function adminPage(){return `<section class="catalog-admin"><div class="admin-header"><div><h1>Catálogo do studio<span>.</span></h1><p>Confira cada arte. Organize do seu jeito.</p></div><button class="secondary" data-catalog-retry>Atualizar catálogo</button></div><div class="admin-batch"><div><strong>Artes do catálogo</strong><span>${catalogState.rows.length} artes únicas · ${catalogState.rows.filter(s=>s.status==='draft').length} rascunhos</span></div><p>Visível somente para a administração. Salvar uma edição não publica o sticker.</p></div><div class="admin-filters"><label class="admin-search">${icon('search')}<input id="admin-search" type="search" placeholder="Buscar nome, palavra ou arquivo" aria-label="Buscar no lote"></label><select id="admin-category" aria-label="Filtrar categoria"><option value="">Todas as categorias</option>${catalogState.collections.map(c=>`<option value="${safe(c.id)}">${safe(c.title)}</option>`).join('')}</select></div><p id="admin-count" aria-live="polite"></p><div class="admin-grid" id="admin-grid"></div></section>`;}
function drawAdminRows(){
  const grid=$('#admin-grid');if(!grid)return;const term=normalize($('#admin-search').value),cat=$('#admin-category').value;
  const results=stickers.filter(s=>(!term||normalize(s.title+' '+s.tags.join(' ')+' '+s.source_filename).includes(term))&&(!cat||s.categoryIds.includes(cat)));
  $('#admin-count').textContent=results.length+(results.length===1?' sticker':' stickers');
  grid.innerHTML=results.length?results.map(s=>`<article class="admin-sticker"><button class="admin-art" data-admin-edit="${safe(s.id)}" aria-label="Editar ${safe(s.title)}">${svg(s)}</button><div class="admin-sticker-meta"><span>${safe(s.source_filename)} <small>${s.status==='draft'?'Rascunho':'Publicado'}</small></span><h2>${safe(s.title)}</h2><p>${safe(s.categories.join(' / '))}</p><button class="secondary" data-admin-edit="${safe(s.id)}">Revisar sticker ${icon('pen')}</button></div></article>`).join(''):'<div class="empty"><h2>Nenhum sticker com essa busca.</h2><p>Tente outra palavra ou categoria.</p></div>';
}
function editDraft(id){
  const s=stickers.find(x=>x.id===id);if(!s||!catalogState.admin)return;
  $('#detail-content').innerHTML=`<form class="admin-edit" id="draft-form" data-id="${safe(id)}"><span class="admin-file">${safe(s.source_filename)} · Rascunho privado</span><div class="detail-art">${svg(s)}</div><h2>Os detalhes dessa arte.</h2><label for="draft-title">Nome do sticker</label><input class="field" id="draft-title" value="${safe(s.title)}" maxlength="140" required><label for="draft-tags">Palavras de busca</label><input class="field" id="draft-tags" value="${safe(s.tags.join(', '))}" placeholder="Separe com vírgulas"><fieldset><legend>Categorias</legend><div class="admin-category-options">${catalogState.collections.map(c=>`<label><input name="draft-category" type="checkbox" value="${safe(c.id)}" ${s.categoryIds.includes(c.id)?'checked':''}>${safe(c.title)}</label>`).join('')}</div></fieldset><p class="draft-feedback" role="status"></p><button class="primary" type="submit">Salvar rascunho ${icon('check')}</button><p class="account-hint">A arte permanece igual. Esta edição ajusta apenas sua organização.</p></form>`;$('#detail').showModal();
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.authMode&&!authFormBusy){
    catalogState.authMode=b.dataset.authMode;catalogState.error='';render('acesso');}
  if(b.hasAttribute('data-catalog-retry')||b.hasAttribute('data-account-refresh')){
    if(accountLibrary.busy.size)return;
    await refreshCatalog();
  }
  if(b.dataset.adminEdit)editDraft(b.dataset.adminEdit);
  if(b.dataset.account==='delete'&&catalogState.user&&!$('#delete-account-dialog').open){
    $('#delete-account-form').reset();$('#delete-account-feedback').textContent='';
    $('#delete-account-dialog').showModal();
  }
  if(b.dataset.account==='cancel-delete')$('#delete-account-dialog').close();
  if(b.dataset.account==='change-password'&&catalogState.user?.email){
    const email=catalogState.user.email;
    b.disabled=true;
    try{
      const sent=await MedCaptcha.recover(email,catalogClient,authRedirect('recovery'));
      if(sent&&catalogState.user?.email===email)toast('Enviamos o link para alterar sua senha.');
    }finally{b.disabled=false;}
  }
  if(b.dataset.account==='logout'){
    const {error}=await catalogClient.auth.signOut({scope:'local'});
    if(error)toast(remoteMessage(error));
  }
});
document.addEventListener('input',e=>{if(['admin-search','admin-category'].includes(e.target.id))drawAdminRows();});
document.addEventListener('change',e=>{if(e.target.id==='admin-category')drawAdminRows();});
const deleteDialog=$('#delete-account-dialog');
deleteDialog.addEventListener('cancel',event=>{
  if($('#delete-account-form').getAttribute('aria-busy')==='true')event.preventDefault();
});
deleteDialog.addEventListener('close',()=>{
  $('#delete-account-form').reset();
  $('#delete-account-feedback').textContent='';
});
async function deleteCurrentAccount(form){
  if(form.getAttribute('aria-busy')==='true')return;
  const uid=catalogState.user?.id;
  if(!uid)return;
  const feedback=$('#delete-account-feedback');
  const submit=form.querySelector('[type=submit]');
  const cancel=form.querySelector('[data-account=cancel-delete]');
  form.setAttribute('aria-busy','true');submit.disabled=true;cancel.disabled=true;
  feedback.textContent='Confirmando exclusão…';
  try{
    const {data:{session},error}=await catalogClient.auth.getSession();
    if(error)throw error;
    if(session?.user.id!==uid||catalogState.user?.id!==uid)return;
    const response=await fetch(catalogOrigin+'/functions/v1/delete-account',{
      method:'POST',
      headers:{authorization:'Bearer '+session.access_token,apikey:publishableKey,'Content-Type':'application/json'},
      body:JSON.stringify({confirm:true,password:form.elements.password.value,captchaToken:MedCaptcha.take(form)})
    });
    const result=await response.json().catch(()=>null);
    if((response.ok&&result?.code==='deleted')||result?.code==='account_missing'){
      for(const key of ['profile','creations','collection-favorites'])localStorage.removeItem('studiomed-user:'+uid+':'+key);localStorage.removeItem('medcreate-story-cleanup:'+uid);
      if(catalogState.user?.id!==uid)return;
      catalogState.request++;clearAccount();
      const {error:signOutError}=await catalogClient.auth.signOut({scope:'local'});
      if(signOutError){
        const cached=JSON.parse(localStorage.getItem(authStorageKey)||'null');
        if(cached?.user?.id===uid)localStorage.removeItem(authStorageKey);
        sessionStorage.setItem('studiomed-account-deleted','1');cleanAuthUrl();location.reload();return;
      }
      toast('Sua conta foi excluída.');return;
    }
    feedback.textContent=({
      incorrect_password:'Senha incorreta. Confira e tente novamente.',
      session_required:'Sua sessão expirou. Entre de novo para excluir a conta.',
      try_later:'Aguarde alguns minutos antes de tentar novamente.'
    })[result?.code]||(response.status===401?'Sua sessão expirou. Entre de novo para excluir a conta.':'Não foi possível concluir. Tente novamente.');
  }catch(error){
    feedback.textContent=error instanceof TypeError?'A conexão caiu. Tente novamente quando voltar.':'Não foi possível concluir. Tente novamente.';
  }finally{
    MedCaptcha.reset(form);form.removeAttribute('aria-busy');submit.disabled=false;cancel.disabled=false;
    form.elements.password.value='';
  }
}
document.addEventListener('submit',async e=>{
  if(e.target.id==='delete-account-form'){e.preventDefault();await deleteCurrentAccount(e.target);return;}

  if(e.target.id==='catalog-auth-form'){
    e.preventDefault();const form=e.target,mode=form.dataset.mode,button=form.querySelector('[type=submit]'),feedback=$('#auth-feedback'),email=form.elements.email?.value.trim(),password=form.elements.password?.value;
    if(authFormBusy)return;
    authFormBusy=true;button.disabled=true;button.setAttribute('aria-busy','true');feedback.textContent='';catalogState.error='';
    try{
      let result;
      if(mode==='login')result=await catalogClient.auth.signInWithPassword({email,password,options:{captchaToken:MedCaptcha.take(form)}});
      if(mode==='recovery')result=await catalogClient.auth.resetPasswordForEmail(email,{redirectTo:authRedirect('recovery'),captchaToken:MedCaptcha.take(form)});
      if(mode==='password')result=await catalogClient.auth.updateUser({password});
      if(mode==='confirm'){
        const token=form.elements.token.value.trim();
        if(/^https:\/\//.test(token)){
          const url=new URL(token);
          const direct=url.origin===location.origin&&url.pathname==='/';
          const legacy=url.origin===catalogOrigin&&url.pathname==='/auth/v1/verify';
          const type=url.searchParams.get('type');
          const hash=url.searchParams.get(direct?'token_hash':'token');
          if((!direct&&!legacy)||!['signup','magiclink','recovery','email','invite'].includes(type)||!hash)throw {code:'invalid_confirmation'};
          result=await catalogClient.auth.verifyOtp({token_hash:hash,type});
          if(['recovery','invite'].includes(type)&&!result.error&&result.data.session){requirePassword(result.data.session);render('acesso');return;}
        }else{
          result=await catalogClient.auth.verifyOtp({email,token,type:'recovery'});
          if(!result.error&&result.data.session){requirePassword(result.data.session);render('acesso');return;}
        }
      }
      if(result.error)throw result.error;
      form.reset();
      if(mode==='recovery'){feedback.textContent='Se existir uma conta com esse e-mail, você receberá um link para trocar a senha.';return;}
      if(mode==='password'){sessionStorage.removeItem(recoveryKey);catalogState.authMode='login';}
      await refreshCatalog();navigate(catalogState.admin?'administrar':'inicio');
    }catch(error){feedback.textContent=remoteMessage(error);}
    finally{if(['login','recovery'].includes(mode))MedCaptcha.reset(form);authFormBusy=false;button.disabled=false;button.removeAttribute('aria-busy');}
  }
  if(e.target.id==='draft-form'){
    e.preventDefault();const form=e.target,s=stickers.find(x=>x.id===form.dataset.id),button=form.querySelector('[type=submit]'),feedback=form.querySelector('.draft-feedback');
    const uid=catalogState.user?.id;if(!catalogState.admin||!s)return;
    const ids=[...form.querySelectorAll('[name=draft-category]:checked')].map(x=>x.value),tags=[...new Set($('#draft-tags').value.split(',').map(x=>x.trim()).filter(Boolean))];
    if(!ids.length){feedback.textContent='Escolha pelo menos uma categoria.';return;}
    if(tags.length>30||tags.some(t=>t.length>80)){feedback.textContent='Use até 30 palavras de busca, com até 80 caracteres cada.';return;}
    button.disabled=true;button.setAttribute('aria-busy','true');
    try{const {error}=await catalogClient.rpc('update_catalog_draft',{p_id:s.id,p_title:$('#draft-title').value.trim(),p_tags:tags,p_collection_ids:ids,p_expected_updated_at:s.updated_at});if(error)throw error;if(catalogState.user?.id!==uid)return;$('#detail').close();await refreshCatalog();if(catalogState.user?.id===uid)toast('Rascunho salvo. O sticker continua privado.');}
    catch(error){feedback.textContent=remoteMessage(error);}finally{button.disabled=false;button.removeAttribute('aria-busy');}
  }
});
async function toggleRemoteFavorite(id){
  if(!catalogState.user){toast('Entre para guardar seus stickers favoritos.');return;}
  const selected=favorites.includes(id),uid=catalogState.user.id;
  const {error}=selected?await catalogClient.from('sticker_favorites').delete().eq('user_id',uid).eq('sticker_id',id):await catalogClient.from('sticker_favorites').insert({user_id:uid,sticker_id:id});
  if(catalogState.user?.id!==uid)return;if(error)return toast(remoteMessage(error));
  favorites=selected?favorites.filter(x=>x!==id):[...favorites,id];if(page==='favoritos')render(page);else updateGrid();syncStickerFavorite(id);
}
catalogClient.auth.onAuthStateChange((event,session)=>{
  // Do not call Auth again inside the SDK callback.
  if(event==='PASSWORD_RECOVERY'&&session){
    requirePassword(session);catalogState.request++;clearAccount();catalogState.user=session.user;
    catalogState.loading=false;catalogState.error='';cleanAuthUrl();render('acesso');return;
  }
  if(event==='SIGNED_OUT'){
    catalogState.request++;clearAccount();sessionStorage.removeItem(recoveryKey);
    catalogState.loading=false;catalogState.error='';catalogState.unavailable=false;catalogState.authMode='login';
    cleanAuthUrl();render('acesso');return;
  }
  if(event==='SIGNED_IN'&&session?.user.id!==catalogState.user?.id&&!authFormBusy){
    catalogState.request++;clearAccount();catalogState.loading=true;render(page);setTimeout(()=>refreshCatalog(),0);
  }
});
async function initAuth(){
  const hasCallback=callbackUrl.searchParams.has('auth')||callbackError.has('error')||
    callbackHash.has('access_token')||callbackUrl.searchParams.has('token_hash')||callbackUrl.searchParams.has('code');
  const {data:{session},error:sessionError}=await catalogClient.auth.getSession();
  const hash=callbackUrl.searchParams.get('token_hash'),type=callbackUrl.searchParams.get('type');
  if(hasCallback)cleanAuthUrl();
  if(session&&callbackHash.get('type')==='invite'&&callbackHash.has('access_token'))requirePassword(session);
  if(callbackError.has('error')){
    catalogState.error=remoteMessage({code:callbackError.get('error_code')||'invalid_confirmation'});
  }else if(hash){
    const valid=['signup','email','recovery','invite'].includes(type);
    authFormBusy=true;
    try{
      if(!valid)throw {code:'invalid_confirmation'};
      const {data,error}=await catalogClient.auth.verifyOtp({token_hash:hash,type});
      if(error)throw error;
      if(['recovery','invite'].includes(type)&&data.session)requirePassword(data.session);
    }catch(error){catalogState.error=remoteMessage(error);}
    finally{authFormBusy=false;}
  }else if(hasCallback&&!session&&(sessionError||callbackHash.has('access_token'))){
    catalogState.error=remoteMessage({code:'invalid_confirmation'});
  }
  await refreshCatalog();
  if(sessionStorage.getItem('studiomed-account-deleted')){sessionStorage.removeItem('studiomed-account-deleted');toast('Sua conta foi excluída.');}
}
render(location.hash.slice(1)||'inicio');
initAuth();
