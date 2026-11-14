/**
 * Phase 02 source-level gate. Run with:
 *   node scripts/verify-clean-green.cjs
 *
 * This validates syntax and architecture; device interaction and visual QA
 * are separate acceptance requirements.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const tokenPath = path.join(root, 'src/v2/design/cleanGreenDesign.js');
const uiPath = path.join(root, 'src/v2/components/CleanGreenUI.js');

function parse(file) {
  const content = fs.readFileSync(file, 'utf8');
  const result = ts.transpileModule(content, {
    fileName: file.replace(/\.js$/, '.jsx'),
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      allowJs: true,
    },
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0,
    errors.map(e => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n'));
  assert.ok(result.outputText.length > 0, 'Expected transpiled source');
  return content;
}

const tokens = parse(tokenPath);
const ui = parse(uiPath);
assert.match(tokens, /getAdminMobileDesign/, 'Must derive colors from existing Admin tokens');
for (const name of [
  'CleanButton', 'CleanIconButton', 'CleanCard', 'CleanListRow',
  'CleanStatusChip', 'CleanConfirmationDialog',
]) {
  assert.match(ui, new RegExp('export function ' + name + '\\b'), name + ' missing');
}
assert.match(ui, /minHeight:\s*CLEAN_GREEN\.size\.touch/, '44dp control target missing');
assert.match(ui, /confirmationHandled/, 'Danger confirmation safeguard missing');
assert.doesNotMatch(ui, /supabase|fetch\s*\(|\.rpc\s*\(|AsyncStorage|SecureStore/i,
  'Presentation components must not access backend or persistent data');
const refreshHook = parse(path.join(root, 'src/v2/hooks/useManagedRefresh.js'));
const hoaScreens = parse(path.join(root, 'src/hoa/HOAScreens.js'));
assert.match(refreshHook, /RefreshControl/, 'RefreshControl missing');
assert.match(refreshHook, /AppState\.addEventListener/, 'Foreground refresh missing');
assert.match(refreshHook, /useIsFocused/, 'Focused-screen refresh guard missing');
assert.match(refreshHook, /minHeight:\s*44/, 'Retry touch target missing');
assert.equal((hoaScreens.match(/refreshControl=\{/g) || []).length, 2,
  'Resident and Guard ScrollViews both require pull-to-refresh');
for (const label of [
  'Refresh HOA services', 'Refresh gate records',
  'Refresh delivery passes', 'Refresh delivery gate status',
]) {
  assert.ok(!hoaScreens.includes('title="' + label + '"'), 'Reload button remains: ' + label);
}
assert.match(hoaScreens, /refreshSignal=\{refreshSignal\}/, 'Nested delivery refresh missing');
console.log('PASS: Clean Green source syntax and static safety checks');
console.log('PASS: HOA Resident/Guard source-level refresh migration checks');
const notificationInbox = parse(path.join(root, 'src/v2/components/HOANotificationInbox.js'));
for (const label of ['Today', 'Yesterday', 'Earlier', 'Urgent', 'Reports', 'Payments', 'Announcements', 'Mark All as Read']) {
  assert.ok(notificationInbox.includes(label), 'Notifications UI label missing: ' + label);
}
assert.ok(notificationInbox.includes("Asia/Manila"), 'Manila timezone missing');
assert.match(notificationInbox, /accessibilityRole="button"/, 'Accessible notification rows missing');
assert.match(hoaScreens, /HOANotificationInbox/, 'Notifications component not integrated');
assert.match(hoaScreens, /hoa_mark_notification_read/, 'Existing authorized read RPC missing');
assert.doesNotMatch(notificationInbox, /supabase|AsyncStorage|SecureStore/i,
  'Notification presentation must not access backend or stored credentials');
console.log('PASS: Notifications source syntax and presentation contract checks');
const homeSource = parse(path.join(root, 'src/v2/screens/ResidentHome.js'));
const screenSource = parse(path.join(root, 'src/v2/components/Screen.js'));
const tabSource = parse(path.join(root, 'src/v2/navigation/V2TabBar.js'));
const shortcutSource = parse(path.join(root, 'src/v2/components/CompactQuickActions.js'));
assert.match(homeSource, /useManagedRefresh/, 'Resident Home missing managed refresh');
assert.match(homeSource, /CompactQuickActions/, 'Resident Home missing compact quick actions');
assert.ok(homeSource.includes("'Report Tracking'"), 'Local Report Tracking shortcut was lost');
assert.ok(homeSource.includes("navigation.navigate('Reports')"), 'Local Reports destination was lost');
assert.ok(homeSource.includes('HOA summary unavailable:'), 'Dashboard error recovery was lost');
assert.doesNotMatch(homeSource, /<EmptyStatetitle/, 'Broken JSX empty-state tag');
assert.match(homeSource, /Updated Just Now/, 'Resident Home update timestamp missing');
assert.ok(screenSource.includes('refreshControl={refreshControl}'), 'Shared Screen must attach refresh control');
assert.match(tabSource, /minHeight:56/, 'Bottom tab targets should remain accessible');
assert.ok(tabSource.includes('numberOfLines={2}'), 'Bottom tab labels must support longer text');
assert.match(shortcutSource, /minHeight:76/, 'Quick action touch targets too small');
assert.ok(homeSource.includes("supabase.from('hoa_charges')"), 'Existing HOA data read missing');
console.log('PASS: Resident Home and navigation source contracts');
const recordRow = parse(path.join(root, 'src/v2/components/CompactRecordRow.js'));
assert.match(recordRow, /export function CompactRecordRow/, 'Compact record component missing');
assert.match(recordRow, /fontSize:16/, 'Record title should be 16sp');
assert.match(recordRow, /fontSize:14/, 'Record secondary text should be at least 14sp');
assert.doesNotMatch(recordRow, /supabase|AsyncStorage|SecureStore/i,
  'Record row must remain presentational');
for (const label of [
  'No verified receipts yet.', 'No facility reservations submitted yet.',
  'No previous requests.',
]) assert.ok(hoaScreens.includes(label), 'Existing record empty state missing: ' + label);
assert.ok((hoaScreens.match(/<CompactRecordRow/g) || []).length >= 3,
  'Receipt, booking and document lists must use compact record rows');
for (const action of [
  'Share receipt reference','Cancel reservation','Open / Download issued PDF:',
  'Resubmit for review','Attach supporting file',
]) assert.ok(hoaScreens.includes(action), 'Existing record action missing: ' + action);
console.log('PASS: Phase 06 compact record source contracts');
assert.equal((hoaScreens.match(/<CompactRecordRow\\b/g) || []).length,
  (hoaScreens.match(/<\\/CompactRecordRow>/g) || []).length,
  'Record row JSX tags must be balanced');
for (const [label,action] of [
  ['Service evidence', 'Add issue photo / PDF evidence'],
  ['Vehicle proof', 'Upload vehicle proof (PDF / photo)'],
  ['Vehicle resubmission', 'Resubmit corrected application'],
  ['Visitor QR revoke', 'Revoke this visitor QR'],
  ['Guard vehicle checkout', 'Record vehicle EXIT'],
  ['Guard visitor checkout', 'Record visitor EXIT'],
  ['Guard truck checkout', 'Record truck exit'],
]) assert.ok(hoaScreens.includes(action), label + ' action missing after list redesign');
assert.ok((hoaScreens.match(/<CompactRecordRow\\b/g) || []).length >= 9,
  'Expected receipt, booking, document, report, vehicle, visitor and guard rows');
console.log('PASS: Phase 06 expanded records and gate-action source contracts');
console.log('NOTE: UI layout, pull-to-refresh, RBAC and tap actions still require integration/device tests.');
