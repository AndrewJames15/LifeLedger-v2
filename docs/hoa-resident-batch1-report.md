# LifeLedger — HOA Resident Batch 1 (source migration, NOT device verified)

> **Scope:** HOA Resident dashboard and its embedded services, payments, documents, facilities, vehicle stickers, visitor and delivery gate passes, elections, announcements, notification preferences, empty states and main portal header.
> **Status:** `Partial` until verified on Android at 360dp and tablet widths in light/dark mode, large font, with actual data/empty states.

## Files touched

| File | UI change | Nonvisual code preserved? |
|---|---|---|
| `src/design/adminDesignTokens.js` | Adds mobile-only camera and QR preview sizing values to the existing design system without altering source-derived colors | HOA Admin source untouched |
| `src/theme.js` | Existing semantic theme aliases now reference the existing admin token file; dark palette (surface/text/border) matches admin; 48dp touch minimum | Theme state store and palette-switching behavior unchanged |
| `src/components/HOAAdminPrimitives.js` | One reusable card, button, choice, input, heading, badge, empty state, online notice and portal header | New presentation-only component; no Supabase or offline finance storage |
| `src/hoa/HOAScreens.js` | Replaces legacy local presentation controls; on-device Resident data is hidden while internet connectivity is unavailable; empty states get Retry/Refresh | Existing Supabase queries/RPC names, form state, membership checks, and onPress action definitions retained |
| `App.js` | Replaces the **HOA-only shell header**, retaining the original account menu and back/menu handlers | Root auth/portal navigation and Personal/Business app unchanged |
| `src/AccountMenu.js` | Ensures white trigger icon against forest header and hides redundant account-menu appearance choices in the HOA shell | Menu actions unchanged; 3-option appearance picker remains for Settings batch |
| `src/uiPolish.js` | QuickStartCard now uses admin surface instead of legacy green card; common target sizes 48dp | Dismissal persistence and async behavior unchanged |
| `docs/screen-coverage.md` | HOA Resident/header rows changed to `Partial`, none to `Done` | Other rows unchanged |

## Intended visual parity

- Light: background `#F7FAF8`, surface `#FFFFFF`, brand `#1B7552`, body `#183C2B`, border `#DCE9E0`.
- Dark: background `#101A16`, surface `#1B2B23`, brand `#83D6A3`, text `#EFF8F1`, border `#354A3D`.
- The admin dark button uses separate fill `#28774E` and white text, while links use the brighter `#83D6A3` brand tone.
- Cards: 16dp radius, 1dp outline, admin token shadow in light mode; buttons/inputs: 48dp touch target, 12dp radius. SVG icons reuse `AdminAlignedIcons.js`. Text uses platform system font, matching the admin's system font strategy.
- Original labels and server messages are preserved.
- Source-level scan after patch: `src/hoa/HOAScreens.js` has **0** literal hex colors, **0** numeric font-size properties and **0** numeric inline spacing/radius dimensions according to the documented regex categories. This does not prove every component is compliant or that all app files are converted.

## Required Android QA before approving the next batch

For each screen, check 360dp and tablet width, light and dark mode, and large system font:

- [ ] HOA main header and account menu (including switching portals)
- [ ] Resident dashboard and quick-start dismissal
- [ ] Announcements and garbage collection sections
- [ ] Charges, Pay Now, receipts (including safe resubmission)
- [ ] Maintenance/service tickets and facilities
- [ ] Documents, proof attachment, and released PDF links
- [ ] Visitor pass generation, QR display, and revoke
- [ ] Delivery/construction gate pass request and proof upload
- [ ] Vehicle stickers and resident elections/officer directory
- [ ] Notification inbox and preferences
- [ ] Empty lists, disabled actions, errors, success feedback
- [ ] Turn emulator network OFF: Resident data disappears; message and Retry are visible
- [ ] Turn network ON: “Back online” toast appears and data refreshes

**Not yet verified:** live Google OAuth, Supabase RPC transactions, browser PDF opening, camera/gate scanning, large-font tablet layout, WCAG AA on every combination, or actual screenshots. This package cannot certify them without on-device QA.

## Intentional differences / known remaining work

- The web sidebar is not yet reorganized as mobile navigation: existing Resident sections stay in the original order to avoid changing hooks/logic. Mobile grouping/navigation is reserved for a later approved pass if desired.
- Native Android `Alert.alert` confirmations have not yet been replaced with in-app admin-styled dialogs. Those are separately listed in `docs/screen-coverage.md`.
- The HOA shell now shows a two-state sun/moon switch and hides the redundant AccountMenu appearance selector in that shell. Personal AccountMenu and AccountSecurity still expose the legacy System/Light/Dark selector; global cleanup and persisted device-first behavior testing belong to the Settings batch.
- The guarded code changes are based on the closest available reconstructed November 10 project source, not on a direct read of `C:\LL`. A differing local source causes `SAFE STOP` rather than overwrite.
- Guard UI shares some new HOA controls, but **Guard is not Done**: the QR camera, guard-specific flows and offline boundary require their own batch.
- Full-application literal style elimination, every-screen empty/loading/error states and final lint/type/device QA remain future phases; they are not claimed complete here.
- Database migration `032` remains unapproved. No property-directory enumeration has been added.

## Source-level tests

This batch installer is tested by applying it to a local reconstructed project, parsing all modified JSX with TypeScript's TSX parser, comparing Supabase RPC call names before/after, and testing dry-run/rollback. These tests do not replace actual emulator testing.
