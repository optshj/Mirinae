import type { Meta, StoryObj } from '@storybook/react-vite';
import { toast } from 'sonner';

import { Button } from './button';
import { showUndoToast, Toaster } from './sonner';

type ToastType = 'default' | 'success' | 'error' | 'info' | 'warning' | 'loading';

interface ToastArgs {
  type: ToastType;
  title: string;
  description: string;
  action: 'none' | 'button' | 'undo';
  closeButton: boolean;
  persistent: boolean;
}

const meta = {
  title: 'Shared/Toaster',
  parameters: {
    layout: 'centered'
  },
  tags: ['autodocs'],
  argTypes: {
    type: { control: 'inline-radio', options: ['default', 'success', 'error', 'info', 'warning', 'loading'] },
    title: { control: 'text' },
    description: { control: 'text', description: '비우면 설명 없이 한 줄' },
    action: { control: 'inline-radio', options: ['none', 'button', 'undo'], description: 'undo는 loading과 같이 못 씀 (loading은 스스로 안 닫혀서 default로 띄움)' },
    closeButton: { control: 'boolean', description: 'X 닫기 버튼' },
    persistent: { control: 'boolean', description: '자동으로 닫히지 않음' }
  },
  args: {
    type: 'success',
    title: '토스트 제목',
    description: '',
    action: 'none',
    closeButton: false,
    persistent: false
  }
} satisfies Meta<ToastArgs>;

export default meta;
type Story = StoryObj<ToastArgs>;

const noop = () => {};

function showToast({ type, title, description, action, closeButton, persistent }: ToastArgs) {
  if (action === 'undo') {
    showUndoToast(type === 'loading' ? 'default' : type, title, noop, description || undefined);
    return;
  }
  const id = `story-${Date.now()}`;
  const options = {
    id,
    description: description || undefined,
    duration: persistent ? Infinity : undefined,
    action: action === 'button' ? { label: '버튼', onClick: noop } : undefined,
    closeButton
  };
  if (type === 'default') toast(title, options);
  else toast[type](title, options);
}

export const Playground: Story = {
  render: (args) => (
    <>
      <Toaster />
      <div className="mt-40 flex gap-2">
        <Button onClick={() => showToast(args)}>토스트 띄우기</Button>
        <Button variant="outline" onClick={() => toast.dismiss()}>
          모두 닫기
        </Button>
      </div>
    </>
  )
};

// 대기 중처럼 로딩 + 버튼 + 두 줄
export const LoadingWithAction: Story = {
  ...Playground,
  args: { type: 'loading', description: '설명 문장', action: 'button', persistent: true }
};

// 실패 안내처럼 에러 + 버튼 + X + 두 줄
export const ErrorWithActionAndClose: Story = {
  ...Playground,
  args: { type: 'error', description: '설명 문장', action: 'button', closeButton: true, persistent: true }
};
