import { ListChecks } from 'lucide-react';
import { useTaskAccess } from '@/entities/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { GoogleTaskList } from '@/shared/types/TaskType';
import { TaskListMenuSection } from './TaskListMenuSection';
import { UndatedTaskList, useUndatedTasks } from './UndatedTaskList';

const triggerClass = 'data-[state=open]:text-main-color relative inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 transition-colors [&_svg]:pointer-events-none';

/**
 * 헤더의 할 일 버튼 하나. 연결 전엔 작은 파란 점과 연결 카드, 연결 후엔 같은 자리가 "날짜 없음"과 목록 관리 메뉴가 된다.
 * 목록 삭제 확인 Dialog는 메뉴가 닫혀도 남아야 하므로 onDeleteList를 받는 바깥에서 띄운다.
 */
export function TasksMenuButton({ onDeleteList }: { onDeleteList: (list: GoogleTaskList) => void }) {
  const { isAuthenticated } = useLogin();
  const { granted } = useTaskAccess();

  if (!isAuthenticated) return null;
  return granted ? <TasksMenu onDeleteList={onDeleteList} /> : <ConnectPopover />;
}

function TasksIcon({ showDot }: { showDot: boolean }) {
  return (
    <>
      <ListChecks strokeWidth={1} />
      {showDot && <i className="absolute top-0 right-0 size-1.5 rounded-full bg-blue-500" />}
    </>
  );
}

function ConnectPopover() {
  const { connect, connecting } = useTaskAccess();
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <div className={triggerClass}>
              <TasksIcon showDot />
            </div>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">구글 할 일</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-72 p-2">
        <div className="flex flex-col items-center gap-2.5 rounded-xl bg-black/[0.035] px-4 py-5 text-center dark:bg-white/5">
          <span className="bg-surface grid size-10 place-items-center rounded-xl shadow-xs ring-1 ring-black/10 dark:ring-white/10">
            <ListChecks strokeWidth={1.5} className="size-5" />
          </span>
          <b className="text-primary text-[15px] font-semibold">구글 할 일도 여기서</b>
          <p className="text-secondary text-xs leading-relaxed">
            날짜가 있는 할 일이 달력에 보이고,
            <br />
            바로 체크하고 미룰 수 있어요
          </p>
          <button
            type="button"
            disabled={connecting}
            onClick={() => connect()}
            className="mt-1 rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            구글 할 일 연결
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TasksMenu({ onDeleteList }: { onDeleteList: (list: GoogleTaskList) => void }) {
  const undatedCount = useUndatedTasks().length;
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <div className={triggerClass}>
              <TasksIcon showDot={false} />
            </div>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">구글 할 일</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-primary text-xs">구글 할 일</DropdownMenuLabel>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="gap-2">
            <span className="flex-1">날짜 없음</span>
            {undatedCount > 0 && <span className="text-secondary text-xs tabular-nums">{undatedCount}</span>}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="flex max-h-[70vh] w-80 flex-col overflow-y-auto p-2 [--event-color:var(--color-zinc-600)] dark:[--event-color:var(--color-zinc-300)]">
            <UndatedTaskList />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <TaskListMenuSection onDelete={onDeleteList} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
