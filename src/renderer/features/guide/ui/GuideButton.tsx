import { CircleHelp } from 'lucide-react';
import { SITE_URL } from '@/shared/const/site';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { posthog } from '@/shared/lib/posthog';

export function GuideButton() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="button"
          onClick={() => {
            posthog.capture('guide_button');
            window.api.openExternal(`${SITE_URL}/docs`);
          }}
          className="inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 [&_svg]:pointer-events-none"
        >
          <CircleHelp strokeWidth={1} size={24} className="[html.mini-view_&]:size-6" />
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">기능 소개</TooltipContent>
    </Tooltip>
  );
}
