import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Task } from '@/shared/types/TaskType';
import { taskApi } from '../api';
import { taskKeys } from '../api/queries';

export function useDeleteTask() {
  const queryClient = useQueryClient();

  const deleteTaskMutation = useMutation({
    mutationFn: (task: Task) => taskApi.delete(task.listId, task.id),
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.tasks(task.listId) });
      const previousTasks = queryClient.getQueryData<Task[]>(taskKeys.tasks(task.listId));

      if (previousTasks) {
        queryClient.setQueryData(
          taskKeys.tasks(task.listId),
          previousTasks.filter((item) => item.id !== task.id && item.parent !== task.id)
        );
      }
      return { previousTasks };
    },
    onError: (_error, task, context) => queryClient.setQueryData(taskKeys.tasks(task.listId), context?.previousTasks),
    onSettled: (_data, _error, task) => queryClient.invalidateQueries({ queryKey: taskKeys.tasks(task.listId) })
  });

  return { deleteTaskAsync: deleteTaskMutation.mutateAsync };
}
