/* Per-account, per-device read receipts. No account data or infrastructure notes leave this device. */
(function(){
  'use strict';
  const releases=Array.isArray(window.MedcreateReleases)?window.MedcreateReleases.filter(r=>
    r&&r.audience==='subscribers'&&typeof r.id==='string'&&/^[\w.-]{1,80}$/.test(r.id)&&
    /^\d{4}-\d{2}-\d{2}$/.test(r.date)&&typeof r.title==='string'&&
    Array.isArray(r.changes)&&r.changes.length&&r.changes.every(c=>typeof c==='string'&&c.trim())
  ):[];
  if(!releases.length)return;
  const latest=releases[0].id,readInMemory=new Map();
  let dialog=null,active=null,queued=false;
  const key=uid=>'medcreate:release-notes:'+uid;
  function seen(uid){
    if(readInMemory.has(uid))return readInMemory.get(uid);
    try{return localStorage.getItem(key(uid));}catch{return null;}
  }
  function eligible(){
    return typeof catalogState!=='undefined'&&catalogState.user?.id&&!catalogState.loading&&
      !catalogState.unavailable&&(catalogState.access||catalogState.admin)&&
      catalogState.authMode!=='password'&&document.body.dataset.gate==='open';
  }
  function stop(){
    active=null;
    if(dialog?.open)dialog.close();
  }
  function acknowledge(){
    if(!active)return;
    const uid=active.uid;
    if(!eligible()||catalogState.user.id!==uid){stop();return;}
    readInMemory.set(uid,latest);
    try{localStorage.setItem(key(uid),latest);}catch{/* Session receipt still prevents repeated popups. */}
    stop();
  }
  function element(tag,className,text){
    const node=document.createElement(tag);if(className)node.className=className;
    if(text!==undefined)node.textContent=text;return node;
  }
  function createDialog(){
    const modal=element('dialog');modal.id='medcreate-release-dialog';
    modal.setAttribute('aria-labelledby','medcreate-release-title');modal.setAttribute('aria-describedby','medcreate-release-description');
    const close=element('button','release-close');close.type='button';close.setAttribute('aria-label','Fechar atualizações');
    close.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    close.addEventListener('click',acknowledge);
    const heading=element('h2',null,'Atualizações MEDCREATE');heading.id='medcreate-release-title';heading.tabIndex=-1;
    const description=element('p','release-description','Veja o que mudou para você.');description.id='medcreate-release-description';
    const content=element('div','release-content');content.id='medcreate-release-content';
    const footer=element('div','release-actions'),button=element('button','primary','Continuar no app');button.type='button';button.addEventListener('click',acknowledge);footer.append(button);
    modal.append(close,heading,description,content,footer);
    modal.addEventListener('cancel',event=>{event.preventDefault();acknowledge();});
    // Also acknowledge platform dismissal; auth/account changes clear active first.
    modal.addEventListener('close',()=>{if(active&&!modal.open)acknowledge();});
    document.body.append(modal);return modal;
  }
  function reconcile(){
    queued=false;
    if(!eligible()){stop();return;}
    const uid=catalogState.user.id;
    if(active&&active.uid!==uid)stop();
    if(active)return;
    const receipt=seen(uid);if(receipt===latest)return;
    // Wait for existing dialogs, filming/editing and notification deep links.
    if(document.visibilityState==='hidden'||document.querySelector('dialog[open]')||
      ['teleprompter','stories'].includes(document.body.dataset.view)||window.MedNative?.pendingPlan)return;
    const index=releases.findIndex(r=>r.id===receipt);
    const unseen=receipt?(index<0?releases:releases.slice(0,index)):releases.slice(0,1);
    if(!unseen.length)return;
    if(!dialog)dialog=createDialog();
    const content=dialog.querySelector('.release-content');content.replaceChildren();
    for(const release of unseen){
      const article=element('article','release-entry'),time=element('time'),date=new Date(release.date+'T12:00:00Z');
      time.dateTime=release.date;time.textContent=Number.isFinite(date.getTime())?date.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'}):release.date;
      const title=element('h3',null,release.title),list=element('ul');
      for(const change of release.changes)list.append(element('li',null,change));
      article.append(title,time,list);content.append(article);
    }
    active={uid};dialog.returnValue='';dialog.showModal();dialog.scrollTop=0;
    dialog.querySelector('h2').focus({preventScroll:true});
  }
  function schedule(){if(!queued){queued=true;queueMicrotask(reconcile);}}
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-gate','data-view']});
  document.addEventListener('close',schedule,true);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('medcreate:resume',schedule);
  schedule();
})();
