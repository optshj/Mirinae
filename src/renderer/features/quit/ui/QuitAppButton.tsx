import { posthog } from '@/shared/lib/posthog';
import { Button } from '@/shared/ui/button';

export function QuitAppButton() {
  return (
    <Button
      variant="ghost"
      className="-mx-1.5 -my-1 h-7 justify-between px-1.5 font-normal text-red-500 hover:bg-red-500/15 hover:text-red-500 dark:text-red-400 dark:hover:bg-red-500/25 dark:hover:text-red-400"
      onClick={() => {
        posthog.capture('quit_app', undefined, { send_instantly: true });
        window.api.quitApp();
      }}
    >
      앱 종료
    </Button>
  );
}
