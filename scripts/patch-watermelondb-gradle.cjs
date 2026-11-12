/** Expo 58 Android-only compatibility shim for WatermelonDB 0.28.
 * Reapplied after npm install; never modifies app business code or SQL. */
const fs = require('fs');
const path = require('path');
const file=path.join(__dirname,'..','node_modules','@nozbe','watermelondb','native','android','build.gradle');
if (!fs.existsSync(file)) {console.log('[LifeLedger v2] WatermelonDB Android Gradle file not installed yet.');process.exit(0);}
let source=fs.readFileSync(file,'utf8');
if(/buildFeatures\s*\{[^}]*buildConfig\s+(?:true|=\s*true)/s.test(source)){
 console.log('[LifeLedger v2] WatermelonDB BuildConfig already enabled.');process.exit(0);
}
const start=/\bandroid\s*\{/g;
const found=[...source.matchAll(start)];
if(found.length!==1){console.error('[LifeLedger v2] Android build.gradle structure differs; refusing automatic modification.');process.exit(1);}
const m=found[0];
source=source.slice(0,m.index+m[0].length)+'\n    buildFeatures { buildConfig true }\n'+source.slice(m.index+m[0].length);
fs.writeFileSync(file,source);
console.log('[LifeLedger v2] Enabled WatermelonDB Android BuildConfig for debug build.');
