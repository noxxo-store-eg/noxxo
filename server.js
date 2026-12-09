// NOXXO store — HTTP server. Zero dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as store from './lib/store.js';
import * as pages from './lib/pages.js';
import * as admin from './lib/admin.js';
import * as cartlib from './lib/cart.js';
import * as shipping from './lib/shipping.js';
import * as pricing from './lib/pricing.js';
import { onlineStatus, methods as payMethods, createOnlineCheckout } from './lib/payments.js';
import { dispatch as notify, config as notifyConfig, sendMail, sendWebhook, buildMessage } from './lib/notifications.js';
import { t } from './lib/i18n.js';
import {
  esc, money, parseCookies, cookie, readBody, parseForm, readJson, sign, unsign, hmac,
  pbkdf2, pbkdf2Check, rid, isValidEgyptPhone, isValidEmail, normalizePhone, int, clamp, qs,
} from './lib/util.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || process.env.NOXXO_PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ENV_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
// Uploaded product photos live on the persistent disk in production (NOXXO_UPLOAD_DIR),
// so they survive deploys and restarts on hosts with an ephemeral filesystem.
const UPLOAD_DIR = process.env.NOXXO_UPLOAD_DIR || path.join(PUBLIC_DIR, 'uploads');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.pdf': 'application/pdf',
};

// ---------------------------------------------------------------- helpers
const db = () => store.load();

function baseCtx(req, res, url) {
  const lang = req.cookies.nx_lang === 'en' ? 'en' : 'ar';
  const d = db();
  const cart = cartlib.readCart(req, d.settings.sessionSecret);
  const resolved = cartlib.resolve(d, cart);
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const discRaw = req.cookies.nx_disc;
  const disc = discRaw ? unsign(d.settings.sessionSecret, discRaw) : null;
  const attrRaw = req.cookies.nx_attr;
  const attr = attrRaw ? unsign(d.settings.sessionSecret, attrRaw) : null;
  return {
    lang, db: d, settings: d.settings, cart, cartCount: resolved.count,
    path: url.pathname, query: Object.fromEntries(url.searchParams),
    discountCode: disc && typeof disc.code === 'string' ? disc.code : '',
    attribution: attr && typeof attr === 'object' ? attr : null,
    onlineStatus: onlineStatus(d.settings),
    origin: `${proto}://${req.headers.host || `localhost:${PORT}`}`,
  };
}

function send(res, status, body, headers = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
  res.writeHead(status, withCookies(res, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': buf.length,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    ...headers,
  }));
  res.end(buf);
}

// Cookies collected during a request (attribution, coupons) are merged into whatever the handler writes.
function withCookies(res, headers) {
  const pending = res._nxCookies || [];
  if (!pending.length) return headers;
  const existing = headers['Set-Cookie'];
  const arr = Array.isArray(existing) ? existing : existing ? [existing] : [];
  return { ...headers, 'Set-Cookie': [...arr, ...pending] };
}

function addCookie(res, value) {
  if (!res._nxCookies) res._nxCookies = [];
  res._nxCookies.push(value);
}

function html(res, status, body, extraHeaders = {}) {
  const s = db().settings;
  const pixel = String(s.metaPixelId || '').replace(/\D/g, '');
  const scriptSrc = pixel ? "script-src 'self' 'unsafe-inline' https://connect.facebook.net" : "script-src 'self' 'unsafe-inline'";
  const connectSrc = pixel ? '; connect-src \'self\' https://www.facebook.com https://connect.facebook.net' : '';
  const imgSrc = pixel ? 'img-src \'self\' data: https://www.facebook.com' : "img-src 'self' data:";
  send(res, status, body, {
    'Content-Security-Policy': `default-src 'self'; ${imgSrc}; style-src 'self' 'unsafe-inline'; ${scriptSrc}; font-src 'self'; form-action 'self'; frame-ancestors 'self'; base-uri 'self'${connectSrc}`,
    ...extraHeaders,
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(303, withCookies(res, { Location: location, 'Content-Length': 0, ...headers }));
  res.end();
}

function json(res, status, obj, headers = {}) {
  const buf = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, withCookies(res, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': buf.length,
    'Cache-Control': 'no-store',
    ...headers,
  }));
  res.end(buf);
}

function setCookies(res, list) {
  if (!list.length) return;
  for (const c of list) addCookie(res, c);
}

function wantsJson(req) {
  const a = String(req.headers.accept || '');
  return a.includes('application/json') || String(req.headers['x-requested-with'] || '') === 'fetch';
}

