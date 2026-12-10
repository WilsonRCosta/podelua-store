const API_TIMEOUT_MS = 15000;

// fetch with a timeout and a readable error when the server answers with something that isn't JSON
// (e.g. an HTML error page from the host).
async function requestJson(
    url,
    options = {},
    fallbackError = 'Ocorreu um erro. Tenta novamente.',
    { timeoutMs = API_TIMEOUT_MS, networkError = 'Sem ligação ao servidor. Verifica a tua internet e tenta novamente.' } = {},
) {
    let response;
    try {
        response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
        throw new Error(networkError);
    }

    let data;
    try {
        data = await response.json();
    } catch (e) {
        data = null;
    }

    if (!response.ok) {
        throw new Error((data && data.error) || `${fallbackError} (${response.status})`);
    }
    if (data === null) {
        throw new Error(fallbackError);
    }
    return data;
}

async function getProducts() {
    return requestJson('/api/products', {}, 'Não foi possível carregar os produtos.');
}

async function getCheckoutConfig() {
    return requestJson('/api/config');
}

async function createOrder(payload) {
    return requestJson(
        '/api/create-order',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        },
        'Não foi possível confirmar a encomenda.',
        {
            // The order may already be saved when the connection drops, so warn before a retry creates a duplicate.
            timeoutMs: 30000,
            networkError: 'A ligação falhou. Antes de tentares de novo, vê se recebeste o email da encomenda.',
        },
    );
}

async function fetchShippingQuote(items) {
    return requestJson(
        '/api/shipping-quote',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items }),
        },
        'Não foi possível calcular o envio.',
    );
}
