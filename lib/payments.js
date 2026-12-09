// Payment methods. COD works out of the box. Online payment is wired for Paymob (Egypt)
// but stays disabled until real merchant keys are entered in the dashboard.
import crypto from 'node:crypto';

export const PROVIDERS = [
  {
    id: 'paymob',
    name: 'Paymob',
    docs: 'https://docs.paymob.com',
    fields: ['apiKey', 'publicKey', 'integrationId', 'iframeId', 'hmacSecret'],
  },
  { id: 'fawry', name: 'Fawry', docs: 'https://developer.fawrystaging.com', fields: ['merchantCode', 'securityKey'] },
];

export function onlineStatus(settings) {
  const p = settings.payment || {};
  const missing = [];
  if (!p.apiKey) missing.push('apiKey');
  if (!p.integrationId) missing.push('integrationId');
  if (!p.iframeId) missing.push('iframeId');
  const provider = PROVIDERS.find((x) => x.id === p.provider) || PROVIDERS[0];
  const ready = missing.length === 0 && provider.id === 'paymob';
  return {
    enabled: Boolean(settings.onlinePaymentsEnabled),
    provider: provider.id,
    providerName: provider.name,
    ready,
    live: Boolean(settings.onlinePaymentsEnabled) && ready,
    missing,
    reason: provider.id !== 'paymob'
      ? 'provider_not_implemented'
      : missing.length ? 'missing_keys' : null,
  };
}

export function methods(settings) {
  const online = onlineStatus(settings);
  return [
    {
      id: 'cod',
      enabled: settings.codEnabled !== false,
      labelKey: 'checkout.cod',
      descKey: 'checkout.codDesc',
    },
    {
      id: 'online',
      enabled: online.live,
      labelKey: 'checkout.online',
      descKey: online.live ? 'checkout.onlineDesc' : 'checkout.onlineOff',
    },
  ];
}

async function paymobToken(apiKey) {
  const r = await fetch('https://accept.paymob.com/api/auth/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) throw new Error(`Paymob auth failed: ${j.message || r.status}`);
  return j.token;
}

// Creates a Paymob payment link for an order. Returns { ok, url } or { ok:false, reason }.
// Requires real keys; untested against a live account until NOXXO has one.
export async function createOnlineCheckout(settings, order) {
  const s = onlineStatus(settings);
  if (!s.live) return { ok: false, reason: s.reason || 'not_connected' };
  const p = settings.payment;
  const cents = Math.round(Number(order.total) * 100);
  try {
    const authToken = await paymobToken(p.apiKey);
    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        delivery_needed: 'false',
        amount_cents: cents,
        currency: 'EGP',
        merchant_order_id: order.number,
        items: order.items.map((it) => ({
          name: `${it.code} ${it.size}`,
          amount_cents: Math.round(Number(it.price) * 100),
          quantity: it.qty,
        })),
      }),
    });
    const orderJson = await orderRes.json().catch(() => ({}));
    if (!orderJson.id) throw new Error('Paymob order creation failed');
    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        amount_cents: cents,
        expiration: 3600,
        order_id: orderJson.id,
        currency: 'EGP',
        integration_id: Number(p.integrationId),
        billing_data: {
          first_name: order.customer.name.split(' ')[0] || 'NOXXO',
          last_name: order.customer.name.split(' ').slice(1).join(' ') || 'Customer',
          phone_number: order.customer.phone,
          email: order.customer.email || 'orders@noxxo.example',
          street: order.customer.address,
          city: order.customer.city,
          state: order.customer.gov,
          country: 'EG',
        },
      }),
    });
    const keyJson = await keyRes.json().catch(() => ({}));
    if (!keyJson.token) throw new Error('Paymob payment key failed');
    return { ok: true, url: `https://accept.paymob.com/api/acceptance/iframes/${p.iframeId}?payment_token=${keyJson.token}` };
  } catch (err) {
    console.error('[payments] online checkout failed:', err.message);
    return { ok: false, reason: 'gateway_error', error: err.message };
  }
}

// Paymob callback HMAC check (documented field order).
export function verifyPaymobHmac(obj, hmacSecret) {
  if (!hmacSecret) return false;
  const src = obj.source_data || {};
  const ord = obj.order || {};
  const parts = [
    obj.amount_cents, obj.created_at, obj.currency, obj.error_occured, obj.has_parent_transaction,
    obj.id, obj.integration_id, obj.is_3d_secure, obj.is_auth, obj.is_capture, obj.is_refunded,
    obj.is_standalone_payment, obj.is_voided, ord.id, obj.owner, obj.pending,
    src.pan, src.sub_type, src.type, obj.success,
  ].map((v) => String(v ?? ''));
  const expected = crypto.createHmac('sha512', hmacSecret).update(parts.join('')).digest('hex');
  const got = String(obj.hmac || '').toLowerCase();
  if (got.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}
