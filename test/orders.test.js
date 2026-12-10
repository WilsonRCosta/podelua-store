const test = require('node:test');
const assert = require('node:assert/strict');
const {
  OrderValidationError,
  parseCustomer,
  resolveOrderItems,
  resolveShippingItems,
  subtotalOf,
  generateReference,
} = require('../src/services/orders');

const base = { name: 'Ana', email: 'ana@exemplo.pt' };

test('morada separada é juntada numa linha', () => {
  const c = parseCustomer({ ...base, street: 'Rua da Lua 1', postalCode: '2800-100', city: 'Almada' });
  assert.equal(c.address, 'Rua da Lua 1, 2800-100 Almada');
});

test('morada numa só linha (checkout antigo) continua aceite', () => {
  assert.equal(parseCustomer({ ...base, address: 'Rua X, 1000-001 Lisboa' }).address, 'Rua X, 1000-001 Lisboa');
});

test('código postal tem de ser 0000-000', () => {
  for (const postalCode of ['2800100', '280-100', '2800-10', 'ABCD-EFG']) {
    assert.throws(
      () => parseCustomer({ ...base, street: 'Rua', postalCode, city: 'Almada' }),
      OrderValidationError,
      postalCode,
    );
  }
});

test('faltar rua ou localidade dá erro', () => {
  assert.throws(() => parseCustomer({ ...base, postalCode: '2800-100', city: 'Almada' }), /morada/);
  assert.throws(() => parseCustomer({ ...base, street: 'Rua', postalCode: '2800-100' }), /morada/);
});

test('nome, email e morada são obrigatórios; email tem de ser válido', () => {
  assert.throws(() => parseCustomer({ email: 'a@b.pt', address: 'X' }), OrderValidationError);
  assert.throws(() => parseCustomer({ ...base, email: 'nao-e-email', address: 'X' }), /email/);
  assert.throws(() => parseCustomer(undefined), OrderValidationError);
});

test('espaços à volta são removidos', () => {
  const c = parseCustomer({ name: '  Ana ', email: ' ana@exemplo.pt ', address: ' Rua X ' });
  assert.deepEqual([c.name, c.email, c.address], ['Ana', 'ana@exemplo.pt', 'Rua X']);
});

// ---- order items ----
const products = new Map([
  ['vaso', { id: 'vaso', name: 'Vaso', price: 25, size: 'M', images: [{ color: '#fff' }, { color: '#000' }], customFields: [] }],
  ['caneca', {
    id: 'caneca', name: 'Caneca', price: 15, size: 'S', images: [],
    customFields: [
      { label: 'Nome', type: 'text', limit: 8, pricePerChar: 1, includedChars: 3 },
      { label: 'Embrulho', type: 'boolean', limit: 1, pricePerChar: 0, includedChars: 0 },
    ],
  }],
]);

test('preço vem do servidor, não do cliente', () => {
  const [item] = resolveOrderItems([{ id: 'vaso', qty: 1, price: 0.01 }], products);
  assert.equal(item.price, 25);
});

test('quantidade fica entre 1 e 3', () => {
  const qty = (raw) => resolveOrderItems([{ id: 'vaso', qty: raw }], products)[0].qty;
  assert.equal(qty(10), 3);
  assert.equal(qty(0), 1);
  assert.equal(qty('abc'), 1);
  assert.equal(qty(2), 2);
});

test('produtos desconhecidos são ignorados', () => {
  assert.equal(resolveOrderItems([{ id: 'nao-existe', qty: 1 }], products).length, 0);
});

test('só aceita cores que o produto tem', () => {
  assert.equal(resolveOrderItems([{ id: 'vaso', color: '#000' }], products)[0].color, '#000');
  assert.equal(resolveOrderItems([{ id: 'vaso', color: 'red' }], products)[0].color, null);
});

test('personalização válida soma o preço por letra', () => {
  const [item] = resolveOrderItems([{
    id: 'caneca', qty: 1,
    customValues: [{ label: 'Nome', value: 'Matilde' }, { label: 'Embrulho', value: 'Sim' }],
  }], products);
  assert.equal(item.price, 19); // 15 + 4 letras extra
  assert.deepEqual(item.customValues.map((v) => v.value), ['Matilde', 'Sim']);
});

test('personalização inválida é recusada', () => {
  const tryValues = (customValues) => () => resolveOrderItems([{ id: 'caneca', customValues }], products);
  assert.throws(tryValues([]), OrderValidationError); // campos em falta
  assert.throws(tryValues([{ label: 'Nome', value: 'Ana Rita' }, { label: 'Embrulho', value: 'Sim' }]), OrderValidationError);
  assert.throws(tryValues([{ label: 'Nome', value: 'Maximiliana' }, { label: 'Embrulho', value: 'Sim' }]), OrderValidationError); // > 8 letras
  assert.throws(tryValues([{ label: 'Nome', value: 'Ana' }, { label: 'Embrulho', value: 'talvez' }]), OrderValidationError);
});

test('subtotal e itens de envio', () => {
  const items = resolveOrderItems([{ id: 'vaso', qty: 2 }, { id: 'caneca', qty: 1, customValues: [{ label: 'Nome', value: 'Ana' }, { label: 'Embrulho', value: 'Não' }] }], products);
  assert.equal(subtotalOf(items), 65);
  assert.deepEqual(resolveShippingItems([{ id: 'vaso', qty: 2 }, { id: 'x', qty: 1 }], products), [{ size: 'M', qty: 2 }]);
});

test('referência tem o formato PL-000000', () => {
  assert.match(generateReference(), /^PL-\d{6}$/);
});
