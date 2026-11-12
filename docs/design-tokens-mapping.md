# LifeLedger — HOA Admin Web → Mobile Design Token Mapping

**LifeLedger v2 Phase 0 — read-only reference, 10 November 2026.**
**Source archived admin website only; no v2 design code or changes applied.**
Admin source: `LL/hoa-admin/styles.css` (latest 031 application ZIP), `LL/hoa-admin/index.html`, and `LL/hoa-admin/launcher.js`.
Mobile comparison source: `LL/src/theme.js`, `LL/src/hoa/HOAAuthScreens.js` and the consolidated mobile patch simulation.
The existing design prototype package contains `src/design/adminDesignTokens.js` and `src/design/AdminAlignedIcons.js`; v2 will have **one tokens module and one theme provider** (not a second competing system). These files are **not yet integrated into v2**.

## 1. Important source-of-truth note

The admin stylesheet starts with older blue colors, **but later CSS overrides them with the current green LifeLedger theme** (see styles.css lines ~94–162). Its Phase 16 shared tokens (~190–328), responsive login refinements (~380–850), and final sidebar shell (~1333–1641) further refine the live appearance. The mapping below follows the latter, effective green styles and documents unusual exceptions.

**Unit conversion:** At the design-token level, **1 CSS px → 1 React Native dp** nominally for spacing, radii, and component size (the platform renders dp according to density). Type sizes become RN font points with the same nominal numbers; rendered glyph metrics may differ. We preserve relative proportions, not physical-pixel equivalence. On Android use the platform system font (Roboto); on iOS use San Francisco. Web uses `system-ui,-apple-system,Segoe UI,sans-serif`. No `expo-font` download or new font file is needed. Exact glyph shapes cannot be identical across platforms without a shared licensed font.

## 2. Color tokens — light appearance

| Admin token / selector | Admin effective CSS value | Mobile token | Mobile value | Fidelity |
|---|---|---|---|---|
| `--ll-forest` (header) | `#123D2B` | `colors.light.forest` | `#123D2B` | Exact |
| `--ll-green` (brand, links) | `#1B7552` | `colors.light.brand` | `#1B7552` | Exact |
| `--ll-accent` | `#35A576` | `colors.light.accent` | `#35A576` | Exact |
| `--ll-canvas` | `#F7FAF8` | `colors.light.background` | `#F7FAF8` | Exact |
| `--ll-surface` | `#FFFFFF` | `colors.light.surface` | `#FFFFFF` | Exact |
| `--ll-pale` | `#E7F3EB` | `colors.light.surfaceAlt` | `#E7F3EB` | Exact |
| `--ll-text` | `#183C2B` | `colors.light.text` | `#183C2B` | Exact |
| `--ll-secondary` | `#60776A` | `colors.light.textSecondary` | `#60776A` | Exact |
| `--ll-border` | `#DCE9E0` | `colors.light.border` | `#DCE9E0` | Exact |
| `input` border | `#C9DBCF` | `colors.light.inputBorder` | `#C9DBCF` | Exact |
| `input` fill | `#FFFFFF` | `colors.light.inputBackground` | `#FFFFFF` | Exact |
| `button` primary | `#1B7552` | `colors.light.primaryButton` | `#1B7552` | Exact |
| `button` primary text | `#FFFFFF` | `colors.light.primaryButtonText` | `#FFFFFF` | Exact |
| `.secondary` fill | `#E7F3EB` | `colors.light.secondaryButton` | `#E7F3EB` | Exact |
| `.secondary` text | `#123D2B` | `colors.light.secondaryButtonText` | `#123D2B` | Exact |
| `--ll-hover` | `#E7F3EB` | `colors.light.hover` | `#E7F3EB` | Exact |
| `--ll-focus` (latest) | `#187F57` | `colors.light.focus` | `#187F57` | Exact |
| `--ll-table-alt` | `#F8FBF9` | `colors.light.tableAlt` | `#F8FBF9` | Exact |
| `--ll-table-hover` | `#EAF5EF` | `colors.light.tableHover` | `#EAF5EF` | Exact |
| `--ll-ui-success` | `#17845D` | `colors.light.success` | `#17845D` | Exact semantic |
| `--ll-ui-warning` | `#A05C11` | `colors.light.warning` | `#A05C11` | Exact semantic |
| `--ll-ui-danger` | `#BC4545` | `colors.light.danger` | `#BC4545` | Exact semantic |
| `--ll-ui-info` | `#246FA1` | `colors.light.info` | `#246FA1` | Exact semantic |

## 3. Color tokens — dark appearance

