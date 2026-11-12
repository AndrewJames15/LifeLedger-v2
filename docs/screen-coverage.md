# LifeLedger — Screen Coverage Inventory

> **Phase 1 inventory, supplemented with Batch 1 source-level migration. No UI is Done until real-device QA.**
> **Batch 1 audit:** 51 HOA Resident/header surfaces advanced to Partial after source changes. No device QA completed; Guard, Settings, Finance and Business remain on the roadmap.
> **Source confidence:** Reconstructed from the available `LifeLedger_Latest_Full_Application_2026-11-09.zip` source, the successfully preflighted November 10 **combined mobile update**, and the successfully preflighted **Admin-Matched Login V2** update. This reproduces the known six-file design state, but it is **not a live read of the user's Windows `C:\LL` directory**; locally edited files (especially `App.js`) may differ. Reconcile against a fresh source-only export from `C:\LL` before patching.

## Summary

- **279 tracked surfaces**: distinct navigation screens, embedded functional sections, form sheets, modals, native alert callsites, and shared primitives; overlapping surfaces are labeled.
- Static statuses: **254 Old**, **25 Partial**, **0 Done**.
- **Done means all relevant device tests passed**, including light/dark at 360dp and tablet widths, larger system font, and the role/online/offline behavior. Since no emulator tests were performed during this inventory, **zero surfaces are Done**.
- **Old:** legacy styling or unverified/unimplemented desired surface; **Partial:** some admin-matched tokens/components exist, but it has not passed complete migration + visual QA.
- **Shared components = Yes** only when a source uses the reusable `src/ui.js`/`src/generic.js` family or the new shared authentication shell. `HOAScreens.js` has local `Card`, `Button`, `Input`, and `Choice` components; these **do not count** as the app-wide shared components.
- **Uses design tokens = Yes** means it uses `src/theme.js` (`C`, `SPACE`, `TYPE`, `RADII`) or new `src/design/adminDesignTokens.js` **directly or through its own styles**; it does **not** imply its values match the admin source. Many old screens use legacy `C` tokens.
- **Hardcoded count** is a source-local audit of suspected raw hex/RGB(A), numeric/literal font values, and numeric layout properties in each component/function or named UI section. `0` does **not** mean a screen is compliant: global legacy styles and shared components may introduce literals. File-level style rows separately expose all literals in each entire file; **do not sum across rows**.
- Native `Alert.alert` dialogs are tracked individually because they are user-visible overlays, despite not being separate React Navigation routes. Native OS confirmation UI may intentionally differ on Android; any exception must be approved and documented.

## Inventory table

