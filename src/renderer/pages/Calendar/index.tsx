import { useRef } from 'react';
import { useDate } from '@/shared/hooks/useDate';

import { Header } from '@/widgets/Header';
import { Footer } from '@/widgets/Footer';
import { CalendarGrid, MiniCalendarGrid } from '@/widgets/Calendar';
import { FooterToggleTab } from '@/features/flip';
import { useMiniViewClickArea } from '@/features/mini-view';
import { UpdateNotification } from '@/entities/update';
import { Toaster } from '@/shared/ui/sonner';

export function Calendar() {
  const { days, month, displayMonth, year, handlePrevMonth, handleNextMonth, isCurrentMonth, handleToday, direction } = useDate();
  const rootRef = useRef<HTMLDivElement>(null);
  useMiniViewClickArea(rootRef);

  return (
    <div
      ref={rootRef}
      className="relative ml-auto flex h-screen flex-col rounded-lg transition-[width] duration-300 ease-in-out [contain:layout] [html.mini-view_&]:h-auto [html.mini-view_&]:w-[28rem]"
    >
      <Header displayMonth={displayMonth} year={year} handleNextMonth={handleNextMonth} handlePrevMonth={handlePrevMonth} isCurrentMonth={isCurrentMonth} handleToday={handleToday} />
      <div className="flex min-h-0 flex-1 flex-col transition-all duration-300 ease-in-out [html.flip-calendar_&]:pointer-events-none [html.flip-calendar_&]:-mt-4 [html.flip-calendar_&]:scale-95 [html.flip-calendar_&]:opacity-0 [html.mini-view_&]:hidden">
        <CalendarGrid days={days} month={month} direction={direction} />
        <Footer />
        <FooterToggleTab />
      </div>
      <div className="hidden [html.mini-view_&]:block">
        <MiniCalendarGrid days={days} month={month} />
      </div>
      <UpdateNotification />
      <Toaster />
    </div>
  );
}
