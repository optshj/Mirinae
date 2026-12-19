import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useCreateTaskList } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { GoogleTaskList } from '@/shared/types/TaskType';

const chipClass = 'flex max-w-full items-center rounded-full border px-2.5 py-1 text-left text-xs transition-colors';

interface TaskListChipsProps {
  lists: GoogleTaskList[];
  value: string;
  onChange: (listId: string) => void;
  /** 헤더에서 숨겼지만 지금 할 일이 속해 있어 보여 줘야 하는 목록 */
  hiddenListId?: string;
  className?: string;
}

/**
 * 할 일 목록 고르기. 일정 폼의 색상 칩(ColorChips)과 같은 뼈대로 펼쳐 두고, 마지막 칩으로 새 목록을 바로 만든다.
 * 칩을 눌러도 입력칸 포커스가 빠지지 않도록 mousedown 기본 동작을 막는다.
 */
export function TaskListChips({ lists, value, onChange, hiddenListId, className }: TaskListChipsProps) {
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const { createListAsync } = useCreateTaskList();

  const create = async () => {
    const title = newTitle.trim();
    setCreating(false);
    setNewTitle('');
    if (!title) return;
    const list = await createListAsync(title);
    posthog.capture('create_task_list');
    onChange(list.id);
  };

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {lists.map((list) => (
        <button
          key={list.id}
          type="button"
          aria-pressed={list.id === value}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange(list.id)}
          className={cn(
            chipClass,
            list.id === value
              ? 'text-primary border-transparent bg-black/10 dark:bg-white/15'
              : 'text-secondary hover:text-primary border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/5'
          )}
        >
          <span className="min-w-0 break-words">{list.title}</span>
          {list.id === hiddenListId && <span className="text-secondary ml-1 shrink-0">· 숨김</span>}
        </button>
      ))}

      {creating ? (
        <input
          autoFocus
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onBlur={create}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            }
            if (e.key === 'Escape') {
              // 모달까지 닫지 않고 입력만 취소
              e.stopPropagation();
              setNewTitle('');
              setCreating(false);
            }
          }}
          placeholder="목록 이름"
          className="text-primary placeholder:text-secondary w-28 rounded-full border border-dashed border-black/30 bg-transparent px-2.5 py-1 text-xs outline-none dark:border-white/30"
        />
      ) : (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setCreating(true)}
          className={cn(chipClass, 'text-secondary hover:text-primary gap-0.5 border-dashed border-black/20 dark:border-white/25')}
        >
          <Plus className="size-3" />새 목록
        </button>
      )}
    </div>
  );
}