| Screen / surface | File | Group | Uses shared components? | Uses design tokens? | Hardcoded colors/fonts/spacing found (count) | Status |
|---|---|---|:---:|:---:|---:|---|
| Portal selection | src/hoa/HOAAuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Personal login | src/screens/AuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Personal sign-up | src/screens/AuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Personal password reset request | src/screens/AuthScreens.js | Auth & shared | Yes | Yes | 2 | Partial |
| Password reset from email link | src/screens/AuthScreens.js | Auth & shared | Yes | Yes | 1 | Partial |
| Resident login | src/hoa/HOAAuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Guard login | src/hoa/HOAAuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Resident sign-up | src/hoa/HOAAuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Guard sign-up | src/hoa/HOAAuthScreens.js | Auth & shared | Yes | Yes | 0 | Partial |
| Resident guided verification form | src/hoa/ResidentVerificationForm.js | Auth & shared | No | Yes | 0 | Partial |
| Resident verification selection sheet (subdivision / phase / block / lot) | src/hoa/ResidentVerificationForm.js | Auth & shared | No | Yes | 0 | Partial |
| Awaiting HOA verification | src/hoa/ResidentApprovalStatusScreen.js | Auth & shared | No | Yes | 0 | Partial |
| Rejected residency application | src/hoa/ResidentApprovalStatusScreen.js | Auth & shared | No | Yes | 0 | Partial |
| Suspended resident account | src/hoa/ResidentApprovalStatusScreen.js | Auth & shared | No | Yes | 0 | Partial |
| Staff invitation code / activation | src/hoa/HOAScreens.js | Auth & shared | No | Yes | 0 | Old |
| HOA membership / subdivision picker | src/hoa/HOAScreens.js | Auth & shared | No | Yes | 6 | Old |
| HOA entry / choose role | src/hoa/HOAScreens.js | Auth & shared | No | Yes | 0 | Old |
| Personal onboarding | src/screens/OnboardingScreen.js | Auth & shared | No | No | 0 | Old |
| HOA guided tour | src/GuidedTour.js | Auth & shared | No | Yes | 19 | Partial |
| Account menu | src/AccountMenu.js | Auth & shared | No | Yes | 22 | Old |
| Profile | src/screens/ProfileScreen.js | Auth & shared | Yes | Yes | 7 | Old |
| Personal settings | src/screens/MoreScreens.js | Auth & shared | Yes | Yes | 0 | Old |
| HOA / Guard settings | src/hoa/HOASettings.js | Auth & shared | No | Yes | 9 | Old |
| Account security / change password | src/screens/AccountSecurityScreen.js | Auth & shared | Yes | Yes | 8 | Old |
| Appearance settings (System / Light / Dark) | src/screens/AccountSecurityScreen.js | Auth & shared | No | Yes | 4 | Old |
| Help & Tutorial / How it works | src/screens/HelpScreen.js | Auth & shared | Yes | Yes | 0 | Old |
| Home tab / app navigation | App.js | Auth & shared | No | Yes | 2 | Old |
| HOA shell header and account actions | App.js | Auth & shared | No | Yes | 2 | Partial |
| Initial splash / loading | App.js | Auth & shared | No | Yes | 1 | Old |
| Privacy notice (standalone requested; not found) | — | Auth & shared | No | No | — | Old |
| About (standalone requested; not found) | — | Auth & shared | No | No | — | Old |
| Resident dashboard / HOA home | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Election notices, candidates and practice selections | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 5 | Partial |
| Officer directory (past/current) | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Notification inbox / mark read | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Announcements | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Garbage collection schedule | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Garbage collection notifications | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Charges & dues | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Verified payments and receipts | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Maintenance and service requests / complaints | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Facility and amenity bookings | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Vehicle registration / stickers | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Visitor QR passes / revoke / share | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 1 | Partial |
| Document catalog and request form | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Document requests / released PDFs | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 0 | Partial |
| Resident shell & membership states | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 6 | Partial |
| Pay Now / bank or e-wallet transfer panel | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 15 | Partial |
| Payment receipt upload / resubmit flow | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 15 | Partial |
| Delivery & construction gate pass applications | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 2 | Partial |
| Delivery proof / construction permit upload | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 2 | Partial |
| Delivery payment verification / QR issuance | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 2 | Partial |
| HOA notification settings and preferences | src/hoa/HOASettings.js | HOA Resident | No | Yes | 9 | Partial |
| Resident pending proof upload | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 6 | Partial |
| Document PDF preview / external viewer | src/hoa/HOAScreens.js | HOA Resident | No | Yes | 6 | Partial |
| Guard shift start / end / handover | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Guard incident report | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Permanent garbage truck QR verification | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Vehicle sticker checkpoint / check-in and exit | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Visitor QR checkpoint and check-in | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Visitors currently inside / exit | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Garbage collection trucks currently inside / exit | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Phase-by-phase garbage collection progress | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Guard dashboard / assigned subdivision | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Guard QR camera scanner | src/hoa/HOAScreens.js | Guard | No | Yes | 3 | Old |
| Delivery/construction truck gate verification | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Delivery truck manual search and entry | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Delivery truck checkout and inspection | src/hoa/HOAScreens.js | Guard | No | Yes | 0 | Old |
| Personal Home / dashboard | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Accounts list and balances | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Transactions list/history | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Bills / due dates | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Bill payment history / paid/unpaid controls | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Savings goals | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Budget categories and progress | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Subscriptions | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Debts & loans | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Debt payment history | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Household stock and supplies | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 2 | Old |
| Checklists / individual items | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Apartment / lease details | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Grocery current trip | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 3 | Old |
| Grocery completed trips / history | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 3 | Old |
| Grocery finished trip detail | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 3 | Old |
| Insights / spending charts | src/screens/InsightsScreen.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Planner / monthly calendar | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Life Assistant | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 2 | Old |
| Can I afford this? | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 2 | Old |
| Life cost | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| More module index | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Add transaction — bottom-sheet form | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Add bill — bottom-sheet form | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Add savings goal — bottom-sheet form | src/screens/PersonalScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Add grocery item — bottom-sheet form | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Edit item — bottom-sheet form | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Set budget for this trip — bottom-sheet form | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Finish this trip — bottom-sheet form | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Rename list — bottom-sheet form | src/screens/GroceryBusiness.js | LifeLedger finance | Yes | Yes | 0 | Old |
| New checklist — bottom-sheet form | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Add item — bottom-sheet form | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Rename checklist — bottom-sheet form | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Edit item — bottom-sheet form | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 1 | Old |
| Apartment details — bottom-sheet form | src/screens/MoreScreens.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Generic account/transaction/bill/goal create/edit bottom sheets | src/generic.js | LifeLedger finance | Yes | Yes | 0 | Old |
| Business Manager overview / switch business | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 0 | Old |
| Selling workspace overview | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Food workspace overview | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Long-term rental workspace overview | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Service business workspace overview | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Freelance / Digital workspace overview | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Other / custom business workspace | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Short-term rental dashboard / calendar | src/shortTermRental.js | Business Manager | Yes | Yes | 1 | Old |
| Short-term rental booking card | src/shortTermRental.js | Business Manager | Yes | Yes | 0 | Old |
| Short-term rental calendar grid | src/shortTermRental.js | Business Manager | Yes | Yes | 2 | Old |
| Selling products / stock | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 8 | Old |
| Selling sales / sales history | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 12 | Old |
| Selling expenses | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 15 | Old |
| Food menu | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Food daily orders | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Food ingredients / inventory | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Food expenses | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Rental units / occupancy | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Rental tenants | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Rental rent collection / paid history | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Rental expenses | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Service catalog | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Service bookings / payments | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Service expenses | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Freelance clients | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Freelance invoices / sent / paid / overdue | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Freelance expenses | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Other income & expenses | src/workspaces.js | Business Manager | Yes | Yes | 0 | Old |
| Add business — bottom-sheet form | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| What kind of business? — bottom-sheet form | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| What kind of rental? — bottom-sheet form | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Rename business — bottom-sheet form | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Short-term rental: Add booking — bottom-sheet form | src/shortTermRental.js | Business Manager | Yes | Yes | 7 | Old |
| Short-term rental: Edit booking — bottom-sheet form | src/shortTermRental.js | Business Manager | Yes | Yes | 11 | Old |
| Short-term rental: Return security deposit — bottom-sheet form | src/shortTermRental.js | Business Manager | Yes | Yes | 12 | Old |
| Products — add/edit/delete CRUD sheets | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Recent sales — add/edit/delete CRUD sheets | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Business expenses — add/edit/delete CRUD sheets | src/screens/GroceryBusiness.js | Business Manager | Yes | Yes | 1 | Old |
| Menu — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Daily orders — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Ingredients — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Food expenses — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Units — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Tenants — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Rent collection — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Property expenses — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Services — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Bookings — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Clients — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Invoices — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Income & expenses — add/edit/delete CRUD sheets | src/workspaces.js | Business Manager | Yes | Yes | 1 | Old |
| Short-term rental expenses — CRUD sheets | src/shortTermRental.js | Business Manager | Yes | Yes | 1 | Old |
| Shared Screen / header / safe area | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared section heading | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared list row | src/ui.js | Shared component / overlay | Yes | Yes | 1 | Old |
| Shared statistic tile | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared statistic grid | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared status pill / badge | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared progress bar | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared button | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared empty state | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared grouped card / settings row | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared list/settings row and switch | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared settings switch | src/ui.js | Shared component / overlay | Yes | Yes | 1 | Old |
| Shared FormSheet / bottom-sheet layout | src/ui.js | Shared component / overlay | Yes | Yes | 0 | Old |
| Shared CRUD Section (with add/edit sheets) | src/generic.js | Shared component / overlay | No | Yes | 0 | Old |
| Admin-matched authentication chrome/header | src/components/AdminAuthChrome.js | Shared component / overlay | No | Yes | 23 | Partial |
| Admin primary auth button | src/components/AdminAuthChrome.js | Shared component / overlay | No | Yes | 0 | Partial |
| Google sign-in button | src/components/GoogleSignInButton.js | Shared component / overlay | No | Yes | 0 | Partial |
| Resident verification form ComboBox/modal | src/hoa/ResidentVerificationForm.js | Shared component / overlay | No | Yes | 0 | Partial |
| Resident verification text field | src/hoa/ResidentVerificationForm.js | Shared component / overlay | No | Yes | 0 | Partial |
| HOA legacy Card, Button, Input and Choice | src/hoa/HOAScreens.js | Shared component / overlay | No | Yes | 0 | Old |
| Guidance welcome card | src/uiPolish.js | Shared component / overlay | No | Yes | 0 | Partial |
| Guidance tooltips | src/uiPolish.js | Shared component / overlay | No | Yes | 0 | Partial |
| Offline / status notice | src/uiPolish.js | Shared component / overlay | No | Yes | 0 | Partial |
| Error boundary / fallback | src/ErrorBoundary.js | Shared component / overlay | No | No | 0 | Old |
| File-level style definitions: ui.js | src/ui.js | Shared component / overlay | No | Yes | 36 | Old |
| File-level style definitions: HOAScreens.js | src/hoa/HOAScreens.js | Shared component / overlay | No | Yes | 37 | Old |
| File-level style definitions: PersonalScreens.js | src/screens/PersonalScreens.js | Shared component / overlay | No | Yes | 7 | Old |
| File-level style definitions: GroceryBusiness.js | src/screens/GroceryBusiness.js | Shared component / overlay | No | Yes | 19 | Old |
| File-level style definitions: MoreScreens.js | src/screens/MoreScreens.js | Shared component / overlay | No | Yes | 38 | Old |
| File-level style definitions: InsightsScreen.js | src/screens/InsightsScreen.js | Shared component / overlay | No | Yes | 18 | Old |
| File-level style definitions: HelpScreen.js | src/screens/HelpScreen.js | Shared component / overlay | No | Yes | 6 | Old |
| File-level style definitions: ResidentVerificationForm.js | src/hoa/ResidentVerificationForm.js | Shared component / overlay | No | Yes | 26 | Old |
| File-level style definitions: ResidentApprovalStatusScreen.js | src/hoa/ResidentApprovalStatusScreen.js | Shared component / overlay | No | Yes | 18 | Old |
| File-level style definitions: AuthScreens.js | src/screens/AuthScreens.js | Shared component / overlay | No | Yes | 18 | Partial |
| File-level style definitions: HOAAuthScreens.js | src/hoa/HOAAuthScreens.js | Shared component / overlay | No | Yes | 12 | Partial |
| File-level style definitions: shortTermRental.js | src/shortTermRental.js | Shared component / overlay | No | Yes | 15 | Old |
| File-level style definitions: AccountMenu.js | src/AccountMenu.js | Shared component / overlay | No | Yes | 22 | Old |
| Native confirmation / message dialog: Signed out — notification warning [L151] | App.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Unable to sign out [L153] | App.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Unable to switch [L172] | App.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Sign out? [L173] | App.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Could not change theme [L24] | src/components/AdminAuthChrome.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Delete this record? [L25] | src/generic.js | Shared component / overlay | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L36] | src/generic.js | Shared component / overlay | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L84] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Submitted [L155] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: QR ready [L159] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Claim submitted [L164] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Uploaded [L176] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Entry recorded [L244] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm truck exit [L246] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Exit recorded [L250] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Manual entry recorded [L260] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Camera required [L267] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Authorize entry? [L281] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Manual authorization [L295] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Proof submitted [L398] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Payment not completed [L399] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Cancel payment request? [L403] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Resubmission ready [L430] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Application submitted [L584] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Evidence uploaded [L588] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Submitted [L592] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Document attached [L608] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Request sent [L612] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Reservation submitted [L619] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Payment submitted [L630] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: HOA notifications enabled [L645] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: HOA push disabled [L652] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Application created [L662] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Proof uploaded [L667] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Payment reference submitted [L674] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Resubmitted [L683] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Visitor QR created [L697] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: QR revoked [L702] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Cancel reservation? [L857] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Revoke pass [L925] | src/hoa/HOAScreens.js | HOA Resident | No | No | 0 | Partial |
| Native confirmation / message dialog: Invitation activated [L1005] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Truck credential found [L1009] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Truck gate entry recorded [L1015] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Exit recorded [L1017] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Collection status recorded [L1021] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Camera permission required [L1023] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Visitor pass verified [L1026] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Visitor entered [L1031] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Visitor exited [L1034] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Camera permission required [L1037] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L1046] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Vehicle entered [L1051] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Vehicle exited [L1055] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Duty started [L1057] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Handover saved [L1060] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Incident recorded [L1064] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Camera required [L1067] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: End your shift? [L1095] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm physical vehicle [L1128] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm vehicle exit [L1134] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm visitor entry [L1151] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm departure [L1158] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Confirm exit [L1165] | src/hoa/HOAScreens.js | Guard | No | No | 0 | Old |
| Native confirmation / message dialog: Action could not finish [L102] | src/hoa/ResidentApprovalStatusScreen.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Signed out [L113] | src/hoa/ResidentApprovalStatusScreen.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Sign out of LifeLedger? [L97] | src/screens/AccountSecurityScreen.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Signed out — notification warning [L97] | src/screens/AccountSecurityScreen.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Sign out failed [L97] | src/screens/AccountSecurityScreen.js | Auth & shared | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L56] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Delete this list? [L62] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L70] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Discard this list? [L74] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L81] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Trip finished [L200] | src/screens/GroceryBusiness.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L230] | src/screens/GroceryBusiness.js | Business Manager | No | No | 0 | Old |
| Native confirmation / message dialog: Delete business? [L232] | src/screens/GroceryBusiness.js | Business Manager | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L177] | src/screens/MoreScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Delete checklist? [L179] | src/screens/MoreScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L182] | src/screens/MoreScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Sign out? [L405] | src/screens/MoreScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Reset all data? [L406] | src/screens/MoreScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Sign out? [L152] | src/screens/PersonalScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Undo this payment? [L310] | src/screens/PersonalScreens.js | LifeLedger finance | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L21] | src/shortTermRental.js | Business Manager | No | No | 0 | Old |
| Native confirmation / message dialog: Delete this booking? [L23] | src/shortTermRental.js | Business Manager | No | No | 0 | Old |
| Native confirmation / message dialog: Dynamic title [L14] | src/uiPolish.js | Auth & shared | No | No | 0 | Old |

