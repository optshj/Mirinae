import { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAddTask, useHiddenTaskLists, useTaskAccess, useTaskLists } from '@/entities/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { Button } from '@/shared/ui/button';
import { DateGrid } from '@/shared/ui/date-picker';
import { Input } from '@/shared/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { GoogleTaskList, Task } from '@/shared/types/TaskType';
import { useAssignTaskDate } from '../hooks/useAssignTaskDate';
import { useLastUsedTaskList } from '../hooks/useLastUsedTaskList';
import { TaskCheck, TaskDelete } from './TaskCard';

const ROWS_SHOWN = 4;

interface SomedayPanelProps {
  tasks: Task[];
  draggingTaskId?: string;
  onTaskPointerDown: (e: React.PointerEvent, task: Task) => void;
}

export function SomedayPanel(props: SomedayPanelProps) {
  const { isAuthenticated } = useLogin();
  const { granted, connect } = useTaskAccess();

  if (granted) return <SomedayTasks {...props} />;

  return (
    <SomedaySection>
      {!isAuthenticated && <EmptyMessage>나중에 할 일이 없습니다</EmptyMessage>}
      {isAuthenticated && (
        <button type="button" onClick={() => connect()} className="m-auto cursor-pointer rounded-lg bg-zinc-800 px-3 py-1 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
          구글 할 일 연동하기
        </button>
      )}
    </SomedaySection>
  );
}

function EmptyMessage({ children }: { children: string }) {
  return <p className="text-font-gray m-auto text-center text-[13px] font-medium break-keep">{children}</p>;
}

function SomedaySection({ count = 0, actions, children }: { count?: number; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label="나중에 할 일" className="border-surface @container flex min-w-0 flex-col border-l p-4">
      <div className="flex h-9 shrink-0 items-center gap-1.5">
        <h3 className="text-primary min-w-0 truncate text-sm font-semibold">나중에 할 일</h3>
        {count > 0 && <span className="text-secondary hidden text-xs tabular-nums @min-[180px]:inline">{count}</span>}
        <div className="ml-auto flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {children}
    </section>
  );
}

function SomedayTasks({ tasks, draggingTaskId, onTaskPointerDown }: SomedayPanelProps) {
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const visibleLists = lists.filter((list) => !hiddenListIds.has(list.id));
  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const [countBeforeAdd, setCountBeforeAdd] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const { addTask } = useAddTask();

  const closeInput = () => {
    setDraftTitle(null);
    setCountBeforeAdd(null);
  };

  if (countBeforeAdd !== null && tasks.length > countBeforeAdd) closeInput();

  const writing = draftTitle !== null;
  const canWrite = visibleLists.length > 0;
  const rowsShown = writing ? ROWS_SHOWN - 1 : ROWS_SHOWN;
  const pageCount = Math.max(1, Math.ceil(tasks.length / rowsShown));
  const currentPage = Math.min(page, pageCount - 1);
  const pageTasks = tasks.slice(currentPage * rowsShown, (currentPage + 1) * rowsShown);

  // 새 할 일은 맨 앞에 생기므로 첫 쪽에서 적는다
  const openInput = () => {
    setPage(0);
    setDraftTitle((current) => current ?? '');
  };

  const addSomedayTask = (listId: string, title: string) => {
    if (countBeforeAdd !== null) return;
    setCountBeforeAdd(tasks.length);
    addTask(
      { listId, input: { title } },
      {
        onError: () => {
          setCountBeforeAdd(null);
          setDraftTitle((current) => current ?? title);
        }
      }
    );
    posthog.capture('add_task', { list_count: visibleLists.length, source: 'someday' });
    toast.success('할 일을 추가했어요', { description: '달력으로 드래그하면 옮길 수 있어요' });
  };

  const actions = (
    <>
      {pageCount > 1 && (
        <div className="flex items-center">
          <Button onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} variant="ghost" size="icon" className="size-7" aria-label="이전 쪽">
            <ChevronUp size={18} />
          </Button>
          <Button onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount - 1} variant="ghost" size="icon" className="size-7" aria-label="다음 쪽">
            <ChevronDown size={18} />
          </Button>
        </div>
      )}
      {canWrite && (
        <Button variant="ghost" size="icon" className="size-7" aria-label="나중에 할 일 적기" onClick={openInput}>
          <Plus strokeWidth={1.5} />
        </Button>
      )}
    </>
  );

  return (
    <SomedaySection count={tasks.length} actions={actions}>
      {writing && canWrite && <SomedayInput lists={visibleLists} initialTitle={draftTitle} onAdd={addSomedayTask} onClose={closeInput} />}
      {pageTasks.map((task) => (
        <SomedayRow key={task.id} task={task} dimmed={task.id === draggingTaskId} onPointerDown={(e) => onTaskPointerDown(e, task)} />
      ))}
      {tasks.length === 0 && !writing && canWrite && <EmptyMessage>나중에 할 일을 적어 두세요</EmptyMessage>}
      {lists.length > 0 && !canWrite && <EmptyMessage>모든 할 일 목록을 숨겼어요</EmptyMessage>}
    </SomedaySection>
  );
}

