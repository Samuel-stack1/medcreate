# Avisos de atualização do MEDCREATE

As alterações ficam locais até Samuel pedir explicitamente a publicação. Push em main dispara deploy: não fazer como parte automática da implementação.

Ao preparar um patch para publicação, reunir somente as mudanças úteis aos assinantes em `dist/release-notes.js`. Um registro por patch, com ID novo, data, título e lista curta de novidades, do mais recente para o mais antigo. Conservar IDs de patches anteriores.

Notas devem explicar o que a pessoa pode fazer ou o que foi corrigido. Não listar commits, migrações, tabelas, infraestrutura, credenciais nem manutenção interna. Se o patch for apenas interno, não criar registro nem trocar o ID.

O build do Pages muda automaticamente a versão do arquivo de notas quando seu conteúdo muda, evitando que o navegador mantenha o resumo de um patch anterior em cache.

O aviso abre após a verificação do acesso, sem interromper outro diálogo, o teleprompter ou a edição de Stories. Ao fechar, guarda o ID visto por conta neste aparelho. Se houver vários patches novos, mostra os ainda não vistos. No primeiro acesso, mostra apenas o mais recente. Sem armazenamento local disponível, evita repetir durante a sessão; trocar de aparelho ou limpar os dados pode mostrar novamente.

O app nativo recebe os avisos incluídos no seu próprio build; este recurso não instala atualizações nativas automaticamente.
