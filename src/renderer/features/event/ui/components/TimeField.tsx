import { useState } from 'react';

type Part = 'h' | 'm';

export function TimeField({ label, minutes, onSet }: { label: string; minutes: number; onSet: (minutes: number) => void }) {
  const [pending, setPending] = useState<{ part: Part; digits: string } | null>(null);
  const focusNext = (el: HTMLElement, dir: 1 | -1) => {
    const segs = [...(el.closest('[data-time-root]')?.querySelectorAll<HTMLElement>('[data-time-seg]') ?? [])];
    segs[segs.indexOf(el) + dir]?.focus();
  };

  const onKeyDown = (part: Part) => (e: React.KeyboardEvent<HTMLSpanElement>) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === ':') focusNext(e.currentTarget, k === 'ArrowLeft' ? -1 : 1);
    else if (k === 'Enter') e.currentTarget.blur();
    else if (k === 'Backspace') {
      if (pending?.part === part) setPending(null);
      else if (part === 'm') focusNext(e.currentTarget, -1);
    } else if (/^\d$/.test(k)) {
      const digits = (pending?.part === part ? pending.digits : '') + k;
      const n = Number(digits);
      if (digits.length < 2 && n <= (part === 'h' ? 2 : 5)) setPending({ part, digits });
      else {
        setPending(null);
        if (part === 'h' && n > 23) return e.preventDefault(); // 24 이상은 버림
        onSet(part === 'h' ? n * 60 + (minutes % 60) : Math.floor(minutes / 60) * 60 + n);
        focusNext(e.currentTarget, 1);
      }
    } else return; // Esc는 Radix 다이얼로그가 document 캡처 단계에서 먼저 받는다 → 모달 닫힘
    e.preventDefault();
  };

  const seg = (part: Part) => {
    const value = (part === 'h' ? Math.floor(minutes / 60) : minutes % 60).toString().padStart(2, '0');
    const typed = pending?.part === part ? pending.digits : null; // 한 자리만 친 상태
    return (
      <span
        data-time-seg={part}
        tabIndex={0}
        role="spinbutton"
        aria-label={`${label} ${part === 'h' ? '시' : '분'}`}
        aria-valuenow={Number(value)}
        aria-valuemin={0}
        aria-valuemax={part === 'h' ? 23 : 59}
        onKeyDown={onKeyDown(part)}
        onBlur={() => setPending(null)}
        className={`relative cursor-text rounded-md px-0.75 transition-colors hover:bg-zinc-100 focus:bg-(--event-color)/40 focus:text-zinc-800 dark:hover:bg-zinc-700 dark:focus:text-white ${
          typed !== null
            ? ''
            : 'focus:before:animate-caret-blink focus:before:absolute focus:before:inset-y-0.75 focus:before:left-px focus:before:w-0.5 focus:before:rounded-full focus:before:bg-current motion-reduce:focus:before:animate-none' // 치기 전에도 입력 중임을 보이는 캐럿
        }`}
      >
        {typed !== null ? (
          <>
            {typed}
            <span className="relative text-zinc-300 after:absolute after:inset-x-px after:-bottom-0.5 after:h-0.5 after:animate-pulse after:rounded-full after:bg-current dark:text-zinc-500">
              {value[1]}
            </span>
          </>
        ) : (
          value
        )}
      </span>
    );
  };

  return (
    <div
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).dataset.timeSeg === 'm') return;
        e.preventDefault();
        e.currentTarget.querySelector<HTMLElement>('[data-time-seg="h"]')!.focus();
      }}
      className="text-primary flex h-9 items-center rounded-lg border px-3 text-sm font-medium tabular-nums transition-colors select-none focus-within:border-(--event-color) focus-within:bg-zinc-50 hover:bg-zinc-100 dark:focus-within:bg-zinc-800 dark:hover:bg-zinc-800"
    >
      {seg('h')}
      <span className="px-px text-zinc-400">:</span>
      {seg('m')}
    </div>
  );
}
