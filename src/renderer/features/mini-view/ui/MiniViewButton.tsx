import { useState } from 'react';
import { Minimize2, Maximize2 } from 'lucide-react';
import { posthog } from '@/shared/lib/posthog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { SETTING_KEYS } from '@/shared/const/settingKeys';

export function MiniViewButton() {
  const [isMini, setIsMini] = useState(localStorage.getItem(SETTING_KEYS.miniView) === 'true');

  const handleClick = () => {
    setIsMini((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('mini-view', next);
      localStorage.setItem(SETTING_KEYS.miniView, next.toString());
      posthog.capture('mini_view_button');
      return next;
    });
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div role="button" onClick={handleClick} className="inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 [&_svg]:pointer-events-none">
          {isMini ? <Maximize2 strokeWidth={1.0} size={24} className="[html.mini-view_&]:size-6" /> : <Minimize2 strokeWidth={1.0} size={24} className="[html.mini-view_&]:size-6" />}
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">{isMini ? '캘린더 확대' : '캘린더 축소'}</TooltipContent>
    </Tooltip>
  );
}
