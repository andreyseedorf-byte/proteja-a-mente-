const menuButton = document.querySelector('.menu-toggle');
const siteMenu = document.querySelector('#site-menu');

if (menuButton && siteMenu) {
  document.documentElement.classList.add('js-menu');
  menuButton.setAttribute('aria-label', 'Abrir menu de navegação');
  const closeMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menu de navegação');
    siteMenu.classList.remove('is-open');
  };

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    menuButton.setAttribute('aria-label', open ? 'Abrir menu de navegação' : 'Fechar menu de navegação');
    siteMenu.classList.toggle('is-open', !open);
  });

  siteMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('click', (event) => {
    if (siteMenu.classList.contains('is-open') && !siteMenu.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuButton.focus();
    }
  });

}

const topButton = document.createElement('button');
topButton.type = 'button';
topButton.className = 'back-to-top';
topButton.textContent = '↑';
topButton.setAttribute('aria-label', 'Voltar ao topo');
topButton.hidden = true;
document.body.append(topButton);
const updateTopButton = () => { topButton.hidden = window.scrollY < 520; };
window.addEventListener('scroll', updateTopButton, { passive: true });
topButton.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
updateTopButton();

const readingButton = document.createElement('button');
readingButton.type = 'button';
readingButton.className = 'reading-preferences';
readingButton.setAttribute('aria-pressed', 'false');
readingButton.setAttribute('aria-label', 'Aumentar o tamanho do texto');
readingButton.textContent = 'A+ Texto';
document.body.append(readingButton);
try {
  if (window.localStorage.getItem('pm-large-text') === 'true') {
    document.documentElement.classList.add('large-text');
    readingButton.setAttribute('aria-pressed', 'true');
    readingButton.setAttribute('aria-label', 'Restaurar o tamanho padrão do texto');
  }
} catch { /* armazenamento pode estar bloqueado; o controle continua funcionando nesta visita */ }
readingButton.addEventListener('click', () => {
  const enabled = document.documentElement.classList.toggle('large-text');
  readingButton.setAttribute('aria-pressed', String(enabled));
  readingButton.setAttribute('aria-label', enabled ? 'Restaurar o tamanho padrão do texto' : 'Aumentar o tamanho do texto');
  try { window.localStorage.setItem('pm-large-text', String(enabled)); } catch { /* sem persistência */ }
});

