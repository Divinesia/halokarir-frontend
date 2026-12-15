import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
const positions = new Map();
export const isJobList = (path) => /^\/(en\/)?lowongan-kerja\/?$/.test(path);
export function rememberJob(key, event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const card = event.currentTarget.closest('[data-job-slug]');
  if (!card) return;
  positions.delete(key);
  positions.set(key, {
    slug: card.dataset.jobSlug,
    offset: card.getBoundingClientRect().top,
    y: window.scrollY,
    link: event.currentTarget.classList.contains('lb-job-title') ? '.lb-job-title' : '.lb-job-link',
  });
  if (positions.size > 30) positions.delete(positions.keys().next().value);
}
export function hasJobPosition(key) {
  return positions.has(key);
}
export function useJobReturn(ready) {
  const { key, state } = useLocation(),
    action = useNavigationType();
  useLayoutEffect(() => {
    const saved = positions.get(state?.restoreList || (action === 'POP' ? key : null));
    if (!saved || !ready) return;
    const card = Array.from(document.querySelectorAll('[data-job-slug]')).find(
      (el) => el.dataset.jobSlug === saved.slug,
    );
    const restore = () =>
      window.scrollTo({
        top: card ? window.scrollY + card.getBoundingClientRect().top - saved.offset : saved.y,
        behavior: 'instant',
      });
    card?.querySelector(saved.link)?.focus({ preventScroll: true });
    restore();
    const observer = new ResizeObserver(restore);
    observer.observe(document.body);
    const events = ['wheel', 'pointerdown', 'touchstart', 'keydown'];
    const stop = () => {
      observer.disconnect();
      events.forEach((name) => window.removeEventListener(name, stop));
      clearTimeout(timer);
    };
    const timer = setTimeout(stop, 1200);
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    return stop;
  }, [ready, key, action, state]);
}
