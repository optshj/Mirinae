import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getDueDate, toDue, useHiddenTaskLists, useMoveTask, useTaskLists, useUpdateTask } from '@/entities/task';
import { DatePicker } from '@/shared/ui/date-picker';
import { posthog } from '@/shared/lib/posthog';
import { showUndoToast } from '@/shared/ui/sonner';
import { Task } from '@/shared/types/TaskType';
import { TaskListChips } from './TaskListChips';
import { useRemoveTask } from './TaskRow';

interface TaskEditFormProps {
  task: Task;
  /** 날짜 모달의 날짜 */
  modalDate: string;
  onDone: () => void;
}

/**
 * 할 일 줄을 누르면 그 자리에서 펼쳐지는 편집 카드. 수정 버튼·바깥 클릭·Enter·Ctrl+Enter면 저장, Esc면 취소.
 * 바뀐 게 없으면 저장하지 않고 닫기만 한다.
 */
export function TaskEditForm({ task, modalDate, onDone }: TaskEditFormProps) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [dueDate, setDueDate] = useState(getDueDate(task) || modalDate);
  const [listId, setListId] = useState(task.listId);
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const { updateTask, updateTaskAsync } = useUpdateTask();
  const { moveTask, moveTaskAsync } = useMoveTask();
  const removeTask = useRemoveTask();

  // 숨긴 목록은 칩에서 빼되, 지금 할 일이 속한 목록만은 "숨김" 표시로 남긴다
  const chipLists = lists.filter((list) => !hiddenListIds.has(list.id) || list.id === task.listId);
  const leavesThisDay = dueDate !== modalDate;
  const cardRef = useRef<HTMLFormElement>(null);
  const changed = title.trim() !== task.title || notes !== (task.notes ?? '') || dueDate !== (getDueDate(task) || modalDate) || listId !== task.listId;

  const save = () => {
    if (!changed) {
      onDone();
      return;
    }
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
    removeTask(task);
    onDone();
  };

  // 일정 폼과 같은 단축키 Ctrl+Enter, 그리고 카드 바깥을 누르면 저장
  useEffect(() => {
    const saveOnShortcut = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.key !== 'Enter') return;
      e.preventDefault();
      save();
    };
    const saveOnOutsidePointer = (e: PointerEvent) => {
      const target = e.target as Element;
      // 날짜 달력(DatePicker)은 카드 바깥에 그려지지만 편집의 일부다
      if (target.closest('[data-slot=popover-content]')) return;
      if (cardRef.current && !cardRef.current.contains(target)) save();
    };
    window.addEventListener('keydown', saveOnShortcut);
    document.addEventListener('pointerdown', saveOnOutsidePointer);
    return () => {
      window.removeEventListener('keydown', saveOnShortcut);
      document.removeEventListener('pointerdown', saveOnOutsidePointer);
    };
  });

  return (
    <form
      ref={cardRef}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        // 모달까지 닫지 않고 편집만 취소
        e.stopPropagation();
        onDone();
      }}
      className="bg-surface ring-main-color flex shrink-0 flex-col gap-1.5 rounded-xl p-3 ring-[1.5px] [--event-color:var(--color-zinc-600)] ring-inset dark:[--event-color:var(--color-zinc-300)]"
    >
      <input
        placeholder="제목"
        aria-label="제목"
        className="text-primary placeholder:text-secondary w-full bg-transparent font-semibold outline-none"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoComplete="off"
        autoFocus
      />
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="메모"
        aria-label="메모"
        rows={notes ? 2 : 1}
        className="text-secondary placeholder:text-secondary/60 w-full resize-none bg-transparent text-xs outline-none"
      />
      {chipLists.length > 1 && <TaskListChips lists={chipLists} value={listId} onChange={setListId} hiddenListId={hiddenListIds.has(task.listId) ? task.listId : undefined} />}
      <div className="flex items-center gap-2">
        <DatePicker value={dueDate} onChange={setDueDate} />
        <button type="button" aria-label="할 일 삭제하기" onClick={remove} className="ml-auto flex size-8 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-500/10">
          <Trash2 strokeWidth={1.5} className="size-4" />
        </button>
        <button type="submit" className="rounded-lg bg-zinc-700 px-4 py-1.5 text-sm font-semibold text-white transition-transform hover:scale-105 dark:bg-zinc-300 dark:text-zinc-800">
          수정
        </button>
      </div>
    </form>
  );
}
