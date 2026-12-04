/* Help content describes shipped tools. No support contact or commercial terms assumed. */
const helpTopics=[
 ['stickers','Stickers',[
  ['Como encontro e guardo um sticker?','Abra Stickers e escolha uma coleção. Use a busca para encontrar uma frase. Toque no coração para guardar a figurinha em Favoritos, dentro de Stickers.','catalogo','Abrir stickers'],
  ['Como uso uma figurinha no Instagram?','Toque em Copiar no MEDCREATE, abra a edição do seu Story no Instagram e tente colar a imagem. A cópia depende do aparelho. Se não funcionar, baixe o PNG e adicione a imagem ao Story pela ferramenta de fotos do Instagram.'],
  ['O fundo preto vai aparecer no PNG?','Não. O fundo preto ou claro serve apenas para visualizar a arte. O PNG mantém a transparência da figurinha. Para conferir, coloque a imagem sobre uma foto, em vez de olhar apenas a miniatura da galeria.'],
  ['Posso mudar a cor de uma figurinha pronta?','Sim. Toque em Cor, escolha um tom e espere a prévia ficar pronta. Depois copie ou baixe. A cor escolhida se aplica à arte inteira; para manter as cores da ilustração, escolha Original.']
 ]],
 ['criar','Criar figurinhas',[
  ['Como crio uma figurinha com minha frase?','Em Criar, escreva o texto, escolha a fonte e ajuste o estilo. Use Enter para separar linhas. Confira a prévia e baixe o PNG ou copie a figurinha.','criar','Abrir editor'],
  ['Como continuo uma criação depois?','Use Salvar criação para guardar uma versão editável na conta. Você a encontra em Minhas criações, dentro de Criar. Baixar o PNG exporta a imagem; salvar a criação permite voltar aos ajustes.','minhas','Ver minhas criações']
 ]],
 ['stories','Montar Stories',[
  ['Como monto uma sequência de Stories?','Abra Stories dentro de Criar, adicione suas fotos e escolha os textos e stickers de cada página. A montagem é manual. Salve o projeto para continuar depois e exporte quando estiver pronto.','stories','Montar Stories'],
  ['Como salvo uma sequência no iPhone?','No app instalado, use Salvar sequência e permita adicionar as imagens ao Fotos. Pelo site, o aparelho pode abrir o menu de compartilhamento: procure Salvar imagens. Se essa opção não aparecer, use a exportação individual. O comportamento depende do navegador e do sistema.'],
  ['Qual é o tamanho das imagens?','As páginas são exportadas em 1080 × 1920 pixels, no formato vertical 9:16. Você pode escolher PNG ou JPEG. A publicação é feita por você no Instagram; o MEDCREATE não posta automaticamente.']
 ]],
 ['video','Teleprompter',[
  ['Como gravo com o roteiro na tela?','Abra Teleprompter dentro de Criar. Escreva seu texto ou traga um roteiro da Agenda, ajuste o tamanho e a velocidade e abra a câmera. Permita câmera e microfone. O texto fica no meio da prévia e não entra no vídeo gravado.','teleprompter','Abrir teleprompter'],
  ['O que faço quando termino de gravar?','Ao parar, você pode reproduzir o vídeo, salvar ou baixar e descartar na própria tela. Confira a gravação antes de descartar. Salve antes de fechar a página ou sair da conta: o vídeo temporário não é guardado na nuvem.'],
  ['A câmera não abre ou o vídeo está sem som. E agora?','Confira a permissão de câmera e microfone nos ajustes do aparelho ou do navegador. Feche outros aplicativos que estejam usando a câmera, volte ao MEDCREATE e tente novamente. Teste uma gravação curta e confira o som antes de gravar o conteúdo completo.'],
  ['Como ficam o formato e o espelhamento?','A saída é vertical 9:16. A câmera frontal grava espelhada, como a prévia. A opção Full HD busca até 1080 × 1920; a resolução disponível depende do aparelho. O enquadramento central pode recortar as laterais da câmera.']
 ]],
 ['agenda','Agenda',[
  ['Como organizo e reagendo meu conteúdo?','Na Agenda, crie um roteiro manual, defina o tipo, a cor, o status e a data. Alterne entre Semana e Mês. Para mudar o dia, use Reagendar ou arraste o roteiro. Também é possível duplicar um roteiro e editar a cópia.','planejar','Abrir agenda'],
  ['Os lembretes funcionam com o app fechado?','No aplicativo instalado, ative os lembretes e permita notificações. Pelo site, os avisos do navegador dependem do MEDCREATE aberto; você também pode exportar para o calendário e conferir o alerta nele. O sistema do celular pode atrasar notificações.'],
  ['A agenda publica ou conecta ao Google Agenda?','Ainda não há publicação automática nem conexão direta com o Google Agenda. Você organiza o conteúdo no MEDCREATE e publica manualmente. A exportação de um roteiro para o calendário é uma alternativa, sem sincronização automática.']
 ]],
 ['conta','Conta e acesso',[
  ['Esqueci minha senha. Como recupero?','Na tela de entrada, toque em Esqueci minha senha e informe o e-mail da sua conta. Confira também o spam. Abra o e-mail mais recente; se o link expirou ou já foi usado, solicite outro. No app instalado, a troca abre no navegador; depois entre no app com a nova senha.'],
  ['Meu acesso não apareceu. O que confiro?','Verifique se entrou com o e-mail correto e toque em Atualizar acesso no Perfil. Confira sua conexão. Se o aviso continuar, guarde uma captura da mensagem e a versão do aparelho para relatar o problema. Não compartilhe senha ou dados de cartão.'],
  ['Posso usar minha conta em outro celular?','Sim. Entre com a mesma conta para acessar os dados salvos e sincronizados, como perfil, favoritos, criações, agenda e projetos de Stories. Aguarde a confirmação de salvamento antes de trocar de aparelho. Vídeos temporários do teleprompter ficam no aparelho em que foram gravados.'],
  ['Como excluo minha conta?','No Perfil, escolha Excluir minha conta e leia a confirmação antes de continuar. A exclusão é definitiva e remove os dados da conta. Imagens e vídeos já exportados para sua galeria continuam sob seu controle no aparelho.']
 ]]
];
function helpPage(){
 return `<section class="help-page" aria-labelledby="help-title"><button class="help-back" data-page="${catalogState.user?'perfil':'acesso'}">${icon('arrowleft')} ${catalogState.user?'Perfil':'Voltar para entrar'}</button><header class="help-intro"><h1 id="help-title">Como podemos ajudar?</h1><p>Um caminho simples para cada dúvida.</p></header><label class="help-search" for="help-search">${icon('search')}<input id="help-search" type="search" placeholder="Busque por senha, baixar, câmera…" autocomplete="off" aria-label="Buscar na ajuda"></label><div class="help-layout"><nav class="help-topics" aria-label="Assuntos da ajuda"><button data-help-topic="all" aria-pressed="true">Todas as dúvidas</button>${helpTopics.map(([id,label])=>`<button data-help-topic="${id}" aria-pressed="false">${label}</button>`).join('')}</nav><div class="help-answers"><p id="help-results" class="help-results" role="status" aria-live="polite"></p>${helpTopics.map(([id,label,rows])=>`<section class="help-group" data-help-group="${id}" aria-labelledby="help-${id}"><h2 id="help-${id}">${label}</h2>${rows.map(([q,a,route,action])=>`<details class="help-question" data-help-text="${escapeHTML((label+' '+q+' '+a).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())}"><summary>${escapeHTML(q)}<span aria-hidden="true"></span></summary><div class="help-answer"><p>${escapeHTML(a)}</p>${route?`<button class="help-action" data-page="${route}">${action}</button>`:''}</div></details>`).join('')}</section>`).join('')}<div class="help-empty" id="help-empty" hidden><h2>Vamos tentar de outro jeito?</h2><p>Use uma palavra mais curta, como “vídeo” ou “senha”.</p><button data-help-clear>Limpar busca e filtros</button></div><aside class="help-safety"><h2>Se algo não funcionar</h2><p>Anote a mensagem, o modelo do celular e o que estava fazendo. Uma captura ajuda a explicar. Nunca compartilhe sua senha, dados de cartão ou informações de pacientes.</p></aside></div></div></section>`;
}
function filterHelp(){
 const root=document.querySelector('.help-page');if(!root)return;
 const query=(root.querySelector('#help-search').value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const topic=root.querySelector('[data-help-topic][aria-pressed="true"]')?.dataset.helpTopic||'all';let count=0;
 root.querySelectorAll('[data-help-group]').forEach(group=>{let visible=0;group.querySelectorAll('.help-question').forEach(row=>{row.hidden=(topic!=='all'&&topic!==group.dataset.helpGroup)||!query.split(/\s+/).every(word=>row.dataset.helpText.includes(word));if(!row.hidden)visible++;});group.hidden=!visible;count+=visible;});
 root.querySelector('#help-empty').hidden=count>0;root.querySelector('#help-results').textContent=query||topic!=='all'?`${count} ${count===1?'resposta encontrada':'respostas encontradas'}`:'';
}
document.addEventListener('input',event=>{if(event.target.id==='help-search')filterHelp();});
document.addEventListener('click',event=>{const button=event.target.closest('[data-help-topic],[data-help-clear]');if(!button)return;const root=button.closest('.help-page');if(!root)return;const topic=button.dataset.helpTopic||'all';root.querySelectorAll('[data-help-topic]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.helpTopic===topic)));if(button.hasAttribute('data-help-clear'))root.querySelector('#help-search').value='';filterHelp();});
