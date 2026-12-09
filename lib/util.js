// Small shared helpers. No dependencies.
import crypto from 'node:crypto';

export const TZ = 'Africa/Cairo';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

// Escape for use inside a JS string in an inline script.
export const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export function money(n, lang = 'ar') {
  const v = Number(n || 0);
  return nf.format(v) + (lang === 'ar' ? ' ج.م' : ' EGP');
}

export function fmtDate(d, lang = 'ar') {
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric',
    }).format(date);
  } catch { return date.toISOString().slice(0, 10); }
}

export function fmtDateTime(d, lang = 'ar') {
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(date);
  } catch { return date.toISOString(); }
}

export function slugify(s) {
  return String(s || '')
    .toLowerCase().trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function rid(prefix = '') {
  const t = Date.now().toString(36);
  const r = crypto.randomBytes(5).toString('hex');
  return `${prefix}${t}${r}`;
}

export function hmac(secret, data) {
  return crypto.createHmac('sha256', secret).update(String(data)).digest('base64url');
}

export function sign(secret, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  return `${body}.${hmac(secret, body)}`;
}

export function unsign(secret, token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expect = hmac(secret, body);
  if (sig.length !== expect.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return null; }
}

export function pbkdf2(password, salt = crypto.randomBytes(16).toString('hex'), iterations = 120000) {
  const hash = crypto.pbkdf2Sync(String(password), salt, iterations, 32, 'sha256').toString('hex');
  return `pbkdf2$${iterations}$${salt}$${hash}`;
}

export function pbkdf2Check(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 4) return false;
  const [, iterations, salt, hash] = parts;
  const test = crypto.pbkdf2Sync(String(password), salt, Number(iterations), 32, 'sha256').toString('hex');
  if (test.length !== hash.length) return false;
  return crypto.timingSafeEqual(Buffer.from(test), Buffer.from(hash));
}

export function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) continue;
    try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
  }
  return out;
}

export function cookie(name, value, opts = {}) {
  const bits = [`${name}=${encodeURIComponent(value)}`];
  bits.push(`Path=${opts.path || '/'}`);
  if (opts.maxAge != null) bits.push(`Max-Age=${Math.floor(opts.maxAge)}`);
  if (opts.expires) bits.push(`Expires=${opts.expires.toUTCString()}`);
  bits.push(`SameSite=${opts.sameSite || 'Lax'}`);
  if (opts.httpOnly !== false) bits.push('HttpOnly');
  if (opts.secure) bits.push('Secure');
  return bits.join('; ');
}

export function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export async function readJson(req, limit) {
  const body = await readBody(req, limit);
  if (!body) return {};
  try { return JSON.parse(body); } catch { throw Object.assign(new Error('Bad JSON'), { status: 400 }); }
}

export function parseForm(str) {
  const out = {};
  const p = new URLSearchParams(str || '');
  for (const [k, v] of p) {
    if (k in out) { out[k] = [].concat(out[k], v); } else out[k] = v;
  }
  return out;
}

export function normalizePhone(input) {
  let s = String(input || '').replace(/[\s\-().]/g, '');
  if (s.startsWith('+20')) s = '0' + s.slice(3);
  else if (s.startsWith('0020')) s = '0' + s.slice(4);
  else if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2);
  return s;
}

export function isValidEgyptPhone(input) {
  return /^01[0125]\d{8}$/.test(normalizePhone(input));
}

export function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(s || '').trim());
}

export const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || 0));
export const int = (n, def = 0) => { const v = parseInt(n, 10); return Number.isFinite(v) ? v : def; };
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== '') p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function truncate(s, n) {
  const str = String(s || '');
  return str.length > n ? str.slice(0, n - 1) + '…' : str;
}
