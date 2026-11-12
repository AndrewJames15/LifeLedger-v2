# LifeLedger v2 — Windows developer guide

The standalone source is in this ZIP. **No prior patch installer or dry-run is required.** Do not overwrite `C:\LL`, the original Android installation, or its data.

1. Extract the ZIP to `C:\LL-v2`.
2. Open PowerShell in `C:\LL-v2`.
3. Run `Copy-Item .env.example .env` and set the staging **public anon key** only.
4. Start your Android Studio emulator.
5. Run `powershell -ExecutionPolicy Bypass -File .\setup-v2.ps1` once. This installs SDK-matched dependencies and builds your separate development app.
6. Later JS-only edits: `npx.cmd expo start --dev-client -c`. Native dependency changes require `npx.cmd expo run:android` again.

**Staging URL:** `https://gwblgxlzlchwvdqpnqao.supabase.co`.
**New Android ID:** `com.lifeledger.app.v2dev`.
**OAuth deep-link scheme:** `lifeledger-v2://auth/callback` (must be allowlisted in staging Supabase).

Your original app's SQLite data does **not** automatically appear in this new application. Do not uninstall, delete or clear the original app. Review `README.md` for transfer and privacy limitations.
