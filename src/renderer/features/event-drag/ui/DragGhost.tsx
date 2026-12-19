import { createPortal } from 'react-dom';
import { EventList, EventSegment } from '@/entities/event';
import { TaskChip } from '@/entities/task';
import { Task } from '@/shared/types/TaskType';

interface DragGhostProps {
  seg?: EventSegment;
  task?: Task;
  grabDate: string;
  ghost: { width: number; height: number; offsetX: number; offsetY: number };
  ghostRef: React.RefObject<HTMLDivElement | null>;
  posRef: React.RefObject<{ x: number; y: number }>;
}
export function DragGhost({ seg, task, grabDate, ghost, ghostRef, posRef }: DragGhostProps) {
  return createPortal(
    <div
      ref={ghostRef}
      className="pointer-events-none fixed z-50"
      style={{
        width: ghost.width,
        height: ghost.height,
        left: posRef.current.x - ghost.offsetX,
        top: posRef.current.y - ghost.offsetY
      }}
    >
      {seg && <EventList seg={seg} weekStart={seg.start} onClick={() => {}} interactive={false} />}
      {task && <TaskChip task={task} date={grabDate} weekStart={grabDate} lane={0} onClick={() => {}} interactive={false} />}
    </div>,
    document.body
  );
}
