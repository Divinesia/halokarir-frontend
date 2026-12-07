// Only allow explicit HTTP(S), local relative paths, and (for links) mail/tel.
export function safeRichUrl(value, { media = false } = {}) {
  const url = String(value ?? '').trim();
  if (!url || /[\u0000-\u0020\u007f\\]/.test(url) || url.startsWith('//')) return '';
  if (url.startsWith('/') || (!media && url.startsWith('#'))) return url;
  if (!media && /^(mailto:|tel:)/i.test(url)) return url;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? url : '';
  } catch { return ''; }
}
export function plainToHtml(value) {
  return String(value ?? '').trim().split(/\r?\n\s*\r?\n/).map(p => '<p>'+p.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])).replace(/\r?\n/g,'<br>')+'</p>').join('');
}
