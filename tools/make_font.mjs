// Convertit Cinzel (OFL) en police « typeface » three.js, réduite aux glyphes utiles.
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';

const buf = readFileSync('node_modules/@fontsource/cinzel/files/cinzel-latin-900-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ0123456789 !?\'’.,:;-+×/→…«»#()';
const r = (v) => Math.round(v);
const glyphs = {};
for (const ch of chars) {
  const g = font.charToGlyph(ch);
  if (!g || g.index === 0 && ch !== ' ') { console.warn('absent :', ch); continue; }
  let o = '';
  for (const c of g.path.commands) {
    if (c.type === 'M') o += `m ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'L') o += `l ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'Q') o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    else if (c.type === 'C') o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  const bb = g.getBoundingBox();
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(bb.x1), x_max: r(bb.x2), o };
}
const out = {
  glyphs, familyName: 'Cinzel', ascender: font.ascender, descender: font.descender,
  underlinePosition: -100, underlineThickness: 50,
  boundingBox: { yMin: font.tables.head.yMin, xMin: font.tables.head.xMin, yMax: font.tables.head.yMax, xMax: font.tables.head.xMax },
  resolution: font.unitsPerEm, original_font_information: { license: 'SIL Open Font License 1.1 — Cinzel, Natanael Gama' },
  cssFontWeight: 'bold', cssFontStyle: 'normal',
};
writeFileSync('src/cinzel.typeface.json', JSON.stringify(out));
console.log('glyphes :', Object.keys(glyphs).length, 'taille', JSON.stringify(out).length, 'unitsPerEm', font.unitsPerEm, 'outlines', font.outlinesFormat);
