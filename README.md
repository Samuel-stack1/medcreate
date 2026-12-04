# MEDCREATE

Código do aplicativo, landing de assinatura e site de apresentação.

## Estrutura

- `apps/app`: interface web, projeto nativo e testes do aplicativo.
- `apps/landing`: landing de vendas; pagamentos exclusivamente fora do app.
- `apps/site`: site de apresentação.
- `backend/supabase`: SQL e funções do servidor. Não é publicado pelo Pages.
- `scripts/build-pages.mjs`: prepara os arquivos estáticos para Cloudflare.

Não há dependências para preparar as páginas: Node.js 22 ou superior basta.
O app nativo tem dependências próprias em `apps/app/package.json`.

## Cloudflare Pages com GitHub

Conecte este repositório como **privado**. Autorize somente este repositório.
Crie três projetos Pages, todos usando a branch `main` e a raiz do repositório.
Framework preset: **None**. Node.js: **22** ou superior.

| Projeto | Build command | Build output directory | Domínio planejado |
| --- | --- | --- | --- |
| medcreate-app | `node scripts/build-pages.mjs app` | `.cloudflare/app` | `app.sejamedcreate.com.br` |
| medcreate-landing | `node scripts/build-pages.mjs landing` | `.cloudflare/landing` | `sejamedcreate.com.br` |
| medcreate-site | `node scripts/build-pages.mjs site` | `.cloudflare/site` | `site.sejamedcreate.com.br` |

Se disponível, configure watch paths por projeto (`apps/app/*` e `scripts/*`, por exemplo), para evitar publicar todos quando só um mudar.
O build troca os links das publicações antigas pelos domínios acima. As publicações antigas não são alteradas.
Cada push em `main` será publicado pelos projetos Pages conectados. Use branches para revisar alterações antes de chegar à produção.

## Antes de disponibilizar o app no domínio novo

1. Confirmar Cloudflare DNS ativo e configurar os três domínios nos projetos Pages.
2. No Supabase Auth, autorizar os retornos `https://app.sejamedcreate.com.br/?auth=signup`, `?auth=recovery` e `?auth=invite`; manter os retornos antigos enquanto forem usados.
3. Atualizar o Site URL do Supabase e o convite de `backend/supabase/functions/hubla-webhook/index.ts` para o domínio ativo.
4. Atualizar a lista de origens permitidas da função `delete-account` se ainda estiver restrita à origem antiga.
5. Configurar SMTP e verificar o recebimento externo do convite e da recuperação de senha.
6. Testar login, catálogo autenticado, download/cópia, câmera, vídeo e saída no iPhone.

## Cobrança

As ofertas da Hubla continuam em rascunho e os botões da landing em pré-lançamento.
`apps/landing/dist/checkout-config.js` contém somente links públicos dos checkouts e `enabled:false`.
Ativar somente depois de verificar compra, convite e liberação do acesso.
Ver `backend/supabase/BILLING-SETUP.md` para o estado detalhado.

## Segurança e arquivos privados

Nenhuma senha, chave de serviço, token Hubla, SMTP ou credencial de assinatura nativa deve entrar no Git.
Configure segredos apenas nos painéis apropriados. A chave `sb_publishable_` no cliente é pública por definição; as permissões dependem do Supabase RLS.
Arquivos `.env`, dependências, certificados e builds locais estão ignorados.
As correções SQL e Edge Functions são aplicadas separadamente; o push para Pages não altera o banco.

## Verificação local

```sh
node scripts/build-pages.mjs app
node scripts/build-pages.mjs landing
node scripts/build-pages.mjs site
node --test apps/app/tests/hubla-billing.test.cjs
```

Abra um servidor HTTP apontando à pasta `.cloudflare/<projeto>` para visualizar.
Não publique o repositório inteiro como pasta de saída.
