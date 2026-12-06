/** Enable Android BuildConfig for libraries that declare or reference custom fields. */
const fs = require('fs');
const path = require('path');

const libraries = [
  ['WatermelonDB', '@nozbe/watermelondb/native/android/build.gradle'],
  ['react-native-maps', 'react-native-maps/android/build.gradle'],
];

for (const [library, relativePath] of libraries) {
  const file = path.join(__dirname, '..', 'node_modules', relativePath);
  if (!fs.existsSync(file)) {
    console.log('[LifeLedger v2] ' + library + ' Android Gradle file not installed yet.');
    continue;
  }

  const source = fs.readFileSync(file, 'utf8');
  if (/buildFeatures\s*\{[^}]*buildConfig\s+(?:true|=\s*true)/s.test(source)) {
    console.log('[LifeLedger v2] ' + library + ' BuildConfig already enabled.');
    continue;
  }

  const declarations = [...source.matchAll(/\bandroid\s*\{/g)];
  if (declarations.length !== 1) {
    throw new Error(library + ' Android Gradle file must have one android block.');
  }

  const [androidBlock] = declarations;
  const insertAt = androidBlock.index + androidBlock[0].length;
  const patched = source.slice(0, insertAt) + '\n    buildFeatures { buildConfig true }\n' + source.slice(insertAt);
  fs.writeFileSync(file, patched);
  console.log('[LifeLedger v2] Enabled ' + library + ' Android BuildConfig.');
}
