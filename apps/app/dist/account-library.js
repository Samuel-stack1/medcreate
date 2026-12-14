
const accountLibrary={epoch:0,revision:0,busy:new Set(),loaded:false,importWarning:''};
function cacheLibrary(){
  if(!localAccountId||accountLibrary.importWarning)return;
  for(const [key,value] of [['profile',profile],['creations',creations],['collection-favorites',collectionFavorites]]){
    try{localStorage.setItem('studiomed-user:'+localAccountId+':'+key,JSON.stringify(value));}catch{}
  }
}
function validCreation(item){
  return item&&/^[a-zA-Z0-9-]{1,64}$/.test(String(item.id))&&typeof item.text==='string'&&item.text.length<=1000&&
    Object.hasOwn(creationFonts,item.font)&&/^#[0-9a-f]{6}$/i.test(item.color)&&
    (item.design===undefined||validEditorDesign(item.design))&&
    Number.isInteger(item.size)&&item.size>=32&&item.size<=100&&typeof item.outline==='boolean'&&
    typeof item.image==='string'&&item.image.length<=2097152&&/^data:image\/png;base64,[a-z0-9+/]+={0,2}$/i.test(item.image);
}
function creationPayload(item){
  const {text,font,color,size,outline,image}=item;
  return {text,font,color,size,outline,image,...(item.design?{design:structuredClone(item.design)}:{})};
}
async function loadAccountLibrary(uid,allowImport=catalogState.admin||catalogState.access){
  let deviceId,importWarning='';
  try{
    deviceId=localStorage.getItem('studiomed-library-device');
    if(!/^[a-f0-9-]{36}$/i.test(deviceId||'')){
      deviceId=crypto.randomUUID();localStorage.setItem('studiomed-library-device',deviceId);
    }
  }catch{deviceId=null;}
  if(deviceId&&allowImport){
    try{
    const stored=key=>{
      try{return JSON.parse(localStorage.getItem('studiomed-user:'+uid+':'+key)||'null');}catch{return null;}
    };
    const oldProfile=stored('profile'),oldCreations=stored('creations'),oldFavorites=stored('collection-favorites');
    const {error}=await catalogClient.rpc('import_local_library',{
      p_device_id:deviceId,
      p_profile:oldProfile&&typeof oldProfile.name==='string'&&typeof oldProfile.specialty==='string'
        ?{name:oldProfile.name.slice(0,50),specialty:oldProfile.specialty.slice(0,60)}:null,
      p_creations:Array.isArray(oldCreations)?oldCreations.filter(validCreation).map(c=>({...creationPayload(c),id:String(c.id)})):[],
      p_favorites:Array.isArray(oldFavorites)?oldFavorites.filter(c=>typeof c==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c)&&c.length<=100):[]
    });
    if(error)throw error;
    }catch{
      importWarning='Sua conta abriu, mas os itens deste aparelho não foram sincronizados. Eles continuam salvos aqui. Tente novamente mais tarde.';
    }
  }
  const [p,f]=await Promise.all([
    catalogClient.from('account_profiles').select('name,specialty,instagram,city,bio,avatar_image').eq('user_id',uid).maybeSingle(),
    catalogClient.from('collection_favorites').select('slug').eq('user_id',uid)
  ]);
  if(p.error||f.error)throw p.error||f.error;
  const items=[];
  for(let offset=0;;offset+=100){
    const {data,error}=await catalogClient.from('account_creations').select('id,creation,created_at')
      .eq('user_id',uid).order('created_at',{ascending:false}).order('id').range(offset,offset+99);
    if(error)throw error;
    for(const row of data){
      const item={...row.creation,id:row.id};
      if(validCreation(item))items.push(item);
    }
    if(data.length<100)break;
  }
  return {profile:p.data||{name:'',specialty:''},creations:items,favorites:f.data.map(row=>row.slug),importWarning};
}
function applyAccountLibrary(uid,data){
  switchLocalAccount(uid);
  profile=data.profile;creations=data.creations;collectionFavorites=data.favorites;
  accountLibrary.loaded=true;accountLibrary.importWarning=data.importWarning||'';cacheLibrary();syncProfileChrome();
}
async function accountMutation(key,button,write,commit,message){
  const uid=catalogState.user?.id,epoch=accountLibrary.epoch;
  if(!uid||!accountLibrary.loaded||accountLibrary.busy.has(key))return false;
  accountLibrary.busy.add(key);accountLibrary.revision++;
  if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
  try{
    const {error}=await write(uid);
    if(error)throw error;
    if(uid!==catalogState.user?.id||epoch!==accountLibrary.epoch)return false;
    commit();cacheLibrary();if(message)toast(message);return true;
  }catch(error){
    if(uid===catalogState.user?.id&&epoch===accountLibrary.epoch)toast('Não foi possível salvar na sua conta. Confira a conexão e tente novamente.');
    return false;
  }finally{
    if(epoch===accountLibrary.epoch){accountLibrary.busy.delete(key);accountLibrary.revision++;}
    if(button){button.disabled=false;button.removeAttribute('aria-busy');}
  }
}
async function saveAccountCreation(item){
  if(!validCreation(item))return toast('Esta criação excede o tamanho permitido. Diminua o texto e tente de novo.');
  return accountMutation('creation:'+item.id,null,
    uid=>catalogClient.from('account_creations').insert({user_id:uid,id:String(item.id),creation:creationPayload(item)}),
    ()=>{creations=[item,...creations];},'Criação salva na sua conta.');
}
async function deleteAccountCreation(id,button){
  const item=creations.find(c=>String(c.id)===id);
  if(!item)return;
  const saved=await accountMutation('creation:'+id,button,
    uid=>catalogClient.from('account_creations').delete().eq('user_id',uid).eq('id',id),
    ()=>{deletedCreation=item;creations=creations.filter(c=>String(c.id)!==id);});
  if(!saved)return;
  render('minhas');toast('Criação removida.',8000);
  const undo=document.createElement('button');undo.id='undo-creation';undo.textContent='Desfazer';$('#toast').appendChild(undo);
}
async function restoreAccountCreation(button){
  const item=deletedCreation;if(!item)return;
  const saved=await accountMutation('creation:'+item.id,button,
    uid=>catalogClient.from('account_creations').insert({user_id:uid,id:String(item.id),creation:creationPayload(item)}),
    ()=>{creations=[item,...creations];deletedCreation=null;},'Criação restaurada.');
  if(saved)render('minhas');
}
async function toggleAccountCollection(slug,button){
  const selected=collectionFavorites.includes(slug);
  const saved=await accountMutation('collection:'+slug,button,uid=>selected
    ?catalogClient.from('collection_favorites').delete().eq('user_id',uid).eq('slug',slug)
    :catalogClient.from('collection_favorites').insert({user_id:uid,slug}),
    ()=>{collectionFavorites=selected?collectionFavorites.filter(value=>value!==slug):[...collectionFavorites,slug];},
    selected?'Coleção removida dos favoritos.':'Coleção salva na sua conta.');
  if(!saved)return;
  const label=collections.find(c=>c.slug===slug)?.name||slug;
  button.classList.toggle('selected',!selected);button.setAttribute('aria-pressed',String(!selected));
  button.setAttribute('aria-label',(selected?'Salvar':'Remover')+' coleção '+label);
  if(page==='favoritos'||page==='inicio')render(page);
}
document.addEventListener('submit',async event=>{
  if(event.target.id!=='profile-form')return;
  event.preventDefault();const form=event.target,button=form.querySelector('[type=submit]');
  if(form.dataset.photoProcessing==='true')return toast('Espere a foto terminar de carregar.');
  const instagram=form.querySelector('#instagram').value.trim().replace(/^@/,'').toLowerCase();
  if(instagram&&(!/^[a-z0-9_][a-z0-9_.]{0,29}$/.test(instagram)||instagram.endsWith('.')||instagram.includes('..'))){
    form.querySelector('#profile-feedback').textContent='Confira o Instagram. Use só o nome de usuário, com letras, números, pontos ou sublinhado.';
    form.querySelector('#instagram').focus();return;
  }
  const updated={name:form.querySelector('#name').value.trim(),specialty:form.querySelector('#specialty').value.trim(),
    instagram,city:form.querySelector('#city').value.trim(),bio:form.querySelector('#bio').value.trim(),
    avatar_image:form.profilePhotoDraft??profile.avatar_image??''};
  if(updated.avatar_image&&!validProfilePhoto(updated.avatar_image))return toast('Escolha novamente a foto de perfil.');
  const fields=form.querySelector('fieldset');fields.disabled=true;
  const saved=await accountMutation('profile',button,
    uid=>catalogClient.from('account_profiles').upsert({user_id:uid,...updated,updated_at:new Date().toISOString()}),
    ()=>{profile=updated;syncProfileChrome();syncProfileIdentity();},'Perfil salvo na sua conta.');
  fields.disabled=false;
  if(form.isConnected){form.querySelector('#profile-feedback').textContent=saved?'Perfil atualizado.':'Não foi possível salvar. Seus dados continuam aqui. Tente novamente.';if(saved){form.profilePhotoDraft=undefined;form.querySelector('#instagram').value=instagram;const note=$('#profile-photo-feedback');if(note)note.textContent='JPG, PNG ou WebP, até 8 MB.';}}
});
let libraryRefreshRunning=false;
async function refreshLibraryOnReturn(){
  if(document.visibilityState==='hidden'||libraryRefreshRunning||catalogState.loading||!catalogState.user||
    !accountLibrary.loaded||accountLibrary.busy.size||['criar','perfil','planejar','stories'].includes(page))return;
  const uid=catalogState.user.id,epoch=accountLibrary.epoch,revision=accountLibrary.revision;
  libraryRefreshRunning=true;
  try{
    const data=await loadAccountLibrary(uid);
    if(uid!==catalogState.user?.id||epoch!==accountLibrary.epoch||revision!==accountLibrary.revision)return;
    applyAccountLibrary(uid,data);render(page);
  }catch{ /* Keep the current view available. The profile refresh button allows a retry. */ }
  finally{libraryRefreshRunning=false;}
}
window.addEventListener('focus',refreshLibraryOnReturn);
document.addEventListener('visibilitychange',refreshLibraryOnReturn);


