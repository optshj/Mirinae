import { useState } from 'react';
import { GoogleTaskList } from '@/shared/types/TaskType';

// 마지막에 고른 목록. 일부러 저장하지 않는다(재시작하면 첫 목록부터). 할 일 탭 추가 칸과 일정 폼의 할 일 모드가 함께 쓴다.
let lastUsedListId = '';

export function useLastUsedTaskList(lists: GoogleTaskList[]) {
  const [pickedListId, setPickedListId] = useState(lastUsedListId);
  const listId = lists.some((list) => list.id === pickedListId) ? pickedListId : (lists[0]?.id ?? '');

  const pickList = (id: string) => {
    lastUsedListId = id;
    setPickedListId(id);
  };

  return { listId, pickList };
}
