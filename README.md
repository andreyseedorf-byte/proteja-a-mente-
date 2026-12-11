# Proteja a Mente — pacote pronto para GitHub

Este ZIP contém o projeto completo dentro de uma única pasta de repositório. O site está em `docs/`; as imagens estão em `docs/img/`. **Mantenha essas pastas e os nomes dos ficheiros como estão**, pois os caminhos relativos do HTML e do CSS dependem dessa estrutura.

## Carregar o projeto no GitHub

1. Extraia o ZIP no computador.
2. Crie um repositório vazio no GitHub. Escolha **Private** se a instituição não autorizou a divulgação dos endereços de contacto ou do código.
3. Abra a pasta extraída `proteja_a_mente_github` e carregue **o conteúdo dela diretamente na raiz do repositório**. Não carregue só os HTML, nem crie outra pasta `proteja_a_mente_github` dentro do repositório.
4. Confirme que `docs/` está na raiz e que as imagens estão em `docs/img/`; carregue todos os ficheiros e pastas mantendo essa estrutura.
5. Faça o commit.

No GitHub, ative a parte visual do site em **Settings → Pages → Deploy from a branch**. Selecione a branch `main` e a pasta `/docs`, depois guarde. A pasta `docs/img/` contém as imagens referenciadas pelas páginas; removê-la ou mudar os nomes dos ficheiros faz as imagens desaparecerem.

## Atenção ao formulário

O GitHub Pages publica páginas e imagens estáticas, mas **não executa o backend Node.js**. Assim, as páginas e imagens aparecem no Pages, mas o formulário não consegue encaminhar relatos apenas com essa publicação. Para ativar o envio para os e-mails e o aviso WhatsApp, aloje este projeto num serviço com Node.js, configure as variáveis SMTP/Meta nesse serviço e use HTTPS. O backend está na raiz e já serve os ficheiros a partir de `docs/`. Consulte [`INSTRUCOES_INTEGRACAO.md`](INSTRUCOES_INTEGRACAO.md).

## Executar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm ci
```

Crie `.env` a partir do modelo:

```bash
# macOS/Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Edite `.env` com as credenciais SMTP e, para WhatsApp, com as credenciais da Meta. Os endereços de destino estão preconfigurados assim:

```env
REPORT_TO=andrey.seedorf@acad.ifma.edu.br,semmedo.sjribamar@ifma.edu.br
```

Depois execute:

```bash
npm start
```

Abra `http://localhost:3000/mural.html`.

## Não publique segredos

O `.gitignore` exclui `.env`, outros ficheiros `.env.*` e `node_modules/`, mas permite versionar `.env.example`. **Nunca carregue tokens, palavras-passe ou um `.env` preenchido**. Antes do commit, use `git status` e confirme que esses ficheiros não aparecem.
