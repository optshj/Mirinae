import { useRef } from 'react';
import { useDate } from '@/shared/hooks/useDate';

import { Header } from '@/widgets/Header';
import { TasksView } from '@/widgets/Tasks';
import { CalendarView } from '@/widgets/Calendar';
import { useMiniViewClickArea } from '@/features/mini-view';
import { UpdateNotification } from '@/entities/update';
import { Toaster } from '@/shared/ui/sonner';
import { Tabs, TabsContent } from '@/shared/ui/tabs';

export function Calendar() {
  const { days, month, displayMonth, year, handlePrevMonth, handleNextMonth, isCurrentMonth, handleToday, direction } = useDate();
  const rootRef = useRef<HTMLDivElement>(null);
  useMiniViewClickArea(rootRef);

  return (
    <Tabs
      ref={rootRef}
      defaultValue="calendar"
      activationMode="manual"
      className="relative ml-auto flex h-screen flex-col rounded-lg transition-[width] duration-300 ease-in-out [contain:layout] [html.mini-view_&]:h-auto [html.mini-view_&]:w-[28rem]"
    >
      <Header displayMonth={displayMonth} year={year} handleNextMonth={handleNextMonth} handlePrevMonth={handlePrevMonth} isCurrentMonth={isCurrentMonth} handleToday={handleToday} />
      <TabsContent value="calendar" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden [html.mini-view_&]:flex">
        <CalendarView days={days} month={month} direction={direction} />
      </TabsContent>
      <TabsContent value="tasks" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden [html.mini-view_&]:hidden">
        <TasksView />
      </TabsContent>
      <UpdateNotification />
      <Toaster />
    </Tabs>
  );
}
