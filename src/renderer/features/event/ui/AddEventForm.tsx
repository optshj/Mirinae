import { useState } from 'react';
import { toast } from 'sonner';
import { useAddEvent } from '@/entities/event';
import { EventForm } from './components/EventForm';
import { FormState } from '../types/FormType';
import { Kbd } from '@/shared/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { posthog } from '@/shared/lib/posthog';
import dayjs from 'dayjs';
import { DialogFooter } from '@/shared/ui/dialog';

export function AddEventForm({ date }: { date: Date }) {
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

  const resetForm = () => setForm(initialFormState);
  const updateForm = (key: keyof FormState, value: FormState[keyof FormState]) => setForm((prev) => ({ ...prev, [key]: value }));

  const { addEvent } = useAddEvent();

  const handleSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (!form.summary.trim()) {
      toast.warning('제목을 입력해주세요');
      return false;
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
