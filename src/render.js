/* Linienwerk – Zeichnen als SVG-Text (Bildschirm und Export nutzen denselben Weg) */
(function (LW) {
'use strict';
const esc = LW.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Math.round(v * 100) / 100;
const lum = LW.lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
LW.on = h => (lum(h) > 0.42 ? '#14171a' : '#ffffff');
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const cv = document.createElement('canvas').getContext('2d'), cache = new Map();
LW.measure = (t, size, bold, font) => { const k = (bold ? 'b' : 'r') + font + t; let w = cache.get(k); if (w === undefined) { cv.font = `${bold ? 700 : 500} 100px "${font}", Arial, sans-serif`; w = cv.measureText(t).width / 100; if (cache.size > 5000) cache.clear(); cache.set(k, w); } return w * size; };
LW.clearMeasure = () => cache.clear();

const badge = LW.badge = (l, x, y, w, h, f, bg) => {
  const rx = l.type === 'sbahn' ? h / 2 : l.type === 'ubahn' ? 2 : l.type === 'bus' || l.type === 'faehre' ? h * 0.32 : h * 0.18, hol = l.style === 'hollow';
  return `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${hol ? bg : l.color}"${hol ? ` stroke="${l.color}" stroke-width="2"` : ''}/><text x="${n(x)}" y="${n(y + f * 0.355)}" font-size="${n(f)}" font-weight="700" text-anchor="middle" fill="${hol ? (lum(bg) > 0.4 ? '#14171a' : '#ffffff') : LW.on(l.color)}">${esc(l.num || '?')}</text>`;
};
LW.areaLabelPos = (a, set) => {
  if (a.tx !== undefined) return { x: a.tx, y: a.ty };
  const c = a.pts.reduce((s, p) => ({ x: s.x + p.x / a.pts.length, y: s.y + p.y / a.pts.length }), { x: 0, y: 0 });
  if (a.kind !== 'zone') return c;
  const p = a.pts.reduce((m, q) => (q.x + q.y < m.x + m.y ? q : m)); const w = set ? LW.measure(a.name, set.size * 1.9, true, set.font) / 2 : 12; return { x: p.x + Math.max(34, w + 16), y: p.y + 34 };
};
const soft = (c, bg) => mix(mix(c, '#9aa3aa', 0.72), bg, 0.35); // gesperrt: Farbe nur noch angedeutet
const linePath = (doc, l, d, state = 'ok') => {
  const w = LW.lineW(doc, l), bg = doc.set.bg, mk = doc.set.look.track.mark; let s = '';
  if (state === 'closed') return mk === 'gap' ? `<path d="${d}" stroke="${mix(l.color, bg, 0.25)}" stroke-width="${n(w * 0.62)}" stroke-linecap="round" stroke-dasharray="0.1 ${n(w * 1.25)}"/>` : `<path d="${d}" stroke="${soft(l.color, bg)}" stroke-width="${n(w)}"/>`;
  if (l.style === 'dash' || state === 'thin') s += `<path d="${d}" stroke="${mix(l.color, bg, 0.62)}" stroke-width="${n(w * (state === 'thin' ? 1 : 0.5))}"/><path d="${d}" stroke="${l.color}" stroke-width="${n(w)}" stroke-dasharray="${n(w * 1.5)} ${n(w * 0.9)}"/>`;
  else s += `<path d="${d}" stroke="${l.color}" stroke-width="${n(w)}" stroke-linecap="${state === 'plan' ? 'butt' : 'round'}"/>`;
  if (l.style === 'hollow' || state === 'plan') s += `<path d="${d}" stroke="${bg}" stroke-width="${n(w * 0.45)}" stroke-linecap="${state === 'plan' ? 'butt' : 'round'}"/>`;
  return s;
};
/* Zeichen auf gesperrten Abschnitten */
const crossAt = (p, r, c, bg) => { const d = `M${n(p.x - r)} ${n(p.y - r)}L${n(p.x + r)} ${n(p.y + r)}M${n(p.x + r)} ${n(p.y - r)}L${n(p.x - r)} ${n(p.y + r)}`; return `<path d="${d}" stroke="${bg}" stroke-width="${n(r * 0.75 + 2.4)}" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${n(r * 0.75)}" stroke-linecap="round"/>`; };
const blocked = (doc, l, pts) => {
  const { mark, color } = doc.set.look.track, w = LW.lineW(doc, l), len = LW.plen(pts), d = LW.roundPath(pts, doc.set.radius * 0.6);
  if (mark === 'tape') return `<path d="${d}" stroke="#ffffff" stroke-width="${n(w)}"/><path d="${d}" stroke="${color}" stroke-width="${n(w)}" stroke-dasharray="${n(Math.max(5, w * 0.8))}"/>`;
  if (mark !== 'cross') return ''; const k = Math.max(1, Math.floor((len - w * 2) / Math.max(24, w * 3.2))); let s = ''; for (let i = 0; i < k; i++) s += crossAt(LW.along(pts, len * (i + 1) / (k + 1)), Math.max(3.2, w * 0.42), color, doc.set.bg); return s;
};
const tipPath = (doc, l, t) => {
  const { p, b, d, w } = t, nx = -d.y, ny = d.x, bg = doc.set.bg; if (t.tip === 'plain') return '';
  if (t.tip === 'bar') return `<path d="M${n(p.x + nx * w * 1.1)} ${n(p.y + ny * w * 1.1)}L${n(p.x - nx * w * 1.1)} ${n(p.y - ny * w * 1.1)}" stroke="${l.color}" stroke-width="${n(w * 0.55)}" stroke-linecap="round"/>`;
  if (t.tip === 'arrow') { const h = t.many ? w * 0.62 : w * 1.15, z = 0.6, q = `M${n(b.x + nx * h)} ${n(b.y + ny * h)}L${n(p.x)} ${n(p.y)}L${n(b.x - nx * h)} ${n(b.y - ny * h)}Z`; return `<path d="${q}" fill="${l.color}" stroke="${l.color}" stroke-width="${z * 2}" stroke-linejoin="round"/>` + (l.style === 'hollow' ? `<path d="M${n(b.x)} ${n(b.y)}L${n(b.x + d.x * w * 0.4)} ${n(b.y + d.y * w * 0.4)}" stroke="${bg}" stroke-width="${n(w * 0.45)}"/>` : ''); }
  // Auslaufend und gestrichelt: Stücke werden schmaler bzw. blasser, ohne Farbverlauf, damit jedes Programm sie zeigt
  const L = LW.dist(b, p); let s = ''; const k = t.tip === 'fade' ? 5 : 3, step = L / k;
  for (let i = 0; i < k; i++) { const a = i * step + (t.tip === 'cut' ? step * 0.35 : step * 0.18 * (i + 1) / k), e = (i + 1) * step; s += `<path d="M${n(b.x + d.x * a)} ${n(b.y + d.y * a)}L${n(b.x + d.x * e)} ${n(b.y + d.y * e)}" stroke="${t.tip === 'fade' ? mix(l.color, bg, (i + 1) / (k + 1)) : l.color}" stroke-width="${n(w)}"/>`; } return s;
};
const dark = c => (lum(c) > 0.4 ? '#14171a' : c); // Stationsringe bleiben auch bei heller Schrift dunkel
const hullPath = h => (h.length === 1 ? `M${n(h[0].x)} ${n(h[0].y)}h0.01` : 'M' + h.map(p => n(p.x) + ' ' + n(p.y)).join('L') + 'Z');
/* Geplante und gesperrte Stationen: o(r) liefert den Umriss mit Halbmesser r */
const stateMark = (kind, mark, c, r, x, y, o, bg, hub) => {
  const f = (q, fill, st = '', w = 0, ex = '') => `<path d="${o(q)}" fill="${fill}"${st ? ` stroke="${st}" stroke-width="${n(w)}"${ex}` : ''}/>`, halo = f(r + 1.6, bg), ln = (d, st, w) => `<path d="${d}" fill="none" stroke="${st}" stroke-width="${n(w)}" stroke-linecap="round"/>`, core = hub ? f(r * 0.42, c) : '';
  if (kind === 'plan') {
    if (mark === 'dot') return f(r * 0.72 + 1.6, bg) + f(r * 0.72, '#ffffff', c, 2) + f(r * 0.28, c);
    if (mark === 'plus') { const q = r * 0.5; return halo + f(r - 1, '#ffffff', c, 2.2) + ln(`M${n(x - q)} ${n(y)}H${n(x + q)}M${n(x)} ${n(y - q)}V${n(y + q)}`, c, 2.4); }
    if (mark === 'solid') return halo + f(r - 1, '#ffffff', c, 2.2) + f(Math.max(0.5, r - 4.6), mix(c, '#ffffff', 0.65)) + core;
    return halo + f(r - 1, '#ffffff', c, 2.2, ` stroke-dasharray="${n(Math.max(2.4, r * 0.42))} ${n(Math.max(2, r * 0.32))}"`) + core;
  }
  const q = r * 0.52;
  if (mark === 'entry') return f(r + 1.6, '#ffffff') + f(r, c) + ln(`M${n(x - r * 0.5)} ${n(y)}H${n(x + r * 0.5)}`, '#ffffff', r * 0.42);
  if (mark === 'strike') return halo + f(r - 1, '#ffffff', c, 2.2) + ln(`M${n(x - r * 0.68)} ${n(y + r * 0.68)}L${n(x + r * 0.68)} ${n(y - r * 0.68)}`, c, 2.4);
  if (mark === 'gray') return halo + f(r - 1, '#ffffff', mix(c, '#aab2b9', 0.75), 2.2) + core;
  return halo + f(r - 1, '#ffffff', c, 2.2) + ln(`M${n(x - q)} ${n(y - q)}L${n(x + q)} ${n(y + q)}M${n(x + q)} ${n(y - q)}L${n(x - q)} ${n(y + q)}`, c, 2.8);
};
const lookOf = (doc, s) => { const k = s.state, L = doc.set.look[k]; return { kind: k, mark: s.mk && LW.MARKS[k][s.mk] ? s.mk : L.mark, color: L.color, name: L.name }; };
const marker = (doc, m, sideOf) => {
  if (m.type === 'open') return '';
  const ink = dark(doc.set.ink), bg = doc.set.bg, h = hullPath(m.hull), ring = (c, w) => `<path d="${h}" fill="${c}" stroke="${c}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (m.type === 'box') { const k = m.s.state === 'ok' ? null : lookOf(doc, m.s), b = `<rect x="${n(m.x0)}" y="${n(m.y0)}" width="${n(m.x1 - m.x0)}" height="${n(m.y1 - m.y0)}" rx="4" fill="${bg}" stroke="${k ? k.color : ink}" stroke-width="2.200"${k && k.kind === 'plan' ? ' stroke-dasharray="5 3.500"' : ''}/>`; return b + (k && k.kind === 'closed' ? crossAt({ x: m.x1, y: m.y0 }, 4.5, k.color, bg) : ''); }
  if (m.type !== 'none' && m.s.state !== 'ok') { const k = lookOf(doc, m.s), r = Math.max(m.type === 'hub' ? m.r : m.type === 'inter' ? m.r + 0.8 : m.lw * 0.5 + 2, 7); return stateMark(k.kind, k.mark, k.color, r, m.cx, m.cy, q => LW.outline(m.hull, n(q)), bg, m.type === 'hub'); }
  if (m.type === 'none') return `<circle cx="${m.s.x}" cy="${m.s.y}" r="${n(m.r - 1)}" fill="${bg}" stroke="#8a939b" stroke-width="2" stroke-dasharray="3 2.400"/>`;
  if (m.type === 'inter') return ring(ink, m.r * 2) + ring('#ffffff', m.r * 2 - 5.6);
  if (m.type === 'hub') return ring(ink, m.r * 2) + ring('#ffffff', m.r * 2 - 5) + ring(ink, m.r * 2 - 10);
  if (m.type === 'tick') return m.pts.map(p => { const nx = -p.d.y, ny = p.d.x, l = doc.lines[p.li], w = LW.lineW(doc, l), sd = sideOf(m), s = nx * sd.x + ny * sd.y >= 0 ? 1 : -1, end = m.ends.some(e => e.li === p.li), a = end ? -w * 1.15 : 0; return `<path d="M${n(p.x + nx * s * a)} ${n(p.y + ny * s * a)}L${n(p.x + nx * s * w * 1.15)} ${n(p.y + ny * s * w * 1.15)}" stroke="${l.color}" stroke-width="${n(w * 0.75)}"/>`; }).join('');
  return m.pts.map(p => `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(LW.lineW(doc, doc.lines[p.li]) * 0.3 < 2.3 ? 2.3 : LW.lineW(doc, doc.lines[p.li]) * 0.3)}" fill="#ffffff"/>`).join('');
};
const pill = (x, y, w, h, f, t, c, fill) => `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="3" fill="${fill || c}" stroke="${c}" stroke-width="1.400"/><text x="${n(x)}" y="${n(y + f * 0.355)}" font-size="${n(f)}" font-weight="700" text-anchor="middle" fill="${fill ? c : LW.on(c)}">${esc(t)}</text>`;
const readable = (c, bg) => (lum(bg) > 0.4 ? (lum(c) > 0.42 ? mix(c, '#000000', 0.35) : c) : lum(c) < 0.12 ? mix(c, '#ffffff', 0.4) : c);
LW.stateSample = (kind, look, mark) => stateMark(kind, mark || look.mark, look.color, 8, 0, 0, q => LW.outline([{ x: 0, y: 0 }], n(q)), '#ffffff', false);

/* ---- Legende ---- */
LW.legend = doc => {
  const f = doc.set.font, bg = doc.set.bg, ink = doc.set.ink, sub = mix(ink, bg, 0.35), pad = 20, S = 14, P = new Map(doc.stations.map(s => [s.id, LW.plain(s)]));
  const T = (x, y, t, o = {}) => `<text x="${n(x)}" y="${n(y)}" font-size="${o.s || S}" font-weight="${o.b ? 700 : 500}" fill="${o.c || ink}">${esc(t)}</text>`;
  let y = pad + 18, s = T(pad, y, doc.name || 'Liniennetz', { s: 22, b: 1 }), W = LW.measure(doc.name || 'Liniennetz', 22, true, f); y += 20;
  const L = doc.lines, bw = Math.max(26, ...L.map(l => LW.badgeBox({ set: { size: 15.5, font: f } }, l).w)), rows = L.map(l => { const t = LW.endText(l, x => P.get(x) || '–') || 'noch ohne Verlauf'; return { l, t: l.name || t, u: [l.name ? t : LW.TYPES[l.type], l.takt].filter(Boolean).join(' · ') }; });
  const cw = bw + 12 + Math.max(0, ...rows.map(r => Math.max(LW.measure(r.t, S, true, f), LW.measure(r.u, 12.5, false, f)))), C = Math.min(doc.legend.cols, Math.max(1, L.length)), per = Math.ceil(L.length / C), rh = 40;
  rows.forEach((r, i) => { const x = pad + Math.floor(i / per) * (cw + 28), yy = y + (i % per) * rh + rh / 2, b = LW.badgeBox({ set: { size: 15.5, font: f } }, r.l); s += badge(r.l, x + bw / 2, yy, bw, b.h, b.f, bg) + T(x + bw + 12, yy - 3, r.t, { b: 1 }) + T(x + bw + 12, yy + 13, r.u, { s: 12.5, c: sub }); });
  if (L.length) { W = Math.max(W, C * cw + (C - 1) * 28); y += per * rh + 6; }
  if (doc.legend.signs) {
    const it = [], used = new Set(doc.set.hide.includes('icons') ? [] : [...doc.stations.flatMap(q => q.icons), ...doc.icons.map(q => q.kind)]);
    const lay = doc._L || LW.layout(doc), ty = new Set([...lay.M.values()].map(m => m.type)), li = '#5a6b7b', w = 9;
    const ex = (inner, t) => it.push({ d: (x, yy) => `<g transform="translate(${n(x + 13)} ${n(yy)})">${inner}</g>`, t });
    const ln = `<path d="M-13 0H13" stroke="${li}" stroke-width="${w}"/>`;
    if (ty.has('dot')) ex(ln + '<circle r="2.700" fill="#fff"/>', 'Haltestelle');
    if (ty.has('tick')) ex(ln + `<path d="M0 0V-10" stroke="${li}" stroke-width="6.500"/>`, 'Haltestelle');
    if (ty.has('inter')) ex(ln + `<circle r="6" fill="#fff" stroke="${dark(ink)}" stroke-width="2.800"/>`, 'Umstieg / Endstation');
    if (ty.has('hub')) ex(ln + `<circle r="10.500" fill="${dark(ink)}"/><circle r="8" fill="#fff"/><circle r="5.500" fill="${dark(ink)}"/>`, 'Knotenbahnhof');
    if (ty.has('box')) ex(ln + `<rect x="-11" y="-7.500" width="22" height="15" rx="4" fill="${bg}" stroke="${dark(ink)}" stroke-width="2"/>`, 'Wichtiger Bahnhof');
    for (const k of ['plan', 'closed']) new Set(doc.stations.filter(q => q.state === k && !LW.isOpen(q)).map(q => lookOf(doc, q).mark)).forEach(mk => ex(ln + stateMark(k, mk, doc.set.look[k].color, 7.5, 0, 0, q => LW.outline([{ x: 0, y: 0 }], n(q)), bg, false), k === 'plan' ? 'Station geplant' : 'Station gesperrt'));
    const es = [...lay.E.values()].map(q => doc.edges[q.k] || {}), fake = { set: { ...doc.set, lineW: w } }, tl = { color: li, style: 'solid', w: 1 }, two = [{ x: -13, y: 0 }, { x: 13, y: 0 }];
    if (es.some(q => q.state === 'closed')) ex(`<g fill="none">${linePath(fake, tl, 'M-13 0H13', 'closed')}${blocked(fake, tl, two)}</g>`, 'Strecke gesperrt');
    if (es.some(q => q.state === 'closed' && q.sev)) ex(`<path d="M-12 0H12" stroke="${doc.set.sev}" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6"/>`, 'Ersatzverkehr (SEV)');
    if (es.some(q => q.state === 'thin')) ex(`<g fill="none">${linePath(fake, tl, 'M-13 0H13', 'thin')}</g>`, 'Weniger Fahrten');
    if (es.some(q => q.tunnel)) ex(`<path d="M-13 0H13" stroke="${tunnelC(ink, bg)}" stroke-width="18"/>` + ln, 'Tunnel');
    if (es.some(q => q.dir)) ex(ln + '<path d="M-3 -3.200L1 0L-3 3.200" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 'Nur in Pfeilrichtung');
    if (!doc.set.hide.includes('areas') && doc.rivers.some(q => q.kind === 'border')) { const q = doc.rivers.find(z => z.kind === 'border'); ex(`<path d="M-13 0H13" stroke="${q.color}" stroke-width="3" stroke-dasharray="9 3 2 3"/>`, q.name || 'Verbundgrenze'); }
    if (doc.links.length && !doc.set.hide.includes('links')) ex(`<path d="M-12 0H12" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 6"/>`, 'Fußweg');
    if (L.some(l => l.style === 'dash')) ex(`<path d="M-13 0H13" stroke="${li}" stroke-width="7" stroke-dasharray="7 3"/>`, L.filter(l => l.style === 'dash').every(l => l.type === 'faehre') ? 'Fährverbindung' : 'Zeitweise / Sonderverkehr');
    if (L.some(l => l.style === 'hollow') || es.some(q => q.state === 'plan')) ex(`<path d="M-13 0H13" stroke="${li}" stroke-width="9"/><path d="M-13 0H13" stroke="${bg}" stroke-width="4"/>`, 'Geplant / im Bau');
    Object.keys(LW.ICONS).filter(k => used.has(k)).forEach(k => it.push({ d: (x, yy) => LW.icon(k, x + 13, yy, 20), t: LW.ICONS[k][0] })); doc.glyphs.filter(g => used.has(g.id)).forEach(g => it.push({ d: (x, yy) => LW.icon(g, x + 13, yy, 20), t: g.name }));
    const z = new Map(); if (!doc.set.hide.includes('areas')) doc.areas.forEach(a => { const t = a.kind === 'zone' ? (a.name ? 'Tarifzone ' + a.name.replace(/^(Tarif)?zone\s+/i, '') : 'Tarifzone') : null; if (t && !z.has(t)) z.set(t, a.color); });
    [...z].sort((a, b) => a[0].localeCompare(b[0], 'de')).forEach(([t, c]) => it.push({ d: (x, yy) => `<rect x="${n(x + 2)}" y="${n(yy - 9)}" width="22" height="18" rx="4" fill="${c}" stroke="${mix(c, '#000000', 0.25)}"/>`, t }));
    if (it.length) {
      const iw = 36 + Math.max(...it.map(i => LW.measure(i.t, 13, false, f))), cols = Math.max(Math.ceil(it.length / 11), Math.min(it.length, Math.floor((Math.max(W, iw) + 18) / (iw + 18)))), pr = Math.ceil(it.length / cols);
      W = Math.max(W, cols * iw + (cols - 1) * 18); s += `<path d="M${pad} ${n(y + 4)}h${n(W)}" stroke="${mix(ink, bg, 0.8)}" stroke-width="1"/>`; y += 14;
      it.forEach((i, q) => { const x = pad + Math.floor(q / pr) * (iw + 18), yy = y + (q % pr) * 27 + 14; s += i.d(x, yy) + T(x + 36, yy + 4.5, i.t, { s: 13 }); });
      W = Math.max(W, cols * iw + (cols - 1) * 18); y += pr * 27 + 4;
    }
  }
  const inf = [doc.info.stand && 'Stand: ' + doc.info.stand, doc.info.by].filter(Boolean); if (inf.length) { const t = inf.join(' · '); y += 8; s += T(pad, y + 6, t, { s: 11.5, c: sub }); W = Math.max(W, LW.measure(t, 11.5, false, f)); y += 14; }
  const w = W + pad * 2, h = y + pad - 8;
  return { w, h, svg: `<rect x="1" y="1" width="${n(w - 2)}" height="${n(h - 2)}" rx="6" fill="${bg}" stroke="${mix(ink, bg, 0.7)}" stroke-width="1.500"/>` + s };
};

const tunnelC = (ink, bg) => mix(ink, bg, 0.8);
/* ---- Suchgitter ---- */
LW.gridBox = doc => { if (!doc.set.sg.on) return null; const b = LW.bounds(doc, { noLegend: true, noGrid: true }), s = doc.set.sg.size, nx = Math.max(1, Math.ceil((b.w + 48) / s)), ny = Math.max(1, Math.ceil((b.h + 48) / s)); return { x: b.x + b.w / 2 - nx * s / 2, y: b.y + b.h / 2 - ny * s / 2, s, nx, ny, w: nx * s, h: ny * s }; };
/* ---- Ganzer Plan: { base: unter dem Raster, top: darüber } ---- */
/* o.part = { lines, st, live }: beim Ziehen in großen Plänen getrennt zeichnen. live: nur diese Linien und Stationen, sonst alles andere */
LW.draw = (doc, o = {}) => {
  const pt = o.part, live = !!pt?.live, okL = l => !pt || pt.lines.has(l.id) === live, okS = s => !pt || pt.st.has(s.id) === live, okE = e => !pt || e.lines.some(i => pt.lines.has(doc.lines[i].id)) === live;
  const L = LW.layout(doc, live ? pt.keep : undefined), set = doc.set, bg = set.bg, ink = set.ink; let base = '', top = '';
  LW.cur = doc; Object.defineProperty(doc, '_L', { value: L, enumerable: false, configurable: true, writable: true });
  const off = k => set.hide.includes(k), areas = live || off('areas') ? [] : doc.areas, rivers = live || off('areas') ? [] : doc.rivers;
  for (const a of areas) base += `<path d="${LW.roundPath(a.pts, a.round, true)}" fill="${a.color}"${a.kind === 'zone' ? ` stroke="${mix(a.color, '#000000', 0.14)}" stroke-width="1.500"` : ''}/>`;
  rivers.forEach(r => { if (r.kind === 'border') return; const d = LW.roundPath(r.pts, Math.max(r.w * 1.6, 24)); base += `<path d="${d}" fill="none" stroke="${r.color}" stroke-width="${n(r.w)}" stroke-linejoin="round" stroke-linecap="round"/>`; });
  const wat = c => (lum(c) > 0.35 ? mix(c, '#0b3a5c', 0.66) : mix(c, '#ffffff', 0.7));
  for (const a of areas) if (a.name) { const p = LW.areaLabelPos(a, set), z = a.kind === 'zone', sz = z ? set.size * 1.9 : set.size * 1.05; a.name.split('\n').forEach((t, i) => { base += `<text x="${n(p.x)}" y="${n(p.y + sz * 0.35 + i * sz * 1.1)}" font-size="${n(sz)}" font-weight="700" text-anchor="middle" fill="${z ? mix(a.color, lum(a.color) > 0.35 ? '#000000' : '#ffffff', 0.32) : a.kind === 'water' ? wat(a.color) : mix(a.color, lum(a.color) > 0.35 ? '#0c2a10' : '#ffffff', 0.62)}">${esc(t)}</text>`; }); }
  rivers.forEach(r => { if (!r.name) return; if (r.kind === 'border') { const q = LW.along(r.pts, LW.plen(r.pts) * r.at / 100), w = LW.measure(r.name, set.size * 0.85, true, set.font) / 2 + 4, i = LW.polyDist(q, r.pts).i, [u, v] = r.pts[i].x <= r.pts[i + 1].x ? [r.pts[i], r.pts[i + 1]] : [r.pts[i + 1], r.pts[i]], ln = LW.dist(u, v), t = Math.max(Math.min(w, ln / 2), Math.min(ln - Math.min(w, ln / 2), LW.dist(u, q))), c = LW.along([u, v], t), p = [{ x: c.x - c.d.x * w, y: c.y - c.d.y * w }, { x: c.x + c.d.x * w, y: c.y + c.d.y * w }]; base += `<path id="p-${r.id}" d="${LW.roundPath(p, 14)}" fill="none"/><text font-size="${n(set.size * 0.85)}" font-weight="700" fill="${readable(r.color, bg)}" dy="${n(-r.w - 3)}"><textPath href="#p-${r.id}" startOffset="50%" text-anchor="middle">${esc(r.name)}</textPath></text>`; return; } const q = r.pts[0].x <= r.pts[r.pts.length - 1].x ? r.pts : [...r.pts].reverse(), sz = Math.min(set.size, r.w * 0.85); base += `<path id="p-${r.id}" d="${LW.roundPath(q, Math.max(r.w * 1.6, 24))}" fill="none"/><text font-size="${n(sz)}" font-weight="700" fill="${wat(r.color)}" dy="${n(sz * 0.34)}"><textPath href="#p-${r.id}" startOffset="${r.at}%" text-anchor="middle">${esc(r.name)}</textPath></text>`; });
  rivers.forEach(r => { if (r.kind === 'border') base += `<path d="${LW.roundPath(r.pts, 14)}" fill="none" stroke="${r.color}" stroke-width="${n(r.w)}" stroke-linejoin="round" stroke-dasharray="${n(r.w * 4.5)} ${n(r.w * 1.6)} ${n(r.w)} ${n(r.w * 1.6)}"/>`; });
  let ps = ''; const dim = o.focus !== undefined && doc.lines.some(l => l.id === o.focus);
  L.paths.forEach(p => { const l = doc.lines[p.li]; if (!okL(l)) return; const w = LW.lineW(doc, l); ps += `<g${o.trip || (dim && l.id !== o.focus) ? ` opacity="${o.trip ? '.16' : '.28'}"` : ''}>${p.runs.map(q => `<path d="${q.d}" stroke="${bg}" stroke-width="${n(w + set.gap * 1.6)}"/>${linePath(doc, l, q.d, q.state)}`).join('')}${p.tips.map(t => tipPath(doc, l, t)).join('')}</g>`; });
  /* Tunnel unter den Linien, Sperrzeichen und Fahrtrichtung darüber */
  let tn = '', mk = ''; const fade = o.trip ? ' opacity=".2"' : '';
  for (const e of L.E.values()) {
    const q = doc.edges[e.k]; if (!q) continue; if (q.tunnel && okE(e)) tn += `<path d="${LW.roundPath(e.pts, set.radius)}" stroke="${tunnelC(ink, bg)}" stroke-width="${n(e.hw * 2 + 11)}" stroke-linecap="round"/>`;
    for (const z of e.draw) {
      const l = doc.lines[z.li]; if (!okL(l)) continue; if (LW.track(doc, e.k, l) === 'closed') mk += blocked(doc, l, z.pts);
      else if (q.dir) { const w = LW.lineW(doc, l), len = LW.plen(z.pts), k = Math.max(1, Math.floor(len / 55)), P0 = L.P.get(e.a), fw = LW.dist(z.pts[0], P0) <= LW.dist(z.pts[z.pts.length - 1], P0), sg = (q.dir === 1) === fw ? 1 : -1; for (let i = 0; i < k; i++) { const p = LW.along(z.pts, len * (i + 1) / (k + 1)), a = w * 0.3, x = p.d.x * sg, y = p.d.y * sg; mk += `<path d="M${n(p.x - x * a - y * a)} ${n(p.y - y * a + x * a)}L${n(p.x + x * a)} ${n(p.y + y * a)}L${n(p.x - x * a + y * a)} ${n(p.y - y * a - x * a)}" stroke="${LW.on(l.color)}" stroke-width="${n(Math.max(1.6, w * 0.22))}" stroke-linecap="round"/>`; } }
    }
  }
  if (!live) for (const s of L.sev) mk += `<path d="${LW.roundPath(s.pts, set.radius)}" stroke="${bg}" stroke-width="7"/><path d="${LW.roundPath(s.pts, set.radius)}" stroke="${set.sev}" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 7"/>`;
  if (tn) tn = `<g${fade}>${tn}</g>`; if (mk) ps += `<g${fade}>${mk}</g>`;
  /* gefundene Verbindung hervorheben */
  const on = new Set(), way = new Set(); if (o.trip) for (const g of o.trip.legs) { g.stops.forEach(s => on.add(s)); if (g.w) way.add(g.w); if (g.w === 'sev') for (let i = 1; i < g.stops.length; i++) { const e = L.E.get(LW.key(g.stops[i - 1], g.stops[i])); if (e) ps += `<path d="${LW.roundPath(e.pts, set.radius)}" stroke="${set.sev}" stroke-width="6" stroke-linecap="round" stroke-dasharray="9 10"/>`; } if (!g.l) continue; const li = doc.lines.findIndex(l => l.id === g.l), l = doc.lines[li]; if (!l) continue; for (let i = 1; i < g.stops.length; i++) { const z = L.E.get(LW.key(g.stops[i - 1], g.stops[i]))?.draw.find(q => q.li === li); if (z) { const d = LW.roundPath(z.pts, set.radius * 0.6); ps += `<path d="${d}" stroke="${bg}" stroke-width="${n(LW.lineW(doc, l) + 6)}"/>${linePath(doc, l, d)}`; } } }
  let lk = ''; // Fußwege liegen unter den Linien
  if (!off('links')) for (const w of doc.links) { if (pt && (pt.st.has(w.a) || pt.st.has(w.b)) !== live) continue; const a = L.M.get(w.a), b = L.M.get(w.b), d = `M${n(a.cx)} ${n(a.cy)}L${n(b.cx)} ${n(b.cy)}`; lk += `<g stroke-linecap="round"${o.trip && !way.has(w.id) ? ' opacity=".2"' : ''}><path d="${d}" stroke="${bg}" stroke-width="7"/><path d="${d}" stroke="${ink}" stroke-width="3.600" stroke-dasharray="0.1 7"/></g>`; }
  top += `<g fill="none" stroke-linejoin="round">${tn}${lk}${ps}</g>`;
  const side = m => { const l = L.labels.get(m.s.id); if (!l) return { x: 1, y: -1 }; const b = l.bs[0]; return { x: (b.x0 + b.x1) / 2 - m.cx, y: (b.y0 + b.y1) / 2 - m.cy }; };
  for (const m of L.M.values()) if (okS(m.s) && !(o.forExport && m.type === 'none')) top += o.trip && !on.has(m.s.id) ? `<g opacity=".25">${marker(doc, m, side)}</g>` : marker(doc, m, side);
  if (!live) for (const s of L.sev) top += `<g${fade}>${pill(s.x, s.y, s.w, s.h, s.f, 'SEV', set.sev)}</g>`;
  if (!live) for (const s of L.notes) top += `<g${fade}>${pill(s.x, s.y, s.w, s.h, s.f, s.text, readable(s.state === 'closed' ? set.look.track.color : set.look.plan.color, bg), bg)}</g>`;
  if (!live && L.along.length) top += `<g${fade} font-weight="700" stroke="${bg}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${L.along.map(a => a.it.map(q => `<text x="${n(q.x)}" y="${n(a.y + a.f * 0.355)}" font-size="${n(a.f)}" fill="${readable(doc.lines[q.li].color, bg)}">${esc(q.t)}</text>`).join('')).join('')}</g>`;
  for (const b of L.badges) if (okL(doc.lines[b.li])) top += badge(doc.lines[b.li], b.x, b.y, b.w, b.h, b.f, bg);
  if (!live && !off('icons')) for (const i of doc.icons) top += LW.icon(i.kind, i.x, i.y, i.size);
  const fs = set.size, lh = fs * 1.12, halo = [], txt = [];
  for (const l of L.labels.values()) {
    const s = l.s; if (!okS(s)) continue; if (o.forExport && L.M.get(s.id).type === 'none') continue; let t = '', ic = ''; const nmo = s.state === 'ok' ? 'normal' : set.look[s.state].name, ln = nmo === 'strike' ? ' text-decoration="line-through" fill-opacity=".7"' : nmo === 'gray' ? ' fill-opacity=".6"' : '', it = LW.isOpen(s) ? ' font-style="italic"' : '';
    l.rows.forEach((r, i) => {
      const ex = i >= l.nr, last = i === l.nr - 1, w = l.ws[i], x0 = l.x - w * l.al, y = l.y - (l.rot ? l.H / 2 : 0) + (ex ? l.nr * lh + (i - l.nr) * lh * 0.8 + fs * 0.66 : i * lh + fs * 0.86), plain = !(last && l.iw);
      if (r) t += `<tspan x="${n(plain ? l.x : x0)}" y="${n(y)}"${plain && l.al ? ` text-anchor="${l.al === 1 ? 'end' : 'middle'}"` : ''}${ex ? ` font-size="${n(fs * 0.78)}" ${i === l.ti ? `font-weight="700" fill="${readable(set.look[s.state].color, bg)}"` : 'font-weight="500" fill-opacity=".72"'}` : ln}>${esc(r)}</tspan>`;
      if (last && l.iw) s.icons.forEach((k, q) => { ic += LW.icon(k, x0 + w - l.iw + (r ? 3 : 0) + q * (l.ic + 2) + l.ic / 2, y - fs * 0.35, l.ic); });
    });
    const tr = l.rot ? ` transform="rotate(${l.rot} ${n(l.x)} ${n(l.y)})"` : '', wt = s.bold ? 700 : 500;
    halo.push(`<text${tr}${it} font-size="${fs}" font-weight="${wt}">${t.replace(/ fill="#[0-9a-f]{6}"/g, '')}</text>`); txt.push(`<g${tr}${o.trip && !on.has(s.id) ? ' opacity=".3"' : ''}><text${it} font-size="${fs}" font-weight="${wt}">${t}</text>${ic}</g>`);
  }
  top += `<g fill="${bg}" stroke="${bg}" stroke-width="3.500" stroke-linejoin="round" opacity=".8">${halo.join('')}</g><g fill="${ink}">${txt.join('')}</g>`;
  if (!live && !off('texts')) for (const t of doc.texts) { if (t.bg) { const q = LW.textBox(doc, t); top += `<rect x="${n(q.x0)}" y="${n(q.y0)}" width="${n(q.x1 - q.x0)}" height="${n(q.y1 - q.y0)}" rx="5" fill="${t.bg}"/>`; } top += `<text font-size="${t.size}" font-weight="${t.bold ? 700 : 500}" fill="${t.color}">${t.text.split('\n').map((r, i) => `<tspan x="${n(t.x)}" y="${n(t.y + i * t.size * 1.15)}">${esc(r) || ' '}</tspan>`).join('')}</text>`; }
  const g = (L.sg = live ? null : LW.gridBox(doc)); if (g) {
    const c = mix(ink, bg, 0.72), k = 15, tc = mix(ink, bg, 0.3); let d = ''; for (let i = 1; i < g.nx; i++) d += `M${n(g.x + i * g.s)} ${n(g.y)}v${n(g.h)}`; for (let i = 1; i < g.ny; i++) d += `M${n(g.x)} ${n(g.y + i * g.s)}h${n(g.w)}`;
    base += `<path d="${d}" stroke="${c}" stroke-width=".8" fill="none"/>`; let f = `<rect x="${n(g.x)}" y="${n(g.y)}" width="${n(g.w)}" height="${n(g.h)}" fill="none" stroke="${c}" stroke-width="1.500"/><g font-size="${k}" font-weight="700" text-anchor="middle" fill="${tc}">`;
    for (let i = 0; i < g.nx; i++) for (const y of [g.y - 7, g.y + g.h + 17]) f += `<text x="${n(g.x + (i + 0.5) * g.s)}" y="${n(y)}">${LW.cellName(i, 0).slice(0, -1)}</text>`; for (let i = 0; i < g.ny; i++) for (const x of [g.x - 13, g.x + g.w + 13]) f += `<text x="${n(x)}" y="${n(g.y + (i + 0.5) * g.s + 5)}">${i + 1}</text>`; top += f + '</g>';
  }
  let leg = null; L.legend = null;
  if (!live && doc.legend.on && !o.noLegend && !o.trip && (doc.lines.length || doc.areas.length)) { leg = LW.legend(doc); if (doc.legend.auto) { const b = LW.bounds(doc, { noLegend: true }), g = set.grid; doc.legend.x = Math.ceil((b.x + b.w + 40) / g) * g; doc.legend.y = Math.floor(b.y / g) * g; } top += `<g transform="translate(${n(doc.legend.x)} ${n(doc.legend.y)})">${leg.svg}</g>`; }
  L.legend = leg; return { base, top, L };
};
LW.textBox = (doc, t) => { const r = t.text.split('\n'); if (t.bg) { const p = t.size * 0.55, q = LW.textBox(doc, { ...t, bg: '' }); return { x0: q.x0 - p, x1: q.x1 + p, y0: q.y0 - p * 0.75, y1: q.y1 + p * 0.75 }; } return { x0: t.x, x1: t.x + Math.max(10, ...r.map(q => LW.measure(q, t.size, t.bold, doc.set.font))), y0: t.y - t.size * 0.85, y1: t.y + (r.length - 1) * t.size * 1.15 + t.size * 0.3 }; };
LW.bounds = (doc, o = {}) => {
  const L = doc._L || LW.layout(doc); let b = [Infinity, Infinity, -Infinity, -Infinity]; const add = (x0, y0, x1, y1) => { b = [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)]; };
  for (const m of L.M.values()) add(m.x0, m.y0, m.x1, m.y1); for (const l of L.labels.values()) l.bs.forEach(q => add(q.x0, q.y0, q.x1, q.y1));
  for (const p of L.paths) p.pts.forEach(q => add(q.x, q.y, q.x, q.y)); L.badges.forEach(q => add(q.x - q.w / 2, q.y - q.h / 2, q.x + q.w / 2, q.y + q.h / 2));
  for (const p of L.paths) p.tips.forEach(t => add(t.p.x, t.p.y, t.p.x, t.p.y)); L.sev.forEach(s => { s.pts.forEach(q => add(q.x, q.y, q.x, q.y)); add(s.x - s.w / 2, s.y - s.h / 2, s.x + s.w / 2, s.y + s.h / 2); }); L.notes.forEach(s => add(s.x - s.w / 2, s.y - s.h / 2, s.x + s.w / 2, s.y + s.h / 2)); L.along.forEach(a => add(a.b.x0, a.b.y0, a.b.x1, a.b.y1));
  const off = k => doc.set.hide.includes(k); if (!off('areas')) { doc.areas.forEach(a => a.pts.forEach(q => add(q.x, q.y, q.x, q.y))); doc.rivers.forEach(r => r.pts.forEach(q => add(q.x, q.y, q.x, q.y))); }
  if (!off('icons')) doc.icons.forEach(i => add(i.x - i.size / 2, i.y - i.size / 2, i.x + i.size / 2, i.y + i.size / 2)); if (!off('texts')) doc.texts.forEach(t => { const q = LW.textBox(doc, t); add(q.x0, q.y0, q.x1, q.y1); });
  if (L.sg && !o.noGrid) add(L.sg.x - 22, L.sg.y - 22, L.sg.x + L.sg.w + 22, L.sg.y + L.sg.h + 22);
  if (doc.legend.on && !o.noLegend && L.legend) add(doc.legend.x, doc.legend.y, doc.legend.x + L.legend.w, doc.legend.y + L.legend.h);
  if (b[0] === Infinity) b = [0, 0, 800, 500]; return { x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] };
};
LW.fontCss = fam => (window.LW_FONTS || []).filter(f => !fam || f.fam === fam).map(f => `@font-face{font-family:"${f.fam}";font-weight:${f.w};src:url(data:font/woff2;base64,${f.b}) format("woff2");unicode-range:${f.range}}`).join('');
LW.svg = (doc, o = {}) => {
  const r = LW.draw(doc, { forExport: true, noLegend: o.noLegend }), b = LW.bounds(doc, o), m = o.margin ?? 30, W = n(b.w + 2 * m), H = n(b.h + 2 * m), f = doc.set.font;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(b.x - m)} ${n(b.y - m)} ${W} ${H}" width="${o.width || W}" height="${n((o.width || W) * H / W)}" font-family="'${f}', Arial, sans-serif"><title>${esc(doc.name)}</title>${o.fonts === false ? '' : `<style>${LW.fontCss(f)}</style>`}${o.transparent ? '' : `<rect x="${n(b.x - m)}" y="${n(b.y - m)}" width="${W}" height="${H}" fill="${doc.set.bg}"/>`}${r.base}${r.top}</svg>` };
};
})(window.LW);
