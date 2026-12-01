import type { BrowserWindow, Rectangle } from 'electron';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

// 주 모니터(0,0) 위에 보조 모니터가 있는 배치: 가상 화면 원점이 (0,-1080)이라 Progman 기준 좌표가 1080 어긋난다
const PRIMARY = { x: 0, y: 0, width: 1920, height: 1080 };
const TOP = { x: 10, y: -1080, width: 1920, height: 1080 };
const inside = (area: Rectangle, b: Rectangle) => b.x + b.width / 2 >= area.x && b.x + b.width / 2 < area.x + area.width && b.y + b.height / 2 >= area.y && b.y + b.height / 2 < area.y + area.height;

vi.mock('electron', () => ({
  screen: {
    getAllDisplays: () => [{ bounds: PRIMARY }, { bounds: TOP }],
    getPrimaryDisplay: () => ({ bounds: PRIMARY, workArea: { ...PRIMARY, height: 1040 } }),
    getDisplayMatching: (b: Rectangle) => ({ bounds: inside(TOP, b) ? TOP : PRIMARY }),
    dipToScreenRect: (_: null, rect: Rectangle) => rect, // 배율 100%
    screenToDipRect: (_: null, rect: Rectangle) => rect
  }
}));
const store = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock('./store', () => ({ store }));

import { loadWindowBounds, resetWindowBounds, saveOnMoveOrResize, setWindowBounds } from './windowBounds';

function fakeWindow(bounds = { x: 0, y: 0, width: 0, height: 0 }) {
  const handlers: Record<string, () => void> = {};
  const win = { setBounds: vi.fn(), getBounds: () => bounds, on: (event: string, fn: () => void) => (handlers[event] = fn) };
  return { win: win as unknown as BrowserWindow & { setBounds: ReturnType<typeof vi.fn> }, handlers };
}

describe('windowBounds', () => {
  const platform = process.platform;
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(process, 'platform', { value: 'win32' });
  });
  afterAll(() => Object.defineProperty(process, 'platform', { value: platform }));

  it('mac은 바탕화면에 붙이지 않으므로 좌표를 옮기지 않는다', () => {
    Object.defineProperty(process, 'platform', { value: 'darwin' });
    const win = { setBounds: vi.fn() } as unknown as BrowserWindow & { setBounds: ReturnType<typeof vi.fn> };
    setWindowBounds(win, { x: 100, y: 100, width: 800, height: 600 });
    expect(win.setBounds).toHaveBeenCalledWith({ x: 100, y: 100, width: 800, height: 600 });
  });

  it('화면 좌표를 Progman 기준 좌표로 옮겨서 놓는다', () => {
    const { win } = fakeWindow();
    setWindowBounds(win, { x: 100, y: 100, width: 800, height: 600 });
    expect(win.setBounds).toHaveBeenCalledWith({ x: 100, y: 1180, width: 800, height: 600 });
  });

  it('이동·크기 조절이 끝나면 화면 좌표로 되돌려 저장한다', () => {
    const { win, handlers } = fakeWindow({ x: 100, y: 1180, width: 800, height: 600 });
    saveOnMoveOrResize(win);

    handlers.moved();
    expect(store.set).toHaveBeenCalledWith('window-bounds', { x: 100, y: 100, width: 800, height: 600 });
    handlers.resized();
    expect(store.set).toHaveBeenCalledTimes(2);
  });

  it('저장된 위치가 모니터 밖으로 나가 있으면 모니터 안으로 당긴다', () => {
    store.get.mockReturnValue({ x: 1800, y: 900, width: 400, height: 400 });
    expect(loadWindowBounds()).toEqual({ x: 1520, y: 680, width: 400, height: 400 });
  });

  it('저장된 크기가 모니터보다 크면 모니터 크기로 줄인다', () => {
    store.get.mockReturnValue({ x: 0, y: 0, width: 3000, height: 2000 });
    expect(loadWindowBounds()).toEqual(PRIMARY);
  });

  it('위 모니터에 저장된 위치는 그대로 쓴다', () => {
    store.get.mockReturnValue({ x: 100, y: -900, width: 800, height: 600 });
    expect(loadWindowBounds()).toEqual({ x: 100, y: -900, width: 800, height: 600 });
  });

  it('위치 초기화는 주 모니터 작업 영역 가운데 1200×800으로 놓고 저장한다', () => {
    const { win } = fakeWindow({ x: 360, y: 1200, width: 1200, height: 800 });
    resetWindowBounds(win);

    expect(win.setBounds).toHaveBeenCalledWith({ x: 360, y: 1200, width: 1200, height: 800 });
    expect(store.set).toHaveBeenCalledWith('window-bounds', { x: 360, y: 120, width: 1200, height: 800 });
  });
});
