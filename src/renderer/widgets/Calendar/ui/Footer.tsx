import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { PalletteDropdown } from './PalletteDropdown';
import { FooterEvent, useCalendarItems } from '@/entities/event';
import { SETTING_KEYS } from '@/shared/const/settingKeys';
import { FooterToggleTab } from '@/features/flip';
import { useShowTasks } from '@/entities/task';
import { SomedayPanel, useUndatedTasks } from '@/features/task';
import { cn } from '@/shared/lib/utils';
import { Task } from '@/shared/types/TaskType';

interface FooterProps {
  draggingTaskId?: string;
  onTaskPointerDown: (e: React.PointerEvent, task: Task) => void;
}

export function Footer({ draggingTaskId, onTaskPointerDown }: FooterProps) {
  const { items } = useCalendarItems();
  const undatedTasks = useUndatedTasks();
  const { showTasks } = useShowTasks();
  const [colorId, setColorId] = useState<string>(localStorage.getItem(SETTING_KEYS.footerColor) ?? '11');
  const [tomorrow, setTomorrow] = useState(() => dayjs().add(1, 'day').startOf('day').toDate());

  useEffect(() => {
    const msUntilMidnight = dayjs().endOf('day').diff(dayjs()) + 1;

    const timeout = setTimeout(() => {
      setTomorrow(dayjs().add(1, 'day').startOf('day').toDate());
    }, msUntilMidnight);

    return () => clearTimeout(timeout);
  }, [tomorrow]);

  const todayEvent = useMemo(() => {
    const today = dayjs(tomorrow).subtract(1, 'day');
    return items.filter((event) => dayjs(event.category === 'time' ? event.start.dateTime : event.start.date).isSame(today, 'day'));
  }, [items, tomorrow]);

  const upcomingEvent = useMemo(
    () =>
      items.filter((event) => {
        const start = event.category === 'time' ? new Date(event.start.dateTime) : new Date(event.start.date);
        return start >= tomorrow;
      }),
    [items, tomorrow]
  );

  const importantEvent = useMemo(() => upcomingEvent.filter((event) => event.colorId === colorId), [upcomingEvent, colorId]);

  return (
    <>
      <footer
        className={cn(
          'bg-surface border-surface grid h-48 shrink-0 overflow-hidden rounded-b-xl border-t transition-[height,opacity,visibility,border-width] duration-300 ease-in-out [html.flip-footer_&]:pointer-events-none [html.flip-footer_&]:invisible [html.flip-footer_&]:h-0 [html.flip-footer_&]:border-t-0 [html.flip-footer_&]:opacity-0',
          showTasks ? 'grid-cols-4' : 'grid-cols-3'
        )}
      >
        <FooterEvent items={todayEvent} hideDate title="오늘 일정" description="오늘의 일정이 없습니다" />
        <FooterEvent items={upcomingEvent} title="다가오는 일정" description="다가오는 일정이 없습니다" />
        <FooterEvent items={importantEvent} title={<PalletteDropdown colorId={colorId} setColorId={setColorId} />} description="선택한 색상의 일정이 표시됩니다" />
        {showTasks && <SomedayPanel tasks={undatedTasks} draggingTaskId={draggingTaskId} onTaskPointerDown={onTaskPointerDown} />}
      </footer>
      <FooterToggleTab />
    </>
  );
}
