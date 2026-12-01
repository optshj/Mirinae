import koffi from 'koffi';
import type { BrowserWindow } from 'electron';
import * as Sentry from '@sentry/electron/main';

const user32 = koffi.load('user32.dll');
const FindWindowW = user32.func('intptr __stdcall FindWindowW(str16 cls, str16 title)');
const FindWindowExW = user32.func('intptr __stdcall FindWindowExW(intptr parent, intptr after, str16 cls, str16 title)');
const GetWindowLongPtrW = user32.func('intptr __stdcall GetWindowLongPtrW(intptr hwnd, int index)');
const SetWindowLongPtrW = user32.func('intptr __stdcall SetWindowLongPtrW(intptr hwnd, int index, intptr value)');
const SetParent = user32.func('intptr __stdcall SetParent(intptr child, intptr parent)');
const SetWindowPos = user32.func('bool __stdcall SetWindowPos(intptr hwnd, intptr after, int x, int y, int cx, int cy, uint flags)');
const SetForegroundWindow = user32.func('bool __stdcall SetForegroundWindow(intptr hwnd)');
const SetFocus = user32.func('intptr __stdcall SetFocus(intptr hwnd)');
const SetLayeredWindowAttributes = user32.func('bool __stdcall SetLayeredWindowAttributes(intptr hwnd, uint key, uint8 alpha, uint flags)');

const GWL_STYLE = -16;
const GWL_EXSTYLE = -20;
const WS_EX_LAYERED = 0x80000;
const LWA_ALPHA = 0x2;
const WS_CHILD = 0x40000000;
const WS_POPUP = 0x80000000;
const HWND_TOP = 0;
const SWP_NOSIZE_NOMOVE_NOACTIVATE = 0x0001 | 0x0002 | 0x0010;

function findIconHost() {
  const progman = FindWindowW('Progman', null);
  if (FindWindowExW(progman, 0, 'SHELLDLL_DefView', null)) return progman;

  for (let worker = FindWindowExW(0, 0, 'WorkerW', null); worker; worker = FindWindowExW(0, worker, 'WorkerW', null)) {
    if (FindWindowExW(worker, 0, 'SHELLDLL_DefView', null)) return worker;
  }
  return progman;
}

export function attachWallpaper(window: BrowserWindow) {
  const hwnd = Number(window.getNativeWindowHandle().readBigUInt64LE(0));
  const host = findIconHost();

  if (!host) {
    Sentry.captureMessage('바탕화면 부착 실패: Progman을 찾지 못함', 'warning');
    return;
  }
  Sentry.setTag('icon_host', host === FindWindowW('Progman', null) ? 'progman' : 'workerw');

  const style = Number(GetWindowLongPtrW(hwnd, GWL_STYLE));
  SetWindowLongPtrW(hwnd, GWL_STYLE, (style & ~WS_POPUP) | WS_CHILD);
  if (!SetParent(hwnd, host)) {
    SetWindowLongPtrW(hwnd, GWL_STYLE, style); // 부모 없는 자식 창으로 남지 않게 되돌린다
    Sentry.captureMessage('바탕화면 부착 실패: SetParent', 'warning');
    return;
  }
  SetWindowPos(hwnd, HWND_TOP, 0, 0, 0, 0, SWP_NOSIZE_NOMOVE_NOACTIVATE);
  SetWindowLongPtrW(hwnd, GWL_EXSTYLE, Number(GetWindowLongPtrW(hwnd, GWL_EXSTYLE)) | WS_EX_LAYERED);
  SetLayeredWindowAttributes(hwnd, 0, 255, LWA_ALPHA);

  window.webContents.on('input-event', (_, input) => {
    if (input.type !== 'mouseDown') return;
    SetForegroundWindow(host);
    SetFocus(hwnd);
  });
}
