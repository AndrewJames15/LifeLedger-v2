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
for(const f of ['App.js','index.js']){
 const src=fs.readFileSync(path.join(root,f),'utf8');
 const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 for(const d of sf.parseDiagnostics)failures.push(f+': '+ts.flattenDiagnosticMessageText(d.messageText,' '));checked++;
}
// App.js loads this default export after validating the staging configuration.
const appEntry=path.join(root,'src','v2','app','FullV2App.js');
const residentScreens=['src/v2/screens/ResidentHome.js','src/hoa/ResidentApprovalStatusScreen.js'];
const program=ts.createProgram([appEntry,...residentScreens.map(screen=>path.join(root,screen))],{
 allowJs:true,checkJs:true,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022,noResolve:true,types:[],
});
const entrySource=program.getSourceFile(appEntry);
const checker=program.getTypeChecker();
const entryModule=entrySource&&checker.getSymbolAtLocation(entrySource);
if(!entryModule||!checker.getExportsOfModule(entryModule).some(symbol=>symbol.getName()==='default')){
 failures.push('src/v2/app/FullV2App.js: Missing default export required by App.js.');
}
// Catch missing bindings in resident routes, even when the JSX parses.
for(const screen of residentScreens){
 const residentSource=program.getSourceFile(path.join(root,screen));
 if(!residentSource)continue;
 for(const diagnostic of program.getSemanticDiagnostics(residentSource)){
  if(diagnostic.code===2304||diagnostic.code===2552){
   failures.push(`${screen}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText,' ')}`);
  }
 }
}
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log(`[LifeLedger v2] ${checked} JS/JSX files: syntax and relative imports PASS.`);
