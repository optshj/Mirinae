import { useDeleteTaskList, useTasks } from '@/entities/task';
import { posthog } from '@/shared/lib/posthog';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { GoogleTaskList } from '@/shared/types/TaskType';

/** 목록 삭제는 안의 할 일까지 구글에서 지워져 되돌리기 토스트로 살리기 어렵다. 그래서 개수를 보여 주고 확인을 받는다. */
export function DeleteTaskListDialog({ list, onClose }: { list: GoogleTaskList | null; onClose: () => void }) {
  const { deleteList } = useDeleteTaskList();
  const taskCount = useTasks().filter((task) => task.listId === list?.id).length;

  return (
    <Dialog open={list !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader className="text-left">
          <DialogTitle className="text-primary">‘{list?.title}’ 목록을 삭제할까요?</DialogTitle>
          <DialogDescription>{taskCount > 0 ? `이 목록의 할 일 ${taskCount}개도 함께 삭제돼요. ` : ''}구글 할 일에서도 지워지고 되돌릴 수 없어요.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            취소
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (list) deleteList(list.id);
              posthog.capture('delete_task_list', { task_count: taskCount });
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
