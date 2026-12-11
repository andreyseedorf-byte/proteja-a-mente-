import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import nodemailer from 'nodemailer';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, 'docs');
const REPORT_TO = (process.env.REPORT_TO || 'andrey.seedorf@acad.ifma.edu.br,semmedo.sjribamar@ifma.edu.br')
  .split(',').map((address) => address.trim()).filter(Boolean);

app.disable('x-powered-by');
// Se publicar atrás de um proxy HTTPS confiável, configure TRUST_PROXY=1 no .env.
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.use(helmet(process.env.NODE_ENV === 'production'
  ? {}
  : { contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitos envios. Aguarde alguns minutos e tente novamente.' },
});

const requestTypes = new Map([
  ['orientacao', 'Orientação'],
  ['acolhimento', 'Acolhimento pedagógico ou emocional'],
  ['denuncia', 'Relato de situação / denúncia'],
]);

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim();
}

function validate(body) {
  const type = cleanText(body?.requestType);
  const message = cleanText(body?.message);
  const contact = cleanText(body?.contact);
  const consent = body?.consent === true || body?.consent === 'true' || body?.consent === 'on';
  if (!requestTypes.has(type)) return 'Selecione um tipo de pedido válido.';
  if (!message) return 'Escreva uma descrição antes de enviar.';
  if (message.length > 800) return 'A descrição excede o limite de 800 caracteres.';
  if (contact.length > 254) return 'O contacto excede o limite permitido.';
  if (!consent) return 'É necessário confirmar o aviso de privacidade.';
  return { type, message, contact };
}

function createMailer() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || SMTP_HOST === 'smtp.example.com' || SMTP_PASS.startsWith('SUBSTITUA_')) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

async function sendEmail({ protocol, type, message, contact }) {
  const transporter = createMailer();
  if (!transporter) throw new Error('EMAIL_NOT_CONFIGURED');
  const text = [
    'Foi recebido um novo relato no portal Proteja a Mente.',
    `Protocolo: ${protocol}`,
    `Tipo: ${requestTypes.get(type)}`,
    `Contacto opcional: ${contact || 'não informado'}`,
    '',
    'Descrição enviada:',
    message,
    '',
    'Este e-mail contém informação potencialmente sensível. Restrinja o acesso e não reencaminhe sem necessidade.',
  ].join('\n');
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: REPORT_TO,
    subject: `Novo relato recebido — protocolo ${protocol}`,
    text,
  });
}

async function sendWhatsAppAlert(protocol) {
  const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_RECIPIENT } = process.env;
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_RECIPIENT || !process.env.WHATSAPP_TEMPLATE_NAME) {
    return false;
  }
  if (WHATSAPP_ACCESS_TOKEN.startsWith('SUBSTITUA_') || WHATSAPP_PHONE_NUMBER_ID.startsWith('SUBSTITUA_')) return false;
  const version = process.env.WHATSAPP_GRAPH_VERSION || 'v27.0';
  const url = `https://graph.facebook.com/${version}/${encodeURIComponent(WHATSAPP_PHONE_NUMBER_ID)}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: WHATSAPP_RECIPIENT,
    type: 'template',
    template: {
      name: process.env.WHATSAPP_TEMPLATE_NAME,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'pt_BR' },
      components: [{
        type: 'body',
        parameters: [{ type: 'text', text: protocol }],
      }],
    },
  };
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    // Não regista o corpo do relato, o token ou a resposta detalhada do fornecedor.
    throw new Error('WHATSAPP_SEND_FAILED');
  }
  return true;
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/denuncias', reportLimiter, async (req, res) => {
  const data = validate(req.body);
  if (typeof data === 'string') return res.status(400).json({ error: data });

  const protocol = crypto.randomUUID().slice(0, 12).toUpperCase();
  try {
    await sendEmail({ protocol, ...data });
  } catch {
    return res.status(503).json({ error: 'Não foi possível enviar o relato por e-mail. Tente novamente mais tarde ou use um canal oficial.' });
  }

  let whatsappSent = false;
  try {
    whatsappSent = await sendWhatsAppAlert(protocol);
  } catch {
    // O e-mail já foi enviado. A resposta indica que a notificação WhatsApp não foi confirmada.
    whatsappSent = false;
  }
  return res.status(200).json({ ok: true, protocol, emailSent: true, whatsappSent });
});

app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));
app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Pedido demasiado grande.' });
  return res.status(500).json({ error: 'Ocorreu um erro ao processar o pedido.' });
});

app.listen(PORT, () => {
  console.log(`Proteja a Mente disponível em http://localhost:${PORT}`);
});
