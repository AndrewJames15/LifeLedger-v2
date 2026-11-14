# LifeLedger defense smoke test — Resident ↔ HOA Admin ↔ Field Staff

**Status:** Not yet executed. Use only synthetic staging data; this is an acceptance checklist, not evidence of successful tests.

## Preconditions
- The mobile Android app and HOA Admin web app target the **same intended Supabase project**. Compare **project host only**; never print or share API keys, JWTs or service-role credentials.
- Have four separate test accounts: active HOA admin, secretary, approved resident linked to an actual staging property, guard/field staff assigned to the subdivision. Include a pending resident for negative-role testing.
- Protect real HOA records: use test properties, sample passes, and nonfinancial sandbox transactions. Record screen capture and timestamps in Asia/Manila.
- Verify access restrictions on the **server**, not by hiding a button. A guest, pending resident and guard must not read another resident's private evidence.

## Workflow acceptance
| Case | Mobile action | HOA Admin expected observation | Final result |
|---|---|---|---|
| A01 | Resident submits account/address verification | Pending verification item with correct resident, property and evidence | Untested |
| A02 | Admin approves resident | Resident can open HOA services after refresh/relogin | Untested |
| A03 | Resident submits payment claim with sample reference/receipt | Finance queue shows correct property, amount, image and pending verification | Untested |
| A04 | Admin rejects/approves *synthetic* claim | Resident sees correct server-verified status and official receipt only after approval | Untested |
| A05 | Resident submits service issue/report | Admin/secretary task view shows same tracking number, category and priority | Untested |
| A06 | Authorized staff updates report status and notes | Resident sees new status, latest timestamp and assigned staff | Untested |
| A07 | Resident requests HOA document | Admin sees request, attachments and type; resident receives released PDF | Untested |
| A08 | Resident requests facility booking | Admin sees pending request; double booking is prevented server-side | Untested |
| A09 | Resident registers vehicle/upload evidence | Admin sees review item; staff gate permissions exclude ownership proof | Untested |
| A10 | Resident generates visitor QR | Guard scans code, confirms identity, logs ENTRY once | Untested |
| A11 | Guard records visitor EXIT | Admin gate log shows entry/exit and correct guard | Untested |
| A12 | Guard checks a valid vehicle/sticker | Gate visit recorded; revoked/expired token denied | Untested |
| A13 | Guard scans permanent truck QR | Admin gate log receives visit; QR still valid until admin revokes it | Untested |
| A14 | Guard reports an incident and ends shift | Admin/staff record has shift, incident, timestamp and handover | Untested |
| A15 | Admin creates announcement/notification | Resident inbox displays the new item and can mark read | Untested |
| A16 | Resident opens Report Tracking | Registered screen opens and shows *their own* reports | Untested |

## Negative checks
- Test invalid/expired/revoked visitor token and repeated check-in. Only valid entry should succeed.
- Test a pending resident attempting document requests, payments or private downloads. Access must fail server-side.
- Test guard attempting to read resident private document/receipt image and a resident attempting guard RPC calls.
- Disable internet while viewing a list: old content remains; a retry is offered; no duplicate writes happen after reconnection.
- Confirm all visible buttons are either actionable or explicitly disabled with a reason.

## Defense recording sheet
For each case record:
- Case ID and tester
- Android/app build or web commit
- Intended Supabase project host (without credentials)
- Test account role and sample record ID (redact personally identifiable data)
- Mobile screen + Admin screen screenshots
- Result: **Pass / Fail / Blocked**
- Error message, timestamp, next action and retest result

## Local read-only checks
```powershell
node .\scripts\check-source.cjs
node .\scripts\verify-clean-green.cjs
node .\scripts\audit-defense-controls.cjs
```

**Important:** Passing source checks is not the same as passing device tests, database RLS, or end-to-end HOA Admin integration. Do not claim unexecuted workflows passed.