| Admin token / selector | Admin effective CSS value | Mobile token | Mobile value | Fidelity |
|---|---|---|---|---|
| `--ll-forest` | `#0E271C` | `colors.dark.forest` | `#0E271C` | Exact |
| `--ll-green` | `#83D6A3` | `colors.dark.brand` | `#83D6A3` | Exact |
| `--ll-accent` | `#6FCB96` | `colors.dark.accent` | `#6FCB96` | Exact |
| `--ll-canvas` | `#101A16` | `colors.dark.background` | `#101A16` | Exact |
| `--ll-surface` | `#1B2B23` | `colors.dark.surface` | `#1B2B23` | Exact |
| `--ll-pale` | `#274536` | `colors.dark.surfaceAlt` | `#274536` | Exact |
| `--ll-text` | `#EFF8F1` | `colors.dark.text` | `#EFF8F1` | Exact |
| `--ll-secondary` | `#B5C6B9` | `colors.dark.textSecondary` | `#B5C6B9` | Exact |
| `--ll-border` | `#354A3D` | `colors.dark.border` | `#354A3D` | Exact |
| dark input border | `#4D6B56` | `colors.dark.inputBorder` | `#4D6B56` | Exact |
| dark input fill | `#101A16` | `colors.dark.inputBackground` | `#101A16` | Exact |
| dark generic primary button fill | `#28774E` | `colors.dark.primaryButton` | `#28774E` | Exact (different from text/link brand) |
| dark generic primary text | `#FFFFFF` | `colors.dark.primaryButtonText` | `#FFFFFF` | Exact |
| dark `.secondary` fill | `#274536` | `colors.dark.secondaryButton` | `#274536` | Exact |
| dark `.secondary` text | `#D9F3E1` | `colors.dark.secondaryButtonText` | `#D9F3E1` | Exact |
| `--ll-hover` inherited from `--ll-pale` | `#274536` | `colors.dark.hover` | `#274536` | Exact |
| dark `--ll-focus` | `#9BE9B7` | `colors.dark.focus` | `#9BE9B7` | Exact |
| dark `--ll-table-alt` | `#20352A` | `colors.dark.tableAlt` | `#20352A` | Exact |
| dark `--ll-table-hover` | `#2D4937` | `colors.dark.tableHover` | `#2D4937` | Exact |
| dark `--ll-ui-success`, warning, danger, info | Unchanged from light | `colors.dark.success/warning/danger/info` | `#17845D` / `#A05C11` / `#BC4545` / `#246FA1` | Exact variable inheritance; not necessarily best text-on-dark contrast |

**Contrast caution:** Directly inheriting a semantic variable doesn't mean it is readable as text on every dark surface. Use the separately defined *badge text/background* pairs below and test contrast in Android; do not place `#A05C11` as small text on `#101A16` without checking contrast.

## 4. Status badges and notices

| Admin selector | Light background / text | Dark background / text | Mobile token |
|---|---|---|---|
| `.status` neutral | `#EDF2F7` / `#4A5567` | `#3A5060` / `#EDF6FB` | `colors.*.status.neutral` |
| `.status.active`, `.status.approved`, `.status.paid`, `.status.completed` | `#E1F5E8` / `#14613F` | `#174B35` / `#BCECCB` | `colors.*.status.success` |
| `.status.pending` | `#FFF4D8` / `#895E0F` | `#5A4523` / `#FFE4AB` | `colors.*.status.pending` |
| `.status.rejected`, `.status.revoked`, `.status.suspended` | `#FEE6E3` / `#9B3731` | `#532A32` / `#FFC3CB` | `colors.*.status.danger` |
| `.status.overdue`, `.status.expired` | `#FCE7E5` / `#98352D` | `#552C31` / `#FFD1CA` | `colors.*.status.overdue` |
| `.status.info` | **Not defined** in current admin CSS | **Not defined** in current admin CSS | **Proposal:** light `#E6F1F9` / `#246FA1`; dark `#284D68` / `#E9F6FF` (values are reused from older stylesheet styles, not claimed to be active info badges) |
| `.notice` | `#E7F3EB` / `#1A6746`, border `#C6E3D1` | `#1A4534` / `#B2F5CD`, border `#2C7051` | `colors.*.notice` |
| `.notice.error` | `#FFF2F0` / `#99261F`, border `#F0B9B4` | `#542A2A` / `#FFE1D5`, border `#9B5550` | `colors.*.noticeError` |

The `info` badge tint is the **only proposed badge color**; its foreground semantic hue is from the admin's real `--ll-ui-info`. Confirm before any large-scale migration.

## 5. Typography: web px to mobile font points

Web's declared family is `system-ui,-apple-system,Segoe UI,sans-serif`. The existing mobile already uses a platform font. Thus **no `expo-font` addition** is needed for Phase 0b.

