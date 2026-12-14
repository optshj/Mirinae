import { Task } from '@/shared/types/TaskType';

export const byPosition = (a: Task, b: Task) => a.position.localeCompare(b.position);

export function orderTasks(tasks: Task[]) {
  const childrenByParentId = new Map<string, Task[]>();
  tasks.forEach((task) => {
    if (task.parent) childrenByParentId.set(task.parent, [...(childrenByParentId.get(task.parent) ?? []), task]);
  });
  const taskIds = new Set(tasks.map((task) => task.id));
  const roots = tasks.filter((task) => !task.parent || !taskIds.has(task.parent)).sort(byPosition);
  return roots.flatMap((root) => [root, ...(childrenByParentId.get(root.id) ?? []).sort(byPosition)]);
}
