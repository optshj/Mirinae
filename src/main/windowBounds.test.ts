import { describe, expect, it, vi } from 'vitest';
import { dragBounds, MIN_SIZE } from './windowBounds';
vi.mock('./store', () => ({ store: {} }));

const start = { x: 100, y: 100, width: 800, height: 600 };

describe('dragBounds', () => {
  it('move는 크기를 유지하고 위치만 옮긴다', () => {
    expect(dragBounds(start, 'move', -30, 20)).toEqual({ x: 70, y: 120, width: 800, height: 600 });
  });

  it('왼쪽·위 가장자리를 끌면 반대쪽(오른쪽·아래)이 고정된다', () => {
    expect(dragBounds(start, 'nw', 50, 40)).toEqual({ x: 150, y: 140, width: 750, height: 560 });
  });

  it('최소 크기 아래로는 줄지 않고, 고정된 쪽도 밀리지 않는다', () => {
    expect(dragBounds(start, 'w', 1000, 0)).toEqual({ x: 100 + 800 - MIN_SIZE.width, y: 100, width: MIN_SIZE.width, height: 600 });
    expect(dragBounds(start, 'se', -1000, -1000)).toEqual({ x: 100, y: 100, ...MIN_SIZE });
  });
});
