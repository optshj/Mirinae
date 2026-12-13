export const MAX_TIME = 23 * 60 + 55; // 23:55
export const PREFERRED_GAP = 120; // 시작을 옮기면 종료를 최소 이만큼 뒤로 밀어줌 (2시간)

export type Field = 'start' | 'end';
export type Times = { start: number; end: number };

// 하루 일정: 시작을 옮기면 종료를 최소 2시간 뒤로 밀고, 종료를 시작보다 앞으로 옮기면 시작도 그 시각으로 맞춘다
export function applyTime(base: Times, field: Field, minutes: number, crossDay: boolean): Times {
  const m = Math.max(0, Math.min(minutes, MAX_TIME));
  if (crossDay) return { ...base, [field]: m };
  if (field === 'end') return { start: Math.min(base.start, m), end: m };
  const end = m === base.start ? base.end : Math.max(base.end, Math.min(m + PREFERRED_GAP, MAX_TIME));
  return { start: m, end: Math.max(end, m) };
}

export const timeToMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const minutesToTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
