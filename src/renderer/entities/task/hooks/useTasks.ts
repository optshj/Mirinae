import { useCallback, useMemo } from 'react';
import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Task } from '@/shared/types/TaskType';
import { taskOptions } from '../api/queries';
import { useTaskAccess } from './useTaskAccess';
import { useHiddenTaskLists } from './useHiddenTaskLists';
import { useShowTasks } from './useShowTasks';

const NO_TASKS: Task[] = [];

export function useTaskLists() {
  const { granted } = useTaskAccess();
  const { data: taskLists } = useQuery({ ...taskOptions.lists(), enabled: granted });
  return taskLists ?? [];
}

export function useTasks() {
  const taskLists = useTaskLists();
  const mergeLists = useCallback((results: Array<UseQueryResult<Task[]>>) => results.flatMap((result) => result.data ?? []), []);
  return useQueries({ queries: taskLists.map((taskList) => taskOptions.tasks(taskList.id)), combine: mergeLists });
}

/** 헤더 드롭다운에서 할 일을 켜 두었을 때, 숨기지 않은 목록의 할 일만 */
export function useVisibleTasks() {
  const tasks = useTasks();
  const { hiddenListIds } = useHiddenTaskLists();
  const { showTasks } = useShowTasks();
  return useMemo(() => {
    if (!showTasks) return NO_TASKS;
    return hiddenListIds.size === 0 ? tasks : tasks.filter((task) => !hiddenListIds.has(task.listId));
  }, [tasks, hiddenListIds, showTasks]);
}
