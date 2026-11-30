import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import 'sonner/dist/styles.css';
import { posthog } from '@/shared/lib/posthog';
import { DEFAULT_PALETTE_SET, PALETTE_SET_STORAGE_KEY } from '@/shared/const/color';

if (localStorage.getItem('flipFooter') === 'true') {
  document.documentElement.classList.add('flip-footer');
}

const storedTheme = localStorage.getItem('theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const isDark = storedTheme === 'dark' || (!storedTheme && prefersDark);
if (isDark) {
  document.documentElement.classList.add('dark');
}

const paletteSet = localStorage.getItem(PALETTE_SET_STORAGE_KEY) ?? DEFAULT_PALETTE_SET;
document.documentElement.classList.add(`palette-${paletteSet}`);

if (localStorage.getItem('miniView') === 'true') {
  document.documentElement.classList.add('mini-view');
}

// OS 가장자리로 창 크기를 바꾸는 동안 높이 트랜지션을 끈다 (창 크기를 따라가느라 출렁이지 않게)
let resizingTimer = 0;
window.addEventListener('resize', () => {
  document.documentElement.classList.add('resizing');
  clearTimeout(resizingTimer);
  resizingTimer = window.setTimeout(() => document.documentElement.classList.remove('resizing'), 150);
});

const bgOpacity = localStorage.getItem('bgOpacity') ?? '1';
document.documentElement.style.setProperty('--bg-opacity', bgOpacity);

window.api.getAppVersion().then((appVersion) => {
  posthog.capture('app_launched', {
    app_version: appVersion,
    platform: window.api.platform,
    theme: isDark ? 'dark' : 'light',
    palette_set: paletteSet,
    bg_opacity: bgOpacity
  });
});
window.api.onWindowBoundsSaved((bounds) => posthog.capture('window_moved', bounds));
window.api.onUpdateAvailable(({ currentVersion, newVersion }) => {
  posthog.capture('update_available', { current_version: currentVersion, new_version: newVersion });
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<App />);
