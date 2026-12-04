/* Motion is progressive enhancement: the page remains usable without GSAP. */
(()=>{
 if(!window.gsap||!window.ScrollTrigger)return;
 gsap.registerPlugin(ScrollTrigger);
 ScrollTrigger.config({ignoreMobileResize:true});
 const media=gsap.matchMedia();
 media.add({mobile:'(max-width:760px)',desktop:'(min-width:761px)',reduce:'(prefers-reduced-motion:reduce)'},ctx=>{
  const {mobile,reduce}=ctx.conditions;
  const tabs=document.querySelector('.demo-tabs'),buttons=[...tabs.querySelectorAll('button')];
  const ink=document.createElement('span');ink.className='theme-ink';ink.setAttribute('aria-hidden','true');tabs.appendChild(ink);
  const setInk=(immediate=false)=>{const active=tabs.querySelector('[aria-selected="true"]');if(!active)return;const a=active.getBoundingClientRect(),p=tabs.getBoundingClientRect();gsap.to(ink,{x:a.left-p.left,width:a.width,duration:reduce||immediate?0:.32,ease:'power3.out',overwrite:true})};
  setInk(true);const observer=new ResizeObserver(()=>setInk(true));observer.observe(tabs);
  const onTheme=()=>{setInk();if(reduce)return;gsap.fromTo('#story-sticker',{opacity:0,y:11,scale:.97},{opacity:1,y:0,scale:1,duration:.42,ease:'power3.out',overwrite:true});};
  document.addEventListener('studio:themechange',onTheme);
  const photo=document.querySelector('#story-photo');const onPhoto=()=>{if(!reduce)gsap.fromTo(photo,{opacity:.35},{opacity:1,duration:.35,ease:'power2.out',overwrite:'auto'})};photo.addEventListener('load',onPhoto);
  const onMenu=()=>{if(reduce)return;if(menuButton.getAttribute('aria-expanded')==='true')gsap.fromTo(nav,{opacity:0,y:-8},{opacity:1,y:0,duration:.25,ease:'power2.out',clearProps:'opacity,visibility,transform'})};menuButton.addEventListener('click',onMenu);
  const header=document.querySelector('.site-header');ScrollTrigger.create({start:8,onUpdate:()=>header.classList.toggle('is-scrolled',scrollY>8)});
  gsap.to('.reading-progress>span',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.documentElement,start:'top top',end:'bottom bottom',scrub:reduce?true:.15}});
  const sectionTriggers=[];document.querySelectorAll('#site-nav a[href^="#"]').forEach(a=>{const section=document.querySelector(a.getAttribute('href'));if(!section)return;sectionTriggers.push(ScrollTrigger.create({trigger:section,start:'top 35%',end:'bottom 35%',onToggle:self=>{if(self.isActive){document.querySelectorAll('#site-nav [aria-current]').forEach(x=>x.removeAttribute('aria-current'));a.setAttribute('aria-current','location')}}}))});
  const cleanups=[];
  if(!reduce){
   gsap.timeline({defaults:{ease:'power3.out'}}).from('.header-inner',{y:-9,opacity:0,duration:.45}).from('.product-label',{y:8,opacity:0,duration:.4},.12).from('.headline-clip>*',{yPercent:105,duration:.8,stagger:.1},.2).from('.hero-description,.hero-cta,.hero-scroll',{y:14,opacity:0,duration:.55,stagger:.07},.48).from('.hero-experience',{y:22,opacity:0,duration:.65},.45);
   gsap.utils.toArray('.section-heading,.type-study,.atelier-copy,.faq-section>div:first-child,.closing h2,.closing .editorial-link').forEach(el=>gsap.from(el,{y:mobile?19:26,opacity:0,duration:.7,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}}));
   gsap.utils.toArray('.collection-gallery .cover').forEach((el,i)=>gsap.from(el,{y:mobile?23:35,opacity:0,duration:.65,delay:mobile?(i%2)*.07:i*.07,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 94%',once:true}}));
   gsap.utils.toArray('.steps li,.theme-directory>a,.faq-list details').forEach(el=>gsap.from(el,{y:13,opacity:0,duration:.5,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 94%',once:true}}));
   if(!mobile)gsap.fromTo('.hero-experience',{y:0},{y:-18,ease:'none',immediateRender:false,scrollTrigger:{trigger:'.editorial-hero',start:'top top',end:'bottom top',scrub:.7}});
   const cta=document.querySelector('.hero-cta');const down=()=>gsap.to(cta,{scale:.975,duration:.12,overwrite:'auto'}),up=()=>gsap.to(cta,{scale:1,duration:.3,ease:'power2.out',overwrite:'auto'});cta.addEventListener('pointerdown',down);['pointerup','pointerleave','pointercancel'].forEach(e=>cta.addEventListener(e,up));cleanups.push(()=>{cta.removeEventListener('pointerdown',down);['pointerup','pointerleave','pointercancel'].forEach(e=>cta.removeEventListener(e,up))});
   document.querySelectorAll('.faq-list details').forEach(detail=>{const summary=detail.querySelector('summary'),panel=detail.querySelector('p');const click=e=>{e.preventDefault();gsap.killTweensOf(panel);if(detail.open){gsap.to(panel,{height:0,opacity:0,duration:.22,ease:'power2.inOut',onComplete:()=>{detail.open=false;gsap.set(panel,{clearProps:'height,opacity,overflow'});ScrollTrigger.refresh()}})}else{detail.open=true;gsap.fromTo(panel,{height:0,opacity:0,overflow:'hidden'},{height:'auto',opacity:1,duration:.3,ease:'power2.out',onComplete:()=>{gsap.set(panel,{clearProps:'height,opacity,overflow'});ScrollTrigger.refresh()}})}};summary.addEventListener('click',click);cleanups.push(()=>{summary.removeEventListener('click',click);gsap.set(panel,{clearProps:'height,opacity,overflow'})})});
  }
  const refresh=()=>ScrollTrigger.refresh();document.fonts.ready.then(refresh);window.addEventListener('load',refresh,{once:true});
  return ()=>{observer.disconnect();ink.remove();document.removeEventListener('studio:themechange',onTheme);photo.removeEventListener('load',onPhoto);gsap.killTweensOf(photo);gsap.killTweensOf('#story-sticker');gsap.set(photo,{clearProps:'opacity'});gsap.set('#story-sticker',{clearProps:'opacity,visibility,transform'});menuButton.removeEventListener('click',onMenu);cleanups.forEach(fn=>fn());window.removeEventListener('load',refresh);};
 });
})();
