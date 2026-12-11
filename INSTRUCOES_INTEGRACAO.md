# Integração de relatos — Proteja a Mente

Este pacote transforma o formulário demonstrativo num formulário que envia o relato completo aos e-mails `andrey.seedorf@acad.ifma.edu.br` e `semmedo.sjribamar@ifma.edu.br`, e tenta enviar um aviso com o protocolo ao WhatsApp indicado. O conteúdo do relato **não** é copiado para o WhatsApp; fica apenas nos e-mails, reduzindo a exposição de informação potencialmente sensível.

## 1. Requisitos

- Node.js 20 ou superior.
- Um serviço SMTP autorizado para enviar e-mail (por exemplo, o servidor institucional ou um provedor de e-mail). O endereço de destino não é necessariamente o endereço que autentica o SMTP.
- Para WhatsApp automático: conta Meta Business/WhatsApp Business Platform configurada, `Phone Number ID`, token de acesso válido e um modelo de mensagem aprovado. O número do responsável precisa ter autorizado previamente as mensagens dessa empresa.
- Hospedagem com HTTPS para uso real. Não publique o formulário antes de testar a entrega e as regras de privacidade da instituição.

## 2. Instalação local

Na pasta deste projeto:

```bash
npm install
cp .env.example .env
```

Edite `.env` com os dados SMTP reais e as credenciais da Meta. Confirme que `REPORT_TO` contém os dois endereços separados por vírgula. Não envie o ficheiro `.env` por e-mail, não o publique e não coloque esses valores em `script.js` ou em qualquer código executado no navegador. O `.env` deve ficar apenas no servidor.

A configuração SMTP varia por provedor. Se a conta for Gmail, use uma palavra-passe de aplicação quando exigida; não use a palavra-passe normal da conta. Para o e-mail `acad.ifma.edu.br`, confirme com o administrador qual é o host, a porta, o modo TLS e se o envio SMTP está autorizado.

Inicie o servidor:

```bash
npm start
```

Abra `http://localhost:3000/mural.html`. O endpoint de verificação é `http://localhost:3000/api/health`.

## 3. Configuração do WhatsApp

No WhatsApp Manager/Meta, crie e aprove um modelo de utilidade com idioma `Português (Brasil)` (`pt_BR`) e este texto, mantendo uma variável de corpo `{{1}}`:

> Novo relato recebido no portal Proteja a Mente. Protocolo: {{1}}. Consulte o e-mail cadastrado para ler o relato.

Preencha no `.env` o nome exato do modelo, o `Phone Number ID`, o token e o destinatário em formato internacional. A implementação usa `POST /{PHONE_NUMBER_ID}/messages` e envia uma mensagem `template`; não tenta iniciar uma conversa de texto livre fora da janela permitida.

**Confirme o número antes de ativar.** O valor introduzido pelo utilizador foi `98 8445-9896`, normalizado no exemplo como `+55 98 8445-9896` (`+559884459896`). Esse formato pode estar incompleto se for um celular brasileiro, pois pode faltar o nono dígito. Corrija `WHATSAPP_RECIPIENT` se necessário. Um número incorreto não receberá o aviso.

A pessoa titular do WhatsApp indicado deve autorizar claramente mensagens da entidade Proteja a Mente. A Meta exige opt-in e, fora da janela de atendimento ao cliente de 24 horas, o envio deve usar um modelo aprovado. A aprovação e o envio dependem da configuração da conta Business e das políticas vigentes.

## 4. Comportamento e privacidade

- O servidor valida o tipo, exige consentimento e limita a descrição a 800 caracteres.
- Há limite básico de cinco submissões por IP em 15 minutos. Antes de colocar o site na Internet, adicione proteção anti-spam apropriada e reveja o limite para a rede onde o site será usado.
- O relato e o contacto opcional são enviados como texto simples por SMTP. Esta versão não grava a denúncia numa base de dados nem regista o corpo nos logs da aplicação.
- O WhatsApp recebe apenas o protocolo. Se o e-mail for enviado mas o WhatsApp falhar ou não estiver configurado, o visitante verá que o e-mail foi encaminhado e que o aviso WhatsApp não foi confirmado.
- Use HTTPS em produção, restrinja o acesso à caixa de e-mail, defina política de retenção e tratamento de incidentes, e obtenha as autorizações institucionais necessárias. Não recolha dados além do necessário.
- O formulário não é um canal de emergência. Em perigo imediato, procure os serviços de emergência e os canais oficiais adequados.

## 5. Ficheiros alterados/adicionados

- `server.js`: API Express, envio SMTP, alerta WhatsApp por modelo, validação e limitação de frequência.
- `mural.html` e `script.js`: avisos atualizados e submissão do formulário para a API.
- `.env.example`: modelo de configuração sem credenciais válidas.

## Referências oficiais

- Meta — [Enviar mensagens pela WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages): API de mensagens e regra de uso de modelos fora da janela de atendimento.
- Meta — [Obter opt-in para WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in): a empresa deve obter autorização antes de contactar as pessoas.
- Meta — [Política de mensagens empresariais do WhatsApp](https://whatsappbusiness.com/policy/).
