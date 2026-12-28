export const COLORPALLETTE = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

/** 칩은 길이에 맞춰 늘어나고 줄바꿈되므로 상한은 레이아웃이 아니라 상식선의 방어선이다 */
export const COLOR_LABEL_MAX_LENGTH = 30;

export const PALETTE_SETS = [
  { id: 'pastel', label: '파스텔' },
  { id: 'vivid', label: '비비드' },
  { id: 'muted', label: '톤다운' },
  { id: 'lavender', label: '라벤더' },
  { id: 'nebula', label: '갤럭시' },
  { id: 'jewel', label: '오페라' },
  { id: 'sakura', label: '사쿠라' },
  { id: 'deepsea', label: '바다' },
  { id: 'lemonade', label: '레모네이드' },
  { id: 'cyberpunk', label: '네온사인' },
  // 색약 전용: 해당 색약에서도 11색이 서로 구분되도록 고른 세트
  { id: 'cvd-redgreen', label: '적록색약' },
  { id: 'cvd-blueyellow', label: '청황색약' },
  { id: 'cvd-common', label: '색약 공통' }
] as const;

export type PaletteSetId = (typeof PALETTE_SETS)[number]['id'];
export const DEFAULT_PALETTE_SET: PaletteSetId = 'pastel';
