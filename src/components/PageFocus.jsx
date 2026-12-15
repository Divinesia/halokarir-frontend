import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { shouldFocusPage } from '../utils/releaseChecks.mjs';

// Mount inside Suspense so lazy pages have committed before moving focus.
export default function PageFocus({previous}) {
  const { pathname, hash, state } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => {
    const move = shouldFocusPage(previous.current, pathname, hash, navigation, state?.restoreList);
    previous.current = pathname;
    if (!move) return;
    const frame = requestAnimationFrame(() => {
      const content = document.querySelector('#hk-admin-content, #hk-workspace-content, #lb-main-content');
      if (!content || content.closest('[inert]') || content.contains(document.activeElement) ||
          document.querySelector('[role="dialog"][aria-modal="true"],dialog[open]') ||
          document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) return;
      content.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, navigation, state, previous]);
  return null;
}
