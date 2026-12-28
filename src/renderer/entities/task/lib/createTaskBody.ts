import { GoogleTaskBody, TaskInput } from '../types';

export function createTaskBody({ title, notes, status, due }: Partial<TaskInput>): GoogleTaskBody {
  const body: GoogleTaskBody = { title, notes, status };
  if (due !== undefined) body.due = due || null;
  if (status === 'needsAction') body.completed = null;
  return body;
}
