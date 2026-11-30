import { screen, type BrowserWindow, type Rectangle } from 'electron';
import { store } from './store';

// 창 위치·크기는 이 모듈로만 다룬다. 밖에서 쓰는 bounds는 전부 화면 절대 좌표(DIP)이고,
// 바탕화면에 붙은 창의 좌표계(가상 화면 원점 기준) 변환과 저장은 안에서 처리한다.
export const MIN_SIZE = { width: 560, height: 420 };
const RESET_SIZE = { width: 1200, height: 800 };

const shiftByVirtualOrigin = (bounds: Rectangle, sign: 1 | -1): Rectangle => {
  const origins = screen.getAllDisplays().map((display) => screen.dipToScreenRect(null, display.bounds));
  const minX = Math.min(...origins.map((origin) => origin.x));
  const minY = Math.min(...origins.map((origin) => origin.y));
  const physical = screen.dipToScreenRect(null, bounds);
  return screen.screenToDipRect(null, { ...physical, x: physical.x + sign * minX, y: physical.y + sign * minY });
};

const getWindowBounds = (win: BrowserWindow) => shiftByVirtualOrigin(win.getBounds(), 1);

/** 붙은 창을 화면 절대 좌표 bounds로 옮긴다 */
export const setWindowBounds = (win: BrowserWindow, bounds: Rectangle) => win.setBounds(shiftByVirtualOrigin(bounds, -1));

const saveWindowBounds = (win: BrowserWindow) => {
  const bounds = getWindowBounds(win);
  store.set('window-bounds', bounds);
  return bounds;
};

/** 이동(헤더 drag 영역)·크기 조절(가장자리)은 OS가 한다. 놓으면 저장하고, 렌더러가 window_moved 애널리틱스를 남기도록 알린다 */
export function saveOnMoveOrResize(win: BrowserWindow) {
  const save = (kind: 'move' | 'resize') => win.webContents.send('window-bounds-saved', { ...saveWindowBounds(win), kind });
  win.on('moved', () => save('move'));
  win.on('resized', () => save('resize'));
}

/** 저장된 좌표가 현재 모니터 밖(듀얼 → 단일)이면 가장 가까운 모니터 작업영역 안으로 당긴다 */
const clampToDisplay = (bounds: Rectangle): Rectangle => {
  const area = screen.getDisplayMatching(bounds).bounds;
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  const x = Math.min(Math.max(bounds.x, area.x), area.x + area.width - width);
  const y = Math.min(Math.max(bounds.y, area.y), area.y + area.height - height);
  return { x, y, width, height };
};

/** 시작할 때 쓸 bounds. 저장값을 현재 모니터 안으로 맞춘다 */
export function loadWindowBounds(): Rectangle {
  const saved = store.get('window-bounds');
  return clampToDisplay({
    x: saved.x || 0,
    y: saved.y || 0,
    width: saved.width,
    height: saved.height || screen.getPrimaryDisplay().workAreaSize.height
  });
}

/** 주 모니터 가운데 기본 크기로 되돌리고 저장한다 (트레이 "위치 초기화") */
export function resetWindowBounds(win: BrowserWindow) {
  const area = screen.getPrimaryDisplay().workArea;
  setWindowBounds(win, {
    ...RESET_SIZE,
    x: Math.round(area.x + (area.width - RESET_SIZE.width) / 2),
    y: Math.round(area.y + (area.height - RESET_SIZE.height) / 2)
  });
  saveWindowBounds(win);
}
