// Run with Playwright installed, or MEDCREATE_TEST_PLAYWRIGHT pointing to its module.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.MEDCREATE_TEST_PLAYWRIGHT||'playwright');
const dist=path.resolve(__dirname,'../dist');
const current={id:'patch-2',date:'2026-12-09',audience:'subscribers',title:'Novidades do aplicativo',changes:['Uma novidade para assinantes.']};
const older={id:'patch-1',date:'2026-12-08',audience:'subscribers',title:'Patch anterior',changes:['Melhoria anterior.']};
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://medcreate.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{background:#17090b;--serif:Georgia,serif;--sans:Arial,sans-serif}</style><body data-gate="checking" data-view="inicio"><main><h1>MEDCREATE</h1></main><dialog id="other"><button>Outro diálogo</button></dialog></body></html>'}));
  async function install({uid='alice',notes=[current,older],clear=true,blocked=false}={}){
   await page.goto('https://medcreate.test/');
   await page.evaluate(({uid,notes,clear,blocked})=>{
    if(clear)localStorage.clear();
    window.catalogState={user:{id:uid},access:true,admin:false,loading:true,authMode:'login'};
    window.MedcreateReleases=notes;
    if(blocked){Storage.prototype.getItem=function(){throw Error('blocked')};Storage.prototype.setItem=function(){throw Error('blocked')};}
   },{uid,notes,clear,blocked});
   await page.addStyleTag({path:path.join(dist,'release-notes.css')});
   await page.addScriptTag({path:path.join(dist,'release-notes-ui.js')});
  }
  async function enter(){await page.evaluate(()=>{catalogState.loading=false;document.body.dataset.gate='open';});}
  const popup=()=>page.locator('#medcreate-release-dialog');
  await install();assert.equal(await popup().count(),0);
  await enter();await popup().waitFor({state:'visible'});
  assert.equal(await popup().getByRole('heading',{level:2}).innerText(),'Atualizações MEDCREATE');
  assert.equal(await popup().getByRole('article').count(),1,'First visit shows latest only');
  assert(await page.evaluate(()=>{const d=document.querySelector('#medcreate-release-dialog');return d.scrollWidth<=d.clientWidth&&d.getBoundingClientRect().width<=innerWidth;}));
  const screenshotDir=process.env.MEDCREATE_TEST_SCREENSHOTS;
  if(screenshotDir){fs.mkdirSync(screenshotDir,{recursive:true});await page.screenshot({path:path.join(screenshotDir,'release-notes-mobile.png')});await page.setViewportSize({width:1280,height:900});await page.screenshot({path:path.join(screenshotDir,'release-notes-desktop.png')});await page.setViewportSize({width:390,height:844});}
  await popup().getByRole('button',{name:'Continuar no app'}).click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('medcreate:release-notes:alice')),'patch-2');
  await install({clear:false});await enter();assert.equal(await popup().count(),0,'Seen patch stays dismissed across reloads');
  await page.evaluate(()=>{catalogState.user={id:'bob'};document.body.dataset.gate='open';});
  await popup().waitFor({state:'visible'});
  await page.evaluate(()=>{catalogState.loading=true;document.body.dataset.gate='checking';});
  await popup().waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('medcreate:release-notes:bob')),null,'Auth interruption does not mark as read');
  await enter();await popup().waitFor({state:'visible'});await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>localStorage.getItem('medcreate:release-notes:bob')),'patch-2','Escape acknowledges');
  // A close event queued for the previous account must not dismiss the next account's notice.
  await install();await enter();await popup().waitFor({state:'visible'});
  await page.evaluate(()=>{catalogState.user={id:'bob'};document.body.dataset.gate='open';});
  await page.waitForTimeout(80);
  assert(await popup().isVisible());
  assert.equal(await page.evaluate(()=>localStorage.getItem('medcreate:release-notes:bob')),null);
  await install();
  await page.evaluate(()=>{localStorage.setItem('medcreate:release-notes:alice','patch-0');document.querySelector('#other').showModal();});
  await enter();assert.equal(await popup().count(),0);
  await page.evaluate(()=>document.querySelector('#other').close());await popup().waitFor({state:'visible'});
  assert.equal(await popup().getByRole('article').count(),2,'Returning readers see all missed patches');
  await install();
  await page.evaluate(()=>document.body.dataset.view='teleprompter');await enter();assert.equal(await popup().count(),0);
  await page.evaluate(()=>document.body.dataset.view='inicio');await popup().waitFor({state:'visible'});
  await install({notes:[{...current,id:'internal',audience:'internal',title:'Database migration'},current]});
  await enter();await popup().waitFor({state:'visible'});
  assert(!await popup().innerText().then(text=>text.includes('Database migration')));
  await install({notes:[{...current,changes:['<img src=x onerror=alert(1)>']}]});await enter();await popup().waitFor({state:'visible'});
  assert.equal(await popup().locator('img').count(),0,'Notes are text, never executable markup');
  await install();await page.evaluate(()=>catalogState.access=false);await enter();assert.equal(await popup().count(),0,'No popup without subscriber access');
  await install({blocked:true});await enter();await popup().waitFor({state:'visible'});await popup().getByRole('button',{name:'Continuar no app'}).click();
  await page.evaluate(()=>document.body.dataset.view='perfil');assert.equal(await popup().isVisible(),false,'Memory receipt prevents popup loops when storage is unavailable');
  assert.deepEqual(errors,[]);
  console.log('PASS: release gating, per-account receipts/reloads, auth interruption, missed patches, dialog and camera deferral, internal-note exclusion, safe text, blocked storage and mobile layout.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
