import { useEffect, useState } from 'react';
import dayjs from 'dayjs';

import { Switch } from '@/shared/ui/switch';
import { Kbd } from '@/shared/ui/kbd';
import { Input } from '@/shared/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { RangePicker } from '@/shared/ui/range-picker';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { cn } from '@/shared/lib/utils';

import { ColorChips } from './ColorChips';
import { LinearSlider } from './LinearSlider';
import { FormState, RecurrenceType } from '../../types/FormType';

const RECURRENCE_OPTIONS: Array<{ label: string; value: RecurrenceType }> = [
  { label: '안 함', value: null },
  { label: '매일', value: 'DAILY' },
  { label: '매주', value: 'WEEKLY' },
  { label: '매월', value: 'MONTHLY' },
  { label: '매년', value: 'YEARLY' }
];

interface EventFormProps {
  form: FormState;
  updateForm: (key: keyof FormState, value: FormState[keyof FormState]) => void;
  onSubmit: (e?: React.FormEvent<HTMLFormElement>) => boolean;
  trigger: React.ReactNode;
  type: 'add' | 'edit';
  /** 추가 폼에서만: 맨 위 [일정 | 할 일]로 만들 종류를 바꾼다. 할 일이면 시간·반복·색상 대신 taskFields(목록 칩)를 보여 준다 */
  kind?: FormKind;
  onKindChange?: (kind: FormKind) => void;
  taskFields?: React.ReactNode;
}

export type FormKind = 'event' | 'task';

export function EventForm({ form, updateForm, onSubmit, trigger, type, kind = 'event', onKindChange, taskFields }: EventFormProps) {
  const isTask = kind === 'task';
  const [showForm, setShowForm] = useState(false);
  const formId = `${type}-event-form`;
  const submitButtonText = type === 'add' ? '추가' : '수정';

  useEffect(() => {
    if (!showForm) return;
    document.documentElement.classList.add('show-event-form');
    // 폼이 열린 채로 모달이 닫히거나(Esc) 탭을 바꾸면 언마운트되므로 여기서도 지워야 다음에 연 모달의 카드가 숨지 않는다
    return () => document.documentElement.classList.remove('show-event-form');
  }, [showForm]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') {
        if (showForm) {
          e.preventDefault();
          const isSuccess = onSubmit();
          if (isSuccess) {
            setShowForm(false);
          }
          return;
        }
        if (document.getElementById('edit-event-form')) {
          return;
        }
        if (type === 'add') {
          setShowForm(true);
          return;
        }
        return;
      }
      if (e.ctrlKey && (e.key === 'd' || e.key === 'D') && showForm && !isTask) {
        e.preventDefault();
        updateForm('allDay', !form.allDay);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showForm, form, onSubmit, type, updateForm, isTask]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const isSuccess = onSubmit(e);
    if (isSuccess) {
      setShowForm(false);
    }
  };

  return (
    <>
      {showForm ? (
        <form onSubmit={handleSubmit} className={`mx-auto flex w-full max-w-sm flex-col gap-5 event-color-${form.colorId} dark:saturate-70`} id={formId}>
          {onKindChange && (
            <Tabs value={kind} onValueChange={(value) => onKindChange(value as FormKind)}>
              <TabsList className="w-full">
                <TabsTrigger value="event" className="flex-1">
                  일정
                </TabsTrigger>
                <TabsTrigger value="task" className="flex-1">
                  할 일
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          <Input
            id="summary"
            placeholder="제목을 입력하세요"
            className={`text-primary w-full border-b py-2 text-base font-medium dark:saturate-70`}
            type="text"
            value={form.summary}
            onChange={(e) => updateForm('summary', e.target.value)}
            autoComplete="off"
            autoFocus
          />

          <div className="flex items-center">
            <span className="text-secondary w-10 shrink-0 text-sm font-medium">날짜</span>
            {isTask ? (
              <span className="text-primary text-sm">{dayjs(form.startDate).format('M월 D일 (dd)')}</span>
            ) : (
              <RangePicker start={form.startDate} end={form.endDate} onChange={(end) => updateForm('endDate', end)} />
            )}
            <div className={cn('ml-auto flex shrink-0 items-center gap-1.5', isTask && 'hidden')}>
              <span className="text-secondary text-sm font-medium">종일</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Switch onClick={() => updateForm('allDay', !form.allDay)} isOn={form.allDay} />
                </TooltipTrigger>
                <TooltipContent>
                  <span className="flex items-center gap-1">
                    단축키 <Kbd className="bg-white/20 text-white/90">Ctrl + D</Kbd>
                  </span>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          {isTask && taskFields && (
            <div className="flex items-start">
              <span className="text-secondary w-10 shrink-0 pt-1 text-sm font-medium">목록</span>
              {taskFields}
            </div>
          )}

          <div className={cn('transition-all', form.allDay && 'pointer-events-none opacity-50', isTask && 'hidden')}>
            <LinearSlider updateForm={updateForm} defaultTime={[form.start, form.end]} startDate={form.startDate} endDate={form.endDate} />
          </div>

          {/** 반복 */}
          <div className={cn('flex items-start', isTask && 'hidden')}>
            <span className="text-secondary w-10 shrink-0 pt-1 text-sm font-medium">반복</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {RECURRENCE_OPTIONS.map(({ label, value }) => (
                <button
                  key={label}
                  type="button"
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    form.recurrence === value
                      ? 'bg-zinc-700 text-white dark:bg-zinc-300 dark:text-zinc-800'
                      : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600'
                  }`}
                  onClick={() => updateForm('recurrence', value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/** 색상 */}
          <div className={cn('flex items-start', isTask && 'hidden')}>
            <span className="text-secondary w-10 shrink-0 pt-1 text-sm font-medium">색상</span>
            <ColorChips className="flex-1" isSelected={(key) => form.colorId === key} onSelect={(key) => updateForm('colorId', key)} naming={form.colorId} />
          </div>

          {/** 버튼 */}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              className="rounded-lg border border-zinc-200 px-6 py-1.5 font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              onClick={() => setShowForm(false)}
            >
              취소
            </button>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="submit"
                  className={cn(
                    'rounded-lg px-6 py-1.5 font-semibold text-white transition-transform hover:scale-105',
                    isTask ? 'bg-zinc-700 dark:bg-zinc-300 dark:text-zinc-800' : 'bg-(--event-color) dark:saturate-70'
                  )}
                >
                  {submitButtonText}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <span className="flex items-center gap-1">
                  단축키 <Kbd className="bg-white/20 text-white/90">Ctrl + Enter</Kbd>
                </span>
              </TooltipContent>
            </Tooltip>
          </div>
        </form>
      ) : (
        <div onClick={() => setShowForm(true)}>{trigger}</div>
      )}
    </>
  );
}
