import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLogin } from '@/shared/hooks/useLogin';
import { posthog } from '@/shared/lib/posthog';

const TASKS_SCOPE = 'https://www.googleapis.com/auth/tasks';
const GRANTED_SCOPES_KEY = ['grantedScopes'] as const;

export function useTaskAccess() {
  const { isAuthenticated } = useLogin();
  const queryClient = useQueryClient();

  const { data: scopes = [] } = useQuery({
    queryKey: GRANTED_SCOPES_KEY,
    queryFn: () => window.api.getGrantedScopes(),
    enabled: isAuthenticated,
    staleTime: Infinity
  });

  const connect = useMutation({
    mutationKey: ['connectGoogleTasks'],
    mutationFn: async () => {
      await window.api.loginGoogleOAuth();
      return window.api.getGrantedScopes();
    },
    onSuccess: (granted) => {
      queryClient.setQueryData(GRANTED_SCOPES_KEY, granted);
      posthog.capture(granted.includes(TASKS_SCOPE) ? 'tasks_connected' : 'tasks_connect_declined');
    },
    onError: () => posthog.capture('tasks_connect_failed')
  });
  const connecting = useIsMutating({ mutationKey: ['connectGoogleTasks'] }) > 0;
  return { granted: isAuthenticated && scopes.includes(TASKS_SCOPE), connect: connect.mutate, connecting };
}
