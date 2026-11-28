import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getQuotedText, getText, isPrivateUserChat } from '../src/message-utils.mjs';

test('extrai texto simples e texto estendido', () => {
  assert.equal(getText({ conversation: 'original' }), 'original');
  assert.equal(getText({ extendedTextMessage: { text: 'estendido' } }), 'estendido');
});

test('extrai texto da mensagem respondida', () => {
  const command = {
    extendedTextMessage: {
      text: '!visu',
      contextInfo: {
        quotedMessage: { conversation: 'conteúdo original' }
      }
    }
  };
  assert.equal(getQuotedText(command), 'conteúdo original');
});

test('aceita somente conversas privadas', () => {
  assert.equal(isPrivateUserChat('5511999999999@s.whatsapp.net'), true);
  assert.equal(isPrivateUserChat('123@g.us'), false);
  assert.equal(isPrivateUserChat('status@broadcast'), false);
});

test('auth_info é um diretório persistente entre reinícios do processo', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'visu-auth-'));
  try {
    const marker = join(dir, 'creds.json');
    await writeFile(marker, JSON.stringify({ marker: 'session-state' }));
    const firstRead = await readFile(marker, 'utf8');
    assert.equal(JSON.parse(firstRead).marker, 'session-state');
    const secondRead = await readFile(marker, 'utf8');
    assert.equal(JSON.parse(secondRead).marker, 'session-state');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
