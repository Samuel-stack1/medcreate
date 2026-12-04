# Base do catálogo Studio Med

Estado: projeto remoto criado e ativo; schema e buckets aplicados; testes SQL de permissões passaram. O app publicado ainda usa o catálogo de demonstração, sem conexão ao novo banco.

Projeto Studio Med, organização studiomed, São Paulo (sa-east-1). Referência: lufigftqdgksjvacpllq. Criado após confirmação do usuário; a ferramenta concluiu a criação sem solicitar aprovação de custo. Não foi feita alteração de plano. Não inferir que o uso futuro é ilimitado ou gratuito. Metadados não secretos em project.json.

## Organização

- collections: título, slug estável, capa, descrição, ordem e estado draft/published/archived.
- stickers: UUID, título, descrição, tags, caminho do PNG original, caminho da prévia, largura, altura, bytes, SHA-256, estado e acesso free/subscriber.
- collection_stickers: relação entre coleção e sticker, com ordem por coleção; sem duplicar o PNG.
- sticker_favorites: relação usuário/sticker, acessível apenas pelo próprio usuário.
- private.catalog_admins: usuários que podem cadastrar e publicar; alterada somente por operação administrativa confiável.
- private.catalog_access: liberações de acesso ao catálogo, com validade opcional. Não é cobrança nem integração de pagamento.

Os originais ficam no bucket privado sticker-originals; apenas PNG. As capas e prévias reduzidas podem ficar em buckets públicos separados. Publicar somente a prévia no bucket público, nunca copiar o original para ele.

## Permissões a implementar e testar

- Habilitar RLS em todas as tabelas.
- Catálogo público: somente metadados publicados; sem nomes de conta, emails ou informação de acesso.
- Administradores: criar, revisar, editar e publicar o catálogo; permissões verificadas no banco.
- Usuários: gerenciar apenas seus próprios favoritos.
- Originais: administração, itens gratuitos para usuários autenticados, ou acesso válido concedido no servidor; cadastro normal não concede assinatura.
- Upload, substituição e exclusão de arquivos: somente administradores. Substituição exige SELECT, INSERT e UPDATE no Storage.
- Nenhuma chave secret/service_role no frontend. Usar chave publicável com RLS.
- Nunca derivar administrador de user_metadata ou dar privilégio ao primeiro visitante cadastrado.

## Importação dos 90 stickers

1. Selecionar pasta ou ZIP autorizado pelo usuário e inventariar PNGs.
2. Validar decodificação PNG, dimensões, canal alfa, tamanho e SHA-256. Sinalizar duplicados sem apagar arquivos de origem.
3. Sugerir coleção pelo diretório e título pelo nome do arquivo.
4. Apresentar a lista para revisão de categorias, títulos e tags.
5. Enviar os originais ao Storage privado usando caminhos estáveis por UUID. Gerar prévias reduzidas preservando transparência.
6. Criar os registros em rascunho e associar às coleções.
7. Conferir arquivos e registros e publicar somente o lote revisado.
8. Relatar falhas individualmente; retomada não duplica registros nem sobrescreve o arquivo original.

Exemplo de manifesto: import-manifest.example.csv. É apenas formato, não representa stickers já enviados.

## Sequência da implementação

1. Confirmar organização, criar projeto e aguardar ACTIVE_HEALTHY.
2. Inspecionar schemas, extensões e tabelas existentes.
3. Implementar schema com índices de chaves estrangeiras, políticas e buckets; registrar a alteração em migração pelo fluxo apropriado.
4. Verificar acesso anônimo, usuário A/B, editor, expiração e originais privados; rodar advisors e corrigir avisos relevantes.
5. Ligar o catálogo e o painel administrativo ao projeto.
6. Cadastrar o administrador de forma explícita após identificar seu usuário de login.
7. Importar e revisar o lote real.

Não foram configurados pagamentos, assinatura, login social ou email de produção nesta etapa.


## Implementado e verificado

Migração remota registrada pelo MCP: 20261103212024, studio_med_catalog_foundation. O SQL aplicado está arquivado em catalog-foundation.sql (referência do schema remoto, sem inventar filename de migração CLI).

Quatro tabelas em public: collections, stickers, collection_stickers, sticker_favorites. Duas tabelas de controle em private: catalog_admins e catalog_access. Todas com RLS; concessões explícitas para as operações necessárias. Funções SECURITY DEFINER usadas somente para consulta interna de associação do usuário autenticado, com search_path vazio e EXECUTE restrito; nenhuma em public. user_metadata não é autorização.

Três buckets: sticker-originals (privado, PNG, 25 MiB por arquivo), sticker-previews (público, PNG/WebP, 2 MiB), collection-covers (público, PNG/JPEG/WebP, 10 MiB). Apenas prévias reduzidas e capas devem ser enviadas aos buckets públicos. Escritas restritas à lista administrativa. Originais de itens publicados gratuitos podem ser lidos por usuários autenticados; itens subscriber exigem concessão válida em private.catalog_access. Essa concessão não é gerada por cadastro comum e não integra pagamento.

