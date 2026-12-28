import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Task } from '@/shared/types/TaskType';
import { taskApi } from '../api';
import { TaskInput } from '../types';
import { createTaskBody } from '../lib/createTaskBody';
import { taskKeys } from '../api/queries';

interface UpdateTaskParams {
  task: Task;
  patch: Partial<TaskInput>;
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  const updateTaskMutation = useMutation({
    mutationFn: ({ task, patch }: UpdateTaskParams) => taskApi.patch(task.listId, task.id, createTaskBody(patch)),
    onMutate: async ({ task, patch }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.tasks(task.listId) });
      const previousTasks = queryClient.getQueryData<Task[]>(taskKeys.tasks(task.listId));

      if (previousTasks) {
        const updatedTasks = previousTasks.map((item) => (item.id === task.id ? { ...item, ...patch } : item));
        queryClient.setQueryData(taskKeys.tasks(task.listId), updatedTasks);
      }
      return { previousTasks };
    },
    onError: (_error, { task }, context) => queryClient.setQueryData(taskKeys.tasks(task.listId), context?.previousTasks),
    onSettled: (_data, _error, { task }) => queryClient.invalidateQueries({ queryKey: taskKeys.tasks(task.listId) })
  });

  return { updateTask: updateTaskMutation.mutate, updateTaskAsync: updateTaskMutation.mutateAsync };
}
