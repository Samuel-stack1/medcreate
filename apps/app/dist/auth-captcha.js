/* Public sitekey only. The secret belongs exclusively in Supabase Auth settings. */
(() => {
 const sitekey='0x4AAAAAAGgCkA1q_6v3wyK9';
 const widgets=new Map();
 let loading;
 function load(){
  if(window.turnstile)return Promise.resolve();
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async=true;script.onload=resolve;script.onerror=()=>{loading=null;script.remove();reject(new Error('captcha_unavailable'));};
   document.head.append(script);
  });return loading;
 }
 async function mount(box){
  if(widgets.has(box))return;
  const state={id:null,token:'',at:0};widgets.set(box,state);
  box.textContent='Verificando segurança…';
  try{
   await load();if(!box.isConnected){widgets.delete(box);return;}
   box.textContent='';
   state.id=window.turnstile.render(box,{sitekey,theme:'auto',size:'flexible',language:'pt-br',
    callback:token=>{state.token=token;state.at=Date.now();},
    'expired-callback':()=>{state.token='';},
    'error-callback':()=>{state.token='';return false;}});
  }catch{
   box.textContent='Não foi possível carregar a verificação. ';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Tentar novamente';
   retry.onclick=()=>{widgets.delete(box);void mount(box);};box.append(retry);
  }
 }
 function sync(){
  for(const [box,state]of widgets){if(!box.isConnected){if(state.id!==null)window.turnstile?.remove(state.id);widgets.delete(box);}}
  for(const form of document.querySelectorAll('#catalog-auth-form,#delete-account-form,#account-recovery-form')){
   const needed=form.id!=='catalog-auth-form'||['login','recovery'].includes(form.dataset.mode);
   if(!needed||!form.getClientRects().length)continue;
   let box=form.querySelector('[data-med-captcha]');
   if(!box){box=document.createElement('div');box.dataset.medCaptcha='';box.style.margin='16px 0';form.querySelector('[type=submit]').before(box);}
   if(!widgets.has(box))void mount(box);
  }
 }
 function take(form){
  const box=form.querySelector('[data-med-captcha]'),state=widgets.get(box);
  if(!state?.token||Date.now()-state.at>240000){sync();throw {code:'captcha_required'};}
  const token=state.token;state.token='';return token;
 }
 function reset(form){const state=widgets.get(form.querySelector('[data-med-captcha]'));if(state){state.token='';if(state.id!==null)window.turnstile?.reset(state.id);}}
 function recover(email,client,redirectTo){
  return new Promise(resolve=>{
   const dialog=document.createElement('dialog');
   dialog.innerHTML='<form id="account-recovery-form" class="account-form"><h2>Alterar minha senha</h2><p>Enviaremos um link para o e-mail da sua conta.</p><p data-feedback role="status"></p><button class="primary" type="submit">Enviar link</button><button class="secondary" type="button" data-cancel>Cancelar</button></form>';
   document.body.append(dialog);const form=dialog.querySelector('form');let busy=false,sent=false;
   const cancel=form.querySelector('[data-cancel]');cancel.onclick=()=>{if(!busy)dialog.close();};
   dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
   dialog.addEventListener('close',()=>{reset(form);dialog.remove();resolve(sent);},{once:true});
   form.onsubmit=async event=>{
    event.preventDefault();if(busy)return;busy=true;const button=form.querySelector('[type=submit]');button.disabled=true;cancel.disabled=true;
    try{const captchaToken=take(form);const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo,captchaToken});if(error)throw error;sent=true;dialog.close();}
    catch(error){form.querySelector('[data-feedback]').textContent=error.code==='captcha_required'?'Aguarde a verificação de segurança.':'Não foi possível enviar. Confirme a verificação e tente novamente.';}
    finally{reset(form);busy=false;button.disabled=false;cancel.disabled=false;}
   };dialog.showModal();sync();
  });
 }
 window.MedCaptcha={take,reset,sync,recover};
 let queued=false;
 new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;sync();});}})
  .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
 sync();
})();
