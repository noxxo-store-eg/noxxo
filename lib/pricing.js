// Cart pricing: subtotal, quantity bundle, coupon, shipping.
// One source of truth for the cart page, the checkout summary and the order written to disk.
import { quote as shipQuote } from './shipping.js';

export function bundleRule(settings = {}) {
  const b = settings.bundle || {};
  const qty = Math.max(0, Math.floor(Number(b.qty) || 0));
  const percent = Math.min(50, Math.max(0, Number(b.percent) || 0));
  return { enabled: b.enabled !== false && qty >= 2 && percent > 0, qty, percent };
}

export function couponState(db, code, subtotal) {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return { ok: false, reason: 'none', code: '', amount: 0 };
  const rule = (db.discounts || []).find((x) => String(x.code).toUpperCase() === c);
  if (!rule || rule.active === false) return { ok: false, reason: 'invalid', code: c, amount: 0 };
  const limit = Number(rule.usageLimit || 0);
  if (limit > 0 && Number(rule.used || 0) >= limit) return { ok: false, reason: 'used', code: c, amount: 0 };
  const min = Number(rule.minSubtotal || 0);
  if (subtotal < min) return { ok: false, reason: 'min', code: c, amount: 0, minSubtotal: min };
  const value = Number(rule.value) || 0;
  const amount = rule.type === 'percent'
    ? Math.round((subtotal * value) / 100)
    : Math.min(value, subtotal);
  return { ok: amount > 0, reason: amount > 0 ? 'ok' : 'invalid', code: c, amount, rule };
}

export function compute(db, settings, lines, { gov = '', code = '' } = {}) {
  const subtotal = lines.reduce((n, l) => n + Number(l.product.price) * l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);

  const rule = bundleRule(settings);
  const bundle = {
    enabled: rule.enabled, qty: rule.qty, percent: rule.percent,
    amount: 0, applied: false, remaining: rule.enabled ? Math.max(0, rule.qty - count) : 0,
  };
  if (rule.enabled && count >= rule.qty && subtotal > 0) {
    bundle.applied = true;
    bundle.amount = Math.round((subtotal * rule.percent) / 100);
  }
  const afterBundle = Math.max(0, subtotal - bundle.amount);

  const coupon = couponState(db, code, subtotal);
  const couponAmount = coupon.ok ? Math.min(coupon.amount, afterBundle) : 0;

  const quote = gov ? shipQuote(db, gov, subtotal) : null;
  const shipping = quote && quote.ok ? quote.fee : 0;
  const total = Math.max(0, afterBundle - couponAmount + shipping);

  const threshold = Number(settings.freeShippingThreshold || 0);
  return {
    subtotal, count, bundle, coupon, couponAmount, quote, shipping, total,
    freeShipThreshold: threshold,
    freeShipRemaining: Math.max(0, threshold - subtotal),
  };
}
