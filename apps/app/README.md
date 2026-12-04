# MEDCREATE — web e aplicativo

Interface responsiva em português. O site usa HTML, CSS e JavaScript; a versão instalada usa Capacitor. Preparação, recursos do aparelho e limites de validação: [NATIVE.md](NATIVE.md).

## Abrir

Sirva a pasta `dist` por HTTP. Exemplo: `python -m http.server 4174 --directory dist`.

## Telas

Início, catálogo, categorias, busca, favoritos, criador, minhas criações, comunidade, perfil, acesso e recuperação de senha, apresentação do produto em #sobre.

## Interações

- Categorias e filtros sobre 12 stickers ilustrativos.
- Busca sem distinção de acentos.
- Favoritos, preferências e criações no armazenamento local do navegador.
- Editor com frase, fonte, tamanho, cor, contorno e PNG transparente.
- Prévia, cópia de imagem quando suportada e download dos stickers.
- Acesso e recuperação são interfaces demonstrativas; senhas não são armazenadas nem enviadas.

## Ainda não integrado

Autenticação, banco, catálogo definitivo de PNGs, link da comunidade, app nativo, pagamentos e publicação nas lojas.

## Verificação

Sintaxe JavaScript, HTTP 200, navegação, categoria Plantão, busca por café, favoritos persistentes, criação/edição e salvamento local, download do PNG e inspeção visual em desktop e viewport mobile de 390 pixels.

A cópia para o Instagram precisa de validação em dispositivos reais. Fontes do Google têm fallbacks locais.

## Catálogo editorial — atualização

O catálogo agora apresenta seis capas fotográficas originais, com entrada individual em cada coleção. Links no formato `#colecao/plantao` preservam a coleção ao recarregar e permitem navegar com o histórico do navegador. Filtros de coleção: Todas, Seu dia, Especialidades e Pausas. Busca por nome de coleção separada da busca de stickers.

As seis imagens em `dist/assets` foram criadas com Imagegen e otimizadas para JPEG, mantendo as fotos originais na biblioteca de imagens geradas. A direção de arte usa fotografia editorial realista, luz cinematográfica, tons quentes, sombras suaves e textura de filme. As categorias permanecem ilustrativas até a curadoria definitiva.

Verificado: seis capas, filtro de especialidades, busca de coleção, entrada na coleção Plantão, busca restrita à coleção, recarregamento do link direto e layout mobile.

## Adaptação à referência de vídeo

O vídeo foi analisado localmente por amostragem de quadros ao longo dos 74 segundos. A referência mostra uma vitrine compacta de coleções fotográficas com títulos centrais, corações e navegação inferior fixa. O vídeo e seus quadros não integram a publicação.

Mudanças: cabeçalho reduzido; títulos centralizados nas capas; favoritos de coleções separados dos de stickers; coração independente do botão que abre a coleção; menu mobile com cinco destinos e tela Mais; grade responsiva que preserva o tamanho mínimo das capas. Mantida a direção de arte e as seis fotos originais do Studio Med.

Verificação: favoritar coleção sem abri-la, persistência ao recarregar, abas de favoritos, acesso às coleções e navegação mobile por Mais.

## Direção de marca — simplificação

Catálogo com fotografia real (créditos em photo-credits.md), fundo vinho/preto, marca sem serifa e capas sem numeração, frases auxiliares ou símbolos decorativos. Topo reduzido a título e busca na mesma faixa. Mantidos entrada em coleção, busca e favoritos.

As referências de geração de imagens documentam versões anteriores; a versão atual usa os arquivos com sufixo -photo.jpg. Não há alteração dos dados locais de usuários.

Verificação desta versão: busca de coleção, entrada em Plantão, salvamento e remoção de favorito, leitura visual em mobile e desktop. Nenhum erro de console observado. As fotografias são locais ao projeto e não dependem de carregamento externo.

## Ampliação do catálogo

24 coleções no total, com 18 novas fotografias reais e 48 stickers demonstrativos. As novas coleções incluem Harmonização facial, Toxina botulínica, Preenchimento labial, Dermatologia, Skincare, Pediatria, Ginecologia, Nutrição, Cardiologia, Cirurgia, Bastidores, Agenda aberta, Estudos & congressos, Datas especiais, Frases da rotina, Café & pausas, Resultados e Procedimentos.

