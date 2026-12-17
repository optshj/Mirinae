import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { MonthGrid } from './range-picker';

/** 한 달짜리 미니 달력. 날짜 하나를 고른다. 선택 색은 부모의 --event-color를 따른다. */
export function DateGrid({ value, onPick, className }: { value: string; onPick: (date: string) => void; className?: string }) {
  const [viewMonth, setViewMonth] = useState(() => dayjs(value || undefined).startOf('month'));

  return (
    <div className={cn('relative w-fit', className)}>
      <button
        type="button"
        aria-label="이전 달"
        className="text-secondary hover:text-primary absolute top-0 left-0 z-10 rounded p-1"
        onClick={() => setViewMonth((month) => month.subtract(1, 'month'))}
      >
        <ChevronLeft className="size-4" />
      </button>
      <button type="button" aria-label="다음 달" className="text-secondary hover:text-primary absolute top-0 right-0 z-10 rounded p-1" onClick={() => setViewMonth((month) => month.add(1, 'month'))}>
        <ChevronRight className="size-4" />
      </button>
      <MonthGrid month={viewMonth} start={value} rangeEnd={value} minDate="" onDayClick={onPick} />
    </div>
  );
}

/** 날짜 버튼 + 누르면 아래에 미니 달력. 고르면 닫힌다. */
export function DatePicker({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', closeOnOutside);
    return () => window.removeEventListener('mousedown', closeOnOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'text-primary flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors',
          open ? 'border-(--event-color) bg-zinc-50 dark:bg-zinc-800' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
        )}
      >
        <Calendar className="size-4 shrink-0 text-zinc-400" />
        <span className="tabular-nums">{dayjs(value).format('M월 D일 (dd)')}</span>
      </button>
      {open && (
        <div className="bg-layer border-primary animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 absolute top-full left-0 z-50 mt-1 origin-top rounded-xl border p-3 shadow-lg duration-150">
          <DateGrid
            value={value}
            onPick={(date) => {
              onChange(date);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