## Group rollup

| Group | Tracked surfaces |
|---|---:|
| Auth & shared | 41 |
| HOA Resident | 50 |
| Guard | 43 |
| LifeLedger finance | 50 |
| Business Manager | 56 |
| Shared component / overlay | 39 |

## Grep-style baseline (not a definition-of-done check)

Across **37 inspected JSX/JS source files** (excluding `src/design/`, `src/db/`, and `src/lib/`), raw style-pattern matches were: **53 hex/RGB(A)**, **106 literal font-size/weight/family**, and **247 numeric layout/dimension declarations**. These are potential cleanup items, not manually triaged violations. Design-specific SVG color attributes and QR code white backgrounds need a functional contrast exception rather than automatic token replacement.

```powershell
# Run from C:\LL to check the actual project (does not edit anything):
Get-ChildItem .\src -Recurse -Include *.js,*.jsx,*.ts,*.tsx |
  Where-Object { $_.FullName -notmatch "[\\/]src[\\/](design|db|lib)[\\/]" } |
  Select-String -Pattern "#[0-9A-Fa-f]{3,8}\b|rgba?\(|fontSize\s*:\s*[0-9]|fontWeight\s*:\s*['"][0-9]|(?:margin|padding|gap|borderRadius|lineHeight)\w*\s*:\s*[0-9]"
```

