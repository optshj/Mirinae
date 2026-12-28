import { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { getDueDate, orderTasks, useHiddenTaskLists, useTaskAccess, useTaskLists, useVisibleTasks } from '@/entities/task';
import { GoogleIcon } from '@/shared/icon/GoogleIcon';
import { cn } from '@/shared/lib/utils';
import { TaskCard } from './TaskCard';
import { TaskQuickAdd } from './TaskQuickAdd';
import { TaskEditForm } from './TaskEditForm';

const ROWS_SHOWN = 6;
const HIGHLIGHT_MS = 1200;

/** 날짜 모달의 할 일 탭. 권한이 없으면 연동 안내를, 있으면 그날 할 일을 보여 준다. */
export function TaskDaySection({ date }: { date: string }) {
  const { granted, connect } = useTaskAccess();

  if (!granted) {
    return (
      // 일정 탭의 "일정이 없어요" 안내(ScheduleModal)와 글자 크기·간격·버튼 크기를 맞춘다
      <div className="flex flex-col items-center justify-center text-center">
        <div className="text-secondary my-4 flex items-center justify-center">
          <ListChecks size={36} strokeWidth={0.75} />
        </div>
        <h3 className="text-primary text-lg font-medium">할 일도 달력에서 함께 보세요</h3>
        <p className="text-secondary mt-1 mb-6 text-sm">구글 할 일을 가져오고, 여기서 바로 추가할 수 있어요</p>
        {/* 연동 중에 다시 누르면 메인이 같은 로그인 페이지를 다시 연다(브라우저를 닫아 버렸을 때) */}
        <button type="button" onClick={() => connect()} className="border-primary bg-layer flex h-13 w-full items-center justify-center gap-2.5 rounded-xl border pr-3 pl-2.5 text-left shadow-xs">
          <GoogleIcon />
          <span className="text-primary">구글 할 일 연동하기</span>
        </button>
      </div>
    );
  }
  return <TaskDay date={date} />;
}

function TaskDay({ date }: { date: string }) {
  const lists = useTaskLists();
  const { hiddenListIds } = useHiddenTaskLists();
  const visibleLists = lists.filter((list) => !hiddenListIds.has(list.id));
  const dayTasks = useVisibleTasks().filter((task) => getDueDate(task) === date);
  const [editingTaskId, setEditingTaskId] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pickedFilterListId, setPickedFilterListId] = useState('');
  const [highlightedListId, setHighlightedListId] = useState('');

  useEffect(() => {
    if (!highlightedListId) return;
    const timer = setTimeout(() => setHighlightedListId(''), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightedListId]);

  // 그날 할 일이 있는 목록만 칩으로 보인다. 고른 목록이 사라지면(할 일을 옮기거나 숨김) 전체로 돌아간다
  const listsWithTasks = visibleLists.filter((list) => dayTasks.some((task) => task.listId === list.id));
  const filterListId = listsWithTasks.some((list) => list.id === pickedFilterListId) ? pickedFilterListId : '';
  const shownLists = filterListId ? listsWithTasks.filter((list) => list.id === filterListId) : listsWithTasks;
  const rows = shownLists.flatMap((list) => orderTasks(dayTasks.filter((task) => task.listId === list.id)));
  const shownRows = expanded ? rows : rows.slice(0, ROWS_SHOWN);
  const hiddenCount = rows.length - shownRows.length;
  const showFilter = listsWithTasks.length > 1;
  const listTitleById = new Map(visibleLists.map((list) => [list.id, list.title]));
  // 방금 추가한 할 일은 그 목록의 맨 위에 생긴다
  const highlightedTaskId = rows.find((task) => task.listId === highlightedListId)?.id;

  // 다른 목록만 보고 있었다면 전체로 바꾸고, 접혀 있었다면 펼쳐서 방금 추가한 할 일이 보이게 한다
  const showAdded = (listId: string) => {
    if (filterListId && filterListId !== listId) setPickedFilterListId('');
    setExpanded(true);
    setHighlightedListId(listId);
  };

  return (
    <div className="flex flex-col gap-2">
      {showFilter && (
        <div className="flex flex-wrap gap-1.5">
          {[{ id: '', title: '전체' }, ...listsWithTasks].map((list) => (
            <button
              key={list.id}
              type="button"
              aria-pressed={list.id === filterListId}
              onClick={() => setPickedFilterListId(list.id)}
              className={cn(
                'max-w-full truncate rounded-full border px-2.5 py-1 text-xs transition-colors',
                list.id === filterListId
                  ? 'text-primary border-transparent bg-black/10 font-semibold dark:bg-white/15'
                  : 'text-secondary hover:text-primary border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/5'
              )}
            >
              {list.title}
            </button>
          ))}
        </div>
      )}

      {rows.length > 0 && (
        // 할 일이 많아도 아래 추가 칸이 화면 밖으로 밀리지 않게 카드 목록만 스크롤한다
        <div className="flex max-h-[max(8rem,calc(100vh-max(1.5rem,50vh-200px)-300px))] flex-col gap-2 overflow-y-auto rounded-xl">
          {shownRows.map((task) =>
            task.id === editingTaskId ? (
              <TaskEditForm key={task.id} task={task} modalDate={date} onDone={() => setEditingTaskId('')} />
            ) : (
              <TaskCard
                key={task.id}
                task={task}
                indent={Boolean(task.parent)}
                listName={showFilter && !filterListId ? listTitleById.get(task.listId) : undefined}
                onOpen={() => setEditingTaskId(task.id)}
                className={cn(task.id === highlightedTaskId && 'bg-main-color/15 dark:bg-main-color/15')}
              />
            )
          )}
          {hiddenCount > 0 && (
            <button type="button" onClick={() => setExpanded(true)} className="text-secondary hover:text-primary shrink-0 self-start rounded-md px-3 py-1 text-xs transition-colors">
              {hiddenCount}개 더
            </button>
          )}
        </div>
      )}

      {rows.length === 0 && visibleLists.length > 0 && (
        // 일정 탭의 "일정이 없어요"(ScheduleModal)와 같은 모양
        <div className="flex flex-col items-center justify-center text-center">
          <div className="text-secondary my-4 flex items-center justify-center">
            <ListChecks size={36} strokeWidth={0.75} />
          </div>
          <h3 className="text-primary text-lg font-medium">할 일이 없어요</h3>
          <p className="text-secondary mt-1 mb-4 text-sm">아래 칸에 적어 바로 추가해보세요.</p>
        </div>
      )}

      {visibleLists.length > 0 ? <TaskQuickAdd date={date} lists={visibleLists} onAdded={showAdded} /> : <p className="text-secondary py-4 text-center text-sm">모든 할 일 목록을 숨겼어요</p>}
    </div>
  );
}