| Admin style / token | Web effective size | Mobile token | RN value / note |
|---|---|---|---|
| `--ll-type-display` | `32px` | `typography.display` | `32sp`, line `40`, weight `700` |
| `.auth-panel h1`, `--ll-type-xl` | `24px`; line-height `1.3` | `typography.pageTitle` | `24sp`, line `31`, weight `700` |
| `--ll-type-lg` | `20px` | `typography.sectionTitle` | `20sp`, line `28`, weight `700` |
| `:root` font / body | `14px` / `1.5` | `typography.body` | `14sp`, line `21`, regular |
| Global `label` | `12px`, weight `650` | `typography.label` | `12sp`, weight `600` (nearest available standard weight) |
| `.muted`, captions | `12–14px` depending on context | `typography.caption` | `12sp`, line `18`, regular; secondary copy `14/21` |
| `#loginForm input` | `14px` | `typography.input` | `14sp`, line `21`, regular |
| `#emailSignIn`, `#googleSignIn` | `14px`, weight `650` | `typography.button` | `14sp`, weight `600` |
| Sidebar item | `13px`, weight `650` | `typography.sidebarItem` | Future adapter `13sp`, weight `600` (mobile group list only) |

**Key difference from earlier generic request:** Admin is **not** consistently 16px body / 28px page title. This mapping uses the **admin's real 14px body and 24px login title** rather than inventing an unrelated mobile style.

## 6. Spacing, sizes, borders, radii, shadow

| Admin token / component | Web CSS | Mobile token / design proposal | Value |
|---|---|---|---|
| `--ll-space-xs/sm/md/lg/xl` | `4/8/12/16/24px` | `adminSpacing.xs/sm/md/lg/xl` | `4/8/12/16/24dp` |
| `--ll-space-2xl/3xl/4xl` | `32/48/64px` | `adminSpacing.xxl/xxxl/huge` | `32/48/64dp` |
| `--ll-radius-sm/md/lg/xl/pill` | `8/12/16/24/999px` | `adminRadii.sm/md/lg/xl/pill` | `8/12/16/24/999dp` |
| Login card `max-width` | `440px` | `adminSizing.loginCardMaxWidth` | `440dp` |
| Login card padding | `32px` desktop / `24px` mobile | `loginCardPaddingWide` / `loginCardPadding` | `32dp` / `24dp` |
| Login email/password height | `48px` | `loginInputHeight` | `48dp` |
| Login primary/Google buttons | `48px` | `loginButtonHeight` | `48dp` |
| General `--ll-control-min` | `44px` | `generalControlMinHeight` | `44dp` |
| All mobile touch targets | no exact global equivalent | `mobileTouchTarget` | **48dp intentional accessibility adaptation** |
| Input/button radius on auth | `12px` | `adminRadii.md` | `12dp` |
| Card/panel/modal radius | `16px` | `adminRadii.lg` | `16dp` |
| Sheet radius | `24px` token available | `adminRadii.xl` | `24dp` mobile-only sheet layout |
| Border width | `1px` | `borderWidth` | `1dp` (visually thin) |
| Card shadow | `0 8px 24px rgba(18,61,43,.055)` | `adminShadows.cardLight` | offset Y=8, radius=24, opacity=.055, Android elevation approximate 2 |
| Dark card shadow | `--ll-shadow:none` | `adminShadows.cardDark` | No shadow |
| Light overlay shadow | `0 20px 60px rgba(4,25,12,.24)` | `adminShadows.overlayLight` | Y=20, radius=60, opacity=.24, Android approximate elevation 6 |
| Overlay backdrop | `rgba(18,30,45,.65)` | modal overlay value (future shared component) | `rgba(18,30,45,0.65)` |
| Focus | `2–3px` outline (context-dependent) | focus-border/indicator in shared component | 2dp / `colors.*.focus` |
| Press | `translateY(1px)` | Pressable state | optional 1dp translation; never move content while loading |
| Header | `64px` | `headerHeight` | `64dp`, plus native safe-area inset |
| Sidebar SVG | `20px`, stroke 1.8 | `AdminAlignedIcon` | 20dp / same SVG `Path` geometry |
| Google logo | `20px` | `GoogleMark` sample | 20dp / exact multicolor paths |
| Mobile sun/moon toggle | `56x36px` at small screen | `themeSwitchWidth/Height` | 56x36dp visual; 48dp tap area |

## 7. Component mapping (admin to mobile)