interface SomedayInputProps {
  lists: GoogleTaskList[];
  initialTitle: string;
  onAdd: (listId: string, title: string) => void;
  onClose: () => void;
}

function SomedayInput({ lists, initialTitle, onAdd, onClose }: SomedayInputProps) {
  const [title, setTitle] = useState(initialTitle);
  const { listId } = useLastUsedTaskList(lists);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTitle = title.trim();
    if (newTitle) onAdd(listId, newTitle);
  };

  return (
    <form onSubmit={submit} className="border-main-color flex h-7 shrink-0 items-center gap-2 border-b pl-4">
      <span className="size-4 shrink-0 rounded border-[1.5px] border-dashed border-zinc-400 dark:border-zinc-500" />
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => !title.trim() && onClose()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        placeholder="나중에 할 일 적기"
        aria-label="나중에 할 일"
        className="text-primary placeholder:text-secondary min-w-0 flex-1 bg-transparent text-[13px] font-medium outline-none"
      />
    </form>
  );
}

function SomedayRow({ task, dimmed, onPointerDown }: { task: Task; dimmed: boolean; onPointerDown: (e: React.PointerEvent) => void }) {
  const [picking, setPicking] = useState(false);
  const assignDate = useAssignTaskDate();

  return (
    <div
      data-someday-task={task.title}
      onPointerDown={onPointerDown}
      className={cn('group -mx-1.5 flex h-7 cursor-grab items-center gap-2 rounded-md px-1.5 text-[13px] transition-colors hover:bg-black/5 dark:hover:bg-white/5', dimmed && 'opacity-30')}
    >
      {/* 달력으로 끌 수 있다는 표시. 끌기는 줄 전체에서 된다 */}
      <GripVertical className="text-secondary group-hover:text-primary -mr-1 size-3 shrink-0 opacity-50 transition group-hover:opacity-100" />
      <TaskCheck task={task} />
      <span className="text-primary min-w-0 flex-1 truncate font-medium">{task.title || '(제목 없음)'}</span>
      <Popover open={picking} onOpenChange={setPicking}>
        <PopoverTrigger
          aria-label="날짜 정하기"
          onPointerDown={(e) => e.stopPropagation()}
          className="text-secondary hover:text-primary flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-black/5 px-1.5 py-0.5 text-xs transition-colors dark:bg-white/10"
        >
          <CalendarDays className="size-3" />
          <span className="hidden @min-[180px]:inline">날짜</span>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-3" onPointerDown={(e) => e.stopPropagation()}>
          <DateGrid value="" onPick={(date) => assignDate(task, date)} />
        </PopoverContent>
      </Popover>
      <TaskDelete task={task} />
    </div>
  );
}