catalog-security-qa.sql executou fixtures temporárias dentro de uma transação revertida. Resultado passed: filtro anônimo de publicados e relações; rascunhos ocultos; escrita comum bloqueada; metadados editáveis do usuário não promovem a administrador; favoritos isolados entre usuários; validade de acesso respeitada; administrador revisa/edita rascunho; publicação exige metadados do arquivo; bucket original privado; RLS habilitada. Nenhuma conta ou conteúdo de teste permaneceu.

Advisors: nenhuma vulnerabilidade de nível WARN/ERROR retornada. Dois avisos INFO de RLS sem política em tabelas private são intencionais (sem privilégios diretos aos clientes; administração pelo servidor). https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy . Avisos INFO de índices ainda não usados são esperados num catálogo vazio; não remover índices de FK/busca por isso.

Pendente: identificar a conta administradora real após login, construir/conectar painel e catálogo ao Supabase, receber o caminho dos 90 PNGs e importá-los em rascunho. Nenhuma chave secreta foi obtida ou gravada. Atualização: lote-01 importado com 93 stickers únicos e 279 objetos privados. Links assinados para o app ainda não foram integrados; o download autenticado dos objetos foi validado no servidor durante o envio.


## Lote 01 importado

Origem autorizada: Downloads/STICKERS.zip. 94 PNGs transparentes; os pixels de 93.png e 94.png são idênticos. A segunda cópia foi excluída do cadastro, preservada no ZIP de origem. Não há exclusão do arquivo original do usuário.

93 artes receberam nomes, palavras de busca e associação a 9 categorias em rascunho. 33 delas são volumes em ml. CSV e página de revisão independente estão em outputs/studio-med-lote-01; pacote exportável em outputs/Studio-Med-Stickers-Lote-01.zip. Os nomes/categorias são sugestões para revisão, sem validar alegações clínicas das frases.

Versões preparadas foram recortadas pelo canal alfa com 12 pixels de margem, sem redimensionar ou redesenhar os pixels da arte. Preservação exata dos pixels, transparência e SHA-256 das 93 fontes foram testados. As prévias são cópias reduzidas.

Fontes, versões preparadas e prévias (279 objetos) estão no bucket privado sticker-originals, em lote-01/sources, lote-01/stickers e lote-01/previews. Cada upload teve validação de SHA-256 e tamanho no destino. Não há objeto no bucket público sticker-previews. Antes de publicar futuramente, copiar as prévias aprovadas para esse bucket com o mesmo preview_path; não mudar status para published sem essa etapa.

O importador temporário somente aceitava arquivos da lista de 279 hashes, com autenticação própria de curta validade, sem permitir bucket/caminho/SQL arbitrários. Requisição sem autorização retornou 401. Depois de concluir, foi substituído por uma função inerte que retorna 410; verify_jwt está true e a autorização temporária foi descartada. Nenhum segredo de serviço saiu do runtime do servidor.

A migração catalog_import_metadata_and_verified_admin acrescentou rastreabilidade e revisão. O sticker 83.png conserva o texto TOXÍNA na arte, tem review_required=true e publicação bloqueada por constraint até revisão. Não se alterou a grafia da imagem automaticamente.

Email administrativo fornecido pelo usuário reservado em private.catalog_admin_emails; a função de autorização consulta o email confirmado de auth.users, nunca user_metadata. Não foi criado usuário real, enviado email, alterado plano ou conectado login no frontend. Esse usuário só terá papel administrativo depois de entrar e confirmar seu email no fluxo Auth a ser integrado.

Verificação remota final: 93 drafts, 0 published, 279 objetos privados, 0 prévias públicas, somente 83.png sinalizado. Testes transacionais passaram: email não confirmado não autoriza; email verificado reservado autoriza leitura dos 93 rascunhos e 279 arquivos; troca de email remove essa autorização; cliente não lê a lista de emails; visitante e usuário comum não veem o lote; flag do 83 impede publicação. Fixtures de teste revertidas. Advisors sem WARN/ERROR; INFO de RLS sem políticas em tabelas privadas é intencional.

Revisão HTML testada no navegador: 93 itens iniciais, busca sem acento toxina retorna 3, filtro Volumes retorna 33, nenhum erro JS observado. HTML independente incorpora PNGs e downloads; funciona sem servidor.

Pendente: revisão do lote pelo usuário, configuração do fluxo real de login administrativo, conexão do catálogo/painel ao Supabase e publicação dos itens aprovados. O app público continua com os exemplos anteriores.


## Integração do catálogo — 03/11/2026

A versão do app desta etapa troca os stickers de demonstração por leituras reais, sujeitas a RLS. Preserva as capas, cores e tipografia. Visitantes veem apenas conteúdo publicado; como o lote ainda está em rascunho, as artes reais só aparecem para administração autenticada. Não houve publicação de stickers.

Rotas #acesso e #administrar: login por e-mail/senha, cadastro, confirmação por link/código, recuperação e saída; painel com 93 artes, busca, filtro e edição de título, tags e categorias. As preferências e criações pessoais existentes continuam locais. Favoritos de stickers passam a pertencer ao usuário no banco; favoritos de capas permanecem locais.