## Source audit findings and blockers

1. **The actual Resident/Guard content was not migrated by V2.** `src/hoa/HOAScreens.js` defines a separate `styles.card`, `styles.button`, `styles.field` and page layout; it renders most features as cards within two large screen components. `App.js` separately defines the HOA shell header. Both require migration.
2. **Appearance mismatch remains:** `src/screens/AccountSecurityScreen.js` offers `System`, `Light`, `Dark` instead of the requested Light/Dark-only picker. Confirm persistence semantics in `src/appearance.js` before changing it.
3. **Shared form and 48dp mismatch:** `src/ui.js` currently obtains `LAYOUT.touchMinHeight` and `LAYOUT.inputMinHeight` from `src/theme.js`, which currently sets both to **44dp**; the local HOA controls also use **44dp**. User requested a minimum **48dp** interactive target.
4. **Many native `Alert.alert` surfaces** are still used for errors and confirmations. Convert or document necessary native-dialog exceptions in a future phase, without changing confirm/cancel semantics.
5. **The guided verification form is only Partial:** its `ComboBox` supports free-text custom values as a fallback; the requested all-list-only cascade cannot be assumed while staging migration 032 is unapproved. Do not expose a lot/property directory or weaken RLS to fill dropdowns.
6. **A dedicated Privacy Notice and dedicated About screen** were not located in this reconstructed code. `Settings` contains privacy/security content and `Help` contains tutorials, but those are not equivalent to standalone navigable pages. Do not invent them without the user approving their scope and wording.
7. **No verified on-device test evidence** was supplied for every route/screen, for live Google OAuth, membership approval, guard scanning, offline finance/business flows, and responsive/contrast QA. These must remain not-done.
8. **Server and offline boundaries:** `src/hoa/HOAScreens.js` uses Supabase calls and camera; `src/screens/PersonalScreens.js` and `GroceryBusiness.js` use `useStore` backed by WatermelonDB/extras sync. Preserve the difference throughout restyling.
9. **On-device app state is not the same as this static snapshot.** The user fixed `App.js` portal switching locally; patching that file must begin with a fresh `C:\LL` backup and comparison, not the archived copy used here.

