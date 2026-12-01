import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMiniViewClickArea } from './useMiniViewClickArea';

describe('useMiniViewClickArea', () => {
  let notifyResize: () => void;
  const element = document.createElement('div');
  element.getBoundingClientRect = () => DOMRect.fromRect({ x: 712, y: 0, width: 448, height: 409 });

  beforeEach(() => {
    window.api.setClickArea = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notifyResize = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
  });
  afterEach(() => {
    document.documentElement.classList.remove('mini-view');
    vi.unstubAllGlobals();
  });

  it('미니뷰면 달력 영역을, 아니면 창 전체(null)를 보낸다', () => {
    renderHook(() => useMiniViewClickArea({ current: element }));

    notifyResize();
    expect(window.api.setClickArea).toHaveBeenLastCalledWith(null);

    document.documentElement.classList.add('mini-view');
    notifyResize();
    expect(window.api.setClickArea).toHaveBeenLastCalledWith(expect.objectContaining({ x: 712, y: 0, width: 448, height: 409 }));
  });
});
