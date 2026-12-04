# MEDCREATE · landing de assinatura

Página de venda independente do aplicativo e do site institucional. Prioridade: visitante de anúncio no celular compreende o produto, experimenta exemplos e compara os dois planos. Nenhuma mudança no aplicativo.

Paleta: bordô #3B0A10, marfim #EDE3D6, papel #F7F2EA, areia #C9A997, tinta #281417. Playfair Display nos títulos; Poppins na interface e nos textos. Fontes e GSAP 3.15.0 locais.

Direção: página editorial tátil, alinhada à esquerda, com fotografia real da rotina fornecida pelo usuário e stickers reais. Hero assimétrico no desktop; leitura vertical no celular. Respiro, superfícies largas e divisórias leves, sem grade de benefícios idênticos ou depoimentos inventados.

Movimento principal: uma composição de Story ganha camadas conforme a rolagem; traço SVG acompanha a montagem. ScrollTrigger sem bloquear rolagem nem exigir arrastar para os lados. Exemplos respondem ao toque. Reduced motion mantém toda a informação sem animação. Sem scroll hijacking.

Planos confirmados: R$ 50 mensal e R$ 190 anual total, recorrentes, sem parcelamento configurado. Não inventar desconto promocional, prova social, garantia comercial ou links de checkout. Ofertas Hubla ainda estão em rascunho. A página informa abertura futura e o CTA abre uma explicação honesta enquanto não há checkout ativo. Configuração em dist/checkout-config.js; URL verificada só pode ser habilitada com integração de acesso pronta.

## Revisão de conversão
A abertura passa a ter copy de problema e benefício, sem fotografia ou mockup de Story. Há somente uma demonstração de Story, na segunda parte. Fluxo: problema reconhecível → mecanismo e demonstração → ferramentas → oferta → objeções e chamada final. Nada de métricas ou prova social inventadas. O roteiro de VSL está em content/roteiro-vsl.txt; o player fica ausente até um vídeo real e aprovado ser configurado em dist/video-config.js.
