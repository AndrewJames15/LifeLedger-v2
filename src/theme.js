/** LifeLedger semantic aliases -> approved HOA Admin tokens. Single source of truth. */
import { adminColors, adminSpacing, adminRadii, adminShadows, adminTypography } from './design/adminDesignTokens';
const semanticPalette = color => Object.freeze({
  bg: color.background, card: color.surface, ink: color.text, muted: color.textSecondary,
  primary: color.brand,
  onPrimary: color === adminColors.dark ? color.background : color.primaryButtonText,
  onPrimaryMuted: color === adminColors.dark ? color.textSecondary : color.secondaryButtonText,
  primaryDim: color.surfaceAlt, inputBorder: color.inputBorder, inputBackground: color.inputBackground,
  button: color.primaryButton, onButton: color.primaryButtonText,
  buttonSecondary: color.secondaryButton, onButtonSecondary: color.secondaryButtonText,
  forest: color.forest,
  gold: color.status.pending.text, goldDim: color.status.pending.background,
  danger: color.status.danger.text, dangerDim: color.status.danger.background,
  success: color.status.success.text, successDim: color.status.success.background,
  info: color.status.info.text, infoDim: color.status.info.background,
  line: color.border, status: color.status,
});
export const PALETTES = Object.freeze({
  light: semanticPalette(adminColors.light),
  dark: semanticPalette(adminColors.dark),
});
let activeMode = 'light';
let version = 0;
export const setActivePalette = mode => {
  const next = mode === 'dark' ? 'dark' : 'light';
  if (next !== activeMode) { activeMode = next; version += 1; }
};
export const currentPalette = () => PALETTES[activeMode];
export const getPaletteVersion = () => version;
export const C = new Proxy({}, { get: (_, field) => currentPalette()[field] });
/** Lazily re-create styles when appearance changes, including formerly static StyleSheet.create calls. */
export const liveStyleSheet = create => {
  let cached = null;
  let cachedVersion = -1;
  return new Proxy({}, {
    get: (_target, prop) => {
      if (cachedVersion !== version) { cached = create(); cachedVersion = version; }
      return cached[prop];
    },
  });
};
/** Consistent layout primitives used by every LifeLedger mobile screen (dp). */
export const SPACE = Object.freeze({
  xs: adminSpacing.xs, sm: adminSpacing.sm, md: adminSpacing.md,
  lg: adminSpacing.lg, xl: adminSpacing.xl,
  '2xl': adminSpacing.xxl, '3xl': adminSpacing.xxxl, '4xl': adminSpacing.huge,
});
export const TYPE = Object.freeze({ xs: adminTypography.caption.fontSize, sm: adminTypography.body.fontSize, md: 16, lg: adminTypography.sectionTitle.fontSize, xl: adminTypography.pageTitle.fontSize, display: adminTypography.display.fontSize });
export const RADII = adminRadii;
export const LAYOUT = Object.freeze({
  mobileGutter: SPACE.lg, tabletGutter: SPACE.xl, desktopGutter: SPACE['2xl'],
  inputMinHeight: 48, touchMinHeight: 48, contentMaxWidth: 940,
});
export const ELEVATION = Object.freeze({ card: adminShadows.cardLight });
export const R = RADII.lg;
export const peso = (n) => '₱' + Math.round(n || 0).toLocaleString('en-PH');
export const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
export const cap = (x) => (x ? x[0].toUpperCase() + x.slice(1) : '');
