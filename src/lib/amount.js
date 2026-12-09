export function formatAmount(value) {
  const raw = String(value ?? '').replace(/,/g, '');
  if (!/^\d*(?:\.\d{0,2})?$/.test(raw)) return null;
  const [whole, fraction] = raw.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fraction === undefined ? '' : '.' + fraction);
}
export function parseAmount(value) {
  const raw = String(value ?? '').replace(/,/g, '');
  return /^\d+(?:\.\d{0,2})?$/.test(raw) ? Number(raw) : NaN;
}
