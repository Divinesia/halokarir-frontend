import api from '../api/axios';

const DAY_KEY = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10); // WIB / Asia/Jakarta
const SESSION_VISITOR = 'lb_blog_reader_session';

function sessionVisitor() {
  try {
    let value = window.sessionStorage.getItem(SESSION_VISITOR);
    if (value && /^[A-Za-z0-9_-]{24,100}$/.test(value)) return value;
    // Independent anonymous session; no IP, email, user ID or cross-session cookie.
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    value = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    window.sessionStorage.setItem(SESSION_VISITOR, value);
    return value;
  } catch {
    return null;
  }
}

async function recordRead(slug, type) {
  if (typeof window === 'undefined' || !slug) return null;
  const visitorKey = sessionVisitor();
  if (!visitorKey) return null;
  const date = DAY_KEY();
  const seenKey = `lb_${type}_seen_${date}_${slug}`;
  try {
    if (window.sessionStorage.getItem(seenKey)) return null;
    const result = await api.post(`/${type === 'product' ? 'products' : type === 'job' ? 'loker/jobs' : 'blog'}/${encodeURIComponent(slug)}/view`, { visitorKey }, { timeout: 8000 });
    if (result.data?.status === 'success') {
      window.sessionStorage.setItem(seenKey, '1');
      return Number(result.data.viewCount) || 0;
    }
  } catch (error) {
    // Reading an article must never fail because a metric request failed.
    if (import.meta.env.DEV) console.warn('Blog read tracking unavailable', error);
  }
  return null;
}

export const recordBlogRead = slug => recordRead(slug, 'blog');
export const recordProductView = slug => recordRead(slug, 'product');

export const recordJobRead = slug => recordRead(slug, 'job');
