import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/fonts');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Format: [cssFamilyName, googleFontsQueryFamily]
const FONTS = [
  // Telugu (10)
  ['Noto Sans Telugu', 'Noto+Sans+Telugu:wght@400;700'],
  ['Ramabhadra', 'Ramabhadra'],
  ['Mandali', 'Mandali'],
  ['Ponnala', 'Ponnala'],
  ['Timmana', 'Timmana'],
  ['Suranna', 'Suranna'],
  ['Gurajada', 'Gurajada'],
  ['NTR', 'NTR'],
  ['Mallanna', 'Mallanna'],
  ['Tenali Ramakrishna', 'Tenali+Ramakrishna'],
  // Hindi / Marathi / Sanskrit - Devanagari (10)
  ['Noto Sans Devanagari', 'Noto+Sans+Devanagari:wght@400;700'],
  ['Hind', 'Hind:wght@400;700'],
  ['Baloo 2', 'Baloo+2:wght@500;700'],
  ['Khand', 'Khand:wght@500;700'],
  ['Rozha One', 'Rozha+One'],
  ['Teko', 'Teko:wght@500;700'],
  ['Yatra One', 'Yatra+One'],
  ['Kalam', 'Kalam:wght@400;700'],
  ['Tillana', 'Tillana:wght@500;700'],
  ['Mukta', 'Mukta:wght@400;700'],
  // Tamil (6)
  ['Noto Sans Tamil', 'Noto+Sans+Tamil:wght@400;700'],
  ['Catamaran', 'Catamaran:wght@500;700'],
  ['Hind Madurai', 'Hind+Madurai:wght@400;700'],
  ['Arima', 'Arima:wght@500;700'],
  ['Baloo Thambi 2', 'Baloo+Thambi+2:wght@500;700'],
  ['Kavivanar', 'Kavivanar'],
  // Kannada (4)
  ['Noto Sans Kannada', 'Noto+Sans+Kannada:wght@400;700'],
  ['Baloo Tamma 2', 'Baloo+Tamma+2:wght@500;700'],
  ['Hubballi', 'Hubballi'],
  ['Noto Serif Kannada', 'Noto+Serif+Kannada:wght@500;700'],
  // Malayalam (5)
  ['Noto Sans Malayalam', 'Noto+Sans+Malayalam:wght@400;700'],
  ['Manjari', 'Manjari:wght@400;700'],
  ['Chilanka', 'Chilanka'],
  ['Gayathri', 'Gayathri:wght@400;700'],
  ['Baloo Chettan 2', 'Baloo+Chettan+2:wght@500;700'],
  // Bengali (4)
  ['Noto Sans Bengali', 'Noto+Sans+Bengali:wght@400;700'],
  ['Hind Siliguri', 'Hind+Siliguri:wght@400;700'],
  ['Baloo Da 2', 'Baloo+Da+2:wght@500;700'],
  ['Galada', 'Galada'],
  // Gujarati (3)
  ['Noto Sans Gujarati', 'Noto+Sans+Gujarati:wght@400;700'],
  ['Hind Vadodara', 'Hind+Vadodara:wght@400;700'],
  ['Baloo Bhai 2', 'Baloo+Bhai+2:wght@500;700'],
  // Punjabi / Gurmukhi (2)
  ['Noto Sans Gurmukhi', 'Noto+Sans+Gurmukhi:wght@400;700'],
  ['Baloo Paaji 2', 'Baloo+Paaji+2:wght@500;700'],
  // Odia (1)
  ['Noto Sans Odia', 'Noto+Sans+Odia:wght@400;700'],
  // Urdu (1)
  ['Noto Nastaliq Urdu', 'Noto+Nastaliq+Urdu:wght@400;700'],
  // English Display / Viral (20)
  ['Poppins', 'Poppins:wght@500;700'],
  ['Montserrat', 'Montserrat:wght@600;800'],
  ['Bebas Neue', 'Bebas+Neue'],
  ['Oswald', 'Oswald:wght@500;700'],
  ['Anton', 'Anton'],
  ['Playfair Display', 'Playfair+Display:wght@600;800'],
  ['Cinzel', 'Cinzel:wght@600;800'],
  ['Pacifico', 'Pacifico'],
  ['Permanent Marker', 'Permanent+Marker'],
  ['Bangers', 'Bangers'],
  ['Orbitron', 'Orbitron:wght@500;700'],
  ['Luckiest Guy', 'Luckiest+Guy'],
  ['Lobster', 'Lobster'],
  ['Great Vibes', 'Great+Vibes'],
  ['Russo One', 'Russo+One'],
  ['Caveat', 'Caveat:wght@500;700'],
  ['Fredoka', 'Fredoka:wght@500;700'],
  ['Righteous', 'Righteous'],
  ['Black Ops One', 'Black+Ops+One'],
  ['Bungee', 'Bungee'],
];

// Use a plain User-Agent so Google Fonts returns single TTF URLs (great offline compatibility in Android WebView & Canvas).
const UA = 'Mozilla/5.0';

function safeSlug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function fetchFont(family, query) {
  const url = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${family}`);
  const css = await res.text();
  const blocks = css.split('@font-face').slice(1);
  const rules = [];
  let idx = 0;
  for (const b of blocks) {
    const wMatch = b.match(/font-weight:\s*(\d+)/);
    const weight = wMatch ? wMatch[1] : '400';
    const uMatch = b.match(/url\((https:\/\/[^)]+\.(?:ttf|otf|woff2))\)/);
    if (!uMatch) continue;
    const fontUrl = uMatch[1];
    const ext = fontUrl.endsWith('.woff2') ? 'woff2' : fontUrl.endsWith('.otf') ? 'otf' : 'ttf';
    const fileName = `${safeSlug(family)}-${weight}-${idx++}.${ext}`;
    const targetPath = path.join(OUT_DIR, fileName);
    const fres = await fetch(fontUrl);
    if (!fres.ok) continue;
    const buf = Buffer.from(await fres.arrayBuffer());
    fs.writeFileSync(targetPath, buf);
    const fmt = ext === 'woff2' ? 'woff2' : ext === 'otf' ? 'opentype' : 'truetype';
    rules.push(
      `@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n  src: url('./${fileName}') format('${fmt}');\n}`
    );
  }
  return rules;
}

async function main() {
  const allRules = [
    '/* Auto-generated offline fonts bundle for Mobile Cut Pro */',
    ':root { --mcp-fonts-ready: 1; }'
  ];
  let okCount = 0;
  let failCount = 0;
  // Fetch in small parallel batches of 6
  for (let i = 0; i < FONTS.length; i += 6) {
    const batch = FONTS.slice(i, i + 6);
    const results = await Promise.allSettled(batch.map(([fam, q]) => fetchFont(fam, q)));
    for (let j = 0; j < results.length; j++) {
      const r = results[j];
      if (r.status === 'fulfilled' && r.value.length > 0) {
        allRules.push(...r.value);
        okCount++;
      } else {
        failCount++;
        console.warn(`[fonts] skipped ${batch[j][0]}: ${r.reason?.message || 'no rules'}`);
      }
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, 'fonts.css'), allRules.join('\n\n') + '\n', 'utf8');
  console.log(`[fonts] Bundled ${okCount}/${FONTS.length} families (${failCount} skipped).`);
}

main().catch((err) => {
  console.error('[fonts] Non-fatal error:', err);
  if (!fs.existsSync(path.join(OUT_DIR, 'fonts.css'))) {
    fs.writeFileSync(path.join(OUT_DIR, 'fonts.css'), '/* fallback */\n', 'utf8');
  }
});
