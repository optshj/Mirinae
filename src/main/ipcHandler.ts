import { ipcMain, app, shell, Notification, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import log from 'electron-log';
import { mainWindow } from '.';
import { restoreSession, logoutGoogleOAuth, loginGoogleOAuth, googleRequest, getGrantedScopes } from './oauth';
import { RENDERER_URL_PREFIX } from './bundleUpdate';
import { store } from './store';

export const isTrustedSender = (event: IpcMainEvent | IpcMainInvokeEvent) => {
  const frame = event.senderFrame;
  return event.sender === mainWindow?.webContents && frame !== null && frame.parent === null && frame.url.startsWith(RENDERER_URL_PREFIX);
};

export const registerIPCHandlers = () => {
  ipcMain.on('open-external', (event, url: unknown) => {
    if (!isTrustedSender(event) || typeof url !== 'string' || !URL.canParse(url) || new URL(url).protocol !== 'https:') return;
    shell.openExternal(url).catch((error) => log.warn('[IPC] openExternal 실패', url, error));
  });

  ipcMain.handle('get-app-version', () => app.getVersion());

  ipcMain.handle('restore-session', restoreSession);
  ipcMain.handle('logout-google-oauth', logoutGoogleOAuth);
  ipcMain.handle('login-google-oauth', loginGoogleOAuth);
  ipcMain.handle('get-granted-scopes', getGrantedScopes);
  ipcMain.handle('google-request', (event, url: string, init?: { method?: string; body?: string }) => {
    if (!isTrustedSender(event)) throw new Error('허용되지 않은 발신자입니다');
    return googleRequest(event, url, init);
  });

  ipcMain.on('quit-app', () => app.quit());

  // 미니뷰: 창 크기는 그대로 두고 이 영역 밖은 창에서 잘라 내 바탕화면이 클릭되게 한다. null이면 창 전체
  ipcMain.on('set-click-area', (event, rect: Electron.Rectangle | null) => {
    if (!isTrustedSender(event)) return;
    if (rect === null) return mainWindow.setShape([]);
    if (![rect?.x, rect?.y, rect?.width, rect?.height].every(Number.isFinite)) return;
    mainWindow.setShape([{ x: Math.floor(rect.x), y: Math.floor(rect.y), width: Math.ceil(rect.width), height: Math.ceil(rect.height) }]);
  });

  // 일정 알림 활성화
  ipcMain.handle('get-notifications-enabled', () => store.get('notifications-enabled'));
  ipcMain.on('set-notifications-enabled', (_, value) => store.set('notifications-enabled', value));

  // 일정 알림 선행 시간
  ipcMain.handle('get-notification-lead-minutes', () => store.get('notification-lead-minutes'));
  ipcMain.on('set-notification-lead-minutes', (_, value) => store.set('notification-lead-minutes', value));

  ipcMain.on('show-notification', (_, payload: { title: string; body: string }) => {
    if (!Notification.isSupported()) return;
    new Notification({ title: payload.title, body: payload.body }).show();
  });
};
