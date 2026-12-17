import { useState } from 'react';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { DateProps } from '@/shared/hooks/useDate';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { cn } from '@/shared/lib/utils';

import { FlipCalendarButton } from '@/features/flip';
import { MiniViewButton } from '@/features/mini-view';
import { RefreshButton } from '@/features/refresh';
import { GuideButton } from '@/features/guide';
import { CalendarListButton } from '@/features/event';
import { DeleteTaskListDialog, TaskListMenuSection, UndatedTasksButton } from '@/features/task';
import { GoogleTaskList } from '@/shared/types/TaskType';

import { SettingsMegaMenu } from './SettingsMegaMenu';

export function Header({
  displayMonth,
  year,
  handlePrevMonth,
  handleNextMonth,
  isCurrentMonth,
  handleToday
}: Pick<DateProps, 'displayMonth' | 'year' | 'handlePrevMonth' | 'handleNextMonth' | 'isCurrentMonth' | 'handleToday'>) {
  // 목록 삭제 확인은 드롭다운이 닫힌 뒤에도 떠 있어야 해서 여기서 상태를 든다
  const [deletingList, setDeletingList] = useState<GoogleTaskList | null>(null);

  return (
    <div className="bg-surface text-primary flex w-full flex-row items-center justify-between rounded-t-xl px-6 py-3 transition-[border-radius,padding] duration-300 ease-in-out [-webkit-app-region:drag] *:[-webkit-app-region:no-drag] [html.flip-calendar_&]:rounded-b-xl [html.mini-view_&]:rounded-b-none [html.mini-view_&]:px-5 [html.mini-view_&]:py-3">
      <div className="relative flex flex-row items-center p-2 [html.mini-view_&]:p-0">
        <div className="contents">
          <ChevronLeft strokeWidth={1} onClick={handlePrevMonth} className="cursor-pointer [html.mini-view_&]:size-6" />
          <div className="min-w-40 text-center text-xl font-semibold [html.mini-view_&]:min-w-28 [html.mini-view_&]:text-base">
            {year}년 {displayMonth.toString().padStart(2, '0')}월
          </div>
          <ChevronRight strokeWidth={1} onClick={handleNextMonth} className="cursor-pointer [html.mini-view_&]:size-6" />
          <button
            onClick={handleToday}
            aria-hidden={isCurrentMonth}
            className={cn(
              'absolute top-1/2 left-full -translate-y-1/2 rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold whitespace-nowrap text-white transition-[translate,scale,opacity] active:scale-95 dark:bg-zinc-100 dark:text-zinc-900 [html.mini-view_&]:ml-2',
              isCurrentMonth
                ? 'pointer-events-none -translate-x-7 scale-90 opacity-0 duration-160 ease-in'
                : 'translate-x-0 scale-100 opacity-100 duration-280 ease-[cubic-bezier(0.2,0.8,0.2,1)] [-webkit-app-region:no-drag]'
            )}
          >
            오늘<span className="[html.mini-view_&]:hidden">로 돌아가기</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-5 [&_svg]:size-6 [html.mini-view_&]:gap-3">
        <div className="flex items-center gap-2 [html.mini-view_&]:hidden">
          <UndatedTasksButton />
          <div className="flex">
            <CalendarListButton>
              <TaskListMenuSection onDelete={setDeletingList} />
            </CalendarListButton>
          </div>
          <RefreshButton />
          <DeleteTaskListDialog list={deletingList} onClose={() => setDeletingList(null)} />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex [html.mini-view_&]:hidden">
            <FlipCalendarButton />
          </div>
          <MiniViewButton />
        </div>
        <div className="flex items-center gap-2">
          <GuideButton />
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <div className="data-[state=open]:text-main-color inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 transition-colors [&_svg]:pointer-events-none">
                    <Settings strokeWidth={1} size={24} className="[html.mini-view_&]:size-6" />
                  </div>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom">설정</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-auto p-0">
              <SettingsMegaMenu />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
