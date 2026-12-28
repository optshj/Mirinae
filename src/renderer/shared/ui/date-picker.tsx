import dayjs from 'dayjs';
import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { MonthGrid } from './range-picker';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

/** 한 달짜리 미니 달력. 날짜 하나를 고른다. 선택 색은 부모의 --event-color를 따른다. */
export function DateGrid({ value, onPick, className }: { value: string; onPick: (date: string) => void; className?: string }) {
  const [viewMonth, setViewMonth] = useState(() => dayjs(value || undefined).startOf('month'));

  return (
    <div className={cn('relative w-fit', className)}>
      <button
        type="button"
        aria-label="이전 달"
        className="text-secondary hover:text-primary absolute top-0 left-0 z-10 rounded p-1 transition-colors"
        onClick={() => setViewMonth((month) => month.subtract(1, 'month'))}
      >
        <ChevronLeft className="size-4" />
      </button>
      <button
        type="button"
        aria-label="다음 달"
        className="text-secondary hover:text-primary absolute top-0 right-0 z-10 rounded p-1 transition-colors"
        onClick={() => setViewMonth((month) => month.add(1, 'month'))}
      >
        <ChevronRight className="size-4" />
      </button>
      <MonthGrid month={viewMonth} start={value} rangeEnd={value} minDate="" onDayClick={onPick} />
    </div>
  );
}

/** 날짜 버튼 + 누르면 아래에 미니 달력. 고르면 닫힌다. 스크롤 목록 안에서도 잘리지 않게 Popover로 띄운다. */
export function DatePicker({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          'text-primary flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors',
          open ? 'border-(--event-color) bg-zinc-50 dark:bg-zinc-800' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
        )}
      >
        <Calendar className="size-4 shrink-0 text-zinc-400" />
        <span className="tabular-nums">{dayjs(value).format('M월 D일 (dd)')}</span>
      </PopoverTrigger>
      {/* body에 그려져 부모의 --event-color를 물려받지 못하므로 중립색을 직접 준다 */}
      <PopoverContent align="start" className="w-auto p-3 [--event-color:var(--color-zinc-600)] dark:[--event-color:var(--color-zinc-300)]">
        <DateGrid
          value={value}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
