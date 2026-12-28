import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCreateTaskList, useHiddenTaskLists, useRenameTaskList, useShowTasks, useTaskAccess, useTaskLists } from '@/entities/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@/shared/ui/dropdown-menu';
import { GoogleTaskList } from '@/shared/types/TaskType';

/**
 * 캘린더 드롭다운 맨 아래의 "할 일". 체크로 할 일 전체를 켜고 끄고, 권한이 없으면 그 줄에서 바로 연동한다.
 * 목록 삭제 확인 Dialog는 드롭다운이 닫혀도 남아야 하므로 바깥(onDeleteList를 받는 쪽)에서 띄운다.
 */
export function TaskMenuSection({ onDeleteList }: { onDeleteList: (list: GoogleTaskList) => void }) {
  const { isAuthenticated } = useLogin();
  const { granted, connect } = useTaskAccess();
  const { showTasks, setShowTasks } = useShowTasks();
  const lists = useTaskLists();

  if (!isAuthenticated) return null;

  if (!granted) {
    return (
      <>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            setShowTasks(true);
            connect();
          }}
        >
          <NeutralCheckbox checked={false} />
          <span className="flex-1">할 일</span>
          <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-white! dark:bg-zinc-100 dark:text-zinc-900!">연동하기</span>
        </DropdownMenuItem>
      </>
    );
  }

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem
        className="pr-1.5 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
        checked={showTasks}
        onCheckedChange={(checked) => {
          setShowTasks(checked);
          posthog.capture('calendar_visibility_changed', { calendar: 'tasks', visible: checked });
        }}
        onSelect={(e) => e.preventDefault()}
      >
        <NeutralCheckbox checked={showTasks} />
        <span className="truncate">할 일</span>
      </DropdownMenuCheckboxItem>
      {showTasks && lists.length > 0 && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="text-secondary pl-7">할 일 목록</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-52">
            <TaskListItems lists={lists} onDelete={onDeleteList} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
    </>
  );
}

/** 목록 줄이 하위 메뉴 트리거이고, 하위 메뉴에서 표시·이름 바꾸기·삭제를 한다. */
function TaskListItems({ lists, onDelete }: { lists: GoogleTaskList[]; onDelete: (list: GoogleTaskList) => void }) {
  const { hiddenListIds, setListHidden } = useHiddenTaskLists();
  const { renameList } = useRenameTaskList();
  const { createListAsync } = useCreateTaskList();
  const [renamingId, setRenamingId] = useState('');
  const [creating, setCreating] = useState(false);

  return (
    <>
      {lists.map((list, index) =>
        renamingId === list.id ? (
          <ListNameInput
            key={list.id}
            initial={list.title}
            onDone={(title) => {
              setRenamingId('');
              if (!title || title === list.title) return;
              renameList({ listId: list.id, title });
              posthog.capture('rename_task_list');
            }}
          />
        ) : (
          <DropdownMenuSub key={list.id}>
            <DropdownMenuSubTrigger className="gap-2">
              <NeutralCheckbox checked={!hiddenListIds.has(list.id)} />
              <span className={cn('min-w-0 flex-1 truncate', hiddenListIds.has(list.id) && 'text-secondary')}>{list.title}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48">
              <DropdownMenuCheckboxItem
                checked={!hiddenListIds.has(list.id)}
                onCheckedChange={(checked) => {
                  setListHidden(list.id, !checked);
                  posthog.capture('task_list_visibility_changed', { visible: checked });
                }}
                onSelect={(e) => e.preventDefault()}
              >
                달력에 표시
              </DropdownMenuCheckboxItem>
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  setRenamingId(list.id);
                }}
              >
                이름 바꾸기
              </DropdownMenuItem>
              {/* 구글 할 일의 기본 목록(첫 번째)은 지울 수 없다 */}
              <DropdownMenuItem variant="destructive" disabled={index === 0} onSelect={() => onDelete(list)}>
                {index === 0 ? '기본 목록은 삭제할 수 없어요' : '삭제'}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      )}
      {creating ? (
        <ListNameInput
          initial=""
          onDone={(title) => {
            setCreating(false);
            if (!title) return;
            createListAsync(title).then(
              () => posthog.capture('create_task_list'),
              () => {}
            );
          }}
        />
      ) : (
        <DropdownMenuItem
          className="text-secondary"
          onSelect={(e) => {
            e.preventDefault();
            setCreating(true);
          }}
        >
          <Plus className="size-4" />새 목록
        </DropdownMenuItem>
      )}
    </>
  );
}

function ListNameInput({ initial, onDone }: { initial: string; onDone: (title: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <input
      autoFocus
      value={value}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onDone(value.trim())}
      onKeyDown={(e) => {
        // 메뉴의 타이핑 검색·방향키 이동이 입력을 가로채지 않도록 막는다
        e.stopPropagation();
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') onDone('');
      }}
      placeholder="목록 이름"
      className="text-primary border-main-color mx-1 my-0.5 h-8 w-[calc(100%-0.5rem)] rounded-md border bg-transparent px-2 text-sm outline-none"
    />
  );
}

function NeutralCheckbox({ checked }: { checked: boolean }) {
  return (
    <span className={cn('flex size-4 shrink-0 items-center justify-center rounded border-[1.5px] border-zinc-400 transition-colors dark:border-zinc-500', checked && 'bg-zinc-500 dark:bg-zinc-400')}>
      {checked && <Check color="white" strokeWidth={3.5} className="size-3" />}
    </span>
  );
}
