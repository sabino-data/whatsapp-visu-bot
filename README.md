# WhatsApp Visu Bot



Bot independente baseado em `@rennzsync/baileys` para o comando `!visu`.



Ao responder uma mensagem de texto em uma conversa privada com `!visu`, o bot envia o mesmo conteúdo como uma nova mensagem usando `viewOnceV2: true`. A mensagem original não é editada nem apagada.



## Uso no Google Cloud Shell



O projeto usa a porta `8080`, compatível com o **Web Preview** do Cloud Shell. O diretório `auth_info/` deve ficar dentro do seu diretório pessoal do Cloud Shell, que possui armazenamento persistente.



1. Abra o [Google Cloud Shell](https://shell.cloud.google.com/) pelo navegador do celular.
2. 
2. No terminal, clone o repositório e entre na pasta:
3. 


```bash

git clone https://github.com/sabino-data/whatsapp-visu-bot.git

cd whatsapp-visu-bot

```



3. Instale as dependências:
4. 


```bash

npm install

```



4. Inicie o bot em segundo plano:
5. 


```bash

npm run start:bg

```



5. Abra **Web Preview > Preview on port 8080**. O painel mostra o QR Code e os campos DDI, DDD e número para gerar o pareamento.
6. 


6. Na primeira execução, use o QR Code ou o código de pareamento no WhatsApp. A pasta `auth_info/` será criada na pasta do projeto e permanecerá salva entre as sessões do Cloud Shell.
7. 


Para controlar o bot:



```bash

npm run start:bg

npm run stop

npm run restart

```



O arquivo de log fica em `logs/bot.log`.



O link do painel só funciona enquanto a sessão do Cloud Shell e o processo do bot estiverem ativos. O Cloud Shell pode encerrar sessões por inatividade ou ao atingir os limites do serviço. Não compartilhe o link do painel, pois ele permite solicitar o pareamento da sessão.



## Regras do comando



- funciona somente em conversa privada;
- 
- exige resposta a uma mensagem de texto;
- 
- não processa grupos, status ou canais;
- 
- envia uma mensagem nova;
- 
- não edita nem apaga a mensagem original;
- 
- não usa links, temporizadores ou substitutos.
- 


## Segurança



`auth_info/`, logs, PID e arquivos `.env` estão no `.gitignore`. Nunca publique os arquivos de sessão no GitHub. O Cloud Shell é gratuito dentro das cotas do Google e não exige Persistent Disk para este projeto.



## Validação



`npm test` valida o parser do comando e que o diretório de sessão pode ser reaberto. A confirmação de que o WhatsApp exibe a interface nativa de visualização única exige teste real entre duas contas; este repositório não declara essa confirmação automaticamente.













