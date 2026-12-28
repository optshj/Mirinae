import { useSyncExternalStore } from 'react';
import { SETTING_KEYS } from '@/shared/const/settingKeys';

const listeners = new Set<() => void>();
let showTasks = localStorage.getItem(SETTING_KEYS.showTasks) !== 'false';

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setShowTasks(show: boolean) {
  showTasks = show;
  localStorage.setItem(SETTING_KEYS.showTasks, String(show));
  listeners.forEach((listener) => listener());
}

/**
 * 캘린더 드롭다운의 "할 일" 체크. 끄면 달력·날짜 모달·푸터에서 할 일이 모두 사라진다.
 * 공휴일 체크처럼 저장해서, 할 일을 안 쓰는 사람은 재시작해도 꺼진 채로 둔다.
 */
export function useShowTasks() {
  return { showTasks: useSyncExternalStore(subscribe, () => showTasks), setShowTasks };
}
