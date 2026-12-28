import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { toDue, useAddTask } from '@/entities/task';
import { Input } from '@/shared/ui/input';
import { posthog } from '@/shared/lib/posthog';
import { GoogleTaskList } from '@/shared/types/TaskType';
import { TaskListChips } from './TaskListChips';
import { useLastUsedTaskList } from '../hooks/useLastUsedTaskList';

interface TaskQuickAddProps {
  date: string;
  lists: GoogleTaskList[];
  onAdded: (listId: string) => void;
}

/** 날짜 모달 할 일 탭 맨 아래의 추가 칸. 일정 탭의 "일정 추가" 버튼과 같은 자리·테두리. 마감은 모달 날짜로 정해지고, 목록 칩은 늘 펼쳐 둔다. */
export function TaskQuickAdd({ date, lists, onAdded }: TaskQuickAddProps) {
  const [title, setTitle] = useState('');
  const { listId, pickList } = useLastUsedTaskList(lists);
  const { addTask } = useAddTask();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !listId) return;
    addTask({ listId, input: { title: title.trim(), due: toDue(date) } });
    posthog.capture('add_task', { list_count: lists.length });
    toast.success('할 일을 추가했어요');
    setTitle('');
    onAdded(listId);
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border-2 border-dashed p-2">
      <form onSubmit={submit} className="flex items-center gap-2 px-1">
        <Plus className="text-secondary size-[18px] shrink-0" strokeWidth={1.5} />
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="할 일을 입력하세요"
          aria-label="할 일을 입력하세요"
          className="text-primary placeholder:text-secondary min-w-0 flex-1 bg-transparent py-1 outline-none"
        />
      </form>
      {lists.length > 1 && <TaskListChips lists={lists} value={listId} onChange={pickList} className="px-1 pb-0.5" />}
    </div>
  );
}
