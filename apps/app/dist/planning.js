
const planner = {
  uid:null, epoch:0, revision:0, rows:[], loading:false, loaded:false, error:'',
  selected:new Date(), view:'agenda', calendarView:'month', draft:null, saving:false, reminding:false
};
const planObjectives = { engagement:'Engajamento', education:'Educação', curiosity:'Curiosidade', sales:'Convite para atendimento' };
const planTypes={bastidores:'Bastidores',educativo:'Educativo',divulgacao:'Divulgação',outro:'Outro'};
const planStatuses={idea:'Ideia',production:'Em produção',ready:'Pronto',posted:'Publicado'};
const planType=row=>Object.hasOwn(planTypes,row.content_type)?row.content_type:'outro';
const planStatus=row=>Object.hasOwn(planStatuses,row.status)?row.status:'idea';
const planDateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const planDateLabel = date => new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long'}).format(date);
const planTime = date => new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit'}).format(new Date(date));
function planReset(){
  planDragging=null;
  planner.epoch++;planner.revision++;planner.uid=null;planner.rows=[];planner.loaded=false;planner.loading=false;planner.error='';
  planner.draft=null;planner.saving=false;planner.selected=new Date();planner.view='agenda';planner.calendarView='month';
  document.querySelector('#plan-dialog')?.close();
  document.querySelector('#plan-reminder')?.remove();
}
function planSticker(topic,offset=0){
  const words=normalize(topic+' '+profile.specialty).split(/\s+/).filter(word=>word.length>3);
  const sorted=[...stickers].sort((a,b)=>{
    const score=s=>words.filter(word=>normalize(s.title+' '+(s.tags||[]).join(' ')+' '+s.cat).includes(word)).length;
    return score(b)-score(a)||String(a.id).localeCompare(String(b.id));
  });
  return sorted.length?sorted[offset%sorted.length]:null;
}
function dailySticker(){
  const text=planDateKey(new Date())+(catalogState.user?.id||'');
  const dayHash=[...text].reduce((total,char)=>(total*31+char.charCodeAt(0))>>>0,0);
  return planSticker(profile.specialty,dayHash);
}
function dailyPlanCard(){
  const sticker=dailySticker();
  return `<section class="plan-daily">
    <div><p class="plan-small">Para o Story de hoje</p><h2>Um detalhe para o seu dia.</h2>
      <p>Mostre um momento da sua rotina e acrescente uma frase que tenha a sua cara.</p>
      <div class="plan-actions">${page!=='planejar'?'<button class="secondary" data-page="planejar">Planejar meus Stories</button>':''}
      <button class="plan-text-button" data-plan-new="daily">Criar roteiro de hoje</button></div>
    </div>
    ${sticker?`<button class="plan-daily-art" data-detail="${safe(sticker.id)}" aria-label="Ver sticker ${safe(sticker.title)}">${svg(sticker)}</button>`:''}
  </section>`;
}
async function loadPlans(force=false){
  const uid=catalogState.user?.id;
  if(!uid||planner.loading||planner.saving||(!force&&planner.loaded&&planner.uid===uid))return;
  if(planner.uid!==uid){planReset();planner.uid=uid;}
  const epoch=planner.epoch,revision=planner.revision;
  planner.loading=true;planner.error='';
  try{
    const rows=[];
    for(let offset=0;;offset+=200){
      const result=await catalogClient.from('content_plans').select('*').eq('user_id',uid)
        .order('updated_at',{ascending:false}).order('id').range(offset,offset+199);
      if(result.error)throw result.error;
      rows.push(...result.data);
      if(result.data.length<200)break;
    }
    if(epoch!==planner.epoch||uid!==catalogState.user?.id||revision!==planner.revision)return;
    planner.rows=rows;planner.loaded=true;void syncNativePlanReminders();
  }catch{
    if(epoch===planner.epoch)planner.error='Não foi possível carregar sua agenda. Confira a conexão e tente novamente.';
  }finally{
    if(epoch===planner.epoch){
      planner.loading=false;
      if(page==='planejar'&&!$('#plan-dialog').open)render('planejar');
      void checkPlanReminders();void mobileOpenPendingPlan();
    }
  }
}
function planRow(row){
  const when=row.scheduled_at?new Date(row.scheduled_at):null;
  const date=when&&planner.view==='scripts'?new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit'}).format(when)+' · ':'';
  return `<article class="plan-row" data-content-type="${planType(row)}" data-plan-drag="${safe(row.id)}" draggable="true">
    <div class="plan-row-time">${when?planTime(when):'Sem data'}<small>${date}${planStatuses[planStatus(row)]}</small></div>
    <button class="plan-row-open" data-plan-open="${safe(row.id)}"><strong>${safe(row.title)}</strong>
      <span class="plan-type-label">${planTypes[planType(row)]}</span><span>${row.scenes.length} Stories</span></button>
    <button class="plan-text-button plan-reschedule" data-plan-reschedule="${safe(row.id)}">Reagendar</button>
  </article>`;
}
function planCalendar(){
  const month=planner.calendarView==='month',selected=planner.selected;
  const start=new Date(selected.getFullYear(),selected.getMonth(),month?1:selected.getDate(),12);
  start.setDate(start.getDate()-(start.getDay()+6)%7);
  const last=new Date(selected.getFullYear(),selected.getMonth()+1,0,12);
  const count=month?Math.ceil((((new Date(selected.getFullYear(),selected.getMonth(),1).getDay()+6)%7)+last.getDate())/7)*7:7;
  const days=Array.from({length:count},(_,index)=>{const date=new Date(start);date.setDate(date.getDate()+index);return date;});
  const label=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(selected);
  const today=planDateKey(new Date()),selectedKey=planDateKey(selected);
  const grouped=new Map();
  for(const row of planner.rows){
    if(!row.scheduled_at)continue;
    const key=planDateKey(new Date(row.scheduled_at));
    grouped.set(key,[...(grouped.get(key)||[]),row]);
  }
  return `<div class="plan-calendar-toolbar">
    <h2>${safe(label)}</h2>
    <div class="plan-calendar-mode" role="group" aria-label="Visão da agenda">
      <button data-plan-calendar="week" aria-pressed="${!month}">Semana</button>
      <button data-plan-calendar="month" aria-pressed="${month}">Mês</button>
    </div>
    <div class="plan-calendar-navigation">
      <button class="plan-icon-button" data-plan-period="-1" aria-label="${month?'Mês anterior':'Semana anterior'}">${icon('arrowleft')}</button>
      <button class="plan-text-button" data-plan-today>Hoje</button>
      <button class="plan-icon-button" data-plan-period="1" aria-label="${month?'Próximo mês':'Próxima semana'}">${icon('arrowright')}</button>
    </div>
  </div>
  ${month?`<div class="plan-month-labels" aria-hidden="true">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(day=>`<span>${day}</span>`).join('')}</div>`:''}
  <div class="${month?'plan-month':'plan-week'}" aria-label="${month?'Calendário mensal':'Dias da semana'}">
    ${days.map(day=>{
      const key=planDateKey(day),rows=(grouped.get(key)||[]).sort((a,b)=>Date.parse(a.scheduled_at)-Date.parse(b.scheduled_at));
      const label=new Intl.DateTimeFormat('pt-BR',{dateStyle:'full'}).format(day);
      return `<button data-plan-day="${key}" aria-pressed="${key===selectedKey}" ${key===today?'aria-current="date"':''}
        class="${month&&day.getMonth()!==selected.getMonth()?'plan-outside-month':''}"
        aria-label="${safe(label)}, ${rows.length} ${rows.length===1?'roteiro':'roteiros'}">
        ${!month?`<span>${new Intl.DateTimeFormat('pt-BR',{weekday:'short'}).format(day).replace('.','')}</span>`:''}
        <strong>${day.getDate()}</strong>
        ${rows.length?`<span class="plan-day-types" aria-hidden="true">${[...new Set(rows.map(planType))].map(type=>`<i data-content-type="${type}"></i>`).join('')}</span>`:''}
        ${month&&rows.length?`<span class="plan-day-count">${rows.length}<span class="plan-calendar-count-label"> ${rows.length===1?'roteiro':'roteiros'}</span></span>
        <span class="plan-calendar-preview" aria-hidden="true">${rows.slice(0,2).map(row=>`<span draggable="true" data-plan-drag="${safe(row.id)}" data-content-type="${planType(row)}" title="${safe(row.title)} — ${planTypes[planType(row)]} — ${planStatuses[planStatus(row)]}">${safe(planTime(row.scheduled_at))} ${safe(row.title)}</span>`).join('')}</span>`:
        `<i class="${rows.length?'has-plans':''}" aria-hidden="true"></i>`}
      </button>`;
    }).join('')}
  </div><div class="plan-type-legend" aria-label="Tipos de conteúdo">${Object.entries(planTypes).map(([key,label])=>`<span data-content-type="${key}">${label}</span>`).join('')}</div><p class="plan-drag-hint">Arraste um roteiro para outro dia ou use Reagendar.</p>`;
}
function movePlanPeriod(direction){
  const selected=planner.selected;
  if(planner.calendarView==='week'){selected.setDate(selected.getDate()+direction*7);return;}
  const target=new Date(selected.getFullYear(),selected.getMonth()+direction,1,12);
  const maxDay=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();
  target.setDate(Math.min(selected.getDate(),maxDay));planner.selected=target;
}
function plannerPage(){
  const selectedKey=planDateKey(planner.selected);
  const scheduled=planner.rows.filter(row=>row.scheduled_at&&planDateKey(new Date(row.scheduled_at))===selectedKey)
    .sort((a,b)=>Date.parse(a.scheduled_at)-Date.parse(b.scheduled_at));
  const rows=planner.view==='agenda'?scheduled:planner.rows;
  return `<section class="planner-page">
    <header class="planner-heading"><div><h1>Sua agenda de conteúdo.</h1><p>Organize seus Stories, do seu jeito.</p></div>
      <button class="primary" data-plan-new="blank">${icon('pen')} Criar roteiro</button></header>
    <div class="plan-tabs" role="tablist" aria-label="Planejamento">
      <button role="tab" data-plan-view="agenda" aria-selected="${planner.view==='agenda'}">Agenda</button>
      <button role="tab" data-plan-view="scripts" aria-selected="${planner.view==='scripts'}">Meus roteiros <span>${planner.rows.length}</span></button>
      <button class="plan-refresh" data-plan-refresh aria-label="Atualizar agenda">${icon('refresh')}</button>
    </div>
    ${planner.view==='agenda'?planCalendar()+`<h2 class="plan-selected-day">${safe(planDateLabel(planner.selected))}</h2>`:''}
    <div class="plan-list" aria-live="polite" aria-busy="${planner.loading}">
      ${planner.loading||(!planner.loaded&&!planner.error)?'<p role="status">Carregando seus roteiros…</p>':planner.error?`<p role="alert">${safe(planner.error)}</p><button class="secondary" data-plan-refresh>Tentar novamente</button>`:
      rows.length?rows.map(planRow).join(''):`<div class="plan-empty"><h3>${planner.view==='agenda'?'Seu dia ainda está em branco.':'Sua próxima história começa aqui.'}</h3>
        <p>${planner.view==='agenda'?'Escolha um tema e prepare uma sequência para este dia.':'Prepare um roteiro e salve para usar quando quiser.'}</p>
        <button class="secondary" data-plan-new="blank">Criar roteiro</button></div>`}
    </div>
    ${dailyPlanCard()}
    <aside class="plan-reminder-settings"><div><h2>Lembretes de postagem</h2>
      <p>${window.MedNative?.enabled?'Receba um aviso neste aparelho, mesmo com o app fechado. Ative os lembretes e escolha o horário ao agendar. O sistema pode atrasar avisos para economizar bateria. Os próximos 60 ficam agendados; abra o app para atualizar os seguintes.':'O lembrete aparece no app. Ative as notificações para receber também um aviso do navegador com o MEDCREATE aberto. Para lembrar com o app fechado, exporte o roteiro para seu calendário e confirme o alerta nele.'}</p>
      <p id="plan-notification-status" role="status"></p></div>
      <button class="secondary" data-plan-notifications>${window.MedNative?.enabled?(planNotificationsEnabled()?'Desativar lembretes':'Ativar lembretes'):(planNotificationsEnabled()?'Desativar notificações do navegador':'Ativar notificações do navegador')}</button>
    </aside>
  </section>`;
}
function blankPlan(){
  return {id:crypto.randomUUID(),title:'',topic:'',
    objective:'engagement',specialty:profile.specialty||'',scheduled_at:null,reminder_lead:10,status:'idea',content_type:'outro',
    scenes:[{text:'',visual:'',sticker_id:''}]};
}
function localInputDate(value){
  if(!value)return '';
  const date=new Date(value);
  return planDateKey(date)+'T'+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
}
function openPlan(id,copy=false){
  const row=copy&&planner.draft?.id===id?planner.draft:id?planner.rows.find(item=>item.id===id):null;
  if(id&&!row)return;
  planner.draft=structuredClone(row||blankPlan());
  if(copy){
    Object.assign(planner.draft,{id:crypto.randomUUID(),title:(row.title+' (cópia)').slice(0,140),status:'idea',scheduled_at:null,reminded_at:null});
    delete planner.draft.updated_at;delete planner.draft.created_at;delete planner.draft.reminder_at;
  }
  const draft=planner.draft;
  draft.status=planStatus(draft);draft.content_type=planType(draft);
  $('#plan-dialog-content').innerHTML=`<form id="plan-form" class="plan-editor">
    <header><h2 id="plan-dialog-title">Uma ideia, uma sequência.</h2>
      <button type="button" class="plan-icon-button" data-plan-close aria-label="Fechar roteiro"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
    <div class="plan-brief">
      <label>Tema<input name="topic" required maxlength="160" value="${safe(draft.topic)}" placeholder="Ex. Bastidores do consultório"></label>
      <label>Objetivo<select name="objective" aria-label="Objetivo">${Object.entries(planObjectives).map(([key,label])=>`<option value="${key}" ${draft.objective===key?'selected':''}>${label}</option>`).join('')}</select></label>
      <label>Tipo de conteúdo<select name="content_type">${Object.entries(planTypes).map(([key,label])=>`<option value="${key}" ${draft.content_type===key?'selected':''}>${label}</option>`).join('')}</select></label>
    </div>
    <p class="plan-editor-note">Escreva cada Story, escolha seus stickers e defina quando postar.</p>
    <label>Nome do roteiro<input name="title" required maxlength="140" value="${safe(draft.title)}" placeholder="Como você quer guardar esta ideia?"></label>
    <div id="plan-scenes">${draft.scenes.map(planScene).join('')}</div>
    <button type="button" class="plan-text-button" data-plan-add>+ Adicionar Story</button>
    <fieldset class="plan-schedule"><legend>Quando postar</legend>
      <label>Data e horário<input name="scheduled" type="datetime-local" value="${safe(localInputDate(draft.scheduled_at))}"></label>
      <label>Lembrar<select name="reminder" aria-label="Lembrar">${[[0,'Na hora'],[10,'10 minutos antes'],[30,'30 minutos antes'],[60,'1 hora antes']].map(([value,label])=>`<option value="${value}" ${draft.reminder_lead===value?'selected':''}>${label}</option>`).join('')}</select></label>
      <p>Horário de ${safe(Intl.DateTimeFormat().resolvedOptions().timeZone)}. Deixe a data vazia para salvar como rascunho.</p>
    </fieldset>
    <label class="plan-preparation">Status de preparação<select name="status">${Object.entries(planStatuses).map(([key,label])=>`<option value="${key}" ${draft.status===key?'selected':''}>${label}</option>`).join('')}</select></label>
    ${row&&!copy?`<button type="button" class="secondary" data-story-from-plan="${safe(row.id)}">Montar sequência de Stories</button><button type="button" class="secondary" data-tp-plan="${safe(row.id)}">Gravar com teleprompter</button>`:""}
    <p id="plan-save-feedback" role="status"></p>
    <div class="plan-editor-footer"><button class="primary" type="submit">Salvar roteiro</button>
      ${row&&!copy?'<button type="button" class="secondary" data-plan-export>Exportar para calendário</button><button type="button" class="secondary" data-plan-duplicate>Duplicar roteiro</button><button type="button" class="plan-text-button" data-plan-remove>Excluir roteiro</button>':''}</div>
  </form>`;
  $('#plan-dialog').showModal();
}
function planScene(scene,index){
  const sticker=stickers.find(item=>item.id===scene.sticker_id);
  return `<section class="plan-scene" data-scene="${index}">
    <div class="plan-scene-header"><h3>Story ${index+1}</h3><div><button class="plan-text-button" type="button" data-plan-copy-text="${index}">Copiar texto</button><button type="button" class="plan-text-button" data-plan-scene-remove="${index}" aria-label="Remover Story ${index+1}">Remover</button></div></div>
    <div class="plan-scene-fields"><div>
      <label>Texto do Story<textarea data-scene-text required maxlength="1800" rows="4" placeholder="O que você vai falar ou escrever?">${safe(scene.text)}</textarea></label>
      <label>O que mostrar<input data-scene-visual maxlength="600" value="${safe(scene.visual)}" placeholder="Ex. Café antes do atendimento"></label>
    </div><div class="plan-scene-sticker"><label>Sticker<select data-scene-sticker aria-label="Sticker do Story ${index+1}"><option value="">Sem sticker</option>
      ${stickers.map(item=>`<option value="${safe(item.id)}" ${item.id===scene.sticker_id?'selected':''}>${safe(item.title)}</option>`).join('')}</select></label>
      <div class="plan-sticker-preview">${sticker?svg(sticker):'<span>Escolha um sticker do catálogo</span>'}</div>
      ${sticker?`<button class="secondary" type="button" data-copy="${safe(sticker.id)}">${icon('copy')} Copiar sticker</button>`:''}
    </div></div>
  </section>`;
}
function capturePlanForm(){
  const form=$('#plan-form');if(!form||!planner.draft)return;
  Object.assign(planner.draft,{title:form.elements.title.value,topic:form.elements.topic.value,
    objective:form.elements.objective.value,
    scheduled_at:form.elements.scheduled.value===localInputDate(planner.draft.scheduled_at)?planner.draft.scheduled_at:form.elements.scheduled.value?new Date(form.elements.scheduled.value).toISOString():null,
    reminder_lead:Number(form.elements.reminder.value),status:form.elements.status.value,content_type:form.elements.content_type.value});
  planner.draft.scenes=[...form.querySelectorAll('[data-scene]')].map(section=>({
    text:section.querySelector('[data-scene-text]').value,
    visual:section.querySelector('[data-scene-visual]').value,
    sticker_id:section.querySelector('[data-scene-sticker]').value
  }));
}
function drawPlanScenes(){
  $('#plan-scenes').innerHTML=planner.draft.scenes.map(planScene).join('');
}
async function savePlan(form){
  if(planner.saving)return;
  capturePlanForm();
  const uid=catalogState.user?.id,epoch=planner.epoch,draft=structuredClone(planner.draft);
  if(!uid)return;
  const feedback=$('#plan-save-feedback'),button=form.querySelector('[type=submit]');
  const scheduled=draft.scheduled_at?new Date(draft.scheduled_at):null;
  if(scheduled&&scheduled<new Date()&&draft.status!=='posted'&&draft.scheduled_at!==planner.rows.find(row=>row.id===draft.id)?.scheduled_at){
    feedback.textContent='Escolha um horário futuro para receber o lembrete, ou escolha o status Publicado.';return;
  }
  const previous=planner.rows.find(row=>row.id===draft.id);
  const keepReminder=previous&&previous.scheduled_at===draft.scheduled_at&&previous.reminder_lead===draft.reminder_lead&&!(previous.status==='posted'&&draft.status!=='posted');
  const values={user_id:uid,title:draft.title.trim(),topic:draft.topic.trim(),objective:draft.objective,
    specialty:draft.specialty.trim(),scenes:draft.scenes,scheduled_at:draft.scheduled_at,
    time_zone:Intl.DateTimeFormat().resolvedOptions().timeZone,reminder_lead:draft.reminder_lead,status:draft.status,content_type:draft.content_type,reminded_at:keepReminder?previous.reminded_at:null};
  planner.saving=true;planner.revision++;button.disabled=true;feedback.textContent='Salvando na sua conta…';
  try{
    const query=draft.updated_at
      ?catalogClient.from('content_plans').update(values).eq('id',draft.id).eq('user_id',uid).eq('updated_at',draft.updated_at)
      :catalogClient.from('content_plans').insert({id:draft.id,...values});
    const {data,error}=await query.select().maybeSingle();
    if(error)throw error;
    if(epoch!==planner.epoch||catalogState.user?.id!==uid)return;
    if(!data){feedback.textContent='Este roteiro mudou em outro aparelho. Feche e atualize a agenda antes de editar novamente.';return;}
    planner.loaded=true;planner.error='';planner.rows=[data,...planner.rows.filter(row=>row.id!==data.id)];void syncNativePlanReminders();
    if(scheduled)planner.selected=scheduled;
    planner.saving=false;$('#plan-dialog').close();render('planejar');toast('Roteiro salvo na sua conta.');
  }catch{
    if(form.isConnected&&epoch===planner.epoch)feedback.textContent='Não foi possível salvar. Seu texto continua aqui. Confira a conexão e tente novamente.';
  }finally{if(epoch===planner.epoch)planner.saving=false;button.disabled=false;}
}
async function removePlan(){
  const draft=planner.draft;
  if(planner.saving||!draft?.updated_at||!window.confirm('Excluir este roteiro da sua conta?'))return;
  const uid=catalogState.user.id,epoch=planner.epoch;planner.saving=true;planner.revision++;
  try{
    const {data,error}=await catalogClient.from('content_plans').delete().eq('id',draft.id).eq('user_id',uid)
      .eq('updated_at',draft.updated_at).select('id');
    if(error)throw error;
    if(epoch!==planner.epoch)return;
    if(!data.length){$('#plan-save-feedback').textContent='O roteiro mudou em outro aparelho. Feche e atualize a agenda.';return;}
    planner.rows=planner.rows.filter(row=>row.id!==draft.id);void syncNativePlanReminders();$('#plan-dialog').close();render('planejar');toast('Roteiro excluído.');
  }catch{if(epoch===planner.epoch)$('#plan-save-feedback').textContent='Não foi possível excluir. Confira a conexão e tente novamente.';}
  finally{if(epoch===planner.epoch)planner.saving=false;}
}
async function reschedulePlan(id,day){
  if(planner.saving||planner.loading)return;
  const row=planner.rows.find(item=>item.id===id),uid=catalogState.user?.id,epoch=planner.epoch;
  if(!row||!uid||!/^\d{4}-\d{2}-\d{2}$/.test(day))return;
  const target=new Date(day+'T12:00:00'),previous=row.scheduled_at?new Date(row.scheduled_at):null;
  target.setHours(previous?previous.getHours():9,previous?previous.getMinutes():0,0,0);
  if(previous&&target.getTime()===previous.getTime())return;
  if(target<new Date())return toast('Escolha um dia futuro para reagendar.');
  planner.saving=true;planner.revision++;
  document.querySelector('.plan-list')?.setAttribute('aria-busy','true');
  try{
    const {data,error}=await catalogClient.from('content_plans').update({scheduled_at:target.toISOString(),time_zone:Intl.DateTimeFormat().resolvedOptions().timeZone,reminded_at:null})
      .eq('id',id).eq('user_id',uid).eq('updated_at',row.updated_at).select().maybeSingle();
    if(epoch!==planner.epoch||uid!==catalogState.user?.id)return;
    if(error)throw error;
    if(!data)return toast('Este roteiro mudou em outro aparelho. Atualize a agenda e tente novamente.');
    planner.rows=planner.rows.map(item=>item.id===id?data:item);planner.selected=target;void syncNativePlanReminders();
    toast('Roteiro reagendado para '+planDateLabel(target)+', às '+planTime(target)+'.');
  }catch{if(epoch===planner.epoch)toast('Não foi possível reagendar. A data anterior foi mantida. Tente novamente.');}
  finally{if(epoch===planner.epoch){planner.saving=false;if(page==='planejar')render('planejar');}}
}
let planDragging=null;
document.addEventListener('dragstart',event=>{
  const item=event.target.closest('[data-plan-drag]');
  if(!item||planner.saving||planner.loading)return;
  planDragging={id:item.dataset.planDrag,uid:catalogState.user?.id};
  event.dataTransfer.setData('text/plain',planDragging.id);event.dataTransfer.effectAllowed='move';
  item.classList.add('plan-dragging');
});
document.addEventListener('dragover',event=>{
  const day=event.target.closest('[data-plan-day]');
  if(!day||!planDragging||planner.saving)return;
  event.preventDefault();event.dataTransfer.dropEffect='move';day.classList.add('plan-drop-target');
});
document.addEventListener('dragleave',event=>{const day=event.target.closest('[data-plan-day]');if(day&&!day.contains(event.relatedTarget))day.classList.remove('plan-drop-target');});
document.addEventListener('drop',event=>{
  const day=event.target.closest('[data-plan-day]'),drag=planDragging;
  if(!day||!drag)return;
  event.preventDefault();planDragging=null;day.classList.remove('plan-drop-target');
  if(drag.uid===catalogState.user?.id)void reschedulePlan(drag.id,day.dataset.planDay);
});
document.addEventListener('dragend',()=>{planDragging=null;document.querySelectorAll('.plan-dragging,.plan-drop-target').forEach(item=>item.classList.remove('plan-dragging','plan-drop-target'));});
function planIcs(row){
  if(!row.scheduled_at)throw new Error('Schedule required');
  const escape=value=>String(value).replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  const stamp=value=>new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const description=row.scenes.map((scene,index)=>'Story '+(index+1)+'\n'+scene.text+'\n'+scene.visual).join('\n\n');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MEDCREATE//Agenda//PT-BR','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'BEGIN:VEVENT','UID:'+row.id+'@studiomed','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(row.scheduled_at),
    'DTEND:'+stamp(Date.parse(row.scheduled_at)+30*60000),'SUMMARY:'+escape('Story — '+row.title),
    'DESCRIPTION:'+escape(description),'URL:'+location.origin+'/#planejar',
    'BEGIN:VALARM','TRIGGER:-PT'+row.reminder_lead+'M','ACTION:DISPLAY','DESCRIPTION:Hora de preparar seu Story',
    'END:VALARM','END:VEVENT','END:VCALENDAR'];
  const encoder=new TextEncoder();
  return lines.map(line=>{
    let folded='',length=0;
    for(const char of line){const size=encoder.encode(char).length;if(length+size>73){folded+='\r\n ';length=1;}folded+=char;length+=size;}
    return folded;
  }).join('\r\n')+'\r\n';
}
function exportPlan(){
  capturePlanForm();
  const row=planner.rows.find(item=>item.id===planner.draft?.id);
  if(!row?.scheduled_at){$('#plan-save-feedback').textContent='Salve o roteiro com uma data e horário antes de exportar.';return;}
  const fields=['title','topic','objective','specialty','scenes','scheduled_at','reminder_lead','status','content_type'];
  if(fields.some(key=>JSON.stringify(row[key])!==JSON.stringify(planner.draft[key]))){
    $('#plan-save-feedback').textContent='Salve as alterações do roteiro antes de exportar para o calendário.';return;
  }
  download(new Blob([planIcs(row)],{type:'text/calendar;charset=utf-8'}),'story-medcreate.ics');
  $('#plan-save-feedback').textContent='Abra o arquivo no seu calendário e confirme o evento e o lembrete. Alterações futuras devem ser atualizadas também no calendário.';
}
function planNotificationsEnabled(){
  if(window.MedNative?.enabled)return MedNative.reminders.enabled(catalogState.user?.id);
  if(!catalogState.user||!('Notification' in window)||Notification.permission!=='granted')return false;
  try{return localStorage.getItem('studiomed-plan-notifications:'+catalogState.user.id)==='on';}catch{return false;}
}
async function togglePlanNotifications(){
  const output=$('#plan-notification-status');
  if(window.MedNative?.enabled){const uid=catalogState.user?.id;if(!uid)return;const button=document.querySelector('[data-plan-notifications]');button.disabled=true;try{if(MedNative.reminders.enabled(uid)){await MedNative.reminders.disable(uid);}else{await MedNative.reminders.enable(uid);if(uid!==catalogState.user?.id){await MedNative.reminders.clear();return;}await syncNativePlanReminders();}if(uid===catalogState.user?.id){render('planejar');toast(MedNative.reminders.enabled(uid)?'Lembretes ativados neste aparelho.':'Lembretes desativados.');}}catch(error){if(output.isConnected)output.textContent=error.message;}finally{if(button.isConnected)button.disabled=false;}return;}
  if(!('Notification' in window)||!('serviceWorker' in navigator)){
    output.textContent='Este navegador não oferece os avisos. Exporte o roteiro para o calendário do aparelho.';return;
  }
  const uid=catalogState.user?.id;if(!uid)return;
  if(planNotificationsEnabled()&&!window.MedNative?.enabled){
    localStorage.removeItem('studiomed-plan-notifications:'+uid);render('planejar');return;
  }
  try{
    const permission=await Notification.requestPermission();
    if(uid!==catalogState.user?.id)return;
    if(permission!=='granted'){output.textContent='Permita notificações nas configurações do navegador ou use o calendário.';return;}
    await navigator.serviceWorker.register('/reminders-sw.js');
    localStorage.setItem('studiomed-plan-notifications:'+uid,'on');
    render('planejar');toast('Avisos ativados neste aparelho.');void checkPlanReminders();
  }catch{output.textContent='Não foi possível ativar os avisos. Você pode usar a exportação para calendário.';}
}
async function checkPlanReminders(){
  const uid=catalogState.user?.id,epoch=planner.epoch;
  if(!uid||!planner.loaded||planner.reminding||$('#plan-reminder')||planner.saving||$('#plan-dialog').open||!['open'].includes(document.body.dataset.gate))return;
  planner.reminding=true;
  try{
    const {data,error}=await catalogClient.from('content_plans').select('*').eq('user_id',uid).neq('status','posted')
      .is('reminded_at',null).lte('reminder_at',new Date().toISOString())
      .gte('scheduled_at',new Date(Date.now()-86400000).toISOString()).order('scheduled_at').limit(1);
    if(error||epoch!==planner.epoch||uid!==catalogState.user?.id)return;
    for(const row of data){
      if(epoch!==planner.epoch)return;
      const claim=await catalogClient.from('content_plans').update({reminded_at:new Date().toISOString()})
        .eq('id',row.id).eq('user_id',uid).eq('updated_at',row.updated_at).is('reminded_at',null).select().maybeSingle();
      if(claim.error||!claim.data||epoch!==planner.epoch)continue;
      planner.rows=planner.rows.map(item=>item.id===row.id?claim.data:item);
      document.querySelector('#plan-reminder')?.remove();
      const banner=document.createElement('aside');banner.id='plan-reminder';banner.setAttribute('role','status');
      banner.innerHTML=`<div><strong>Seu Story está na agenda</strong><p>${safe(row.title)} · ${planTime(row.scheduled_at)}</p></div>
        <button data-plan-open="${safe(row.id)}">Abrir roteiro</button><button data-plan-dismiss aria-label="Fechar lembrete">×</button>`;
      document.body.appendChild(banner);
      if(planNotificationsEnabled()&&!window.MedNative?.enabled){
        try{
          const registration=await navigator.serviceWorker.getRegistration('/');
          if(epoch===planner.epoch)await registration?.showNotification('MEDCREATE — Hora do seu Story',{
            body:'Você tem uma sequência na sua agenda.',tag:'studio-plan-'+row.id,data:{url:'/#planejar'}});
        }catch{ /* The in-app reminder remains available. */ }
      }
    }
  }finally{planner.reminding=false;}
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.planNew){if(!planner.uid)planner.uid=catalogState.user?.id;openPlan(null);}
  if(button.hasAttribute('data-plan-duplicate')&&!planner.saving){capturePlanForm();openPlan(planner.draft?.id,true);}
  if(button.dataset.planReschedule){openPlan(button.dataset.planReschedule);const input=$('#plan-form').elements.scheduled;input.focus();input.scrollIntoView({block:'center',behavior:'instant'});}
  if(button.dataset.planOpen){if(page!=='planejar')navigate('planejar');openPlan(button.dataset.planOpen);$('#plan-reminder')?.remove();}
  if(button.hasAttribute('data-plan-close')&&!planner.saving)$('#plan-dialog').close();
  if(button.dataset.planView){planner.view=button.dataset.planView;render('planejar');}
  if(button.hasAttribute('data-plan-refresh')){await loadPlans(true);}
  if(button.dataset.planDay){planner.selected=new Date(button.dataset.planDay+'T12:00:00');render('planejar');}
  if(button.dataset.planCalendar){planner.calendarView=button.dataset.planCalendar;render('planejar');}
  if(button.dataset.planPeriod){movePlanPeriod(Number(button.dataset.planPeriod));render('planejar');}
  if(button.hasAttribute('data-plan-today')){planner.selected=new Date();render('planejar');}
  if(button.hasAttribute('data-plan-copy-text')){
    capturePlanForm();
    const text=planner.draft.scenes[Number(button.dataset.planCopyText)]?.text;
    if(!text?.trim())return toast('Escreva o texto deste Story antes de copiar.');
    try{await navigator.clipboard.writeText(text);toast('Texto do Story copiado.');}
    catch{toast('Selecione o texto do Story para copiar neste aparelho.');}
  }
  if(button.hasAttribute('data-plan-add')){
    capturePlanForm();if(planner.draft.scenes.length>=8)return toast('Use até 8 Stories por roteiro.');
    planner.draft.scenes.push({text:'',visual:'',sticker_id:''});drawPlanScenes();
  }
  if(button.hasAttribute('data-plan-scene-remove')){
    capturePlanForm();if(planner.draft.scenes.length<=1)return toast('Mantenha pelo menos um Story.');
    planner.draft.scenes.splice(Number(button.dataset.planSceneRemove),1);drawPlanScenes();
  }
  if(button.hasAttribute('data-plan-remove'))await removePlan();
  if(button.hasAttribute('data-plan-export'))exportPlan();
  if(button.hasAttribute('data-plan-notifications'))await togglePlanNotifications();
  if(button.hasAttribute('data-plan-dismiss')){$('#plan-reminder')?.remove();void checkPlanReminders();}
});
document.addEventListener('change',event=>{
  if(event.target.matches('[data-scene-sticker]')){capturePlanForm();drawPlanScenes();}
});
document.addEventListener('submit',async event=>{
  if(event.target.id==='plan-form'){event.preventDefault();await savePlan(event.target);}
});
$('#plan-dialog').addEventListener('cancel',event=>{if(planner.saving)event.preventDefault();});
$('#plan-dialog').addEventListener('close',()=>{$('#plan-dialog-content').replaceChildren();planner.draft=null;});
window.setInterval(()=>void checkPlanReminders(),30000);
window.addEventListener('focus',()=>{if(page==='planejar'&&!$('#plan-dialog').open)void loadPlans(true);else void checkPlanReminders();});

