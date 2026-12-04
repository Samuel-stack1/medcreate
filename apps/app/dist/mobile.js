/* Device back navigation, keyboard awareness, and native reminder lifecycle. */
function mobileBack(){
 const active=document.activeElement;
 if(/^(INPUT|TEXTAREA|SELECT)$/.test(active?.tagName||'')){active.blur();void window.MedNative?.keyboardHide?.();return;}
 if(document.querySelector('#font-picker-dialog[open]')){closeFontPicker();return;}
 const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);
 if(dialog){const event=new Event('cancel',{cancelable:true});if(dialog.dispatchEvent(event))dialog.close();return;}
 if(page==='teleprompter'&&tp.expanded){
  if(tpBusy()){if(confirm('Concluir esta gravação para voltar?'))tpStop();return;}
  tpTracks();tpStopRead();tp.expanded=false;tp.review=false;tp.phase='idle';tpSync();return;
 }
 const parents={stories:'criar',teleprompter:'criar',minhas:'criar',favoritos:'catalogo',buscar:'catalogo',categorias:'catalogo',mais:'perfil',sobre:'perfil',administrar:'perfil',ajuda:catalogState.user?'perfil':'acesso'};
 if(page!=='inicio'&&page!=='acesso')navigate(page.startsWith('colecao/')?'catalogo':parents[page]||'inicio');
 else void window.MedNative?.minimize?.();
}
window.addEventListener('medcreate:back',mobileBack);
const mobileViewport=()=>{
 if(window.MedNative?.enabled)return;
 const height=window.visualViewport?.height||innerHeight;
 const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
 document.documentElement.classList.toggle('keyboard-open',typing&&innerHeight-height>120);
};
window.visualViewport?.addEventListener('resize',mobileViewport,{passive:true});
document.addEventListener('focusout',()=>setTimeout(mobileViewport,100));

async function syncNativePlanReminders(){
 if(!window.MedNative?.enabled||!planner.loaded||!planner.uid||catalogState.loading)return;
 const uid=planner.uid,epoch=planner.epoch;
 if(uid!==catalogState.user?.id||(!catalogState.access&&!catalogState.admin))return;
 try{await MedNative.reminders.sync(uid,planner.rows,()=>uid===catalogState.user?.id&&epoch===planner.epoch);}
 catch{if(uid===catalogState.user?.id){const output=$('#plan-notification-status');if(output)output.textContent='Não foi possível atualizar os lembretes neste aparelho. Toque em Atualizar agenda para tentar novamente.';}}
}
window.addEventListener('medcreate:resume',()=>{if(catalogState.user&&(catalogState.access||catalogState.admin))void loadPlans(true);});
window.addEventListener('medcreate:reminder-limit',()=>{if(page==='planejar')toast('Os próximos 60 lembretes estão no aparelho. Abra o app regularmente para atualizar os seguintes.',7000);});
let mobileOpeningPlan=false;
async function mobileOpenPendingPlan(){
 const extra=window.MedNative?.pendingPlan;
 if(!extra||mobileOpeningPlan||catalogState.loading||!catalogState.user)return;
 MedNative.pendingPlan=null;
 if(extra.uid!==catalogState.user.id)return;
 mobileOpeningPlan=true;
 try{navigate('planejar');await loadPlans();if(extra.uid===catalogState.user?.id&&planner.rows.some(row=>row.id===extra.planId))openPlan(extra.planId);}
 finally{mobileOpeningPlan=false;}
}
window.addEventListener('medcreate:open-plan',()=>void mobileOpenPendingPlan());