| Admin pattern | Source appearance / behavior | Proposed mobile equivalent | Differences / notes |
|---|---|---|---|
| Primary `.button` | Green background; 48px on login | Shared primary Pressable | Same color/radius, 48dp tap target |
| `.secondary`, `.outline`, `.danger` | Pale green, transparent border, red danger | Secondary, outline, danger variants | Dark `.danger` in the web source has selector overlap; use semantic danger token rather than unintentionally making a green delete button |
| `input` / `label` | Label above input; green focus outline | FormField with helper/error reserved row | Native keyboard, no jump during error |
| `.panel`, `.card`, `.stat` | White/green surface, 1px border, 12/16 radius | Card, SummaryCard | Native stacked layout rather than 4-column web grid |
| `.status.*` | Semantic pill backgrounds and text | StatusBadge | Same explicit status pairs, preserve labels |
| `table`, `.table-wrap` | Header + striped rows, 12px cell padding | Sectioned FlatList rows | Same color, divider, density; swipe/scroll adapt to narrow screens |
| `.modal` / `.modal-card` | Overlay + white/forest surface, 16 radius | Native Modal with card / bottom sheet | 24 radius only for mobile sheets |
| `header`, `.app-top` | Forest 64px header with logo, title and actions | Header with safe area | Breadcrumb reduced to Back + title and one action |
| `#tabs`, `.ll-sidebar` | Custom inline SVG, grouped entries, active pale-green row | Home/HOA/Finance/Business/More tabs; HOA section headers | Preserve **actual** group labels and order *inside HOA*: Home, Community, Facilities & Scheduling, Finance, Operations, Administration where role-appropriate; Business is mobile-only |
| `.theme-toggle` | Dark-green track, sun/moon SVG + sliding circle | Light/Dark Switch | No visible `System` control in mobile; the web retains `.theme-system` unmodified |
| `.google-signin` | White surface, border, multicolor 20px logo, 48px high | GoogleSignInButton | Same shape and brand art; uses existing OAuth callbacks |
| `.notice`, `.notice.error` | Paled/alert panels with concise message | Toast/InlineNotice/ErrorState | Same colors and short direct wording; native toast placement |
| Empty/error/loading | `ll-widget-empty`, `ll-widget-error`, shimmer | EmptyState/ErrorState/Skeleton | Same wording/tint; mobile retry actions use handlers already available |
| Icon library | `launcher.js` owns **16 custom inline SVG paths** | `AdminAlignedIcon` via installed `react-native-svg` | Exact shape geometry, 20dp nav; no new library |

**Admin's real sidebar groups** in `launcher.js`: `Home`, `Community`, `Facilities & Scheduling`, `Finance`, `Operations`, `Administration`. This differs slightly from the user's abbreviated "Facilities" name. For resident mobile, restricted Administration sections must not appear just because an icon exists.

## 8. Current mobile comparison / inconsistencies to address after approval

| Token | Existing mobile in `src/theme.js` | Admin reference | Proposed action |
|---|---|---|---|
| Light background | `#F7FAF8` | `#F7FAF8` | Keep |
| Light card | `#FFFFFF` | `#FFFFFF` | Keep |
| Light brand | `#1B7552` | `#1B7552` | Keep |
| Light text | `#183C2B` | `#183C2B` | Keep |
| Dark card | `#1C2923` | `#1B2B23` | Align after approval |
| Dark text | `#F1F7F2` | `#EFF8F1` | Align after approval |
| Dark muted | `#B4C3B9` | `#B5C6B9` | Align after approval |
| Dark brand | `#82D7A2` | `#83D6A3` | Align after approval |
| Dark pale | `#244535` | `#274536` | Align after approval |
| Dark border | `#35453C` | `#354A3D` | Align after approval |
| Login card | Mobile patch `500dp` cap and 16dp radius | Admin `440px` and 16px radius | Align max width; keep smaller-screen padding and safe areas |
| Icons | Mainly Ionicons | Web custom SVG paths | Use direct SVG path equivalents in matching contexts; keep Ionicons only for mobile-only glyphs until mapped |
| Theme picker | System/Light/Dark in some mobile screens | Web sun/moon switch **plus optional System button** | Proposal is mobile-only Light/Dark switch; persisted theme logic not changed in this phase |

## 9. Approved scope vs. untouched systems

- **Read-only**: Admin CSS/HTML, launcher metadata; no website edits.
- **Prepared only**: Mobile tokens module, 16-icon renderer, login sample. None imported by app entry points.
- **Never changed**: Supabase URL/keys, authentication functions, HOA access checks, SQL migrations `001`–`031`, proposed `032`, WatermelonDB, offline sync, mobile navigation, or `C:\LL` local copy.
- **Not yet verified**: emulator rendering, accessible contrast in all contexts, RN shadow exactness, 360dp/tablet responsiveness, real login flow and theme persistence.

After approval, migrate **the actual login screen first**, wire it to the **existing** auth/theme actions and test it on a device. Then proceed module-by-module, using the mapping here as the required design source.