function serveFrom(res, req, baseDir, relPath) {
  let rel;
  try { rel = decodeURIComponent(relPath); } catch { return false; }
  if (rel.includes('\0')) return false;
  const filePath = path.join(baseDir, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(baseDir)) return false;
  let stat;
  try { stat = fs.statSync(filePath); } catch { return false; }
  if (!stat.isFile()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'public, max-age=604800',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') { res.end(); return true; }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return false; }
  if (rel.includes('\0')) return false;
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) return false;
  let stat;
  try { stat = fs.statSync(filePath); } catch { return false; }
  if (!stat.isFile()) return false;
  const ext = path.extname(filePath).toLowerCase();
  const etag = `"${stat.size.toString(16)}-${stat.mtimeMs.toString(16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    res.end();
    return true;
  }
  const cache = /fonts|img/.test(rel) ? 'public, max-age=604800' : 'public, max-age=60';
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': cache,
    ETag: etag,
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') { res.end(); return true; }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

// ---------------------------------------------------------------- admin auth
const loginAttempts = new Map();

function secret() { return db().settings.sessionSecret; }

function adminSession(req) {
  const raw = req.cookies.nx_admin;
  if (!raw) return null;
  const s = unsign(secret(), raw);
  if (!s || !s.sid || !s.exp || s.exp < Date.now()) return null;
  return s;
}

function csrfFor(session) { return hmac(secret(), `csrf:${session.sid}`); }

function checkCsrf(req, form) {
  const session = adminSession(req);
  if (!session) return false;
  const token = form.csrf || '';
  const expect = csrfFor(session);
  if (token.length !== expect.length) return false;
  return hmac(secret(), `csrf:${session.sid}`) === token;
}

function passwordOk(input) {
  if (ENV_ADMIN_PASSWORD) return String(input) === ENV_ADMIN_PASSWORD;
  const hash = db().settings.admin?.passwordHash;
  if (!hash) return false;
  return pbkdf2Check(input, hash);
}

function adminCtx(req, res, url, extra = {}) {
  const ctx = baseCtx(req, res, url);
  const session = adminSession(req);
  ctx.csrf = session ? csrfFor(session) : '';
  return Object.assign(ctx, extra);
}

// ---------------------------------------------------------------- order creation
function priceOrder(d, lines, govKey, discountCode) {
  const p = pricing.compute(d, d.settings, lines, { gov: govKey, code: discountCode });
  if (!p.quote || !p.quote.ok) return { error: 'gov' };
  const discount = p.couponAmount
    ? { code: p.coupon.code, amount: p.couponAmount, rule: p.coupon.rule }
    : { code: '', amount: 0 };
  const bundle = p.bundle.applied
    ? { qty: p.bundle.qty, percent: p.bundle.percent, amount: p.bundle.amount }
    : { amount: 0 };
  return { subtotal: p.subtotal, quote: p.quote, discount, bundle, total: p.total };
}

async function placeOrder(d, cart, form, lang, extra = {}) {
  const errors = {};
  const values = {
    name: String(form.name || '').trim(),
    phone: normalizePhone(form.phone || ''),
    gov: String(form.gov || '').trim(),
    city: String(form.city || '').trim(),
    address: String(form.address || '').trim(),
    notes: String(form.notes || '').trim().slice(0, 500),
  };
  const resolved = cartlib.resolve(d, cart);
  if (!resolved.lines.length) errors.cart = t(lang, 'checkout.errCart');
  if (values.name.length < 3) errors.name = t(lang, 'checkout.errName');
  if (!isValidEgyptPhone(values.phone)) errors.phone = t(lang, 'checkout.errPhone');
  if (!values.gov) errors.gov = t(lang, 'checkout.errGov');
  else if (!shipping.find(d, values.gov)) errors.gov = t(lang, 'checkout.errGov');
  if (values.city.length < 2) errors.city = t(lang, 'checkout.errCity');
  if (values.address.length < 8) errors.address = t(lang, 'checkout.errAddress');

  let paymentMethod = form.payment === 'online' ? 'online' : 'cod';
  if (paymentMethod === 'cod' && d.settings.codEnabled === false) paymentMethod = 'cod';
  const online = onlineStatus(d.settings);
  if (paymentMethod === 'online' && !online.live) paymentMethod = 'cod';

  if (Object.keys(errors).length) return { errors, values };

  const priced = priceOrder(d, resolved.lines, values.gov, form.discount);
  if (priced.error) return { errors: { gov: t(lang, 'checkout.errGov') }, values };

  // Stock check (again, right before writing)
  for (const line of resolved.lines) {
    const sizeRow = (line.product.sizes || []).find((s) => s.size === line.size);
    if (!sizeRow || Number(sizeRow.stock) < line.qty) {
      return { errors: { stock: t(lang, 'checkout.errStock', { name: line.product.name[lang] }) }, values };
    }
  }

  const number = store.nextOrderNumber(d);
  const order = {
    id: rid('o_'),
    number,
    token: rid('t_'),
    createdAt: new Date().toISOString(),
    status: 'pending',
    lang,
    items: resolved.lines.map((l) => ({
      productId: l.product.id,
      code: l.product.code,
      name: { ar: l.product.name.ar, en: l.product.name.en },
      size: l.size,
      color: l.color,
      colorName: (l.product.colors || []).find((c) => c.hex === l.color) || null,
      qty: l.qty,
      price: Number(l.product.price),
      image: l.product.images?.[0] || '',
    })),
    customer: {
      name: values.name, phone: values.phone, gov: values.gov,
      city: values.city, address: values.address, notes: values.notes,
    },
    subtotal: priced.subtotal,
    shipping: priced.quote.fee,
    shippingDays: priced.quote.days,
    discount: { code: priced.discount.code, amount: priced.discount.amount },
    bundle: priced.bundle,
    attribution: extra.attribution || null,
    total: priced.total,
    payment: { method: paymentMethod, status: 'unpaid', provider: paymentMethod === 'online' ? online.provider : 'cod' },
    timeline: [{ status: 'pending', at: new Date().toISOString(), note: '' }],
  };

  // Decrement stock
  for (const line of resolved.lines) {
    const product = d.products.find((p) => p.id === line.product.id);
    const sizeRow = product.sizes.find((s) => s.size === line.size);
    sizeRow.stock = Math.max(0, Number(sizeRow.stock) - line.qty);
    product.updatedAt = new Date().toISOString();
  }
  if (priced.discount.rule) priced.discount.rule.used = (priced.discount.rule.used || 0) + 1;

  d.orders.unshift(order);
  await store.save();

  // New-order notifications: only the channels he configured are attempted.
  try {
    const out = await notify(d.settings, order);
    if (out.results.length) {
      order.notifications = out.results;
      d.notifications = [{ at: new Date().toISOString(), order: order.number, results: out.results }, ...(d.notifications || [])].slice(0, 100);
      await store.save();
    }
  } catch (err) {
    console.error('[notify] failed:', err.message);
  }

  let paymentUrl = null;
  if (paymentMethod === 'online') {
    const pay = await createOnlineCheckout(d.settings, order);
    if (pay.ok) paymentUrl = pay.url;
    else order.payment.status = 'unpaid';
  }
  return { order, paymentUrl };
}

// ---------------------------------------------------------------- routes
const routes = [];
function route(method, pattern, handler) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; })}/?$`);
  routes.push({ method, re, keys, handler });
}

