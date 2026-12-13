import { posthog } from '@/shared/lib/posthog';
import { SETTING_KEYS } from '@/shared/const/settingKeys';

export function setFlipFooter(flip: boolean, source: 'settings' | 'footer_tab') {
  document.documentElement.classList.toggle('flip-footer', flip);
  localStorage.setItem(SETTING_KEYS.flipFooter, flip.toString());
  posthog.capture('flip_footer_changed', { flip_footer: flip, source });
}
