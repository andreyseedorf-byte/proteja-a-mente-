# Proteja a Mente — versão estática para GitHub Pages

Esta cópia funciona como site estático. Não precisa de servidor Node.js, arquivo `.env`, SMTP, API do WhatsApp ou banco de dados.

## Publicar no GitHub Pages

1. Envie os arquivos e a pasta `img/` para a raiz do repositório (o arquivo `index.html` deve ficar na raiz).
2. Em **Settings → Pages**, escolha a branch publicada e a pasta **/(root)**.
3. Aguarde a publicação e teste a página **Mural** em um celular e em um computador.

## Como o formulário funciona

A pessoa escolhe um assunto (bullying dentro da escola, bullying fora da escola, cyberbullying, acolhimento emocional/orientação ou outro) e o formulário prepara duas opções no dispositivo:

- **E-mail:** abre o aplicativo com a descrição, assunto e destinatários `andrey.seedorf@acad.ifma.edu.br` e `semmedo.sjribamar@ifma.edu.br` (Comissão de Prevenção ao Bullying e outras formas de Violência do Campus de São José de Ribamar) preenchidos. A pessoa precisa revisar e tocar em **Enviar**.
- **WhatsApp:** abre uma conversa com o assunto escolhido, sem o texto completo do relato. A pessoa precisa conferir o contato e tocar em **Enviar**.

No cartão da Comissão no Mural, há atalhos diretos de e-mail e WhatsApp com opções de assunto em texto. Os atalhos não enviam sozinhos; a pessoa escolhe/revisa o assunto e confirma no aplicativo. O WhatsApp por link não oferece menus interativos; isso exigiria uma integração WhatsApp Business.

O site não confirma que a mensagem foi enviada, não guarda relatos e não faz envio automático. O funcionamento depende de haver aplicativos/contas de e-mail e WhatsApp configurados no dispositivo. Para envio automático, armazenamento, confirmação de entrega ou roteamento confiável, será necessário um backend ou serviço de formulário externo.

## Conferir o número do WhatsApp antes de publicar

O link foi montado com o número informado anteriormente: `+55 98 8445-9896` (em formato internacional, `559884459896`). Confirme que esse número está correto e recebe mensagens pelo WhatsApp antes de divulgar o formulário. Se precisar alterá-lo, ajuste `whatsappNumber` em `script.js`.

## Privacidade

O relato completo só é colocado no rascunho do aplicativo de e-mail; pelo WhatsApp é enviado apenas o assunto escolhido. E-mail e WhatsApp podem revelar endereço ou número da conta, portanto o formulário não garante anonimato. O usuário deve conferir os destinatários e o conteúdo antes de confirmar. Evite compartilhar dados pessoais desnecessários. Este formulário não é um canal de emergência.