// --- storefront
route('GET', '/', (req, res, url) => html(res, 200, pages.home(baseCtx(req, res, url))));
route('GET', '/shop', (req, res, url) => html(res, 200, pages.shop(baseCtx(req, res, url))));
route('GET', '/collections', (req, res, url) => html(res, 200, pages.collections(baseCtx(req, res, url))));

route('GET', '/product/:slug', (req, res, url, params) => {
  const ctx = baseCtx(req, res, url);
  const p = ctx.db.products.find((x) => x.slug === params.slug && x.active);
  if (!p) return html(res, 404, pages.notFound(ctx));
  const error = url.searchParams.get('err') || '';
  return html(res, 200, pages.product(ctx, p, { error }));
});

route('GET', '/cart', (req, res, url) => html(res, 200, pages.cartPage(baseCtx(req, res, url))));

route('POST', '/cart/add', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const product = ctx.db.products.find((p) => p.id === form.id && p.active);
  if (!product) {
    if (wantsJson(req)) return json(res, 400, { ok: false, error: 'product' });
    return redirect(res, '/shop');
  }
  const sizes = product.sizes || [];
  const size = String(form.size || '');
  const sizeRow = sizes.find((s) => s.size === size) || (sizes.length === 1 ? sizes[0] : null);
  if (!sizeRow || Number(sizeRow.stock) <= 0) {
    if (wantsJson(req)) return json(res, 400, { ok: false, error: 'size' });
    return redirect(res, `/product/${product.slug}?err=size`);
  }
  const color = String(form.color || (product.colors?.[0]?.hex || ''));
  const qty = clamp(int(form.qty, 1), 1, Math.min(20, Number(sizeRow.stock)));
  const cart = cartlib.addLine(ctx.cart.slice(), { id: product.id, size: sizeRow.size, color, qty });
  setCookies(res, [cookie(cartlib.CART_COOKIE, cartlib.writeCart(cart, ctx.settings.sessionSecret), { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'Lax' })]);

  if (form.buy) return redirect(res, '/checkout');
  if (wantsJson(req)) {
    const resolved = cartlib.resolve(ctx.db, cart);
    return json(res, 200, { ok: true, count: resolved.count, subtotal: resolved.subtotal });
  }
  return redirect(res, '/cart?added=1');
});

route('POST', '/cart/update', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const cart = cartlib.updateLine(ctx.cart.slice(), String(form.key || ''), form.qty);
  setCookies(res, [cookie(cartlib.CART_COOKIE, cartlib.writeCart(cart, ctx.settings.sessionSecret), { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'Lax' })]);
  return redirect(res, '/cart');
});

route('POST', '/cart/remove', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const cart = cartlib.removeLine(ctx.cart.slice(), String(form.key || ''));
  setCookies(res, [cookie(cartlib.CART_COOKIE, cartlib.writeCart(cart, ctx.settings.sessionSecret), { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'Lax' })]);
  return redirect(res, '/cart');
});

route('POST', '/cart/coupon', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const raw = String(form.code || '').trim().toUpperCase();
  const clear = () => addCookie(res, cookie('nx_disc', '', { maxAge: 0, httpOnly: true, sameSite: 'Lax' }));
  if (form.remove || !raw) {
    clear();
    return redirect(res, '/cart');
  }
  const { lines } = cartlib.resolve(ctx.db, ctx.cart);
  const subtotal = lines.reduce((n, l) => n + Number(l.product.price) * l.qty, 0);
  const st = pricing.couponState(ctx.db, raw, subtotal);
  if (st.ok) {
    addCookie(res, cookie('nx_disc', sign(ctx.settings.sessionSecret, { code: st.code }), { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'Lax' }));
    return redirect(res, '/cart?coupon=ok');
  }
  clear();
  return redirect(res, `/cart?coupon=${encodeURIComponent(st.reason)}${st.minSubtotal ? `&min=${st.minSubtotal}` : ''}`);
});

