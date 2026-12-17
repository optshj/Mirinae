import dayjs from 'dayjs';
import { cn } from '@/shared/lib/utils';
import { Task } from '@/shared/types/TaskType';

interface TaskChipProps {
  task: Task;
  date: string;
  weekStart: string;
  lane: number;
  onClick: (date: Date) => void;
  onPointerDown?: (e: React.PointerEvent, task: Task) => void;
  dimmed?: boolean;
  interactive?: boolean;
}

/** 달력 칸 안의 할 일. 앞의 원은 상태 표시일 뿐 여기서 체크하지 않는다(체크는 날짜 모달에서). */
export function TaskChip({ task, date, weekStart, lane, onClick, onPointerDown, dimmed = false, interactive = true }: TaskChipProps) {
  const done = task.status === 'completed';
  const overdue = !done && date < dayjs().format('YYYY-MM-DD');

  return (
    <div
      className={cn(
        'flex max-h-5 min-w-0 items-center gap-1 rounded-sm px-1 text-xs ring-1 ring-inset',
        overdue ? 'ring-red-400' : 'ring-black/10 dark:ring-white/15',
        interactive ? 'pointer-events-auto' : 'pointer-events-none',
        onPointerDown && 'cursor-grab',
        dimmed ? 'opacity-30' : done && 'opacity-50'
      )}
      style={{
        gridColumnStart: dayjs(date).diff(weekStart, 'day') + 1,
        gridRowStart: lane + 1,
        marginLeft: 6,
        marginRight: 6
      }}
      data-task={task.title}
      onClick={() => onClick(new Date(date))}
      onPointerDown={(e) => onPointerDown?.(e, task)}
    >
      <i className="size-2 shrink-0 rounded-full border border-zinc-400 dark:border-zinc-500" />
      <span className={cn('truncate', done ? 'text-secondary line-through' : 'text-primary')}>{task.title || '(제목 없음)'}</span>
    </div>
  );
}
