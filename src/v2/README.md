# LifeLedger v2 active source

- `app/FullV2App.js`: actual entry router, one Supabase Auth subscription, saved portal selection, offline data loading and staging-only guard.
- `navigation/RoleNavigation.js`: active 4/5-tab navigation and protected detail routes; `V2TabBar.js`: responsive touch targets with icons and safe area.
- `screens/`: new Personal Home, Resident Home, Finance hub, HOA module grid, Profile hub, Privacy and About.
- `services/MembershipProvider.js`: RLS-backed live HOA access check, cleared when offline; `DeviceFinanceOwner.js`: blocks device SQLite reuse across distinct accounts.
- `components/`: admin-matched 48dp controls, forms, cards, badges, modal/sheet, notices, skeleton, toasts, sun/moon switch.
- Existing `src/store.js`, `src/db/*`, `src/hoa/HOAScreens.js` and `src/screens/*` retain working CRUD/RPC logic. For focused HOA details, the resident/guard legacy component's visible cards are selected by `section` prop.

Not all old embedded form styles have been converted; do not mark them Done without on-device testing. See root `README.md` and `docs/BUILD_REPORT.md`.
