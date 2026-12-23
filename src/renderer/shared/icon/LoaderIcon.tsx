// 호가 늘었다 줄며 도는 로딩. CSS 없이 SVG 애니메이션만 쓴다 (원 둘레 pathLength=100)
// 끝(dashoffset -99)에 남는 호가 시작의 점과 같아야 반복이 끊기지 않는다
export function LoaderIcon({ className = 'size-4' }: { className?: string }) {
  const EASE = '0.42 0 0.58 1;0.42 0 0.58 1';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <svg className={className} aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <g>
        <circle cx="12" cy="12" r="9" pathLength={100} strokeDasharray="35 200">
          {!reduceMotion && (
            <>
              <animate attributeName="stroke-dasharray" values="1 200;72 200;72 200" keyTimes="0;0.5;1" calcMode="spline" keySplines={EASE} dur="1.5s" repeatCount="indefinite" />
              <animate attributeName="stroke-dashoffset" values="0;-28;-99" keyTimes="0;0.5;1" calcMode="spline" keySplines={EASE} dur="1.5s" repeatCount="indefinite" />
            </>
          )}
        </circle>
        <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur={reduceMotion ? '3s' : '2s'} repeatCount="indefinite" />
      </g>
    </svg>
  );
}
