import { posthog } from '@/shared/lib/posthog';

export type DragEdge = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/**
 * pointerdown에서 불러 창 이동·크기 조절을 시작한다. 창은 바탕화면에 붙은 채로 움직인다.
 * 포인터를 잡아 두므로 커서가 창 밖으로 나가도 이어지고, 놓거나 포인터를 잃으면(Alt+Tab 등) 끝난다.
 */
export function startWindowDrag(e: React.PointerEvent<HTMLElement>, edge: DragEdge) {
  if (e.button !== 0) return;
  e.preventDefault();
  const target = e.currentTarget;
  target.setPointerCapture(e.pointerId);
  window.api.windowDragStart(edge);
  if (edge !== 'move') document.documentElement.classList.add('resizing');

  let frame = 0;
  let moved = false;
  const onMove = () => {
    moved = true;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      window.api.windowDragMove();
    });
  };
  const onEnd = async () => {
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('lostpointercapture', onEnd);
    cancelAnimationFrame(frame);
    document.documentElement.classList.remove('resizing');
    const bounds = await window.api.windowDragEnd();
    if (moved) posthog.capture('window_moved', { ...bounds, edge });
  };

  target.addEventListener('pointermove', onMove);
  // pointerup도 포인터 캡처를 풀기 때문에 lostpointercapture 하나로 정상 종료와 취소를 같이 받는다
  target.addEventListener('lostpointercapture', onEnd);
}
