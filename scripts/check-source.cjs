/** Local syntax and import checks; does not contact backend or modify files. */
const fs=require('fs'),path=require('path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const failures=[];const sources=[];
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
 sources.push(f);
}}
walk(path.join(root,'src'));
for(const f of ['App.js','index.js']){
 const src=fs.readFileSync(path.join(root,f),'utf8');
 const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 for(const d of sf.parseDiagnostics)failures.push(f+': '+ts.flattenDiagnosticMessageText(d.messageText,' '));
 sources.push(path.join(root,f));
}
// App.js loads this default export after validating the staging configuration.
const appEntry=path.join(root,'src','v2','app','FullV2App.js');
const residentScreens=new Set(['src/v2/screens/ResidentHome.js','src/hoa/ResidentApprovalStatusScreen.js']);
const program=ts.createProgram(sources,{
 allowJs:true,checkJs:true,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022,noResolve:true,types:[],
});
const entrySource=program.getSourceFile(appEntry);
const checker=program.getTypeChecker();
const entryModule=entrySource&&checker.getSymbolAtLocation(entrySource);
if(!entryModule||!checker.getExportsOfModule(entryModule).some(symbol=>symbol.getName()==='default')){
 failures.push('src/v2/app/FullV2App.js: Missing default export required by App.js.');
}
// A missing local export can bundle successfully and fail when React renders it.
const missingExportCodes=new Set([2305,2459,2614,2724]);
for(const file of sources){
 const source=program.getSourceFile(file);
 const relative=path.relative(root,file).split(path.sep).join('/');
 for(const diagnostic of program.getSemanticDiagnostics(source)){
  const missingBinding=residentScreens.has(relative)&&(diagnostic.code===2304||diagnostic.code===2552);
  if(missingBinding||missingExportCodes.has(diagnostic.code)){
   const {line}=source.getLineAndCharacterOfPosition(diagnostic.start);
   failures.push(`${relative}:${line+1}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText,' ')}`);
  }
 }
}
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log(`[LifeLedger v2] ${sources.length} JS/JSX files: syntax, relative imports and exports PASS.`);
