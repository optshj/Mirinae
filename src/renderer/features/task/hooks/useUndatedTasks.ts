import { orderTasks, useVisibleTasks } from '@/entities/task';

/** 구글 할 일 앱·폰에서 날짜 없이 만든 미완료 할 일. 하위 할 일은 부모를 따라가는 것이라 세지 않는다. */
export function useUndatedTasks() {
  return orderTasks(useVisibleTasks().filter((task) => !task.due && !task.parent && task.status !== 'completed'));
}
