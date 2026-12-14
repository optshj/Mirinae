import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Plus } from 'lucide-react';
import { taskKeys, taskListApi, useTaskLists, useTasks } from '@/entities/task';
import { cn } from '@/shared/lib/utils';
import { posthog } from '@/shared/lib/posthog';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu';
import { GoogleTaskList } from '@/shared/types/TaskType';

export function TaskListRail({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const lists = useTaskLists();
  const tasks = useTasks();
  const countRemaining = (listId: string) => tasks.filter((task) => task.listId === listId && task.status !== 'completed').length;
  const queryClient = useQueryClient();
  const refreshLists = () => queryClient.invalidateQueries({ queryKey: taskKeys.lists });
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<GoogleTaskList | null>(null);

  return (
    <nav className="border-primary flex w-48 shrink-0 flex-col gap-0.5 overflow-y-auto border-r p-2">
      {lists.map((list) =>
        renamingId === list.id ? (
          <NameInput
            key={list.id}
            initial={list.title}
            onDone={(title) => {
              if (title && title !== list.title) taskListApi.patch(list.id, title).then(refreshLists, refreshLists);
              setRenamingId(null);
            }}
          />
        ) : (
          <div
            key={list.id}
            onClick={() => onSelect(list.id)}
            className={cn(
              'group text-primary flex h-9 cursor-pointer items-center gap-1 rounded-lg pr-1 pl-3 text-sm transition-colors',
              list.id === selectedId ? 'bg-main-color/25 font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/5'
            )}
          >
            <span className="min-w-0 flex-1 truncate">{list.title}</span>
            <span className="text-secondary text-xs tabular-nums group-hover:hidden">{countRemaining(list.id) || ''}</span>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="목록 메뉴"
                onClick={(e) => e.stopPropagation()}
                className="text-secondary hidden size-7 items-center justify-center rounded-md group-hover:flex data-[state=open]:flex"
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onSelect={() => setRenamingId(list.id)}>이름 바꾸기</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(list)}>
                  목록 삭제
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      )}
      {creating ? (
        <NameInput
          initial=""
          onDone={async (title) => {
            setCreating(false);
            if (!title) return;
            const list = await taskListApi.insert(title);
            refreshLists();
            posthog.capture('create_task_list');
            onSelect(list.id);
          }}
        />
      ) : (
        <button onClick={() => setCreating(true)} className="text-secondary hover:text-primary flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors">
          <Plus className="size-4" /> 새 목록
        </button>
      )}
      <DeleteListDialog list={deleting} count={tasks.filter((task) => task.listId === deleting?.id).length} onClose={() => setDeleting(null)} />
    </nav>
  );
}

function NameInput({ initial, onDone }: { initial: string; onDone: (title: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onDone(value.trim());
      }}
    >
      <Input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => onDone(value.trim())}
        onKeyDown={(e) => e.key === 'Escape' && onDone('')}
        placeholder="목록 이름"
        className="text-primary border-main-color h-9 w-full rounded-lg border bg-transparent px-3 text-sm outline-none"
      />
    </form>
  );
}

function DeleteListDialog({ list, count, onClose }: { list: GoogleTaskList | null; count: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const refreshLists = () => queryClient.invalidateQueries({ queryKey: taskKeys.lists });
  return (
    <Dialog open={list !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader className="text-left">
          <DialogTitle className="text-primary">“{list?.title}” 목록을 삭제할까요?</DialogTitle>
          <DialogDescription>{count > 0 ? `할 일 ${count}개도 함께 삭제돼요. 되돌릴 수 없어요.` : '되돌릴 수 없어요.'}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            취소
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (list) taskListApi.delete(list.id).then(refreshLists, refreshLists);
              posthog.capture('delete_task_list', { task_count: count });
              onClose();
            }}
          >
            삭제
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