const searchForm = document.querySelector('#siteSearchForm');
const searchInput = document.querySelector('#siteSearch');
const searchHint = document.querySelector('#searchHint');
if (searchForm && searchInput && searchHint) {
  const cards = [...document.querySelectorAll('.quick-card, .topic-card')];
  const filterCards = () => {
    const query = searchInput.value.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;
    cards.forEach((card) => {
      const matches = !query || card.textContent.toLocaleLowerCase('pt-BR').includes(query);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    searchHint.textContent = query
      ? (visible ? `${visible} conteúdo(s) encontrado(s).` : 'Nenhum conteúdo encontrado. Tente outro termo ou acesse a página de ajuda.')
      : 'Digite uma palavra para filtrar os conteúdos desta página.';
  };
  searchInput.addEventListener('input', filterCards);
  searchForm.addEventListener('submit', (event) => { event.preventDefault(); filterCards(); });
}

const supportForm = document.querySelector('#supportForm');
const message = document.querySelector('#message');
const messageCount = document.querySelector('#messageCount');
const messageCountAnnouncement = document.querySelector('#messageCountAnnouncement');
const supportFeedback = document.querySelector('#supportFeedback');

if (message && messageCount) {
  let announcementTimer;
  const updateCount = (announce = true) => {
    messageCount.textContent = String(message.value.length);
    if (messageCountAnnouncement && announce) {
      window.clearTimeout(announcementTimer);
      announcementTimer = window.setTimeout(() => {
        messageCountAnnouncement.textContent = `${message.value.length} de 800 caracteres utilizados.`;
      }, 700);
    }
  };
  message.addEventListener('input', updateCount);
  message.addEventListener('blur', updateCount);
  updateCount(false);
}

if (supportForm && supportFeedback) {
  supportForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const consent = document.querySelector('#consent');
    const selectedTopic = supportForm.querySelector('input[name="conversationTopic"]:checked');
    if (!message.value.trim() || message.value.length > 800 || !consent?.checked || !selectedTopic) {
      supportFeedback.className = 'form-feedback error';
      supportFeedback.textContent = 'Escolha um assunto, preencha a descrição e confirme o aviso de privacidade.';
      if (!message.value.trim()) message.focus();
      return;
    }
    const topicLabels = {
      bullying_escola: 'Bullying ou violência dentro da escola',
      bullying_fora: 'Bullying ou violência fora da escola',
      cyberbullying: 'Cyberbullying ou violência na internet',
      acolhimento: 'Acolhimento emocional ou orientação',
      outro: 'Outro assunto',
    };
    const topic = topicLabels[selectedTopic.value] || 'Outro assunto';
    const contact = document.querySelector('#contact')?.value.trim() || 'Não informado';
    const subject = `Proteja a Mente — ${topic}`;
    const body = [
      `Assunto: ${topic}`,
      `Contato para retorno: ${contact}`,
      '',
      'Descrição:',
      message.value.trim(),
    ].join('\n');
    const recipients = 'andrey.seedorf@acad.ifma.edu.br,semmedo.sjribamar@ifma.edu.br';
    const mailto = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const whatsappNumber = '559884459896';
    const whatsappText = `Olá, gostaria de conversar com a Comissão de Prevenção ao Bullying e outras formas de Violência do Campus de São José de Ribamar. Assunto: ${topic}. Não vou enviar o relato completo por este canal.`;
    const whatsapp = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

    supportFeedback.className = 'form-feedback success';
    supportFeedback.replaceChildren();
    const status = document.createElement('p');
    status.textContent = `Assunto selecionado: ${topic}. Escolha um canal abaixo e confirme o envio no aplicativo.`;
    const emailLink = document.createElement('a');
    emailLink.className = 'button button-primary';
    emailLink.href = mailto;
    emailLink.textContent = 'Abrir e-mail com o relato';
    const whatsappLink = document.createElement('a');
    whatsappLink.className = 'button button-secondary';
    whatsappLink.href = whatsapp;
    whatsappLink.target = '_blank';
    whatsappLink.rel = 'noopener noreferrer';
    whatsappLink.textContent = 'Abrir WhatsApp sobre este assunto';
    const actions = document.createElement('div');
    actions.className = 'button-row';
    actions.append(emailLink, whatsappLink);
    const note = document.createElement('small');
    note.className = 'form-note';
    note.textContent = 'O site não envia nem armazena a mensagem. O e-mail abre o relato completo; o WhatsApp leva somente o assunto escolhido. Confira o contato e toque em Enviar no aplicativo.';
    supportFeedback.append(status, actions, note);
  });
}

