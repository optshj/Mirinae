import { useState } from 'react';
import { CalendarOff, LogIn } from 'lucide-react';
import dayjs from 'dayjs';
import { AddEventForm, CompleteEventButton, DeleteEventButton, EditEventForm } from '@/features/event';
import { TaskDaySection, useTaskFormMode } from '@/features/task';
import { useCalendarItems, getEventRange } from '@/entities/event';
import { getDueDate, useVisibleTasks } from '@/entities/task';
import { DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useLogin } from '@/shared/hooks/useLogin';
import { getDDay } from '@/shared/lib/getDDay';
import { GoogleIcon } from '@/shared/icon/GoogleIcon';

export function ScheduleModal({ date }: { date: Date }) {
  const dDay = getDDay(date);
  const isToday = dDay === 'Today';
  const { items } = useCalendarItems();
  const { isAuthenticated, login } = useLogin();
  const targetKey = dayjs(date).format('YYYY-MM-DD');
  const events = items.filter((event) => {
    const [start, end] = getEventRange(event);
    return start <= targetKey && targetKey <= end;
  });
  const taskFormMode = useTaskFormMode();
  const remainingTaskCount = useVisibleTasks().filter((task) => getDueDate(task) === targetKey && task.status !== 'completed').length;

  // 탭을 누르면(이미 선택된 탭이라도) 열려 있던 편집 폼을 확인 없이 버리고 목록으로 돌아간다
  const [resetKey, setResetKey] = useState(0);
  const resetOnClick = () => setResetKey((key) => key + 1);

  return (
    // 위쪽을 고정하고 아래로만 늘어나게 해서, 탭 전환·할 일 추가로 높이가 바뀌어도 탭·입력칸이 제자리에 있게 한다.
    // overflow를 주면 모달 안에 뜨는 DatePicker·RangePicker 달력이 갇혀 스크롤이 생기므로 주지 않는다
    <DialogContent className="top-[max(1.5rem,calc(50%-200px))] translate-y-0 grid-cols-[minmax(0,1fr)] content-start">
      <DialogHeader className="mb-1 text-left">
        <DialogTitle className="flex flex-row items-baseline gap-2 pr-8">
          <span className="text-foreground text-lg font-semibold">
            {date.getMonth() + 1}월 {date.getDate()}일
          </span>
          <span className="text-secondary text-xs">{isToday ? '오늘' : dDay}</span>
        </DialogTitle>
      </DialogHeader>
      {!isAuthenticated ? (
        <div className="flex flex-col items-center justify-center text-center [html.show-event-form_&]:hidden">
          <div className="text-secondary my-4 flex items-center justify-center">
            <LogIn size={36} strokeWidth={0.75} />
          </div>
          <h3 className="text-primary text-lg font-medium">로그인 후 일정을 추가할 수 있어요</h3>
          <p className="text-secondary mt-1 mb-4 text-sm">구글 캘린더 일정이 바탕화면에 바로 보여요</p>
          <div onClick={login} className="border-primary bg-layer flex h-13 w-full items-center justify-center gap-2.5 rounded-lg border pr-3 pl-2.5 text-left shadow-xs">
            <GoogleIcon />
            <span className="text-primary text-sm">Google 계정으로 로그인</span>
          </div>
        </div>
      ) : (
        <Tabs defaultValue="events" className="gap-3">
          {/* 일정 추가 폼이 열리면 폼 맨 위의 [일정 | 할 일]이 대신하므로 숨긴다 */}
          <TabsList className="w-full [html:has(#add-event-form)_&]:hidden">
            <TabsTrigger value="events" onClick={resetOnClick} className="flex-1">
              일정
            </TabsTrigger>
            <TabsTrigger value="tasks" onClick={resetOnClick} className="flex-1 gap-1.5">
              할 일{remainingTaskCount > 0 && <span className="bg-main-color/20 text-primary rounded-full px-1.5 text-xs leading-4 font-semibold tabular-nums">{remainingTaskCount}</span>}
            </TabsTrigger>
          </TabsList>
          <TabsContent key={`events-${resetKey}`} value="events" className="flex flex-col gap-2">
            {events.map((event) => {
              return <EditEventForm key={event.id} event={event} completeButton={<CompleteEventButton event={event} />} deleteButton={<DeleteEventButton event={event} />} />;
            })}
            {events.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center [html.show-event-form_&]:hidden">
                <div className="text-secondary my-4 flex items-center justify-center">
                  <CalendarOff size={36} strokeWidth={0.75} />
                </div>
                <h3 className="text-primary text-lg font-medium">일정이 없어요</h3> <p className="text-secondary mt-1 mb-4 text-sm">아래 버튼으로 새로운 일정을 추가해보세요.</p>
              </div>
            )}
            <AddEventForm date={date} taskMode={taskFormMode} />
          </TabsContent>
          <TabsContent key={`tasks-${resetKey}`} value="tasks">
            <TaskDaySection date={targetKey} />
          </TabsContent>
        </Tabs>
      )}
    </DialogContent>
  );
}
