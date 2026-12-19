import { queryOptions } from '@tanstack/react-query';
import { taskApi, taskListApi } from '.';

const TEN_MINUTES_IN_MS = 10 * 60 * 1000;

export const taskKeys = {
  lists: ['googleTaskLists'] as const,
  all: ['googleTasks'] as const,
  tasks: (listId: string) => ['googleTasks', listId] as const
};

export const taskOptions = {
  lists: () =>
    queryOptions({
      queryKey: taskKeys.lists,
      queryFn: () => taskListApi.list(),
      staleTime: TEN_MINUTES_IN_MS,
      refetchInterval: TEN_MINUTES_IN_MS,
      refetchIntervalInBackground: true
    }),

  tasks: (listId: string) =>
    queryOptions({
      queryKey: taskKeys.tasks(listId),
      queryFn: async () => {
        const googleTasks = await taskApi.list(listId);
        return googleTasks.map((googleTask) => ({ ...googleTask, listId }));
      },
      staleTime: TEN_MINUTES_IN_MS,
      refetchInterval: TEN_MINUTES_IN_MS,
      refetchIntervalInBackground: true
    })
};
