/**
 * LifeLedger HOA Admin -> Mobile design tokens (Phase 0b, proposal ONLY).
 * Extracted from read-only LL/hoa-admin/styles.css.
 * Identical hex values and proportions. Web CSS px -> React Native layout dp
 * at the same nominal size; device pixels and font rendering can differ.
 *
 * NOT imported by the running app. No Supabase, navigation, state, or sync edits.
 */

export const adminSpacing = Object.freeze({ xs:4, sm:8, md:12, lg:16, xl:24, xxl:32, xxxl:48, huge:64 });
export const adminRadii = Object.freeze({ sm:8, md:12, lg:16, xl:24, pill:999 });
export const adminTypography = Object.freeze({
  // Web uses system-ui,-apple-system,Segoe UI,sans-serif. RN system font
  // is Roboto on Android, SF on iOS. No bundled font is needed.
  family: 'system',
  display: Object.freeze({ fontSize:32, lineHeight:40, fontWeight:'700' }),
  pageTitle: Object.freeze({ fontSize:24, lineHeight:31, fontWeight:'700' }),
  sectionTitle: Object.freeze({ fontSize:20, lineHeight:28, fontWeight:'700' }),
  body: Object.freeze({ fontSize:14, lineHeight:21, fontWeight:'400' }),
  label: Object.freeze({ fontSize:12, lineHeight:18, fontWeight:'600' }),
  caption: Object.freeze({ fontSize:12, lineHeight:18, fontWeight:'400' }),
  button: Object.freeze({ fontSize:14, lineHeight:20, fontWeight:'600' }),
  input: Object.freeze({ fontSize:14, lineHeight:21, fontWeight:'400' }),
});
export const adminSizing = Object.freeze({
  loginInputHeight:48, loginButtonHeight:48, generalControlMinHeight:44,
  mobileTouchTarget:48, mobileSideGutter:16, loginCardMaxWidth:440,
  loginCardPadding:24, loginCardPaddingWide:32, headerHeight:64,
  iconInline:20, iconStandalone:24, webSidebarIcon:20,
  themeSwitchHeight:36, themeSwitchWidth:56,
  // HOA-only mobile layouts; no web equivalent, but all colors/radii are shared.
  cameraPreviewHeight:250, qrCodeSize:220, qrImageHeight:250,
  proofPreviewHeight:165, emptyPreviewHeight:90,
  hoaMultilineMinHeight:96, hoaMultilineMaxHeight:180, hoaStatMinWidth:120,
  themeThumbSize:26, themeThumbInset:4, themeThumbDarkLeft:24, themeGlyph:14,
  borderWidth:1, focusWidth:2,
});

