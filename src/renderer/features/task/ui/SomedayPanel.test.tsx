import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Task } from '@/shared/types/TaskType';
import { SomedayPanel } from './SomedayPanel';

const addTask = vi.hoisted(() => vi.fn());

vi.mock('@/entities/task', () => ({
  useAddTask: () => ({ addTask }),
  useHiddenTaskLists: () => ({ hiddenListIds: new Set() }),
  useTaskAccess: () => ({ granted: true, connect: vi.fn() }),
  useTaskLists: () => [{ id: 'list', title: '할 일' }]
}));
vi.mock('@/shared/hooks/useLogin', () => ({ useLogin: () => ({ isAuthenticated: true }) }));
vi.mock('@/shared/lib/posthog', () => ({ posthog: { capture: vi.fn() } }));
vi.mock('@/shared/ui/input', () => ({ Input: (props: React.ComponentProps<'input'>) => <input {...props} /> }));
vi.mock('../hooks/useAssignTaskDate', () => ({ useAssignTaskDate: () => vi.fn() }));
vi.mock('./TaskCard', () => ({ TaskCheck: () => null, TaskDelete: () => null }));

const panel = (tasks: Task[]) => <SomedayPanel tasks={tasks} onTaskPointerDown={vi.fn()} />;
const queryInput = () => screen.queryByRole<HTMLInputElement>('textbox');

function submitTitle(title: string) {
  fireEvent.click(screen.getByRole('button', { name: '나중에 할 일 적기' }));
  fireEvent.change(queryInput()!, { target: { value: title } });
  fireEvent.submit(queryInput()!.form!);
}

beforeEach(() => addTask.mockClear());

it('추가한 할 일이 목록에 들어올 때까지 입력 줄을 두었다가 함께 바꾼다', () => {
  const { rerender } = render(panel([]));
  submitTitle('여권 갱신');
  expect(queryInput()?.value).toBe('여권 갱신');

  fireEvent.submit(queryInput()!.form!);
  expect(addTask).toHaveBeenCalledTimes(1);

  rerender(panel([{ id: 'temp-1', title: '여권 갱신', listId: 'list', status: 'needsAction' } as Task]));
  expect(queryInput()).toBeNull();
  expect(screen.getByText('여권 갱신')).toBeTruthy();
});

it('저장에 실패하면 적은 내용으로 입력 줄을 다시 연다', () => {
  const { rerender } = render(panel([]));
  submitTitle('여권 갱신');
  rerender(panel([{ id: 'temp-1', title: '여권 갱신', listId: 'list', status: 'needsAction' } as Task]));
  rerender(panel([]));
  act(() => addTask.mock.calls[0][1].onError());
  expect(queryInput()?.value).toBe('여권 갱신');
});

it('네 개씩 넘기고, 적기 시작하면 첫 쪽으로 돌아온다', () => {
  const tasks = Array.from({ length: 6 }, (_, index) => ({ id: `${index}`, title: `할 일 ${index}`, listId: 'list', status: 'needsAction' }) as Task);
  const { rerender } = render(panel(tasks));
  const shownTitles = () => screen.queryAllByText(/^할 일 \d$/).map((element) => element.textContent);
  expect(shownTitles()).toEqual(['할 일 0', '할 일 1', '할 일 2', '할 일 3']);

  fireEvent.click(screen.getByRole('button', { name: '다음 쪽' }));
  expect(shownTitles()).toEqual(['할 일 4', '할 일 5']);

  fireEvent.click(screen.getByRole('button', { name: '나중에 할 일 적기' }));
  expect(shownTitles()).toEqual(['할 일 0', '할 일 1', '할 일 2']);

  // 줄어서 한 쪽이 되면 넘기기 버튼이 사라진다
  fireEvent.keyDown(queryInput()!, { key: 'Escape' });
  rerender(panel(tasks.slice(0, 4)));
  expect(screen.queryByRole('button', { name: '다음 쪽' })).toBeNull();
});
