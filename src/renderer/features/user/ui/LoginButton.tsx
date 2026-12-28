import { useLogin } from '@/shared/hooks/useLogin';
import { Button } from '@/shared/ui/button';

export function LoginButton() {
  const { login, logout, isAuthenticated } = useLogin();

  return (
    <Button variant="ghost" className="-mx-1.5 -my-1 h-7 justify-between px-1.5 font-normal" onClick={isAuthenticated ? logout : login}>
      {isAuthenticated ? '로그아웃' : '구글 로그인'}
    </Button>
  );
}
