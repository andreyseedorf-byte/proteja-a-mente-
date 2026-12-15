const menuButton = document.querySelector('.menu-toggle');
const siteMenu = document.querySelector('#site-menu');

if (menuButton && siteMenu) {
  const closeMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    siteMenu.classList.remove('is-open');
  };

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    siteMenu.classList.toggle('is-open', !open);
  });

  siteMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuButton.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.matchMedia('(min-width: 768px)').matches) closeMenu();
  });
}

const supportForm = document.querySelector('#supportForm');
const message = document.querySelector('#message');
const messageCount = document.querySelector('#messageCount');
const supportFeedback = document.querySelector('#supportFeedback');

if (message && messageCount) {
  const updateCount = () => { messageCount.textContent = String(message.value.length); };
  message.addEventListener('input', updateCount);
  updateCount();
}

if (supportForm && supportFeedback) {
  supportForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const consent = document.querySelector('#consent');
    const selectedType = supportForm.querySelector('input[name="requestType"]:checked');
    if (!message.value.trim() || message.value.length > 800 || !consent?.checked || !selectedType) {
      supportFeedback.className = 'form-feedback error';
      supportFeedback.textContent = 'Preencha a descrição e confirme o aviso de privacidade antes de enviar.';
      if (!message.value.trim()) message.focus();
      return;
    }
    const typeLabels = {
      orientacao: 'Quero orientação',
      acolhimento: 'Preciso de acolhimento pedagógico ou emocional',
      denuncia: 'Quero relatar uma situação',
    };
    const protocolBytes = new Uint8Array(6);
    window.crypto.getRandomValues(protocolBytes);
    const protocol = Array.from(protocolBytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const contact = document.querySelector('#contact')?.value.trim() || 'Não informado';
    const subject = `Proteja a Mente — Protocolo ${protocol}`;
    const body = [
      `Protocolo: ${protocol}`,
      `Tipo de pedido: ${typeLabels[selectedType.value] || selectedType.value}`,
      `Contato para retorno: ${contact}`,
      '',
      'Descrição:',
      message.value.trim(),
    ].join('\n');
    const recipients = 'andrey.seedorf@acad.ifma.edu.br,semmedo.sjribamar@ifma.edu.br';
    const mailto = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const whatsappNumber = '559884459896';
    const whatsappText = `Novo pedido no Proteja a Mente. Protocolo: ${protocol}. O relato completo não está nesta mensagem.`;
    const whatsapp = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

    supportFeedback.className = 'form-feedback success';
    supportFeedback.replaceChildren();
    const status = document.createElement('p');
    status.textContent = `Mensagem preparada. Protocolo: ${protocol}. Escolha um canal abaixo e confirme o envio no aplicativo.`;
    const emailLink = document.createElement('a');
    emailLink.className = 'button button-primary';
    emailLink.href = mailto;
    emailLink.textContent = 'Abrir e-mail com o relato';
    const whatsappLink = document.createElement('a');
    whatsappLink.className = 'button button-secondary';
    whatsappLink.href = whatsapp;
    whatsappLink.target = '_blank';
    whatsappLink.rel = 'noopener noreferrer';
    whatsappLink.textContent = 'Abrir WhatsApp (somente protocolo)';
    const actions = document.createElement('div');
    actions.className = 'button-row';
    actions.append(emailLink, whatsappLink);
    const note = document.createElement('small');
    note.className = 'form-note';
    note.textContent = 'O site não envia nem armazena a mensagem. No e-mail, confira os destinatários e toque em Enviar; no WhatsApp, confira o contato e confirme o envio. Você pode usar um ou ambos os canais.';
    supportFeedback.append(status, actions, note);
  });
}

const quizForm = document.querySelector('#quizForm');
const quizFeedback = document.querySelector('#quizFeedback');
if (quizForm && quizFeedback) {
  quizForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const score = quizForm.querySelectorAll('input[name="q"]:checked').length;
    let text = 'Poucos sinais identificados. Continue observando seus hábitos e mantendo pausas saudáveis.';
    if (score >= 3 && score <= 5) text = 'Alguns sinais merecem atenção. Converse com alguém de confiança e experimente mudanças pequenas na rotina.';
    if (score >= 6) text = 'Muitos sinais foram identificados. Procure apoio de uma pessoa de confiança ou de um profissional qualificado.';
    quizFeedback.className = 'form-feedback success';
    quizFeedback.innerHTML = `<strong>${score} de 8 itens</strong><br>${text}`;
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
  const renderMyth = () => {
    const item = mythItems[mythIndex];
    label.textContent = item.label;
    label.className = `myth-tag ${item.kind}`;
    counter.textContent = `${mythIndex + 1} de ${mythItems.length}`;
    statement.textContent = item.statement;
    explanation.textContent = item.explanation;
    feedback.textContent = '';
    feedback.className = 'form-feedback';
  };
  mythWidget.querySelectorAll('[data-myth-answer]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = mythItems[mythIndex];
      const correct = button.dataset.mythAnswer === item.answer;
      feedback.className = `form-feedback ${correct ? 'success' : 'error'}`;
      feedback.textContent = correct ? 'Resposta correta. Muito bem!' : `A resposta é “${item.label.toLowerCase()}”. Leia a explicação e tente novamente.`;
      if (correct) window.setTimeout(() => { mythIndex = (mythIndex + 1) % mythItems.length; renderMyth(); }, 850);
    });
  });
}
