import { describe, expect, it } from 'vitest';
import { Task } from '@/shared/types/TaskType';
import { groupTasksByDueDate, placeTaskChipsInWeek } from './placeTaskChips';

const makeTask = (id: string, due: string, extra: Partial<Task> = {}): Task => ({
  kind: 'tasks#task',
  id,
  etag: '',
  title: id,
  updated: '',
  selfLink: '',
  position: id,
  status: 'needsAction',
  listId: 'list',
  due: `${due}T00:00:00.000Z`,
  ...extra
});

const week = { start: '2026-12-13', end: '2026-12-19' };

describe('placeTaskChipsInWeek', () => {
  it('할 일은 그날 일정이 쓴 줄 아래부터 놓는다', () => {
    const tasksByDate = groupTasksByDueDate([makeTask('a', '2026-12-15')]);
    const eventSegments = [{ start: '2026-12-14', end: '2026-12-16', lane: 1 }];
    const { chips } = placeTaskChipsInWeek(tasksByDate, week, eventSegments, {}, 4);
    expect(chips).toEqual([expect.objectContaining({ date: '2026-12-15', lane: 2 })]);
  });

  it('칸에 안 들어가는 할 일은 +n으로 센다', () => {
    const tasksByDate = groupTasksByDueDate([makeTask('a', '2026-12-15'), makeTask('b', '2026-12-15'), makeTask('c', '2026-12-15')]);
    const eventSegments = [{ start: '2026-12-15', end: '2026-12-15', lane: 0 }];
    const { chips, overflowByDate } = placeTaskChipsInWeek(tasksByDate, week, eventSegments, {}, 2);
    expect(chips.map((chip) => chip.task.id)).toEqual(['a']);
    expect(overflowByDate['2026-12-15']).toBe(2);
  });

  it('일정이 이미 넘친 날은 할 일도 전부 +n이다', () => {
    const tasksByDate = groupTasksByDueDate([makeTask('a', '2026-12-15')]);
    const { chips, overflowByDate } = placeTaskChipsInWeek(tasksByDate, week, [], { '2026-12-15': 1 }, 3);
    expect(chips).toEqual([]);
    expect(overflowByDate['2026-12-15']).toBe(1);
  });

  it('미완료가 완료보다 위에 온다', () => {
    const tasksByDate = groupTasksByDueDate([makeTask('a', '2026-12-15', { status: 'completed' }), makeTask('b', '2026-12-15')]);
    const { chips } = placeTaskChipsInWeek(tasksByDate, week, [], {}, 3);
    expect(chips.map((chip) => chip.task.id)).toEqual(['b', 'a']);
  });

  it('이번 주 밖의 할 일과 날짜 없는 할 일은 놓지 않는다', () => {
    const tasksByDate = groupTasksByDueDate([makeTask('a', '2026-12-25'), makeTask('b', '2026-12-15', { due: undefined })]);
    expect(placeTaskChipsInWeek(tasksByDate, week, [], {}, 3).chips).toEqual([]);
  });
});
