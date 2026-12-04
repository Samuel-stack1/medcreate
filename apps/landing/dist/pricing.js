/* Display prices only. Hubla remains authoritative for charges and coupons. */
(() => {
 const launchEndsAt=Date.parse('2026-12-09T00:00:00-03:00');
 function get(now=Date.now()){
  const launch=now<launchEndsAt;
  return Object.freeze({launch,monthly:launch?50:70,annually:launch?150:190});
 }
 window.MEDCREATE_PRICING=Object.freeze({get,launchEndsAt});
 if(typeof document==='undefined')return;
 let timer;
 function render(){
  const prices=get();
  document.querySelectorAll('[data-pricing-summary]').forEach(el=>el.textContent='R$ '+prices.monthly+'/mês ou R$ '+prices.annually+'/ano.');
  document.querySelectorAll('[data-price]').forEach(el=>el.textContent=String(prices[el.dataset.price]));
  document.querySelectorAll('[data-launch-only]').forEach(el=>el.hidden=!prices.launch);
  document.querySelectorAll('[data-regular-only]').forEach(el=>el.hidden=prices.launch);
  document.querySelector('[data-plan-saving]').textContent='À vista, R$ '+(12*prices.monthly-prices.annually)+' a menos que 12 mensalidades de R$ '+prices.monthly+'.';
  document.querySelector('[data-monthly-terms]').textContent='R$ '+prices.monthly+' cobrados a cada mês.';
  document.querySelector('[data-annual-terms]').textContent='R$ '+prices.annually+' cobrados por ano.';
  clearTimeout(timer);
  if(prices.launch)timer=setTimeout(render,Math.min(launchEndsAt-Date.now()+10,2147483647));
 }
 render();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 window.addEventListener('pageshow',render);
})();
