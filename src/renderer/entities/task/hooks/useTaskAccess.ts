import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useLogin } from '@/shared/hooks/useLogin';
import { posthog } from '@/shared/lib/posthog';

const TASKS_SCOPE = 'https://www.googleapis.com/auth/tasks';
const GRANTED_SCOPES_KEY = ['grantedScopes'] as const;

export function useTaskAccess() {
  const { isAuthenticated } = useLogin();
  const queryClient = useQueryClient();

  const { data: scopes } = useQuery({
    queryKey: GRANTED_SCOPES_KEY,
    queryFn: () => window.api.getGrantedScopes(),
    enabled: isAuthenticated,
    staleTime: Infinity
  });

  const connect = useMutation({
    mutationFn: async () => {
      posthog.capture('tasks_connect_started');
      await window.api.loginGoogleOAuth();
      return window.api.getGrantedScopes();
    },
    onSuccess: (granted) => {
      queryClient.setQueryData(GRANTED_SCOPES_KEY, granted);
      if (granted.includes(TASKS_SCOPE)) {
        posthog.capture('tasks_connected');
        return;
      }
      posthog.capture('tasks_connect_declined');
      toast.error('할 일 권한을 체크해야 연동할 수 있어요', { id: 'tasks-connect-error' });
    },
    onError: () => {
      posthog.capture('tasks_connect_failed');
      toast.error('할 일을 연동하지 못했어요. 다시 시도해 주세요', { id: 'tasks-connect-error' });
    }
  });
  return { granted: isAuthenticated && Boolean(scopes?.includes(TASKS_SCOPE)), connect: connect.mutate };
}
