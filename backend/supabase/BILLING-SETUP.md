# MEDCREATE: cobrança e acesso

## Estado verificado em 03/12/2026

- Oferta padrão corrigida para R$50 mensais (não existe mais o preço de teste de R$10).
- Oferta mensal S5x4L7CwPwrVClarcdpR: R$50, recorrência mensal.
- Oferta anual nTQz1lenedSoSvWaN9Je: R$190, até 12 parcelas, juros pagos pelo comprador.
- Ofertas continuam em rascunho e a landing mantém enabled:false.
- Receptor hubla-webhook publicado no projeto lufigftqdgksjvacpllq.
- Integração Hubla k1EzvJwRi0VEtbwQoWAK criada: MEDCREATE — acesso ao app.
- Regra limitada ao MEDCREATE e às três ofertas acima, no modo standard, com nove eventos de pagamento/assinatura.
- Sete testes locais de interpretação passaram. Teste transacional no banco confirmou idempotência, período anual, reembolso, rejeição de evento antigo e bloqueio de escrita dos clientes; rollback ao final.
- HTTP sem configuração responde 503 billing_not_configured; GET retorna 405. Nenhuma compra nem e-mail real foi disparado.

## Configuração segura pendente

Em Supabase > Edge Functions > Secrets, definir:

- HUBLA_WEBHOOK_TOKEN: copiar da aba Autenticação da integração; nunca enviar no chat ou versionar.
- HUBLA_SELLER_ID: ID real do produtor presente no evento da Hubla (não inferir do nome nem do produto).
- HUBLA_OFFERS: [{"id":"S5x4L7CwPwrVClarcdpR","months":1},{"id":"nTQz1lenedSoSvWaN9Je","months":12},{"id":"aNasvR784Hfg9cOPlLV8","months":1}]

SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são fornecidos pelo ambiente gerenciado; não copiá-los para o navegador.

Conferir SMTP de produção, remetente verificado e Redirect URL:
https://studio-med-stickers.studiomed1231.chatgpt.site/?auth=invite

O comprador recebe um convite para definir sua própria senha. Não enviar senha por e-mail. Confirmar recebimento externo e fluxo de definição de senha antes de abrir vendas.

## Antes de abrir vendas

1. Validar o teste da regra Hubla, com autenticação, sem gerar direitos para payloads fictícios.
2. Validar em teste controlado a gravação de direitos e o convite de primeiro acesso; testar renovação, cancelamento da renovação e reembolso.
3. Ativar o produto e as ofertas apenas depois da validação; confirmar KYC/pagamento do produtor no painel.
4. Verificar preços e disponibilidade nos dois checkouts, habilitar a landing e publicar.

O app continua sem preços, checkout ou links de compra.

## Atualização: conexão autenticada validada

- Três variáveis HUBLA_* configuradas nos Secrets do Supabase; valores sensíveis não foram versionados.
- Receptor v2 reconhece o marcador oficial x-hubla-sandbox e ignora efeitos de eventos fictícios.
- Nove eventos de teste do plano anual enviados pelo painel oficial retornaram 200.
- Site URL corrigido de localhost para a origem atual do app.
- Redirect URLs exatos de signup, recovery e invite salvos e confirmados no painel.
- SMTP personalizado está desligado. Próximo bloqueio: domínio/remetente verificado e serviço de e-mail transacional, seguido de teste real de recebimento.
- Ofertas e botões de venda continuam fechados; fluxo completo de compra e recebimento de acesso ainda não foi validado.
