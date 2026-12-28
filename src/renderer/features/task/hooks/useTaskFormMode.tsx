import { toDue, useAddTask, useHiddenTaskLists, useShowTasks, useTaskAccess, useTaskLists } from '@/entities/task';
import { posthog } from '@/shared/lib/posthog';
import { TaskListChips } from '../ui/TaskListChips';
import { useLastUsedTaskList } from './useLastUsedTaskList';

/** 일정 추가 폼의 [할 일] 모드에 넘길 목록 칩과 저장 함수. 권한이 없거나 할 일을 껐거나 보이는 목록이 없으면 undefined(모드 숨김). */
export function useTaskFormMode() {
  const { granted } = useTaskAccess();
  const { showTasks } = useShowTasks();
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const visibleLists = lists.filter((list) => !hiddenListIds.has(list.id));
  const { listId, pickList } = useLastUsedTaskList(visibleLists);
  const { addTask } = useAddTask();

  if (!granted || !showTasks || !listId) return undefined;

  const submit = (title: string, date: string) => {
    addTask({ listId, input: { title, due: toDue(date) } });
    posthog.capture('add_task', { list_count: visibleLists.length, source: 'event_form' });
  };
  const fields = visibleLists.length > 1 ? <TaskListChips lists={visibleLists} value={listId} onChange={pickList} className="flex-1" /> : null;

  return { fields, submit };
}
