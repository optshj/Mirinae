import { screen, type BrowserWindow, type Point, type Rectangle } from 'electron';
import { store } from './store';

// 창 위치·크기는 이 모듈로만 다룬다. 밖에서 쓰는 bounds는 전부 화면 절대 좌표(DIP)이고,
// 바탕화면에 붙은 창의 좌표계(가상 화면 원점 기준) 변환과 저장은 안에서 처리한다.

/** 'move'는 이동, 나머지는 끄는 가장자리(n/s/e/w)와 모서리 조합 */
export type DragEdge = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const DRAG_EDGES: readonly DragEdge[] = ['move', 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

// ponytail: 헤더 아이콘이 한 줄에 들어가는 대략값. 레이아웃이 바뀌면 같이 조정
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

/** 드래그 시작 시 창 bounds와 커서 이동량(dx, dy)으로 새 bounds를 구한다. 반대쪽 가장자리는 고정한다. */
export function dragBounds(start: Rectangle, edge: DragEdge, dx: number, dy: number): Rectangle {
  if (edge === 'move') return { ...start, x: start.x + dx, y: start.y + dy };

  let { x, y, width, height } = start;
  if (edge.includes('e')) width = Math.max(MIN_SIZE.width, start.width + dx);
  if (edge.includes('s')) height = Math.max(MIN_SIZE.height, start.height + dy);
  if (edge.includes('w')) {
    width = Math.max(MIN_SIZE.width, start.width - dx);
    x = start.x + start.width - width;
  }
  if (edge.includes('n')) {
    height = Math.max(MIN_SIZE.height, start.height - dy);
    y = start.y + start.height - height;
  }
  return { x, y, width, height };
}

// 커서는 메인이 직접 읽는다. 렌더러는 "시작·움직임·끝"만 알린다
let drag: { edge: DragEdge; start: Rectangle; cursor: Point } | null = null;

export function beginDrag(win: BrowserWindow, edge: DragEdge) {
  drag = { edge, start: getWindowBounds(win), cursor: screen.getCursorScreenPoint() };
}

export function dragMove(win: BrowserWindow) {
  if (!drag) return;
  const cursor = screen.getCursorScreenPoint();
  setWindowBounds(win, dragBounds(drag.start, drag.edge, cursor.x - drag.cursor.x, cursor.y - drag.cursor.y));
}

/** 드래그를 끝내고 최종 bounds를 저장해 돌려준다 */
export function endDrag(win: BrowserWindow) {
  drag = null;
  return saveWindowBounds(win);
}
