import { useRef, useState } from 'react';
import { ChevronRight, ListChecks } from 'lucide-react';
import { orderTasks, useAddTask, useDeleteTask, useMoveTask, useTaskAccess, useTaskLists, useTasks } from '@/entities/task';
import { TaskAddRow, TaskEditDialog, TaskRow } from '@/features/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';
import { TaskListRail } from './TaskListRail';

const DRAG_THRESHOLD = 5;
const COMPLETE_LINGER_MS = 600;

export function TasksView() {
  const { isAuthenticated, login } = useLogin();
  const { granted, connect } = useTaskAccess();
  const lists = useTaskLists();
  const [selectedId, setSelectedId] = useState('');
  const listId = lists.some((list) => list.id === selectedId) ? selectedId : lists[0]?.id;

  return (
    <div className="flex min-h-0 flex-1 flex-col transition-all duration-300 ease-in-out [html.flip-calendar_&]:pointer-events-none [html.flip-calendar_&]:-mt-4 [html.flip-calendar_&]:scale-95 [html.flip-calendar_&]:opacity-0 [html.mini-view_&]:hidden">
      {!isAuthenticated ? (
        <Notice title="로그인 후 할 일을 볼 수 있어요" action="Google 계정으로 로그인" onAction={login} />
      ) : !granted ? (
        <Notice title="할 일 권한이 필요해요" description="구글 할 일을 불러오고 추가하려면 권한을 허용해 주세요" action="권한 허용하기" onAction={() => connect()} />
      ) : (
        <div className="bg-surface flex min-h-0 flex-1 rounded-b-xl">
          {listId && (
            <>
              <TaskListRail selectedId={listId} onSelect={setSelectedId} />
              <TaskListPane key={listId} listId={listId} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function TaskListPane({ listId }: { listId: string }) {
  const tasks = useTasks().filter((task) => task.listId === listId);
  const title = useTaskLists().find((list) => list.id === listId)?.title;
  const { moveTask } = useMoveTask();
  const [editing, setEditing] = useState<Task | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [lingering, setLingering] = useState<string[]>([]);
  const [drop, setDrop] = useState<{ id: string; overId: string; after: boolean } | null>(null);
  const dragged = useRef(false);

  const active = orderTasks(tasks.filter((task) => task.status !== 'completed' || lingering.includes(task.id)));
  const done = tasks.filter((task) => task.status === 'completed' && !lingering.includes(task.id));

  const linger = (task: Task, completed: boolean) => {
    if (!completed) return;
    setLingering((ids) => [...ids, task.id]);
    setTimeout(() => setLingering((ids) => ids.filter((id) => id !== task.id)), COMPLETE_LINGER_MS);
  };

  const startReorder = (e: React.PointerEvent, task: Task) => {
    if (e.button !== 0 || task.parent) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moving = false;
    let target: { overId: string; after: boolean } | null = null;
    dragged.current = false;

    const onMove = (moveEvent: PointerEvent) => {
      if (!moving && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < DRAG_THRESHOLD) return;
      moving = dragged.current = true;
      const row = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest<HTMLElement>('[data-task-root]');
      if (!row || row.dataset.taskRoot === task.id) return;
      const rect = row.getBoundingClientRect();
      target = { overId: row.dataset.taskRoot!, after: moveEvent.clientY > rect.top + rect.height / 2 };
      setDrop({ id: task.id, ...target });
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      setDrop(null);
    };
    const onUp = () => {
      if (moving && target) {
        const roots = orderTasks(tasks.filter((item) => item.status !== 'completed')).filter((item) => !item.parent && item.id !== task.id);
        const insertAt = roots.findIndex((item) => item.id === target!.overId) + (target.after ? 1 : 0);
        moveTask({ task, previous: roots[insertAt - 1]?.id });
        posthog.capture('reorder_task');
      }
      cleanup();
    };
    const onKey = (keyEvent: KeyboardEvent) => keyEvent.key === 'Escape' && cleanup();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 py-3">
      <h2 className="text-primary mb-2 truncate px-2 text-base font-semibold">{title}</h2>
      <TaskAddRow listId={listId} />
      <div className={cn('flex flex-col', drop && 'cursor-grabbing select-none')}>
        {active.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            showDue
            indent={Boolean(task.parent)}
            data-task-root={task.parent ? undefined : task.id}
            onPointerDown={(e) => startReorder(e, task)}
            onToggled={(completed) => linger(task, completed)}
            onOpen={() => {
              if (!dragged.current) setEditing(task);
            }}
            className={cn(
              drop?.id === task.id && 'opacity-40',
              drop?.overId === task.id && (drop.after ? 'shadow-[inset_0_-2px_0_var(--color-main-color)]' : 'shadow-[inset_0_2px_0_var(--color-main-color)]')
            )}
          />
        ))}
        {active.length === 0 && <p className="text-secondary px-2 py-6 text-center text-sm">할 일이 없어요</p>}
      </div>
      {done.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between px-2">
            <button onClick={() => setShowDone(!showDone)} className="text-secondary hover:text-primary flex items-center gap-1 text-sm transition-colors">
              <ChevronRight className={cn('size-4 transition-transform', showDone && 'rotate-90')} />
              완료됨 {done.length}
            </button>
            {showDone && <ClearDoneButton done={done} />}
          </div>
          {showDone && done.map((task) => <TaskRow key={task.id} task={task} onOpen={() => setEditing(task)} />)}
        </div>
      )}
      <TaskEditDialog task={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function ClearDoneButton({ done }: { done: Task[] }) {
  const { deleteTaskAsync } = useDeleteTask();
  const { addTask } = useAddTask();
  return (
    <button
      className="text-secondary text-xs transition-colors hover:text-red-500"
      onClick={() => {
        const deleted = Promise.allSettled(done.map((task) => deleteTaskAsync(task)));
        posthog.capture('clear_completed_tasks', { count: done.length });
        showUndoToast('error', `완료한 할 일 ${done.length}개를 삭제했어요`, () => {
          deleted.then(() => done.forEach(({ listId, title, notes, due, status }) => addTask({ listId, input: { title, notes, due, status } })));
        });
      }}
    >
      모두 삭제
    </button>
  );
}

function Notice({ title, description, action, onAction }: { title: string; description?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="bg-surface flex flex-1 flex-col items-center justify-center gap-1 rounded-b-xl text-center">
      <ListChecks size={36} strokeWidth={0.75} className="text-secondary mb-3" />
      <h3 className="text-primary text-lg font-medium">{title}</h3>
      {description && <p className="text-secondary text-sm">{description}</p>}
      {action && (
        <button onClick={onAction} className="border-primary bg-layer text-primary mt-4 rounded-lg border px-4 py-2 text-sm shadow-xs">
          {action}
        </button>
      )}
    </div>
  );
}
