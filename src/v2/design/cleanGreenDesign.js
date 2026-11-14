/**
 * LifeLedger Clean Green — approved mobile design specifications.
 * Presentation only. Keep the existing HOA Admin token palette as the
 * single color source; do not create a second persisted appearance setting.
 */
import { getAdminMobileDesign } from '../../design/adminDesignTokens';

export const CLEAN_GREEN = Object.freeze({
  spacing: Object.freeze({ xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 }),
  radius: Object.freeze({ input: 12, card: 16, sheet: 16, pill: 999 }),
  size: Object.freeze({ touch: 44, button: 46, icon: 22, screenGutter: 16, contentMax: 940 }),
  font: Object.freeze({
    pageTitle: Object.freeze({ fontSize: 28, lineHeight: 36, fontWeight: '700' }),
    sectionTitle: Object.freeze({ fontSize: 20, lineHeight: 28, fontWeight: '700' }),
    body: Object.freeze({ fontSize: 16, lineHeight: 24, fontWeight: '400' }),
    secondary: Object.freeze({ fontSize: 14, lineHeight: 20, fontWeight: '400' }),
    label: Object.freeze({ fontSize: 14, lineHeight: 20, fontWeight: '600' }),
    button: Object.freeze({ fontSize: 15, lineHeight: 20, fontWeight: '600' }),
  }),
  motion: Object.freeze({ quick: 150, standard: 200, slow: 250 }),
});

export function getCleanGreenDesign(mode = 'light') {
  const admin = getAdminMobileDesign(mode);
  return {
    ...CLEAN_GREEN,
    colors: admin.colors,
    appearance: mode === 'dark' ? 'dark' : 'light',
    cardShadow: admin.cardShadow,
  };
}
