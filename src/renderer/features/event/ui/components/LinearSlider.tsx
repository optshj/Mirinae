import { useRef, useState, useEffect } from 'react';
import { AlarmClock, AlarmClockOff, ArrowRight } from 'lucide-react';
import { FormState } from '../../types/FormType';
import { applyTime, MAX_TIME, PREFERRED_GAP, minutesToTime, timeToMinutes, type Field, type Times } from './applyTime';
import { TimeField } from './TimeField';

const MINUTES_IN_DAY = 1440;
const LANE2_Y = 28; // 여러 날 일정에서 이 y(px)보다 아래면 종료 레인

interface SliderProps {
  updateForm: (key: keyof FormState, value: FormState[keyof FormState]) => void;
  defaultTime?: [string, string];
  startDate: string;
  endDate: string;
}

export function LinearSlider({ updateForm, defaultTime = ['08:00', '12:00'], startDate, endDate }: SliderProps) {
  const crossDay = endDate > startDate;
  const trackRef = useRef<HTMLDivElement>(null);
  const [times, setTimes] = useState<Times>({ start: timeToMinutes(defaultTime[0]), end: timeToMinutes(defaultTime[1]) });
  const [dragging, setDragging] = useState<Field | null>(null);
  const { start, end } = times;

  const commit = (next: Times) => {
    setTimes(next);
    updateForm('start', minutesToTime(next.start));
    updateForm('end', minutesToTime(next.end));
  };
  const setTime = (field: Field, minutes: number, base = times) => commit(applyTime(base, field, minutes, crossDay));

  // 슬라이더와 시각 칸 중 무엇으로 시간을 정했는지 폼에 남긴다(저장 이벤트에 실려 나감). 폼을 열 때마다 새로 센다
  const used = useRef(new Set<'slider' | 'field'>());
  const markInput = (method: 'slider' | 'field') => {
    used.current.add(method);
    updateForm('timeInput', used.current.size > 1 ? 'both' : method);
  };
  useEffect(() => {
    updateForm('timeInput', undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열릴 때 한 번만
  }, []);

  // 여러 날 → 하루로 돌아왔는데 종료가 시작보다 앞서 있으면 기본 간격으로 밀어줌
  useEffect(() => {
    if (!crossDay && end < start) commit(applyTime(times, 'end', start + PREFERRED_GAP, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 하루/여러 날이 바뀔 때만 보정한다
  }, [crossDay]);

  const pointAt = (e: { clientX: number; clientY: number }) => {
    const rect = trackRef.current!.getBoundingClientRect();
    const ratio = Math.max(0, Math.min((e.clientX - rect.left) / rect.width, 1));
    const minutes = Math.min(Math.round((ratio * MINUTES_IN_DAY) / 5) * 5, MAX_TIME);
    const lane: 1 | 2 = crossDay && e.clientY - rect.top > LANE2_Y ? 2 : 1;
    return { minutes, lane };
  };

  // 썸을 누르면 그 썸을, 트랙 빈 곳을 누르면 가까운 썸을 그 자리로 옮기고 그대로 드래그.
  // 드래그 중엔 누른 순간의 시각을 기준으로 계산해서, 밀렸던 종료가 되돌아오면 원래 자리로 돌아온다
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const thumb = (e.target as HTMLElement).closest<HTMLElement>('[data-thumb]')?.dataset.thumb as Field | undefined;
    const { minutes, lane } = pointAt(e);
    const field = thumb ?? (crossDay ? (lane === 2 ? 'end' : 'start') : nearestThumb(times, minutes));
    const origin = times;
    if (!thumb) {
      setTime(field, minutes, origin);
      markInput('slider');
    }

    setDragging(field);
    const move = (ev: PointerEvent) => {
      const m = pointAt(ev).minutes;
      if (m !== origin[field]) markInput('slider'); // 썸을 눌렀다 그냥 놓은 건 세지 않는다
      setTime(field, m, origin);
    };
    const up = () => {
      setDragging(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="w-full">
      <div data-time-root className="mb-3 flex items-center">
        <span className="text-secondary w-10 shrink-0 text-sm font-medium select-none">시간</span>
        <TimeField label="시작 시각" minutes={start} onSet={(m) => (markInput('field'), setTime('start', m))} />
        <ArrowRight className="mx-2 h-4 w-4 shrink-0 text-zinc-400" />
        <TimeField label="종료 시각" minutes={end} onSet={(m) => (markInput('field'), setTime('end', m))} />
      </div>
      <div className="flex">
        <div className="w-10 shrink-0" />
        <div className={`relative flex-1 cursor-pointer ${crossDay ? 'h-14' : 'h-9.5'}`} onPointerDown={handlePointerDown}>
          <div ref={trackRef} className="absolute h-4 w-full rounded-full bg-zinc-200 dark:bg-zinc-700" />
          {crossDay && <div className="absolute top-10 h-4 w-full rounded-full bg-zinc-200 dark:bg-zinc-700" />}

          {crossDay ? (
            <>
              <SliderFill left={start} width={MINUTES_IN_DAY - start} className="rounded-r-full" />
              <SliderFill left={0} width={end} className="top-10 rounded-l-full" />
              <LaneRuler className="bottom-10" covered={(h) => h * 60 >= start} />
              <LaneRuler className="top-10" covered={(h) => h * 60 <= end} />
            </>
          ) : (
            <>
              <SliderFill left={start} width={end - start} />
              <LaneRuler className="bottom-5.5" covered={(h) => h * 60 >= start && h * 60 <= end} />
            </>
          )}

          {Array.from({ length: 9 }, (_, i) => i * 3).map((h) => (
            <span
              key={h}
              className={`absolute top-5.5 -ml-1.5 tabular-nums ${h % 6 === 0 ? 'text-xs font-medium text-zinc-500' : 'text-[10px] text-zinc-400 dark:text-zinc-500'}`}
              style={{ left: pct(h * 60) }}
            >
              {h.toString().padStart(2, '0')}
            </span>
          ))}

          <SliderThumb field="start" minutes={start} active={dragging === 'start'} className={dragging === 'start' ? 'z-40' : start > MAX_TIME - 30 ? 'z-35' : 'z-20'} />
          <SliderThumb field="end" minutes={end} active={dragging === 'end'} className={`${crossDay ? 'top-12' : ''} ${dragging === 'end' ? 'z-40' : end < 30 ? 'z-35' : 'z-25'}`} />
        </div>
      </div>
    </div>
  );
}

function LaneRuler({ className, covered }: { className: string; covered: (hour: number) => boolean }) {
  return (
    <>
      {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => {
        const size = h % 6 === 0 ? 'h-2 w-[1.5px]' : h % 3 === 0 ? 'h-2 w-px' : 'h-1 w-px';
        return (
          <div
            key={h}
            className={`pointer-events-none absolute z-15 -translate-x-1/2 ${size} ${covered(h) ? 'bg-white/85' : 'bg-zinc-400 dark:bg-zinc-500'} ${className}`}
            style={{ left: pct(h * 60) }}
          />
        );
      })}
    </>
  );
}

function SliderFill({ left, width, className = '' }: { left: number; width: number; className?: string }) {
  return <div className={`absolute z-10 h-4 bg-(--event-color) dark:saturate-70 ${className}`} style={{ left: pct(left), width: pct(width) }} />;
}

function SliderThumb({ field, minutes, active, className }: { field: Field; minutes: number; active: boolean; className: string }) {
  const Icon = field === 'start' ? AlarmClock : AlarmClockOff;
  return (
    <div
      data-thumb={field}
      className={`bg-layer absolute top-2 flex h-6.5 w-6.5 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-(--event-color) transition-transform duration-150 active:cursor-grabbing dark:saturate-70 ${active ? 'scale-120' : 'hover:scale-110'} ${className}`}
      style={{ left: pct(minutes) }}
    >
      <Icon className="text-[color-mix(in_srgb,var(--event-color),#000_32%)] dark:text-[color-mix(in_srgb,var(--event-color),#fff_25%)]" strokeWidth={3} size={15} />
    </div>
  );
}

const nearestThumb = ({ start, end }: Times, m: number): Field => {
  const ds = Math.abs(m - start);
  const de = Math.abs(m - end);
  return ds < de || (ds === de && m < start) ? 'start' : 'end';
};

const pct = (minutes: number) => `${(minutes / MINUTES_IN_DAY) * 100}%`;
