export function planCost(p, count) {
  const price = Number(p.price),
    n = p.kind === 'SINGLE' ? 1 : Number(p.credits);
  if (
    !Number.isSafeInteger(price) ||
    price < 0 ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 999
  )
    return null;
  const single = p.kind === 'SINGLE';
  return {
    unit: price / n,
    base: single ? price * count : price,
    short: single ? 0 : Math.max(count - n, 0),
    spare: single ? 0 : Math.max(n - count, 0),
  };
}
export function sameBreakdown(a, b) {
  return ['price', 'discount', 'fee', 'method', 'type'].every((k) => a?.[k] === b?.[k]);
}
export function invoiceParams(status) {
  return status === 'INVOICE' ? { invoiceOnly: '1' } : { status };
}
export function nextExpiry(grants) {
  return grants.reduce(
    (first, g) => (!first || Date.parse(g.expiresAt) < Date.parse(first.expiresAt) ? g : first),
    null,
  );
}
