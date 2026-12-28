import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useTaskLists } from '@/entities/task';
import { DateGrid } from '@/shared/ui/date-picker';
import { useAssignTaskDate } from '../hooks/useAssignTaskDate';
import { useUndatedTasks } from '../hooks/useUndatedTasks';
import { TaskCheck } from './TaskRow';

/** 푸터 "나중에 할 일" 칸의 "전체 보기". 날짜를 정해 달력으로 보내거나 체크만 한다(편집은 달력에 들어간 뒤 날짜 모달에서). */
export function UndatedTaskList() {
  const undatedTasks = useUndatedTasks();
  const lists = useTaskLists();
  const [pickingTaskId, setPickingTaskId] = useState('');
  const assignDate = useAssignTaskDate();

  const listTitleById = new Map(lists.map((list) => [list.id, list.title]));

  return (
    <>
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
    </>
  );
}