route('GET', '/cart/count', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const resolved = cartlib.resolve(ctx.db, ctx.cart);
  return json(res, 200, { count: resolved.count, subtotal: resolved.subtotal });
});

route('GET', '/checkout', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  return html(res, 200, pages.checkout(ctx));
});

route('POST', '/checkout', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const result = await placeOrder(ctx.db, ctx.cart, form, ctx.lang, { attribution: ctx.attribution });
  if (result.errors) {
    return html(res, 400, pages.checkout(ctx, { values: result.values, errors: result.errors }));
  }
  const headers = [
    cookie(cartlib.CART_COOKIE, cartlib.writeCart([], ctx.settings.sessionSecret), { maxAge: 0, httpOnly: true, sameSite: 'Lax' }),
    cookie('nx_disc', '', { maxAge: 0, httpOnly: true, sameSite: 'Lax' }),
  ];
  if (result.paymentUrl) {
    res.writeHead(303, { Location: result.paymentUrl, 'Set-Cookie': headers, 'Content-Length': 0 });
    return res.end();
  }
  return redirect(res, `/order/${encodeURIComponent(result.order.number)}?t=${encodeURIComponent(result.order.token)}`, { 'Set-Cookie': headers });
});

route('GET', '/order/:number', (req, res, url, params) => {
  const ctx = baseCtx(req, res, url);
  const order = ctx.db.orders.find((o) => o.number === params.number);
  const token = url.searchParams.get('t') || '';
  const isAdmin = Boolean(adminSession(req));
  if (!order || (order.token !== token && !isAdmin)) {
    return html(res, 404, pages.trackPage(ctx, { error: t(ctx.lang, 'order.notFound') }));
  }
  return html(res, 200, pages.orderPage(ctx, order));
});

route('GET', '/track', (req, res, url) => html(res, 200, pages.trackPage(baseCtx(req, res, url))));
route('POST', '/track', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const number = String(form.number || '').trim().toUpperCase();
  const phone = normalizePhone(form.phone || '');
  const order = ctx.db.orders.find((o) => o.number.toUpperCase() === number && o.customer.phone === phone);
  if (!order) return html(res, 404, pages.trackPage(ctx, { error: t(ctx.lang, 'track.notFound') }));
  return html(res, 200, pages.trackPage(ctx, { order }));
});

route('POST', '/newsletter', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const form = parseForm(await readBody(req));
  const email = String(form.email || '').trim().toLowerCase();
  let result = 'ok';
  if (!isValidEmail(email)) result = 'invalid';
  else if ((ctx.db.subscribers || []).some((s) => s.email === email)) result = 'exists';
  else {
    ctx.db.subscribers.push({ email, at: new Date().toISOString(), lang: ctx.lang });
    await store.save();
  }
  if (wantsJson(req)) return json(res, result === 'invalid' ? 400 : 200, { ok: result === 'ok', result });
  return redirect(res, `/${qs({ sub: result })}#news`);
});

route('GET', '/lang/:code', (req, res, url, params) => {
  const code = params.code === 'en' ? 'en' : 'ar';
  const next = url.searchParams.get('next') || '/';
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/';
  res.writeHead(303, { Location: safe, 'Content-Length': 0, 'Set-Cookie': cookie('nx_lang', code, { maxAge: 60 * 60 * 24 * 365, httpOnly: false, sameSite: 'Lax' }) });
  res.end();
});

for (const [p, fn] of [
  ['/about', pages.aboutPage], ['/size-guide', pages.sizeGuide], ['/shipping', pages.shippingPage],
  ['/returns', pages.returnsPage], ['/privacy', pages.privacyPage], ['/terms', pages.termsPage],
  ['/contact', pages.contactPage], ['/faq', pages.faqPage],
]) {
  route('GET', p, (req, res, url) => html(res, 200, fn(baseCtx(req, res, url))));
}

route('GET', '/robots.txt', (req, res) => send(res, 200, 'User-agent: *\nAllow: /\nDisallow: /admin\n', { 'Content-Type': 'text/plain; charset=utf-8' }));

route('GET', '/sitemap.xml', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const today = new Date().toISOString().slice(0, 10);
  const entries = ['/', '/shop', '/collections', '/about', '/size-guide', '/shipping', '/returns', '/faq', '/contact']
    .map((u) => ({ loc: u, lastmod: today, priority: u === '/' ? '1.0' : '0.6' }))
    .concat(ctx.db.products.filter((p) => p.active).map((p) => ({
      loc: `/product/${p.slug}`,
      lastmod: String(p.updatedAt || today).slice(0, 10),
      priority: '0.8',
    })));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${esc(ctx.origin + e.loc)}</loc><lastmod>${e.lastmod}</lastmod><priority>${e.priority}</priority></url>`).join('\n')}
</urlset>`;
  return send(res, 200, xml, { 'Content-Type': 'application/xml; charset=utf-8' });
});

