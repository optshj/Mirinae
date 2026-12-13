import { describe, expect, it } from 'vitest';
import { applyTime } from './applyTime';

const t = (start: number, end: number) => ({ start, end });

describe('applyTime', () => {
  it('하루 일정: 시작을 옮기면 종료를 최소 2시간 뒤로 민다', () => {
    expect(applyTime(t(540, 600), 'start', 600, false)).toEqual(t(600, 720));
    expect(applyTime(t(540, 900), 'start', 600, false)).toEqual(t(600, 900));
  });

  it('하루 일정: 23:55를 넘겨 밀지 않는다', () => {
    expect(applyTime(t(540, 600), 'start', 1400, false)).toEqual(t(1400, 1435));
  });

  it('하루 일정: 시작이 그대로면 종료를 밀지 않는다', () => {
    expect(applyTime(t(540, 560), 'start', 540, false)).toEqual(t(540, 560));
  });

  it('하루 일정: 종료를 시작보다 앞으로 옮기면 시작도 그 시각으로 맞춘다', () => {
    expect(applyTime(t(870, 990), 'end', 540, false)).toEqual(t(540, 540));
    expect(applyTime(t(540, 660), 'end', 60, false)).toEqual(t(60, 60));
    expect(applyTime(t(540, 660), 'end', 600, false)).toEqual(t(540, 600));
  });

  it('여러 날 일정: 서로 제약 없이 0~23:55로만 자른다', () => {
    expect(applyTime(t(1320, 540), 'end', 60, true)).toEqual(t(1320, 60));
    expect(applyTime(t(1320, 540), 'start', 2000, true)).toEqual(t(1435, 540));
  });
});
