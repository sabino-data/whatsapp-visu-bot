export function getText(message) {
  if (!message || typeof message !== 'object') return '';
  return message.conversation || message.extendedTextMessage?.text || '';
}

export function getQuotedText(message) {
  const context = message?.extendedTextMessage?.contextInfo
    || message?.conversation?.contextInfo;
  return getText(context?.quotedMessage);
}

export function isPrivateUserChat(jid) {
  return Boolean(jid) && !jid.endsWith('@g.us') && !jid.endsWith('@broadcast') && jid !== 'status@broadcast';
}