RPCs catalog_session e update_catalog_draft são SECURITY INVOKER e usam as permissões existentes. A edição de nome/tags/categorias ocorre numa transação e verifica updated_at para impedir sobrescrita de edição concorrente. O painel não publica nem muda acesso de assinante.

SDK @supabase/supabase-js 2.118.0, UMD oficial armazenado em dist/vendor; SHA-256 ee3be8de192b97cb1d73d1e95d6b82bb1f6b658c0f97c4ef757fc331996ed3d3. Somente chave publicável no navegador. URLs assinadas de arquivos privados duram 10 minutos e ficam apenas em memória; cache e dados são descartados ao sair.

Correção posterior do lote: sticker 83 substituído pelo STICKERS.png corrigido, mesmo UUID, sem flag de grafia. 93 drafts e 282 objetos privados (incluindo 3 anteriores preservados), nenhuma prévia pública.

Validação: QA SQL transacional de permissões e edição passou, sem deixar usuários/fixtures. Navegador: leitura anônima real não revela lote; fluxos administrativos exercitados com sessão e API simuladas, inclusive busca toxina (3), Volumes (33), edição, favoritos e PNG. Sem erro JS ou overflow em 390px/1440px. Nenhum e-mail real ou senha do usuário foi utilizado nos testes. Advisors sem WARN/ERROR.

Primeiro uso real: o titular cria a conta com o e-mail reservado e confirma o e-mail. O envio real depende da configuração/limites de e-mail do Supabase e não foi disparado pelo agente. Configurar Site URL e Redirect URLs no Auth para a URL de produção atual antes de usar links com redirecionamento; o formulário também aceita diretamente o link original /auth/v1/verify ou código recebido. Não cole esse link na conversa. SMTP de produção e cobrança continuam pendentes.


## Entrada simplificada e bloqueio de navegação — 04/11/2026

A tela inicial sem sessão mostra somente marca, e-mail, senha, Entrar, Criar conta e Esqueci minha senha. Não há menu, avatar, rodapé, imagem ou apresentação. Cadastro, confirmação e recuperação usam o mesmo formulário compacto. O primeiro carregamento já oculta a navegação enquanto verifica a sessão.

Rotas diretas sem login voltam a #acesso. Conta sem admin/has_access fica na tela de acesso pendente e não consulta catálogo. Admin ou acesso válido libera as telas. O bloqueio de interface complementa as políticas RLS existentes; não substitui permissões no banco. Nenhum pagamento ou liberação automática foi configurado.

QA: celular 390px e desktop 1440px, login mínimo, cadastro/recuperação/confirmação, links diretos, ausência de consultas de catálogo sem sessão, bloqueio de conta comum e liberação de admin/assinante via API simulada. Sem erros JS.


## Lote aprovado e publicado — 04/11/2026

O usuário aprovou explicitamente todos os stickers. 93 stickers do lote-01 e as 9 categorias associadas foram publicados em uma transação, após verificar ausência de flags, associação a categorias, originais privados e prévias no Storage.

93 prévias copiadas do bucket privado para sticker-previews por uma função temporária limitada a IDs, caminhos e hashes aprovados. SHA-256 e tamanho conferidos na origem e no HTTP público de destino, sem alterar artes. O importador voltou ao estado inerte (410, verify_jwt=true).

PNG original preparado permanece privado, access_level=subscriber preservado. QA transacional passou: usuário sem concessão não lê nenhum original; usuário com concessão válida lê exatamente os 93 PNGs preparados, sem fontes de backup. Fixtures revertidas. URL pública de original negada (HTTP400). Nenhuma concessão real de assinatura, cobrança ou acesso adicional foi criada.


## E-mails de conta em produção

Em Authentication → URL Configuration, configure o Site URL como
`https://studio-med-stickers.studiomed1231.chatgpt.site/` e adicione estes
dois Redirect URLs exatos, preservando outros endereços em uso.

- `https://studio-med-stickers.studiomed1231.chatgpt.site/?auth=signup`
- `https://studio-med-stickers.studiomed1231.chatgpt.site/?auth=recovery`

Os modelos Confirm signup e Reset password podem usar `{{ .ConfirmationURL }}`
como destino do botão. Use os assuntos “Confirme seu e-mail no Studio Med” e
“Redefina sua senha no Studio Med”. Mantenha a confirmação de e-mail ativa.

Em Authentication → Emails → SMTP Settings, ative o SMTP personalizado com
um remetente verificado no domínio da marca. Informe o host, a porta, o
usuário e a credencial diretamente no painel. Desative o rastreamento de
cliques do provedor para os e-mails de autenticação.

Com um e-mail de teste externo à equipe do projeto, confira a chegada dos
dois e-mails e abra cada link em um navegador sem sessão. Confirme que o
cadastro abre o app, que a recuperação abre “Nova senha” antes do catálogo
e que um link vencido oferece a opção de pedir outro e-mail. Teste entrar
com a nova senha e sair. As instruções oficiais estão em
[URLs de retorno](https://supabase.com/docs/guides/auth/redirect-urls) e
[SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
