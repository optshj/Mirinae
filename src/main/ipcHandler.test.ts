import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const handlers = vi.hoisted(() => ({}) as Record<string, (event: unknown, ...args: unknown[]) => void>);
const mainWindow = vi.hoisted(() => ({ webContents: {}, setShape: vi.fn() }));

vi.mock('electron', () => ({
  ipcMain: { on: (channel: string, fn: () => void) => (handlers[channel] = fn), handle: vi.fn() },
  app: {},
  shell: {},
  Notification: {}
}));
vi.mock('electron-log', () => ({ default: { warn: vi.fn() } }));
vi.mock('.', () => ({ mainWindow }));
vi.mock('./oauth', () => ({ restoreSession: vi.fn(), logoutGoogleOAuth: vi.fn(), loginGoogleOAuth: vi.fn(), googleRequest: vi.fn() }));
vi.mock('./bundleUpdate', () => ({ RENDERER_URL_PREFIX: 'mirinae://app/' }));
vi.mock('./store', () => ({ store: {} }));

import { registerIPCHandlers } from './ipcHandler';

const trusted = { sender: mainWindow.webContents, senderFrame: { parent: null, url: 'mirinae://app/index.html' } };
const untrusted = { sender: {}, senderFrame: { parent: null, url: 'https://evil.example' } };

describe('set-click-area', () => {
  beforeAll(() => registerIPCHandlers());
  beforeEach(() => mainWindow.setShape.mockClear());

  it('영역을 정수 픽셀로 넓혀서 창 모양으로 건다', () => {
    handlers['set-click-area'](trusted, { x: 712.4, y: 0.6, width: 447.2, height: 409.1 });
    expect(mainWindow.setShape).toHaveBeenCalledWith([{ x: 712, y: 0, width: 448, height: 410 }]);
  });

  it('null이면 창 전체로 되돌린다', () => {
    handlers['set-click-area'](trusted, null);
    expect(mainWindow.setShape).toHaveBeenCalledWith([]);
  });

  it('렌더러가 아닌 곳에서 온 요청이나 잘못된 값은 무시한다', () => {
    handlers['set-click-area'](untrusted, { x: 0, y: 0, width: 10, height: 10 });
    handlers['set-click-area'](trusted, { x: 0, y: 0, width: 'wide', height: 10 });
    handlers['set-click-area'](trusted, undefined);
    expect(mainWindow.setShape).not.toHaveBeenCalled();
  });
});
