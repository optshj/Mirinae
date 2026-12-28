import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Task } from '@/shared/types/TaskType';
import { taskApi } from '../api';
import { TaskInput } from '../types';
import { createTaskBody } from '../lib/createTaskBody';
import { taskKeys } from '../api/queries';

interface AddTaskParams {
  listId: string;
  input: TaskInput;
}

export function useAddTask() {
  const queryClient = useQueryClient();

  const addTaskMutation = useMutation({
    mutationFn: ({ listId, input }: AddTaskParams) => taskApi.insert(listId, createTaskBody(input), input.parent),
    onMutate: async ({ listId, input }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.tasks(listId) });
      const previousTasks = queryClient.getQueryData<Task[]>(taskKeys.tasks(listId));

      if (previousTasks) {
        const tempTask: Task = {
          kind: 'tasks#task',
          id: `temp-${Date.now()}`,
          etag: '',
          updated: new Date().toISOString(),
          selfLink: '',
          position: '',
          status: 'needsAction',
          listId,
          ...input
        };
        queryClient.setQueryData(taskKeys.tasks(listId), [tempTask, ...previousTasks]);
      }
      return { previousTasks };
    },
    onError: (_error, { listId }, context) => {
      queryClient.setQueryData(taskKeys.tasks(listId), context?.previousTasks);
      toast.error('할 일을 추가하지 못했어요');
    },
    onSettled: (_data, _error, { listId }) => queryClient.invalidateQueries({ queryKey: taskKeys.tasks(listId) })
  });

  return { addTask: addTaskMutation.mutate };
}
