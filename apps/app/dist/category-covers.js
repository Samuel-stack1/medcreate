/* Approved category photos supplied in MEDCREATE, December 2026. */
(function(){
  const photos={
    autocuidado:['autocuidado','50% 40%'],
    cardiologia:['cardiologia','50% 45%'],
    'cirurgia-plastica':['cirurgia-plastica','50% 40%'],
    consultorio:['consultorio','50% 45%'],
    dermatologia:['dermatologia','50% 40%'],
    dermatopediatria:['dermatopediatria','50% 35%'],
    endocrinologia:['endocrinologia','50% 45%'],
    gastroenterologia:['gastroenterologia','50% 45%'],
    'ginecologia-obstetricia':['ginecologia-obstetricia','50% 50%'],
    maternidade:['maternidade','50% 45%'],
    natal:['natal','50% 45%'],
    neurologia:['neurologia','50% 45%'],
    nutrologia:['nutrologia','50% 45%'],
    oftalmologia:['oftalmologia','50% 45%'],
    ortopedia:['ortopedia','50% 40%'],
    pediatria:['pediatria','50% 40%'],
    labial:['labial','50% 40%'],
    procedimentos:['procedimentos','50% 40%'],
    psiquiatria:['psiquiatria','50% 45%'],
    rotina:['rotina','50% 45%'],
    skincare:['skincare','50% 40%'],
    toxina:['toxina','50% 45%'],
    urologia:['urologia','50% 45%'],
    verao:['verao','50% 45%']
  };
  const aliases={
    cirurgia:'cirurgia-plastica',dermatologista:'dermatologia',
    ginecologia:'ginecologia-obstetricia','ginecologia-e-obstetricia':'ginecologia-obstetricia',
    'g-o':'ginecologia-obstetricia',go:'ginecologia-obstetricia',
    'preenchimento-labial':'labial',procedimento:'procedimentos','rotina-medica':'rotina',
    'skin-care':'skincare','toxina-botulinica':'toxina'
  };
  const covers={};
  for(const [key,[slug,position]] of Object.entries(photos))covers[key]={image:'assets/category-'+slug+'-20261209.webp',position};
  for(const [alias,key] of Object.entries(aliases))covers[alias]=covers[key];
  window.MedcreateCategoryCovers=Object.freeze(covers);
})();
