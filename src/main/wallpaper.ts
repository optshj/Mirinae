import koffi from 'koffi';
import type { BrowserWindow } from 'electron';

// 창을 바탕화면 아이콘 레이어(SHELLDLL_DefView)와 같은 부모 아래, 아이콘 위에 자식 창으로 붙인다.
// - 바탕화면의 일부라 Win+D에도 남고, Win+D 토글(다시 눌러 창 복원)도 깨지지 않는다.
// - 아이콘보다 위라 마우스·휠·키 입력을 OS가 직접 준다 (입력 전달 불필요).
// - 대신 창이 덮은 자리의 아이콘은 가려진다.
const user32 = koffi.load('user32.dll');
const FindWindowW = user32.func('intptr __stdcall FindWindowW(str16 cls, str16 title)');
const FindWindowExW = user32.func('intptr __stdcall FindWindowExW(intptr parent, intptr after, str16 cls, str16 title)');
const GetWindowLongPtrW = user32.func('intptr __stdcall GetWindowLongPtrW(intptr hwnd, int index)');
const SetWindowLongPtrW = user32.func('intptr __stdcall SetWindowLongPtrW(intptr hwnd, int index, intptr value)');
const SetParent = user32.func('intptr __stdcall SetParent(intptr child, intptr parent)');
const SetWindowPos = user32.func('bool __stdcall SetWindowPos(intptr hwnd, intptr after, int x, int y, int cx, int cy, uint flags)');
const SetForegroundWindow = user32.func('bool __stdcall SetForegroundWindow(intptr hwnd)');
const SetFocus = user32.func('intptr __stdcall SetFocus(intptr hwnd)');

const GWL_STYLE = -16;
const WS_CHILD = 0x40000000;
const WS_POPUP = 0x80000000;
const HWND_TOP = 0;
const SWP_NOSIZE_NOMOVE_NOACTIVATE = 0x0001 | 0x0002 | 0x0010;

const hwndOf = (window: BrowserWindow) => Number(window.getNativeWindowHandle().readBigUInt64LE(0));

/** 아이콘 레이어를 담은 창. 보통 Progman이고, 다른 배경화면 앱이 WorkerW를 만들었으면 그 WorkerW다. */
function findIconHost() {
  const progman = FindWindowW('Progman', null);
  if (FindWindowExW(progman, 0, 'SHELLDLL_DefView', null)) return progman;

  for (let worker = FindWindowExW(0, 0, 'WorkerW', null); worker; worker = FindWindowExW(0, worker, 'WorkerW', null)) {
    if (FindWindowExW(worker, 0, 'SHELLDLL_DefView', null)) return worker;
  }
  return progman;
}

let isAttached = false;

/** 앱 시작 때 한 번 붙인다. 이동·크기 조절도 붙은 채로 한다 (windowBounds.ts) */
export function attachWallpaper(window: BrowserWindow) {
  if (isAttached) return;
  isAttached = true;
  const hwnd = hwndOf(window);
  const host = findIconHost();

  // WS_CHILD가 없으면 부모만 바뀌고 입력이 렌더러까지 오지 않는다
  SetWindowLongPtrW(hwnd, GWL_STYLE, (Number(GetWindowLongPtrW(hwnd, GWL_STYLE)) & ~WS_POPUP) | WS_CHILD);
  SetParent(hwnd, host);
  SetWindowPos(hwnd, HWND_TOP, 0, 0, 0, 0, SWP_NOSIZE_NOMOVE_NOACTIVATE);

  // 다른 창 아래의 자식 창이라 클릭해도 키보드 포커스가 따라오지 않는다 (다른 앱에 남거나 아이콘 목록으로 간다).
  // 클릭 직후 바탕화면을 활성화하고 포커스를 가져온다. 방금 입력을 받은 프로세스라 포그라운드 전환이 허용된다.
  window.webContents.on('input-event', (_, input) => {
    if (input.type !== 'mouseDown') return;
    SetForegroundWindow(host);
    setTimeout(() => SetFocus(hwnd), 50);
  });
}