// Meta / Facebook product catalog feed. Real data from the catalog, nothing invented.
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

route('GET', '/feed/facebook.csv', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const origin = ctx.origin || '';
  const rows = [['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand', 'quantity_to_sell_on_facebook']];
  for (const p of ctx.db.products.filter((x) => x.active)) {
    const total = (p.sizes || []).reduce((n, s) => n + (Number(s.stock) || 0), 0);
    const desc = [...((p.highlights && p.highlights.en) || []), p.desc?.en || ''].filter(Boolean).join('. ');
    rows.push([
      p.code, p.name?.en || p.code, desc.slice(0, 4900),
      total > 0 ? 'in stock' : 'out of stock', 'new',
      `${Number(p.price)} EGP`, `${origin}/product/${p.slug}`,
      p.images?.[0] ? `${origin}${p.images[0]}` : '', (ctx.settings.storeName || 'NOXXO'), total,
    ]);
  }
  const csv = `${rows.map((r) => r.map(csvCell).join(',')).join('\n')}\n`;
  return send(res, 200, csv, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'inline; filename="noxxo-facebook-catalog.csv"' });
});

route('GET', '/healthz', (req, res) => json(res, 200, { ok: true, orders: db().orders.length, products: db().products.length }));

// --- admin
function requireAdmin(req, res, url) {
  const session = adminSession(req);
  if (session) return session;
  redirect(res, '/admin/login');
  return null;
}

route('GET', '/admin/login', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  if (adminSession(req)) return redirect(res, '/admin');
  return html(res, 200, admin.loginPage(ctx));
});

route('POST', '/admin/login', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  const ip = req.socket.remoteAddress || 'x';
  const rec = loginAttempts.get(ip) || { n: 0, until: 0 };
  if (rec.until > Date.now()) {
    const min = Math.ceil((rec.until - Date.now()) / 60000);
    return html(res, 429, admin.loginPage(ctx, { error: t(ctx.lang, 'a.tooMany', { min }) }));
  }
  const form = parseForm(await readBody(req));
  if (!passwordOk(form.password)) {
    rec.n += 1;
    if (rec.n >= 8) { rec.until = Date.now() + 15 * 60 * 1000; rec.n = 0; }
    loginAttempts.set(ip, rec);
    return html(res, 401, admin.loginPage(ctx, { error: t(ctx.lang, 'a.wrongPass') }));
  }
  loginAttempts.delete(ip);
  const session = { sid: rid('s_'), exp: Date.now() + 12 * 60 * 60 * 1000 };
  res.writeHead(303, {
    Location: '/admin', 'Content-Length': 0,
    'Set-Cookie': cookie('nx_admin', sign(secret(), session), { maxAge: 12 * 60 * 60, httpOnly: true, sameSite: 'Lax' }),
  });
  res.end();
});

route('POST', '/admin/logout', (req, res) => {
  res.writeHead(303, { Location: '/admin/login', 'Content-Length': 0, 'Set-Cookie': cookie('nx_admin', '', { maxAge: 0 }) });
  res.end();
});

route('POST', '/admin/setup', async (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  if (db().settings.admin?.passwordHash || ENV_ADMIN_PASSWORD) return redirect(res, '/admin/login');
  const form = parseForm(await readBody(req));
  const pw = String(form.password || '');
  if (pw.length < 8) return html(res, 400, admin.setupPage(ctx, { error: t(ctx.lang, 'a.passwordShort') }));
  if (pw !== String(form.password2 || '')) return html(res, 400, admin.setupPage(ctx, { error: t(ctx.lang, 'a.passwordMismatch') }));
  db().settings.admin = { passwordHash: pbkdf2(pw) };
  await store.save();
  const session = { sid: rid('s_'), exp: Date.now() + 12 * 60 * 60 * 1000 };
  res.writeHead(303, {
    Location: '/admin', 'Content-Length': 0,
    'Set-Cookie': cookie('nx_admin', sign(secret(), session), { maxAge: 12 * 60 * 60, httpOnly: true, sameSite: 'Lax' }),
  });
  res.end();
});

route('GET', '/admin', (req, res, url) => {
  const ctx = baseCtx(req, res, url);
  if (!adminSession(req)) {
    if (!db().settings.admin?.passwordHash && !ENV_ADMIN_PASSWORD) return html(res, 200, admin.setupPage(ctx));
    return html(res, 200, admin.loginPage(ctx));
  }
  const d = db();
  const a = adminCtx(req, res, url);
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = d.orders.filter((o) => o.createdAt.slice(0, 10) === today).length;
  const totalRevenue = d.orders.filter((o) => o.status !== 'cancelled' && o.status !== 'returned').reduce((n, o) => n + o.total, 0);
  const cutoff = Date.now() - 30 * 86400000;
  const rev30 = d.orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff && o.status !== 'cancelled' && o.status !== 'returned').reduce((n, o) => n + o.total, 0);
  const pendingCount = d.orders.filter((o) => o.status === 'pending').length;
  const lowStock = d.products.filter((p) => p.active && (p.sizes || []).reduce((n, s) => n + (Number(s.stock) || 0), 0) <= (d.settings.lowStockThreshold || 5)).length;
  return html(res, 200, admin.overview(a, {
    todayCount, totalRevenue, rev30, pendingCount, lowStock, recent: d.orders.slice(0, 8),
  }));
});

