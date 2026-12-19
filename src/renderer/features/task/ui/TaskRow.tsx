import dayjs from 'dayjs';
import { Check, X } from 'lucide-react';
import { useAddTask, useDeleteTask, useUpdateTask } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { Task } from '@/shared/types/TaskType';

function useToggleTask(task: Task, onToggled?: (completed: boolean) => void) {
  const { updateTask } = useUpdateTask();
  const done = task.status === 'completed';

  return () => {
    const status = done ? 'needsAction' : 'completed';
    updateTask({ task, patch: { status } });
    posthog.capture(done ? 'uncomplete_task' : 'complete_task');
    showUndoToast('success', done ? '미완료로 표시했어요' : '할 일을 완료했어요', () => updateTask({ task: { ...task, status }, patch: { status: task.status } }));
    onToggled?.(!done);
  };
}

/** 즉시 삭제하고 되돌리기 토스트를 띄운다. 되돌리기는 같은 내용으로 다시 만든다 */
export function useRemoveTask() {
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
        'flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors',
        done ? 'border-zinc-400 bg-zinc-400 text-white dark:border-zinc-500 dark:bg-zinc-500' : 'hover:border-main-color border-zinc-400 dark:border-zinc-500'
      )}
    >
      {done && <Check strokeWidth={3} className="size-3" />}
    </button>
  );
}

/** 일정 카드의 완료·삭제 버튼(CompleteEventButton, DeleteEventButton)과 같은 모양 */
function RowIconButton({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: React.ReactNode }) {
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

interface TaskRowProps extends Omit<React.ComponentProps<'div'>, 'onClick'> {
  task: Task;
  onToggled?: (completed: boolean) => void;
  onOpen: () => void;
  showDue?: boolean;
  indent?: boolean;
  /** 여러 목록을 한 판에 섞어 보여 줄 때 줄 끝에 흐리게 붙이는 목록 이름 */
  listName?: string;
}
export function TaskRow({ task, onToggled, onOpen, showDue = false, indent = false, listName, className, ...props }: TaskRowProps) {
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
        'relative flex cursor-pointer items-center gap-2.5 py-[5px] pl-3.5 pr-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5',
        // 줄 사이 구분선. 호버 때 숨기면 마우스가 지나갈 때마다 선이 깜빡여 꿈틀거려 보이므로 늘 둔다
        'not-first:before:absolute not-first:before:left-3.5 not-first:before:right-0 not-first:before:top-0 not-first:before:h-px not-first:before:bg-black/7 dark:not-first:before:bg-white/8',
        indent ? 'ml-6 min-h-[34px]' : 'min-h-[42px]',
        className
      )}
    >
      <div className={cn('min-w-0 flex-1', done && 'opacity-50')}>
        <span className={cn('text-primary block truncate', indent ? 'text-[13.5px]' : 'text-[15px] font-medium', done && 'line-through decoration-current/40')}>{task.title || '(제목 없음)'}</span>
        {task.notes && <span className="text-secondary block truncate text-xs">{task.notes}</span>}
      </div>
      {listName && <span className="text-secondary max-w-24 shrink-0 truncate text-xs">{listName}</span>}
      {showDue && dueDate && (
        <span className={cn('shrink-0 rounded-md bg-black/5 px-1.5 py-0.5 text-xs tabular-nums dark:bg-white/10', overdue ? 'text-red-500' : 'text-secondary')}>
          {dayjs(dueDate).format('M월 D일')}
        </span>
      )}
      <div className="text-primary flex shrink-0 items-center">
        <RowIconButton label={done ? '미완료로 표시하기' : '할 일 완료하기'} onClick={toggle} className={cn(done && 'opacity-25')}>
          <Check strokeWidth={1.5} size={18} />
        </RowIconButton>
        <RowIconButton label="할 일 삭제하기" onClick={() => removeTask(task)}>
          <X strokeWidth={1.5} size={18} />
        </RowIconButton>
      </div>
    </div>
  );
}