const quizRoot = document.querySelector('#quizForm');
const quizSubmit = document.querySelector('#quizSubmit');
const quizFeedback = document.querySelector('#quizFeedback');
if (quizRoot && quizSubmit && quizFeedback) {
  const guidance = [
    {
      value: 'bullying',
      title: 'Bullying e convivência',
      text: 'Se a agressão se repete, conte a um adulto de confiança e procure a escola ou a equipe responsável. Registre datas e situações se for seguro; não confronte quem agride sem apoio.',
    },
    {
      value: 'cyber',
      title: 'Cyberbullying e privacidade',
      text: 'Guarde links, nomes de perfil e datas; denuncie e bloqueie na plataforma. Não reencaminhe conteúdo ofensivo ou íntimo. Se houver ameaça ou exposição de imagem, peça ajuda a um adulto seguro e use um canal oficial.',
    },
    {
      value: 'crime',
      title: 'Golpes e segurança digital',
      text: 'Não compartilhe senhas nem códigos de verificação. Se uma conta ou pagamento foi afetado, fale com o banco ou serviço pelo aplicativo/site oficial, troque a senha comprometida e preserve comprovantes e mensagens.',
    },
    {
      value: 'habits',
      title: 'Hábitos digitais e bem-estar',
      text: 'Escolha uma mudança pequena — por exemplo, silenciar notificações durante o estudo ou deixar o aparelho longe na hora de dormir. Se isso afeta seu sono ou seu bem-estar, converse com alguém de confiança ou um profissional.',
    },
  ];

  const appendSupportLink = () => {
    const link = document.createElement('a');
    link.className = 'button button-secondary';
    link.href = 'mural.html#canais';
    link.textContent = 'Ver canais de apoio';
    quizFeedback.append(link);
  };

  quizSubmit.addEventListener('click', () => {
    const selected = new Set([...quizRoot.querySelectorAll('input[name="reflection"]:checked')].map((input) => input.value));
    quizFeedback.replaceChildren();
    quizFeedback.className = 'form-feedback quiz-result';

    if (selected.size === 0) {
      const note = document.createElement('p');
      note.textContent = 'Você não marcou nenhuma situação. Isso não é um diagnóstico: se algo preocupa você, conversar com alguém de confiança continua sendo uma opção.';
      quizFeedback.append(note);
      appendSupportLink();
      return;
    }

    const intro = document.createElement('p');
    intro.className = 'quiz-result-intro';
    intro.textContent = 'Isto não é uma nota nem confirma um diagnóstico ou crime. Considere as orientações abaixo e escolha o próximo passo que fizer sentido para você.';
    quizFeedback.append(intro);

    guidance.filter((item) => selected.has(item.value)).forEach((item) => {
      const card = document.createElement('article');
      const heading = document.createElement('h3');
      const paragraph = document.createElement('p');
      heading.textContent = item.title;
      paragraph.textContent = item.text;
      card.append(heading, paragraph);
      quizFeedback.append(card);
    });

    appendSupportLink();
  });
}

const locationService = document.querySelector('#locationService');
const locateSupportButton = document.querySelector('#locateSupportButton');
const locationStatus = document.querySelector('#locationStatus');
const locationMapLink = document.querySelector('#locationMapLink');
if (locationService && locateSupportButton && locationStatus && locationMapLink) {
  let currentCoordinates = null;

  const updateMapLink = () => {
    const service = locationService.selectedOptions[0]?.textContent.trim() || 'Serviços de apoio';
    const query = currentCoordinates
      ? `${service} perto de ${currentCoordinates.latitude.toFixed(3)}, ${currentCoordinates.longitude.toFixed(3)}`
      : `${service} perto de mim`;
    locationMapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    locationMapLink.textContent = currentCoordinates
      ? `Buscar ${service.toLocaleLowerCase('pt-BR')} próximo no Google Maps`
      : `Buscar ${service.toLocaleLowerCase('pt-BR')} no Google Maps`;
  };

  locationService.addEventListener('change', updateMapLink);
  updateMapLink();

  locateSupportButton.addEventListener('click', () => {
    currentCoordinates = null;
    updateMapLink();
    if (!navigator.geolocation) {
      locationStatus.textContent = 'Este navegador não disponibiliza localização. Você ainda pode usar a busca geral no Google Maps.';
      return;
    }

    locateSupportButton.disabled = true;
    locateSupportButton.setAttribute('aria-busy', 'true');
    locationStatus.textContent = 'O navegador vai solicitar sua permissão. A localização não será salva pelo site.';
    navigator.geolocation.getCurrentPosition((position) => {
      currentCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      updateMapLink();
      const accuracy = Math.round(position.coords.accuracy);
      locationStatus.textContent = `Busca aproximada pronta (precisão estimada de ${accuracy} m). As coordenadas só serão enviadas ao Google Maps se você abrir o link.`;
      locateSupportButton.disabled = false;
      locateSupportButton.removeAttribute('aria-busy');
    }, (error) => {
      const messages = {
        1: 'Permissão não concedida. Você ainda pode usar a busca geral no Google Maps.',
        2: 'Não foi possível obter a localização. Você ainda pode usar a busca geral no Google Maps.',
        3: 'A localização demorou demais. Tente novamente ou use a busca geral no Google Maps.',
      };
      locationStatus.textContent = messages[error.code] || 'Não foi possível obter a localização. Você ainda pode usar a busca geral no Google Maps.';
      currentCoordinates = null;
      updateMapLink();
      locateSupportButton.disabled = false;
      locateSupportButton.removeAttribute('aria-busy');
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 30000 });
  });
}

