/** Local syntax and import checks; does not contact backend or modify files. */
const fs=require('fs'),path=require('path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const failures=[];let checked=0;
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
 const f=path.join(dir,ent.name);
 if(ent.isDirectory()){if(['node_modules','android','ios','.git'].includes(ent.name))continue;walk(f);continue;}
 if(!/\.[cm]?jsx?$/.test(ent.name))continue;
 const source=fs.readFileSync(f,'utf8');
 const sf=ts.createSourceFile(f,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 for(const d of sf.parseDiagnostics)failures.push(`${path.relative(root,f)}: ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`);
 for(const m of source.matchAll(/(?:\bfrom\s*|\brequire\s*\()\s*['"](\.[^'"]+)['"]/g)){
  const base=path.resolve(path.dirname(f),m[1]);
  if(![base,base+'.js',base+'.jsx',path.join(base,'index.js')].some(x=>fs.existsSync(x))) failures.push(`Missing import: ${path.relative(root,f)} → ${m[1]}`);
 }
 checked++;
}}
walk(path.join(root,'src'));
for(const f of ['App.js','LegacyApp.js','index.js']){
 const src=fs.readFileSync(path.join(root,f),'utf8');
 const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 for(const d of sf.parseDiagnostics)failures.push(f+': '+ts.flattenDiagnosticMessageText(d.messageText,' '));checked++;
}
// App.js loads this default export after validating the staging configuration.
const appEntry=path.join(root,'src','v2','app','FullV2App.js');
const program=ts.createProgram([appEntry],{allowJs:true,noResolve:true,noLib:true});
const entrySource=program.getSourceFile(appEntry);
const checker=program.getTypeChecker();
const entryModule=entrySource&&checker.getSymbolAtLocation(entrySource);
if(!entryModule||!checker.getExportsOfModule(entryModule).some(symbol=>symbol.getName()==='default')){
 failures.push('src/v2/app/FullV2App.js: Missing default export required by App.js.');
}
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log(`[LifeLedger v2] ${checked} JS/JSX files: syntax and relative imports PASS.`);
