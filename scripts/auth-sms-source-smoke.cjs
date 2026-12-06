/** Read-only source contract check for Android SMS login and phone verification. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const auth = fs.readFileSync(path.join(root, 'src', 'auth.js'), 'utf8');
const login = fs.readFileSync(path.join(root, 'src', 'hoa', 'HOAAuthScreens.js'), 'utf8');
const security = fs.readFileSync(path.join(root, 'src', 'screens', 'AccountSecurityScreen.js'), 'utf8');

for (const contract of [
  'sendSmsOtp',
  'verifySmsOtp',
  'shouldCreateUser: false',
  "type: 'sms'",
  'sendPhoneChangeOtp',
  'verifyPhoneChangeOtp',
  "type: 'phone_change'",
]) {
  assert.ok(auth.includes(contract), `Missing Android auth contract: ${contract}`);
}

for (const contract of [
  'Send SMS code',
  'Verify SMS code',
  'Phone verification',
  'Verify phone number',
]) {
  assert.ok(login.includes(contract) || security.includes(contract), `Missing Android UI contract: ${contract}`);
}

assert.ok(auth.includes(String.raw`const INTERNATIONAL_PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;`));
assert.ok(auth.includes(String.raw`const SMS_CODE_PATTERN = /^\d{6}$/;`));
assert.match(security, /phone_confirmed_at/);

console.log('PASS Android SMS login and phone verification source contracts');
