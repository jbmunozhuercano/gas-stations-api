import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useKeyboardInset } from '../useKeyboardInset';

class FakeVisualViewport extends EventTarget {
  height = 844;
  offsetTop = 0;
  scale = 1;
}

describe('useKeyboardInset', () => {
  let viewport: FakeVisualViewport;
  let input: HTMLInputElement;
  let target: HTMLDivElement;
  let originalVisualViewport: PropertyDescriptor | undefined;
  let originalInnerHeight: PropertyDescriptor | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    viewport = new FakeVisualViewport();
    input = document.createElement('input');
    target = document.createElement('div');
    document.body.append(input, target);
    originalVisualViewport = Object.getOwnPropertyDescriptor(
      window,
      'visualViewport',
    );
    originalInnerHeight = Object.getOwnPropertyDescriptor(
      window,
      'innerHeight',
    );
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: viewport,
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 844,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    input.remove();
    target.remove();
    if (originalVisualViewport) {
      Object.defineProperty(window, 'visualViewport', originalVisualViewport);
    } else {
      delete (window as unknown as { visualViewport?: unknown }).visualViewport;
    }
    if (originalInnerHeight) {
      Object.defineProperty(window, 'innerHeight', originalInnerHeight);
    }
  });

  function renderHookWithTarget() {
    const ref = { current: target };
    return renderHook(() => useKeyboardInset(ref));
  }

  function resizeKeyboard(keyboardHeight: number, offsetTop = 0) {
    viewport.height = 844 - keyboardHeight;
    viewport.offsetTop = offsetTop;
    viewport.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(16);
  }

  it('moves the target above the keyboard while typing', () => {
    renderHookWithTarget();
    input.focus();
    resizeKeyboard(320);

    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('320px');
  });

  it('uses visualViewport offset when Safari pans the page', () => {
    renderHookWithTarget();
    input.focus();
    resizeKeyboard(320, 120);

    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('200px');
  });

  it('ignores small viewport changes and pinch zoom', () => {
    renderHookWithTarget();
    input.focus();
    resizeKeyboard(40);
    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('0px');

    viewport.scale = 1.5;
    resizeKeyboard(320);
    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('0px');
  });

  it('keeps the inset at zero when no text input is focused', () => {
    renderHookWithTarget();
    resizeKeyboard(320);

    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('0px');
  });

  it('restores zero inset after blur and cleans up on unmount', () => {
    const { unmount } = renderHookWithTarget();
    input.focus();
    resizeKeyboard(320);
    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('320px');

    input.blur();
    vi.advanceTimersByTime(16);
    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('0px');

    unmount();
    expect(target.style.getPropertyValue('--keyboard-inset')).toBe('');
  });
});
