export type TimeInput = 'slider' | 'field' | 'both';
export type RecurrenceType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | null;

export interface FormState {
  summary: string;
  colorId: string;
  start: string;
  startDate: string;
  end: string;
  endDate: string;
  allDay: boolean;
  recurrence: RecurrenceType;
  timeInput?: TimeInput; // 분석용: 이번 폼에서 시간을 무엇으로 정했는지. 저장되지 않는다
}
