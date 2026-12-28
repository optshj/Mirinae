import dayjs from 'dayjs';
import { useState, useMemo, useLayoutEffect, useRef } from 'react';

import { ScheduleModal } from './ScheduleModal';
import { EventList, useCalendarItems, buildMonthSegments, buildHolidays, useHolidayEvents, useHoliday, EventSegment } from '@/entities/event';
import { useEventDrag, DragGhost } from '@/features/event-drag';
import { TaskChip, TaskChipPlacement, groupTasksByDueDate, placeTaskChipsInWeek, useVisibleTasks } from '@/entities/task';
import { Task } from '@/shared/types/TaskType';

import { Dialog } from '@/shared/ui/dialog';
import { DateProps } from '@/shared/hooks/useDate';
import { cn } from '@/shared/lib/utils';

const DATE_HEADER_PX = 32;
const LANE_PX = 20;
const LANE_GAP_PX = 4;

type Holidays = ReturnType<typeof buildHolidays>;
const NO_HOLIDAYS: Holidays = { dates: new Set(), names: {} };

export function CalendarGrid({ days, month, direction, eventDrag }: Pick<DateProps, 'days' | 'month' | 'direction'> & { eventDrag: ReturnType<typeof useEventDrag> }) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [open, setOpen] = useState(false);
  const [maxLanes, setMaxLanes] = useState(1);
  const weeksRef = useRef<HTMLDivElement>(null);

  const { items } = useCalendarItems();
  const tasks = useVisibleTasks();
  const { drag, previewRange, ghostRef, posRef, startDrag, startTaskDrag } = eventDrag;
  const { data: holidayData } = useHolidayEvents();
  const { showHoliday } = useHoliday();

  // 창 높이(크기 조절, '달력만' 전환)에 맞춰 들어가는 만큼 줄 수를 정한다. 6개 행은 높이가 같아서 컨테이너만 재면 된다.
  useLayoutEffect(() => {
    const el = weeksRef.current;
    if (!el) return;
    const measure = () => {
      const rowHeight = el.clientHeight / 6;
      setMaxLanes(Math.max(1, Math.floor((rowHeight - DATE_HEADER_PX + LANE_GAP_PX) / (LANE_PX + LANE_GAP_PX))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const holidays = useMemo(() => (showHoliday ? buildHolidays(holidayData?.items ?? []) : NO_HOLIDAYS), [holidayData, showHoliday]);
  const laneItems = useMemo(() => {
    const holidayIds = new Set((holidayData?.items ?? []).map((event) => event.id));
    return items.filter((event) => !holidayIds.has(event.id));
  }, [items, holidayData]);

  const weekArray = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  }, [days]);

  const weekRanges = useMemo(() => weekArray.map((week) => ({ start: dayjs(week[0]).format('YYYY-MM-DD'), end: dayjs(week[6]).format('YYYY-MM-DD') })), [weekArray]);

  // 주(week)마다 전체 items를 다시 훑지 않고 한 번에 계산 - 공휴일 표시 토글처럼 items 레퍼런스만
  // 바뀌는 경우에도 영향 없는 주까지 매번 재계산되던 걸 줄인다.
  const monthSegments = useMemo(() => buildMonthSegments(laneItems, weekRanges, maxLanes), [laneItems, weekRanges, maxLanes]);

  // 할 일은 그날 일정 아래 줄에 놓고, 넘치는 만큼은 일정의 "+n"에 합친다
  const monthTaskChips = useMemo(() => {
    const tasksByDate = groupTasksByDueDate(tasks);
    return weekRanges.map((week, weekIndex) => {
      const { visible, overflowByDate } = monthSegments[weekIndex];
      const placed = placeTaskChipsInWeek(tasksByDate, week, visible, overflowByDate, maxLanes);
      const mergedOverflow = { ...overflowByDate };
      Object.entries(placed.overflowByDate).forEach(([date, count]) => {
        mergedOverflow[date] = (mergedOverflow[date] ?? 0) + count;
      });
      return { chips: placed.chips, overflowByDate: mergedOverflow };
    });
  }, [tasks, weekRanges, monthSegments, maxLanes]);

  const draggingEventId = drag?.seg?.event.id ?? drag?.task?.id ?? null;

  return (
    <div className="bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-xl [html:not(.flip-footer)_&]:rounded-b-none">
      <div className="bg-background-primary grid grid-cols-7 py-2 text-center">
        <div className="text-red-400" aria-label="일요일">
          일
        </div>
        {['월', '화', '수', '목', '금'].map((d) => (
          <div className="text-primary" key={d}>
            {d}
          </div>
        ))}
        <div className="text-blue-400" aria-label="토요일">
          토
        </div>
      </div>

      <div ref={weeksRef} className="min-h-0 flex-1">
        <div
          key={weekRanges[0].start}
          className={cn('animate-in fade-in grid h-full grid-rows-6 duration-200 ease-out motion-reduce:animate-none', direction === 1 ? 'slide-in-from-right-12' : 'slide-in-from-left-12')}
        >
          {weekArray.map((week, weekIndex) => (
            <WeekRow
              key={weekIndex}
              week={week}
              month={month}
              visible={monthSegments[weekIndex].visible}
              taskChips={monthTaskChips[weekIndex].chips}
              overflowByDate={monthTaskChips[weekIndex].overflowByDate}
              maxLanes={maxLanes}
              holidays={holidays}
              onPickDate={(date) => {
                setSelectedDate(date);
                setOpen(true);
              }}
              onEventPointerDown={startDrag}
              onTaskPointerDown={startTaskDrag}
              draggingEventId={draggingEventId}
              previewRange={previewRange}
            />
          ))}
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <ScheduleModal date={selectedDate} />
        </Dialog>

        {drag && <DragGhost seg={drag.seg} task={drag.task} grabDate={drag.grabDate} ghost={drag.ghost} ghostRef={ghostRef} posRef={posRef} />}
      </div>
    </div>
  );
}

interface WeekRowProps {
  week: Date[];
  month: number;
  visible: EventSegment[];
  taskChips: TaskChipPlacement[];
  overflowByDate: Record<string, number>;
  maxLanes: number;
  holidays: Holidays;
  onPickDate: (date: Date) => void;
  onEventPointerDown: (e: React.PointerEvent, seg: EventSegment) => void;
  onTaskPointerDown: (e: React.PointerEvent, task: Task) => void;
  draggingEventId: string | null;
  previewRange: { start: string; end: string } | null;
}
function WeekRow({ week, month, visible, taskChips, overflowByDate, maxLanes, holidays, onPickDate, onEventPointerDown, onTaskPointerDown, draggingEventId, previewRange }: WeekRowProps) {
  const weekStart = dayjs(week[0]).format('YYYY-MM-DD');

  return (
    <div className="border-surface relative grid grid-cols-7 border-t first:border-t-0">
      {week.map((date) => {
        const isCurrentMonth = date.getMonth() === month;
        const isToday = dayjs(date).isSame(dayjs(), 'day');
        const dateKey = dayjs(date).format('YYYY-MM-DD');
        const more = overflowByDate[dateKey] ?? 0;
        const isDropPreview = previewRange !== null && dateKey >= previewRange.start && dateKey <= previewRange.end;
        const isHoliday = holidays.dates.has(dateKey);
        const isRestDay = date.getDay() === 0 || isHoliday;
        const holidayNames = holidays.names[dateKey];

        return (
          <div
            key={dateKey}
            data-date={dateKey}
            className={cn(
              '@container flex h-full w-full flex-col overflow-hidden rounded-md transition-colors',
              draggingEventId === null && 'hover:bg-main-color/20',
              isDropPreview && 'bg-main-color/10'
            )}
            onClick={() => onPickDate(date)}
          >
            <div className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 p-1 font-semibold ${isCurrentMonth ? 'text-primary' : 'text-secondary'}`}>
              <div className="flex min-w-0 justify-end">
                {more > 0 && (
                  <span
                    aria-label={`일정 ${more}개 더 있음`}
                    className="text-secondary bg-surface-fill min-w-0 truncate rounded-[5px] bg-black/5 px-1.25 text-[10px] font-medium tabular-nums dark:bg-white/10"
                  >
                    {/* 칸 폭에 따라 +3개 일정 → +3개 → +3 */}+{more}
                    <span className="hidden @min-[104px]:inline">개</span>
                    <span className="hidden @min-[140px]:inline"> 일정</span>
                  </span>
                )}
              </div>
              <div
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md tracking-tighter',
                  isRestDay && (isCurrentMonth ? 'text-red-400' : 'text-red-400/50'),
                  isToday && 'bg-red-400 text-white'
                )}
              >
                {date.getDate()}
              </div>
              <span className={cn('truncate text-[10px] font-semibold', isHoliday ? (isCurrentMonth ? 'text-red-400' : 'text-red-400/50') : 'text-secondary')}>{holidayNames?.join(' · ')}</span>
            </div>

            <div className="min-h-0 flex-1" />
          </div>
        );
      })}

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-7"
        style={{
          top: DATE_HEADER_PX,
          rowGap: LANE_GAP_PX,
          gridTemplateRows: `repeat(${maxLanes}, ${LANE_PX}px)`
        }}
      >
        {visible.map((seg) => (
          <EventList
            key={seg.event.id + seg.start}
            seg={seg}
            weekStart={weekStart}
            onClick={onPickDate}
            onPointerDown={onEventPointerDown}
            dimmed={seg.event.id === draggingEventId}
            interactive={draggingEventId === null}
          />
        ))}
        {taskChips.map((chip) => (
          <TaskChip
            key={chip.task.id}
            task={chip.task}
            date={chip.date}
            weekStart={weekStart}
            lane={chip.lane}
            onClick={onPickDate}
            onPointerDown={onTaskPointerDown}
            dimmed={chip.task.id === draggingEventId}
            interactive={draggingEventId === null}
          />
        ))}
      </div>
    </div>
  );
}
