// Same API with NEW_CHECKOUT=true (each test file runs in its own process).
process.env.NEW_CHECKOUT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('./helpers/setup');

let server;
let request;
test.before(async () => ({ server, request } = await startServer()));
test.after(() => server.close());

test('/api/config indica o checkout novo', async () => {
  assert.deepEqual((await request('GET', '/api/config')).json, { newCheckout: true });
});

test('create-order devolve os dados de pagamento para o ecrã de confirmação', async () => {
  const { status, json } = await request('POST', '/api/create-order', {
    items: [{ id: 'vaso-lua', qty: 1 }],
    customer: { name: 'Ana', email: 'ana@exemplo.pt', street: 'Rua 1', postalCode: '2800-100', city: 'Almada' },
  });
  assert.equal(status, 200);
  assert.deepEqual(json.payment, { method: 'transfer', iban: 'PT50 0000 0000 0000 0000 0000 0', holder: 'Pó de Lua' });
  assert.equal(json.total, 29.5);
});
