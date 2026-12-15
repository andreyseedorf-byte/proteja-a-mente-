# Proteja a Mente — versão estática para GitHub Pages

Esta cópia funciona como site estático. Não precisa de servidor Node.js, arquivo `.env`, SMTP, API do WhatsApp ou banco de dados.

## Publicar no GitHub Pages

1. Envie os arquivos e a pasta `img/` para a raiz do repositório (o arquivo `index.html` deve ficar na raiz).
2. Em **Settings → Pages**, escolha a branch publicada e a pasta **/(root)**.
3. Aguarde a publicação e teste a página **Mural** em um celular e em um computador.

## Como o formulário funciona

O formulário prepara duas opções no dispositivo da pessoa:

- **E-mail:** abre o aplicativo com a descrição, assunto e destinatários `andrey.seedorf@acad.ifma.edu.br` e `semmedo.sjribamar@ifma.edu.br` (Comissão de Prevenção ao Bullying e outras formas de Violência do Campus de São José de Ribamar) preenchidos. A pessoa precisa revisar e tocar em **Enviar**.
- **WhatsApp:** abre uma conversa com uma mensagem contendo somente o protocolo, sem o texto do relato. A pessoa precisa conferir o contato e tocar em **Enviar**.

No cartão da Comissão no Mural, há também atalhos diretos para abrir um e-mail à Comissão ou uma conversa de WhatsApp com uma saudação pronta. Os atalhos não enviam sozinhos; a pessoa deve revisar e confirmar no aplicativo.

O site não confirma que a mensagem foi enviada, não guarda relatos e não faz envio automático. O funcionamento depende de haver aplicativos/contas de e-mail e WhatsApp configurados no dispositivo. Para envio automático, armazenamento, confirmação de entrega ou roteamento confiável, será necessário um backend ou serviço de formulário externo.

## Conferir o número do WhatsApp antes de publicar

O link foi montado com o número informado anteriormente: `+55 98 8445-9896` (em formato internacional, `559884459896`). Confirme que esse número está correto e recebe mensagens pelo WhatsApp antes de divulgar o formulário. Se precisar alterá-lo, ajuste `whatsappNumber` em `script.js`.

## Privacidade

O relato completo só é colocado no rascunho do aplicativo de e-mail depois que a pessoa escolhe essa opção; ele não é enviado ao WhatsApp. O usuário deve conferir os destinatários e o conteúdo antes de confirmar. Evite solicitar ou compartilhar dados pessoais desnecessários. Este formulário não é um canal de emergência.
