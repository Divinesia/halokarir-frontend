// An unavailable ledger must never look like an empty ledger.
export function publicationLedger(data, en = false) {
  const valid = ['orders', 'grants', 'uses'].every(key =>
    Array.isArray(data?.[key]) && data[key].every(row =>
      row !== null && typeof row === 'object' && !Array.isArray(row)));
  if (!valid) throw new Error(en ? 'Transaction data is incomplete. Please reload.' : 'Data transaksi belum lengkap. Silakan muat ulang.');
  return data;
}

export function shouldFocusPage(previous, current, hash, navigation, restored) {
  return Boolean(previous && previous !== current && !hash && navigation === 'PUSH' && !restored);
}
