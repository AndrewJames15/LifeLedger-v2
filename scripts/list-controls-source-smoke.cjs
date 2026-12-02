/** Read-only source contract check for Android shared list controls. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const controls = fs.readFileSync(path.join(root, 'src', 'v2', 'components', 'ListControls.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'src', 'v2', 'components', 'index.js'), 'utf8');

for (const contract of [
  'applyListControls',
  'useListControls',
  'ListToolbar',
  'ResultsSummary',
  'accessibilityRole',
  'Clear filters',
]) {
  assert.ok(controls.includes(contract), `Missing Android list-control contract: ${contract}`);
}

assert.match(index, /ListToolbar/);
assert.match(index, /useListControls/);
assert.match(controls, /searchFields/);
assert.match(controls, /sortDirection/);
assert.match(controls, /filters/);

console.log('PASS Android shared list controls source contracts');
