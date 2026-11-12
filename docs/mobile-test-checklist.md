# V2 on-device acceptance checklist — do not mark Done without testing

Run on **360dp Android phone, a large phone, and a tablet**. Check light and dark modes, 1.3× font scaling, gesture navigation and three-button system navigation. Record real results rather than assuming success from syntax checks.

## Common

- [ ] Fresh v2 app starts and shows Personal / Resident / Guard portal selection
- [ ] Personal email login, signup, reset password and Google OAuth callback work
- [ ] Profile and Settings opens with first tap; Log out confirms; Cancel keeps session
- [ ] Offline sign-out removes the local Supabase session without hiding a failure
- [ ] Tap Profile, Settings, each module tile, and Log out ten times without a stuck state
- [ ] Light/Dark toggle switches consistently (first launch follows device; no System button)
- [ ] No element is hidden under the header, keyboard, tabs or system gesture bar

## Personal / Resident Finance (offline-capable)

- [ ] Account and transaction CRUD continue to work offline
- [ ] Bills and debt payments, payment history and budget entries persist and sync correctly
- [ ] Grocery list/checkout, goals, subscriptions, household and checklist changes persist
- [ ] Business Manager products, sales, tenants, invoices and editing forms work offline
- [ ] After sign-out, another account cannot view the first account's device-local finance data

## HOA Resident (internet required)

- [ ] No membership: verification form shown without unrestricted property inventory
- [ ] Pending/rejected/suspended: no protected HOA data or deep-linked service access
- [ ] Active: Home dues card, announcements and collection schedules load from the backend
- [ ] HOA module grid opens the correct section for every tile, including dues and Pay Now
- [ ] Visitor pass generates and revokes via the real RPC; delivery gate pass and document requests work
- [ ] Receipt upload uses authorized private Storage, and approval reflects web admin changes
- [ ] Offline: all HOA operations are gated and show Retry, not stale private QR/document data

## Security Guard

- [ ] No active invitation: staff code screen only, with Log out available
- [ ] Active guard: tabs Scan, Inside, Passes, Incidents and Profile load correctly
- [ ] Scan truck QR / visitor QR / sticker QR and validate against actual backend
- [ ] Denied or expired QR never causes a check-in; record entry/exit only after server verification
- [ ] Incidents/shift handover work; offline scan never authorizes entry
- [ ] Guard cannot see resident charges, receipts, documents or personal finance/Business

## Production-readiness blockers

- [ ] Developer has verified OAuth redirect settings for `lifeledger-v2://auth/callback`
- [ ] Confirm location catalog migration remains unapproved until explicitly reviewed
- [ ] All unsynced old-app records backed up and safely transferred/verified before final cutover
- [ ] Multi-user RLS tests confirm cross-account isolation
- [ ] Any bugs fixed, documented and regression-tested
