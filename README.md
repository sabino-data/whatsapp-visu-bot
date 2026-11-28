# WhatsApp Visu Bot

Bot independente baseado em `@rennzsync/baileys` para o comando `!visu`.

Ao responder uma mensagem de texto em uma conversa privada com `!visu`, o bot envia o mesmo conteúdo como uma nova mensagem usando `viewOnceV2: true`. A mensagem original não é editada nem apagada.

## Uso no GitHub Codespaces

1. Abra o repositório no GitHub pelo navegador do celular.
2. Use **Code > Codespaces > Create codespace on main**.
3. No terminal do Codespace, execute:

```bash
npm install
npm start
```

4. O Codespace encaminhará a porta `3000`. Abra o link/aba **Open in Browser** da porta `3000` para acessar o painel web. Ele mostra o QR Code e permite informar DDI, DDD e número para solicitar o código de pareamento.
5. Na primeira execução, escaneie o QR Code pelo WhatsApp em **Configurações > Dispositivos conectados > Conectar dispositivo**. Como alternativa, solicite o código na página e use **Conectar com número de telefone** no WhatsApp.
6. Depois da conexão, pressione `Ctrl+C` para parar o processo. O diretório `auth_info/` permanece no armazenamento do Codespace e não é enviado ao GitHub.
7. Para iniciar novamente:

```bash
npm start
```

Para executar em segundo plano:

```bash
npm run start:bg
npm run stop
npm run restart
```

O arquivo de log fica em `logs/bot.log`.

O link do painel só funciona enquanto o Codespace e o processo do bot estiverem ativos. Não compartilhe esse link, pois ele permite solicitar o pareamento da sessão.

## Regras do comando

- funciona somente em conversa privada;
- exige resposta a uma mensagem de texto;
- não processa grupos, status ou canais;
- envia uma mensagem nova;
- não edita nem apaga a mensagem original;
- não usa links, temporizadores ou substitutos.

## Segurança

`auth_info/`, logs, PID e arquivos `.env` estão no `.gitignore`. Nunca publique os arquivos de sessão no GitHub. O Codespace deve ser parado quando não estiver em uso para preservar a franquia gratuita.

## Validação

`npm test` valida o parser do comando e que o diretório de sessão pode ser reaberto. A confirmação de que o WhatsApp exibe a interface nativa de visualização única exige teste real entre duas contas; este repositório não declara essa confirmação automaticamente.
