import { useTaskAccess } from '@/entities/task';
import { useLogin } from '@/shared/hooks/useLogin';
import { TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { posthog } from '@/shared/lib/posthog';

export function ModeSegment() {
  const { isAuthenticated } = useLogin();
  const { granted, connect, connecting } = useTaskAccess();

  return (
    <TabsList className="mr-3 [html.mini-view_&]:hidden">
      <TabsTrigger value="calendar" onClick={() => posthog.capture('view_mode_changed', { mode: 'calendar' })}>
        일정
      </TabsTrigger>
      <TabsTrigger
        value="tasks"
        onClick={() => {
          posthog.capture('view_mode_changed', { mode: 'tasks' });
          if (isAuthenticated && !granted && !connecting) connect();
        }}
      >
        할 일
      </TabsTrigger>
    </TabsList>
  );
}
