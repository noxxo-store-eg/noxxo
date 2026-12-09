// Cart cookie handling and line resolution.
import { sign, unsign, int, clamp } from './util.js';

export const CART_COOKIE = 'nx_cart';
const MAX_LINES = 30;

export function readCart(req, secret) {
  const raw = (req.cookies && req.cookies[CART_COOKIE]) || '';
  if (!raw) return [];
  const data = unsign(secret, raw);
  if (!Array.isArray(data)) return [];
  return data
    .filter((l) => l && typeof l.id === 'string' && typeof l.size === 'string')
    .slice(0, MAX_LINES)
    .map((l) => ({ id: l.id, size: String(l.size), color: String(l.color || ''), qty: clamp(int(l.qty, 1), 1, 20) }));
}

export function writeCart(cart, secret) {
  const clean = cart.slice(0, MAX_LINES);
  return sign(secret, clean);
}

export function lineKey(l) { return `${l.id}|${l.size}|${l.color || ''}`; }

export function addLine(cart, line) {
  const key = lineKey(line);
  const existing = cart.find((l) => lineKey(l) === key);
  if (existing) existing.qty = clamp(existing.qty + line.qty, 1, 20);
  else cart.push({ ...line, qty: clamp(line.qty, 1, 20) });
  return cart;
}

export function updateLine(cart, key, qty) {
  const line = cart.find((l) => lineKey(l) === key);
  if (!line) return cart;
  const q = int(qty, 0);
  if (q <= 0) return cart.filter((l) => lineKey(l) !== key);
  line.qty = clamp(q, 1, 20);
  return cart;
}

export function removeLine(cart, key) {
  return cart.filter((l) => lineKey(l) !== key);
}

// Turn cookie lines into priced lines, dropping anything no longer for sale.
export function resolve(db, cart) {
  const products = new Map(db.products.map((p) => [p.id, p]));
  const lines = [];
  const dropped = [];
  for (const l of cart) {
    const p = products.get(l.id);
    if (!p || !p.active) { dropped.push(l); continue; }
    const sizeRow = (p.sizes || []).find((s) => s.size === l.size);
    if (!sizeRow) { dropped.push(l); continue; }
    const stock = Number(sizeRow.stock) || 0;
    const qty = Math.min(l.qty, Math.max(stock, 0));
    if (qty <= 0) { dropped.push({ ...l, reason: 'out' }); continue; }
    lines.push({
      key: lineKey(l),
      product: p,
      size: l.size,
      color: l.color,
      qty,
      stock,
      lineTotal: Number(p.price) * qty,
    });
  }
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return { lines, subtotal, count, dropped };
}
