// Egypt shipping: governorate list, fees, delivery windows.
export function govKey(entry) { return entry.gov.en; }

export function list(db) {
  return (db.shipping || []).map((z) => ({
    key: z.gov.en,
    gov: z.gov,
    fee: Number(z.fee) || 0,
    days: Number(z.days) || 0,
    active: z.active !== false,
  }));
}

export function find(db, key) {
  if (!key) return null;
  return list(db).find((z) => z.key === key || z.gov.ar === key) || null;
}

export function quote(db, key, subtotal) {
  const zone = find(db, key);
  if (!zone || !zone.active) return { ok: false, reason: 'unknown_governorate' };
  const threshold = Number(db.settings?.freeShippingThreshold || 0);
  const free = threshold > 0 && Number(subtotal) >= threshold;
  return {
    ok: true,
    gov: zone.gov,
    days: zone.days,
    fee: free ? 0 : zone.fee,
    free,
    threshold,
  };
}

export function activeList(db) {
  return list(db).filter((z) => z.active);
}