O conteúdo interno é demonstrativo e será substituído pelos PNGs definitivos. Busca, entrada na coleção e favoritos funcionam para as novas capas. O filtro de coleções na busca usa um seletor compacto para não criar dezenas de botões no topo.

Validação da ampliação: 24 capas renderizadas; busca por Pediatria e por congressos; entrada em nova coleção com dois stickers; filtro de busca por coleção; salvar e remover favorito de nova coleção.

## Poppins e ícones do menu

Os títulos das capas usam Poppins SemiBold (600), com espaçamento menos negativo. A marca e os demais textos mantêm Manrope. Menu mobile: Catálogo (pasta), Buscar (lupa), Criar (seringa), Embaixadoras (Instagram), Comunidade (estetoscópio) e Menu (três linhas). Favoritos e Minhas criações seguem acessíveis em Menu.

Embaixadoras tem uma tela visual de apresentação com status Em breve; nenhum perfil ou parceria foi inventado. Os ícones são SVGs locais. Verificado em viewport de 390 pixels: seis atalhos visíveis, fonte Poppins no peso 600 e navegação para Embaixadoras, Comunidade e Menu.

## Capas fornecidas pelo usuário

As 12 primeiras coleções, de Rotina médica até Procedimentos, usam as imagens fornecidas pelo usuário. A associação está em provided-covers.json. Os arquivos foram copiados sem alteração e verificados por SHA-256; as posições de enquadramento são definidas apenas em CSS via metadados da coleção. Os arquivos originais não foram modificados. As demais 12 capas, os stickers, os ícones e as fontes foram preservados.

Validação das capas fornecidas: 24 coleções preservadas, 12 primeiras com os novos arquivos, carregamento das 12 imagens confirmado no navegador, enquadramento revisado em desktop e foto correta verificada dentro de Procedimentos. Nenhum erro de console observado.

## Títulos com brilho e contraste de pesos

Poppins 700 e 300 combinadas nos títulos compostos das capas; nomes de uma palavra mantêm o peso 600. Brilho branco feito com text-shadow em duas intensidades e sombra escura para contraste. As imagens e os nomes das categorias foram preservados. Conferido em desktop e viewport de 390 pixels: títulos sem estouro horizontal e nenhum erro de console.

## Paleta vinho e azul — alteração apenas de cores

