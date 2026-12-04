/* One accessible font chooser for stickers and Story text. */
let activeFontPicker=null;
function creationFontControl(id,selected){
  const f=creationFonts[selected]||creationFonts.serif;
  return `<select id="${id}" class="font-picker-state" hidden aria-hidden="true" tabindex="-1">${creationFontOptions(selected)}</select><button type="button" id="${id}-trigger" class="font-picker-trigger" data-font-picker="${id}" aria-haspopup="dialog" aria-controls="font-picker-dialog" aria-expanded="false"><span class="font-trigger-sample" style='font:${creationFont(selected,28)}' aria-hidden="true">Aa</span><span class="font-trigger-copy"><strong>${f.label}</strong><small>${f.group}</small></span>${icon('chevronright')}</button>`;
}
function syncCreationFontControl(id,selected){
  const trigger=document.getElementById(id+'-trigger'),f=creationFonts[selected];if(!trigger||!f)return;
  trigger.querySelector('strong').textContent=f.label;trigger.querySelector('small').textContent=f.group;trigger.querySelector('.font-trigger-sample').style.font=creationFont(selected,28);
}
function ensureFontPicker(){
  let dialog=document.getElementById('font-picker-dialog');if(dialog)return dialog;
  dialog=document.createElement('dialog');dialog.id='font-picker-dialog';dialog.setAttribute('aria-labelledby','font-picker-title');
  dialog.innerHTML=`<div class="font-picker-shell"><div class="font-picker-heading"><div><h2 id="font-picker-title">Escolha sua fonte.</h2><p>Veja seu texto em cada estilo.</p></div><button type="button" class="font-picker-close" data-font-picker-close aria-label="Fechar fontes" autofocus>×</button></div><label class="font-picker-search" for="font-picker-search">${icon('search')}<input id="font-picker-search" type="search" placeholder="Buscar fonte" autocomplete="off"></label><div class="font-picker-categories" role="group" aria-label="Estilo de fonte">${['Todas','Editoriais','Modernas','Manuscritas'].map(group=>`<button type="button" data-font-group="${group}" aria-pressed="${group==='Todas'}">${group}</button>`).join('')}</div><p id="font-picker-count" class="font-picker-count" role="status"></p><div id="font-picker-options" class="font-picker-options" role="group" aria-label="Fontes disponíveis"></div></div>`;
  dialog.addEventListener('close',()=>{if(!dialog.open)finishFontPicker();});
  dialog.addEventListener('click',event=>{if(event.target===dialog)closeFontPicker();});
  document.body.append(dialog);return dialog;
}
function renderFontPickerOptions(){
  const state=activeFontPicker;if(!state)return;
  const matches=Object.entries(creationFonts).filter(([,f])=>(state.group==='Todas'||f.group===state.group)&&normalize(f.label+' '+f.family).includes(normalize(state.query)));
  document.getElementById('font-picker-count').textContent=matches.length+(matches.length===1?' fonte':' fontes');
  document.getElementById('font-picker-options').innerHTML=matches.length?matches.map(([key,f])=>`<button type="button" class="font-picker-option" data-font-choice="${key}" aria-pressed="${state.select.value===key}" aria-label="${f.label}"><span class="font-choice-preview" style='font:${creationFont(key,27)}' aria-hidden="true">${escapeHTML(state.sample)}</span><span class="font-choice-label">${f.label}</span><span class="font-choice-check" aria-hidden="true">${state.select.value===key?icon('check'):''}</span></button>`).join(''):'<div class="font-picker-empty"><p>Nenhuma fonte encontrada.</p><button type="button" data-font-clear>Limpar busca</button></div>';
  document.querySelectorAll('[data-font-group]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.fontGroup===state.group)));
}
function openFontPicker(id,trigger){
  const select=document.getElementById(id);if(!select||select.disabled)return;
  closeFontPicker();const dialog=ensureFontPicker();
  const layer=id==='story-layer-font'?selectedStoryLayer():null;
  const sample=(layer?.text||editor.text||'Sua rotina, seu jeito.').replace(/\s+/g,' ').trim().slice(0,60)||'Sua rotina, seu jeito.';
  activeFontPicker={select,trigger,uid:catalogState.user?.id,page,layerId:layer?.id,group:'Todas',query:'',sample,overflow:document.body.style.overflow};
  document.body.style.overflow='hidden';trigger.setAttribute('aria-expanded','true');document.getElementById('font-picker-search').value='';renderFontPickerOptions();dialog.showModal();
  if(matchMedia('(pointer:fine)').matches)document.getElementById('font-picker-search').focus();
}
function finishFontPicker(){const state=activeFontPicker;activeFontPicker=null;if(state){document.body.style.overflow=state.overflow;state.trigger?.setAttribute('aria-expanded','false');if(state.trigger?.isConnected)state.trigger.focus({preventScroll:true});}}
function closeFontPicker(){const dialog=document.getElementById('font-picker-dialog');if(dialog?.open)dialog.close();finishFontPicker();}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.fontPicker){openFontPicker(button.dataset.fontPicker,button);return;}
  if(button.hasAttribute('data-font-picker-close')){closeFontPicker();return;}
  const state=activeFontPicker;if(!state)return;
  if(button.dataset.fontGroup){state.group=button.dataset.fontGroup;renderFontPickerOptions();return;}
  if(button.hasAttribute('data-font-clear')){state.query='';document.getElementById('font-picker-search').value='';renderFontPickerOptions();document.getElementById('font-picker-search').focus();return;}
  if(!button.dataset.fontChoice)return;
  const key=button.dataset.fontChoice;
  if(!Object.hasOwn(creationFonts,key)||!state.select.isConnected||state.uid!==catalogState.user?.id||state.page!==page||(state.layerId&&state.layerId!==selectedStoryLayer()?.id)){closeFontPicker();return;}
  state.select.value=key;state.select.dispatchEvent(new Event('input',{bubbles:true}));syncCreationFontControl(state.select.id,key);closeFontPicker();
});
document.addEventListener('input',event=>{if(event.target.id==='font-picker-search'&&activeFontPicker){activeFontPicker.query=event.target.value;renderFontPickerOptions();}});
document.addEventListener('keydown',event=>{
  if(!activeFontPicker||!event.target.closest('[data-font-choice]')||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  event.preventDefault();const buttons=[...document.querySelectorAll('[data-font-choice]')],i=buttons.indexOf(event.target.closest('[data-font-choice]'));
  buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(i+(event.key==='ArrowDown'?1:buttons.length-1))%buttons.length]?.focus();
});
window.addEventListener('hashchange',closeFontPicker);
