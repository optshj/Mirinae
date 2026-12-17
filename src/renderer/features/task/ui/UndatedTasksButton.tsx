import dayjs from 'dayjs';
import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { orderTasks, toDue, useTaskLists, useUpdateTask, useVisibleTasks } from '@/entities/task';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { DateGrid } from '@/shared/ui/date-picker';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';
import { TaskCheck } from './TaskRow';

/**
 * 구글 할 일 앱·폰에서 날짜 없이 만든 할 일의 대기함. 여기서는 날짜를 정해 달력으로 보내거나 체크만 한다(편집은 달력에 들어간 뒤 날짜 모달에서).
 * 하위 할 일은 부모를 따라가는 것이라 세지 않는다. 비어 있으면 버튼 자체를 숨긴다.
 */
export function UndatedTasksButton() {
  const undatedTasks = orderTasks(useVisibleTasks().filter((task) => !task.due && !task.parent && task.status !== 'completed'));
  const lists = useTaskLists();
  const [pickingTaskId, setPickingTaskId] = useState('');
  const { updateTask } = useUpdateTask();

  if (undatedTasks.length === 0) return null;
  const listTitleById = new Map(lists.map((list) => [list.id, list.title]));

  const assignDate = (task: Task, date: string) => {
    updateTask({ task, patch: { due: toDue(date) } });
    posthog.capture('assign_undated_task_date');
    showUndoToast('success', `${dayjs(date).format('M월 D일 (dd)')}로 옮겼어요`, () => updateTask({ task: { ...task, due: toDue(date) }, patch: { due: '' } }));
    setPickingTaskId('');
  };

  return (
    <Popover onOpenChange={() => setPickingTaskId('')}>
      <PopoverTrigger className="text-secondary hover:text-primary data-[state=open]:text-primary flex h-7 items-center gap-1 rounded-full bg-black/5 px-2.5 text-xs font-medium whitespace-nowrap transition-colors dark:bg-white/10">
        날짜 없음 <span className="tabular-nums">{undatedTasks.length}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex max-h-[70vh] w-80 flex-col overflow-y-auto p-2 [--event-color:var(--color-zinc-600)] dark:[--event-color:var(--color-zinc-300)]">
        <p className="text-secondary px-2 pt-1 pb-2 text-xs">날짜를 정하면 달력으로 옮겨져요</p>
        {undatedTasks.map((task) => (
          <div key={task.id} className="flex flex-col">
            <div
              onClick={() => setPickingTaskId(task.id === pickingTaskId ? '' : task.id)}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            >
              <TaskCheck task={task} />
              <span className="text-primary min-w-0 flex-1 truncate text-sm">{task.title || '(제목 없음)'}</span>
              {lists.length > 1 && <span className="text-secondary max-w-20 shrink-0 truncate text-xs">{listTitleById.get(task.listId)}</span>}
              <span className="text-secondary flex shrink-0 items-center gap-1 rounded-md bg-black/5 px-1.5 py-0.5 text-xs dark:bg-white/10">
                <CalendarDays className="size-3" />
                날짜
              </span>
            </div>
            {pickingTaskId === task.id && <DateGrid value="" onPick={(date) => assignDate(task, date)} className="mx-auto my-2" />}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
