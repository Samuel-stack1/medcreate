/* Mobile-first interactions; GSAP enhances a readable, fully visible static page. */
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function videoAsset(value){if(!value)return null;try{const u=new URL(value,location.href);return u.protocol==='https:'||(u.origin===location.origin&&u.protocol==='http:')?u.href:null;}catch{return null;}}
const salesVideo=videoAsset(window.MEDCREATE_VIDEO?.src);
if(salesVideo){
 const video=$('#sales-video');video.src=salesVideo;
 const poster=videoAsset(window.MEDCREATE_VIDEO?.poster);if(poster)video.poster=poster;
 const captions=videoAsset(window.MEDCREATE_VIDEO?.captions);if(captions){const track=document.createElement('track');track.kind='captions';track.srclang='pt-BR';track.label='Português';track.src=captions;track.default=true;video.append(track);}
 $('#apresentacao').hidden=false;$('#hero-demo-link').href='#apresentacao';$('#hero-demo-link').textContent='Assista à apresentação';
 video.addEventListener('error',()=>{$('#vsl-feedback').textContent='O vídeo não carregou. Confira a conexão ou continue para a demonstração abaixo.';});
}
const menu=$('.menu-toggle'),menuPanel=$('#mobile-menu');
function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');menuPanel.hidden=true;$('main').inert=false;$('footer').inert=false;}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');menuPanel.hidden=!open;$('main').inert=open;$('footer').inert=open;if(open)menuPanel.querySelector('a').focus();});
menuPanel.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menuPanel.hidden){closeMenu();menu.focus();}});
matchMedia('(min-width:761px)').addEventListener('change',event=>{if(event.matches)closeMenu();});
const scenes={cafe:{photo:'assets/user-bomdia-v1.jpg',alt:'Café e materiais de estudo com um estetoscópio',sticker:'bom-dia'},consultorio:{photo:'assets/user-consultorio-v1.jpg',alt:'Um momento no consultório',sticker:'cafe'},plantao:{photo:'assets/user-plantao-v1.jpg',alt:'Profissionais em um corredor hospitalar',sticker:'plantao'}};
const stickers={'bom-dia':{src:'assets/sticker-bom-dia.png',alt:'Bom dia com café'},cafe:{src:'assets/sticker-cafe.png',alt:'Primeiro, o café'},plantao:{src:'assets/sticker-plantao.png',alt:'Bom dia de plantão'}};
let photoRevision=0;
function setSticker(key){const item=stickers[key];if(!item)return;const image=$('#scene-sticker');image.src=item.src;image.alt=item.alt;all('[data-demo-sticker]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.demoSticker===key)));if(window.gsap&&!reduce.matches){gsap.killTweensOf(image);gsap.fromTo(image,{scale:.92,rotation:-9},{scale:1,rotation:-5,duration:.42,ease:'power3.out'});}}
all('[data-demo-sticker]').forEach(b=>b.addEventListener('click',()=>setSticker(b.dataset.demoSticker)));
all('[data-scene]').forEach(button=>button.addEventListener('click',async()=>{const scene=scenes[button.dataset.scene],revision=++photoRevision;all('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));setSticker(scene.sticker);const image=new Image();image.src=scene.photo;try{await image.decode();}catch{return;}if(revision!==photoRevision)return;const target=$('#scene-photo');target.src=scene.photo;target.alt=scene.alt;if(window.gsap&&!reduce.matches)gsap.fromTo(target,{opacity:.55},{opacity:1,duration:.35,ease:'power2.out'});}));
function selectTool(key,focus=false){const target=$('[data-tool="'+key+'"]');if(!target)return;all('[data-tool]').forEach(b=>{const active=b===target;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});all('.tool-panel').forEach(p=>p.hidden=p.id!=='panel-'+key);if(focus)target.focus();if(window.gsap&&!reduce.matches)gsap.fromTo($('#panel-'+key),{opacity:.5,y:8},{opacity:1,y:0,duration:.25,ease:'power2.out'});window.ScrollTrigger?.refresh();}
all('[data-tool]').forEach(button=>{button.addEventListener('click',()=>selectTool(button.dataset.tool));button.addEventListener('keydown',event=>{const buttons=all('[data-tool]'),i=buttons.indexOf(button);let next;if(event.key==='ArrowRight')next=(i+1)%buttons.length;if(event.key==='ArrowLeft')next=(i+buttons.length-1)%buttons.length;if(event.key==='Home')next=0;if(event.key==='End')next=buttons.length-1;if(next!==undefined){event.preventDefault();selectTool(buttons[next].dataset.tool,true);}});});
all('[data-type]').forEach(button=>button.addEventListener('click',()=>{all('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const sample=$('#type-sample');sample.style.fontFamily=button.dataset.type==='sans'?'var(--sans)':'var(--serif)';sample.style.fontStyle=button.dataset.type==='italic'?'italic':'normal';sample.style.fontSize=button.dataset.type==='sans'?'clamp(24px,3vw,34px)':'';if(window.gsap&&!reduce.matches)gsap.fromTo(sample,{opacity:.4},{opacity:1,duration:.25});}));

const dailyIdeas=[['Um detalhe para o seu dia.','Mostre um momento da sua rotina e acrescente uma frase que tenha a sua cara.'],['O cuidado também mora nos detalhes.','Escolha um pequeno bastidor do seu dia e conte o que ele significa para você.'],['Uma pausa também pode virar Story.','Registre seu café ou um intervalo e combine a foto com uma figurinha.']];
let dailyIdeaIndex=0;
$('.daily-next').addEventListener('click',()=>{dailyIdeaIndex=(dailyIdeaIndex+1)%dailyIdeas.length;$('#daily-idea-title').textContent=dailyIdeas[dailyIdeaIndex][0];$('#daily-idea-copy').textContent=dailyIdeas[dailyIdeaIndex][1];});

const planDialog=$('#plan-dialog');let returnFocus=null;
function verifiedCheckout(value){try{const u=new URL(value);return u.protocol==='https:'&&(u.hostname==='hub.la'||u.hostname.endsWith('.hub.la'))?u.href:null;}catch{return null;}}
all('[data-plan]').forEach(button=>button.addEventListener('click',()=>{const plan=button.dataset.plan,url=window.MEDCREATE_CHECKOUT?.enabled===true?verifiedCheckout(window.MEDCREATE_CHECKOUT?.[plan]):null;if(url){location.assign(url);return;}returnFocus=button;const pricing=window.MEDCREATE_PRICING.get();$('#selected-plan').textContent=plan==='annually'?'Plano anual · R$ '+pricing.annually+' por ano':'Plano mensal · R$ '+pricing.monthly+' por mês';planDialog.showModal();}));
all('.dialog-close,[data-close-plan]').forEach(b=>b.addEventListener('click',()=>planDialog.close()));
planDialog.addEventListener('click',event=>{if(event.target!==planDialog)return;const r=planDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)planDialog.close();});
planDialog.addEventListener('close',()=>returnFocus?.focus({preventScroll:true}));
if(window.MEDCREATE_CHECKOUT?.enabled===true&&verifiedCheckout(window.MEDCREATE_CHECKOUT?.monthly)&&verifiedCheckout(window.MEDCREATE_CHECKOUT?.annually))$('#sales-status').textContent='Escolha seu plano e conclua a assinatura no checkout da Hubla.';
const planBar=$('#mobile-plan-bar');
function updatePlanBar(){const hero=$('.hero').getBoundingClientRect(),plans=$('#planos').getBoundingClientRect(),footer=$('.site-footer').getBoundingClientRect();planBar.hidden=innerWidth>760||hero.bottom>0||(plans.top<innerHeight&&plans.bottom>0)||footer.top<innerHeight;}
window.addEventListener('scroll',updatePlanBar,{passive:true});window.addEventListener('resize',updatePlanBar,{passive:true});updatePlanBar();
// No autoplay, continuous floating, smooth-scroll library, or hidden content dependency.
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});
 const mm=gsap.matchMedia();
 mm.add({desktop:'(min-width:761px)',mobile:'(max-width:760px)',reduce:'(prefers-reduced-motion: reduce)'},context=>{
  if(context.conditions.reduce)return;
  const desktop=context.conditions.desktop;
  gsap.from('.hero-copy h1',{y:24,opacity:0,duration:.85,ease:'power3.out',clearProps:'transform,opacity'});
  const heroPath=$('.hero-underline path');
  if(heroPath){const length=heroPath.getTotalLength();gsap.fromTo(heroPath,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,duration:1.1,delay:.35,ease:'power2.out'});}
  const story=gsap.timeline({scrollTrigger:{trigger:'.story-demo',start:'top 90%',end:'center 45%',scrub:1}});
  story.from('.story-canvas',{rotation:desktop?4:2,scale:.96,transformOrigin:'50% 60%',ease:'none'},0)
   .from('#scene-sticker',{x:35,y:45,scale:.8,rotation:7,ease:'power2.out'},.12)
   .from('.sticker-drawer',{y:35,rotation:desktop?-3:-2,ease:'power2.out'},.22);
  all('.ink-path').forEach(path=>{const length=path.getTotalLength();gsap.fromTo(path,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,ease:'none',scrollTrigger:{trigger:path.closest('section'),start:'top 85%',end:'center 35%',scrub:1}});});
  gsap.from('.brand-pause img',{scale:.82,rotation:-8,ease:'power2.out',scrollTrigger:{trigger:'.brand-pause',start:'top 85%',end:'center 50%',scrub:1}});
  return()=>{};
 });
 document.fonts.ready.then(()=>ScrollTrigger.refresh());window.addEventListener('load',()=>ScrollTrigger.refresh(),{once:true});
}
