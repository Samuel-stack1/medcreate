# MEDCREATE — aplicativo para iPhone e Android

O projeto Capacitor usa os arquivos locais do app, sem carregar o site remoto com permissões nativas. O site continua com câmera, compartilhamento e avisos do navegador como alternativas.

## Preparar e abrir

Requisitos: Node 22+, Java 21 e Android Studio/SDK 36 para Android; macOS com Xcode e conta Apple para instalar em iPhone. Dependências fixadas no package-lock.json; Capacitor 8 é usado para manter compatibilidade com os dois plugins de mídia.

```
npm ci
npm run sync:native
npm run android
npm run ios
```

`build:native` compila a ponte em dist/native-runtime.js e copia os arquivos para .native-web. `cap sync` copia essa versão aos projetos Android/iOS. Mudanças no site não atualizam automaticamente um aplicativo instalado: gere um novo build.

Identificador inicial: `app.medcreate.mobile`. Não há assinatura de distribuição, certificados ou credenciais privados no repositório. Confirme o identificador definitivo antes de registrar nas lojas.

Recuperação de senha solicitada pelo aplicativo abre a página HTTPS publicada pelo link de e-mail. Depois de trocar a senha no navegador, a pessoa entra no app com a nova senha. O endereço de retorno deve estar autorizado no Supabase; não há retorno automático por deep link implementado. Material interno de lançamento e roteiro de testes estão em `release/`, com os dados públicos do responsável e suporte ainda pendentes.

## Recursos

- Câmera/microfone: @capgo/camera-preview, acesso nativo, câmera frontal ou traseira, H.264, 720p/1080p conforme suporte, limite de 5 minutos/250 MiB. Retrato durante a câmera; câmera frontal salva espelhada. O texto HTML fica sobre a prévia e não entra no arquivo. Dimensões do arquivo são verificadas na revisão; exportação é bloqueada se não for 9:16. Arquivo temporário é removido ao descartar, trocar a gravação ou sair da conta.
- Fotos e vídeos: @capacitor-community/media. iOS solicita somente adicionar ao Fotos; Android grava no álbum MEDCREATE, sem solicitar leitura geral da galeria. Stories saem individualmente em PNG/JPG 1080×1920. Vídeo é copiado do arquivo nativo, sem recodificação adicional para salvar. A qualidade final depende da câmera/encoder e de eventual compressão feita pelo Instagram.
- Lembretes: @capacitor/local-notifications, opt-in por conta e aparelho. Reagendar, editar, publicar ou excluir refaz os próximos 60 avisos; sair ou trocar de conta cancela os avisos locais. O conteúdo da notificação é genérico. O app precisa abrir/conectar para refletir alterações feitas em outro aparelho. Android usa agendamento normal, sem permissão especial de alarmes exatos; o sistema pode atrasá-los. iOS tem limite de pendências; abrir o app renova a fila.
- Toque: controles com 44 pt (48 no Android), teclado sem cobrir a navegação, viewport/safe areas, navegação de voltar com prioridade para teclado e diálogos. O iPhone mantém o gesto de voltar do próprio WebView.

## Validação antes de distribuir

A sincronização do projeto e os testes de navegador não substituem compilar/rodar os binários. Conferir em iPhone e Android reais:

1. Permitir, negar e revogar câmera, microfone, Fotos e notificações nos ajustes.
2. Gravar 9:16 com som, conferir frente/trás, espelhamento, dimensões e reprodução. Testar chamada, bloquear tela e voltar durante a contagem/gravação.
3. Salvar um vídeo e uma sequência de 10 Stories, verificar Fotos/galeria e transparência dos PNGs. Conferir falta de espaço e cancelamento.
4. Programar aviso próximo, fechar o app, receber/tocar, reagendar/excluir/publicar, sair e trocar de conta; conferir sem rede e após reiniciar Android.
5. Teclado, gesto de voltar, leitor de tela, fonte maior, recortes da câmera e barra inferior, celular e tablet.

No Windows desta sessão não há Java/Android SDK nem Xcode/dispositivo conectado. Nenhum APK/IPA foi compilado ou testado fisicamente aqui.

## Bibliotecas

Plugins oficiais Capacitor e capacitor-community/media: MIT. @capgo/camera-preview: MPL-2.0, sem alterações na biblioteca; código-fonte e licença em https://registry.npmjs.org/@capgo/camera-preview/-/camera-preview-8.13.0.tgz. Conservar licenças na distribuição.
