import { useMutation, useQueryClient } from '@tanstack/react-query';
import { taskListApi } from '../api';
import { taskKeys } from '../api/queries';

export function useCreateTaskList() {
  const queryClient = useQueryClient();

  const createListMutation = useMutation({
    mutationFn: (title: string) => taskListApi.insert(title),
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists })
  });

  return { createListAsync: createListMutation.mutateAsync };
}
