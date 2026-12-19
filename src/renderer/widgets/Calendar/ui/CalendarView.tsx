import { DateProps } from '@/shared/hooks/useDate';
import { Footer } from './Footer';
import { CalendarGrid } from './CalendarGrid';
import { MiniCalendarGrid } from './MiniCalendarGrid';

export function CalendarView({ days, month, direction }: Pick<DateProps, 'days' | 'month' | 'direction'>) {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col transition-all duration-300 ease-in-out [html.flip-calendar_&]:pointer-events-none [html.flip-calendar_&]:-mt-4 [html.flip-calendar_&]:scale-95 [html.flip-calendar_&]:opacity-0 [html.mini-view_&]:hidden">
        <CalendarGrid days={days} month={month} direction={direction} />
        <Footer />
      </div>
      <div className="hidden [html.mini-view_&]:block">
        <MiniCalendarGrid days={days} month={month} />
      </div>
    </>
  );
}
