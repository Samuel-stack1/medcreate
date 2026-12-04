# Studio Med — site de apresentação

Site separado do protótipo do app. HTML/CSS/JavaScript estáticos em dist, com a paleta e as fotografias aprovadas. O aplicativo existente não foi alterado.

Inclui apresentação, catálogo com links às coleções, demonstração interativa com três temas e exportação PNG transparente, chamada para o ateliê e perguntas frequentes. Links externos abrem a prévia web. Sem pagamentos, formulários de cadastro, IA, depoimentos ou avaliações inventadas. Lojas e contratação são descritas como futuras.

Validação: sintaxe JavaScript; revisão visual desktop e mobile 390 px; teste de largura 320 px sem overflow; menu móvel, navegação por âncoras, troca de tema, abertura de FAQ e download real; nenhum erro de console ou imagem quebrada observado. A cópia depende do navegador/aparelho. As fontes são carregadas do Google Fonts.

## Revisão editorial

Removidos celular simulado, card flutuante, molduras de interface, controles cenográficos, asteriscos e fundos luminosos. Nova abertura com foto real fornecida pelo usuário e exemplo de sticker aplicado; composição sem inclinação, sombra decorativa ou painel arredondado. Botões passaram a links mais discretos, navegação e títulos foram simplificados, e textos repetitivos foram reduzidos. As capas continuam sendo o catálogo real do protótipo. Demonstração interativa e FAQ preservados.

Validação: revisão visual desktop de 1280 px e móvel de 390 px; teste em 320 px sem overflow; menu móvel e troca de tema da demonstração; nenhum erro de console ou imagem quebrada observado. Acesso e links do app não foram modificados.

## Experiência mobile e GSAP

Nova abertura com título curto, subtítulo direto, botão de acesso ao catálogo e demonstração real de stickers no topo. A foto estática do consultório foi substituída por temas selecionáveis de café, plantão e pausa. Cabeçalho fixo com acesso ao app, menu móvel e progresso de leitura. A explicação de uso foi reorganizada para não duplicar a demonstração.

GSAP 3.15.0 e ScrollTrigger obtidos do pacote oficial no npm e servidos localmente em dist/vendor; cabeçalhos originais preservados e versão registrada em vendor/version.json. Motion.js adiciona entrada do título, revelação de coleções/seções ao rolar, indicador animado dos temas, transição de sticker/foto, abertura do menu e FAQ, retorno de toque e movimento leve apenas no desktop. Rolagem permanece nativa. gsap.matchMedia respeita prefers-reduced-motion. Conteúdo e interações vanilla continuam disponíveis se a biblioteca não carregar.

Verificação: sintaxe JS, revisão desktop/mobile, menu e âncoras, troca de temas com transform/opacity e indicador observados no DOM, capas visíveis após rolagem, FAQ abre/fecha e atualiza o estado nativo, progresso de leitura, ausência de IDs duplicados, zero erros no console, larguras 320/390 sem overflow, download real PNG 1000×650 transparente (alpha 0–255). A redução de movimento foi conferida no código, sem simulação de preferência do sistema no navegador.

Referências: https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/ e https://gsap.com/docs/v3/Plugins/ScrollTrigger/.


## Abertura mobile como editor de Story

A referência mais recente substitui a reprodução automática por uma composição interativa: ferramentas no topo, foto real fornecida pelo usuário, stickers aplicados e bandeja escura com busca e categorias. Sem temporizador ou barras de Story assistido. A composição é uma demonstração local; não publica no Instagram.

São 12 stickers de demonstração em SVG com exportação em PNG transparente. Toque adiciona à foto; arraste ou setas do teclado movem; desfazer remove o último; Delete remove o selecionado. A bandeja pode ser recolhida. Há troca entre café, consultório e plantão, criação de uma frase com limite de 65 caracteres e cópia do sticker selecionado com fallback de download nos navegadores sem ClipboardItem. Até oito elementos simultâneos na prévia. Foto e composição não são enviadas a serviços externos nem salvas como publicação. GSAP anima a inserção e a bandeja; redução de movimento elimina essas transições. Desktop, catálogo, fontes e restante da landing preservados.

