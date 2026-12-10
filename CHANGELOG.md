# Changelog

Todas as alterações relevantes da loja Pó de Lua. Segue [Semantic Versioning](https://semver.org/lang/pt-BR/):
MAJOR (mudanças incompatíveis) · MINOR (funcionalidades novas) · PATCH (correções).

A versão publicada pode ser vista em `/api/version`.

> As versões até à 1.2.0 foram reconstruídas a partir do histórico do git (o `package.json` ficou em 1.0.0 até aqui).
> Cada versão indica os commits que inclui.

## [1.3.1](https://github.com/WilsonRCosta/podelua-store/compare/v1.3.0...v1.3.1) (2026-12-10)


### Corrigido

* **deps:** bump dotenv from 16.6.1 to 18.0.10 ([#4](https://github.com/WilsonRCosta/podelua-store/issues/4)) ([2cce1c1](https://github.com/WilsonRCosta/podelua-store/commit/2cce1c117f3ec4f383e2212372657918fb5fd9be))
* **deps:** bump express from 4.22.3 to 5.3.0 ([#3](https://github.com/WilsonRCosta/podelua-store/issues/3)) ([6d958d3](https://github.com/WilsonRCosta/podelua-store/commit/6d958d31f9e0346f2a1b613ba0e086b85c5dbd74))
* **deps:** bump nodemailer from 10.0.15 to 10.6.4 in the npm-minor-patch group ([#2](https://github.com/WilsonRCosta/podelua-store/issues/2)) ([e49f900](https://github.com/WilsonRCosta/podelua-store/commit/e49f90038db023987899b3401758198b783b5d65))

## [1.3.0] — 2026-12-10

### Adicionado
- Interruptor `NEW_CHECKOUT`: aviso do método de pagamento antes de confirmar e IBAN, referência e valor no ecrã de confirmação.
- Morada separada em rua, código postal (0000-000, validado também no servidor) e localidade.
- Email interno para a loja em cada encomenda (substitui a cópia oculta do email do cliente).
- Proteção contra encomendas falsas: campo honeypot e limite de tentativas por IP.
- Perguntas frequentes sobre devoluções, peças personalizadas, danos no transporte, garantia, formulário de livre resolução e reclamações; link para o Livro de Reclamações.
- Endpoint `/api/version` e este changelog.

### Alterado
- Botão "Confirmar encomenda" bloqueado (com "tentar de novo") quando o cálculo dos portes falha.
- Mensagens de erro de rede claras e limite de tempo nos pedidos à API.
- Textos sobre pagamento na página inicial: transferência bancária.
- Política de privacidade menciona o Vercel Web Analytics e o Speed Insights; data de atualização fixa.
- Envios apenas para Portugal indicados no checkout e nas perguntas frequentes.

### Corrigido
- `robots.txt` e `sitemap.xml` davam 404 (movidos para `public/`).
- Imagem de partilha (`og:image`) apontava para um ficheiro inexistente.
- Carrinho não funcionava na página de privacidade; página sem estilos.
- Mensagens de debug ("Vê a consola") visíveis na página de produto.
- Menu móvel inacessível por teclado; carrinho não fechava com Escape.

### Removido
- Dependência `@vercel/analytics` não usada.

## [1.2.0] — 2026-10-26
Commits: `7f9e242`, `9f13412`

### Adicionado
- Proxy de imagens (`/api/img/…`) com cache longa no CDN.
- Miniaturas na grelha de produtos, `lazy loading` e nova tentativa automática quando uma imagem falha, com imagem de substituição.

### Alterado
- Cache de produtos no servidor passa de 5 para 30 minutos, com cache no CDN e `stale-while-revalidate`; cache dos escalões de envio alargada.

## [1.1.1] — 2026-10-25
Commit: `d730e4b`

### Removido
- Eventos personalizados de analytics no carrinho e no checkout.

## [1.1.0] — 2026-10-23
Commits: `ec2098f`, `be29dcf`, `ac6e4a2`

### Adicionado
- Vercel Web Analytics e Speed Insights em todas as páginas.
- Eventos de analytics (adicionar ao carrinho, checkout).
- `sitemap.xml`.

## [1.0.0] — 2026-10-09
Commits: `0447ba3` a `713b632`

### Adicionado
- Secção "Envios e devoluções" na página inicial.

### Alterado
- Backend reestruturado em módulos (`src/`: rotas, serviços, cliente Airtable, cache, email).
- Redesign completo da página inicial, da página de produto e do checkout.
- Hero e estilos ajustados para telemóvel.

### Corrigido
- Zoom das imagens ao passar o rato; estilos da página de produto no telemóvel.

## [0.5.0] — 2026-10-08
Commits: `fe37e10` a `85189d7`

### Adicionado
- Preço por letra nos campos de personalização com nome.
- Campos de personalização de hora e de sim/não.
- Ordenação dos produtos (mais recentes, mais antigos, preço).

### Corrigido
- Botão do menu no telemóvel.

## [0.4.0] — 2026-10-07
Commits: `78163c4` a `79b0c36`

### Adicionado
- Portes de envio dinâmicos, por escalões definidos no Airtable.
- Página de Privacidade e Cookies.
- Painel lateral para a personalização das peças.
- Limite de 3 unidades por produto no carrinho.

### Alterado
- Os produtos passam a ser identificados pelo nome, e não pelo id do Airtable.

## [0.3.0] — 2026-10-06
Commits: `312eaaf` a `3223b39`

### Adicionado
- Campos de personalização na página de produto.
- Deslizar entre fotografias no telemóvel.

### Alterado
- **Pagamento por transferência bancária, com os dados enviados por email**, em vez do Stripe. Removidas as páginas de sucesso e cancelamento do Stripe.
- Ajustes nos pedidos à API.

## [0.2.1] — 2026-09-30
Commits: `ce68d33`, `d7f55e2`

### Alterado
- Removida a descrição curta da página de produto.

### Corrigido
- Estilos no telemóvel.

## [0.2.0] — 2026-09-09
Commits: `e2d7380`, `4a20bfb`

### Adicionado
- Catálogo de produtos gerido no Airtable, carregado dinamicamente.
- Categoria "Bebé".

### Removido
- Catálogo estático (`products.json`) e imagens locais dos produtos.

## [0.1.0] — 2026-09-05
Commits: `46b7698`, `f7d5ec6`, `dbd6994`

### Adicionado
- Primeira versão (MVP): página inicial com catálogo, página de produto, carrinho e checkout com Stripe.
- Configuração e deploy na Vercel.
