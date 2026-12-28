import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
      await window.api.loginGoogleOAuth();
      return window.api.getGrantedScopes();
    },
    onSuccess: (granted) => {
      queryClient.setQueryData(GRANTED_SCOPES_KEY, granted);
      posthog.capture(granted.includes(TASKS_SCOPE) ? 'tasks_connected' : 'tasks_connect_declined');
    },
    onError: () => posthog.capture('tasks_connect_failed')
  });
  // checked: 권한을 아직 확인하는 중인지 구분한다. 시작할 때 "연동하기"가 잠깐 비치지 않게 하는 용도
  const checked = scopes !== undefined;
  return { granted: isAuthenticated && checked && scopes.includes(TASKS_SCOPE), checked, connect: connect.mutate };
}
