import dayjs from 'dayjs';
import { toDue, useUpdateTask } from '@/entities/task';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';

/** 날짜 없는 할 일에 날짜를 정해 달력으로 보낸다. 되돌리면 다시 날짜 없음이 된다. */
export function useAssignTaskDate() {
  const { updateTask } = useUpdateTask();

  return (task: Task, date: string) => {
    updateTask({ task, patch: { due: toDue(date) } });
    posthog.capture('assign_undated_task_date');
    showUndoToast('success', `${dayjs(date).format('M월 D일 (dd)')}로 옮겼어요`, () => updateTask({ task: { ...task, due: toDue(date) }, patch: { due: '' } }));
  };
}
