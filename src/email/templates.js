// Email templates for Pó de Lua order confirmations.

function eur(n) {
    return n.toFixed(2).replace('.', ',') + ' €';
}

// Customer-provided text must never be interpreted as HTML.
function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function orderItemsHtml(items) {
    return items
        .map(
            (it) => `
    <tr>
      <td style="padding:6px 10px; border-bottom:1px solid #e6dcc8;">${it.qty}× ${esc(it.name)}${
                it.color ? ` <span style="color:#756a5f;">(cor ${esc(it.color)})</span>` : ''
            }</td>
      <td style="padding:6px 10px; border-bottom:1px solid #e6dcc8; text-align:right;">${eur(it.price * it.qty)}</td>
    </tr>`
        )
        .join('');
}

// Builds the subject + html + text body for an order confirmation email.
// `order` shape: { reference, items, subtotal, shipping, total, customer }
// `bankDetails` shape: { iban, holder }
function buildOrderConfirmationEmail(order, bankDetails) {
    const subject = `A tua encomenda ${order.reference} — Pó de Lua`;

    const html = `
    <div style="font-family:Arial,sans-serif; color:#2a2521; max-width:520px; margin:0 auto;">
      <h2 style="font-family:Georgia,serif;">Pó de Lua 🌙</h2>
      <p>Olá ${esc(order.customer.name)},</p>
      <p>Obrigado pela tua encomenda! Falta só o pagamento por transferência bancária para a confirmarmos:</p>
      <table style="background:#f7f2ea; border-radius:10px; width:100%; border-collapse:collapse; margin:16px 0;">
        <tr><td style="padding:8px 14px;"><strong>IBAN</strong></td><td style="padding:8px 14px;">${esc(bankDetails.iban)}</td></tr>
        <tr><td style="padding:8px 14px;"><strong>Titular</strong></td><td style="padding:8px 14px;">${esc(bankDetails.holder)}</td></tr>
        <tr><td style="padding:8px 14px;"><strong>Referência</strong></td><td style="padding:8px 14px;"><strong>${order.reference}</strong></td></tr>
        <tr><td style="padding:8px 14px;"><strong>Valor a pagar</strong></td><td style="padding:8px 14px;"><strong>${eur(order.total)}</strong></td></tr>
      </table>
      <p style="font-size:0.85rem; color:#756a5f;">Importante: usa <strong>${order.reference}</strong> como descritivo da transferência, para identificarmos o teu pagamento.</p>
      <h3 style="margin-top:28px;">Resumo</h3>
      <table style="width:100%; border-collapse:collapse;">${orderItemsHtml(order.items)}</table>
      <p style="margin-top:16px;">Subtotal: ${eur(order.subtotal)}<br>Envio: ${eur(order.shipping)}<br><strong>Total: ${eur(order.total)}</strong></p>
      <p style="margin-top:20px;">Assim que confirmarmos o pagamento, preparamos o envio para:<br>${esc(order.customer.address).replace(/\n/g, '<br>')}</p>
      <p>Qualquer dúvida, responde a este email.</p>
      <p>Com carinho,<br>Pó de Lua</p>
    </div>
  `;

    const text = `Encomenda ${order.reference}

IBAN: ${bankDetails.iban}
Titular: ${bankDetails.holder}
Referência: ${order.reference}
Valor: ${eur(order.total)}

Usa a referência como descritivo da transferência.`;

    return { subject, html, text };
}

// Internal notice for the shop: who ordered, what, and where to send it.
function buildShopNotificationEmail(order) {
    const c = order.customer;
    const subject = `Nova encomenda ${order.reference} — ${eur(order.total)}`;

    const customLines = (it) =>
        it.customValues && it.customValues.length
            ? `<br><span style="color:#756a5f;">${it.customValues.map((cv) => `${esc(cv.label)}: ${esc(cv.value)}`).join(' · ')}</span>`
            : '';

    const itemsRows = order.items
        .map(
            (it) => `
    <tr>
      <td style="padding:6px 10px; border-bottom:1px solid #e6dcc8;">${it.qty}× ${esc(it.name)}${
                it.color ? ` <span style="color:#756a5f;">(cor ${esc(it.color)})</span>` : ''
            }${customLines(it)}</td>
      <td style="padding:6px 10px; border-bottom:1px solid #e6dcc8; text-align:right;">${eur(it.price * it.qty)}</td>
    </tr>`
        )
        .join('');

    const html = `
    <div style="font-family:Arial,sans-serif; color:#2a2521; max-width:520px; margin:0 auto;">
      <h2 style="font-family:Georgia,serif;">Nova encomenda ${order.reference}</h2>
      <p>Estado: <strong>a aguardar pagamento</strong> (${eur(order.total)} por transferência, descritivo ${order.reference}).</p>
      <h3>Cliente</h3>
      <p>
        ${esc(c.name)}<br>
        <a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br>
        ${c.phone ? `${esc(c.phone)}<br>` : ''}
        ${esc(c.address).replace(/\n/g, '<br>')}
      </p>
      <h3>Peças</h3>
      <table style="width:100%; border-collapse:collapse;">${itemsRows}</table>
      <p style="margin-top:16px;">Subtotal: ${eur(order.subtotal)}<br>Envio: ${eur(order.shipping)}<br><strong>Total: ${eur(order.total)}</strong></p>
      <p style="font-size:0.85rem; color:#756a5f;">Responder a este email escreve diretamente ao cliente.</p>
    </div>
  `;

    const text = `Nova encomenda ${order.reference} — ${eur(order.total)}

Cliente: ${c.name}
Email: ${c.email}
Telefone: ${c.phone || '—'}
Morada: ${c.address}

${order.items.map((it) => `${it.qty}x ${it.name}${it.color ? ` (cor ${it.color})` : ''} — ${eur(it.price * it.qty)}`).join('\n')}

Subtotal: ${eur(order.subtotal)}
Envio: ${eur(order.shipping)}
Total: ${eur(order.total)}`;

    return { subject, html, text };
}

module.exports = { buildOrderConfirmationEmail, buildShopNotificationEmail };