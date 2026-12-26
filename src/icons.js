/* Piktogramme, 24×24, weiß auf farbigem Grund. s = Linien, f = Flächen */
(function (LW) {
'use strict';
const s = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`, f = d => `<path d="${d}" fill="#fff" fill-rule="evenodd"/>`;
const INK = '#14171a', BLUE = '#0a5cb8', RED = '#c8202f', GREEN = '#2f7d3b', BROWN = '#7a4f2a';
LW.ICONS = {
  lift: ['Aufzug', BLUE, f('M12 3.6l4.6 6.2H7.4zM12 20.4l4.6-6.2H7.4z')],
  access: ['Barrierefrei', BLUE, '<circle cx="10.4" cy="4.9" r="1.9" fill="#fff"/>' + s('M10.6 8.6v5.6h4.8l2.4 5M10.8 11h4') + s('M8 12.2a4.4 4.4 0 1 0 6 5.6')],
  train: ['Fernbahnhof', INK, f('M8 3.5h8a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 15V6A2.5 2.5 0 0 1 8 3.500zM7.800 6v4.600h8.400V6zM8.800 13a1.200 1.200 0 1 0 .01 0zM15.200 13a1.200 1.200 0 1 0 .01 0z') + s('M8.500 18.500L6.800 21M15.500 18.500l1.700 2.500')],
  bus: ['Busbahnhof', INK, f('M5.500 4.500h13A1.500 1.500 0 0 1 20 6v10.500H4V6a1.500 1.500 0 0 1 1.500-1.500zM6 7v4.500h5V7zM13 7v4.500h5V7z') + '<circle cx="8" cy="17.500" r="2.100" fill="#fff"/><circle cx="16" cy="17.500" r="2.100" fill="#fff"/>'],
  plane: ['Flughafen', BLUE, f('M12 2.600c.9 0 1.500 1.100 1.500 2.400v4.200l7.300 4.500v2l-7.300-2.200v3.900l2.200 1.700v1.600L12 19.700l-3.700 1v-1.600l2.200-1.700v-3.900l-7.300 2.200v-2l7.300-4.500V5c0-1.300.6-2.400 1.500-2.400z')],
  ferry: ['Hafen / Fähre', BLUE, f('M4 12.500h16l-2.400 4.700H6.400zM7.500 7.500h8v3.700h-8zM10 4h3v2.500h-3z') + s('M3.500 20c1.400-1.200 2.800-1.200 4.200 0s2.800 1.200 4.300 0 2.800-1.200 4.200 0 2.900 1.200 4.300 0')],
  park: ['Parkplatz', BLUE, '<path d="M9 19.500V5h4.200a4.300 4.300 0 0 1 0 8.600H9" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'],
  bike: ['Fahrrad', GREEN, '<circle cx="6.500" cy="15.500" r="3.600" fill="none" stroke="#fff" stroke-width="1.800"/><circle cx="17.500" cy="15.500" r="3.600" fill="none" stroke="#fff" stroke-width="1.800"/>' + '<path d="M6.500 15.500L9.500 9h6l-3.800 6.500h-5.200M9.500 9l2.200 6.500M17.500 15.500L14.800 6.800h2.400M8 8.400h3" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>'],
  hospital: ['Krankenhaus', RED, f('M9.400 4h5.200v5.400H20v5.200h-5.400V20H9.400v-5.400H4V9.400h5.400z')],
  info: ['Information', BLUE, '<circle cx="12" cy="6" r="1.900" fill="#fff"/><path d="M12 10.500V19" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/>'],
  tree: ['Park', GREEN, f('M12 3a5 5 0 0 1 4.700 6.600A4.200 4.200 0 0 1 15 17.600h-1.800V21h-2.400v-3.400H9A4.200 4.200 0 0 1 7.300 9.600 5 5 0 0 1 12 3z')],
  beach: ['Strandbad', BLUE, '<circle cx="12" cy="8.200" r="3.900" fill="#fff"/>' + s('M3.500 15.500c1.400-1.200 2.800-1.200 4.200 0s2.800 1.200 4.300 0 2.800-1.200 4.200 0 2.900 1.200 4.300 0M3.500 19.800c1.400-1.200 2.800-1.200 4.200 0s2.800 1.200 4.300 0 2.800-1.200 4.200 0 2.900 1.200 4.300 0')],
  castle: ['Burg / Schloss', BROWN, f('M4 5h2.700v2.200h2.200V5h2v2.200h2.200V5h2v2.200h2.200V5H20v15h-5.500v-3.500a2.500 2.500 0 0 0-5 0V20H4z')],
  museum: ['Museum', BROWN, f('M12 3.500l8.500 4.600v1.700h-17V8.100zM5.500 11h2.400v6H5.500zM10.800 11h2.400v6h-2.400zM16.100 11h2.400v6h-2.400zM3.500 18h17v2.300h-17z')],
  uni: ['Universität', BROWN, f('M12 4.500L22 9.300l-10 4.800L2 9.300zM6.500 12.900l5.500 2.700 5.500-2.700v3.700c-1.500 1.500-3.400 2.200-5.500 2.200s-4-.7-5.500-2.200z') + s('M20.200 10.300v5')],
  stadium: ['Stadion', GREEN, '<ellipse cx="12" cy="12" rx="8.800" ry="6.400" fill="none" stroke="#fff" stroke-width="2.200"/><ellipse cx="12" cy="12" rx="4.300" ry="2.500" fill="#fff"/>'],
  shop: ['Einkaufen', INK, f('M5 8.500h14l1 11.500H4z') + s('M8.500 11V7.500a3.500 3.500 0 0 1 7 0V11')],
  theatre: ['Theater', BROWN, f('M5 4.500c4.500 1.600 9.500 1.600 14 0V12c0 4.500-3 7.300-7 8.500-4-1.200-7-4-7-8.500zM9 8.300a1.500 1.500 0 1 0 .01 0zM15 8.300a1.500 1.500 0 1 0 .01 0zM8.500 13.300c1 2 2.100 2.900 3.500 2.900s2.500-.9 3.500-2.900z')]
};
// Eigenes Symbol: g enthält Form, Farben und den gereinigten Inhalt
const own = g => {
  const c = g.shape === 'none' ? '' : g.shape === 'circle' ? `<circle cx="12" cy="12" r="12" fill="${g.bg}"/>` : g.shape === 'plate' ? `<rect x=".8" y=".8" width="22.4" height="22.4" rx="4" fill="${g.fg}"/><rect x="2" y="2" width="20" height="20" rx="3" fill="${g.bg}"/>` : `<rect width="24" height="24" rx="4.500" fill="${g.bg}"/>`, S = 24 - 2 * g.pad, rot = g.rot ? ` rotate(${g.rot} 12 12)` : '';
  if (g.text) { const w = LW.measure(g.text, 100, true, 'Barlow') || 60, f = Math.min(S * 1.05, S / w * 100); return `${c}<text x="12" y="${(12 + f * 0.355).toFixed(2)}" font-family="Barlow, Arial, sans-serif" font-size="${f.toFixed(2)}" font-weight="700" text-anchor="middle" fill="${g.fg}"${g.rot ? ` transform="rotate(${g.rot} 12 12)"` : ''}>${LW.esc(g.text)}</text>`; }
  if (!g.inner) return c; const [vx, vy, vw, vh] = g.vb, k = S / Math.max(vw, vh), body = g.sw === 1 ? g.inner : g.inner.replace(/stroke-width="([\d.]+)"/g, (_, v) => `stroke-width="${+(v * g.sw).toFixed(3)}"`);
  const col = body.replace(/currentColor/g, g.fg); // manche Programme kennen currentColor in Bilddateien nicht
  return `${c}<g transform="translate(12 12)${rot ? ` rotate(${g.rot})` : ''} scale(${k.toFixed(5)}) translate(${(-vx - vw / 2).toFixed(3)} ${(-vy - vh / 2).toFixed(3)})" fill="${g.keep ? '#000000' : g.fg}">${col}</g>`;
};
LW.glyphOf = k => (typeof k === 'string' && k[0] === 'x' && /^x\d/.test(k) ? (LW.cur?.glyphs || []).find(g => g.id === k) : null);
LW.iconName = k => LW.glyphOf(k)?.name || LW.ICONS[k]?.[0] || 'Symbol';
LW.icon = (kind, x, y, size) => { const g = typeof kind === 'object' ? kind : LW.glyphOf(kind); if (g) return `<g transform="translate(${(x - size / 2).toFixed(2)} ${(y - size / 2).toFixed(2)}) scale(${(size / 24).toFixed(4)})">${own(g)}</g>`; const i = LW.ICONS[kind] || LW.ICONS.info; return `<g transform="translate(${(x - size / 2).toFixed(2)} ${(y - size / 2).toFixed(2)}) scale(${(size / 24).toFixed(4)})"><rect width="24" height="24" rx="4.500" fill="${i[1]}"/>${i[2]}</g>`; };
})(window.LW);
