import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import 'sonner/dist/styles.css';
import { posthog } from '@/shared/lib/posthog';
import { DEFAULT_PALETTE_SET } from '@/shared/const/color';
import { SETTING_KEYS } from '@/shared/const/settingKeys';

if (localStorage.getItem(SETTING_KEYS.flipFooter) === 'true') {
  document.documentElement.classList.add('flip-footer');
}

const storedTheme = localStorage.getItem(SETTING_KEYS.theme);
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const isDark = storedTheme === 'dark' || (!storedTheme && prefersDark);
if (isDark) {
  document.documentElement.classList.add('dark');
}

const paletteSet = localStorage.getItem(SETTING_KEYS.paletteSet) ?? DEFAULT_PALETTE_SET;
document.documentElement.classList.add(`palette-${paletteSet}`);

if (localStorage.getItem(SETTING_KEYS.miniView) === 'true') {
  document.documentElement.classList.add('mini-view');
}

const bgOpacity = localStorage.getItem(SETTING_KEYS.bgOpacity) ?? '1';
document.documentElement.style.setProperty('--bg-opacity', bgOpacity);

window.api.getAppVersion().then((appVersion) => {
  posthog.register({ app_version: appVersion });
  posthog.capture('app_launched', {
    platform: window.api.platform,
    theme: isDark ? 'dark' : 'light',
    palette_set: paletteSet,
    bg_opacity: bgOpacity,
    window_x: window.screenX,
    window_y: window.screenY,
    window_width: window.innerWidth,
    window_height: window.innerHeight
  });
});
window.api.onUpdateAvailable(({ currentVersion, newVersion }) => {
  posthog.capture('update_available', { current_version: currentVersion, new_version: newVersion });
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<App />);
