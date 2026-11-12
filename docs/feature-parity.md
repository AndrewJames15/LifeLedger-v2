# LifeLedger v2 — Feature Parity and Data-Source Inventory

**Phase 0 (audit and plan only).** Baseline: archived `LifeLedger_Full_Application_031_Permission_Fix.zip` (source includes migrations 001–031), November 10 combined-login/design/Resident patch history, and **read-only** `hoa-admin` source. The actual current Windows `C:\LL` directory was **not accessible directly**; reconcile local changes before code migration. **No v2 capability is marked verified or complete.**

## Legend and invariants

- **Archive-confirmed** means present in the inspected 031 source archive, **not** tested on a device or proven working in your current local copy.
- **Patch-level only** means requested/implemented in later patch packages, but presence in the current `C:\LL` and runtime behavior must be revalidated.
- **Web-admin-confirmed** means present in the admin navigation/source and intentionally restricted to web staff roles. A Resident/Guard mobile version **must not** inherit administrative authorization.
- WDB = WatermelonDB. The **six local tables in schema v4 must stay byte-for-byte structurally compatible**: `accounts`, `transactions`, `bills`, `grocery_lists`, `grocery_items`, `payment_history`.
- Personal/business extras use **both** per-user AsyncStorage (`lifeledger:extras:<user_id>`) and `public.user_extras(payload)` cloud storage. These are not separate WatermelonDB tables. Retain existing JSON keys and semantics.
- Every HOA table/query/RPC/bucket remains **online-only, RLS-authorized, server-validated**. Never put HOA QR credentials, documents or receipts in persistent offline caches.
- A role-appropriate app UI is not evidence of authorization: both routing and **backend RLS/RPC checks** are required.

## Feature matrix (128 tracked entries)

