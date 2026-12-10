const nodemailer = require('nodemailer');
const { gmail, bank } = require('../config');
const { buildOrderConfirmationEmail, buildShopNotificationEmail } = require('../email/templates');

const transport = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: gmail.user, pass: gmail.appPassword },
});

// Email to the customer with the payment details.
async function sendOrderConfirmationEmail(order) {
  const { subject, html, text } = buildOrderConfirmationEmail(order, bank);

  await transport.sendMail({
    from: `"Pó de Lua" <${gmail.user}>`,
    to: order.customer.email,
    subject,
    html,
    text,
  });
}

// Separate notice to the shop.
// Reply-To is the customer, so answering it writes straight to them.
async function sendShopNotificationEmail(order) {
  const { subject, html, text } = buildShopNotificationEmail(order);

  await transport.sendMail({
    from: `"Pó de Lua — Loja" <${gmail.user}>`,
    to: gmail.user,
    replyTo: order.customer.email,
    subject,
    html,
    text,
  });
}

module.exports = { sendOrderConfirmationEmail, sendShopNotificationEmail };
