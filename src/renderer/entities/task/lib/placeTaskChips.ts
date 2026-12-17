import dayjs from 'dayjs';
import { Task } from '@/shared/types/TaskType';
import { byPosition } from './orderTasks';

/** 구글 할 일의 due는 시간 없이 날짜만 의미가 있다(RFC 3339 자정 UTC). */
export const getDueDate = (task: Task) => task.due?.slice(0, 10) ?? '';

export const toDue = (date: string) => `${date}T00:00:00.000Z`;

export type TaskChip = { task: Task; date: string; lane: number };

interface LaneSegment {
  start: string;
  end: string;
  lane: number;
}

/** 그날을 지나는 일정 중 가장 아래 줄 + 1. 중간에 빈 줄이 있어도 할 일은 그 아래부터 놓는다. */
function countLanesUsedOn(date: string, eventSegments: LaneSegment[]) {
  const lanesOnDate = eventSegments.filter((segment) => segment.start <= date && date <= segment.end).map((segment) => segment.lane + 1);
  return Math.max(0, ...lanesOnDate);
}

/** 칸 안에서 미완료 먼저, 그다음 구글 순서 */
const byStatusThenPosition = (a: Task, b: Task) => Number(a.status === 'completed') - Number(b.status === 'completed') || byPosition(a, b);

/**
 * 한 주의 할 일 칩 자리를 정한다. 할 일은 그날 일정이 쓴 마지막 줄 아래부터 채우고,
 * 칸에 다 안 들어가는 만큼은 그날의 "+n"에 더한다. 일정이 이미 넘친 날은 할 일도 전부 "+n"으로 간다.
 */
export function placeTaskChipsInWeek(
  tasksByDate: Map<string, Task[]>,
  week: { start: string; end: string },
  eventSegments: LaneSegment[],
  eventOverflowByDate: Record<string, number>,
  maxLanes: number
) {
  const chips: TaskChip[] = [];
  const overflowByDate: Record<string, number> = {};

  for (let day = dayjs(week.start); !day.isAfter(week.end, 'day'); day = day.add(1, 'day')) {
    const date = day.format('YYYY-MM-DD');
    const tasks = tasksByDate.get(date);
    if (!tasks?.length) continue;

    const eventLanesUsed = eventOverflowByDate[date] ? maxLanes : countLanesUsedOn(date, eventSegments);

    [...tasks].sort(byStatusThenPosition).forEach((task, index) => {
      const lane = eventLanesUsed + index;
      if (lane < maxLanes) chips.push({ task, date, lane });
      else overflowByDate[date] = (overflowByDate[date] ?? 0) + 1;
    });
  }

  return { chips, overflowByDate };
}

export function groupTasksByDueDate(tasks: Task[]) {
  const tasksByDate = new Map<string, Task[]>();
  tasks.forEach((task) => {
    const date = getDueDate(task);
    if (date) tasksByDate.set(date, [...(tasksByDate.get(date) ?? []), task]);
  });
  return tasksByDate;
}
