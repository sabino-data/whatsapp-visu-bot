import http from 'node:http';
import { URL } from 'node:url';
import QRCode from 'qrcode';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.WEB_HOST || '0.0.0.0';

const page = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>WhatsApp Visu Bot</title>
  <style>
    :root { color-scheme: dark; font-family: system-ui, sans-serif; }
    body { margin: 0; background: #101418; color: #f4f7f9; }
    main { max-width: 620px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { margin: 0 0 8px; font-size: 1.6rem; }
    p { color: #b7c2ca; line-height: 1.45; }
    .card { background: #1b232a; border: 1px solid #2e3b45; border-radius: 14px; padding: 18px; margin-top: 16px; }
    #status { font-weight: 700; color: #ffd166; }
    #qr { display: block; width: min(100%, 320px); margin: 18px auto 8px; background: white; padding: 10px; border-radius: 8px; }
    .muted { font-size: .9rem; }
    label { display: block; margin: 12px 0 6px; color: #dce5ea; }
    input { box-sizing: border-box; width: 100%; padding: 12px; border: 1px solid #50616d; border-radius: 8px; background: #101418; color: white; font-size: 1rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 8px; }
    button { width: 100%; margin-top: 16px; padding: 12px; border: 0; border-radius: 8px; background: #25d366; color: #07130b; font-weight: 800; font-size: 1rem; }
    button:disabled { opacity: .55; }
    #pairing { margin-top: 16px; text-align: center; font-size: 1.8rem; letter-spacing: .14em; font-weight: 800; color: #25d366; }
    .hidden { display: none !important; }
    code { color: #8ee6aa; }
  </style>
</head>
<body>
<main>
  <h1>WhatsApp Visu Bot</h1>
  <p>Conecte o WhatsApp pelo QR Code ou solicite um código de pareamento.</p>
  <section class="card">
    <div>Status: <span id="status">carregando...</span></div>
    <img id="qr" class="hidden" alt="QR Code para conectar o WhatsApp">
    <p id="qrHelp" class="muted">O QR aparece aqui quando o bot estiver aguardando conexão.</p>
  </section>
  <section class="card">
    <strong>Entrar com número</strong>
    <p class="muted">Informe apenas números. Exemplo Brasil: DDI <code>55</code>, DDD <code>11</code>, número <code>999999999</code>.</p>
    <form id="pairForm">
      <div class="row">
        <div><label for="ddi">DDI</label><input id="ddi" inputmode="numeric" maxlength="3" placeholder="55" required></div>
        <div><label for="ddd">DDD</label><input id="ddd" inputmode="numeric" maxlength="4" placeholder="11" required></div>
        <div><label for="number">Número</label><input id="number" inputmode="numeric" maxlength="15" placeholder="999999999" required></div>
      </div>
      <button id="pairButton" type="submit">Gerar código de pareamento</button>
    </form>
    <div id="pairing" class="hidden"></div>
    <p id="message" class="muted"></p>
  </section>
  <p class="muted">Depois de conectar, a sessão fica salva em <code>auth_info/</code>. Não compartilhe este link.</p>
</main>
<script>
const statusEl = document.querySelector('#status');
const qrEl = document.querySelector('#qr');
const qrHelp = document.querySelector('#qrHelp');
const form = document.querySelector('#pairForm');
const button = document.querySelector('#pairButton');
const pairing = document.querySelector('#pairing');
const message = document.querySelector('#message');
async function refresh() {
  try {
    const data = await fetch('/api/status').then(r => r.json());
    statusEl.textContent = data.status;
    if (data.qr) { qrEl.src = data.qr; qrEl.classList.remove('hidden'); qrHelp.textContent = 'Escaneie pelo WhatsApp em Configurações > Dispositivos conectados.'; }
    else { qrEl.classList.add('hidden'); qrHelp.textContent = data.connected ? 'WhatsApp conectado.' : 'Aguardando QR Code do WhatsApp.'; }
    if (data.pairingCode) { pairing.textContent = data.pairingCode; pairing.classList.remove('hidden'); }
  } catch { statusEl.textContent = 'servidor indisponível'; }
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.disabled = true; pairing.classList.add('hidden'); message.textContent = 'Solicitando código...';
  const number = [ddi.value, ddd.value, numberInput.value].join('').replace(/\\D/g, '');
  try {
    const response = await fetch('/api/pairing-code', { method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({ number }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Não foi possível gerar o código.');
    pairing.textContent = data.code; pairing.classList.remove('hidden'); message.textContent = 'No WhatsApp, abra Dispositivos conectados > Conectar dispositivo > Conectar com número de telefone.';
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; refresh(); }
});
const numberInput = document.querySelector('#number');
refresh(); setInterval(refresh, 2000);
</script>
</body>
</html>`;

function json(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(payload);
}

export function createWebServer(getState, requestPairingCode) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(page);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/status') {
      const state = getState();
      const qr = state.qr ? await QRCode.toDataURL(state.qr, { margin: 1, width: 320 }) : null;
      json(res, 200, { status: state.status, connected: state.connected, qr, pairingCode: state.pairingCode });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/api/pairing-code') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      try {
        const body = JSON.parse(raw || '{}');
        const number = String(body.number || '').replace(/\D/g, '');
        if (!/^\d{10,15}$/.test(number)) return json(res, 400, { error: 'Informe DDI, DDD e número com 10 a 15 dígitos.' });
        const code = await requestPairingCode(number);
        json(res, 200, { code });
      } catch (error) {
        json(res, 409, { error: error?.message || 'O WhatsApp ainda não está pronto para pareamento.' });
      }
      return;
    }
    json(res, 404, { error: 'Não encontrado' });
  });
}

export function startWebServer(getState, requestPairingCode) {
  const server = createWebServer(getState, requestPairingCode);
  server.listen(PORT, HOST, () => console.log(`Painel web disponível na porta ${PORT}`));
  return server;
}
