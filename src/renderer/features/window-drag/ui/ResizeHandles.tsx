import { startWindowDrag, type DragEdge } from '../model/startWindowDrag';

// 창 가장자리에 보이지 않는 손잡이를 깔아 끌어서 크기를 바꾼다. 미니뷰는 캘린더 폭이 CSS로 고정돼 있어 숨긴다.
const HANDLES: Array<{ edge: DragEdge; className: string }> = [
  { edge: 'n', className: 'inset-x-3 top-0 h-1.5 cursor-ns-resize' },
  { edge: 's', className: 'inset-x-3 bottom-0 h-1.5 cursor-ns-resize' },
  { edge: 'w', className: 'inset-y-3 left-0 w-1.5 cursor-ew-resize' },
  { edge: 'e', className: 'inset-y-3 right-0 w-1.5 cursor-ew-resize' },
  { edge: 'nw', className: 'top-0 left-0 size-3 cursor-nwse-resize' },
  { edge: 'se', className: 'right-0 bottom-0 size-3 cursor-nwse-resize' },
  { edge: 'ne', className: 'top-0 right-0 size-3 cursor-nesw-resize' },
  { edge: 'sw', className: 'bottom-0 left-0 size-3 cursor-nesw-resize' }
];

export function ResizeHandles() {
  return (
    <div className="[html.mini-view_&]:hidden">
      {HANDLES.map(({ edge, className }) => (
        <div key={edge} aria-hidden className={`absolute z-50 ${className}`} onPointerDown={(e) => startWindowDrag(e, edge)} />
      ))}
    </div>
  );
}
