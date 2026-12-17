import { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { getDueDate, orderTasks, useHiddenTaskLists, useTaskAccess, useTaskLists, useVisibleTasks } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { TaskRow } from './TaskRow';
import { TaskQuickAdd } from './TaskQuickAdd';
import { TaskEditForm } from './TaskEditForm';

const ROWS_PER_LIST = 4;
const HIGHLIGHT_MS = 1200;

/** 날짜 모달의 할 일 탭. 권한이 없으면 연결 안내를, 있으면 그날 할 일을 보여 준다. */
export function TaskDaySection({ date }: { date: string }) {
  const { granted, connect, connecting } = useTaskAccess();

  if (!granted) {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <ListChecks size={36} strokeWidth={0.75} className="text-secondary mb-3" />
        <h3 className="text-primary text-lg font-medium">할 일 권한이 필요해요</h3>
        <p className="text-secondary mt-1 text-sm">구글 할 일을 불러오고 추가하려면 권한을 허용해 주세요</p>
        <button type="button" disabled={connecting} onClick={() => connect()} className="border-primary bg-layer text-primary mt-4 rounded-lg border px-4 py-2 text-sm shadow-xs disabled:opacity-50">
          다시 연결하기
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
  const [expandedListIds, setExpandedListIds] = useState<ReadonlySet<string>>(new Set());
  const [highlightedListId, setHighlightedListId] = useState('');

  useEffect(() => {
    if (!highlightedListId) return;
    const timer = setTimeout(() => setHighlightedListId(''), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightedListId]);

  const editingTask = dayTasks.find((task) => task.id === editingTaskId);
  if (editingTask) return <TaskEditForm key={editingTask.id} task={editingTask} modalDate={date} onDone={() => setEditingTaskId('')} />;

  const groups = visibleLists.map((list) => ({ list, rows: orderTasks(dayTasks.filter((task) => task.listId === list.id)) })).filter((group) => group.rows.length > 0);

  // 방금 추가한 할 일은 그 목록 맨 위에 생기므로, 접혀 있었다면 펼쳐서 보이게 한다
  const showAdded = (listId: string) => {
    setExpandedListIds((ids) => new Set(ids).add(listId));
    setHighlightedListId(listId);
  };

  return (
    <div className="flex flex-col gap-4">
      {visibleLists.length > 0 ? <TaskQuickAdd date={date} lists={visibleLists} onAdded={showAdded} /> : <p className="text-secondary py-4 text-center text-sm">모든 할 일 목록을 숨겼어요</p>}

      {groups.map(({ list, rows }) => {
        const expanded = expandedListIds.has(list.id);
        const shownRows = expanded ? rows : rows.slice(0, ROWS_PER_LIST);
        const hiddenCount = rows.length - shownRows.length;
        return (
          <section key={list.id} className="flex flex-col">
            {visibleLists.length > 1 && <h4 className="text-secondary mb-0.5 px-2 text-xs">{list.title}</h4>}
            {shownRows.map((task, index) => (
              <TaskRow
                key={task.id}
                task={task}
                indent={Boolean(task.parent)}
                onOpen={() => setEditingTaskId(task.id)}
                className={cn(index === 0 && highlightedListId === list.id && 'bg-main-color/15')}
              />
            ))}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setExpandedListIds((ids) => new Set(ids).add(list.id))}
                className="text-secondary hover:text-primary self-start rounded-md px-2 py-1 text-xs transition-colors"
              >
                {hiddenCount}개 더
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
