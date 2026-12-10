const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, savedOrders, sentEmails, mailer } = require('./helpers/setup');

let server;
let request;
test.before(async () => ({ server, request } = await startServer()));
test.after(() => server.close());
test.beforeEach(() => { savedOrders.length = 0; sentEmails.length = 0; });

const customer = { name: 'Ana', email: 'ana@exemplo.pt', phone: '912345678', street: 'Rua da Lua 1', postalCode: '2800-100', city: 'Almada' };

test('GET /api/products devolve só dados públicos', async () => {
  const { status, json } = await request('GET', '/api/products');
  assert.equal(status, 200);
  assert.deepEqual(json.map((p) => p.id), ['vaso-lua', 'caneca-nome']);
  const vaso = json[0];
  assert.equal(vaso.images[0].url, '/api/img/vaso-lua/att1');
  assert.equal(vaso.images[0].color, '#ffffff');
  assert.equal(vaso.images[0].sourceUrl, undefined, 'links do Airtable não podem ir para o browser');
  assert.equal(json[1].customFields[0].pricePerChar, 1);
});

test('GET /api/img serve a imagem pelo proxy e 404 para anexos desconhecidos', async () => {
  const ok = await request('GET', '/api/img/vaso-lua/att1');
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'image/jpeg');
  assert.equal((await request('GET', '/api/img/vaso-lua/nao-existe')).status, 404);
});

test('POST /api/shipping-quote usa os escalões, incluindo os limites de cada um', async () => {
  const quote = async (items) => (await request('POST', '/api/shipping-quote', { items })).json.shippingCost;
  // Tamanhos: S = 1 unidade, M = 4. Escalões: 0–4 → 4,50 · 5–12 → 7 · 13–40 → 10
  assert.equal(await quote([{ id: 'caneca-nome', qty: 1 }]), 4.5); // 1
  assert.equal(await quote([{ id: 'vaso-lua', qty: 1 }]), 4.5); // 4, limite máximo do 1.º escalão
  assert.equal(await quote([{ id: 'vaso-lua', qty: 1 }, { id: 'caneca-nome', qty: 1 }]), 7); // 5, limite mínimo do 2.º
  assert.equal(await quote([{ id: 'vaso-lua', qty: 3 }]), 7); // 12, limite máximo do 2.º
  assert.equal(await quote([{ id: 'vaso-lua', qty: 3 }, { id: 'caneca-nome', qty: 1 }]), 10); // 13, limite mínimo do 3.º
  assert.equal(await quote([{ id: 'nao-existe', qty: 1 }]), 4.5); // produtos desconhecidos não contam
});

test('POST /api/create-order guarda a encomenda com preços do servidor e envia os dois emails', async () => {
  const { status, json } = await request('POST', '/api/create-order', {
    items: [
      { id: 'vaso-lua', qty: 1, color: '#000000', price: 0.01 },
      { id: 'caneca-nome', qty: 1, customValues: [{ label: 'Nome', value: 'Matilde' }] },
    ],
    customer,
  });
  assert.equal(status, 200, JSON.stringify(json));
  assert.match(json.reference, /^PL-\d{6}$/);
  // vaso 25 + caneca 15 com 4 letras extra (19) + portes: 4 + 1 = 5 unidades -> escalão de 7 €
  assert.equal(json.total, 51);
  assert.equal(json.payment, undefined, 'sem NEW_CHECKOUT não devolve dados de pagamento');

  assert.equal(savedOrders.length, 1);
  const saved = savedOrders[0];
  assert.equal(saved.reference, json.reference);
  assert.equal(saved.status, 'Pendente');
  assert.equal(saved.address, 'Rua da Lua 1, 2800-100 Almada');
  assert.equal(saved.subtotal, 44);
  assert.equal(saved.fees, 7);
  assert.match(saved.items, /1x Vaso Lua \(cor #000000\) — 25,00 €/);
  assert.match(saved.items, /Nome: Matilde/);

  assert.deepEqual(sentEmails.map((e) => e.to).sort(), ['customer', 'shop']);
});

test('encomenda inválida devolve 400 com mensagem e não guarda nada', async () => {
  const cases = [
    [{ items: [], customer }, /carrinho está vazio/],
    [{ items: [{ id: 'nao-existe' }], customer }, /Nenhum produto válido/],
    [{ items: [{ id: 'vaso-lua' }], customer: { ...customer, postalCode: '2800' } }, /código postal/],
    [{ items: [{ id: 'vaso-lua' }], customer: { ...customer, email: 'x' } }, /email/],
    [{ items: [{ id: 'caneca-nome', customValues: [{ label: 'Nome', value: 'Ana Rita' }] }], customer }, /personalização/],
  ];
  for (const [body, message] of cases) {
    const { status, json } = await request('POST', '/api/create-order', body);
    assert.equal(status, 400, JSON.stringify(body));
    assert.match(json.error, message);
  }
  assert.equal(savedOrders.length, 0);
  assert.equal(sentEmails.length, 0);
});

test('honeypot preenchido: responde como sucesso mas não guarda nem envia', async () => {
  const { status, json } = await request('POST', '/api/create-order', { items: [{ id: 'vaso-lua' }], customer, website: 'spam.example' });
  assert.equal(status, 200);
  assert.match(json.reference, /^PL-/);
  assert.equal(savedOrders.length, 0);
  assert.equal(sentEmails.length, 0);
});

test('mais de 8 tentativas do mesmo IP em 15 minutos dá 429', async () => {
  const statuses = [];
  for (let i = 0; i < 9; i++) {
    statuses.push((await request('POST', '/api/create-order', { items: [] }, { ip: '203.0.113.9' })).status);
  }
  assert.deepEqual(statuses, [400, 400, 400, 400, 400, 400, 400, 400, 429]);
});

test('falha no email não impede a encomenda (e fica registada nos logs)', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  mailer.fail = true;
  try {
    const { status, json } = await request('POST', '/api/create-order', { items: [{ id: 'vaso-lua' }], customer });
    assert.equal(status, 200);
    assert.match(json.reference, /^PL-/);
  } finally {
    mailer.fail = false;
  }
  assert.equal(savedOrders.length, 1);
  assert.equal(sentEmails.length, 0);
  assert.equal(logged.mock.callCount(), 2, 'uma linha de erro por cada email');
});

test('GET /api/version e /api/config', async () => {
  const version = await request('GET', '/api/version');
  assert.equal(version.json.version, require('../package.json').version);
  assert.match(version.json.commit, /^(local|[0-9a-f]{7})$/);
  assert.deepEqual((await request('GET', '/api/config')).json, { newCheckout: false });
});

test('páginas e ficheiros públicos', async () => {
  for (const url of ['/', '/checkout.html', '/product.html', '/privacy.html', '/robots.txt', '/sitemap.xml']) {
    assert.equal((await request('GET', url)).status, 200, url);
  }
  assert.equal((await request('GET', '/.env')).status, 404, 'o .env nunca pode ser servido');
});