const mythWidget = document.querySelector('[data-myth-widget]');
if (mythWidget) {
  const mythItems = [
    { label: 'Mito', kind: 'myth', statement: '“É só uma brincadeira.”', explanation: 'Se alguém se sente humilhado, ameaçado ou excluído, a situação precisa ser levada a sério.', answer: 'mito' },
    { label: 'Verdade', kind: 'fact', statement: '“Pedir ajuda é uma atitude de coragem.”', explanation: 'Contar o que aconteceu permite interromper a violência e construir uma rede de proteção.', answer: 'verdade' },
    { label: 'Mito', kind: 'myth', statement: '“Compartilhar uma ofensa não causa dano.”', explanation: 'Cada compartilhamento amplia o alcance da violência e pode aumentar o sofrimento da pessoa atingida.', answer: 'mito' },
    { label: 'Verdade', kind: 'fact', statement: '“Guardar evidências pode ajudar no encaminhamento.”', explanation: 'Links, mensagens e registros podem ajudar um adulto ou serviço responsável a entender o que aconteceu.', answer: 'verdade' }
  ];
  let mythIndex = 0;
  const label = document.querySelector('#mythLabel');
  const counter = document.querySelector('#mythCounter');
  const statement = document.querySelector('#mythStatement');
  const explanation = document.querySelector('#mythExplanation');
  const feedback = document.querySelector('#mythFeedback');
  const nextButton = document.querySelector('#mythNext');
  const answerButtons = [...mythWidget.querySelectorAll('[data-myth-answer]')];
  const renderMyth = () => {
    const item = mythItems[mythIndex];
    label.textContent = item.label;
    label.className = `myth-tag ${item.kind}`;
    counter.textContent = `${mythIndex + 1} de ${mythItems.length}`;
    statement.textContent = item.statement;
    explanation.textContent = item.explanation;
    feedback.textContent = '';
    feedback.className = 'form-feedback';
    if (nextButton) nextButton.hidden = true;
    answerButtons.forEach((button) => { button.disabled = false; });
  };
  answerButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const item = mythItems[mythIndex];
      const correct = button.dataset.mythAnswer === item.answer;
      feedback.className = `form-feedback ${correct ? 'success' : 'error'}`;
      feedback.textContent = correct ? 'Resposta correta. Muito bem!' : `A resposta é “${item.label.toLowerCase()}”. Leia a explicação e tente novamente.`;
      if (correct && nextButton) {
        answerButtons.forEach((answerButton) => { answerButton.disabled = true; });
        nextButton.hidden = false;
        nextButton.focus();
      }
    });
  });
  nextButton?.addEventListener('click', () => {
    mythIndex = (mythIndex + 1) % mythItems.length;
    renderMyth();
    const item = mythItems[mythIndex];
    feedback.textContent = `Afirmação ${mythIndex + 1} de ${mythItems.length}: ${item.statement}`;
    answerButtons[0]?.focus();
  });
}
