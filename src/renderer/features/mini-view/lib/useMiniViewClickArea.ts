import { useEffect, type RefObject } from 'react';

// 미니뷰일 때 창을 미니 달력 영역으로 잘라 투명한 나머지 부분은 바탕화면이 클릭되게 한다.
// 토스트는 Calendar 루트 안에 뜨고(루트가 contain: layout이라 fixed 기준이 루트), 드롭다운·툴팁은 헤더 아래 영역 안으로 열린다.
export function useMiniViewClickArea(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const resizeObserver = new ResizeObserver(() => {
      const isMini = document.documentElement.classList.contains('mini-view');
      window.api.setClickArea(isMini ? element.getBoundingClientRect().toJSON() : null);
    });
    resizeObserver.observe(element); // 미니뷰 전환
    resizeObserver.observe(document.documentElement); // 창 크기 변경
    return () => resizeObserver.disconnect();
  }, [ref]);
}
