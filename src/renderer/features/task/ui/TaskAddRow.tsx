import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAddTask } from '@/entities/task';
import { Input } from '@/shared/ui/input';
import { posthog } from '@/shared/lib/posthog';
import { DueChip } from './chips';

export function TaskAddRow({ listId }: { listId: string }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<string | undefined>();
  const { addTask } = useAddTask();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({ listId, input: { title: title.trim(), due } });
    posthog.capture('add_task', { has_due: Boolean(due) });
    setTitle('');
    setDue(undefined);
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-lg px-2 py-1">
      <Plus className="text-secondary size-[18px] shrink-0" strokeWidth={1.5} />
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="할 일 추가"
        className="text-primary placeholder:text-secondary min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
      />
      <DueChip value={due} onChange={setDue} />
    </form>
  );
}
