const test = require('node:test');
const assert = require('node:assert/strict');
const { rateLimit } = require('../src/middleware/rateLimit');

function call(mw, ip) {
  let status = 200;
  let passed = false;
  const req = { headers: { 'x-forwarded-for': ip }, socket: {} };
  const res = { set() {}, status(s) { status = s; return this; }, json() { return this; } };
  mw(req, res, () => { passed = true; });
  return passed ? 200 : status;
}

test('bloqueia depois do limite e conta cada IP à parte', () => {
  const mw = rateLimit({ windowMs: 60_000, max: 2, message: 'calma' });
  assert.equal(call(mw, '1.1.1.1'), 200);
  assert.equal(call(mw, '1.1.1.1'), 200);
  assert.equal(call(mw, '1.1.1.1'), 429);
  assert.equal(call(mw, '2.2.2.2'), 200);
});

test('usa o primeiro IP do x-forwarded-for', () => {
  const mw = rateLimit({ windowMs: 60_000, max: 1, message: 'calma' });
  assert.equal(call(mw, '3.3.3.3, 10.0.0.1'), 200);
  assert.equal(call(mw, '3.3.3.3, 10.0.0.2'), 429);
});

test('o limite reinicia quando a janela passa', async () => {
  const mw = rateLimit({ windowMs: 50, max: 1, message: 'calma' });
  assert.equal(call(mw, '4.4.4.4'), 200);
  assert.equal(call(mw, '4.4.4.4'), 429);
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(call(mw, '4.4.4.4'), 200);
});
