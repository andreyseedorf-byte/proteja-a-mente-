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


## Preparar publicação protegida em Cloudflare Workers

Esta configuração não altera o GitHub Pages por conta própria. O script `node scripts/build-static.mjs` monta `dist/` com apenas as páginas HTML, `style.css`, `script.js` e `img/`; arquivos de servidor e exemplos de variáveis de ambiente ficam fora do pacote publicado. A pasta `dist/` é gerada e ignorada pelo Git.

1. No painel da Cloudflare, abra **Workers & Pages** e crie um Worker conectando o repositório `andreyseedorf-byte/proteja-a-mente-`. Autorize o aplicativo do GitHub somente para este repositório, se essa opção estiver disponível.
2. Configure a branch de produção como `main`, o comando de build como `node scripts/build-static.mjs` e mantenha o comando de deploy `npx wrangler deploy`. O arquivo `wrangler.jsonc` já aponta para `dist/` e habilita o endereço `workers.dev`.
3. Depois que o Worker for publicado, teste as páginas, navegação e imagens pelo endereço `workers.dev`.
4. No painel do Worker, abra **Access** e proteja o Worker com **All traffic** (não apenas previews). Para permitir login com código enviado por e-mail sem restringir a um domínio, habilite One-time PIN e configure uma política Allow que inclua o método de login One-time PIN. Se quiser limitar o acesso à comunidade do IFMA, use uma política que restrinja o domínio institucional; isso impede usuários sem esse domínio de entrar.
5. Teste em janela anônima: sem autenticação, o site deve pedir login; com um e-mail permitido, o código de uso único deve permitir o acesso. O login registra a identidade usada para entrar, embora o formulário não armazene o relato.
6. Só depois de o endereço Cloudflare protegido funcionar, desative a publicação do GitHub Pages em **Settings → Pages**. Enquanto o GitHub Pages continuar ativo, o endereço antigo pode ser acessado sem o novo bloqueio.

O login protege o acesso às páginas no Worker; não ativa envio automático de denúncias. O formulário continua preparando e-mail/WhatsApp para revisão e envio manual, sem backend, SMTP ou API do WhatsApp.
