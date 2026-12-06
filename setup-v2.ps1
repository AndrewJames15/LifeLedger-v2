# One-time setup for the standalone v2 project. Never modifies C:\LL.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path '.env')) {
  Write-Host 'Create .env from .env.example and provide your PUBLIC staging Supabase anon key.' -ForegroundColor Yellow
  exit 1
}
$envLine = Get-Content '.env' | Where-Object { $_ -match '^EXPO_PUBLIC_SUPABASE_URL=' } | Select-Object -First 1
if ($envLine -ne 'EXPO_PUBLIC_SUPABASE_URL=https://gwblgxlzlchwvdqpnqao.supabase.co') {
  Write-Host 'Safety stop: .env must use the verified STAGING Supabase URL.' -ForegroundColor Red
  exit 1
}
Write-Host 'Installing Expo and React Native dependencies...'
& npm.cmd install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host 'Aligning SDK 58-compatible versions (one-time setup)...'
& npx.cmd expo install --fix
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& node scripts/patch-android-build-config.cjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& npm.cmd run check:source
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host 'Building the new independent Android development app...'
& npx.cmd expo run:android
exit $LASTEXITCODE
