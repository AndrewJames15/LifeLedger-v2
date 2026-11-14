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
console.log('PASS: Clean Green source syntax and static safety checks');
console.log('NOTE: UI layout, pull-to-refresh, RBAC and tap actions still require integration/device tests.');
