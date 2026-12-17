import fs from 'node:fs';
import path from 'node:path';

const PKG_PATH = 'android/app/src/main/java/com/dystoffline/mobilecutpro';
const MANIFEST_PATH = 'android/app/src/main/AndroidManifest.xml';
const GRADLE_PATH = 'android/app/build.gradle';

// Live App ID (switch when ready after testing): ca-app-pub-1635608292099840~2514062121
const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';

// 1. Copy native Java files
fs.mkdirSync(PKG_PATH, { recursive: true });
for (const file of ['MainActivity.java', 'GallerySaverPlugin.java', 'MobileCutAdsPlugin.java']) {
  fs.copyFileSync(path.join('native', file), path.join(PKG_PATH, file));
}
console.log('[android] Copied native Java plugins.');

// 2. Patch AndroidManifest.xml safely
let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');

const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.RECORD_AUDIO',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_AUDIO',
  '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
  '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />',
];

for (const p of permissions) {
  if (p.startsWith('<')) {
    const nameMatch = p.match(/android:name="([^"]+)"/)[1];
    if (!manifest.includes(nameMatch)) {
      manifest = manifest.replace('</manifest>', `    ${p}\n</manifest>`);
    }
  } else if (!manifest.includes(p)) {
    manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
  }
}

if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  const meta = `
        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="${ADMOB_APP_ID}" />
        <meta-data
            android:name="com.google.android.gms.ads.flag.OPTIMIZE_INITIALIZATION"
            android:value="true" />
        <meta-data
            android:name="com.google.android.gms.ads.flag.OPTIMIZE_AD_LOADING"
            android:value="true" />
`;
  manifest = manifest.replace('</application>', `${meta}    </application>`);
} else {
  manifest = manifest.replace(
    /android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value="[^"]*"/,
    `android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="${ADMOB_APP_ID}"`
  );
}

if (!manifest.includes('android:requestLegacyExternalStorage')) {
  manifest = manifest.replace(/<application\b/, '<application android:requestLegacyExternalStorage="true"');
}

manifest = manifest.replace(
  /<activity([^>]*android:name="\.MainActivity"[^>]*)>/,
  (m, attrs) => attrs.includes('android:screenOrientation') ? m : `<activity${attrs} android:screenOrientation="portrait">`
);

fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
console.log('[android] Patched AndroidManifest.xml with App ID:', ADMOB_APP_ID);

// 3. Patch android/app/build.gradle
let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
if (!gradle.includes('play-services-ads')) {
  gradle = gradle.replace(
    /dependencies\s*\{/,
    `dependencies {\n    implementation 'com.google.android.gms:play-services-ads:23.3.0'\n`
  );
}
if (!gradle.includes('multiDexEnabled')) {
  gradle = gradle.replace(
    /defaultConfig\s*\{/,
    `defaultConfig {\n        multiDexEnabled true\n`
  );
}
fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
console.log('[android] Patched android/app/build.gradle.');

// 4. Custom Yellow + Obsidian vector launcher icon (no external PNG tools needed!)
const resDir = 'android/app/src/main/res';
const bgPath = path.join(resDir, 'values/ic_launcher_background.xml');
fs.mkdirSync(path.dirname(bgPath), { recursive: true });
fs.writeFileSync(bgPath, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0D0D0F</color>
</resources>
`, 'utf8');

const fgPath = path.join(resDir, 'drawable/ic_launcher_foreground.xml');
fs.mkdirSync(path.dirname(fgPath), { recursive: true });
fs.writeFileSync(fgPath, `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#FFD600"
        android:pathData="M34,26 L74,26 A8,8 0 0,1 82,34 L82,74 A8,8 0 0,1 74,82 L34,82 A8,8 0 0,1 26,74 L26,34 A8,8 0 0,1 34,26 Z" />
    <path
        android:fillColor="#0D0D0F"
        android:pathData="M45,39 L70,54 L45,69 Z" />
    <path
        android:fillColor="#0D0D0F"
        android:pathData="M32,42 L38,42 L38,48 L32,48 Z M32,51 L38,51 L38,57 L32,57 Z M32,60 L38,60 L38,66 L32,66 Z" />
</vector>
`, 'utf8');

// Ensure styles.xml uses dark status bar and obsidian background
const stylesPath = path.join(resDir, 'values/styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:statusBarColor')) {
    styles = styles.replace(
      '</style>',
      '        <item name="android:statusBarColor">#0D0D0F</item>\n        <item name="android:navigationBarColor">#0D0D0F</item>\n        <item name="android:windowBackground">#0D0D0F</item>\n    </style>'
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }
}
console.log('[android] Applied Mobile Cut Pro Yellow/Obsidian launcher icon & theme colors.');
