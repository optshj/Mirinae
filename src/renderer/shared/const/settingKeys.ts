/** localStorage에 저장하는 설정의 키. 값은 기존 사용자 설정이 살아 있도록 바꾸지 말 것. */
export const SETTING_KEYS = {
  theme: 'theme',
  flipFooter: 'flipFooter',
  miniView: 'miniView',
  bgOpacity: 'bgOpacity',
  paletteSet: 'event-palette-set',
  holiday: 'holiday',
  visibleCalendars: 'visible-calendars',
  colorFilter: 'color-filter',
  colorLabel: 'color-label',
  /** 푸터 "색상별 일정"에 보여 줄 색 */
  footerColor: 'color-id'
} as const;
