import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

export type DateProps = {
  days: Date[];
  year: number;
  month: number;
  displayMonth: number;
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  isCurrentMonth: boolean;
  handleToday: () => void;
  direction: 1 | -1;
};

export function useDate() {
  const [viewDate, setViewDate] = useState(dayjs());
  // 달 전환 슬라이드 방향: 다음 달이면 1(오른쪽에서 들어옴), 이전 달이면 -1
  const [direction, setDirection] = useState<1 | -1>(1);

  const year = viewDate.year();
  const month = viewDate.month();
  const displayMonth = viewDate.month() + 1;

  const days = useMemo(() => {
    const startDay = viewDate.startOf('month').startOf('week');
    return Array.from({ length: 42 }, (_, i) => startDay.add(i, 'day').toDate());
  }, [viewDate]);

  const handlePrevMonth = () => {
    setDirection(-1);
    setViewDate(viewDate.subtract(1, 'month'));
  };
  const handleNextMonth = () => {
    setDirection(1);
    setViewDate(viewDate.add(1, 'month'));
  };
  const handleToday = () => {
    setDirection(viewDate.isAfter(dayjs(), 'month') ? -1 : 1);
    setViewDate(dayjs());
  };
  const isCurrentMonth = viewDate.isSame(dayjs(), 'month');

  return {
    days,
    year,
    month,
    displayMonth,
    handlePrevMonth,
    handleNextMonth,
    isCurrentMonth,
    handleToday,
    direction
  };
}
