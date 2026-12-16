// CKB amounts are integers in shannons (1 CKB = 100,000,000). Never use floats for money.
export const SHANNONS = 100_000_000n;
export const MAX_PRICE = 10_000n * SHANNONS;

export function parseCkb(input) {
  const s = String(input ?? '').trim();
  if (!/^\d{1,8}(\.\d{1,8})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  const v = BigInt(whole) * SHANNONS + BigInt(frac.padEnd(8, '0'));
  return v > 0n && v <= MAX_PRICE ? v : null;
}

export function formatCkb(shannons) {
  const v = BigInt(shannons);
  const frac = (v % SHANNONS).toString().padStart(8, '0').replace(/0+$/, '');
  return `${v / SHANNONS}${frac ? '.' + frac : ''}`;
}
