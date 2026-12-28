import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Task } from '@/shared/types/TaskType';
import { taskApi } from '../api';
import { taskKeys } from '../api/queries';
import { byPosition } from '../lib/orderTasks';

interface MoveTaskParams {
  task: Task;
  previous?: string;
  destination?: string;
}

export function useMoveTask() {
  const queryClient = useQueryClient();

  const moveTaskMutation = useMutation({
    mutationFn: ({ task, previous, destination }: MoveTaskParams) => {
      return taskApi.move(task.listId, task.id, {
        ...(previous && { previous }),
        ...(destination && { destinationTasklist: destination })
      });
    },
    onMutate: async ({ task, previous, destination }) => {
      const targetListId = destination ?? task.listId;
      await queryClient.cancelQueries({ queryKey: taskKeys.tasks(task.listId) });
      await queryClient.cancelQueries({ queryKey: taskKeys.tasks(targetListId) });
      const previousSourceTasks = queryClient.getQueryData<Task[]>(taskKeys.tasks(task.listId));
      const previousTargetTasks = queryClient.getQueryData<Task[]>(taskKeys.tasks(targetListId));

      if (targetListId !== task.listId) {
        if (previousSourceTasks)
          queryClient.setQueryData(
            taskKeys.tasks(task.listId),
            previousSourceTasks.filter((item) => item.id !== task.id)
          );
        if (previousTargetTasks) {
          const movedTask = { ...task, listId: targetListId, parent: undefined, position: '' };
          queryClient.setQueryData(taskKeys.tasks(targetListId), [movedTask, ...previousTargetTasks]);
        }
      } else if (previousSourceTasks) {
        const roots = previousSourceTasks.filter((item) => !item.parent && item.id !== task.id).sort(byPosition);
        const insertAt = previous ? roots.findIndex((item) => item.id === previous) + 1 : 0;
        roots.splice(insertAt, 0, task);
        const positionById = new Map(roots.map((item, index) => [item.id, String(index).padStart(20, '0')]));
        queryClient.setQueryData(
          taskKeys.tasks(task.listId),
          previousSourceTasks.map((item) => (positionById.has(item.id) ? { ...item, position: positionById.get(item.id)! } : item))
        );
      }
      return { previousSourceTasks, previousTargetTasks };
    },
    onError: (_error, { task, destination }, context) => {
      queryClient.setQueryData(taskKeys.tasks(task.listId), context?.previousSourceTasks);
      if (destination) queryClient.setQueryData(taskKeys.tasks(destination), context?.previousTargetTasks);
    },
    onSettled: (_data, _error, { task, destination }) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.tasks(task.listId) });
      if (destination) queryClient.invalidateQueries({ queryKey: taskKeys.tasks(destination) });
    }
  });

  return { moveTask: moveTaskMutation.mutate, moveTaskAsync: moveTaskMutation.mutateAsync };
}
