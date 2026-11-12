# LifeLedger v2 — login first-tap emulator checklist

**Do not clear app data.** On Android, open Metro console and filter for `[LL][AuthTap]`. Run each test without pressing Reload; record PASS/FAIL and first related log.

- [ ] Portal selection: Personal tile works first tap; return and repeat 10 times
- [ ] Portal selection: Resident and Guard tiles work first tap; repeat 10 times each
- [ ] Personal login: wrong-password response; button re-enabled; test 10 taps after errors
- [ ] Resident login: email sign-in; retry error; Google button; first-tap switching
- [ ] Guard login: email sign-in; invitation remains required; Google button
- [ ] Personal, Resident, Guard: Sign up, Forgot password, Back, password visibility and role-switch links
- [ ] Google OAuth: cancel, dismiss, offline, and successful redirect; no permission without server membership
- [ ] Airplane mode ON/OFF: no permanent busy flags
- [ ] Log out and sign in repeatedly; no previous account data appears
- [ ] Android 360dp phone and large phone; screen content does not cover the buttons

Send only sanitized `[LL][AuthTap]` log lines, not passwords, tokens, callback URLs or user emails.
