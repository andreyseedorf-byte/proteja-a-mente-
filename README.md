# Proteja a Mente — autenticação no Cloudflare Worker

As páginas são arquivos estáticos, mas o endereço protegido usa um Cloudflare Worker para validar o login antes de servir cada arquivo. A autenticação individual usa Firebase Authentication; não exige servidor Node.js, SMTP próprio, API do WhatsApp, banco de dados ou cartão no plano Spark.

## GitHub Pages (publicação antiga, sem login)

GitHub Pages serve estes arquivos publicamente e não aplica o middleware do Cloudflare Worker. Não use esse endereço para um site que deve exigir login; mantenha-o ativo somente até a nova versão protegida ser configurada e testada.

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


## Login individual no Cloudflare Worker

O Worker aplica a verificação no servidor antes de servir qualquer HTML, CSS, JavaScript ou imagem. A tela permite criar conta individual e entrar com e-mail e senha; após o cadastro, a sessão é iniciada automaticamente e a pessoa é redirecionada ao site. A confirmação de posse do e-mail não é exigida. Use um endereço válido, pois a redefinição de senha depende dele. Não é necessário configurar SMTP, WhatsApp, Cloudflare Zero Trust ou cartão de pagamento para usar o Firebase Authentication padrão no plano Spark.

O repositório contém o código de autenticação, mas o login **não fica pronto até que o Firebase seja configurado e os valores públicos do app web sejam fornecidos**. Não publique a proteção com valores ausentes: o Worker deliberadamente nega as páginas protegidas enquanto não houver uma sessão válida.

### Configurar o Firebase (plano Spark)

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/) e permaneça no plano Spark gratuito; não vincule uma conta de faturamento.
2. Em **Authentication → Sign-in method**, ative apenas **Email/Password**. Não habilite telefone/SMS.
3. Em **Authentication → Settings → Authorized domains**, adicione o domínio publicado do Worker, por exemplo `proteja-a-mente.andrey-seedorf.workers.dev`. Se depois houver domínio próprio, adicione-o também.
4. Registre um app **Web** nas configurações do projeto. Separe somente estes valores públicos do objeto `firebaseConfig`: `apiKey`, `authDomain`, `projectId` e `appId`. Eles identificam o app web; não envie senha do Google, chave de conta de serviço, token de acesso ou chave privada.
5. Preencha esses quatro valores como variáveis `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID` e `FIREBASE_APP_ID` no `wrangler.jsonc` e publique pelo Workers Builds. A configuração web é pública e não substitui a validação criptográfica do Worker.
6. Teste no endereço do Worker em janela anônima: sem sessão, `/`, cada página HTML e arquivos do site devem negar acesso ou redirecionar para `/login.html`; depois crie uma conta e confirme que a pessoa é levada automaticamente ao site, navegue, recarregue páginas e teste **Sair**.
7. Somente depois de testar o Worker protegido, desative GitHub Pages em **Settings → Pages**. Enquanto `https://andreyseedorf-byte.github.io/proteja-a-mente-/` continuar publicado, ele pode ser acessado sem passar pelo Worker. O repositório GitHub permanece público e revela o código-fonte.

O cookie de sessão é `Secure`, `HttpOnly` e limitado à validade do ID token do Firebase (aproximadamente uma hora); a tela atualiza a sessão enquanto a pessoa estiver navegando. O Worker verifica assinatura, projeto, expiração e presença do e-mail no token, mas não confirma que a pessoa controla esse endereço. A validação local do token não detecta revogação instantânea de conta; por isso, desative contas comprometidas no Firebase e considere que um token já emitido pode continuar válido até expirar. O navegador mantém a sessão Firebase para possibilitar renovação.

O login protege as páginas no endereço servido pelo Worker; não ativa envio automático de denúncias. O formulário continua preparando e-mail/WhatsApp para revisão e envio manual, sem armazenamento ou envio pelo servidor. A autenticação associa a navegação a uma conta e pode reduzir a percepção de anonimato; o envio continua sujeito ao aplicativo e à conta de e-mail/WhatsApp da pessoa.


## Verificação local e manutenção

Com Node.js 20 ou superior, execute `npm ci` e depois `npm run check` para construir `dist/` e rodar os testes de regressão. O workflow `.github/workflows/quality.yml` repete essa checagem em pushes e pull requests; ele não publica nem altera a configuração do GitHub Pages ou do Cloudflare.

As variantes WebP usadas em `<picture>` podem ser regeneradas com `python3 -m pip install -r requirements-image.txt` e `python3 scripts/optimize-images.py`. O gerador cria arquivos em `img/optimized/` e preserva os PNG/JPEG originais como fallback.

A suíte automatizada usa tokens e certificados de teste gerados localmente; ela não acessa o Firebase de produção nem substitui a validação manual de cadastro, login, renovação de sessão e logout no endereço real do Worker. Mantenha GitHub Pages ativo até confirmar esse fluxo real.
