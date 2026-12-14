import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAddTask, useDeleteTask, useMoveTask, useTasks, useUpdateTask } from '@/entities/task';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';
import { DueChip, ListChip } from './chips';
import { TaskCheck } from './TaskRow';

export function TaskEditDialog({ task, onClose }: { task: Task | null; onClose: () => void }) {
  return (
    <Dialog open={task !== null} onOpenChange={(open) => !open && onClose()}>
      {task && <EditForm key={task.id} task={task} onClose={onClose} />}
    </Dialog>
  );
}

function EditForm({ task, onClose }: { task: Task; onClose: () => void }) {
  const [form, setForm] = useState({ title: task.title, notes: task.notes ?? '', due: task.due, listId: task.listId });
  const { updateTask } = useUpdateTask();
  const { moveTask } = useMoveTask();
  const { deleteTaskAsync } = useDeleteTask();
  const { addTask } = useAddTask();
  const latestTask = useTasks().find((item) => item.id === task.id) ?? task;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const patch = { title: form.title.trim() || task.title, notes: form.notes, due: form.due ?? '' };
    const changed = patch.title !== task.title || patch.notes !== (task.notes ?? '') || form.due !== task.due;
    if (changed) {
      updateTask({ task, patch });
      const originalValues = { title: task.title, notes: task.notes ?? '', due: task.due ?? '' };
      const undo = () => updateTask({ task: { ...task, ...patch }, patch: originalValues });
      showUndoToast('success', '할 일을 수정했어요', undo);
      posthog.capture('edit_task');
    }
    if (form.listId !== task.listId) {
      moveTask({ task, destination: form.listId });
      posthog.capture('move_task_list');
    }
    onClose();
  };

  const remove = () => {
    const deleted = deleteTaskAsync(task);
    deleted.catch(() => {});
    posthog.capture('delete_task');
    showUndoToast('error', '할 일을 삭제했어요', () => {
      const { listId, title, notes, due, status } = task;
      deleted.then(() => addTask({ listId, input: { title, notes, due, status } })).catch(() => {});
    });
    onClose();
  };

  return (
    <DialogContent>
      <DialogHeader className="text-left">
        <DialogTitle className="text-primary text-lg font-semibold">할 일</DialogTitle>
      </DialogHeader>
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <TaskCheck task={latestTask} />
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="제목"
            className="text-primary border-primary min-w-0 flex-1 border-b bg-transparent py-1.5 text-base font-semibold outline-none"
          />
        </div>
        <Input
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="메모"
          className="text-primary placeholder:text-secondary border-primary rounded-lg border bg-transparent px-3 py-2 text-sm outline-none"
        />
        <div className="flex items-center gap-2">
          <DueChip value={form.due} onChange={(due) => setForm({ ...form, due })} />
          <ListChip value={form.listId} onChange={(listId) => setForm({ ...form, listId })} />
        </div>
        <DialogFooter className="mt-2 flex-row justify-between sm:justify-between">
          <Button type="button" variant="ghost" className="text-red-500" onClick={remove}>
            <Trash2 /> 삭제
          </Button>
          <Button type="submit">저장</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