A paleta está isolada em dist/palette.css, com vinho quase preto (#280d15), lateral vinho (#39101c), seleção vinho (#602032) e azul (#6d87f2). O index apenas carrega a paleta e atualiza a cor de tema do navegador. Não foram alterados app.js, style.css, imagens, fontes, pesos, brilho ou composição das capas; preservação verificada por hashes SHA-256. Revisado visualmente em desktop e mobile, sem erros de console.

## Interior das coleções

As 24 coleções compartilham a nova experiência em collections.css: abertura fotográfica com os títulos aprovados, paleta vinho/azul, busca dentro da coleção, filtros Todos/Novidades/Favoritos, prévia ampliada, cópia com retorno visual e download PNG. Favoritos da coleção e do sticker são independentes. Há atalho para criar uma frase e descoberta de outras quatro coleções. Os 48 stickers continuam sendo exemplos do protótipo.

Verificação: sintaxe JavaScript; revisão visual em desktop e 390×844; favoritos sincronizados na prévia e na grade; filtro de favoritos; busca vazia e retorno à lista; imagem correta ao trocar de categoria; retorno visual de cópia. Nenhum erro de console observado. A compatibilidade de colar no Instagram ainda depende do aparelho e deve ser validada nos dispositivos finais. As capas do catálogo e seus estilos de fonte não foram alterados.

## Prévia preta e stickers brancos

Todos os stickers demonstrativos agora usam texto e elementos brancos, com prévias pretas na grade e no modal. O SVG exportado continua sem fundo e compartilha a mesma cor da prévia. Controles sobre as prévias foram ajustados para contraste. Verificação: sintaxe JavaScript e revisão no navegador da categoria Plantão e sua prévia ampliada.

## Categorias minimalistas

O interior das 24 categorias agora apresenta somente caminho de volta, título Poppins com pesos 700/300 (600 nos títulos simples), descrição, busca, ordenação e grade de stickers. Foram removidos o banner fotográfico, os filtros em abas, o atalho de criação e as sugestões de outras coleções dessa tela. Prévias pretas e stickers brancos mantidos. Desktop: três colunas; celular: duas. Ordenação por mais recentes, mais antigos e nome opera sobre os stickers da coleção. Verificados busca, ordenação e estado vazio no navegador, layout de 390 px sem overflow horizontal e ausência de erros no console. As capas do catálogo foram preservadas.

## Cards compactos em todas as telas

Removidos nome e legenda Fundo transparente dos cards em todas as resoluções. Rodapé mantém apenas a ação, sem espaço reservado aos textos. Nomes acessíveis dos botões preservados. Revisado visualmente em desktop e 390 px; rodapé móvel de 52 px.

## Início como dashboard

A página inicial foi redesenhada com a paleta vinho/azul, saudação baseada no perfil local, atalhos com contagens reais de coleções/stickers/favoritos/criações, destaque fotográfico, atalho para o ateliê, quatro coleções e acesso aos favoritos. As capas preservam suas imagens e fontes aprovadas. O favorito de uma coleção atualiza os números e a biblioteca da página. Os 48 stickers são os exemplos existentes, não conteúdo novo. Verificação: sintaxe JavaScript; navegação para coleção e criação; revisão desktop e 390 px sem overflow horizontal; nenhum erro de console.

## Menu com identidade Studio Med

A tela Menu agora usa fundo bordô, título Poppins com contraste de pesos, perfil com nome/inicial/especialidade locais, dois atalhos para favoritos e criações com contagens reais, diretório discreto de navegação e convite ao ateliê. Removeu os cartões claros repetidos. Todos os acessos anteriores foram mantidos, com catálogo, embaixadoras e criação também disponíveis. Verificação: sintaxe JavaScript, composição desktop/mobile de 390 px sem overflow horizontal e navegação para criação.

## Sobre o Studio Med

A página Sobre foi refeita com composição editorial, paleta bordô, Poppins em pesos contrastantes, fotografia original fornecida pelo usuário e texto sobre a proposta criativa da marca. Inclui essência, três passos de uso e atalhos para catálogo, ateliê e menu. Não declara depoimentos, estatísticas de clientes ou disponibilidade em lojas. Verificado: sintaxe JavaScript, visual desktop/mobile 390 px sem overflow horizontal, navegação para catálogo e criação, nenhum erro de console observado.

## Busca com identidade do Studio

Busca redesenhada com fundo bordô, título Poppins, pesquisa destacada, sugestões clicáveis de temas, filtro completo para as 24 coleções, filtros de tipo e contagem de resultados. O botão de limpar mantém o filtro; o estado vazio oferece retorno à listagem completa. Preservados os cards pretos com somente o botão Copiar no rodapé. Verificação: sintaxe JavaScript, sugestão Plantão com 2 resultados, limpar, filtro Dermatologia com 2 resultados, busca vazia e reset; revisão desktop e 390 px sem overflow e sem erros no console.

## Acabamento completo do front-end (identidade preservada)

- Ateliê com prévia ampla, fundo de visualização preto/claro sem afetar o PNG, controles agrupados, contagem de caracteres, ações desativadas sem texto, estados ocupados e retorno de erro/sucesso.
- Favoritos redesenhados com coleções e stickers, pesquisa local e estados vazios; Minhas criações com editar, copiar, baixar e excluir com desfazer.
- Perfil e tela de acesso alinhados ao bordô/azul; salvamento de preferências atualiza a identidade visual local. Autenticação continua sendo somente uma prévia.
- Comunidade e Embaixadoras com composição fotográfica e indicação honesta de preparação, sem links externos ou parcerias inventadas.
- Leitura móvel, campos, botões, ícones, foco de teclado, redução de movimento e mensagens padronizados. Logo, cores da marca, fotos e pesos tipográficos das capas preservados.

Validação: sintaxe JavaScript; revisão de 13 rotas a 390 px e 11 rotas a 320 px sem overflow horizontal; estados vazios de favoritos/criações em origem local separada; criar, salvar, editar controles, baixar e excluir/restaurar criação; favoritos de coleção/sticker e contagem; salvar/restaurar preferências locais; exportação PNG real de 1000×650 RGBA com alpha de 0 a 255; nenhum erro de console observado. A cópia/colagem no Instagram ainda depende do aparelho. Dados continuam locais e os stickers continuam exemplificativos.


## Teleprompter (27/11/2026)

Route `#teleprompter`, under Criar. Manual script or import a saved agenda script; text, speed, size, automatic preview and export mirroring, camera switch, camera resolution preference (1080/720), countdown, pause reading and rewind. No speech recognition dependency or third-party teleprompter source is incorporated.

Camera/microphone open only on a user gesture. Native MediaRecorder records a portrait canvas video track plus cloned camera audio. Only decoded camera frames are painted (contain-fit, full delivered frame with letterbox); the DOM prompt is never composited into it. Output is exact 9:16, bounded by the source short dimension and the selected 1080/720 preference. Browser resizeMode:none is preferred to avoid upstream crop where supported. MP4 is preferred on Apple browsers and VP8/WebM elsewhere, with supported-constructor fallback. Actual output dimensions are verified from playback metadata; audio-only/unreadable results cannot be exported. The original recorded Blob is downloaded or shared without a second encoding. Resolution, codec and frame rate depend on the device.

Text draft and video are in tab memory only; no uploads or new database tables. Saved agenda scripts remain in the account. Leaving the view or hiding the tab stops capture; logout/account changes discard data and revoke URLs. Five minute / 250 MiB guardrails; best-effort Wake Lock. Camera/microphone interruptions, pending getUserMedia, cancellation and late callbacks are guarded.

QA: simulated account backend plus a real Chromium MediaRecorder encoding a deterministic 540×960 canvas/audio input; playback, actual download, FFmpeg audio/video decode, responsive widths 320/390/768/1440, agenda import including pending fetch, safe literal text, countdown cancellation/interruption, route departure, stale camera request, permission denial and account cleanup. Full-HD preference is implemented; physical iPhone/Safari capture, native share, and actual-device 1080p performance remain unverified. No claim of lossless encoding or silent Photos access.

### Portrait correction and prompt placement

The reading prompt is fixed in the center; the position selector was removed. The preview preserves 9:16 rather than stretching its frame to viewport height. Output frame callbacks and cloned tracks are cancelled on stop/reset/error. Same-route rendering preserves the live source element during countdown/recording.

Validation: real browser MediaRecorder encoded a synthetic 640×360 landscape color quadrant source into360×640 portrait video with audio. Canvas and decoded-file pixel checks verified four source corners, letterbox, orientation and absence of DOM overlays. Changing source to360×640 mid-recording retained exact360×640 output. Verified three reader bounds at320/390/768/1440, cleanup, playback/download and FFmpeg decode. Physical iPhone Safari orientation remains an actual-device check.


### Mirrored recording

Camera preview and recorded canvas are always mirrored horizontally, for either facing mode. Only camera pixels are transformed; the prompt stays readable and absent from export. Each draw uses save/translate/scale/restore, preserving letterboxing and 9:16. The preview-only checkbox was removed to prevent mismatches.

### Full-frame Stories correction

User clarified the camera must fill the portrait image rather than fit it with bars. Preview now uses object-fit:cover; export uses the matching uniform scale=max(outputWidth/sourceWidth,outputHeight/sourceHeight), centered crop, still mirrored and fixed9:16. Mobile expanded mode is an edge-to-edge camera with controls overlaid. The delivered source may lose side edges to fill9:16; no stretching or letterboxing. Prior contain-fit/letterbox descriptions above document the superseded behavior. Physical iPhone remains a device validation step.


### Immediate take review

Stopping a take keeps the camera surface open and enters a preparation/review state immediately. Once metadata validation completes, the local video has prominent Reproduzir / Baixar vídeo / Descartar actions, plus optional native sharing, retake and an explicit return. Playback controls synchronize with native player events. Discard revokes only the take and retains the script. Retake preserves the old take until MediaRecorder.start succeeds; constructor/start failures restore the prior downloadable take. Permission or camera failure while reopening also preserves the previous video.

QA: real encoding/download and centered prompt; immediate state on stop, playable result, all three actions visible at320/390/768/1440, retake/back/camera-close recovery, failed recorder.start preservation, discard keeps text, permissions/stale requests/account cleanup. Native iPhone sharing/camera still requires a physical-device check.
