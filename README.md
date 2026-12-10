# Pó de Lua — loja online

Loja online de cerâmica artesanal, decoração e bijutaria.

Frontend responsivo em HTML/CSS/JavaScript, backend em Node/Express, catálogo gerido através do Airtable.

## Estrutura

```text
podelua-store/
├── server.js              # entry point (local) — starts the app
├── api/index.js           # entry point (Vercel)
├── src/
│   ├── app.js             # Express app (middleware, static, routes)
│   ├── config.js          # env vars
│   ├── cache.js           # TTL cache helper
│   ├── airtable/client.js # Airtable fetch/pagination/write
│   ├── routes/api.js      # /api/* endpoints
│   ├── services/          # products, shipping, orders, mailer
│   └── email/templates.js
├── public/
│   ├── index.html
│   ├── product.html
│   ├── success.html
│   ├── cancel.html
│   ├── partials/
│   ├── css/
│   ├── js/
│   └── images/
├── .env.example
├── package.json
└── README.md
```

## Instalar

```bash
npm install
```

## Configurar

Copia `.env.example` para `.env`:

```bash
cp .env.example .env
```

Preenche:

```env
PORT=3000

AIRTABLE_BASE_ID=...
AIRTABLE_PRODUCTS_TABLE=...
AIRTABLE_TOKEN=...
```

## Desenvolvimento

```bash
npm start
```

Abrir:

```text
http://localhost:3000
```

## Catálogo

Os produtos são geridos no **Airtable**.

Cada produto deve ter:

* `name` (único)
* `categories`
* `price`
* `description`
* `long_description`
* `colors`
* `images`
* `active`

Apenas produtos com `active` ativado aparecem na loja.

As imagens são armazenadas diretamente como attachments no Airtable.

## Deploy

O projeto pode ser alojado na **Vercel**.

As variáveis do `.env` devem ser adicionadas nas Environment Variables do projeto na Vercel.

O catálogo pode ser atualizado diretamente no Airtable sem fazer um novo deploy.

## Checkout novo (desligado por defeito)

O checkout novo fica atrás da variável de ambiente `NEW_CHECKOUT`:

Sempre ativos: morada separada em rua / código postal (0000-000) / localidade, e botão bloqueado (com "tentar de novo") se o cálculo dos portes falhar.

- `NEW_CHECKOUT=false` (ou ausente): pagamento apresentado como antes (só por email).
- `NEW_CHECKOUT=true`: aviso do método de pagamento antes de confirmar, e IBAN + referência + valor mostrados no ecrã de confirmação.

Na Vercel: Settings → Environment Variables → `NEW_CHECKOUT=true` e fazer redeploy. A morada continua a ser guardada num só campo no Airtable, por isso não é preciso mudar a tabela.

## Versões

O projeto segue Semantic Versioning. A versão está no `package.json` e as alterações no `CHANGELOG.md`.

- Correção: `npm version patch` (1.3.0 → 1.3.1)
- Funcionalidade nova: `npm version minor` (1.3.0 → 1.4.0)
- Mudança incompatível: `npm version major` (1.3.0 → 2.0.0)

Para ver a versão publicada, abrir `/api/version`, que devolve a versão e o commit do deploy (`VERCEL_GIT_COMMIT_SHA`).