## Batch plan (NO batch has been migrated in this phase)

1. **HOA Resident:** shell/dashboard; announcements, garbage collection, charges/Pay Now/receipt upload, maintenance requests, reservations, documents, stickers, visitor/delivery passes, election sections, inbox and notification settings.
2. **Guard:** shell/shift, invitation, QR camera, visitor/truck/vehicle check-in/out, incident reports and delivery gate processing.
3. **Settings & Profile:** both portal settings, appearance persistence, account security, profile, Help, onboarding, privacy/about status.
4. **Finance:** Home, Money, Bills, all other finance routes, chart and calendar, grocery, plus every form sheet.
5. **Business Manager:** manager shell, all business-type workspaces, CRUD sections, rental calendar, invoices and dynamic sheets.

## Next-step approval gate

- Review this inventory first. **No app, HOA Admin website, Supabase, migration, or emulator data was changed.**
- Before a patch is written, synchronize the inventory with the **actual current** `C:\LL` source-only files (not `.env`, credentials, `node_modules`, `android`, `.git`, or any private database). The November 10 snapshots and user supplied source are useful but cannot prove no additional local edits have occurred.
- Any proposed patch must use the admin source tokens in `src/design/adminDesignTokens.js` plus the compatibility API in `src/theme.js`, back up every changed file, provide dry-run and rollback, and stop if unknown local edits are encountered.
- After every batch: run local lint/type checks and on-device light/dark, 360dp/tablet, large-font, role, login, offline/online and business workflow checks. Screens remain `Partial` until verified.

