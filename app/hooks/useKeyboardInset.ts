import { RefObject, useEffect } from 'react';

const KEYBOARD_THRESHOLD_PX = 80;
const NON_TEXT_INPUT_TYPES =
  /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/i;

function isTextInputFocused(): boolean {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  if (active instanceof HTMLTextAreaElement) {
    return !active.readOnly && !active.disabled;
  }
  if (active instanceof HTMLInputElement) {
    if (active.readOnly || active.disabled) return false;
    return !NON_TEXT_INPUT_TYPES.test(active.type);
  }
  return active.isContentEditable;
}

export function getKeyboardInset(
  viewport: VisualViewport,
  innerHeight: number,
): number {
  if (!isTextInputFocused() || viewport.scale > 1.01) return 0;
  const covered = innerHeight - viewport.height - viewport.offsetTop;
  if (covered <= KEYBOARD_THRESHOLD_PX) return 0;
  return Math.round(covered);
}

export function useKeyboardInset(
  targetRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const target = targetRef.current;
    const viewport = window.visualViewport;
    if (!target || !viewport) return;

    let frame = 0;

    const apply = () => {
      frame = 0;
      const inset = getKeyboardInset(viewport, window.innerHeight);
      target.style.setProperty('--keyboard-inset', `${inset}px`);
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(apply);
    };

    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', schedule);
    apply();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      document.removeEventListener('focusin', schedule);
      document.removeEventListener('focusout', schedule);
      target.style.removeProperty('--keyboard-inset');
    };
  }, [targetRef]);
}
