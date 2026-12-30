import dayjs from 'dayjs';
import { Check, X } from 'lucide-react';
import { toDue, useAddTask, useDeleteTask, useUpdateTask } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { Task } from '@/shared/types/TaskType';

function useToggleTask(task: Task, onToggled?: (completed: boolean) => void) {
  const { updateTask } = useUpdateTask();
  const done = task.status === 'completed';

  return () => {
    const status: Task['status'] = done ? 'needsAction' : 'completed';
    const movesToToday = !done && !task.due && !task.parent;
    const patch = movesToToday ? { status, due: toDue(dayjs().format('YYYY-MM-DD')) } : { status };
    const undoPatch = movesToToday ? { status: task.status, due: '' } : { status: task.status };
    const completedMessage = movesToToday ? '완료해서 오늘 날짜에 추가했어요' : '할 일을 완료했어요';

    updateTask({ task, patch });
    posthog.capture(done ? 'uncomplete_task' : 'complete_task');
    showUndoToast('success', done ? '미완료로 표시했어요' : completedMessage, () => updateTask({ task: { ...task, ...patch }, patch: undoPatch }));
    onToggled?.(!done);
  };
}

/** 즉시 삭제하고 되돌리기 토스트를 띄운다. 되돌리기는 같은 내용으로 다시 만든다 */
function useRemoveTask() {
  const { deleteTaskAsync } = useDeleteTask();
  const { addTask } = useAddTask();

  return (task: Task) => {
    const deleted = deleteTaskAsync(task);
    deleted.catch(() => {});
    posthog.capture('delete_task');
    showUndoToast('error', '할 일을 삭제했어요', () => {
      const { title, notes, due, status } = task;
      deleted.then(() => addTask({ listId: task.listId, input: { title, notes, due, status } })).catch(() => {});
    });
  };
}

export function TaskCheck({ task, onToggled }: { task: Task; onToggled?: (completed: boolean) => void }) {
  const toggle = useToggleTask(task, onToggled);
  const done = task.status === 'completed';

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
        'flex size-4 shrink-0 items-center justify-center rounded border-[1.5px] transition-colors',
        done ? 'border-zinc-400 bg-zinc-400 text-white dark:border-zinc-500 dark:bg-zinc-500' : 'hover:border-main-color border-zinc-400 dark:border-zinc-500'
      )}
    >
      {done && <Check strokeWidth={3} className="size-3" />}
    </button>
  );
}

/** 날짜 없는 할 일 줄 끝의 작은 삭제 버튼. TaskCheck처럼 줄의 클릭·끌기로 이어지지 않게 막는다 */
export function TaskDelete({ task }: { task: Task }) {
  const removeTask = useRemoveTask();

  return (
    <button
      type="button"
      aria-label="할 일 삭제하기"
      onClick={(e) => {
        e.stopPropagation();
        removeTask(task);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="text-secondary flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-red-500/15 hover:text-red-500"
    >
      <X strokeWidth={1.5} className="size-3.5" />
    </button>
  );
}

/** 일정 카드의 완료·삭제 버튼(CompleteEventButton, DeleteEventButton)과 같은 모양 */
function CardIconButton({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          className={cn('flex h-8 w-8 items-center justify-center', className)}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

interface TaskCardProps extends Omit<React.ComponentProps<'div'>, 'onClick'> {
  task: Task;
  onToggled?: (completed: boolean) => void;
  onOpen: () => void;
  showDue?: boolean;
  indent?: boolean;
  /** 여러 목록을 한 판에 섞어 보여 줄 때 줄 끝에 흐리게 붙이는 목록 이름 */
  listName?: string;
}
export function TaskCard({ task, onToggled, onOpen, showDue = false, indent = false, listName, className, ...props }: TaskCardProps) {
  const toggle = useToggleTask(task, onToggled);
  const removeTask = useRemoveTask();
  const done = task.status === 'completed';
  const dueDate = task.due?.slice(0, 10) ?? '';
  const overdue = !done && dueDate !== '' && dueDate < dayjs().format('YYYY-MM-DD');
  return (
    <div
      {...props}
      onClick={onOpen}
      className={cn(
        // 일정 카드(EditEventForm)와 같은 여백·모서리·높이(메모가 없어도 64px)
        'flex min-h-16 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl bg-black/[0.035] p-3 transition-colors hover:bg-black/[0.07] dark:bg-white/5 dark:hover:bg-white/10',
        indent && 'ml-6',
        className
      )}
    >
      <div className={cn('min-w-0 flex-1', done && 'opacity-50')}>
        <span className={cn('text-primary block truncate', indent ? 'text-[13.5px]' : 'font-semibold', done && 'line-through decoration-current/40')}>{task.title || '(제목 없음)'}</span>
        {task.notes && <span className="text-secondary block truncate text-xs">{task.notes}</span>}
      </div>
      {listName && <span className="text-secondary max-w-24 shrink-0 truncate text-xs">{listName}</span>}
      {showDue && dueDate && (
        <span className={cn('shrink-0 rounded-md bg-black/5 px-1.5 py-0.5 text-xs tabular-nums dark:bg-white/10', overdue ? 'text-red-500' : 'text-secondary')}>
          {dayjs(dueDate).format('M월 D일')}
        </span>
      )}
      <div className="text-primary flex shrink-0 items-center">
        <CardIconButton label={done ? '미완료로 표시하기' : '할 일 완료하기'} onClick={toggle} className={cn(done && 'opacity-25')}>
          <Check strokeWidth={1.5} size={18} />
        </CardIconButton>
        <CardIconButton label="할 일 삭제하기" onClick={() => removeTask(task)}>
          <X strokeWidth={1.5} size={18} />
        </CardIconButton>
      </div>
    </div>
  );
}
