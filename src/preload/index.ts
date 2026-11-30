import { contextBridge, ipcRenderer } from 'electron';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UpdateInfo {
  currentVersion: string;
  newVersion: string;
}

export interface Api {
  platform: string;
  rendererReady: () => void;

  openExternal: (url: string) => void;
  getAppVersion: () => Promise<string>;

  loginGoogleOAuth: () => Promise<void>;
  restoreSession: () => Promise<boolean>;
  logoutGoogleOAuth: () => Promise<boolean>;
  googleRequest: (url: string, init?: { method?: string; body?: string }) => Promise<{ status: number; body: unknown }>;
  onAuthExpired: (callback: () => void) => () => void;

  /** edge: 'move' 또는 끄는 가장자리(n/s/e/w/ne/nw/se/sw) */
  windowDragStart: (edge: string) => void;
  windowDragMove: () => void;
  windowDragEnd: () => Promise<WindowBounds>;

  getNotificationsEnabled: () => Promise<boolean>;
  setNotificationsEnabled: (value: boolean) => void;
  getNotificationLeadMinutes: () => Promise<number>;
  setNotificationLeadMinutes: (value: number) => void;
  showNotification: (payload: { title: string; body: string }) => void;

  quitApp: () => void;

  onUpdateAvailable: (callback: (info: UpdateInfo) => void) => () => void;
  onUpdateDownloaded: (callback: (info: UpdateInfo) => void) => () => void;
  installUpdate: () => void;
  dismissUpdate: () => void;
}

const api = {
  platform: process.platform,
  rendererReady: () => ipcRenderer.send('renderer-ready'),

  openExternal: (url: string) => ipcRenderer.send('open-external', url),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  loginGoogleOAuth: () => ipcRenderer.invoke('login-google-oauth'),
  logoutGoogleOAuth: () => ipcRenderer.invoke('logout-google-oauth'),
  restoreSession: () => ipcRenderer.invoke('restore-session'),
  googleRequest: (url: string, init?: { method?: string; body?: string }) => ipcRenderer.invoke('google-request', url, init),
  onAuthExpired: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('auth-expired', listener);
    return () => ipcRenderer.removeListener('auth-expired', listener);
  },

  windowDragStart: (edge: string) => ipcRenderer.send('window-drag-start', edge),
  windowDragMove: () => ipcRenderer.send('window-drag-move'),
  windowDragEnd: () => ipcRenderer.invoke('window-drag-end'),

  quitApp: () => ipcRenderer.send('quit-app'),

  getNotificationsEnabled: () => ipcRenderer.invoke('get-notifications-enabled'),
  setNotificationsEnabled: (value: boolean) => ipcRenderer.send('set-notifications-enabled', value),
  getNotificationLeadMinutes: () => ipcRenderer.invoke('get-notification-lead-minutes'),
  setNotificationLeadMinutes: (value: number) => ipcRenderer.send('set-notification-lead-minutes', value),
  showNotification: (payload: { title: string; body: string }) => ipcRenderer.send('show-notification', payload),

  onUpdateAvailable: (callback) => {
    const listener = (_, info) => callback(info);
    ipcRenderer.on('update-available', listener);
    return () => ipcRenderer.removeListener('update-available', listener);
  },
  onUpdateDownloaded: (callback) => {
    const listener = (_, info) => callback(info);
    ipcRenderer.on('update-downloaded', listener);
    return () => ipcRenderer.removeListener('update-downloaded', listener);
  },
  installUpdate: () => ipcRenderer.send('install-update'),
  dismissUpdate: () => ipcRenderer.send('dismiss-update')
};

// Use `contextBridge` to expose Electron APIs to the renderer only if
// context isolation is enabled, otherwise just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api);
  } catch (error) {
    console.error(error);
  }
} else {
  window.api = api;
}
