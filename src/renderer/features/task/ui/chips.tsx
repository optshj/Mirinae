import dayjs from 'dayjs';
import { useRef } from 'react';
import { CalendarDays, ChevronDown, X } from 'lucide-react';
import { useTaskLists } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu';

const chipClass = 'text-secondary hover:text-primary flex h-7 shrink-0 items-center gap-1 rounded-md bg-black/5 px-2 text-xs transition-colors dark:bg-white/10';

export function DueChip({ value, onChange }: { value?: string; onChange: (due: string | undefined) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const date = value?.slice(0, 10);
  return (
    <span className={cn(chipClass, 'relative', value && 'text-primary')}>
      <button type="button" className="flex items-center gap-1" onClick={() => inputRef.current?.showPicker()}>
        <CalendarDays className="size-3.5" />
        {date ? dayjs(date).format('M월 D일') : '마감'}
      </button>
      {value && (
        <button type="button" aria-label="마감 지우기" onClick={() => onChange(undefined)}>
          <X className="size-3" />
        </button>
      )}
      <input
        ref={inputRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0"
        value={date ?? ''}
        onChange={(e) => onChange(e.target.value ? `${e.target.value}T00:00:00.000Z` : undefined)}
      />
    </span>
  );
}

export function ListChip({ value, onChange }: { value: string; onChange: (listId: string) => void }) {
  const lists = useTaskLists();
  if (lists.length <= 1) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger type="button" className={chipClass}>
        <span className="max-w-24 truncate">{lists.find((list) => list.id === value)?.title ?? '목록'}</span>
        <ChevronDown className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {lists.map((list) => (
            <DropdownMenuRadioItem key={list.id} value={list.id}>
              {list.title}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
