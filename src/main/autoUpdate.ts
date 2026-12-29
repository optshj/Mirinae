import { app, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import * as Sentry from '@sentry/electron/main';
import { mainWindow } from '.';

const sendToRenderer = (channel: string, payload: unknown) => {
  const send = () => mainWindow?.webContents.send(channel, payload);
  if (mainWindow?.webContents.isLoading()) {
    mainWindow.webContents.once('did-finish-load', send);
  } else {
    send();
  }
};

export const initAutoUpdater = () => {
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.autoDownload = true;

  autoUpdater.checkForUpdates();

  autoUpdater.on('update-available', (info) => {
    sendToRenderer('update-available', { currentVersion: app.getVersion(), newVersion: info.version });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendToRenderer('update-downloaded', { currentVersion: app.getVersion(), newVersion: info.version });
  });

  autoUpdater.on('error', (error) => Sentry.captureException(error, { tags: { feature: 'auto_update' } }));

  ipcMain.on('install-update', () => autoUpdater.quitAndInstall());
};
