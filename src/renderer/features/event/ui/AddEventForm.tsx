import { useState } from 'react';
import { toast } from 'sonner';
import { useAddEvent } from '@/entities/event';
import { EventForm, FormKind } from './components/EventForm';
import { FormState } from '../types/FormType';
import { Kbd } from '@/shared/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { posthog } from '@/shared/lib/posthog';
import dayjs from 'dayjs';
import { DialogFooter } from '@/shared/ui/dialog';

interface TaskMode {
  /** 할 일 모드에서 날짜 아래에 보일 목록 고르기 */
  fields: React.ReactNode;
  submit: (title: string, date: string) => void;
}

/** taskMode를 주면 폼 맨 위에 [일정 | 할 일]이 생겨 같은 폼에서 할 일도 만든다 */
export function AddEventForm({ date, taskMode }: { date: Date; taskMode?: TaskMode }) {
  const [kind, setKind] = useState<FormKind>('event');
  const initialFormState: FormState = {
    summary: '',
    colorId: '1',
    start: '08:00',
    end: '12:00',
    startDate: dayjs(date).format('YYYY-MM-DD'),
    endDate: dayjs(date).format('YYYY-MM-DD'),
    allDay: false,
    recurrence: null
  };
  const [form, setForm] = useState<FormState>({
    ...initialFormState
  });

  const resetForm = () => {
    setForm(initialFormState);
    setKind('event');
  };
  const updateForm = (key: keyof FormState, value: FormState[keyof FormState]) => setForm((prev) => ({ ...prev, [key]: value }));

  const { addEvent } = useAddEvent();

  const handleSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (!form.summary.trim()) {
      toast.warning('제목을 입력해주세요');
      return false;
    }
    if (kind === 'task' && taskMode) {
      taskMode.submit(form.summary.trim(), form.startDate);
      toast.success('할 일을 추가했어요');
      resetForm();
      return true;
    }
    // 'YYYY-MM-DD HH:mm'은 문자열 비교가 곧 시간순 비교다
    if (!form.allDay && `${form.endDate} ${form.end}` < `${form.startDate} ${form.start}`) {
      toast.warning('종료 시간이 시작 시간보다 빨라요');
      return false;
    }
    const { timeInput = 'none', ...body } = form;
    addEvent(body);
    posthog.capture('add_event', { time_input: form.allDay ? 'all_day' : timeInput });
    toast.success(`일정을 추가했어요`);
    resetForm();
    return true;
  };

  return (
    <EventForm
      form={form}
      updateForm={updateForm}
      onSubmit={handleSubmit}
      type="add"
      kind={taskMode ? kind : 'event'}
      onKindChange={taskMode ? setKind : undefined}
      taskFields={taskMode?.fields}
      trigger={
        <DialogFooter>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className="text-secondary hover:text-primary w-full rounded-xl border-2 border-dashed py-3 text-center transition-colors hover:bg-black/5 dark:hover:bg-white/5 [html.show-event-form_&]:hidden"
                onClick={() => {
                  resetForm();
                }}
              >
                일정 추가
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <span className="flex items-center gap-1">
                단축키 <Kbd className="bg-white/20 text-white/90">Ctrl + Enter</Kbd>
              </span>
            </TooltipContent>
          </Tooltip>
        </DialogFooter>
      }
    />
  );
}
