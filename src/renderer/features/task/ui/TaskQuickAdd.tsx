import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toDue, useAddTask } from '@/entities/task';
import { Input } from '@/shared/ui/input';
import { posthog } from '@/shared/lib/posthog';
import { GoogleTaskList } from '@/shared/types/TaskType';
import { TaskListChips } from './TaskListChips';

// 마지막에 고른 목록. 일부러 저장하지 않는다(재시작하면 첫 목록부터).
let lastUsedListId = '';

interface TaskQuickAddProps {
  date: string;
  lists: GoogleTaskList[];
  onAdded: (listId: string) => void;
}

/** 날짜 모달 할 일 탭 맨 위의 추가 칸. 마감은 모달 날짜로 정해지고, 목록 칩은 늘 펼쳐 둔다. */
export function TaskQuickAdd({ date, lists, onAdded }: TaskQuickAddProps) {
  const [title, setTitle] = useState('');
  const [pickedListId, setPickedListId] = useState(lastUsedListId);
  const { addTask } = useAddTask();
  const listId = lists.some((list) => list.id === pickedListId) ? pickedListId : (lists[0]?.id ?? '');

  const pickList = (id: string) => {
    lastUsedListId = id;
    setPickedListId(id);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !listId) return;
    addTask({ listId, input: { title: title.trim(), due: toDue(date) } });
    posthog.capture('add_task', { list_count: lists.length });
    setTitle('');
    onAdded(listId);
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-black/[0.03] p-2 dark:bg-white/5">
      <form onSubmit={submit} className="flex items-center gap-2 px-1">
        <Plus className="text-secondary size-[18px] shrink-0" strokeWidth={1.5} />
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="할 일 추가"
          aria-label="할 일 추가"
          className="text-primary placeholder:text-secondary min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
        />
      </form>
      {lists.length > 1 && <TaskListChips lists={lists} value={listId} onChange={pickList} className="px-1 pb-0.5" />}
    </div>
  );
}
