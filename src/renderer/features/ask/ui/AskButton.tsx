import { MoveUpRight } from 'lucide-react';
import { SITE_URL } from '@/shared/const/site';
import { posthog } from '@/shared/lib/posthog';
import { Button } from '@/shared/ui/button';

export function AskButton() {
  return (
    <Button
      variant="ghost"
      className="-mx-1.5 -my-1 h-7 justify-between px-1.5 font-normal has-[>svg]:px-1.5"
      onClick={() => {
        posthog.capture('ask_button');
        window.api.openExternal(`${SITE_URL}/bug-report`);
      }}
    >
      문의하기
      <MoveUpRight size={14} strokeWidth={1.5} className="text-secondary" />
    </Button>
  );
}