## Scan provenance

- Static source snapshot prepared in a separate analysis directory; the combined and V2 installers were tested **on the copy only**. The patch backup created in that copy is not a user backup.
- Previous observed emulator screenshot: Resident service content still rendered with old dark card styling; it does not establish comprehensive coverage.
- Each source-file name in the table refers to `C:\LL\` relative paths (except the two explicitly missing pages).

## Additional static notes per special item

| Item | Notes |
|---|---|
| Privacy notice (standalone requested; not found) | No standalone screen/component found in reconstructed snapshot; review whether required or external-only. |
| About (standalone requested; not found) | No standalone screen/component found in reconstructed snapshot; review whether required or external-only. |
| Document PDF preview / external viewer | Opens external PDF viewer; no dedicated in-app screen located. |
| Generic account/transaction/bill/goal create/edit bottom sheets | Dynamic FormSheet titles; reused by multiple lists. |
| Food menu | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Food daily orders | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Food ingredients / inventory | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Food expenses | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Rental units / occupancy | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Rental tenants | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Rental rent collection / paid history | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Rental expenses | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Service catalog | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Service bookings / payments | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Service expenses | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Freelance clients | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Freelance invoices / sent / paid / overdue | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Freelance expenses | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Other income & expenses | Reusable Section CRUD; add/edit forms supplied dynamically by config. |
| Products — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Recent sales — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Business expenses — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Menu — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Daily orders — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Ingredients — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Food expenses — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Units — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Tenants — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Rent collection — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Property expenses — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Services — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Bookings — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Clients — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Invoices — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Income & expenses — add/edit/delete CRUD sheets | Generated through shared generic.Section → FormSheet; may cover multiple business types. |
| Shared Screen / header / safe area | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared section heading | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared list row | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared statistic tile | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared statistic grid | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared status pill / badge | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared progress bar | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared button | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared empty state | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared grouped card / settings row | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared list/settings row and switch | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared settings switch | Underlying design debt; even tokenized styles can still be the old theme. |
| Shared FormSheet / bottom-sheet layout | Underlying design debt; even tokenized styles can still be the old theme. |
| Native confirmation / message dialog: Signed out — notification warning [L151] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Unable to sign out [L153] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Unable to switch [L172] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Sign out? [L173] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Could not change theme [L24] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Delete this record? [L25] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L36] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L84] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Submitted [L155] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: QR ready [L159] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Claim submitted [L164] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Uploaded [L176] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Entry recorded [L244] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm truck exit [L246] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Exit recorded [L250] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Manual entry recorded [L260] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Camera required [L267] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Authorize entry? [L281] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Manual authorization [L295] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Proof submitted [L398] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Payment not completed [L399] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Cancel payment request? [L403] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Resubmission ready [L430] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Application submitted [L584] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Evidence uploaded [L588] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Submitted [L592] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Document attached [L608] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Request sent [L612] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Reservation submitted [L619] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Payment submitted [L630] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: HOA notifications enabled [L645] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: HOA push disabled [L652] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Application created [L662] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Proof uploaded [L667] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Payment reference submitted [L674] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Resubmitted [L683] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Visitor QR created [L697] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: QR revoked [L702] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Cancel reservation? [L857] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Revoke pass [L925] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Invitation activated [L1005] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Truck credential found [L1009] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Truck gate entry recorded [L1015] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Exit recorded [L1017] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Collection status recorded [L1021] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Camera permission required [L1023] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Visitor pass verified [L1026] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Visitor entered [L1031] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Visitor exited [L1034] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Camera permission required [L1037] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L1046] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Vehicle entered [L1051] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Vehicle exited [L1055] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Duty started [L1057] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Handover saved [L1060] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Incident recorded [L1064] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Camera required [L1067] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: End your shift? [L1095] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm physical vehicle [L1128] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm vehicle exit [L1134] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm visitor entry [L1151] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm departure [L1158] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Confirm exit [L1165] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Action could not finish [L102] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Signed out [L113] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Sign out of LifeLedger? [L97] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Signed out — notification warning [L97] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Sign out failed [L97] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L56] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Delete this list? [L62] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L70] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Discard this list? [L74] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L81] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Trip finished [L200] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L230] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Delete business? [L232] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L177] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Delete checklist? [L179] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L182] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Sign out? [L405] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Reset all data? [L406] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Sign out? [L152] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Undo this payment? [L310] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L21] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Delete this booking? [L23] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |
| Native confirmation / message dialog: Dynamic title [L14] | Native Alert.alert callsite (system-styled; pending theme/dialog audit). |

## Phase 1: Touchability and logout repair (2026-11-10)

Source fixes prepared for **Profile, HOA Settings, Personal Settings, Account Security,
Account Menu, shared Button and HOA shell**. Status: **Partial** pending physical
Android touch verification (10 consecutive taps, 360dp and large-phone layouts,
light/dark, online/offline sign-out). No row is promoted to Done by source changes.
See `docs/mobile-debug-log.md` for source evidence and remaining tests.
