import { Switch } from '@/shared/ui/switch';
import { cn } from '@/shared/lib/utils';
import { LEAD_MINUTES_OPTIONS, useNotificationSettings } from '../model/notificationSettingsContext';

export function NotificationSettingButton() {
  const { enabled, leadMinutesIndex, toggleEnabled, changeLeadMinutes } = useNotificationSettings();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-row items-center justify-between gap-4">
        <label htmlFor="notification-setting-toggle">일정 알림</label>
        <Switch id="notification-setting-toggle" onClick={toggleEnabled} isOn={enabled} />
      </div>
      {enabled && (
        <div className="flex flex-col gap-1.5">
          <span className="text-secondary text-xs">알림 시점</span>
          <div role="tablist" aria-label="알림 시점" className="grid grid-cols-4 gap-0.5 rounded-md bg-black/5 p-0.5 dark:bg-white/10">
            {LEAD_MINUTES_OPTIONS.map((minutes, index) => (
              <button
                key={minutes}
                type="button"
                role="tab"
                aria-selected={index === leadMinutesIndex}
                onClick={() => changeLeadMinutes(index)}
                className={cn(
                  'cursor-pointer rounded px-1 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors',
                  index === leadMinutesIndex ? 'bg-main-color text-white shadow-xs' : 'text-primary/55 hover:text-primary'
                )}
              >
                {minutes}분
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
