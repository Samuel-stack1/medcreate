(()=>{
 const root=document.querySelector('#mobile-story');if(!root)return;
 const $=s=>root.querySelector(s),canvas=$('#composer-canvas'),grid=$('#composer-stickers'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),media=matchMedia('(max-width:760px)');
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const wrap=content=>'<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260">'+content+'</svg>';
 const text=(lines,{bold=false,pill=false,size=49}={})=>{size=Math.min(size,680/Math.max(...lines.map(l=>l.length)));return wrap((pill?'<rect x="20" y="15" width="380" height="230" rx="65" fill="#EDE3D6"/>':'')+lines.map((l,i)=>'<text x="210" y="'+(130+(i-(lines.length-1)/2)*(size+5))+'" dominant-baseline="middle" text-anchor="middle" fill="'+(pill?'#3B0A10':'#fff')+'" font-family="'+(bold?'Poppins,Arial,sans-serif':'Playfair Display,Georgia,serif')+'" font-style="'+(bold?'normal':'italic')+'" font-weight="'+(bold?'800':'400')+'" font-size="'+size+'">'+escape(l)+'</text>').join(''));};
 const items=window.STUDIO_STICKERS;
 let category='Destaques',selected=null,placed=[],photo=0,serial=0;
 const announce=message=>{$('#composer-announcement').textContent=message};
 const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 function animate(el,from={opacity:0,scale:.88,y:8}){if(window.gsap&&!reduce.matches)gsap.fromTo(el,from,{opacity:1,scale:1,y:0,duration:.35,ease:'back.out(1.3)',clearProps:'transform,opacity'})}
 function select(entry){selected=entry;placed.forEach(p=>{p.el.classList.toggle('selected',p===entry);p.el.setAttribute('aria-pressed',String(p===entry))});$('#composer-copy').disabled=!entry}
 function place(item,x=48,y=45,angle=0,width=44){if(placed.length>=8){status('Até 8 stickers nesta prévia. Remova o último para testar outro.');return}const el=document.createElement('button'),img=new Image();el.type='button';el.className='placed-sticker';el.setAttribute('aria-label',item.name+'. Arraste ou use as setas para mover.');el.style.setProperty('--angle',angle+'deg');el.style.width=width+'%';img.src=item.src||uri(item.svg);img.alt='';el.append(img);canvas.append(el);const entry={id:++serial,item,el,x,y,width};placed.push(entry);position(entry);select(entry);$('#composer-undo').disabled=false;animate(img);announce(item.name+' adicionado à foto.');let drag=null;
 el.addEventListener('click',()=>select(entry));el.addEventListener('pointerdown',e=>{select(entry);drag={startX:e.clientX,startY:e.clientY,x:entry.x,y:entry.y};el.setPointerCapture(e.pointerId);root.dataset.dragging='true';});
 el.addEventListener('pointermove',e=>{if(!drag)return;const rect=canvas.getBoundingClientRect();entry.x=Math.max(15,Math.min(85,drag.x+(e.clientX-drag.startX)/rect.width*100));entry.y=Math.max(8,Math.min(88,drag.y+(e.clientY-drag.startY)/rect.height*100));position(entry)});
 const release=()=>{drag=null;root.dataset.dragging='false'};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);
 el.addEventListener('keydown',e=>{const moves={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};if(moves[e.key]){e.preventDefault();select(entry);entry.x=Math.max(15,Math.min(85,entry.x+moves[e.key][0]));entry.y=Math.max(8,Math.min(88,entry.y+moves[e.key][1]));position(entry)}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(entry)}});
 return entry;}
 function position(p){p.el.style.left=p.x+'%';p.el.style.top=p.y+'%'}
 function remove(p){if(!p)return;p.el.remove();placed=placed.filter(x=>x!==p);select(placed.at(-1)||null);$('#composer-undo').disabled=!placed.length;announce('Sticker removido.')}
 function render(){const q=$('#composer-search').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();const list=items.filter(i=>(category==='Todos'||i.cat.includes(category))&&(!q||(i.name+' '+i.tags.join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q)));grid.replaceChildren(...list.map(item=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Adicionar '+item.name);const img=new Image();img.src=item.src||uri(item.svg);img.alt='';img.loading='lazy';b.append(img);b.addEventListener('click',()=>place(item,40+Math.random()*20,35+Math.random()*25,Math.random()*12-6));return b}));$('#composer-empty').hidden=!!list.length;}
 ['Destaques','Todos','Dermatologia','Harmonização facial','Consultório','Skincare','Procedimentos','Toxina botulínica','Preenchimento labial','Autocuidado','Volumes em ml'].forEach(name=>{const b=document.createElement('button');b.textContent=name;b.type='button';b.setAttribute('aria-pressed',String(category===name));b.addEventListener('click',()=>{category=name;$('#composer-search').value='';$('#composer-categories').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();announce('Categoria '+name)});$('#composer-categories').append(b)});
 $('#composer-search').addEventListener('input',render);$('#composer-undo').addEventListener('click',()=>remove(placed.at(-1)));
 const sheet=$('#composer-tray'),handle=$('#tray-handle'),content=$('#tray-content');
 let sheetOpen=true,sheetGesture=null,sheetClickUntil=0,sheetTween=false;
 const sheetExtent=()=>Math.max(0,sheet.offsetHeight-42);
 function tray(open,instant=false){
  sheetOpen=open;root.dataset.tray=open?'open':'closed';content.inert=!open;
  const b=$('#composer-tray-toggle');b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',media.matches?(open?'Fechar bandeja de stickers':'Abrir bandeja de stickers'):(open?'Recolher biblioteca de stickers':'Abrir biblioteca de stickers'));
  $('#composer-tip').textContent=media.matches?'Toque em um sticker. Arraste para deixar do seu jeito.':'Clique em um sticker. Arraste para deixar do seu jeito.';b.classList.toggle('active',open);
  handle.setAttribute('aria-expanded',String(open));handle.setAttribute('aria-label',open?'Recolher bandeja e ver o Story inteiro':'Abrir bandeja de stickers');
  sheet.inert=!open&&!media.matches;
  const target=open?0:-sheetExtent();
  if(!media.matches){
   if(window.gsap){gsap.killTweensOf(sheet);gsap.to(sheet,{marginBottom:0,xPercent:open?0:110,opacity:open?1:0,duration:instant||reduce.matches?0:.45,ease:'power3.inOut'});}else{sheet.style.marginBottom='0px';sheet.style.transform=open?'none':'translateX(110%)';sheet.style.opacity=open?'1':'0';}
   if(!open&&sheet.contains(document.activeElement))$('#composer-tray-toggle').focus();return;
  }
  if(window.gsap)gsap.set(sheet,{xPercent:0,opacity:1});else{sheet.style.transform='none';sheet.style.opacity='1';}
  if(window.gsap){gsap.killTweensOf(sheet);sheetTween=!instant&&!reduce.matches;gsap.to(sheet,{marginBottom:target,duration:sheetTween?.52:0,ease:'power3.inOut',onComplete:()=>sheetTween=false});}else sheet.style.marginBottom=target+'px';
 }
 $('#composer-tray-toggle').addEventListener('click',()=>tray(!sheetOpen));
 $('#desktop-library-close').addEventListener('click',()=>tray(false));
 handle.addEventListener('click',()=>{if(performance.now()<sheetClickUntil)return;tray(!sheetOpen)});
 handle.addEventListener('pointerdown',e=>{if(e.button!==0||!media.matches)return;if(window.gsap)gsap.killTweensOf(sheet);sheetTween=false;sheetGesture={y:e.clientY,start:-parseFloat(getComputedStyle(sheet).marginBottom)||0,moved:false};handle.setPointerCapture(e.pointerId);root.dataset.sheetDragging='true'});
 handle.addEventListener('pointermove',e=>{if(!sheetGesture)return;const delta=e.clientY-sheetGesture.y;if(Math.abs(delta)>5)sheetGesture.moved=true;const value=Math.max(0,Math.min(sheetExtent(),sheetGesture.start+delta));sheet.style.marginBottom=-value+'px'});
 function finishSheet(e,cancelled=false){if(!sheetGesture)return;const moved=sheetGesture.moved,delta=e.clientY-sheetGesture.y;sheetGesture=null;root.dataset.sheetDragging='false';if(moved){sheetClickUntil=performance.now()+400;const amount=-parseFloat(getComputedStyle(sheet).marginBottom)||0;tray(cancelled?sheetOpen:Math.abs(delta)>45?delta<0:amount<sheetExtent()*.5)}}
 handle.addEventListener('pointerup',e=>finishSheet(e));handle.addEventListener('pointercancel',e=>finishSheet(e,true));
 new ResizeObserver(()=>{if(media.matches&&!sheetOpen&&!sheetGesture&&!sheetTween)sheet.style.marginBottom=-sheetExtent()+'px'}).observe(sheet);
 reduce.addEventListener('change',()=>tray(sheetOpen,true));
 const scenePresets=[{"photo":"user-consultorio-v1.jpg","alt":"Consultório iluminado","title":"Cada detalhe, um cuidado","stickers":[["181b565e-3a8a-5f16-ab40-b94d0d466df2",50,68,0,66]]},{"photo":"user-harmonizacao-v1.jpg","alt":"Detalhe de harmonização facial","title":"Valorizando a naturalidade","stickers":[["a2d51817-c17d-56ec-803e-911fcb3ab2d7",50,69,0,64]]},{"photo":"user-skincare-v1.jpg","alt":"Momento de skincare","title":"Seu momento de cuidado","stickers":[["1d0df345-ef55-5c07-907f-a5e07dfc0bc5",50,73,0,62]]}];
 const sceneEdits=new Map();scenePresets.forEach(s=>{const preload=new Image();preload.src='assets/'+s.photo});
 let sceneBusy=false;
 async function showScene(next,initial=false){
  if(sceneBusy)return;sceneBusy=true;
  const s=scenePresets[next],button=$('#composer-background');button.disabled=true;root.setAttribute('aria-busy','true');
  try{if(!initial){const preload=new Image();preload.src='assets/'+s.photo;await preload.decode();sceneEdits.set(photo,placed.map(p=>({item:p.item,x:p.x,y:p.y,angle:parseFloat(p.el.style.getPropertyValue('--angle'))||0,width:p.width})));}
   photo=next;placed.forEach(p=>p.el.remove());placed=[];selected=null;
   const img=$('#composer-photo');img.src='assets/'+s.photo;img.alt=s.alt;
   const edit=sceneEdits.get(next);if(edit)edit.forEach(p=>place(p.item,p.x,p.y,p.angle,p.width));else s.stickers.forEach(([id,x,y,angle,width])=>place(items.find(item=>item.id===id),x,y,angle,width));
   select(null);$('#composer-undo').disabled=!placed.length;
   $('#composer-scene-label').textContent=String(next+1).padStart(2,'0')+' / '+s.title;
   root.querySelectorAll('[data-story-scene]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.storyScene===next)));
   button.setAttribute('aria-label','Ver próximo exemplo de Story. Atual: '+s.title+', '+(next+1)+' de '+scenePresets.length);
   if(window.gsap&&!reduce.matches&&!initial)gsap.fromTo(img,{opacity:.35},{opacity:1,duration:.55,ease:'power2.out'});
   if(!initial)announce('Story '+(next+1)+' de '+scenePresets.length+': '+s.title+'. Foto e stickers atualizados.');
  }catch{status('Não foi possível abrir o exemplo. Tente novamente.')}finally{sceneBusy=false;button.disabled=false;root.removeAttribute('aria-busy')}
 }
 $('#composer-background').addEventListener('click',()=>showScene((photo+1)%scenePresets.length));
 root.querySelectorAll('[data-story-scene]').forEach(b=>b.addEventListener('click',()=>{if(+b.dataset.storyScene!==photo)showScene(+b.dataset.storyScene)}));
 const panel=$('#composer-text-panel'),input=$('#composer-phrase');$('#composer-text').addEventListener('click',()=>{panel.hidden=false;input.focus()});$('#composer-text-close').addEventListener('click',()=>{panel.hidden=true;$('#composer-text').focus()});
 panel.addEventListener('submit',e=>{e.preventDefault();const phrase=input.value.trim();if(!phrase){input.focus();return}const words=phrase.split(/\s+/),lines=[''];for(const word of words){const last=lines.length-1;if((lines[last]+' '+word).trim().length>19&&lines[last])lines.push(word);else lines[last]+=(lines[last]?' ':'')+word}place({name:phrase,svg:text(lines,{size:Math.min(48,155/lines.length)} )},50,45,-4);panel.hidden=true;input.value='';$('#composer-text').focus()});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;$('#composer-text').focus()}});
 async function blobFor(item){if(item.src){const r=await fetch(item.src);if(!r.ok)throw Error('PNG unavailable');return await r.blob()}await document.fonts.ready;const img=new Image();img.src=item.src||uri(item.svg);await img.decode();const c=document.createElement('canvas');c.width=840;c.height=520;c.getContext('2d').drawImage(img,0,0,840,520);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNG')),'image/png'))}
 $('#composer-copy').addEventListener('click',async e=>{if(!selected)return;const b=e.currentTarget,item=selected.item,promise=blobFor(item);b.disabled=true;try{if(navigator.clipboard?.write&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':promise})]);status('Sticker copiado. A colagem no Story depende do aparelho.')}else{const url=URL.createObjectURL(await promise),a=document.createElement('a');a.href=url;a.download='medcreate-sticker.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);status('Seu navegador não copia imagens. Baixamos o PNG transparente.')}}catch{status('Não foi possível copiar aqui. Abra o app para baixar seu sticker.')}finally{b.disabled=!selected}});
 new IntersectionObserver(entries=>{document.body.classList.toggle('story-nav-visible',media.matches&&!entries[0].isIntersecting)},{threshold:0}).observe(root);
 media.addEventListener('change',()=>{document.body.classList.toggle('story-nav-visible',media.matches&&root.getBoundingClientRect().bottom<=0);tray(sheetOpen,true)});
 showScene(0,true);render();tray(!media.matches,true);
})();
