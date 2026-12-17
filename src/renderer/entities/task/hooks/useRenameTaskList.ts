import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GoogleTaskList } from '@/shared/types/TaskType';
import { taskListApi } from '../api';
import { taskKeys } from '../api/queries';

export function useRenameTaskList() {
  const queryClient = useQueryClient();

  const renameListMutation = useMutation({
    mutationFn: ({ listId, title }: { listId: string; title: string }) => taskListApi.patch(listId, title),
    onMutate: async ({ listId, title }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.lists });
      const previousLists = queryClient.getQueryData<GoogleTaskList[]>(taskKeys.lists);
      if (previousLists) {
        queryClient.setQueryData(
          taskKeys.lists,
          previousLists.map((list) => (list.id === listId ? { ...list, title } : list))
        );
      }
      return { previousLists };
    },
    onError: (_error, _params, context) => queryClient.setQueryData(taskKeys.lists, context?.previousLists),
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists })
  });

  return { renameList: renameListMutation.mutate };
}
