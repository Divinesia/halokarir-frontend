import { useEffect, useRef } from 'react';

import {dialogTabStops,isVisibleFocusTarget,tabWrapTarget,isolateModalRoot} from './modalFocus.mjs';

const dialogStack = [];
let scrollLockCount = 0;
let originalBodyOverflow = '';

const lockDocumentScroll = () => {
  if (typeof document === 'undefined') return;
  if (scrollLockCount === 0) {
    originalBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
};

const unlockDocumentScroll = () => {
  if (typeof document === 'undefined') return;
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) document.body.style.overflow = originalBodyOverflow;
};

/**
 * Accessible modal behaviour shared by LokerBumiayu dialogs.
 * Nested dialogs are stack-aware so only the top-most dialog handles
 * Escape/Tab, while body-scroll locking remains balanced.
 */
export function useModalA11y(open, onClose, { closeOnEscape = true, isolateRoot = false } = {}) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const tokenRef = useRef(Symbol('loker-dialog'));
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const token = tokenRef.current;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogStack.push(token);
    lockDocumentScroll();
    const root=document.getElementById('root');
    const releaseRoot=isolateRoot&&root&&!root.contains(dialog)?isolateModalRoot(root):()=>{};

    const focusInitial = () => {
      if (dialogStack.at(-1) !== token) return;
      const autofocus = Array.from(dialog.querySelectorAll('[data-autofocus="true"]')).find(isVisibleFocusTarget);
      const first = autofocus || dialogTabStops(dialog)[0] || dialog;
      if (first instanceof HTMLElement) first.focus({ preventScroll: true });
    };
    const frame = requestAnimationFrame(focusInitial);

    const onKeyDown = (event) => {
      if (document.querySelector('.swal2-container:not(.swal2-backdrop-hide) .swal2-popup:not(.swal2-toast)')) return;
      if (dialogStack.at(-1) !== token) return;
      if (event.key === 'Escape' && closeOnEscape) {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const target=tabWrapTarget(dialogTabStops(dialog),document.activeElement,event.shiftKey,dialog);
      if(target){event.preventDefault();target.focus();}
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      const wasTop=dialogStack.at(-1)===token;
      const index = dialogStack.lastIndexOf(token);
      if (index >= 0) dialogStack.splice(index, 1);
      releaseRoot();
      unlockDocumentScroll();
      const previous = previousFocusRef.current;
      const remainingTop=dialogStack.at(-1);
      if(wasTop&&previous)requestAnimationFrame(()=>{
        if(dialogStack.at(-1)===remainingTop&&isVisibleFocusTarget(previous))previous.focus({preventScroll:true});
      });
    };
  }, [open, closeOnEscape, isolateRoot]);

  return dialogRef;
}