route('GET', '/admin/reports', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  return html(res, 200, admin.reportsPage(adminCtx(req, res, url)));
});

route('GET', '/admin/orders', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  const filter = String(url.searchParams.get('status') || '');
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  let orders = db().orders;
  if (filter) orders = orders.filter((o) => o.status === filter);
  if (q) orders = orders.filter((o) => `${o.number} ${o.customer.phone} ${o.customer.name}`.toLowerCase().includes(q));
  return html(res, 200, admin.ordersPage(a, { orders, filter, q }));
});

route('GET', '/admin/orders/:id', (req, res, url, params) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  const order = db().orders.find((o) => o.id === params.id);
  if (!order) return redirect(res, '/admin/orders');
  return html(res, 200, admin.orderDetail(a, order));
});

route('GET', '/admin/orders/:id/print', (req, res, url, params) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  const order = db().orders.find((o) => o.id === params.id);
  if (!order) return redirect(res, '/admin/orders');
  return html(res, 200, admin.printOrder(a, order));
});

route('POST', '/admin/orders/:id/status', async (req, res, url, params) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/orders');
  const d = db();
  const order = d.orders.find((o) => o.id === params.id);
  if (!order) return redirect(res, '/admin/orders');
  const next = String(form.status || '');
  if (admin.STATUSES.includes(next) && next !== order.status) {
    const wasCancelled = ['cancelled', 'returned'].includes(order.status);
    const willCancel = ['cancelled', 'returned'].includes(next);
    if (willCancel && !wasCancelled) {
      for (const it of order.items) {
        const p = d.products.find((x) => x.id === it.productId);
        const s = p && p.sizes.find((x) => x.size === it.size);
        if (s) s.stock = Number(s.stock) + it.qty;
      }
    }
    if (wasCancelled && !willCancel) {
      for (const it of order.items) {
        const p = d.products.find((x) => x.id === it.productId);
        const s = p && p.sizes.find((x) => x.size === it.size);
        if (s) s.stock = Math.max(0, Number(s.stock) - it.qty);
      }
    }
    order.status = next;
    order.timeline.push({ status: next, at: new Date().toISOString(), note: String(form.note || '') });
    await store.save();
  }
  return redirect(res, `/admin/orders/${order.id}`);
});

route('GET', '/admin/products', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  return html(res, 200, admin.productsPage(a, { products: db().products }));
});

route('GET', '/admin/products/new', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  return html(res, 200, admin.productForm(a, {
    name: { ar: '', en: '' }, desc: { ar: '', en: '' }, category: db().categories[0].slug,
    price: 0, compareAt: 0, sizes: [{ size: 'S', stock: 0 }], colors: [], images: [], active: true,
  }, { isNew: true }));
});

route('GET', '/admin/products/:id', (req, res, url, params) => {
  if (!requireAdmin(req, res, url)) return;
  const a = adminCtx(req, res, url);
  const p = db().products.find((x) => x.id === params.id);
  if (!p) return redirect(res, '/admin/products');
  return html(res, 200, admin.productForm(a, p));
});

route('POST', '/admin/products/save', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req, 6 * 1024 * 1024));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/products');
  const d = db();
  const id = String(form.id || '');
  const existing = d.products.find((p) => p.id === id);
  if (form.delete && existing) {
    d.products = d.products.filter((p) => p.id !== id);
    await store.save();
    return redirect(res, '/admin/products');
  }
  const sizesRaw = [].concat(form.size || []);
  const stocksRaw = [].concat(form.stock || []);
  const sizes = sizesRaw.map((s, i) => ({ size: String(s).trim(), stock: Math.max(0, int(stocksRaw[i], 0)) }))
    .filter((s) => s.size);
  const cAr = [].concat(form.color_ar || []);
  const cEn = [].concat(form.color_en || []);
  const cHex = [].concat(form.color_hex || []);
  const colors = cAr.map((v, i) => ({ ar: String(v).trim(), en: String(cEn[i] || v).trim(), hex: String(cHex[i] || '#111111') }))
    .filter((c) => c.ar || c.en);
  const images = [].concat(form.image || []).map((s) => String(s)).filter(Boolean).slice(0, 8);

  const data = {
    code: String(form.code || '').trim() || `SKU-${Date.now().toString().slice(-5)}`,
    category: String(form.category || 'hoodies'),
    name: { ar: String(form.name_ar || '').trim(), en: String(form.name_en || '').trim() },
    desc: { ar: String(form.desc_ar || '').trim(), en: String(form.desc_en || '').trim() },
    price: Math.max(0, int(form.price, 0)),
    compareAt: Math.max(0, int(form.compareAt, 0)),
    badge: ['new', 'best'].includes(form.badge) ? form.badge : '',
    active: form.active === '1',
    sizes, colors, images,
    placeholder: false,
    updatedAt: new Date().toISOString(),
  };
  if (existing) {
    Object.assign(existing, data);
  } else {
    const slugBase = (data.name.en || data.name.ar || data.code).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    let slug = slugBase || `product-${Date.now()}`;
    let n = 1;
    while (d.products.some((p) => p.slug === slug)) slug = `${slugBase}-${++n}`;
    d.products.push({ id: rid('p_'), slug, createdAt: new Date().toISOString(), ...data });
  }
  await store.save();
  return redirect(res, '/admin/products');
});

