export const requiredCompanyFiles = Object.freeze(['NIB', 'NPWP']);

export function legalChecklist(company) {
  const docs = Array.isArray(company?.documents) ? company.documents : [];
  const uploaded = new Set(docs.map((file) => file?.kind));
  return requiredCompanyFiles.map((kind) => ({ kind, done: uploaded.has(kind) }));
}

export function companyDocumentsReady(company) {
  return legalChecklist(company).every((item) => item.done);
}

export function documentFee(documents, audience, en) {
  const rows = (documents?.items || []).filter(
    (t) => !t.audience || t.audience === 'ALL' || t.audience === audience,
  );
  const free = documents?.downloadMode === 'FREE' || rows.some((t) => t.downloadPrice === 0);
  const prices = rows.map((t) => t.downloadPrice).filter((n) => Number.isFinite(n) && n >= 1000);
  if (documents?.downloadMode === 'FREE' || (free && !prices.length))
    return en ? 'Free PDF downloads available.' : 'Tersedia unduhan PDF gratis.';
  if (!prices.length) return en ? 'Check PDF prices by template.' : 'Cek harga unduh PDF per template.';
  const price = 'Rp' + Math.min(...prices).toLocaleString('id-ID');
  return (
    (free
      ? en
        ? 'Free templates and paid PDFs from '
        : 'Ada template gratis dan PDF berbayar mulai '
      : en
        ? 'PDF downloads from '
        : 'Unduh PDF mulai ') +
    price +
    '.'
  );
}
