import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getDueDate, toDue, useAddTask, useDeleteTask, useHiddenTaskLists, useMoveTask, useTaskLists, useUpdateTask } from '@/entities/task';
import { Input } from '@/shared/ui/input';
import { DatePicker } from '@/shared/ui/date-picker';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';
import { TaskListChips } from './TaskListChips';

interface TaskEditFormProps {
  task: Task;
  /** 날짜 모달의 날짜. 다른 날로 옮기면 이날 목록에서 빠진다고 미리 알린다 */
  modalDate: string;
  onDone: () => void;
}

/** 날짜 모달 안에서 목록 자리를 대신하는 할 일 편집 폼. 일정 편집(EventForm)과 같은 줄 구조다. */
export function TaskEditForm({ task, modalDate, onDone }: TaskEditFormProps) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [dueDate, setDueDate] = useState(getDueDate(task) || modalDate);
  const [listId, setListId] = useState(task.listId);
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const { updateTask, updateTaskAsync } = useUpdateTask();
  const { moveTask, moveTaskAsync } = useMoveTask();
  const { deleteTaskAsync } = useDeleteTask();
  const { addTask } = useAddTask();

  // 숨긴 목록은 칩에서 빼되, 지금 할 일이 속한 목록만은 "숨김" 표시로 남긴다
  const chipLists = lists.filter((list) => !hiddenListIds.has(list.id) || list.id === task.listId);
  const leavesThisDay = dueDate !== modalDate;

  const save = () => {
    if (!title.trim()) {
      toast.warning('제목을 입력해주세요');
      return;
    }
    const patch = { title: title.trim(), notes, due: toDue(dueDate) };
    const before = { title: task.title, notes: task.notes ?? '', due: task.due ?? '' };
    const movedList = listId !== task.listId;
    // 목록 이동은 내용 수정이 끝난 뒤에. 동시에 보내면 수정 요청이 이미 옮겨진 할 일을 찾지 못할 수 있다
    const updated = updateTaskAsync({ task, patch });
    if (movedList) updated.then(() => moveTask({ task: { ...task, ...patch }, destination: listId })).catch(() => {});
    else updated.catch(() => {});
    posthog.capture('edit_task', { moved_day: leavesThisDay, moved_list: movedList });

    const message = leavesThisDay ? `${dayjs(dueDate).format('M월 D일 (dd)')}로 옮겼어요` : '할 일을 수정했어요';
    showUndoToast('success', message, () => {
      if (movedList) {
        // 목록을 옮긴 뒤에는 원래 할 일 id가 새 목록에 있으므로 새 목록 기준으로 되돌린다
        const movedTask = { ...task, ...patch, listId };
        moveTaskAsync({ task: movedTask, destination: task.listId })
          .then(() => updateTask({ task: { ...movedTask, listId: task.listId }, patch: before }))
          .catch(() => {});
      } else {
        updateTask({ task: { ...task, ...patch }, patch: before });
      }
      posthog.capture('edit_task_undo');
    });
    onDone();
  };

  const remove = () => {
    const deleted = deleteTaskAsync(task);
    deleted.catch(() => {});
    posthog.capture('delete_task');
    showUndoToast('error', '할 일을 삭제했어요', () => {
      const { title: originalTitle, notes: originalNotes, due, status } = task;
      deleted.then(() => addTask({ listId: task.listId, input: { title: originalTitle, notes: originalNotes, due, status } })).catch(() => {});
    });
    onDone();
  };

  // 일정 폼과 같은 단축키: Ctrl+Enter 저장
  useEffect(() => {
    const saveOnShortcut = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.key !== 'Enter') return;
      e.preventDefault();
      save();
    };
    window.addEventListener('keydown', saveOnShortcut);
    return () => window.removeEventListener('keydown', saveOnShortcut);
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="mx-auto flex w-full max-w-sm flex-col gap-5 [--event-color:var(--color-zinc-600)] dark:[--event-color:var(--color-zinc-300)]"
    >
      <Input
        placeholder="제목을 입력하세요"
        aria-label="제목"
        className="text-primary w-full border-b py-2 text-base font-medium"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoComplete="off"
        autoFocus
      />

      <div className="flex items-center">
        <span className="text-secondary w-10 shrink-0 text-sm font-medium">날짜</span>
        <DatePicker value={dueDate} onChange={setDueDate} />
        {leavesThisDay && <span className="text-secondary ml-3 text-xs">저장하면 이날 목록에서 빠져요</span>}
      </div>

      {chipLists.length > 1 && (
        <div className="flex items-start">
          <span className="text-secondary w-10 shrink-0 pt-1 text-sm font-medium">목록</span>
          <TaskListChips className="flex-1" lists={chipLists} value={listId} onChange={setListId} hiddenListId={hiddenListIds.has(task.listId) ? task.listId : undefined} />
        </div>
      )}

      <div className="flex items-start">
        <span className="text-secondary w-10 shrink-0 pt-2 text-sm font-medium">메모</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="메모"
          aria-label="메모"
          rows={3}
          className="text-primary placeholder:text-secondary border-primary min-w-0 flex-1 resize-none rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-400"
        />
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={remove} className="mr-auto rounded-lg px-3 py-1.5 text-sm font-semibold text-red-500 transition-colors hover:bg-red-500/10">
          삭제
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-zinc-200 px-6 py-1.5 font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          취소
        </button>
        <button type="submit" className="rounded-lg bg-zinc-800 px-6 py-1.5 font-semibold text-white transition-transform hover:scale-105 dark:bg-zinc-200 dark:text-zinc-900">
          저장
        </button>
      </div>
    </form>
  );
}
