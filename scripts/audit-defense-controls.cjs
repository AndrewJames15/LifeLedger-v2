/**
 * Read-only defense audit: route targets and UI control handlers.
 * Run: node scripts/audit-defense-controls.cjs
 *
 * Static evidence only. This cannot prove live Supabase, admin-side updates,
 * role access, navigation at runtime or device button behavior.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const srcRoot = path.join(root, 'src');
const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, {withFileTypes:true})) {
    if (ent.name === 'node_modules' || ent.name === '.git') continue;
    const p = path.join(dir,ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(jsx?|tsx?)$/.test(ent.name)) files.push(p);
  }
}
walk(srcRoot);
const parseFailures = [];
const screens = new Set();
const controls = [];
const navigationCalls = [];
const relative = p => path.relative(root,p).replace(/\\/g,'/');
function attr(node, name) {
  if (!node?.attributes?.properties) return;
  return node.attributes.properties.find(x =>
    ts.isJsxAttribute(x) && x.name.text === name);
}
function literal(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isJsxAttribute(node)) return literal(node.initializer);
  if (ts.isJsxExpression(node)) return literal(node.expression);
  return null;
}
function addDeclaredRoutes(source, file) {
  // React Navigation screens, including nested Tab and Stack navigators.
  const routeRegex = /<(?:Stack|Tab|AuthStack)\.Screen\s+name=['"]([^'"]+)['"]/g;
  for (const m of source.matchAll(routeRegex)) {
    screens.add(m[1]);
  }
  // DETAIL/route registry arrays: ['Money', Component, 'Title'], etc.
  if (relative(file).includes('/navigation/')) {
    for (const m of source.matchAll(/\[\s*['"]([A-Za-z][A-Za-z\d]*)['"]\s*,\s*[A-Za-z_$][A-Za-z\d_$]*\s*,\s*['"][^'"]+['"]\s*\]/g)) {
      screens.add(m[1]);
    }
  }
}
for(const file of files) {
  const source = fs.readFileSync(file,'utf8');
  addDeclaredRoutes(source,file);
  const sf = ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,
    file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.JSX);
  for(const e of sf.parseDiagnostics)parseFailures.push(relative(file)+': '+ts.flattenDiagnosticMessageText(e.messageText,' '));
  function visit(node) {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
      const tag = node.tagName.getText(sf).split('.').pop();
      if (['Button','Pressable','TouchableOpacity','TouchableHighlight','TouchableWithoutFeedback',
        'CleanButton','CleanIconButton','Choice','QuickActionTile'].includes(tag)) {
        const p = attr(node,'onPress') || attr(node,'onClick') || attr(node,'onLongPress');
        const disabled = attr(node,'disabled');
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line+1;
        const title = literal(attr(node,'title')) || literal(attr(node,'accessibilityLabel')) || tag;
        const candidate = {file:relative(file),line:pos,tag,title,
          hasHandler:!!p,disabled:!!disabled};
        controls.push(candidate);
      }
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
      && ['navigate','push','replace'].includes(node.expression.name.text)
      && /^(?:navigation|nav|rootNavigation)$/.test(node.expression.expression.getText(sf))
      && node.arguments.length) {
      const first = node.arguments[0];
      if (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) {
        navigationCalls.push({file:relative(file),line:sf.getLineAndCharacterOfPosition(node.getStart(sf)).line+1,
          target:first.text,method:node.expression.name.text});
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(sf);
}
const missingHandlers = controls.filter(c=>!c.hasHandler && !c.disabled);
const routesToReview = navigationCalls.filter(n=>!screens.has(n.target));

// Catch route names passed through shortcut arrays/objects. These do not appear
// as literal navigation.navigate('X') calls and could otherwise be missed.
const dynamicTargets = [];
for (const [file, source] of files.map(f => [relative(f), fs.readFileSync(f,'utf8')])) {
  const isActiveShortcutScreen = /^(src\/v2\/screens\/(?:FinanceHub|PersonalHome|ResidentHome)\.js)$/.test(file);
  if (!isActiveShortcutScreen) continue;
  for (const m of source.matchAll(/\broute\s*:\s*['"]([A-Za-z][A-Za-z0-9]*)['"]/g)) {
    dynamicTargets.push({file, target:m[1], kind:'object shortcut'});
  }
  if (file.endsWith('/PersonalHome.js')) {
    const tasks = source.match(/const TASKS\s*=\s*\[([\s\S]*?)\];/);
    if (tasks) for (const m of tasks[1].matchAll(/\[\s*['"][^'"]+['"]\s*,\s*['"][^'"]+['"]\s*,\s*['"]([A-Za-z][A-Za-z0-9]*)['"]\s*\]/g)) {
      dynamicTargets.push({file, target:m[1], kind:'quick action'});
    }
  }
}
const dynamicMissing = dynamicTargets.filter(t => !screens.has(t.target));

console.log('LifeLedger Defense Readiness — READ-ONLY source audit');
console.log('Scanned '+files.length+' source files; '+controls.length+' touch controls; '+navigationCalls.length+' literal navigation calls.');
console.log('Registered route candidates: '+[...screens].sort().join(', '));
console.log('\nControls with no direct press/long-press handler and no disabled prop ('+missingHandlers.length+'):');
for(const c of missingHandlers.slice(0,80))console.log('  REVIEW '+c.file+':'+c.line+' '+c.tag+' '+c.title);
if(missingHandlers.length>80)console.log('  ... '+(missingHandlers.length-80)+' more');
console.log('\nLiteral navigation targets not found in scanned registration patterns ('+routesToReview.length+'):');
for(const n of routesToReview)console.log('  REVIEW '+n.file+':'+n.line+' '+n.method+'(\''+n.target+'\')');
console.log('\nPotentially missing dynamic shortcut destinations ('+dynamicMissing.length+'):');
for (const d of dynamicMissing) console.log('  REVIEW '+d.file+' '+d.kind+' → '+d.target);
console.log('\nWARNING: A missing route may make a button fail at runtime; verify the active navigator.');
console.log('LIMITATION: JSX HOCs, nested navigators, dynamic targets, manually registered routes and conditional rendering require human review.');
console.log('LIVE TESTS REQUIRED: authenticated Resident, Field Staff, and HOA Admin workflows on a shared staging Supabase project.');
if(parseFailures.length) {
  console.error('\nSYNTAX ERRORS:\n'+parseFailures.join('\n'));
  process.exitCode=1;
} else {
  console.log('\nPASS: Parsed source without syntax errors (NOT a functional pass).');
}
