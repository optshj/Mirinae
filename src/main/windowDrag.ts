import { screen, type Point, type Rectangle } from 'electron';

/** 'move'는 이동, 나머지는 끄는 가장자리(n/s/e/w)와 모서리 조합 */
export type DragEdge = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const DRAG_EDGES: readonly DragEdge[] = ['move', 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

// ponytail: 헤더 아이콘이 한 줄에 들어가는 대략값. 레이아웃이 바뀌면 같이 조정
export const MIN_SIZE = { width: 560, height: 420 };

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

let session: { edge: DragEdge; start: Rectangle; cursor: Point } | null = null;

/** start는 화면 절대 좌표(DIP) bounds */
export function beginDrag(edge: DragEdge, start: Rectangle) {
  session = { edge, start, cursor: screen.getCursorScreenPoint() };
}

/** 진행 중인 드래그의 다음 bounds (화면 절대 좌표). 드래그 중이 아니면 null */
export function nextDragBounds(): Rectangle | null {
  if (!session) return null;
  const cursor = screen.getCursorScreenPoint();
  return dragBounds(session.start, session.edge, cursor.x - session.cursor.x, cursor.y - session.cursor.y);
}

export function endDrag() {
  session = null;
}