| Group | Existing feature or web capability | Code location | Actual data source / RPC / bucket | v2 destination | Evidence status / qualification |
|---|---|---|---|---|---|
| Auth & shared | Portal choice Personal / Resident / Guard | `src/hoa/HOAAuthScreens.js; src/hoa/portalState.js` | AsyncStorage `lifeledger:access-portal:v1` | PortalSelect | **Archive-confirmed** |
| Auth & shared | Email/password sign-in | `src/screens/AuthScreens.js; src/hoa/HOAAuthScreens.js; src/auth.js` | Supabase Auth `signInWithPassword` | Role-specific Login | **Archive-confirmed** |
| Auth & shared | Email signup and email-confirmation handling | `src/screens/AuthScreens.js; src/hoa/HOAAuthScreens.js; src/auth.js` | Supabase Auth `signUp` | Signup | **Archive-confirmed** |
| Auth & shared | Google OAuth sign-in | `src/oauth.js; src/auth.js; src/screens/AuthScreens.js` | Supabase Auth OAuth; `lifeledger://auth/callback` | Login | **Archive-confirmed** — Resident/Guard Google button in Nov 10 combined patch; must verify current source and Google provider configuration. |
| Auth & shared | Password reset / recovery deep links | `src/screens/AuthScreens.js; src/deepLinks.js; src/oauth.js` | Supabase Auth reset/updateUser | ResetPassword | **Archive-confirmed** |
| Auth & shared | Secure saved session | `src/lib/secureAuthStorage.js; src/lib/supabase.js` | Expo SecureStore; legacy AsyncStorage one-way migration | AuthProvider | **Archive-confirmed** |
| Auth & shared | Sign-out and HOA push unregister | `src/auth.js; src/hoa/pushSafety.js` | Supabase Auth; `hoa_unregister_push_token` RPC; SecureStore | Profile and Settings | **Archive-confirmed** — Archive signout can throw offline. Nov 10 touch patch not confirmed installed; do not mark safe offline logout implemented. |
| Auth & shared | Onboarding / guided tour | `src/onboarding.js; src/GuidedTour.js; src/guide.js` | AsyncStorage tour markers; read-only UI | Onboarding | **Archive-confirmed** |
| Auth & shared | Theme preference | `src/appearance.js; src/theme.js` | AsyncStorage `lifeledger:appearance:v1`; `System/Light/Dark` | ThemeProvider | **Archive-confirmed** — Must migrate to visible Light/Dark only while keeping first-launch follow-device semantics. |
| Auth & shared | Account profile | `src/screens/ProfileScreen.js` | Supabase auth user and portal mode | Profile | **Archive-confirmed** — Archived Profile has no logout button. Do not assume Phase 1 patch is installed. |
| Auth & shared | Account security, password change | `src/screens/AccountSecurityScreen.js` | Supabase Auth `updateUser`; resetPasswordForEmail | Profile / Security | **Archive-confirmed** |
| Auth & shared | Help/tutorial | `src/screens/HelpScreen.js` | Static app content | Help | **Archive-confirmed** |
| Auth & shared | App settings / notification preferences | `src/screens/MoreScreens.js` | Zustand extras → per-user AsyncStorage + Supabase `user_extras` | Settings | **Archive-confirmed** |
| Auth & shared | Local reminder scheduling | `src/notifications.js` | Expo Notifications; local schedules from finance/business store | Notifications | **Archive-confirmed** |
| Auth & shared | Offline detection / reconnect listeners | `src/db/sync.js; src/extrasSync.js` | NetInfo; `sync-pull`/`sync-push`; `user_extras` | NetworkProvider | **Archive-confirmed** |
| Auth & shared | Error boundary | `src/ErrorBoundary.js` | In-memory app error handling | ErrorBoundary | **Archive-confirmed** |
| Auth & shared | Android/iOS app links | `src/deepLinks.js; app.json` | `lifeledger` custom scheme; Supabase Auth | DeepLinkRouter | **Archive-confirmed** |
| Auth & shared | Account status: pending/rejected/suspended | `src/hoa/HOAScreens.js` | `hoa_memberships` status; private proof | AccountStatus | **Patch-level only** — Dedicated status screen introduced in Nov 10 combined update; source must be reconciled against C:\LL. |
| Auth & shared | Strict address verification selectors | `src/hoa/HOAScreens.js` | `hoa_find_property_for_application` + `hoa_apply_resident` | AddressVerification | **Patch-level only** — Archive free-text inputs; combined patch has form but strict list-only Block/Lot is unverified; no public inventory RPC approved. |
| Auth & shared | Resident private evidence upload | `src/hoa/HOAScreens.js` | Storage `hoa-private`; table `hoa_private_attachments` | AddressVerification | **Archive-confirmed** |
| Auth & shared | Guard invitation code and access gate | `src/hoa/HOAScreens.js` | RPC `hoa_claim_staff_invitation`; `hoa_memberships` | StaffInvitation | **Archive-confirmed** |
| Finance | Personal dashboard, balances and reminders | `src/screens/PersonalScreens.js` | WatermelonDB accounts/transactions/bills/payment_history; extras `user_extras` | Home | **Archive-confirmed** |
| Finance | Accounts: list/create/edit | `src/screens/PersonalScreens.js; src/store.js` | WatermelonDB `accounts`; sync-pull/push | Finance / Accounts | **Archive-confirmed** |
| Finance | Transactions: income/expense and CRUD | `src/screens/PersonalScreens.js; src/store.js` | WatermelonDB `transactions`; sync-pull/push | Finance / Transactions | **Archive-confirmed** |
| Finance | Bills: create/edit/delete/due status | `src/screens/PersonalScreens.js; src/store.js` | WatermelonDB `bills`; sync-pull/push | Finance / Bills | **Archive-confirmed** |
| Finance | Pay and undo bill payment | `src/screens/PersonalScreens.js; src/store.js` | WatermelonDB `bills`, `transactions`, `payment_history` | Finance / Bill payments | **Archive-confirmed** |
| Finance | Debt/loan payment and undo | `src/screens/MoreScreens.js; src/store.js` | Extras `debts` in `user_extras`; WDB `transactions`, `payment_history` | Finance / Debts | **Archive-confirmed** |
| Finance | Payment history | `src/screens/PersonalScreens.js; src/screens/MoreScreens.js` | WatermelonDB `payment_history` | Finance / History | **Archive-confirmed** |
| Finance | Grocery current trip, active list | `src/screens/GroceryBusiness.js; src/store.js` | WatermelonDB `grocery_lists` | Finance / Grocery | **Archive-confirmed** |
| Finance | Grocery item create/edit/check/remove | `src/screens/GroceryBusiness.js; src/store.js` | WatermelonDB `grocery_items` | Finance / Grocery | **Archive-confirmed** |
| Finance | Grocery trip budget and finish linked expense | `src/screens/GroceryBusiness.js; src/store.js` | WatermelonDB `grocery_lists`, `transactions`; `txn_id` | Finance / Grocery | **Archive-confirmed** |
| Finance | Grocery trip history and rename | `src/screens/GroceryBusiness.js; src/store.js` | WatermelonDB `grocery_lists`, `grocery_items` | Finance / Grocery history | **Archive-confirmed** |
| Finance | Savings goals | `src/screens/PersonalScreens.js; src/store.js` | Extras `goals` (per-user AsyncStorage + `user_extras`) | Finance / Goals | **Archive-confirmed** |
| Finance | Monthly budgets by category | `src/screens/MoreScreens.js; src/store.js` | Extras `budgets`; transactions for spending | Finance / Budgets | **Archive-confirmed** |
| Finance | Subscriptions | `src/screens/MoreScreens.js; src/store.js` | Extras `subs` | Finance / Subscriptions | **Archive-confirmed** |
| Finance | Debt/loans balances and schedule | `src/screens/MoreScreens.js; src/store.js` | Extras `debts` | Finance / Debts | **Archive-confirmed** |
| Finance | Household consumables/stock | `src/screens/MoreScreens.js; src/store.js` | Extras `household` | Finance / Household | **Archive-confirmed** |
| Finance | Checklists and templates | `src/screens/MoreScreens.js; src/store.js` | Extras `checklists` | Finance / Checklists | **Archive-confirmed** |
| Finance | Apartment lease and utilities | `src/screens/MoreScreens.js; src/store.js` | Extras `apartment` | Finance / Apartment | **Archive-confirmed** |
| Finance | Planner calendar | `src/screens/MoreScreens.js` | Computed view from store records; no separate local table | Finance / Planner | **Archive-confirmed** |
| Finance | Life Assistant personal summary | `src/screens/MoreScreens.js` | Computed locally from finance/business data | Finance / Assistant | **Archive-confirmed** |
| Finance | Can I afford this? | `src/screens/MoreScreens.js` | Computed locally from accounts/bills/transactions | Finance / Afford | **Archive-confirmed** |
| Finance | Life cost calculation | `src/screens/MoreScreens.js` | Computed locally from monthly store values | Finance / Life cost | **Archive-confirmed** |
| Finance | Insights charts and suggestions | `src/screens/InsightsScreen.js` | Computed from WDB records and extras | Finance / Insights | **Archive-confirmed** |
| Finance | Recurring finance/business reminders | `src/notifications.js` | Local Expo notifications from existing finance/business state | Finance / Settings | **Archive-confirmed** |
| Finance | Local-first sync and reconnect | `src/db/sync.js; src/db/index.js` | WatermelonDB schema v4; Edge Functions `sync-pull`/`sync-push` | Data layer | **Archive-confirmed** |
| Finance | Extra workspace persistence and cloud sync | `src/store.js; src/extrasSync.js` | Per-user AsyncStorage `lifeledger:extras:<uid>` + Supabase `user_extras(payload)` | Data layer | **Archive-confirmed** |
| Business | Create, choose, rename, delete business workspaces | `src/screens/GroceryBusiness.js; src/store.js` | Extras `businesses`, `activeBizId` | Business / Workspaces | **Archive-confirmed** |
| Business | Selling products and inventory | `src/screens/GroceryBusiness.js; src/store.js` | Extras `businesses[].products` | Business / Selling | **Archive-confirmed** |
| Business | Selling sales and revenue | `src/screens/GroceryBusiness.js; src/store.js` | Extras `businesses[].sales`; product stock updates | Business / Selling | **Archive-confirmed** |
| Business | Selling business expenses | `src/screens/GroceryBusiness.js; src/store.js` | Extras `businesses[].expenses` | Business / Selling | **Archive-confirmed** |
| Business | Food business menu | `src/workspaces.js` | Extras `businesses[].data.menu` | Business / Food | **Archive-confirmed** |
| Business | Food daily orders | `src/workspaces.js` | Extras `businesses[].data.orders` | Business / Food | **Archive-confirmed** |
| Business | Food ingredients and stock threshold | `src/workspaces.js` | Extras `businesses[].data.ingredients` | Business / Food | **Archive-confirmed** |
| Business | Food expenses | `src/workspaces.js` | Extras `businesses[].data.expenses` | Business / Food | **Archive-confirmed** |
| Business | Long-term rental units / occupancy | `src/workspaces.js` | Extras `businesses[].data.units` | Business / Rental | **Archive-confirmed** |
| Business | Long-term rental tenants / lease | `src/workspaces.js` | Extras `businesses[].data.tenants` | Business / Rental | **Archive-confirmed** |
| Business | Rent collection and statuses | `src/workspaces.js` | Extras `businesses[].data.rent` | Business / Rental | **Archive-confirmed** |
| Business | Rental expenses | `src/workspaces.js` | Extras `businesses[].data.expenses` | Business / Rental | **Archive-confirmed** |
| Business | Short-term stay rentals | `src/shortTermRental.js; src/screens/GroceryBusiness.js` | Extras `businesses` short-term rental workspace fields | Business / Short stays | **Archive-confirmed** |
| Business | Service offerings | `src/workspaces.js` | Extras `businesses[].data.services` | Business / Service | **Archive-confirmed** |
| Business | Service bookings / payments | `src/workspaces.js` | Extras `businesses[].data.bookings` | Business / Service | **Archive-confirmed** |
| Business | Service expenses | `src/workspaces.js` | Extras `businesses[].data.expenses` | Business / Service | **Archive-confirmed** |
| Business | Freelance clients | `src/workspaces.js` | Extras `businesses[].data.clients` | Business / Freelance | **Archive-confirmed** |
| Business | Freelance invoices / draft/sent/paid statuses | `src/workspaces.js` | Extras `businesses[].data.invoices` | Business / Freelance | **Archive-confirmed** |
| Business | Freelance expenses | `src/workspaces.js` | Extras `businesses[].data.expenses` | Business / Freelance | **Archive-confirmed** |
| Business | Other business income/expense entries | `src/workspaces.js` | Extras `businesses[].data.entries` | Business / Other | **Archive-confirmed** |
| Business | Per-workspace summary, cost, profit | `src/workspaces.js; src/shortTermRental.js` | Computed from `businesses` payload | Business / Overview | **Archive-confirmed** |
| HOA Resident | Membership lookup, active/pending/rejected selection | `src/hoa/HOAScreens.js` | Table `hoa_memberships`; RLS | HOA / Account status | **Archive-confirmed** |
| HOA Resident | Apply by verified exact property | `src/hoa/HOAScreens.js` | RPC `hoa_find_property_for_application`; `hoa_apply_resident` | HOA / Verification | **Archive-confirmed** |
| HOA Resident | Address/property display | `src/hoa/HOAScreens.js` | Table `hoa_properties` subject to RLS | HOA / Home | **Archive-confirmed** |
| HOA Resident | Residency proof attachments | `src/hoa/HOAScreens.js` | Storage `hoa-private`; `hoa_private_attachments` | HOA / Verification | **Archive-confirmed** |
| HOA Resident | Announcements | `src/hoa/HOAScreens.js` | Table `hoa_announcements` | HOA / Community | **Archive-confirmed** |
| HOA Resident | HOA charges and dues | `src/hoa/HOAScreens.js` | `hoa_charges`; `hoa_fee_types` | HOA / Finance | **Archive-confirmed** |
| HOA Resident | Manual payment claim | `src/hoa/HOAScreens.js` | RPC `hoa_submit_payment_claim`; receipt table `hoa_payment_receipts` | HOA / Finance | **Archive-confirmed** |
| HOA Resident | Online payment methods/account/QR | `src/hoa/HOAScreens.js` | `hoa_online_payment_methods`; signed URL storage `hoa-online-qr` | HOA / Pay Now | **Archive-confirmed** |
| HOA Resident | Online evidence submission and finalization | `src/hoa/HOAScreens.js` | `hoa_online_payment_submissions`; storage `hoa-online-proofs`; RPCs `hoa_online_create_payment`, `hoa_online_register_evidence`, `hoa_online_finalize_payment` | HOA / Pay Now | **Archive-confirmed** |
| HOA Resident | Receipt resubmission/cancellation | `src/hoa/HOAScreens.js` | RPCs `hoa_online_reopen_rejected`, `hoa_online_cancel_payment`; `hoa_payment_receipts` | HOA / Pay Now | **Archive-confirmed** |
| HOA Resident | Facilities list and booking | `src/hoa/HOAScreens.js` | `hoa_facilities`, `hoa_facility_bookings`; RPCs `hoa_book_facility`, `hoa_cancel_facility_booking` | HOA / Facilities | **Archive-confirmed** |
| HOA Resident | Service tickets and updates | `src/hoa/HOAScreens.js` | `hoa_service_tickets`; RPC `hoa_create_service_ticket` | HOA / Services | **Archive-confirmed** |
| HOA Resident | Private service photos/evidence | `src/hoa/HOAScreens.js` | Storage `hoa-private`; `hoa_private_attachments` | HOA / Services | **Archive-confirmed** |
| HOA Resident | Document catalog and requests | `src/hoa/HOAScreens.js` | `hoa_document_types`, `hoa_document_requests`; RPCs `hoa_request_document`, `hoa_resubmit_document` | HOA / Documents | **Archive-confirmed** |
| HOA Resident | Document template preview | `src/hoa/HOAScreens.js` | Signed URL bucket `hoa-document-templates` | HOA / Documents | **Archive-confirmed** |
| HOA Resident | Released PDF viewing | `src/hoa/HOAScreens.js` | `hoa_issued_documents`; signed URL bucket `hoa-issued-documents` | HOA / Documents | **Archive-confirmed** |
| HOA Resident | Resident visitor QR issuance/revocation | `src/hoa/HOAScreens.js` | `hoa_visitor_passes`; RPCs `hoa_issue_visitor_pass`, `hoa_revoke_visitor_pass` | HOA / Visitor Pass | **Archive-confirmed** |
| HOA Resident | Delivery / construction pass request | `src/hoa/HOAScreens.js` | `hoa_delivery_vehicle_classes`, `hoa_delivery_materials`, `hoa_delivery_passes`; RPC `hoa_delivery_create_pass` | HOA / Gate Pass | **Archive-confirmed** |
| HOA Resident | Delivery pass payment/QR/permit upload | `src/hoa/HOAScreens.js` | `hoa_delivery_invoices`; bucket `hoa-delivery`; RPCs `hoa_delivery_submit_payment`, `hoa_delivery_issue_qr`, `hoa_delivery_register_file` | HOA / Gate Pass | **Archive-confirmed** |
| HOA Resident | Vehicle sticker application and fees | `src/hoa/HOAScreens.js` | `hoa_vehicles`, `hoa_vehicle_stickers`; RPCs `hoa_apply_vehicle`, `hoa_submit_vehicle_payment`, `hoa_resubmit_vehicle` | HOA / Vehicle Stickers | **Archive-confirmed** |
| HOA Resident | Garbage collection schedule | `src/hoa/HOAScreens.js` | Table `hoa_collection_schedules` | HOA / Collection | **Archive-confirmed** |
| HOA Resident | Garbage collection alerts | `src/hoa/HOAScreens.js` | Table `hoa_collection_alerts` | HOA / Collection | **Archive-confirmed** |
| HOA Resident | Election announcements and candidate notices | `src/hoa/HOAScreens.js` | `hoa_elections`, `hoa_election_candidates`; RPC `hoa_my_election_eligibility` | HOA / Elections | **Archive-confirmed** — Online voting must remain disabled; paper-ballot administration is web-staff only. |
| HOA Resident | Historical officer directory | `src/hoa/HOAScreens.js` | RPC `hoa_public_officer_directory` | HOA / Officers | **Archive-confirmed** |
| HOA Resident | Notification inbox/read status | `src/hoa/HOAScreens.js` | `hoa_notification_inbox`; RPC `hoa_mark_notification_read` | HOA / Notifications | **Archive-confirmed** |
| HOA Resident | Notification preferences | `src/hoa/HOAScreens.js` | `hoa_notification_preferences`; RPC `hoa_set_notification_preferences` | HOA / Notifications | **Archive-confirmed** |
| HOA Resident | Push-token enrollment/unregister | `src/hoa/HOAScreens.js; src/hoa/pushSafety.js` | `hoa_push_tokens`; RPCs `hoa_register_push_token`, `hoa_unregister_push_token` | HOA / Notifications | **Archive-confirmed** |
| Guard | Claim staff invitation tied to email | `src/hoa/HOAScreens.js` | RPC `hoa_claim_staff_invitation`; table `hoa_memberships` | Guard / Account status | **Archive-confirmed** |
| Guard | Guard shift start and end/handover | `src/hoa/HOAScreens.js` | `hoa_guard_shifts`; RPCs `hoa_start_guard_shift`, `hoa_end_guard_shift` | Guard / Profile | **Archive-confirmed** |
| Guard | Incident creation and recent reports | `src/hoa/HOAScreens.js` | `hoa_guard_incidents`; RPC `hoa_report_guard_incident` | Guard / Incidents | **Archive-confirmed** |
| Guard | Permanent truck QR verification | `src/hoa/HOAScreens.js` | RPC `hoa_lookup_truck`; `hoa_trucks` | Guard / Scan | **Archive-confirmed** |
| Guard | Truck gate entry/exit | `src/hoa/HOAScreens.js` | `hoa_truck_visits`; RPCs `hoa_checkin_truck`, `hoa_checkout_truck` | Guard / Inside | **Archive-confirmed** |
| Guard | Garbage phase start/complete event | `src/hoa/HOAScreens.js` | `hoa_phases`; RPC `hoa_record_phase_event` | Guard / Operations | **Archive-confirmed** |
| Guard | Visitor QR lookup and entry/exit | `src/hoa/HOAScreens.js` | RPCs `hoa_lookup_visitor_pass`, `hoa_checkin_visitor`, `hoa_checkout_visitor`; RPC `hoa_list_open_visitors` | Guard / Scan / Inside | **Archive-confirmed** |
| Guard | Resident vehicle sticker lookup/entry/exit | `src/hoa/HOAScreens.js` | RPCs `hoa_lookup_vehicle`, `hoa_checkin_vehicle`, `hoa_checkout_vehicle`; `hoa_list_open_vehicle_visits` | Guard / Scan / Inside | **Archive-confirmed** |
| Guard | Delivery pass QR verification, entry, exit | `src/hoa/HOAScreens.js` | RPCs `hoa_delivery_lookup`, `hoa_delivery_checkin`, `hoa_delivery_checkout` | Guard / Scan / Inside | **Archive-confirmed** |
| Guard | Delivery manual plate/pass search, manual entry | `src/hoa/HOAScreens.js` | RPCs `hoa_delivery_guard_search`, `hoa_delivery_manual_checkin`; `hoa_delivery_inside` | Guard / Passes | **Archive-confirmed** |
| Guard | Camera scanning | `src/hoa/HOAScreens.js` | Expo Camera; QR scanned token sent to server RPC | Guard / Scan | **Archive-confirmed** |
| Guard | Current visitors, vehicles and trucks inside | `src/hoa/HOAScreens.js` | RPCs `hoa_list_open_visitors`, `hoa_list_open_vehicle_visits`; table `hoa_truck_visits`; `hoa_delivery_inside` | Guard / Inside | **Archive-confirmed** |
| Web admin-only | Home overview | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `dashboard` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Resident verification and profiling | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `members` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Property inventory/admin assignment | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `properties` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Publish announcements | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `announcements` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Publish/release private documents | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `documents` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Services/facility administration | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `services` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | HOA dues/charge management | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `payments` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Official payment method administration | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `paymentMethods` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Independent receipt verification | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `paymentVerification` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Financial and operations reports | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `reports` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Truck QR issuance/revocation | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `trucks` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Vehicle/sticker administration | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `vehicles` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Visitor/guard logs admin | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `visitors` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Delivery/pass admin approval and material controls | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `deliveryPasses` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Collection scheduling/operations | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `collections` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Staff invitations, MFA and management | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `staff` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Election notices/candidates administration | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `elections` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Election roll/governance | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `electionRoll` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Physical paper ballot issuance/administration | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `onSiteBallots` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Historical elected-officer record editing | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `officers` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |
| Web admin-only | Audit trail | `hoa-admin/launcher.js; hoa-admin/main.js; related admin JS` | Web module `audit` with Supabase RLS/MFA role requirements | Keep in existing read-only web admin | **Web-admin-confirmed** — Not exposed to Personal/Resident/Guard app. User asked for 3 app roles, not an admin role. |

