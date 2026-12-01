import type { BrowserWindow } from 'electron';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

// koffi로 불러오는 user32 함수들을 이름별 목으로 바꾼다
const user32 = vi.hoisted(() => {
  const names = ['FindWindowW', 'FindWindowExW', 'GetWindowLongPtrW', 'SetWindowLongPtrW', 'SetParent', 'SetWindowPos', 'SetForegroundWindow', 'SetFocus', 'SetLayeredWindowAttributes'];
  return Object.fromEntries(names.map((name) => [name, vi.fn()]));
});
vi.mock('koffi', () => ({
  default: { load: () => ({ func: (signature: string) => user32[signature.match(/__stdcall (\w+)/)![1]] }) }
}));
vi.mock('@sentry/electron/main', () => ({ captureMessage: vi.fn(), setTag: vi.fn() }));

import * as Sentry from '@sentry/electron/main';
import { attachWallpaper } from './wallpaper';

const HWND = 100;
const PROGMAN = 1;
const WORKERW = 5;
const DEFVIEW = 2;
const WS_VISIBLE = 0x10000000;
const WS_POPUP = 0x80000000;
const WS_CHILD = 0x40000000;

function fakeWindow() {
  const handle = Buffer.alloc(8);
  handle.writeBigUInt64LE(BigInt(HWND));
  const handlers: Record<string, (...args: unknown[]) => void> = {};
  const window = { getNativeWindowHandle: () => handle, webContents: { on: (event: string, fn: () => void) => (handlers[event] = fn) } };
  return { window: window as unknown as BrowserWindow, handlers };
}

/** defViewParent: 아이콘 목록(SHELLDLL_DefView)을 담은 창 */
function desktop({ progman = PROGMAN, defViewParent = PROGMAN, setParentOk = true } = {}) {
  user32.FindWindowW.mockReturnValue(progman);
  user32.FindWindowExW.mockImplementation((parent: number, after: number, cls: string) => {
    if (cls === 'SHELLDLL_DefView') return parent === defViewParent ? DEFVIEW : 0;
    if (cls === 'WorkerW') return parent === 0 && after === 0 && defViewParent === WORKERW ? WORKERW : 0;
    return 0;
  });
  user32.GetWindowLongPtrW.mockImplementation((_: number, index: number) => (index === -16 ? WS_POPUP | WS_VISIBLE : 0));
  user32.SetParent.mockReturnValue(setParentOk ? PROGMAN : 0);
}

describe('attachWallpaper', () => {
  const platform = process.platform;
  afterAll(() => Object.defineProperty(process, 'platform', { value: platform }));
  beforeEach(() => {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    Object.values(user32).forEach((fn) => fn.mockReset());
    vi.mocked(Sentry.captureMessage).mockReset();
    vi.mocked(Sentry.setTag).mockReset();
  });

  it('Progman 아래 자식 창으로 붙이고 레이어드 창으로 만든다', () => {
    desktop();
    attachWallpaper(fakeWindow().window);

    expect(user32.SetWindowLongPtrW).toHaveBeenCalledWith(HWND, -16, WS_VISIBLE | WS_CHILD); // POPUP → CHILD
    expect(user32.SetParent).toHaveBeenCalledWith(HWND, PROGMAN);
    expect(user32.SetWindowLongPtrW).toHaveBeenCalledWith(HWND, -20, 0x80000); // WS_EX_LAYERED
    expect(user32.SetLayeredWindowAttributes).toHaveBeenCalledWith(HWND, 0, 255, 0x2);
    expect(Sentry.setTag).toHaveBeenCalledWith('icon_host', 'progman');
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it('다른 배경화면 앱이 아이콘 목록을 WorkerW로 옮겼으면 그 WorkerW에 붙는다', () => {
    desktop({ defViewParent: WORKERW });
    attachWallpaper(fakeWindow().window);

    expect(user32.SetParent).toHaveBeenCalledWith(HWND, WORKERW);
    expect(Sentry.setTag).toHaveBeenCalledWith('icon_host', 'workerw');
  });

  it('Progman이 없으면 붙이지 않고 Sentry에 알린다', () => {
    desktop({ progman: 0, defViewParent: -1 });
    attachWallpaper(fakeWindow().window);

    expect(user32.SetParent).not.toHaveBeenCalled();
    expect(user32.SetWindowLongPtrW).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).toHaveBeenCalledWith(expect.stringContaining('Progman'), 'warning');
  });

  it('SetParent가 실패하면 창 스타일을 되돌리고 Sentry에 알린다', () => {
    desktop({ setParentOk: false });
    attachWallpaper(fakeWindow().window);

    expect(user32.SetWindowLongPtrW).toHaveBeenLastCalledWith(HWND, -16, (WS_POPUP | WS_VISIBLE) >> 0);
    expect(user32.SetLayeredWindowAttributes).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).toHaveBeenCalledWith(expect.stringContaining('SetParent'), 'warning');
  });

  it('Windows가 아니면 user32를 부르지 않고 그냥 둔다 (mac에서 죽지 않음)', () => {
    Object.defineProperty(process, 'platform', { value: 'darwin' });
    attachWallpaper(fakeWindow().window);
    Object.values(user32).forEach((fn) => expect(fn).not.toHaveBeenCalled());
  });

  it('마우스를 누를 때만 바탕화면을 활성화하고 키보드 포커스를 가져온다', () => {
    desktop();
    const { window, handlers } = fakeWindow();
    attachWallpaper(window);

    handlers['input-event'](null, { type: 'mouseMove' });
    expect(user32.SetFocus).not.toHaveBeenCalled();

    handlers['input-event'](null, { type: 'mouseDown' });
    expect(user32.SetForegroundWindow).toHaveBeenCalledWith(PROGMAN);
    expect(user32.SetFocus).toHaveBeenCalledWith(HWND);
  });
});