Validação: sintaxe JS; revisão visual mobile 390×844 e 320×740 sem overflow ou imagens quebradas; desktop 1280 com hero anterior; adicionar sticker, arrastar real (posição 31%/26% para 45,66%/40,28%), mover por setas, desfazer, fechar/reabrir bandeja, busca sem acentos, troca de cenário e frase personalizada. A cópia retornou sucesso pela Clipboard API; leitura da imagem de clipboard não disponível no ambiente, colagem em Instagram não validada. Nenhum erro de console observado. Redução de movimento revisada no código.

## Bandeja deslizante e exemplos completos

A alça da bandeja responde a arraste vertical e toque, com encaixe animado por GSAP em aberta/recolhida. Ao baixar, o palco cresce junto e revela o Story inteiro; permanece uma alça “Stickers ↑” para reabrir. Conteúdo recolhido usa inert, sem foco ou cliques fora da área visível. Animação respeita redução de movimento e se adapta a mudanças de largura.

A marca Studio Med ocupa o canto superior esquerdo no lugar do X. O botão de imagem alterna entre três composições de exemplo (café, consultório e plantão), alterando foto e stickers. Edições são preservadas em memória por exemplo durante a visita. As fotos existentes continuam provisórias, aguardando as novas capas do usuário.

Validação: sintaxe JS; toque para fechar/abrir; arraste real nos dois sentidos; palco de 415 para 778 px ao recolher em 390×844; exemplos 01/02/03 com foto e três stickers distintos; posição editada de 31%/26% restaurada ao voltar ao café; 320×740 sem overflow ou imagens quebradas; alça acessível nas duas larguras; nenhum erro de console observado.

## Bancada desktop

A abertura desktop usa a mesma composição interativa do mobile com biblioteca lateral. Story vertical 9:16 no centro, texto curto e miniaturas de cenário à esquerda, biblioteca com busca/categorias à direita. Recolher a biblioteca a move para fora e escurece a bancada; foco de teclado retorna ao botão de stickers para reabrir. Miniaturas alternam os três exemplos e mantêm as edições em memória. Em tablet menor o texto lateral é removido para priorizar a área de composição. A bandeja móvel permanece vertical e o estado é adaptado na mudança de breakpoint. Fallback sem JavaScript conserva a apresentação anterior. A direção visual e a crítica prévia estão em DESIGN.md.

Validação: sintaxe JavaScript; revisão visual em 1440×900, 1024×768 e 820×900; 390×844 preserva a bandeja e palco recolhido de 778 px. Sem overflow horizontal observado. Testados adicionar sticker, mover por setas, busca “agenda”, criação de frase, troca pela miniatura do consultório, seleção da miniatura, fechar/reabrir a biblioteca e retorno do foco. Nenhum erro de console observado. Motion reduzido tem transições CSS desligadas e duração zero em GSAP, revisado no código.


## Stickers reais do catálogo — 04/11/2026

As ilustrações fictícias da bandeja foram substituídas pelas 93 prévias PNG públicas e aprovadas do app, com nomes, tags e categorias lidos do Supabase. Snapshot em dist/real-stickers.js; não contém originais privados ou credenciais. A seleção inicial tem 18 destaques e a aba Todos contém as 93 artes.

Três cenas com fotos existentes: consultório, harmonização e skincare. PNGs reais também na demonstração secundária. Copiar/baixar retorna os bytes do PNG público, sem redesenhar a arte em canvas. O canvas permanece somente para frases criadas pelo visitante. Todos os links para o app agora apontam ao domínio studiomed1231.

QA: mobile390x844 e desktop1440x1000, 93 itens, destaques18, filtro Volumes33, busca toxina3, troca de cenário, recolher bandeja, adição e cópia. Hash da cópia corresponde exatamente ao preview aprovado. Sem erros JS ou overflow.


## Revisão visual dos Stories reais

Os três exemplos agora têm uma única arte original em destaque, com posição, largura e margens definidas para a foto. Retiradas inclinações e o rótulo numérico visível. O contraste foi concentrado na região inferior, mantendo a foto mais clara.

Mobile abre com a bandeja recolhida para mostrar o Story inteiro; desktop mantém biblioteca lateral. Arrastar, escolher uma das 93 artes, mudar cenário, preservar edição e copiar o PNG permanecem disponíveis. QA em 390x844 e 1440x1000, PNG copiado conferido por hash, busca/filtros e troca de cenário passaram sem erros JS ou overflow.