## Per-group counts

| Group | Entries |
|---|---:|
| Auth & shared | 21 |
| Finance | 26 |
| Business | 21 |
| HOA Resident | 27 |
| Guard | 12 |
| Web admin-only | 21 |
| **Total** | **128** |

## Source-mapping verification to perform before any implementation

1. Export the **current source-only** `C:\LL` project and compare file hashes, package versions, local `App.js` portal fix, actual installed patches and any manual edits with the archived baseline.
2. Enumerate every actual route, nested screen, modal, form, native alert and action from that source; compare to this list and the existing 279-surface `screen-coverage.md`. Add anything absent. Treat 100% parity as a **test gate**, not as an achieved percentage.
3. Confirm cloud sync success **and any unsynced local data** for each account. A separate v2 package ID has no permission to read the old app's SQLite or AsyncStorage sandbox.
4. Confirm which tables/RPCs and private buckets actually exist and are callable in **verified staging**. The archive has migrations 029, 030 and 031; do not rerun them just because the request mentions 002–028.
5. Recheck pending/residency fields and exact RLS behavior. The old source uses exact-address RPCs and private proof; **the unapproved proposed 032 applicant catalog has not been applied**. Do not add public block/lot listing or fabricate a working dropdown.
6. Test every row with the role-specific account, device offline/online, and representative data. Mark parity verified only when legacy and v2 yield equivalent visible results and backend state.
7. Never add binding online election voting. The web supports **on-site paper ballots**; residents only see notices, eligibility and historical officials.

## Admin adaptation boundary

The web administrator uses the groups `Home`, `Community`, `Facilities & Scheduling`, `Finance`, `Operations`, `Administration` and modules shown above. Residents may see their **own** HOA data and request services; guards may perform approved gate operations; Personal users see no HOA data. Admin-only payment verification, rate/catalog edits, staff governance, audit logs and ballot creation stay **web-only** unless a separate explicit, security-reviewed admin-mobile request is approved.
