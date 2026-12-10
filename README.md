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

## Testes

```
npm test
```

Os testes usam o `node:test` e estão em `test/`:

- `pricing.test.js`: preços, preço por letra e validação de nomes.
- `orders.test.js`: validação do cliente e da morada, preços calculados no servidor, quantidades, cores e personalização.
- `rateLimit.test.js`: limite de tentativas por IP.
- `api.test.js` e `api-new-checkout.test.js`: a API completa (produtos, imagens, portes, encomendas, honeypot, limite, falha de email, versão), com e sem `NEW_CHECKOUT`.

O Airtable e o Gmail são simulados em `test/helpers/setup.js`: os testes nunca tocam nos dados reais, não enviam emails e não precisam de internet. Qualquer pedido de rede inesperado faz o teste falhar.

Os testes correm automaticamente no GitHub Actions (`.github/workflows/test.yml`) em cada pull request, incluindo os do Dependabot, e em cada push para o `main`.

## Versões

O projeto segue Semantic Versioning e as versões são geridas pelo [release-please](https://github.com/googleapis/release-please) (`.github/workflows/release-please.yml`).

1. Escrever os commits com prefixos convencionais:
   - `fix: ...` → versão PATCH (1.3.0 → 1.3.1), secção "Corrigido"
   - `feat: ...` → versão MINOR (1.3.0 → 1.4.0), secção "Adicionado"
   - `feat!: ...` ou `BREAKING CHANGE:` no corpo → versão MAJOR (1.3.0 → 2.0.0)
   - `chore:`, `docs:`, `style:`, `test:`, `ci:` → não geram versão nem aparecem no changelog
2. A cada push para o `main`, o release-please abre (ou atualiza) um Pull Request "chore(main): release X.Y.Z" com a nova versão e o `CHANGELOG.md` já escrito.
3. Ao fazer merge desse PR, é criada a tag `vX.Y.Z` e a release no GitHub, e o `package.json` sobe de versão.

A versão atual está no `.release-please-manifest.json` e no `package.json`. Para ver a versão publicada, abrir `/api/version`, que devolve a versão e o commit do deploy (`VERCEL_GIT_COMMIT_SHA`).

## Atualização de dependências

O Dependabot (`.github/dependabot.yml`) verifica as dependências todas as segundas-feiras:

- Atualizações minor e patch das dependências npm chegam juntas num só PR; atualizações major chegam uma a uma (podem partir código, rever com cuidado).
- Os commits usam `fix(deps):`, por isso, depois do merge, o release-please inclui-os numa versão PATCH.
- As actions do GitHub são verificadas uma vez por mês, com `ci(deps):` (não geram versão).

Cada PR tem um preview da Vercel: abrir o link, testar a loja e o checkout, e só depois fazer merge.

