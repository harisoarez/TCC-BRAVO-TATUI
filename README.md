# Instituto Musical Bravo Tatuí

Portal público e sistema de gestão da escola de música. Inclui agenda, matrícula, mensalidades, usuários, instrumentos, orquestra e catálogo do Coffee Bravo.

## Executar no computador

Com o Node.js 22 instalado, inicie o MySQL no Laragon ou XAMPP e execute `npm.cmd run local` na pasta que contém este README. No Linux ou macOS, use `npm run local`. O comando cria a configuração se necessário, instala o backend, garante as duas contas fictícias abaixo e abre o servidor em [127.0.0.1:3000](http://127.0.0.1:3000). Use o mesmo comando nas próximas vezes.

| Perfil | E-mail | Senha inicial |
| --- | --- | --- |
| Proprietário (owner) | `owner@demo.invalid` | `BRAVO_DEMO_OWNER_PASSWORD` |
| Aluno | `aluno@demo.invalid` | `BRAVO_DEMO_ALUNO_PASSWORD` |

O comando gera uma senha individual para cada conta e salva os valores no `.env.local` da raiz, que fica fora do Git. Abra esse arquivo para consultar as senhas. Ao iniciar o modo local, as contas de demonstração usam os valores desse arquivo, inclusive se você os tiver alterado.

O modo local usa `instituto_bravo_demo` por padrão. Para escolher outro banco de demonstração, defina `DB_NAME` com um nome terminado em `_demo`. Se seu MySQL usa outra porta, usuário ou senha, ajuste `DB_PORT`, `DB_USER` ou `DB_PASS` na configuração local.

### Inicialização manual

1. Instale Node.js 22 e inicie o servidor MariaDB ou MySQL. O MySQL Workbench é um cliente de administração.
2. Copie `Banco-TCC/backend/.env.example` para `.env.local` na raiz e ajuste `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASS`. Use `DB_CREATE=true` se o usuário tiver permissão para criar o banco. Para um banco já provisionado, use `DB_CREATE=false`.
3. Execute `npm run install:backend` e `npm start`. O servidor inicia após preparar as tabelas. Acesse [o portal](http://localhost:3000/site/index.html).
4. Para uso pela escola, forneça `BRAVO_OWNER_EMAIL` e `BRAVO_OWNER_PASSWORD` no ambiente local e execute `npm run criar-owner`. Em seguida, retire a senha da configuração e crie as outras contas pela gestão.

## Demonstração e testes

Para a banca, configure um banco separado com nome terminado em `_demo`. Defina uma senha de demonstração de pelo menos 12 caracteres em `BRAVO_DEMO_PASSWORD` e execute `npm run seed`. O comando mostra os e-mails das contas fictícias. O servidor usa o mesmo `DB_NAME` para exibir essa base.

Use `npm run seed:apresentacao` para preencher a base com alunos, professores, aulas de exemplo e mensalidades do mês atual e dos anteriores. O calendário recebe exemplos na semana atual e na seguinte. Entre com `owner@demo.invalid` para a gestão ou com `bianca@apresentacao.demo.invalid` para ver a área da aluna. Use a senha de demonstração nos dois acessos.

Execute `npm test` para os testes locais de código. Para a suíte de integração, aponte as configurações `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER` e `TEST_DB_PASS` para um MariaDB/MySQL local onde o usuário de teste possa criar uma base. Execute `npm run test:integration`. Cada execução cria uma base isolada com nome aleatório.

## Recuperação de senha por e-mail

Para enviar e-mails pelo Gmail, use uma conta dedicada ao projeto. Ative a verificação em duas etapas e gere uma [senha de app](https://myaccount.google.com/apppasswords).

Edite o `.env.local` na raiz do projeto. Substitua os valores de exemplo nos campos abaixo. Se `SMTP_FROM` ficar vazio, o sistema usa `SMTP_USER`. Defina `FRONTEND_URL` com o endereço pelo qual você abre o portal.

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=conta-do-projeto@gmail.com
SMTP_PASS=senha-de-app-sem-espacos
FRONTEND_URL=http://localhost:3000
```

Execute `npm run email:verificar` para validar a conexão e a autenticação SMTP. Reinicie o servidor após editar a configuração. Use **Esqueci minha senha** com uma conta de teste cujo e-mail você possa abrir e confirme se o link permite escolher uma nova senha.

## Pix automático com Mercado Pago

1. Cadastre uma chave Pix na conta da escola no Mercado Pago e crie uma aplicação **Checkout Transparente (Orders)** no painel de desenvolvedores.
2. Configure `MP_PIX_MODO`, `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET` no `.env.local` ou na hospedagem. Use `MP_PIX_MODO=teste` com credenciais de teste e uma base isolada de demonstração (nome terminado em `_demo`). Para cobranças reais, use `MP_PIX_MODO=producao` e as credenciais de produção da escola na base oficial.
3. Configure o tópico de notificações **Order** com a URL pública HTTPS do portal seguida de `/api/webhooks/mercado-pago`. Copie a assinatura secreta da configuração de Webhooks para `MP_WEBHOOK_SECRET`. Reinicie o servidor.
4. Entre como aluno com mensalidade registrada, clique em **Pagar com Pix** e acompanhe a confirmação. No modo teste, o Mercado Pago simula a aprovação. Na gestão, use **Ver registro Pix** para consultar os identificadores do pagamento, o valor e a data de confirmação.

O portal confere valor, identificação da cobrança e status na API do Mercado Pago antes de dar baixa. Cada cobrança tem seu próprio QR Code e usa o valor registrado na mensalidade. O portal mantém esse valor enquanto o Pix estiver aberto. Em caso de estorno, contestação ou divergência, consulte a cobrança no Mercado Pago. O portal sinaliza a necessidade de conferência e mantém o histórico financeiro.

Com as credenciais vazias, novas cobranças continuam disponíveis no fluxo por transferência e comprovante. Comprovantes manuais em análise continuam na fila administrativa. Consulte a [documentação do Pix](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/websites/pix) e a [configuração de notificações](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/notifications).

## Hospedagem

Configure `NODE_ENV=production`, `FRONTEND_URL` com o domínio HTTPS e `JWT_SECRET` e `SESSION_SECRET` com valores aleatórios distintos de pelo menos 32 caracteres. Ajuste `TRUST_PROXY` à configuração real do proxy HTTPS. As sessões são gravadas no próprio banco. Instâncias que compartilham esse banco devem usar os mesmos segredos.

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` e `SMTP_FROM` no `.env.local` ou no ambiente da hospedagem. A porta 587 usa STARTTLS com `SMTP_SECURE=false`. Na porta 465, use `SMTP_SECURE=true`. Em `SMTP_FROM`, use um endereço de remetente liberado pelo provedor.

Mantenha a credencial SMTP no arquivo local ignorado pelo Git ou no gerenciador de segredos da hospedagem.

Para o fluxo manual, informe em `BRAVO_PIX_KEY` a chave confirmada pela escola. Os comprovantes devem ficar em armazenamento privado persistente com backup, configurável em `RECEIPTS_DIR`. A inicialização transfere comprovantes legados da antiga pasta pública sem mudar os links cadastrados. Use cópias de segurança da base e dos anexos na atualização de uma instalação existente.

Cadastre o link do contrato do Drive na edição do aluno. Restrinja o compartilhamento no próprio Drive à escola e à família autorizada.
