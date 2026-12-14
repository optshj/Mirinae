import dayjs from 'dayjs';
import { Check } from 'lucide-react';
import { useUpdateTask } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';

export function TaskCheck({ task, onToggled }: { task: Task; onToggled?: (completed: boolean) => void }) {
  const { updateTask } = useUpdateTask();
  const done = task.status === 'completed';

  const toggle = () => {
    const status = done ? 'needsAction' : 'completed';
    updateTask({ task, patch: { status } });
    posthog.capture(done ? 'uncomplete_task' : 'complete_task');
    showUndoToast('success', done ? '미완료로 표시했어요' : '할 일을 완료했어요', () => updateTask({ task: { ...task, status }, patch: { status: task.status } }));
    onToggled?.(!done);
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? '미완료로 표시하기' : '할 일 완료하기'}
      onClick={(e) => {
        e.stopPropagation();
        toggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        'flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors',
        done ? 'border-zinc-400 bg-zinc-400 text-white dark:border-zinc-500 dark:bg-zinc-500' : 'hover:border-main-color border-zinc-400 dark:border-zinc-500'
      )}
    >
      {done && <Check strokeWidth={3} className="size-3" />}
    </button>
  );
}

interface TaskRowProps extends Omit<React.ComponentProps<'div'>, 'onClick'> {
  task: Task;
  onToggled?: (completed: boolean) => void;
  onOpen: () => void;
  showDue?: boolean;
  indent?: boolean;
}
export function TaskRow({ task, onToggled, onOpen, showDue = false, indent = false, className, ...props }: TaskRowProps) {
  const done = task.status === 'completed';
  const dueDate = task.due?.slice(0, 10) ?? '';
  const overdue = !done && dueDate !== '' && dueDate < dayjs().format('YYYY-MM-DD');
  return (
    <div
      {...props}
      onClick={onOpen}
      className={cn('flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5', indent && 'ml-7', className)}
    >
      <TaskCheck task={task} onToggled={onToggled} />
      <div className={cn('min-w-0 flex-1', done && 'opacity-50')}>
        <span className={cn('text-primary block truncate text-sm', done && 'line-through decoration-current/40')}>{task.title || '(제목 없음)'}</span>
        {task.notes && <span className="text-secondary block truncate text-xs">{task.notes}</span>}
      </div>
      {showDue && dueDate && (
        <span className={cn('shrink-0 rounded-md bg-black/5 px-1.5 py-0.5 text-xs tabular-nums dark:bg-white/10', overdue ? 'text-red-500' : 'text-secondary')}>
          {dayjs(dueDate).format('M월 D일')}
        </span>
      )}
    </div>
  );
}
