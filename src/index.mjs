import makeWASocket, {
  Browsers,
  DisconnectReason,
  useMultiFileAuthState
} from '@rennzsync/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getQuotedText, getText, isPrivateUserChat } from './message-utils.mjs';
import { startWebServer } from './web-server.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AUTH_DIR = process.env.AUTH_DIR || resolve(ROOT, 'auth_info');
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
const logger = pino({ level: LOG_LEVEL });

let stopping = false;
let activeSock = null;
const webState = {
  status: 'iniciando',
  connected: false,
  qr: null,
  pairingCode: null
};

async function handleMessage(sock, msg) {
  const jid = msg.key?.remoteJid;
  if (!jid || !msg.message || !isPrivateUserChat(jid)) return;

  const text = getText(msg.message).trim();
  if (text.toLowerCase() !== '!visu') return;

  const quotedText = getQuotedText(msg.message);
  if (!quotedText) {
    await sock.sendMessage(jid, { text: 'Responda a uma mensagem de texto com !visu.' });
    return;
  }

  // Envia uma mensagem nova. A mensagem citada nunca é editada nem apagada.
  await sock.sendMessage(jid, {
    text: quotedText,
    viewOnceV2: true
  });
  logger.info({ jid }, 'Mensagem View Once enviada');
}

async function connect() {
  mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const sock = makeWASocket({
    auth: state,
    browser: Browsers.ubuntu('WhatsApp Visu'),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    logger
  });
  activeSock = sock;
  webState.status = 'aguardando conexão';
  webState.connected = false;
  webState.pairingCode = null;

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      webState.qr = qr;
      webState.status = 'aguardando QR Code';
      console.log('\nEscaneie este QR Code no WhatsApp > Dispositivos conectados:\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      webState.qr = null;
      webState.status = 'conectado';
      webState.connected = true;
      console.log('WhatsApp conectado. auth_info está sendo mantido em:', AUTH_DIR);
    }

    if (connection === 'close' && !stopping) {
      webState.connected = false;
      webState.status = 'conexão encerrada; reconectando';
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) {
        logger.warn({ statusCode }, 'Conexão encerrada; reconectando em 3 segundos');
        setTimeout(() => connect().catch((error) => logger.error(error)), 3000);
      } else {
        webState.status = 'sessão desconectada; novo QR necessário';
        logger.error('Sessão desconectada pelo WhatsApp; será necessário novo QR Code');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      try {
        await handleMessage(sock, msg);
      } catch (error) {
        logger.error({ error }, 'Falha ao processar mensagem');
      }
    }
  });

  return sock;
}

process.once('SIGINT', () => { stopping = true; process.exit(0); });
process.once('SIGTERM', () => { stopping = true; process.exit(0); });

mkdirSync(AUTH_DIR, { recursive: true });
startWebServer(
  () => ({ ...webState }),
  async (phoneNumber) => {
    if (!activeSock || webState.connected) {
      throw new Error('O WhatsApp já está conectado ou o socket ainda não está pronto.');
    }
    const code = await activeSock.requestPairingCode(phoneNumber);
    webState.pairingCode = code;
    webState.status = 'código de pareamento gerado';
    return code;
  }
);
connect().catch((error) => {
  logger.fatal({ error }, 'Falha ao iniciar o bot');
  process.exitCode = 1;
});