route('POST', '/admin/upload', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  try {
    const body = await readJson(req, 8 * 1024 * 1024);
    if (!checkCsrf(req, body)) return json(res, 403, { ok: false, error: 'csrf' });
    const m = /^data:(image\/(png|jpeg|webp|jpg));base64,(.+)$/i.exec(String(body.dataUrl || ''));
    if (!m) return json(res, 400, { ok: false, error: 'format' });
    const ext = m[2].toLowerCase() === 'jpeg' ? 'jpg' : m[2].toLowerCase();
    const buf = Buffer.from(m[3], 'base64');
    if (buf.length > 6 * 1024 * 1024) return json(res, 413, { ok: false, error: 'size' });
    const dir = UPLOAD_DIR;
    fs.mkdirSync(dir, { recursive: true });
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    fs.writeFileSync(path.join(dir, name), buf);
    return json(res, 200, { ok: true, url: `/uploads/${name}` });
  } catch (err) {
    return json(res, 400, { ok: false, error: err.message });
  }
});

route('GET', '/admin/shipping', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  return html(res, 200, admin.shippingAdmin(adminCtx(req, res, url)));
});

route('POST', '/admin/shipping', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/shipping');
  const d = db();
  const govs = [].concat(form.gov || []);
  const fees = [].concat(form.fee || []);
  const days = [].concat(form.days || []);
  const activeKeys = [].concat(form.active || []);
  d.shipping = d.shipping.map((z, i) => {
    const idx = govs.indexOf(z.gov.en);
    if (idx === -1) return z;
    return { ...z, fee: Math.max(0, int(fees[idx], z.fee)), days: Math.max(0, int(days[idx], z.days)), active: activeKeys.includes(z.gov.en) };
  });
  await store.save();
  return redirect(res, '/admin/shipping');
});

route('GET', '/admin/discounts', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  return html(res, 200, admin.discountsAdmin(adminCtx(req, res, url)));
});

route('POST', '/admin/discounts/add', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/discounts');
  const d = db();
  const code = String(form.code || '').trim().toUpperCase();
  if (code && !d.discounts.some((x) => x.code === code)) {
    d.discounts.push({
      code, type: form.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(1, int(form.value, 10)), minSubtotal: Math.max(0, int(form.minSubtotal, 0)),
      active: true, used: 0, usageLimit: 0, createdAt: new Date().toISOString(),
    });
    await store.save();
  }
  return redirect(res, '/admin/discounts');
});

route('POST', '/admin/discounts/delete', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/discounts');
  const d = db();
  d.discounts = d.discounts.filter((x) => x.code !== String(form.code || ''));
  await store.save();
  return redirect(res, '/admin/discounts');
});

route('POST', '/admin/notifications/test', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const isJson = String(req.headers['content-type'] || '').includes('json');
  const form = isJson ? await readJson(req) : parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return json(res, 403, { ok: false, error: 'csrf' });
  const cfg = notifyConfig(db().settings);
  const sample = {
    number: 'NX-TEST-0000', total: 1299, status: 'pending', createdAt: new Date().toISOString(),
    customer: { name: 'Test Customer', phone: '01000000000', address: 'Test address', city: 'Cairo', gov: 'Cairo', notes: '' },
    items: [{ code: 'TEST', name: { ar: 'منتج تجربة', en: 'Test item' }, size: 'M', qty: 1, price: 1299 }],
    shipping: 50, discount: { code: '', amount: 0 }, payment: { method: 'cod', status: 'unpaid' },
  };
  const results = [];
  if (cfg.email.ready) {
    try { const m = buildMessage(sample, db().settings); await sendMail(cfg.email, { to: cfg.email.to, subject: m.subject, text: m.text }); results.push({ channel: 'email', ok: true }); }
    catch (e) { results.push({ channel: 'email', ok: false, error: e.message }); }
  }
  if (cfg.webhook.ready) {
    try { await sendWebhook(cfg.webhook, sample, db().settings); results.push({ channel: 'webhook', ok: true }); }
    catch (e) { results.push({ channel: 'webhook', ok: false, error: e.message }); }
  }
  if (!results.length) results.push({ channel: 'none', ok: false, error: 'no channel configured' });
  return json(res, 200, { ok: results.every((r) => r.ok), results });
});

route('GET', '/admin/subscribers', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  return html(res, 200, admin.subscribersAdmin(adminCtx(req, res, url)));
});

route('GET', '/admin/subscribers.csv', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const rows = [['email', 'subscribed_at', 'lang']].concat(db().subscribers.map((s) => [s.email, s.at, s.lang || 'ar']));
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  send(res, 200, csv, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="noxxo-subscribers.csv"' });
});

route('GET', '/admin/settings', (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  return html(res, 200, admin.settingsAdmin(adminCtx(req, res, url)));
});