const light = Object.freeze({
  forest:'#123D2B', brand:'#1B7552', accent:'#35A576',
  background:'#F7FAF8', surface:'#FFFFFF', surfaceAlt:'#E7F3EB',
  text:'#183C2B', textSecondary:'#60776A', border:'#DCE9E0',
  inputBackground:'#FFFFFF', inputBorder:'#C9DBCF',
  primaryButton:'#1B7552', primaryButtonText:'#FFFFFF',
  secondaryButton:'#E7F3EB', secondaryButtonText:'#123D2B',
  hover:'#E7F3EB', focus:'#187F57',
  tableAlt:'#F8FBF9', tableHover:'#EAF5EF',
  success:'#17845D', warning:'#A05C11', danger:'#BC4545', info:'#246FA1',
  // Background pairs below are from actual .status CSS, not invented RGBA.
  status:Object.freeze({
    neutral:Object.freeze({background:'#EDF2F7',text:'#4A5567'}),
    success:Object.freeze({background:'#E1F5E8',text:'#14613F'}),
    pending:Object.freeze({background:'#FFF4D8',text:'#895E0F'}),
    danger:Object.freeze({background:'#FEE6E3',text:'#9B3731'}),
    overdue:Object.freeze({background:'#FCE7E5',text:'#98352D'}),
    // The admin has a semantic info text token but no active .status.info.
    // This tint reuses the stylesheet's older blue secondary surface.
    info:Object.freeze({background:'#E6F1F9',text:'#246FA1',derived:true}),
  }),
  notice:Object.freeze({background:'#E7F3EB',text:'#1A6746',border:'#C6E3D1'}),
  noticeError:Object.freeze({background:'#FFF2F0',text:'#99261F',border:'#F0B9B4'}),
  themeToggle:Object.freeze({background:'#153E2D',border:'#B8DAC6',thumb:'#DDF7E5'}),
  shadowColor:'#123D2B', cardShadowOpacity:0.055,
});
const dark = Object.freeze({
  forest:'#0E271C', brand:'#83D6A3', accent:'#6FCB96',
  background:'#101A16', surface:'#1B2B23', surfaceAlt:'#274536',
  text:'#EFF8F1', textSecondary:'#B5C6B9', border:'#354A3D',
  inputBackground:'#101A16', inputBorder:'#4D6B56',
  // The admin dark-mode primary button is #28774E, separately from --ll-green.
  primaryButton:'#28774E', primaryButtonText:'#FFFFFF',
  secondaryButton:'#274536', secondaryButtonText:'#D9F3E1',
  hover:'#274536', focus:'#9BE9B7',
  tableAlt:'#20352A', tableHover:'#2D4937',
  // --ll-ui-* semantic vars are not overridden for dark in admin CSS.
  success:'#17845D', warning:'#A05C11', danger:'#BC4545', info:'#246FA1',
  status:Object.freeze({
    neutral:Object.freeze({background:'#3A5060',text:'#EDF6FB'}),
    success:Object.freeze({background:'#174B35',text:'#BCECCB'}),
    pending:Object.freeze({background:'#5A4523',text:'#FFE4AB'}),
    danger:Object.freeze({background:'#532A32',text:'#FFC3CB'}),
    overdue:Object.freeze({background:'#552C31',text:'#FFD1CA'}),
    info:Object.freeze({background:'#284D68',text:'#E9F6FF',derived:true}),
  }),
  notice:Object.freeze({background:'#1A4534',text:'#B2F5CD',border:'#2C7051'}),
  noticeError:Object.freeze({background:'#542A2A',text:'#FFE1D5',border:'#9B5550'}),
  themeToggle:Object.freeze({background:'#173D2A',border:'#8BC29F',thumb:'#CEE8DA'}),
  shadowColor:'#123D2B', cardShadowOpacity:0,
});
export const adminColors = Object.freeze({light, dark});

export const adminShadows = Object.freeze({
  // CSS --ll-shadow: 0 8px 24px rgba(18,61,43,.055)
  cardLight:Object.freeze({
    shadowColor:'#123D2B', shadowOffset:{width:0,height:8},
    shadowOpacity:0.055, shadowRadius:24, elevation:2,
  }),
  cardDark:Object.freeze({elevation:0}),
  // CSS .modal-card: 0 20px 60px rgba(4,25,12,.24) in light.
  overlayLight:Object.freeze({
    shadowColor:'#04190C',shadowOffset:{width:0,height:20},
    shadowOpacity:0.24,shadowRadius:60,elevation:6,
  }),
});

export const adminGroups = Object.freeze([
  Object.freeze({id:'home',label:'Home',icon:'grid'}),
  Object.freeze({id:'community',label:'Community',icon:'users'}),
  Object.freeze({id:'facilities',label:'Facilities & Scheduling',icon:'calendar'}),
  Object.freeze({id:'finance',label:'Finance',icon:'wallet'}),
  Object.freeze({id:'operations',label:'Operations',icon:'truck'}),
  Object.freeze({id:'administration',label:'Administration',icon:'shield'}),
]);

export function getAdminMobileDesign(appearance='light') {
  return Object.freeze({
    colors: appearance==='dark'?adminColors.dark:adminColors.light,
    typography:adminTypography,spacing:adminSpacing,
    radii:adminRadii,sizing:adminSizing,
    cardShadow:appearance==='dark'?adminShadows.cardDark:adminShadows.cardLight,
  });
}
