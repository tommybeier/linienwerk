// erzeugt src/fonts.js: Schriften eingebettet, damit Programm und Exporte offline gleich aussehen
import fs from 'fs';
const out = [];
for (const [fam, id] of [['Barlow', 'barlow'], ['Overpass', 'overpass']]) for (const w of [500, 700]) for (const sub of ['latin-ext', 'latin']) {
  const b = fs.readFileSync(`node_modules/@fontsource/${id}/files/${id}-${sub}-${w}-normal.woff2`).toString('base64');
  const css = fs.readFileSync(`node_modules/@fontsource/${id}/${w}.css`, 'utf8');
  const blk = css.split('@font-face').find(x => x.includes(`${id}-${sub}-${w}-normal.woff2`));
  out.push({ fam, w, range: blk.match(/unicode-range:\s*([^;]+);/)[1], b });
}
fs.writeFileSync('src/fonts.js', '/* automatisch erzeugt: npm run fonts – Barlow und Overpass, SIL Open Font License */\nwindow.LW_FONTS=' + JSON.stringify(out) + ';\n');
console.log(out.length, fs.statSync('src/fonts.js').size);
