import { useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAddTask, useHiddenTaskLists, useTaskAccess, useTaskLists } from '@/entities/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { DateGrid } from '@/shared/ui/date-picker';
import { Input } from '@/shared/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { GoogleTaskList, Task } from '@/shared/types/TaskType';
import { useAssignTaskDate } from '../hooks/useAssignTaskDate';
import { useLastUsedTaskList } from '../hooks/useLastUsedTaskList';
import { TaskCheck } from './TaskRow';
import { UndatedTaskList } from './UndatedTaskList';

const ROWS_SHOWN = 4;
const neutralEventColor = '[--event-color:var(--color-zinc-600)] dark:[--event-color:var(--color-zinc-300)]';
const headerButton = 'text-secondary hover:text-primary data-[state=open]:text-primary shrink-0 cursor-pointer rounded-md text-xs transition-colors';

interface SomedayPanelProps {
  tasks: Task[];
  /** 끌고 있는 할 일은 흐리게 */
  draggingTaskId?: string;
  onTaskPointerDown: (e: React.PointerEvent, task: Task) => void;
}

/** 푸터의 "나중에 할 일" 칸. 날짜 없이 적어 두었다가, 줄을 달력으로 끌어 놓거나 "날짜"를 눌러 날짜를 정한다. */
export function SomedayPanel(props: SomedayPanelProps) {
  const { isAuthenticated } = useLogin();
  const { granted, checked } = useTaskAccess();

  if (granted) return <SomedayTasks {...props} />;
  // 로그인 전에는 옆의 일정 칸들처럼 빈 문구만 둔다. 시작할 때 세션을 되살리는 동안 연동 버튼이 비치지 않는다
  if (!isAuthenticated) {
    return (
      <SomedaySection>
        <p className="text-font-gray m-auto text-center text-[13px] font-medium break-keep">나중에 할 일이 없습니다</p>
      </SomedaySection>
    );
  }
  return <SomedaySection>{checked && <ConnectGuide />}</SomedaySection>;
}

function SomedaySection({ count = 0, actions, children }: { count?: number; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label="나중에 할 일" className="border-surface @container flex min-w-0 flex-col border-l p-4">
      <div className="flex h-9 shrink-0 items-center gap-1.5">
        <h3 className="text-primary min-w-0 truncate text-sm font-semibold">나중에 할 일</h3>
        {count > 0 && <span className="text-secondary text-xs tabular-nums">{count}</span>}
        <div className="ml-auto flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {children}
    </section>
  );
}

function ConnectGuide() {
  const { connect } = useTaskAccess();

  return (
    <div className="m-auto flex flex-col items-center gap-2 text-center">
      <p className="text-secondary text-[13px] font-medium break-keep">날짜 없이 적어 두었다가 달력으로 끌어 놓으세요</p>
      <button type="button" onClick={() => connect()} className="cursor-pointer rounded-lg bg-zinc-800 px-3 py-1 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
        구글 할 일 연동하기
      </button>
    </div>
  );
}

function SomedayTasks({ tasks, draggingTaskId, onTaskPointerDown }: SomedayPanelProps) {
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const visibleLists = lists.filter((list) => !hiddenListIds.has(list.id));
  const [writing, setWriting] = useState(false);
  const canWrite = visibleLists.length > 0;
  const rowsShown = writing ? ROWS_SHOWN - 1 : ROWS_SHOWN;

  const actions = (
    <>
      {tasks.length > rowsShown && (
        <Popover>
          <PopoverTrigger className={headerButton}>
            전체<span className="hidden @min-[180px]:inline"> 보기</span>
          </PopoverTrigger>
          <PopoverContent align="end" className={cn('flex max-h-[min(70vh,var(--radix-popover-content-available-height))] w-80 flex-col overflow-y-auto p-2', neutralEventColor)}>
            <UndatedTaskList />
          </PopoverContent>
        </Popover>
      )}
      {canWrite && (
        <button
          type="button"
          aria-label="나중에 할 일 적기"
          onClick={() => setWriting(true)}
          className={cn(headerButton, 'flex size-7 items-center justify-center hover:bg-black/5 dark:hover:bg-white/10')}
        >
          <Plus strokeWidth={1.5} className="size-4" />
        </button>
      )}
    </>
  );

  return (
    <SomedaySection count={tasks.length} actions={actions}>
      {writing && canWrite && <SomedayInput lists={visibleLists} onClose={() => setWriting(false)} />}
      {tasks.slice(0, rowsShown).map((task) => (
        <SomedayRow key={task.id} task={task} dimmed={task.id === draggingTaskId} onPointerDown={(e) => onTaskPointerDown(e, task)} />
      ))}
      {tasks.length === 0 && !writing && canWrite && (
        <button type="button" onClick={() => setWriting(true)} className="text-font-gray hover:text-primary m-auto cursor-pointer text-[13px] font-medium break-keep transition-colors">
          나중에 할 일을 적어 두세요
        </button>
      )}
      {lists.length > 0 && !canWrite && <p className="text-font-gray m-auto text-center text-[13px] font-medium break-keep">모든 할 일 목록을 숨겼어요</p>}
    </SomedaySection>
  );
}

/** Enter로 이어서 적고, Esc를 누르거나 빈 채로 벗어나면 닫힌다. 마지막에 쓴 목록에 넣는다. */
function SomedayInput({ lists, onClose }: { lists: GoogleTaskList[]; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const { listId } = useLastUsedTaskList(lists);
  const { addTask } = useAddTask();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTitle = title.trim();
    if (!newTitle) return;
    addTask(
      { listId, input: { title: newTitle } },
      {
        onError: () => {
          toast.error('할 일을 추가하지 못했어요');
          // 그새 다른 걸 적고 있지 않다면 적은 내용을 되살린다
          setTitle((current) => current || newTitle);
        }
      }
    );
    posthog.capture('add_task', { list_count: lists.length, source: 'someday' });
    setTitle('');
  };

  return (
    <form onSubmit={submit} className="border-main-color flex h-7 shrink-0 items-center gap-2.5 border-b">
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
    <div data-someday-task={task.title} onPointerDown={onPointerDown} className={cn('flex h-7 cursor-grab items-center gap-2.5 text-[13px]', dimmed && 'opacity-30')}>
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
        {/* 팝오버는 포털이라도 React 이벤트가 이 줄로 올라오므로, 달력 안에서 누른 것이 끌기로 이어지지 않게 막는다 */}
        <PopoverContent align="end" className={cn('w-auto p-3', neutralEventColor)} onPointerDown={(e) => e.stopPropagation()}>
          <DateGrid value="" onPick={(date) => assignDate(task, date)} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
