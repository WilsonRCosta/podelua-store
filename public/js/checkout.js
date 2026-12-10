(function () {
    'use strict';

    let PRODUCTS = [];
    // NEW_CHECKOUT=true on the server: payment notice before confirming + IBAN on the confirmation screen.
    let NEW_CHECKOUT = false;
    let shippingOk = false;

    document.addEventListener('DOMContentLoaded', () => {
        loadSiteChrome();
    });

    document.addEventListener('chrome:ready', async () => {
        const configPromise = getCheckoutConfig().catch(() => ({ newCheckout: false }));
        try {
            PRODUCTS = await getProducts();
        } catch (e) {
            document.getElementById('checkoutSummary').innerHTML = '<p>Não foi possível carregar o carrinho.</p>';
            return;
        }
        NEW_CHECKOUT = Boolean((await configPromise).newCheckout);
        initPostalCodeFormat();
        // Payment notice only with the new checkout (NEW_CHECKOUT=true on the server).
        if (NEW_CHECKOUT) document.getElementById('paymentNote').hidden = false;
        initCartDrawer(PRODUCTS);
        await renderSummary();
    });

    // Formats "1234567" as "1234-567" while typing.
    function initPostalCodeFormat() {
        const input = document.getElementById('checkoutForm').postalCode;
        input.addEventListener('input', (e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 7);
            e.target.value = digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
        });
    }

    function getCartEntries() {
        return Object.entries(cart).filter(([, line]) => line.qty > 0);
    }

    function setSubmitEnabled(enabled) {
        document.getElementById('submitOrderBtn').disabled = !enabled;
    }

    async function renderSummary() {
        const summaryEl = document.getElementById('checkoutSummary');
        const entries = getCartEntries();

        if (entries.length === 0) {
            summaryEl.innerHTML = '<p>O teu carrinho está vazio.</p>';
            document.getElementById('checkoutForm').style.display = 'none';
            return;
        }
        document.getElementById('checkoutForm').style.display = '';

        let subtotal = 0;
        const itemsHtml = entries
            .map(([, line]) => {
                const p = PRODUCTS.find((x) => x.id === line.id);
                if (!p) return '';
                const unitPrice = linePrice(p, line.customValues);
                subtotal += unitPrice * line.qty;
                return `
        <div class="summary-line">
          <span>${line.qty}× ${p.name}${line.color ? ` <span class="summary-color" style="background:${line.color}"></span>` : ''}</span>
          <span>${formatPrice(unitPrice * line.qty)}</span>
        </div>`;
            })
            .join('');

        summaryEl.innerHTML =
            itemsHtml +
            `<div class="summary-line"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>` +
            `<div class="summary-line"><span>Envio</span><span id="summaryShipping">A calcular…</span></div>` +
            `<div class="summary-line summary-total"><span>Total</span><span id="summaryTotal">—</span></div>`;

        shippingOk = false;
        setSubmitEnabled(false);
        try {
            const items = entries.map(([, line]) => ({ id: line.id, qty: line.qty }));
            const { shippingCost } = await fetchShippingQuote(items);
            document.getElementById('summaryShipping').textContent = formatPrice(shippingCost);
            document.getElementById('summaryTotal').textContent = formatPrice(subtotal + shippingCost);
            shippingOk = true;
            setSubmitEnabled(true);
        } catch (e) {
            // Without the shipping cost the customer can't see the total, so don't let them confirm yet.
            const shippingEl = document.getElementById('summaryShipping');
            shippingEl.innerHTML = 'Erro ao calcular · <a href="#" id="retryShipping">tentar de novo</a>';
            document.getElementById('retryShipping').addEventListener('click', (ev) => {
                ev.preventDefault();
                renderSummary();
            });
        }
    }

    window.onCartChanged = renderSummary;

    function readCustomer(form) {
        return {
            name: form.name.value.trim(),
            email: form.email.value.trim(),
            phone: form.phone.value.trim(),
            street: form.street.value.trim(),
            postalCode: form.postalCode.value.trim(),
            city: form.city.value.trim(),
        };
    }

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function confirmationHtml(data) {
        if (!NEW_CHECKOUT || !data.payment) {
            return `
        <h2>Encomenda confirmada 🌙</h2>
        <p>Referência <strong>${data.reference}</strong> — enviámos os detalhes de pagamento para o teu email.</p>
        <a href="/" class="btn btn-primary">Voltar à loja</a>
      `;
        }
        const { iban, holder } = data.payment;
        return `
        <h2>Encomenda registada</h2>
        <p>Falta só o pagamento por transferência bancária. Enviámos também estes dados para o teu email.</p>
        <div class="payment-details">
          <div class="summary-line"><span>IBAN</span><span><strong>${escapeHtml(iban)}</strong> <button type="button" class="copy-btn" data-copy="${escapeHtml(iban)}">Copiar</button></span></div>
          <div class="summary-line"><span>Titular</span><span>${escapeHtml(holder)}</span></div>
          <div class="summary-line"><span>Descritivo</span><span><strong>${escapeHtml(data.reference)}</strong> <button type="button" class="copy-btn" data-copy="${escapeHtml(data.reference)}">Copiar</button></span></div>
          <div class="summary-line summary-total"><span>Valor a pagar</span><span>${formatPrice(data.total)}</span></div>
        </div>
        <p>Usa a referência como descritivo da transferência. Preparamos a tua peça assim que o pagamento for confirmado.</p>
        <p class="payment-help">Não encontras o email? Vê a pasta de spam ou escreve-nos para <a href="mailto:po.de.lua.pt@gmail.com">po.de.lua.pt@gmail.com</a>.</p>
        <a href="/" class="btn btn-primary">Voltar à loja</a>
      `;
    }

    document.getElementById('checkoutConfirmation').addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-copy]');
        if (!btn) return;
        try {
            await navigator.clipboard.writeText(btn.dataset.copy);
            showToast('Copiado');
        } catch {
            showToast('Não foi possível copiar');
        }
    });

    document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const submitBtn = document.getElementById('submitOrderBtn');

        const entries = getCartEntries();
        if (entries.length === 0) return;
        if (!shippingOk) {
            showToast('Ainda não conseguimos calcular o envio. Tenta de novo.');
            return;
        }

        const items = entries.map(([, line]) => ({
            id: line.id,
            qty: line.qty,
            color: line.color || null,
            customValues: line.customValues || [],
        }));

        const customer = readCustomer(form);

        submitBtn.disabled = true;
        submitBtn.textContent = 'A confirmar…';

        try {
            const data = await createOrder({ items, customer, website: form.website.value });
            // Order placed — clear the cart and show confirmation
            cart = {};
            saveCart(cart);
            if (typeof renderCart === 'function') renderCart();

            document.querySelector('.checkout-grid').style.display = 'none';
            document.querySelector('.checkout-title').style.display = 'none';
            const confirmEl = document.getElementById('checkoutConfirmation');
            confirmEl.style.display = 'block';
            confirmEl.innerHTML = confirmationHtml(data);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            showToast(err.message || 'Não foi possível confirmar a encomenda.');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Confirmar encomenda';
        }
    });
})();
