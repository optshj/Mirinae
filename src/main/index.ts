import { app, BrowserWindow } from 'electron';
import { electronApp, optimizer } from '@electron-toolkit/utils';
import AutoLaunch from 'auto-launch';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { store } from './store';
import { initTray } from './tray';
import { initAutoUpdater } from './autoUpdate';
import { registerIPCHandlers } from './ipcHandler';
import { loadWindowBounds, saveOnMoveOrResize, setWindowBounds } from './windowBounds';
import { attachWallpaper } from './wallpaper';
import { handleRendererProtocol, loadRenderer, registerRendererScheme } from './bundleUpdate';
import * as Sentry from '@sentry/electron/main';
import { REPORT_INTERVAL_MS, startPerformanceMetrics } from './performanceMetrics';

const SERVICE_NAME = 'Mirinae';

if (!app.requestSingleInstanceLock()) process.exit(0);
registerRendererScheme();

export let mainWindow: BrowserWindow;

// Enable auto launch on system startup
new AutoLaunch({
  name: SERVICE_NAME,
  path: process.execPath
}).enable();

Sentry.init({
  dsn: 'https://e14a01e7695b60bc88127406d382c174@o4511528205615104.ingest.us.sentry.io/4511528463630336',
  enableLogs: true,
  // 메인 프로세스 CPU·메모리·이벤트 루프 지연 자동 측정 (dev 데이터는 안 보냄)
  integrations: app.isPackaged ? [Sentry.nodeRuntimeMetricsIntegration({ collectionIntervalMs: REPORT_INTERVAL_MS })] : []
});

if (!store.get('install-id')) store.set('install-id', randomUUID());
Sentry.setUser({ id: store.get('install-id') });

function createWindow(): void {
  const savedBounds = loadWindowBounds();

  mainWindow = new BrowserWindow({
    ...savedBounds,
    show: false,
    frame: false,
    minWidth: 640,
    minHeight: 420,
    focusable: true,
    transparent: true,
    skipTaskbar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      backgroundThrottling: false,
      spellcheck: false,
      plugins: false,
      webgl: false,
      images: false,
      experimentalFeatures: false
    }
  });

  mainWindow.on('ready-to-show', () => {
    mainWindow.setMenu(null);
    mainWindow.show();
    attachWallpaper(mainWindow);
    setWindowBounds(mainWindow, savedBounds);
    saveOnMoveOrResize(mainWindow);

    const gpuCompositing = app.getGPUFeatureStatus().gpu_compositing;
    if (!gpuCompositing.startsWith('enabled')) {
      Sentry.captureMessage('GPU 합성 꺼짐: 창이 안 보일 수 있음', { level: 'warning', tags: { gpu_compositing: gpuCompositing } });
    }
  });

  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.mirinae');
  app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window));

  handleRendererProtocol();
  createWindow();
  initTray();
  registerIPCHandlers();
  loadRenderer(mainWindow);
  initAutoUpdater();
  startPerformanceMetrics();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      loadRenderer(mainWindow);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