route('POST', '/admin/settings', async (req, res, url) => {
  if (!requireAdmin(req, res, url)) return;
  const form = parseForm(await readBody(req));
  if (!checkCsrf(req, form)) return redirect(res, '/admin/settings');
  const d = db();
  if (form.partial === 'shipping') {
    d.settings.freeShippingThreshold = Math.max(0, int(form.freeShippingThreshold, 0));
    await store.save();
    return redirect(res, '/admin/shipping');
  }
  const s = d.settings;
  if (form.storeName != null) s.storeName = String(form.storeName).trim() || 'NOXXO';
  s.announcement = { ar: String(form.announcement_ar ?? s.announcement.ar), en: String(form.announcement_en ?? s.announcement.en) };
  s.whatsapp = String(form.whatsapp || '').replace(/[^\d]/g, '');
  s.email = String(form.email || '').trim();
  s.instagram = String(form.instagram || '').trim().replace(/^@/, '');
  s.codEnabled = form.codEnabled === '1';
  s.onlinePaymentsEnabled = form.onlinePaymentsEnabled === '1';
  s.demoBanner = form.demoBanner === '1';
  s.bundle = {
    enabled: form.bundleEnabled === '1',
    qty: Math.max(2, int(form.bundleQty, 2)),
    percent: clamp(int(form.bundlePercent, 10), 0, 50),
  };
  s.metaPixelId = String(form.metaPixelId || '').replace(/\D/g, '').slice(0, 20);
  s.freeShippingThreshold = Math.max(0, int(form.freeShippingThreshold, s.freeShippingThreshold));
  s.notifications = {
    ...(s.notifications || {}),
    emailTo: String(form.emailTo || '').trim(),
    smtpHost: String(form.smtpHost || '').trim(),
    smtpPort: Math.max(1, int(form.smtpPort, 587)),
    smtpSecure: form.smtpSecure === '1',
    smtpStarttls: form.smtpStarttls !== '0',
    smtpUser: String(form.smtpUser || '').trim(),
    smtpPass: String(form.smtpPass || ''),
    smtpFrom: String(form.smtpFrom || '').trim(),
    webhookUrl: String(form.webhookUrl || '').trim(),
    webhookSecret: String(form.webhookSecret || '').trim(),
  };
  s.payment = {
    provider: String(form.provider || 'paymob'),
    apiKey: String(form.apiKey || '').trim(),
    publicKey: String(form.publicKey || '').trim(),
    integrationId: String(form.integrationId || '').trim(),
    iframeId: String(form.iframeId || '').trim(),
    hmacSecret: String(form.hmacSecret || '').trim(),
  };
  await store.save();
  return redirect(res, '/admin/settings?saved=1');
});

// ---------------------------------------------------------------- server
const server = http.createServer(async (req, res) => {
  const started = Date.now();
  try {
    req.cookies = parseCookies(req);
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // Ad attribution: first touch is kept for 60 days and attached to the order.
    if (!req.cookies.nx_attr) {
      const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
      const utm = {};
      for (const k of keys) { const v = url.searchParams.get(k); if (v) utm[k] = String(v).slice(0, 120); }
      if (Object.keys(utm).length) {
        addCookie(res, cookie('nx_attr', sign(secret(), { ...utm, landing: pathname.slice(0, 200), at: new Date().toISOString() }), { maxAge: 60 * 60 * 24 * 60, httpOnly: true, sameSite: 'Lax' }));
      }
    }

    if (pathname.startsWith('/uploads/')) {
      if (serveFrom(res, req, UPLOAD_DIR, pathname.replace(/^\/uploads/, ''))) return;
      res.writeHead(404, { 'Content-Length': 0 }); res.end(); return;
    }
    if (pathname.startsWith('/img/') || pathname.startsWith('/css/')
      || pathname.startsWith('/js/') || pathname.startsWith('/fonts/') || pathname === '/favicon.ico') {
      if (serveStatic(req, res, pathname)) return;
      res.writeHead(404, { 'Content-Length': 0 }); res.end(); return;
    }

    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(pathname);
      if (!m) continue;
      const params = {};
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      await r.handler(req, res, url, params);
      return;
    }
    const ctx = baseCtx(req, res, url);
    html(res, 404, pages.notFound(ctx));
  } catch (err) {
    const status = err.status || 500;
    console.error(`[${req.method} ${req.url}] ${status}`, err.stack || err.message);
    if (res.headersSent) { res.end(); return; }
    if (wantsJson(req)) return json(res, status, { ok: false, error: err.message });
    const ctx = baseCtx(req, res, new URL(req.url, 'http://localhost'));
    html(res, status, pages.notFound(ctx));
  } finally {
    if (process.env.NOXXO_LOG) console.log(`${req.method} ${req.url} → ${res.statusCode} ${Date.now() - started}ms`);
  }
});

server.listen(PORT, HOST, () => {
  const d = store.load();
  console.log(`NOXXO store running on http://localhost:${PORT}`);
  console.log(`  products: ${d.products.length} · orders: ${d.orders.length} · data: ${store.dbFile()}`);
  if (!d.settings.admin?.passwordHash && !ENV_ADMIN_PASSWORD) {
    console.log('  admin: no password set yet — open /admin to create one');
  }
});
