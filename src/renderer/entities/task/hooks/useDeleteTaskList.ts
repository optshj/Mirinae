import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GoogleTaskList } from '@/shared/types/TaskType';
import { taskListApi } from '../api';
import { taskKeys } from '../api/queries';

export function useDeleteTaskList() {
  const queryClient = useQueryClient();

  const deleteListMutation = useMutation({
    mutationFn: (listId: string) => taskListApi.delete(listId),
    onMutate: async (listId) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.lists });
      const previousLists = queryClient.getQueryData<GoogleTaskList[]>(taskKeys.lists);
      if (previousLists) {
        queryClient.setQueryData(
          taskKeys.lists,
          previousLists.filter((list) => list.id !== listId)
        );
      }
      return { previousLists };
    },
    onError: (_error, _listId, context) => queryClient.setQueryData(taskKeys.lists, context?.previousLists),
    onSettled: (_data, _error, listId) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists });
      queryClient.removeQueries({ queryKey: taskKeys.tasks(listId) });
    }
  });

  return { deleteList: deleteListMutation.mutate };
}
