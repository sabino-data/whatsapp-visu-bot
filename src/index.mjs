import makeWASocket, {
  
  Browsers,
  
  DisconnectReason,
  
  useMultiFileAuthState
  
} from '@rennzsync/baileys';

import qrcode from 'qrcode-terminal';

import pino from 'pino';

import { existsSync, mkdirSync, renameSync } from 'node:fs';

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

let reconnectTimer = null;

let pairingReady = false;

let pairingRequested = false;

let pairingInFlight = false;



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
  
  await sock.sendMessage(jid, { text: quotedText, viewOnceV2: true });
  
  logger.info({ jid }, 'Mensagem View Once enviada');
  
}



function scheduleReconnect(reason) {
  
  if (stopping || reconnectTimer) return;
  
  webState.connected = false;
  
  webState.qr = null;
  
  webState.pairingCode = null;
  
  webState.status = reason;
  
  reconnectTimer = setTimeout(() => {
    
    reconnectTimer = null;
    
    connect().catch((error) => logger.error({ error }, 'Falha ao reconectar'));
    
  }, 3000);
  
}



function resetRejectedPairingAuth() {
  
  if (!existsSync(AUTH_DIR)) {
    
    mkdirSync(AUTH_DIR, { recursive: true });
    
    return;
    
  }
  
  const backupDir = `${AUTH_DIR}.rejected-${Date.now()}`;
  
  renameSync(AUTH_DIR, backupDir);
  
  mkdirSync(AUTH_DIR, { recursive: true });
  
  logger.warn({ backupDir }, 'Sessão de pareamento recusada movida para backup; iniciando sessão limpa');
  
}



async function connect() {
  
  mkdirSync(AUTH_DIR, { recursive: true });
  
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  
  const sock = makeWASocket({
    
    auth: state,
    
    browser: Browsers.macOS('Desktop'),
    
    printQRInTerminal: false,
    
    markOnlineOnConnect: false,
    
    syncFullHistory: false,
    
    logger
      
  });
  

  
  activeSock = sock;
  
  pairingReady = false;
  
  pairingRequested = false;
  
  pairingInFlight = false;
  
  webState.status = 'conectando ao WhatsApp';
  
  webState.connected = false;
  
  webState.qr = null;
  
  webState.pairingCode = null;
  

  
  sock.ev.on('creds.update', saveCreds);
  
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    
    if (activeSock !== sock || stopping) return;
    
    if (qr) {
      
      pairingReady = true;
      
      webState.qr = qr;
      
      webState.status = 'aguardando QR Code ou código de pareamento';
      
      console.log('\nEscaneie este QR Code no WhatsApp > Dispositivos conectados:\n');
      
      qrcode.generate(qr, { small: true });
      
    }
    
    if (connection === 'open') {
      
      pairingReady = false;
      
      pairingRequested = false;
      
      webState.qr = null;
      
      webState.pairingCode = null;
      
      webState.status = 'conectado';
      
      webState.connected = true;
      
      console.log('WhatsApp conectado. auth_info está sendo mantido em:', AUTH_DIR);
      
    }
    
    if (connection === 'close' && !stopping) {
      
      const statusCode = lastDisconnect?.error?.output?.s
















































































