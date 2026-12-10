// Starts the app with fake Airtable data and a fake mailer: tests never touch the real
// Airtable base, never send emails and never need the network.
const path = require('node:path');

// Must be set before anything requires src/config (dotenv does not override existing values).
Object.assign(process.env, {
  AIRTABLE_BASE_ID: 'appTEST',
  AIRTABLE_TOKEN: 'test-token',
  AIRTABLE_PRODUCTS_TABLE: 'Produtos',
  AIRTABLE_CUSTOM_TABLE: 'Personalizacao',
  AIRTABLE_ORDERS_TABLE: 'Encomendas',
  AIRTABLE_SIZES_TABLE: 'Tamanhos',
  AIRTABLE_QUOTAS_TABLE: 'Escaloes',
  BANK_IBAN: 'PT50 0000 0000 0000 0000 0000 0',
  BANK_HOLDER: 'Pó de Lua',
  GMAIL_USER: 'loja@exemplo.pt',
  GMAIL_APP_PASSWORD: 'x',
  NEW_CHECKOUT: process.env.NEW_CHECKOUT || 'false',
});

const tables = {
  Produtos: [
    { id: 'rec1', createdTime: '2026-10-01T00:00:00.000Z', fields: {
      name: 'Vaso Lua', categories: ['decoracao'], price: 25, size: 'M', description: 'Vaso', active: 1,
      colors: '#ffffff, #000000',
      images: [
        { id: 'att1', url: 'https://airtable.test/att1.jpg', thumbnails: { large: { url: 'https://airtable.test/att1-large.jpg' } } },
        { id: 'att2', url: 'https://airtable.test/att2.jpg' },
      ],
    } },
    { id: 'rec2', createdTime: '2026-10-02T00:00:00.000Z', fields: {
      name: 'Caneca Nome', categories: ['bebe'], price: 15, size: 'S', description: 'Caneca', active: 1,
    } },
  ],
  Personalizacao: [
    { id: 'rec3', fields: { product: 'Caneca Nome', label: 'Nome', type: 'Texto', limit: 8, price_per_char: 1, included_chars: 3, order: 1 } },
  ],
  Tamanhos: [
    { id: 'rec4', fields: { size: 'S', units: 1 } },
    { id: 'rec5', fields: { size: 'M', units: 4 } },
  ],
  Escaloes: [
    { id: 'rec6', fields: { min_units: 0, max_units: 4, price: 4.5 } },
    { id: 'rec7', fields: { min_units: 5, max_units: 12, price: 7 } },
    { id: 'rec8', fields: { min_units: 13, max_units: 40, price: 10 } },
  ],
};

const savedOrders = [];
const sentEmails = [];
// Set mailer.fail = true to make the next emails throw, like an SMTP outage.
const mailer = { fail: false };
const realFetch = global.fetch;

global.fetch = async (input, options = {}) => {
  const url = new URL(String(input));
  if (url.hostname === 'api.airtable.com') {
    const table = decodeURIComponent(url.pathname.split('/').pop());
    if ((options.method || 'GET') === 'POST') {
      const body = JSON.parse(options.body);
      savedOrders.push(body.fields);
      return Response.json({ id: `recOrder${savedOrders.length}`, fields: body.fields });
    }
    if (!tables[table]) return new Response('not found', { status: 404 });
    return Response.json({ records: tables[table] });
  }
  if (url.hostname === 'airtable.test') {
    return new Response(Buffer.from('fake-image'), { headers: { 'content-type': 'image/jpeg' } });
  }
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return realFetch(input, options);
  throw new Error(`Unexpected network call in tests: ${url}`);
};

// Fake mailer, registered before the routes load it.
const mailerPath = require.resolve(path.join(__dirname, '../../src/services/mailer'));
require.cache[mailerPath] = {
  id: mailerPath, filename: mailerPath, loaded: true,
  exports: {
    sendOrderConfirmationEmail: async (order) => {
      if (mailer.fail) throw new Error('SMTP em baixo');
      sentEmails.push({ to: 'customer', order });
    },
    sendShopNotificationEmail: async (order) => {
      if (mailer.fail) throw new Error('SMTP em baixo');
      sentEmails.push({ to: 'shop', order });
    },
  },
};

const app = require('../../src/app');

let ipCounter = 0;
async function startServer() {
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  // Each request gets its own IP unless one is given, so the order rate limit doesn't interfere.
  const request = async (method, url, body, { ip } = {}) => {
    const res = await realFetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip || `10.0.0.${++ipCounter}` },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text, headers: res.headers };
  };
  return { server, request };
}

module.exports = { startServer, savedOrders, sentEmails, mailer, tables };
