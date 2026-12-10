const test = require('node:test');
const assert = require('node:assert/strict');
const { linePrice, minPrice, isValidName, countChars, hasVariablePrice } = require('../public/js/pricing');

// A name field: 3 letters included, then 0.50 € per extra letter.
const nameField = { label: 'Nome', type: 'text', limit: 10, pricePerChar: 0.5, includedChars: 3 };
const product = { price: 20, customFields: [nameField] };

test('preço base sem personalização', () => {
  assert.equal(linePrice({ price: 12.5, customFields: [] }, []), 12.5);
});

test('letras incluídas não pagam extra', () => {
  assert.equal(linePrice(product, [{ label: 'Nome', value: 'Ana' }]), 20);
});

test('cada letra acima das incluídas soma o preço por letra', () => {
  assert.equal(linePrice(product, [{ label: 'Nome', value: 'Beatriz' }]), 22); // 7 letras: 4 extra x 0,50
});

test('letras acentuadas contam como uma letra', () => {
  assert.equal(countChars('João'), 4);
  assert.equal(linePrice(product, [{ label: 'Nome', value: 'Inês' }]), 20.5);
});

test('preço arredondado ao cêntimo', () => {
  const p = { price: 10.1, customFields: [{ ...nameField, pricePerChar: 0.33, includedChars: 0 }] };
  assert.equal(linePrice(p, [{ label: 'Nome', value: 'abc' }]), 11.09);
});

test('"desde" usa o nome mais curto possível', () => {
  assert.equal(minPrice(product), 20);
  assert.equal(minPrice({ price: 5, customFields: [{ ...nameField, includedChars: 0 }] }), 5.5);
  assert.equal(hasVariablePrice(product), true);
  assert.equal(hasVariablePrice({ price: 5, customFields: [] }), false);
});

test('nomes só com letras', () => {
  assert.equal(isValidName('Matilde'), true);
  assert.equal(isValidName('Inês'), true);
  assert.equal(isValidName('Ana Rita'), false);
  assert.equal(isValidName('Ana1'), false);
  assert.equal(isValidName(''), false);
});