function syncProfileIdentity(){
  const root=document.querySelector('.member-identity');if(!root)return;
  root.querySelector('.profile-portrait').innerHTML=profileAvatarMarkup();
  root.querySelector('.profile-display-name').textContent=profile.name||'Seu perfil';
  const specialty=root.querySelector('.profile-display-specialty');specialty.textContent=profile.specialty||'';specialty.hidden=!profile.specialty;
  const instagram=root.querySelector('.profile-display-instagram');
  instagram.innerHTML=profile.instagram?icon('instagram')+'@'+escapeHTML(profile.instagram):'';instagram.hidden=!profile.instagram;
  root.querySelector('[data-profile-photo-remove]').hidden=!validProfilePhoto(profile.avatar_image);
  root.querySelector('.profile-photo-actions [data-profile-photo]').textContent=validProfilePhoto(profile.avatar_image)?'Trocar foto':'Adicionar foto';
}
async function prepareProfilePhoto(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use uma foto JPG, PNG ou WebP.');
  if(file.size>8*1024*1024)throw new Error('Escolha uma foto de até 8 MB.');
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode().catch(()=>{throw new Error('Não foi possível abrir a foto. Tente outra imagem.');});
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>48000000)throw new Error('Escolha uma foto com resolução menor.');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#EDE3D6';ctx.fillRect(0,0,384,384);
    const side=Math.min(image.naturalWidth,image.naturalHeight);
    ctx.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,384,384);
    let result=canvas.toDataURL('image/jpeg',.84);
    if(result.length>180000)result=canvas.toDataURL('image/jpeg',.62);
    if(!validProfilePhoto(result))throw new Error('Esta foto ficou muito grande. Tente uma imagem menor.');
    return result;
  }finally{URL.revokeObjectURL(url);}
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-profile-photo],[data-profile-photo-remove]');if(!button)return;
  const form=$('#profile-form');if(!form||accountLibrary.busy.has('profile')||form.dataset.photoProcessing==='true')return;
  if(button.hasAttribute('data-profile-photo'))return $('#profile-photo-file').click();
  form.profilePhotoDraft='';document.querySelector('.profile-portrait').innerHTML=profileAvatarMarkup({name:form.querySelector('#name').value});
  button.hidden=true;document.querySelector('.profile-photo-actions [data-profile-photo]').textContent='Adicionar foto';
  $('#profile-photo-feedback').textContent='Salve o perfil para confirmar a remoção.';
  $('#profile-photo-file').value='';
});
document.addEventListener('change',async event=>{
  if(event.target.id!=='profile-photo-file')return;
  const file=event.target.files?.[0],form=$('#profile-form'),uid=catalogState.user?.id,epoch=accountLibrary.epoch;
  if(!file||!form||!uid||accountLibrary.busy.has('profile'))return;
  const feedback=$('#profile-photo-feedback'),submit=form.querySelector('[type=submit]');
  form.dataset.photoProcessing='true';submit.disabled=true;feedback.textContent='Preparando sua foto…';
  try{
    const image=await prepareProfilePhoto(file);
    if(!form.isConnected||uid!==catalogState.user?.id||epoch!==accountLibrary.epoch)return;
    form.profilePhotoDraft=image;document.querySelector('.profile-portrait').innerHTML=profileAvatarMarkup({avatar_image:image});
    document.querySelector('[data-profile-photo-remove]').hidden=false;document.querySelector('.profile-photo-actions [data-profile-photo]').textContent='Trocar foto';
    feedback.textContent='Gostou? Salve o perfil para usar esta foto.';
  }catch(error){if(form.isConnected&&uid===catalogState.user?.id)feedback.textContent=error.message||'Não foi possível abrir a foto. Tente outra imagem.';}
  finally{form.dataset.photoProcessing='false';submit.disabled=false;event.target.value='';}
});
document.addEventListener('input',event=>{
  if(event.target.id==='bio')$('#profile-bio-count').textContent=event.target.value.length+'/160';
});
