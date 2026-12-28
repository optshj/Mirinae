import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let hiddenListIds: ReadonlySet<string> = new Set();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * 달력·날짜 모달에서 숨긴 할 일 목록. 일부러 저장하지 않는다(재시작하면 모두 다시 보인다).
 * 헤더 드롭다운과 달력이 같은 값을 보도록 모듈 스토어로 공유한다.
 */
export function useHiddenTaskLists() {
  const setListHidden = (listId: string, hidden: boolean) => {
    const next = new Set(hiddenListIds);
    if (hidden) next.add(listId);
    else next.delete(listId);
    hiddenListIds = next;
    listeners.forEach((listener) => listener());
  };

  return { hiddenListIds: useSyncExternalStore(subscribe, () => hiddenListIds), setListHidden };
}
