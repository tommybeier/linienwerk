/* Linienwerk – Datenmodell und Geometrie (ohne DOM) */
(function (root) {
'use strict';
const LW = root.LW = {};
LW.VERSION = '1.0.2'; LW.FORMAT = 3;

LW.TYPES = {
  ubahn: 'U-Bahn', sbahn: 'S-Bahn', tram: 'Straßenbahn', bus: 'Bus',
  regio: 'Regionalbahn', fern: 'Fernverkehr', faehre: 'Fähre', seil: 'Seilbahn'
};
LW.STYLES = { solid: 'Voll', dash: 'Gestrichelt', hollow: 'Hohl' };
LW.AREAS = {
  zone: { name: 'Tarifzone', color: '#eceff1' },
  water: { name: 'Gewässer', color: '#bfe0f2' },
  green: { name: 'Park / Wald', color: '#cfe6c4' },
  block: { name: 'Stadtgebiet', color: '#e8e2d8' }
};
LW.PALETTE = ['#d7263d', '#0a5cb8', '#f2a900', '#1f8a4c', '#7b3fa0', '#e8702a', '#00a3ad', '#d64f93', '#8a5a2b', '#6b9e1f', '#5a6b7b', '#14171a'];
LW.LABELS = ['auto', 'E', 'W', 'N', 'S', 'NE', 'SE', 'NW', 'SW', 'NER', 'SWR', 'SER', 'NWR', 'free'];
LW.STATES = { ok: 'In Betrieb', plan: 'Geplant', closed: 'Gesperrt' };
LW.TRACK = { ok: 'In Betrieb', closed: 'Gesperrt', plan: 'Geplant', thin: 'Weniger Fahrten' };
LW.TIPS = { arrow: 'Pfeil', fade: 'Auslaufend', cut: 'Gestrichelt', bar: 'Querstrich', plain: 'Stumpf' };
LW.PACE = { 1: 'Normal', 0.7: 'Schnell', 0.5: 'Sehr schnell', 1.3: 'Langsam' };
LW.MARKS = { plan: { ring: 'Gestrichelt', solid: 'Umriss', plus: 'Plus', dot: 'Punkt' }, closed: { cross: 'Kreuz', entry: 'Einfahrt verboten', strike: 'Durchgestrichen', gray: 'Ausgegraut' }, track: { cross: 'Kreuze', tape: 'Absperrband', gray: 'Ausgegraut', gap: 'Gepunktet' } };
LW.NAMES = { normal: 'Normal', gray: 'Blass', strike: 'Durchgestrichen' };
LW.look = () => ({ plan: { mark: 'ring', color: '#4f6475', name: 'gray', tag: true }, closed: { mark: 'cross', color: '#c8202f', name: 'strike', tag: true }, track: { mark: 'cross', color: '#c8202f' } });
LW.LAYERS = { names: 'Stationsnamen', icons: 'Symbole', areas: 'Flächen und Flüsse', links: 'Fußwege', texts: 'Texte' };
LW.STOPS = { auto: 'Automatisch', dot: 'Punkt', tick: 'Strich', inter: 'Umstieg', hub: 'Knoten', box: 'Kasten mit Namen', open: 'Offenes Ende' };

LW.blank = () => ({
  app: 'linienwerk', v: LW.FORMAT, name: 'Neuer Plan',
  set: { mode: 'octi', grid: 20, snap: true, showGrid: true, lineW: 9, gap: 2, radius: 18, font: 'Barlow', size: 15, stop: 'dot', bg: '#ffffff', ink: '#14171a', badges: true, hide: [], lock: false, ride: 2, change: 4, look: LW.look(), sev: '#8e2a8b', along: false, sg: { on: false, size: 200 } },
  stations: [], lines: [], edges: {}, links: [], areas: [], rivers: [], icons: [], texts: [], glyphs: [], info: { stand: '', by: '' },
  legend: { on: true, auto: true, x: 0, y: 0, cols: 1, signs: true }
});

/* ---- Einlesen fremder Dateien: nur bekannte Felder und Typen übernehmen ---- */
const num = (v, d, lo = -1e6, hi = 1e6) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const str = (v, d = '', n = 400) => (typeof v === 'string' ? v.slice(0, n) : d);
const col = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const one = (v, list, d) => (list.includes(v) ? v : d);
const pts = v => (Array.isArray(v) ? v : []).filter(p => p && isFinite(p.x) && isFinite(p.y)).map(p => ({ x: num(+p.x, 0), y: num(+p.y, 0) }));
const arr = v => (Array.isArray(v) ? v : []).filter(o => o && typeof o === 'object');
LW.normalize = raw => {
  if (!raw || typeof raw !== 'object' || raw.app !== 'linienwerk') throw new Error('Das ist keine Linienwerk-Datei.');
  const d = LW.blank(), s = raw.set || {}, D = d.set, seen = new Set();
  const id = (v, p) => { let i = typeof v === 'string' && /^[a-z]\d{1,9}$/.test(v) && v[0] === p && !seen.has(v) ? v : null; if (!i) { let n = 1; while (seen.has(p + n)) n++; i = p + n; } seen.add(i); return i; };
  d.name = str(raw.name, d.name, 120);
  d.set = {
    mode: one(s.mode, ['octi', 'free'], D.mode), grid: num(s.grid, D.grid, 5, 100), snap: s.snap !== false, showGrid: s.showGrid !== false,
    lineW: num(s.lineW, D.lineW, 2, 40), gap: num(s.gap, D.gap, 0, 20), radius: num(s.radius, D.radius, 0, 100),
    font: one(s.font, ['Barlow', 'Overpass', 'Arial'], D.font), size: num(s.size, D.size, 6, 60), stop: one(s.stop, ['dot', 'tick'], D.stop),
    bg: col(s.bg, D.bg), ink: col(s.ink, D.ink), badges: s.badges !== false,
    hide: (Array.isArray(s.hide) ? s.hide : []).filter(x => x in LW.LAYERS), lock: !!s.lock, ride: num(s.ride, D.ride, 0.5, 600), change: num(s.change, D.change, 0, 600),
    look: (l => { const o = LW.look(), q = l && typeof l === 'object' ? l : {}; for (const k in o) { const z = q[k] || {}; o[k].mark = one(z.mark, Object.keys(LW.MARKS[k]), o[k].mark); o[k].color = col(z.color, o[k].color); if ('name' in o[k]) { o[k].name = one(z.name, Object.keys(LW.NAMES), o[k].name); o[k].tag = z.tag !== false; } } return o; })(s.look),
    sev: col(s.sev, D.sev), along: !!s.along, sg: { on: !!s.sg?.on, size: num(s.sg?.size, 200, 60, 2000) }
  };
  d.glyphs = arr(raw.glyphs).map(o => ({ id: id(o.id, 'x'), ...LW.glyph(o) })).filter(o => o.inner || o.text);
  const own = new Set(d.glyphs.map(g => g.id)), kind = v => typeof v === 'string' && (/^x\d/.test(v) ? own.has(v) : /^[a-z]+$/.test(v));
  d.info = { stand: str(raw.info?.stand, '', 80), by: str(raw.info?.by, '', 160) };
  d.stations = arr(raw.stations).map(o => ({
    id: id(o.id, 's'), name: str(o.name), x: num(o.x, 0), y: num(o.y, 0), type: one(o.type, Object.keys(LW.STOPS), 'auto'),
    label: one(o.label, LW.LABELS, 'auto'), lx: num(o.lx, 20), ly: num(o.ly, 0), bold: !!o.bold, hide: !!o.hide, sub: str(o.sub, '', 200), state: one(o.state, Object.keys(LW.STATES), 'ok'), note: str(o.note, '', 60), tip: one(o.tip, Object.keys(LW.TIPS), 'arrow'), mk: one(o.mk, ['', ...Object.keys(LW.MARKS.plan), ...Object.keys(LW.MARKS.closed)], ''),
    icons: (Array.isArray(o.icons) ? o.icons : []).filter(kind).slice(0, 12)
  }));
  const S = new Set(d.stations.map(o => o.id));
  d.lines = arr(raw.lines).map((o, i) => ({
    id: id(o.id, 'l'), num: str(o.num, '', 12), name: str(o.name), color: col(o.color, LW.PALETTE[i % LW.PALETTE.length]),
    type: one(o.type, Object.keys(LW.TYPES), 'ubahn'), style: one(o.style, Object.keys(LW.STYLES), 'solid'), w: num(o.w, 1, 0.3, 3), mid: !!o.mid, takt: str(o.takt, '', 60), pace: one(+o.pace, Object.keys(LW.PACE).map(Number), 1), skip: (Array.isArray(o.skip) ? o.skip : []).filter(x => S.has(x)),
    routes: ((Array.isArray(o.routes) ? o.routes : []).filter(Array.isArray).map(r => LW.tidy(r.filter(x => S.has(x)))).filter(r => r.length))
  }));
  d.lines.forEach(l => { if (!l.routes.length) l.routes = [[]]; LW.fix(l); });
  const LS = new Set(d.lines.map(l => l.id));
  for (const [k, e] of Object.entries(raw.edges || {})) {
    const [a, b] = k.split('|'); if (!e || !S.has(a) || !S.has(b) || !(a < b)) continue;
    const o = {}; if (['octi', 'free'].includes(e.mode)) o.mode = e.mode; if (['a', 'b', 'z'].includes(e.bend)) o.bend = e.bend;
    const p = pts(e.pts); if (p.length) o.pts = p;
    if (Array.isArray(e.order)) o.order = e.order.filter(x => typeof x === 'string').slice(0, 60);
    if (['closed', 'plan', 'thin'].includes(e.state)) { o.state = e.state; if (Array.isArray(e.only)) { const u = e.only.filter(x => LS.has(x)); if (u.length) o.only = u; } if (e.sev) o.sev = true; if (e.note) o.note = str(e.note, '', 60); }
    if (e.tunnel) o.tunnel = true; if (e.dir === 1 || e.dir === -1) o.dir = e.dir;
    if (typeof e.min === 'number' && e.min > 0) o.min = num(e.min, 2, 0.5, 6000);
    d.edges[k] = o;
  }
  const seenL = new Set(); d.links = arr(raw.links).filter(o => S.has(o.a) && S.has(o.b) && o.a !== o.b && !seenL.has(LW.key(o.a, o.b)) && seenL.add(LW.key(o.a, o.b))).map(o => ({ id: id(o.id, 'w'), a: o.a, b: o.b, min: num(o.min, 5, 0.5, 600) }));
  d.areas = arr(raw.areas).map(o => { const kind = one(o.kind, Object.keys(LW.AREAS), 'zone'); const a = { id: id(o.id, 'a'), kind, name: str(o.name), color: col(o.color, LW.AREAS[kind].color), pts: pts(o.pts), round: num(o.round, 20, 0, 400) }; if (isFinite(o.tx) && isFinite(o.ty)) { a.tx = +o.tx; a.ty = +o.ty; } return a; }).filter(a => a.pts.length > 2);
  d.rivers = arr(raw.rivers).map(o => ({ id: id(o.id, 'r'), kind: one(o.kind, ['river', 'border'], 'river'), name: str(o.name), color: col(o.color, '#bfe0f2'), w: num(o.w, 18, 1, 200), at: num(o.at, 50, 0, 100), pts: pts(o.pts) })).filter(r => r.pts.length > 1);
  d.icons = arr(raw.icons).map(o => ({ id: id(o.id, 'i'), kind: kind(o.kind) ? o.kind : 'info', x: num(o.x, 0), y: num(o.y, 0), size: num(o.size, 24, 8, 200) }));
  d.texts = arr(raw.texts).map(o => ({ id: id(o.id, 't'), text: str(o.text, 'Text', 2000), x: num(o.x, 0), y: num(o.y, 0), size: num(o.size, 20, 6, 200), color: col(o.color, '#14171a'), bold: !!o.bold, bg: o.bg ? col(o.bg, '') : '' }));
  const g = raw.legend || {};
  d.legend = { on: g.on !== false, auto: g.auto === true, x: num(g.x, 0), y: num(g.y, 0), cols: num(Math.round(g.cols), 1, 1, 4), signs: g.signs !== false };
  return d;
};

/* ---- Eigene Symbole: fremdes SVG wird zerlegt und nur aus bekannten Formen neu zusammengesetzt ---- */
const NUM = /^[-+\d.eE,\s%]*$/, PAINT = /^(none|currentColor|#[0-9a-f]{3,8}|[a-z]{3,20}|rgb\([\d\s,.%]+\))$/i;
const ATTR = { d: /^[\sMmLlHhVvCcSsQqTtAaZz\d.,+\-eE]*$/, points: NUM, transform: /^(\s*(translate|scale|rotate|matrix|skewX|skewY)\([-+\d.eE,\s]*\)\s*,?)*$/, fill: PAINT, stroke: PAINT, 'stroke-linecap': /^(butt|round|square)$/, 'stroke-linejoin': /^(miter|round|bevel)$/, 'fill-rule': /^(evenodd|nonzero)$/, 'clip-rule': /^(evenodd|nonzero)$/ };
for (const a of ['x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit', 'opacity', 'fill-opacity', 'stroke-opacity']) ATTR[a] = NUM;
const SHAPES = new Set(['g', 'path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon']), DROP = new Set(['defs', 'clippath', 'mask', 'style', 'script', 'foreignobject', 'title', 'desc', 'metadata', 'symbol', 'pattern', 'filter']);
LW.cleanSvg = (src, keep) => {
  if (typeof src !== 'string' || src.length > 2e6) return null;
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g; let m, out = '', vb = null, drop = 0, open = 0, root = '', shapes = 0; const st = [];
  const attrs = (t, isRoot) => {
    let o = ''; const A = {}; for (const a of t.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) A[a[1]] = a[2] ?? a[3];
    if (A.style) for (const z of A.style.split(';')) { const [k, v] = z.split(':').map(x => x && x.trim()); if (k && v && ATTR[k] && !(k in A)) A[k] = v; }
    for (const [k, v0] of Object.entries(A)) { if (!ATTR[k] || (isRoot && !/^(fill|stroke)/.test(k))) continue; let v = v0.trim().replace(/^(-?[\d.]+)px$/, '$1'); if (v.length > 60000 || !ATTR[k].test(v)) continue; if ((k === 'fill' || k === 'stroke') && !keep && v !== 'none' && !/^transparent$/i.test(v)) v = 'currentColor'; o += ` ${k}="${v}"`; }
    return [o, A];
  };
  while ((m = re.exec(src))) {
    if (!m[2]) continue; const t = m[2].toLowerCase(), end = m[1] === '/', self = m[4] === '/';
    if (DROP.has(t)) { if (end) drop = Math.max(0, drop - 1); else if (!self) drop++; continue; } if (drop) continue;
    if (t === 'svg') { if (end || root !== '') continue; const [o, A] = attrs(m[3], true); root = o || ' '; const v = (A.viewBox || '').trim().split(/[\s,]+/).map(Number); vb = v.length === 4 && v.every(isFinite) && v[2] > 0 && v[3] > 0 ? v : [0, 0, parseFloat(A.width) || 24, parseFloat(A.height) || 24]; continue; }
    if (!SHAPES.has(t)) continue;
    if (end) { if (st[st.length - 1] === t) { st.pop(); out += `</${t}>`; } continue; }
    const [o, A] = attrs(m[3]); if (t === 'rect' && !keep && !A.fill && !A.stroke && !/fill/.test(A.style || '') && vb && parseFloat(A.width) >= vb[2] && parseFloat(A.height) >= vb[3]) continue; // unsichtbarer Hintergrund
    if (t !== 'g') shapes++; if (self || t !== 'g') out += `<${t}${o}/>`; else { out += `<g${o}>`; st.push('g'); } if (++open > 3000) return null;
  }
  while (st.length) out += `</${st.pop()}>`; if (out.length > 150000) return null; return shapes && vb ? { inner: `<g${root === ' ' ? '' : root}>${out}</g>`, vb } : null;
};
LW.glyph = o => {
  // Angaben eines Symbols prüfen; das Markup durchläuft beim Laden dieselbe Reinigung wie beim Import
  const v = Array.isArray(o.vb) && o.vb.length === 4 && o.vb.every(x => typeof x === 'number' && isFinite(x)) && o.vb[2] > 0 && o.vb[3] > 0 ? o.vb : [0, 0, 24, 24];
  const c = o.inner ? LW.cleanSvg(`<svg viewBox="${v.join(' ')}">${o.inner}</svg>`, !!o.keep) : null;
  return { name: str(o.name, 'Symbol', 60) || 'Symbol', inner: c ? c.inner.replace(/^<g><g/, '<g').replace(/<\/g><\/g>$/, '</g>') : '', vb: v, text: c ? '' : str(o.text, '', 5), shape: one(o.shape, ['square', 'circle', 'plate', 'none'], 'square'), bg: col(o.bg, '#0a5cb8'), fg: col(o.fg, '#ffffff'), pad: num(o.pad, 3.5, 0, 9), rot: num(o.rot, 0, -180, 180), sw: num(o.sw, 1, 0.4, 3), keep: !!o.keep, src: str(o.src, '', 120) };
};

/* ---- Hilfen für Linien und Zuordnung ---- */
LW.nextId = (doc, p) => {
  const all = { s: 'stations', l: 'lines', a: 'areas', r: 'rivers', i: 'icons', t: 'texts', w: 'links', x: 'glyphs' }[p];
  return p + (doc[all].reduce((m, o) => Math.max(m, +o.id.slice(1)), 0) + 1);
};
LW.key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
LW.tidy = r => r.filter((s, i) => i === 0 || s !== r[i - 1]);
LW.isRing = r => r.length > 3 && r[0] === r[r.length - 1];
// skip: Stationen auf der Trasse, an denen die Linie durchfährt
const skips = (l, s) => !!l.skip && l.skip.includes(s);
LW.fix = l => {
  l.routes = l.routes.map(r => { let q = LW.tidy(r); if (!LW.isRing(q)) { while (q.length && skips(l, q[0])) q = q.slice(1); while (q.length && skips(l, q[q.length - 1])) q = q.slice(0, -1); } return q; }).filter((r, i) => i === 0 || r.length);
  const all = new Set(l.routes.flat()); l.skip = [...new Set(l.skip || [])].filter(s => all.has(s)); return l;
};
LW.stopsOf = l => [...new Set(l.routes.flat())].filter(s => !skips(l, s));
LW.linesAt = (doc, sid) => doc.lines.filter(l => !skips(l, sid) && l.routes.some(r => r.includes(sid)));
LW.passAt = (doc, sid) => doc.lines.filter(l => skips(l, sid));
LW.isOpen = s => s.type === 'open';
LW.halts = (doc, l) => { const o = new Set(doc.stations.filter(LW.isOpen).map(s => s.id)); return LW.stopsOf(l).filter(s => !o.has(s)); };
LW.plain = s => s.name.replace(/\n/g, ' ') || (LW.isOpen(s) ? 'offenes Ende' : 'Ohne Namen');
LW.ends = l => {
  // Endstationen: Stationen mit nur einer Nachbarstation in dieser Linie
  const nb = new Map();
  for (const r of l.routes) r.forEach((s, i) => { const set = nb.get(s) || nb.set(s, new Set()).get(s); if (i) set.add(r[i - 1]); if (i < r.length - 1) set.add(r[i + 1]); });
  return [...nb].filter(([, v]) => v.size === 1).map(([k, v]) => ({ s: k, nb: [...v][0] }));
};
// Text für die Endstationen: „A – B“, bei Ästen „A – B / C“
LW.endText = (l, name) => {
  if (LW.isRing(l.routes[0])) return 'Ringlinie'; const e = LW.ends(l).map(x => x.s); if (!e.length) return '';
  const a = l.routes[0][0], first = e.includes(a) ? a : e[0], rest = e.filter(x => x !== first); return name(first) + (rest.length ? ' – ' + rest.map(name).join(' / ') : '');
};
LW.unassign = (l, sid) => {
  if (l.skip) l.skip = l.skip.filter(s => s !== sid);
  l.routes = l.routes.map((r, i) => {
    const ring = LW.isRing(r); let q = LW.tidy(r.filter(s => s !== sid));
    if (ring && q.length > 2 && q[0] !== q[q.length - 1]) q = [...q, q[0]];
    if (i > 0 && q.length < 2) q = [];
    return q;
  }).filter((r, i) => i === 0 || r.length);
};
LW.assign = (doc, l, sid) => {
  // an der Stelle einfügen, die den kleinsten Umweg macht
  if (skips(l, sid)) { l.skip = l.skip.filter(s => s !== sid); return; } if (LW.stopsOf(l).includes(sid)) return;
  const P = new Map(doc.stations.map(s => [s.id, s])), s = P.get(sid), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let best = { c: Infinity, r: 0, i: 0 };
  l.routes.forEach((r, ri) => {
    if (!r.length) { if (ri === 0 && l.routes.length === 1) best = { c: 0, r: 0, i: 0 }; return; }
    const ring = LW.isRing(r);
    if (!ring) { const c0 = D(s, P.get(r[0])), c1 = D(s, P.get(r[r.length - 1])); if (c1 <= best.c && ri === 0 || c1 < best.c) best = { c: c1, r: ri, i: r.length }; if (ri === 0 && c0 < best.c) best = { c: c0, r: ri, i: 0 }; }
    for (let i = 1; i < r.length; i++) { const a = P.get(r[i - 1]), b = P.get(r[i]), c = D(a, s) + D(s, b) - D(a, b); if (c < best.c) best = { c, r: ri, i }; }
  });
  l.routes[best.r].splice(best.i, 0, sid);
};
LW.removeStation = (doc, sid) => {
  doc.lines.forEach(l => LW.unassign(l, sid));
  doc.stations = doc.stations.filter(s => s.id !== sid);
  for (const k of Object.keys(doc.edges)) if (k.split('|').includes(sid)) delete doc.edges[k];
  doc.links = doc.links.filter(w => w.a !== sid && w.b !== sid);
};
LW.prune = doc => {
  doc.lines.forEach(LW.fix);
  const used = new Set(); doc.lines.forEach(l => l.routes.forEach(r => r.forEach((s, i) => { if (i) used.add(LW.key(r[i - 1], s)); })));
  const at = new Map(); for (const [k, e] of Object.entries(doc.edges)) if (e.only) { if (!at.size) doc.lines.forEach(l => l.routes.forEach(r => r.forEach((s, i) => { if (i) { const q = LW.key(r[i - 1], s); (at.get(q) || at.set(q, new Set()).get(q)).add(l.id); } }))); e.only = e.only.filter(x => at.get(k)?.has(x)); if (!e.only.length) for (const x of ['only', 'state', 'sev', 'note']) delete e[x]; }
  for (const k of Object.keys(doc.edges)) if (!used.has(k) || !Object.keys(doc.edges[k]).length) delete doc.edges[k];
};
/* Linie an vorhandene Strecke binden: zwischen zwei Halten den Weg anderer Linien übernehmen, ohne dort zu halten */
LW.bindPath = (doc, l, a, b, via) => {
  const other = doc.lines.filter(x => x !== l && (!via || x.id === via)), P = new Map(doc.stations.map(s => [s.id, s])), own = new Set(LW.stopsOf(l)), nb = new Map();
  const add = (x, y) => (nb.get(x) || nb.set(x, new Set()).get(x)).add(y);
  other.forEach(x => x.routes.forEach(r => r.forEach((s, i) => { if (i) { add(s, r[i - 1]); add(r[i - 1], s); } })));
  const D = new Map([[a, 0]]), prev = new Map(), open = new Set([a]);
  while (open.size) {
    let u = null; for (const x of open) if (u === null || D.get(x) < D.get(u)) u = x; open.delete(u); if (u === b) break;
    for (const v of nb.get(u) || []) { if (v !== b && (own.has(v) || LW.isOpen(P.get(v)))) continue; const d = D.get(u) + LW.dist(P.get(u), P.get(v)); if (d < (D.get(v) ?? Infinity) - 1e-9) { D.set(v, d); prev.set(v, u); open.add(v); } }
  }
  if (!prev.has(b)) return null; const out = [b]; while (out[0] !== a) out.unshift(prev.get(out[0])); return { path: out, len: D.get(b), direct: LW.dist(P.get(a), P.get(b)) };
};
LW.bindVia = (doc, l, key) => {
  // angeklickter Abschnitt einer anderen Linie: den Teil von l darüber führen, der den kleinsten Umweg macht
  const [u, v] = key.split('|'); let best = null; const own = new Set(LW.stopsOf(l)); const leg = (a, b) => (a === b ? { path: [a], len: 0 } : LW.bindPath(doc, l, a, b));
  l.routes.forEach((r, ri) => { for (const [i, j] of LW.pairs(l, ri)) for (const [x, y] of [[u, v], [v, u]]) {
    if ((own.has(x) && x !== r[i]) || (own.has(y) && y !== r[j])) continue; const A = leg(r[i], x), B = A && leg(y, r[j]); if (!B) continue; const p = [...A.path, ...B.path]; if (new Set(p).size < p.length) continue;
    const c = A.len + B.len - LW.dist(...[r[i], r[j]].map(q => doc.stations.find(s => s.id === q))); if (!best || c < best.c) best = { c, ri, i, j, p };
  } });
  if (!best) return null; const r = l.routes[best.ri], mid = best.p.slice(1, -1), a = r[best.i], b = r[best.j]; r.splice(best.i + 1, best.j - best.i - 1, ...mid); l.skip = [...new Set([...(l.skip || []), ...mid])]; LW.fix(l); return { a, b, n: mid.length };
};
LW.pairs = (l, ri) => { const r = l.routes[ri], o = []; let p = null; r.forEach((s, i) => { if (skips(l, s)) return; if (p !== null) o.push([p, i]); p = i; }); return o; };
LW.bind = (doc, l, o = {}) => {
  // o.from/o.to: Bereich zwischen zwei Halten (sonst ganze Linie), o.via: nur entlang dieser Linie, o.max: größter Umweg
  let n = 0;
  l.routes.forEach((r, ri) => {
    let lo = -1, hi = r.length; if (o.from) { const i = r.indexOf(o.from), j = r.indexOf(o.to); if (i < 0 || j < 0) return; lo = Math.min(i, j); hi = Math.max(i, j); }
    for (const [i, j] of LW.pairs(l, ri).reverse()) {
      if (i < lo || j > hi) continue; const w = LW.bindPath(doc, l, r[i], r[j], o.via); if (!w || (o.max && w.len > o.max * w.direct + 1)) continue;
      const mid = w.path.slice(1, -1), old = r.slice(i + 1, j); if (mid.join() === old.join()) continue; r.splice(i + 1, j - i - 1, ...mid); l.skip = [...new Set([...(l.skip || []), ...mid])]; n++;
    }
  });
  LW.fix(l); return n;
};
LW.unbind = (l, a, b) => { let n = 0; l.routes = l.routes.map((r, ri) => { const drop = new Set(); for (const [i, j] of LW.pairs(l, ri)) if (!a || (r[i] === a && r[j] === b) || (r[i] === b && r[j] === a)) for (let q = i + 1; q < j; q++) { drop.add(q); n++; } return r.filter((_, i) => !drop.has(i)); }); LW.fix(l); return n; };
LW.track = (doc, k, l) => { const e = doc.edges[k]; return e && e.state && (!l || !e.only || e.only.includes(l.id)) ? e.state : 'ok'; };
LW.findPath = (doc, a, b) => {
  // kürzester Weg über vorhandene Abschnitte
  const nb = {}, P = new Map(doc.stations.map(s => [s.id, s]));
  doc.lines.forEach(l => l.routes.forEach(r => r.forEach((s, i) => { if (i) { (nb[s] ||= new Set()).add(r[i - 1]); (nb[r[i - 1]] ||= new Set()).add(s); } })));
  const dist = { [a]: 0 }, prev = {}, open = new Set([a]);
  while (open.size) {
    let u = null; for (const x of open) if (u === null || dist[x] < dist[u]) u = x; open.delete(u); if (u === b) break;
    for (const v of nb[u] || []) { const d = dist[u] + Math.hypot(P.get(u).x - P.get(v).x, P.get(u).y - P.get(v).y); if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; open.add(v); } }
  }
  if (prev[b] === undefined) return null; const out = [b]; while (out[0] !== a) out.unshift(prev[out[0]]); return out;
};

/* ---- Fahrzeiten und Verbindungssuche ---- */
LW.ride = (doc, a, b, l) => (doc.edges[LW.key(a, b)]?.min || doc.set.ride) * (l?.pace || 1);
LW.lineTime = (doc, l) => Math.round(l.routes[0].reduce((t, s, i, r) => (i ? t + LW.ride(doc, r[i - 1], s, l) : t), 0) * 2) / 2;
LW.trip = (doc, from, to) => {
  // Zustand: Station + benutzte Linie ('' = zu Fuß / am Bahnsteig)
  const st = new Map(doc.stations.map(s => [s.id, s])), open = s => st.get(s).state === 'ok' && !LW.isOpen(st.get(s)), LN = new Map(doc.lines.map(l => [l.id, l])), halt = (l, s) => !l || !skips(LN.get(l), s), adj = new Map(), add = (a, x) => (adj.get(a) || adj.set(a, []).get(a)).push(x);
  if (!open(from) || !open(to)) return null;
  doc.lines.forEach(l => { if (l.style !== 'hollow') l.routes.forEach(r => r.forEach((s, i) => { if (!i) return; const p = r[i - 1], k = LW.key(p, s), t = LW.track(doc, k, l), e = doc.edges[k] || {}; if (t === 'plan' || t === 'closed') return; const m = LW.ride(doc, p, s, l), fw = !e.dir || (e.dir === 1) === k.startsWith(p + '|'), bw = !e.dir || !fw; if (fw) add(p, { to: s, l: l.id, m }); if (bw) add(s, { to: p, l: l.id, m }); })); });
  // Ersatzverkehr fährt auf gesperrten Abschnitten in doppelter Zeit
  for (const [k, e] of Object.entries(doc.edges)) if (e.state === 'closed' && e.sev) { const [a, b] = k.split('|'), m = (e.min || doc.set.ride) * 2; add(a, { to: b, w: 'sev', m }); add(b, { to: a, w: 'sev', m }); }
  doc.links.forEach(w => { add(w.a, { to: w.b, w: w.id, m: w.min }); add(w.b, { to: w.a, w: w.id, m: w.min }); });
  const key = (s, l) => s + '/' + l, D = new Map([[key(from, ''), 0]]), prev = new Map(), done = new Set(), Q = [{ s: from, l: '', c: 0, first: true }];
  while (Q.length) {
    let bi = 0; for (let i = 1; i < Q.length; i++) if (Q[i].c < Q[bi].c) bi = i; const q = Q.splice(bi, 1)[0], k = key(q.s, q.l); if (done.has(k)) continue; done.add(k);
    if (q.s === to && halt(q.l, to)) { const legs = []; let c = k; while (prev.has(c)) { const p = prev.get(c); legs.unshift(p); c = p.k; }
      const out = []; for (const g of legs) { const z = out[out.length - 1]; if (z && ((g.x.l && z.l === g.x.l) || (g.x.w === 'sev' && z.w === 'sev'))) { z.stops.push(g.x.to); z.min += g.x.m; } else out.push({ l: g.x.l || null, w: g.x.w || null, min: g.x.m, stops: [g.s, g.x.to] }); }
      const rides = out.filter(o => o.l).length; return { legs: out, min: q.c, changes: Math.max(0, rides - 1) }; }
    for (const x of adj.get(q.s) || []) {
      const nl = x.l || '', sw = nl !== q.l && !!nl; if ((sw || !nl) && (!open(q.s) || !halt(q.l, q.s))) continue; if (sw && !halt(nl, q.s)) continue; if (!nl && !open(x.to) && x.w !== 'sev') continue;
      // Umsteigezeit nur zwischen zwei Fahrten, nicht beim ersten Einsteigen; winziger Zuschlag bevorzugt weniger Umstiege
      const c = q.c + x.m + (sw && q.rode ? doc.set.change + 1e-4 : 0), n = key(x.to, nl); if (c < (D.get(n) ?? Infinity) - 1e-9) { D.set(n, c); prev.set(n, { k, s: q.s, x }); Q.push({ s: x.to, l: nl, c, rode: q.rode || !!nl }); }
    }
  }
  return null;
};
/* ---- Teile kopieren und einfügen (auch ganze Pläne) ---- */
LW.extract = (doc, sel) => {
  const has = k => new Set(sel.filter(s => s.k === k).map(s => s.id)), S = has('station'), c = o => JSON.parse(JSON.stringify(o)), f = LW.blank();
  f.stations = c(doc.stations.filter(s => S.has(s.id))); f.links = c(doc.links.filter(w => S.has(w.a) && S.has(w.b)));
  for (const [n, k] of [['icons', 'icon'], ['texts', 'text'], ['areas', 'area'], ['rivers', 'river']]) { const h = has(k); f[n] = c(doc[n].filter(o => h.has(o.id))); }
  for (const [k, e] of Object.entries(doc.edges)) if (k.split('|').every(x => S.has(x))) f.edges[k] = c(e);
  doc.lines.forEach(l => { const R = []; l.routes.forEach(r => { let run = []; for (const s of [...r, null]) { if (S.has(s)) run.push(s); else { if (run.length > 1) R.push(run); run = []; } } }); if (R.length) f.lines.push({ ...c(l), routes: R }); });
  f.lines.forEach(LW.fix); const used = new Set([...f.stations.flatMap(s => s.icons), ...f.icons.map(i => i.kind)]); f.glyphs = c(doc.glyphs.filter(g => used.has(g.id)));
  return f;
};
LW.insert = (doc, f, dx, dy, join) => {
  // neue Kennungen vergeben, damit nichts Vorhandenes überschrieben wird. join: gleiche Linie weiterverwenden
  const sel = [], M = new Map(), mv = p => ({ ...p, x: p.x + dx, y: p.y + dy });
  const same = g => JSON.stringify({ ...g, id: 0 }), G = k => M.get(k) || k; // gleiche Symbole nicht doppelt anlegen
  for (const g of f.glyphs || []) { const o = doc.glyphs.find(x => same(x) === same(g)), id = o ? o.id : LW.nextId(doc, 'x'); M.set(g.id, id); if (!o) doc.glyphs.push({ ...g, id }); }
  for (const s of f.stations) { const id = LW.nextId(doc, 's'); M.set(s.id, id); doc.stations.push({ ...mv(s), icons: s.icons.map(G), id }); sel.push({ k: 'station', id }); }
  for (const l of f.lines) {
    const routes = l.routes.map(r => r.map(x => M.get(x))), old = join && doc.lines.find(x => x.id === l.id && x.num === l.num);
    const id = old ? old.id : LW.nextId(doc, 'l'); M.set(l.id, id);
    if (old) { if (!old.routes[0].length) old.routes = routes; else old.routes.push(...routes); old.skip = [...(old.skip || []), ...(l.skip || []).map(x => M.get(x))]; } else doc.lines.push({ ...l, id, routes, skip: (l.skip || []).map(x => M.get(x)) });
  }
  for (const [k, e] of Object.entries(f.edges)) { const [a, b] = k.split('|'), A = M.get(a), B = M.get(b), n = LW.key(A, B), o = { ...e }; if (e.pts) { o.pts = e.pts.map(mv); if (!n.startsWith(A + '|')) o.pts.reverse(); } if (e.dir && !n.startsWith(A + '|')) o.dir = -e.dir; if (e.only) o.only = e.only.map(x => M.get(x)).filter(Boolean); if (e.order) o.order = e.order.map(x => M.get(x)).filter(Boolean); doc.edges[n] = o; }
  for (const w of f.links) doc.links.push({ ...w, id: LW.nextId(doc, 'w'), a: M.get(w.a), b: M.get(w.b) });
  for (const [n, k, p] of [['areas', 'area', 'a'], ['rivers', 'river', 'r'], ['icons', 'icon', 'i'], ['texts', 'text', 't']]) for (const o of f[n]) {
    const q = { ...(o.pts ? { ...o, pts: o.pts.map(mv) } : mv(o)), id: LW.nextId(doc, p) }; if (o.tx !== undefined) { q.tx += dx; q.ty += dy; } if (n === 'icons') q.kind = G(o.kind); doc[n].push(q); sel.push({ k, id: q.id });
  }
  return sel;
};

/* ---- Geometrie ---- */
const V = (a, b) => { const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
const cross = (a, b) => a.x * b.y - a.y * b.x, dot = (a, b) => a.x * b.x + a.y * b.y;
const ang = (a, b) => Math.abs(Math.atan2(cross(a, b), dot(a, b)));
LW.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
LW.octi = (p, q, bend) => {
  const dx = q.x - p.x, dy = q.y - p.y, ax = Math.abs(dx), ay = Math.abs(dy), m = Math.min(ax, ay), sx = Math.sign(dx), sy = Math.sign(dy);
  if (m < 0.5 || Math.abs(ax - ay) < 0.5) return [p, q];
  if (bend === 'z') { const rx = (dx - sx * m) / 2, ry = (dy - sy * m) / 2; return [p, { x: p.x + rx, y: p.y + ry }, { x: q.x - rx, y: q.y - ry }, q]; }
  return bend === 'b' ? [p, { x: q.x - sx * m, y: q.y - sy * m }, q] : [p, { x: p.x + sx * m, y: p.y + sy * m }, q];
};
LW.route = (a, b, mode, bend, before, after) => {
  if (mode === 'free') return [a, b];
  if (bend && bend !== 'auto') return LW.octi(a, b, bend);
  const cost = p => { let c = 0; const f = t => t * t + (t > 1.7 ? 6 : 0); if (before) c += f(ang(V(before, a), V(p[0], p[1]))); if (after) c += f(ang(V(p[p.length - 2], p[p.length - 1]), V(b, after))); return c; };
  const A = LW.octi(a, b, 'a'), B = LW.octi(a, b, 'b'); return cost(B) < cost(A) - 1e-6 ? B : A;
};
const clean = p => p.filter((q, i) => i === 0 || LW.dist(q, p[i - 1]) > 0.01);
const offsetLine = (p, o) => {
  if (!o) return p.map(q => ({ ...q }));
  const n = []; for (let i = 0; i < p.length - 1; i++) { const d = V(p[i], p[i + 1]); n.push({ x: -d.y, y: d.x }); }
  return p.map((q, i) => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = Math.max(0.25, 1 + dot(a, b));
    return { x: q.x + (a.x + b.x) / k * o, y: q.y + (a.y + b.y) / k * o };
  });
};
const R1 = v => Math.round(v * 100) / 100;
LW.roundPath = (p, r, closed) => {
  // r: Zahl oder Funktion(Index, Drehrichtung)
  const n = p.length; if (n < 2) return '';
  const rad = (i, t) => (typeof r === 'function' ? r(i, t) : r);
  let d = ''; const corner = (a, c, b, i, first) => {
    const d1 = V(a, c), d2 = V(c, b), th = ang(d1, d2), t = Math.sign(cross(d1, d2));
    const R = Math.max(0, rad(i, t)); let cut = R * Math.tan(th / 2);
    if (th < 0.02 || th > 2.7 || R < 0.5) return (first ? 'M' : 'L') + R1(c.x) + ' ' + R1(c.y);
    const lim = Math.min(LW.dist(a, c), LW.dist(c, b)) / 2; let q = R; if (cut > lim) { cut = lim; q = cut / Math.tan(th / 2); }
    return (first ? 'M' : 'L') + R1(c.x - d1.x * cut) + ' ' + R1(c.y - d1.y * cut) + 'A' + R1(q) + ' ' + R1(q) + ' 0 0 ' + (t > 0 ? 1 : 0) + ' ' + R1(c.x + d2.x * cut) + ' ' + R1(c.y + d2.y * cut);
  };
  if (closed) { for (let i = 0; i < n; i++) d += corner(p[(i + n - 1) % n], p[i], p[(i + 1) % n], i, i === 0); return d + 'Z'; }
  d = 'M' + R1(p[0].x) + ' ' + R1(p[0].y);
  for (let i = 1; i < n - 1; i++) d += corner(p[i - 1], p[i], p[i + 1], i);
  return d + 'L' + R1(p[n - 1].x) + ' ' + R1(p[n - 1].y);
};
LW.outline = (h, r) => {
  // Umriss mit Abstand r um eine konvexe Hülle, damit sich Stationszeichen auch stricheln lassen
  if (h.length === 1) return `M${R1(h[0].x - r)} ${R1(h[0].y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  let ar = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; ar += p.x * q.y - q.x * p.y; }); const s = ar < -1e-6 ? -1 : 1; let d = '';
  h.forEach((p, i) => { const q = h[(i + 1) % h.length], u = V(p, q), nx = u.y * s * r, ny = -u.x * s * r; d += (i ? `A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ` : 'M') + R1(p.x + nx) + ' ' + R1(p.y + ny) + 'L' + R1(q.x + nx) + ' ' + R1(q.y + ny); });
  const u = V(h[0], h[1 % h.length]); return d + `A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${R1(h[0].x + u.y * s * r)} ${R1(h[0].y - u.x * s * r)}Z`;
};
LW.plen = p => { let n = 0; for (let i = 1; i < p.length; i++) n += LW.dist(p[i], p[i - 1]); return n; };
LW.along = (p, at) => { for (let i = 1; i < p.length; i++) { const l = LW.dist(p[i], p[i - 1]); if (at <= l || i === p.length - 1) { const t = l ? Math.min(1, at / l) : 0; return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t, d: V(p[i - 1], p[i]) }; } at -= l; } return { ...p[0], d: { x: 1, y: 0 } }; };
LW.offset = (p, o) => offsetLine(p, o);
LW.hull = p => {
  const q = [...p].sort((a, b) => a.x - b.x || a.y - b.y); if (q.length < 3) return q;
  const half = s => { const h = []; for (const c of s) { while (h.length > 1 && (h[h.length - 1].x - h[h.length - 2].x) * (c.y - h[h.length - 2].y) - (h[h.length - 1].y - h[h.length - 2].y) * (c.x - h[h.length - 2].x) <= 1e-6) h.pop(); h.push(c); } h.pop(); return h; };
  return [...half(q), ...half([...q].reverse())];
};
LW.segDist = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / l)) : 0; return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y); };
LW.polyDist = (p, q, closed) => { let m = Infinity, at = 0; const n = q.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const d = LW.segDist(p, q[i], q[(i + 1) % n]); if (d < m) { m = d; at = i; } } if (n === 1) m = LW.dist(p, q[0]); return { d: m, i: at }; };
LW.inside = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i].y > p.y) !== (q[j].y > p.y) && p.x < (q[j].x - q[i].x) * (p.y - q[i].y) / (q[j].y - q[i].y) + q[i].x) c = !c; return c; };
// Länge eines Segments innerhalb eines Rechtecks
const clipLen = (a, b, x0, y0, x1, y1) => {
  let t0 = 0, t1 = 1; const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dy, a.y - y0], [dy, y1 - a.y]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return 0; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return 0; } }
  return Math.max(0.01, (t1 - t0) * Math.hypot(dx, dy));
};

/* ---- Gesamtlayout ---- */
LW.measure = (t, size) => t.length * size * 0.55; // wird im Programm durch echte Textmessung ersetzt
LW.lineW = (doc, l) => doc.set.lineW * l.w;
LW.edgePts = (doc, P, k, ctx) => {
  const [a, b] = k.split('|'), e = doc.edges[k] || {}, mode = e.mode || doc.set.mode, w = [P.get(a), ...(e.pts || []), P.get(b)].map(q => ({ x: q.x, y: q.y }));
  const out = [w[0]];
  for (let i = 0; i < w.length - 1; i++) out.push(...LW.route(w[i], w[i + 1], mode, e.bend, i ? w[i - 1] : ctx?.before, i < w.length - 2 ? w[i + 2] : ctx?.after).slice(1));
  const c = clean(out); return c.length < 2 ? [w[0], { x: w[0].x + 0.01, y: w[0].y }] : c;
};
// keep: Map Station → bisherige Namenslage; diese Namen bleiben beim Ziehen, wo sie sind
LW.layout = (doc, keep) => {
  const P = new Map(doc.stations.map(s => [s.id, s])), E = new Map(), set = doc.set;
  /* 1. Abschnitte (Station zu Station) sammeln */
  doc.lines.forEach((l, li) => l.routes.forEach((r, ri) => {
    for (let i = 1; i < r.length; i++) {
      const k = LW.key(r[i - 1], r[i]); let e = E.get(k);
      if (!e) { const f = k.startsWith(r[i - 1] + '|'), n0 = P.get(r[i - 2]), n1 = P.get(r[i + 1]); E.set(k, e = { k, a: k.split('|')[0], b: k.split('|')[1], lines: [], draw: [], ctx: f ? { before: n0, after: n1 } : { before: n1, after: n0 } }); }
      if (!e.lines.includes(li)) e.lines.push(li);
    }
  }));
  for (const e of E.values()) e.pts = LW.edgePts(doc, P, e.k, e.ctx);
  /* 2. Gemeinsame Trassen finden. Entscheidend ist der Verlauf, nicht die Haltefolge: Jeder Abschnitt wird
        in Teilstücke zerlegt, sodass deckungsgleiche Stücke verschiedener Linien dasselbe Teilstück benutzen. */
  const nodes = [], cells = new Map(), CELL = 4, cid = (x, y) => x * 73856093 ^ y * 19349663;
  const node = p => {
    const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL);
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const i of cells.get(cid(x, y)) || []) if (Math.abs(nodes[i].x - p.x) < 1.5 && Math.abs(nodes[i].y - p.y) < 1.5) return i;
    const i = nodes.push({ x: p.x, y: p.y }) - 1, c = cid(cx, cy); (cells.get(c) || cells.set(c, []).get(c)).push(i); return i;
  };
  doc.stations.forEach(node);
  const segs = [], tol = set.lineW;
  for (const e of E.values()) for (let i = 1; i < e.pts.length; i++) {
    const p = e.pts[i - 1], q = e.pts[i], u = V(p, q);
    segs.push({ e, i, p, q, u, len: LW.dist(p, q), cut: [], x0: Math.min(p.x, q.x) - tol, x1: Math.max(p.x, q.x) + tol, y0: Math.min(p.y, q.y) - tol, y1: Math.max(p.y, q.y) + tol });
  }
  const order = [...segs].sort((a, b) => a.x0 - b.x0), minLen = Math.max(4, set.lineW * 0.8);
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length && order[j].x0 <= order[i].x1; j++) {
    const S = order[i], T = order[j]; if (S.e === T.e || S.y1 < T.y0 || T.y1 < S.y0 || Math.abs(cross(S.u, T.u)) > 0.1) continue;
    const at = (Z, p) => { const x = p.x - Z.p.x, y = p.y - Z.p.y; return { t: x * Z.u.x + y * Z.u.y, d: Math.abs(x * Z.u.y - y * Z.u.x), p }; };
    const ts = [at(S, T.p), at(S, T.q)].sort((a, b) => a.t - b.t), ss = [at(T, S.p), at(T, S.q)];
    if (Math.min(ts[1].t, S.len) - Math.max(ts[0].t, 0) < minLen) continue;
    // Abstand an beiden Enden der Überlappung prüfen
    const ends = [...ts.filter(q => q.t > -0.01 && q.t < S.len + 0.01), ...ss.filter(q => q.t > -0.01 && q.t < T.len + 0.01)]; if (ends.some(q => q.d > tol)) continue;
    ts.forEach(q => { if (q.t > 1 && q.t < S.len - 1) S.cut.push(q); }); ss.forEach(q => { if (q.t > 1 && q.t < T.len - 1) T.cut.push(q); });
  }
  const atoms = new Map(), ak = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
  for (const e of E.values()) e.chain = [node(e.pts[0])];
  for (const s of segs) { s.cut.sort((a, b) => a.t - b.t); const c = s.e.chain; for (const n of [...s.cut.map(q => node(q.p)), node(s.q)]) if (n !== c[c.length - 1]) c.push(n); }
  /* Linien als Folge von Teilstücken; stop = Station, an der die Linie hält */
  const X = doc.lines.map((l, li) => l.routes.map((r, ri) => {
    const halt = s => (skips(l, s) ? undefined : s), out = r.length ? [{ n: node(P.get(r[0])), rt: r[0], stop: halt(r[0]), e: null }] : [];
    for (let i = 1; i < r.length; i++) { const e = E.get(LW.key(r[i - 1], r[i])), c = e.a === r[i - 1] ? e.chain : [...e.chain].reverse(); for (let q = 1; q < c.length; q++) out.push({ n: c[q], e }); if (c.length > 1) { out[out.length - 1].rt = r[i]; out[out.length - 1].stop = halt(r[i]); } }
    for (let i = 1; i < out.length; i++) {
      const a = out[i - 1].n, b = out[i].n, k = ak(a, b); let t = atoms.get(k); if (!t) atoms.set(k, t = { a: Math.min(a, b), b: Math.max(a, b), use: [], o: 0, es: new Set() });
      t.es.add(out[i].e); if (!t.use.some(u => u.li === li)) t.use.push({ li, ri, i, d: a < b ? 1 : -1 });
    }
    return out;
  }));
  const atom = (a, b) => atoms.get(ak(a, b)), dirAt = (t, from) => (from === t.a ? V(nodes[t.a], nodes[t.b]) : V(nodes[t.b], nodes[t.a]));
  /* 3. Einheitliche Richtung entlang der Linien, damit Bündel nicht springen */
  X.forEach(L => L.forEach(r => {
    const s = []; for (let i = 1; i < r.length; i++) s.push([atom(r[i - 1].n, r[i].n), r[i - 1].n < r[i].n ? 1 : -1]);
    const f = s.find(([t]) => t.o); let cur = f ? f[0].o * f[1] : 1;
    for (const [t, d] of s) { if (t.o) cur = t.o * d; else t.o = cur * d; }
  }));
  /* 4. Reihenfolge im Bündel: wer links abzweigt, liegt links; durchfahrende Linien liegen außen */
  const where = new Map(); doc.stations.forEach(s => where.set(node(s), s.id));
  const thru = X.map(L => L.reduce((c, r) => c + r.filter(q => !q.stop && where.has(q.n)).length, 0));
  const walk = (ta, u1, u2, fwd) => {
    const r1 = X[u1.li][u1.ri], r2 = X[u2.li][u2.ri], s1 = u1.d * ta.o * fwd, s2 = u2.d * ta.o * fwd; let i1 = s1 > 0 ? u1.i : u1.i - 1, i2 = s2 > 0 ? u2.i : u2.i - 1, t = ta;
    for (let g = 0; g < 4000; g++) {
      const at = r1[i1].n, n1 = r1[i1 + s1]?.n, n2 = r2[i2 + s2]?.n; if (n1 === undefined || n2 === undefined) return 0;
      if (n1 === n2) { t = atom(at, n1); i1 += s1; i2 += s2; continue; }
      const inn = dirAt(t, at), d0 = { x: -inn.x, y: -inn.y }, w = n => { const d = dirAt(atom(at, n), at); return Math.atan2(cross(d0, d), dot(d0, d)); };
      const df = w(n1) - w(n2); return Math.abs(df) < 0.02 ? 0 : Math.sign(df) * fwd;
    }
    return 0;
  };
  for (const t of atoms.values()) {
    const sc = t.use.map(u => ({ u, w: 0 }));
    for (let i = 0; i < sc.length; i++) for (let j = i + 1; j < sc.length; j++) { const c = walk(t, sc[i].u, sc[j].u, 1) || walk(t, sc[i].u, sc[j].u, -1) || Math.sign(thru[sc[i].u.li] - thru[sc[j].u.li]) || Math.sign(sc[i].u.li - sc[j].u.li); sc[i].w += c; sc[j].w -= c; }
    sc.sort((a, b) => a.w - b.w || a.u.li - b.u.li);
    let man = null; for (const e of t.es) man ||= doc.edges[e.k]?.order;
    if (man) { const ix = x => { const i = man.indexOf(doc.lines[x.u.li].id); return i < 0 ? 99 : i; }; sc.sort((a, b) => ix(a) - ix(b)); }
    t.use = sc.map(x => x.u);
    const ws = t.use.map(u => LW.lineW(doc, doc.lines[u.li])); t.w = ws.reduce((a, b) => a + b, 0) + set.gap * (ws.length - 1);
    let x = -t.w / 2; t.use.forEach((u, i) => { u.off = x + ws[i] / 2; x += ws[i] + set.gap; }); t.p = nodes[t.a]; t.q = nodes[t.b];
  }
  /* 5. Linienzüge und Haltepunkte */
  const at = new Map(doc.stations.map(s => [s.id, { pts: [], ends: [], lines: new Set() }])), paths = [], served = new Map();
  X.forEach((L, li) => L.forEach(r => r.forEach(q => { if (q.stop) (served.get(q.stop) || served.set(q.stop, new Set()).get(q.stop)).add(li); })));
  const J = (s, d1, o1, d2, o2, open, l1, l2) => {
    const n1 = { x: -d1.y, y: d1.x }, n2 = { x: -d2.y, y: d2.x }, det = cross(n1, n2), A = { x: s.x + n1.x * o1, y: s.y + n1.y * o1 }, B = { x: s.x + n2.x * o2, y: s.y + n2.y * o2 };
    if (Math.abs(det) > 0.3) { const v = { x: (o1 * n2.y - o2 * n1.y) / det, y: (o2 * n1.x - o1 * n2.x) / det }; if (Math.hypot(v.x, v.y) < 2.5 * Math.max(Math.abs(o1), Math.abs(o2)) + 0.1) return [{ x: s.x + v.x, y: s.y + v.y }]; }
    const g = LW.dist(A, B); if (g < 0.6) return [{ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }];
    if (open) { const h1 = Math.min(g * 1.3, l1 * 0.4), h2 = Math.min(g * 1.3, l2 * 0.4); return [{ x: A.x - d1.x * h1, y: A.y - d1.y * h1 }, { x: B.x + d2.x * h2, y: B.y + d2.y * h2 }]; } // sanfter Spurwechsel auf freier Strecke
    return [A, B];
  };
  X.forEach((L, li) => L.forEach(r => {
    if (!r.length) return; const n = r.length;
    const note = (sid, ps, d) => { const a = at.get(sid); a.lines.add(li); ps.forEach(p => a.pts.push({ x: p.x, y: p.y, li, d })); };
    if (n === 1) { const p = nodes[r[0].n]; note(r[0].stop, [p], { x: 1, y: 0 }); return; }
    const G = []; for (let i = 1; i < n; i++) { const t = atom(r[i - 1].n, r[i].n), u = t.use.find(q => q.li === li), f = r[i - 1].n === t.a; G.push({ d: V(nodes[r[i - 1].n], nodes[r[i].n]), off: u.off * t.o * (f ? 1 : -1), max: t.w / 2, len: LW.dist(t.p, t.q) }); }
    const ring = n > 3 && r[0].n === r[n - 1].n, side = (p, g) => ({ x: p.x - g.d.y * g.off, y: p.y + g.d.x * g.off }), out = [], meta = [], joints = [];
    for (let i = 0; i < n; i++) {
      const p = nodes[r[i].n]; let g1 = G[i - 1], g2 = G[i], js; if (ring && i === 0) g1 = G[n - 2]; if (ring && i === n - 1) g2 = G[0];
      if (!g1 || !g2) js = [side(p, g1 || g2)]; else js = J(p, g1.d, g1.off, g2.d, g2.off, !(r[i].stop && served.get(r[i].stop).size > 1), g1.len, g2.len);
      if (r[i].stop) { const m = g1 && g2 ? { x: g1.d.x + g2.d.x, y: g1.d.y + g2.d.y } : (g1 || g2).d, ml = Math.hypot(m.x, m.y), open = js.length > 1 && served.get(r[i].stop).size < 2; if (!(ring && i === n - 1)) note(r[i].stop, open ? [{ x: (js[0].x + js[1].x) / 2, y: (js[0].y + js[1].y) / 2 }] : js, ml > 0.2 ? { x: m.x / ml, y: m.y / ml } : (g2 || g1).d); }
      joints.push([out.length, out.length + js.length - 1]);
      const cl = ring && i === n - 1 ? js.slice(0, 1) : ring && i === 0 ? js.slice(-1) : js; if (cl.length < js.length) joints[i] = [out.length, out.length];
      cl.forEach(q => { out.push(q); meta.push({ st: r[i].rt, off: g1 ? g1.off : g2.off, max: Math.max(g1?.max || 0, g2?.max || 0), jog: js.length > 1 }); });
    }
    const cuts = []; let from = 0; for (let i = 1; i < n; i++) if (r[i].rt) { const sk = LW.track(doc, r[i].e.k, doc.lines[li]), z = cuts[cuts.length - 1]; if (z && z.state === sk) z.b = joints[i][0]; else cuts.push({ state: sk, a: from ? joints[from][1] : 0, b: joints[i][0] }); if (i === n - 1) cuts[cuts.length - 1].b = out.length - 1; const e = r[i].e; if (!e.draw.some(q => q.li === li)) e.draw.push({ li, pts: out.slice(joints[from][1], joints[i][0] + 1) }); from = i; }
    const free = set.mode === 'free' ? 2 : 1;
    const rad = o => (i, t) => { const m = meta[i + o]; return m.jog ? set.lineW : m.st ? set.radius * 0.5 : Math.max(set.radius * free, m.max + 3) - t * m.off; }, w = LW.lineW(doc, doc.lines[li]), tips = [];
    // offene Enden: Linie kürzen und Spitze merken
    if (!ring) for (const end of [0, 1]) {
      const q = r[end ? n - 1 : 0], s = q.stop && P.get(q.stop); if (!s || !LW.isOpen(s)) continue; const p = end ? out[out.length - 1] : out[0], g = end ? out[out.length - 2] : out[0 + 1], d = V(g, p), len = LW.dist(g, p), many = atom(r[end ? n - 2 : 0].n, r[end ? n - 1 : 1].n).use.length > 1;
      const cut = Math.min(len * 0.8, s.tip === 'arrow' ? w * (many ? 1.1 : 1.7) : s.tip === 'fade' ? Math.max(46, w * 5) : s.tip === 'cut' ? w * 4 : 0), b = { x: p.x - d.x * cut, y: p.y - d.y * cut }; tips.push({ tip: s.tip, p: { ...p }, b, d, w, many, sid: s.id }); if (cut) { if (end) out[out.length - 1] = b; else out[0] = b; }
    }
    if (!cuts.length) cuts.push({ state: 'ok', a: 0, b: out.length - 1 });
    paths.push({ li, pts: out, tips, runs: cuts.map(c => ({ state: c.state, d: LW.roundPath(out.slice(c.a, c.b + 1), rad(c.a)) })), one: cuts.length === 1 });
  }));
  for (const e of E.values()) { // Linien auf dieser Trasse, in gezeichneter Reihenfolge
    const all = new Map(); for (let i = 1; i < e.chain.length; i++) { const t = atom(e.chain[i - 1], e.chain[i]); t.use.forEach((u, q) => { const v = all.get(u.li); if (!v || t.use.length > v.n) all.set(u.li, { q, n: t.use.length }); }); }
    e.use = [...all].sort((a, b) => a[1].q - b[1].q).map(([li]) => ({ li })); e.w = Math.max(...e.lines.map(li => LW.lineW(doc, doc.lines[li])));
  }
  const near = new Map(); for (const t of atoms.values()) for (const [n, m] of [[t.a, t.b], [t.b, t.a]]) { const d = V(nodes[n], nodes[m]), x = Math.abs(d.y) * t.w / 2, y = Math.abs(d.x) * t.w / 2, o = near.get(n); if (o) { o.x = Math.max(o.x, x); o.y = Math.max(o.y, y); } else near.set(n, { x, y }); }
  /* 6. Stationen: Form und Ausdehnung */
  const M = new Map();
  doc.lines.forEach((l, li) => LW.ends(l).forEach(({ s, nb }) => { const e = E.get(LW.key(s, nb)); if (e && e.chain.length > 1) { const c = e.a === s ? e.chain : [...e.chain].reverse(), d = V(nodes[c[0]], nodes[c[1]]); at.get(s).ends.push({ li, out: { x: -d.x, y: -d.y } }); } }));
  for (const s of doc.stations) {
    const a = at.get(s.id), n = a.lines.size; let type = s.type;
    if (type === 'auto') type = n === 0 ? 'none' : n > 1 || a.ends.length ? 'inter' : set.stop; else if (n === 0) type = 'none';
    const p = a.pts.length ? a.pts : [{ x: s.x, y: s.y, li: -1, d: { x: 1, y: 0 } }], h = LW.hull(p.filter((q, i) => p.findIndex(z => LW.dist(z, q) < 0.5) === i));
    const lw = Math.max(...[...a.lines].map(i => LW.lineW(doc, doc.lines[i])), set.lineW * 0.6);
    const r = type === 'hub' ? lw * 0.5 + 6.5 : type === 'inter' ? lw * 0.5 + 2.6 : type === 'none' ? set.lineW * 0.55 : lw * 0.5;
    let xs = h.map(q => q.x), ys = h.map(q => q.y), hull = h, rr = r;
    if (type === 'box') { // Kasten so groß wie der Name, mindestens aber so breit wie das Linienbündel
      if (s.hide || set.hide.includes('names') || !s.name.trim()) type = 'inter';
      else { const t = LW.textSize(doc, s), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, w = Math.max(t.W + 12, Math.max(...xs) - Math.min(...xs) + lw) / 2, q = Math.max(t.H + 6, Math.max(...ys) - Math.min(...ys) + lw) / 2; rr = 4; hull = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: mx + a * (w - 4), y: my + b * (q - 4) })); xs = hull.map(z => z.x); ys = hull.map(z => z.y); }
    }
    const nr = near.get(node(s)) || { x: 0, y: 0 };
    M.set(s.id, { s, type, bx: nr.x, by: nr.y, pts: p, hull, r: rr, lw, ends: a.ends, lines: a.lines, x0: Math.min(...xs) - rr, x1: Math.max(...xs) + rr, y0: Math.min(...ys) - rr, y1: Math.max(...ys) + rr, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 });
  }
  for (const e of E.values()) { e.hw = 0; for (let i = 1; i < e.chain.length; i++) e.hw = Math.max(e.hw, atom(e.chain[i - 1], e.chain[i]).w / 2); }
  /* 7. Beschriftung */
  const res = { P, E, atoms, paths, M, badges: [], labels: new Map(), sev: [], notes: [], along: [] };
  placeText(doc, res, keep); return res;
};

// Zeilen und Größe einer Stationsbeschriftung; tag: farbige Zeile bei geplanten und gesperrten Stationen
LW.tagOf = (doc, s) => (!doc.set.look[s.state] ? '' : s.note || (doc.set.look[s.state].tag ? (s.state === 'plan' ? 'geplant' : 'gesperrt') : ''));
LW.textSize = (doc, s) => {
  const set = doc.set, fs = set.size, lh = fs * 1.12, rows = s.name.split('\n'), nr = rows.length, ws = rows.map(t => LW.measure(t, fs, s.bold, set.font)), ic = fs * 1.08, iw = set.hide.includes('icons') ? 0 : s.icons.length * (ic + 2) + (s.icons.length && rows[nr - 1] ? 3 : 0); ws[nr - 1] += iw;
  if (s.sub) s.sub.split('\n').forEach(t => { rows.push(t); ws.push(LW.measure(t, fs * 0.78, false, set.font)); }); const tag = LW.tagOf(doc, s); let ti = -1; if (tag) { ti = rows.push(tag) - 1; ws.push(LW.measure(tag, fs * 0.78, true, set.font)); }
  return { rows, nr, ws, ic, iw, ti, W: Math.max(...ws), H: nr * lh + (rows.length - nr) * lh * 0.8 };
};
// zusammenhängende Abschnitte mit gleichem Zustand zu Zügen verbinden, damit Ersatzverkehr und Hinweis nur einmal erscheinen
const stretches = (doc, L) => {
  const G = new Map(), res = []; for (const e of L.E.values()) { const o = doc.edges[e.k]; if (!o?.state || !(o.note || (o.state === 'closed' && o.sev))) continue; const g = [o.state, !!o.sev, o.note || ''].join('|'); (G.get(g) || G.set(g, []).get(g)).push(e); }
  for (const es of G.values()) {
    const left = new Set(es), at = s => [...left].filter(e => e.a === s || e.b === s);
    while (left.size) {
      let st = [...left].flatMap(e => [e.a, e.b]).find(s => at(s).length !== 2) || [...left][0].a, pts = [], hw = 0, first = null;
      for (let e = at(st)[0]; e; e = at(st)[0]) { left.delete(e); first ||= e; const p = e.a === st ? e.pts : [...e.pts].reverse(); pts.push(...(pts.length ? p.slice(1) : p)); hw = Math.max(hw, e.hw); st = e.a === st ? e.b : e.a; if (at(st).length > 1) break; }
      res.push({ o: doc.edges[first.k], pts: clean(pts), hw });
    }
  }
  return res;
};
LW.cellName = (c, r) => { let s = ''; for (c++; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s + (r + 1); };
LW.cellOf = (g, p) => (g ? LW.cellName(Math.max(0, Math.min(g.nx - 1, Math.floor((p.x - g.x) / g.s))), Math.max(0, Math.min(g.ny - 1, Math.floor((p.y - g.y) / g.s)))) : '');
const badgeBox = (doc, l, k = 1) => { const f = doc.set.size * 0.86 * k, t = l.num || '?'; const h = f * 1.5; return { f, h, w: Math.max(h * (l.type === 'sbahn' ? 1.25 : 1.05), LW.measure(t, f, true, doc.set.font) + f * 0.8) }; };
LW.badgeBox = badgeBox;
/* Räumlicher Index: liefert Kandidaten zu einem Rechteck in Einfügereihenfolge, damit Summen exakt gleich bleiben */
const spatial = (cell = 80) => {
  const cells = new Map(), ids = new Map(); let seq = 0, stamp = 0;
  const each = (x0, y0, x1, y1, f) => { const a = Math.floor(x0 / cell), b = Math.floor(x1 / cell), c = Math.floor(y0 / cell), d = Math.floor(y1 / cell); for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) f(x * 1e6 + y); };
  const byN = (a, b) => a.n - b.n;
  return {
    add(o, w = 0) { const e = { o, n: seq++, s: 0, at: [] }; each(o.x0 - w, o.y0 - w, o.x1 + w, o.y1 + w, k => { let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(e); e.at.push(l); }); if (o.id !== undefined) { const l = ids.get(o.id); if (l) l.push(e); else ids.set(o.id, [e]); } },
    push(...os) { for (const o of os) this.add(o); },
    drop(id) { for (const e of ids.get(id) || []) for (const l of e.at) l.splice(l.indexOf(e), 1); ids.delete(id); },
    near(b) { const res = []; stamp++; each(b.x0, b.y0, b.x1, b.y1, k => { const l = cells.get(k); if (l) for (const e of l) if (e.s !== stamp) { e.s = stamp; res.push(e); } }); return res.sort(byN); }
  };
};
function placeText(doc, L, keep) {
  const set = doc.set, segs = [], marks = [], boxes = spatial(), segIx = spatial(), markIx = spatial(), fs = set.size, lh = fs * 1.12;
  for (const t of L.atoms.values()) segs.push({ a: t.p, b: t.q, w: t.w / 2, x0: Math.min(t.p.x, t.q.x), x1: Math.max(t.p.x, t.q.x), y0: Math.min(t.p.y, t.q.y), y1: Math.max(t.p.y, t.q.y) });
  for (const w of doc.links) { const a = L.M.get(w.a), b = L.M.get(w.b); segs.push({ a: { x: a.cx, y: a.cy }, b: { x: b.cx, y: b.cy }, w: 2, x0: Math.min(a.cx, b.cx), x1: Math.max(a.cx, b.cx), y0: Math.min(a.cy, b.cy), y1: Math.max(a.cy, b.cy) }); }
  for (const m of L.M.values()) marks.push(m);
  doc.icons.forEach(i => boxes.push({ id: i.id, x0: i.x - i.size / 2, x1: i.x + i.size / 2, y0: i.y - i.size / 2, y1: i.y + i.size / 2 }));
  let segN = 0; marks.forEach(m => markIx.add({ m, x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 }));
  const cost = (bs, id, lim = Infinity) => {
    let c = 0; for (; segN < segs.length; segN++) segIx.add(segs[segN], segs[segN].w);
    for (const b of bs) {
      if (c > lim) return c;
      for (const { o: s } of segIx.near(b)) { if (s.x1 + s.w < b.x0 || s.x0 - s.w > b.x1 || s.y1 + s.w < b.y0 || s.y0 - s.w > b.y1) continue; const n = clipLen(s.a, s.b, b.x0 - s.w, b.y0 - s.w, b.x1 + s.w, b.y1 + s.w); if (n) c += 5 + n * 0.25; }
      for (const { o: { m } } of markIx.near(b)) if (m.s.id !== id && m.x0 < b.x1 && m.x1 > b.x0 && m.y0 < b.y1 && m.y1 > b.y0) c += 14;
      for (const { o } of boxes.near(b)) if (o.id !== id && o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0) c += 9 + 0.03 * (Math.min(o.x1, b.x1) - Math.max(o.x0, b.x0)) * (Math.min(o.y1, b.y1) - Math.max(o.y0, b.y0));
    }
    return c;
  };
  /* Ersatzverkehr neben gesperrten Abschnitten, auf der freieren Seite */
  const S = stretches(doc, L), longest = p => { let b = 1; for (let i = 2; i < p.length; i++) if (LW.dist(p[i], p[i - 1]) > LW.dist(p[b], p[b - 1])) b = i; return { x: (p[b].x + p[b - 1].x) / 2, y: (p[b].y + p[b - 1].y) / 2, d: V(p[b - 1], p[b]) }; };
  for (const s of S) if (s.o.state === 'closed' && s.o.sev) {
    let best = null; for (const sd of [1, -1]) { const p = LW.offset(s.pts, sd * (s.hw + 7)), c = segs.reduce((a, q) => a + p.reduce((b, z, i) => (i ? b + (LW.segDist({ x: (z.x + p[i - 1].x) / 2, y: (z.y + p[i - 1].y) / 2 }, q.a, q.b) < q.w + 5 ? 1 : 0) : 0), 0), 0) + marks.reduce((a, m) => a + (LW.polyDist({ x: m.cx, y: m.cy }, p).d < 3 ? 1 : 0), 0); if (!best || c < best.c) best = { c, p, sd }; }
    const m = longest(best.p), f = fs * 0.72, w = LW.measure('SEV', f, true, set.font) + f, h = f * 1.45; s.sd = best.sd; L.sev.push({ pts: best.p, x: m.x, y: m.y, w, h, f });
    for (let i = 1; i < best.p.length; i++) { const a = best.p[i - 1], b = best.p[i]; segs.push({ a, b, w: 3, x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) }); } boxes.push({ id: 'sev', x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - h / 2, y1: m.y + h / 2 });
  }
  const drop = id => boxes.drop(id);
  const make = (m0, pos) => {
    const p0 = m0.s, m = { s: p0, type: m0.type, cx: m0.cx, cy: m0.cy, x0: Math.min(m0.x0, p0.x - m0.bx), x1: Math.max(m0.x1, p0.x + m0.bx), y0: Math.min(m0.y0, p0.y - m0.by), y1: Math.max(m0.y1, p0.y + m0.by) };
    const s = m.s, { rows, nr, ws, ic, iw, ti, W, H } = LW.textSize(doc, s), g = 5;
    let x, y, al = 0, rot = 0, bs; // al: 0 links, .5 Mitte, 1 rechts; x,y = Bezugspunkt oben
    const dg = m.type === 'none' ? 3 : 2;
    switch (pos) {
      case 'C': x = m0.cx; y = m0.cy - H / 2 + 0.5; al = 0.5; break;
      case 'E': x = m.x1 + g; y = m.cy - H / 2; break;
      case 'W': x = m.x0 - g; y = m.cy - H / 2; al = 1; break;
      case 'N': x = m.cx; y = m.y0 - g + 1 - H; al = 0.5; break;
      case 'S': x = m.cx; y = m.y1 + g - 2; al = 0.5; break;
      case 'NE': x = m.x1 + dg - 2; y = m.y0 - H + 2; break;
      case 'SE': x = m.x1 + dg - 2; y = m.y1 - 2; break;
      case 'NW': x = m.x0 - dg + 2; y = m.y0 - H + 2; al = 1; break;
      case 'SW': x = m.x0 - dg + 2; y = m.y1 - 2; al = 1; break;
      case 'NER': x = m.cx + 2; y = m.y0 - g; rot = -45; break;
      case 'SER': x = m.cx + 2; y = m.y1 + g; rot = 45; break;
      case 'SWR': x = m.cx - 2; y = m.y1 + g; rot = -45; al = 1; break;
      case 'NWR': x = m.cx - 2; y = m.y0 - g; rot = 45; al = 1; break;
      default: x = s.x + s.lx; y = s.y + s.ly - H / 2; al = s.lx < -6 && Math.abs(s.lx) > Math.abs(s.ly) * 0.4 ? 1 : 0;
    }
    if (rot) {
      const c = Math.cos(rot * Math.PI / 180), n = Math.sin(rot * Math.PI / 180), k = Math.max(1, Math.round(W / H)), dir = al ? -1 : 1; bs = [];
      for (let i = 0; i < k; i++) { const t = dir * (i + 0.5) * W / k, h = H * 0.62; bs.push({ id: s.id, x0: x + c * t - h, x1: x + c * t + h, y0: y + n * t - h, y1: y + n * t + h }); }
    } else { const X = x - W * al; bs = [{ id: s.id, x0: X, x1: X + W, y0: y + 1, y1: y + H - 1 }]; }
    return { pos, x, y, al, rot, ti, rows, nr, ws, W, H, iw, ic, bs, s };
  };
  const PREF = [['E', 0], ['W', 0.5], ['N', 0.9], ['S', 1], ['NE', 0.7], ['SE', 0.7], ['NW', 0.9], ['SW', 0.9], ['NER', 5], ['SER', 5.4], ['SWR', 5.4], ['NWR', 5.6]];
  /* Offene Enden: Zielname zuerst, in Fahrtrichtung hinter der Spitze; die Nummern folgen dahinter */
  const seen = m => !m.s.hide && !set.hide.includes('names') && (m.s.name.trim() || m.s.icons.length), tips = new Set();
  for (const m of L.M.values()) if (m.type === 'open' && m.ends.length && seen(m)) {
    const d = m.ends[0].out, U = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1], NE: [0.7, -0.7], SE: [0.7, 0.7], NW: [-0.7, -0.7], SW: [-0.7, 0.7] }; let best = null;
    if (m.s.label !== 'auto') best = { l: make(m, m.s.label) }; else for (const [p, [x, y]] of Object.entries(U)) { const l = make(m, p), c = cost(l.bs, m.s.id) + 6 * (1 - x * d.x - y * d.y); if (!best || c < best.c) best = { c, l }; }
    tips.add(m); boxes.push(...best.l.bs); L.labels.set(m.s.id, best.l);
  }
  /* Liniennummern an den Endstationen */
  if (set.badges) for (const m0 of L.M.values()) {
    if (!m0.ends.length) continue; const bs = tips.has(m0) ? L.labels.get(m0.s.id).bs : [], m = bs.length ? { ...m0, x0: Math.min(m0.x0, ...bs.map(q => q.x0)), x1: Math.max(m0.x1, ...bs.map(q => q.x1)), y0: Math.min(m0.y0, ...bs.map(q => q.y0)), y1: Math.max(m0.y1, ...bs.map(q => q.y1)) } : m0; if (bs.length) { m.cx = (m.x0 + m.x1) / 2; m.cy = (m.y0 + m.y1) / 2; }
    const it = m.ends.map(e => ({ li: e.li, ...badgeBox(doc, doc.lines[e.li]) })), g = 3, out = m.ends.reduce((a, e) => ({ x: a.x + e.out.x, y: a.y + e.out.y }), { x: 0, y: 0 }), ol = Math.hypot(out.x, out.y) || 1;
    let best = null;
    for (let k = 0; k < 8; k++) {
      const d = { x: Math.cos(k * Math.PI / 4), y: Math.sin(k * Math.PI / 4) }, hor = Math.abs(d.x) > 0.9;
      const W = hor ? it.reduce((a, b) => a + b.w + g, -g) : Math.max(...it.map(b => b.w)), H = hor ? it[0].h : it.reduce((a, b) => a + b.h + g, -g);
      const hx = (m.x1 - m.x0) / 2 + 5 + W / 2, hy = (m.y1 - m.y0) / 2 + 5 + H / 2, q = Math.abs(d.x) > 0.5 && Math.abs(d.y) > 0.5 ? 0.86 : 1;
      const cx = m.cx + Math.sign(R1(d.x)) * hx * q, cy = m.cy + Math.sign(R1(d.y)) * hy * q, b = { id: 'b' + m.s.id, x0: cx - W / 2, x1: cx + W / 2, y0: cy - H / 2, y1: cy + H / 2 };
      const c = cost([b], bs.length ? '' : m.s.id) + 3 * (1 - (d.x * out.x + d.y * out.y) / ol); if (!best || c < best.c) best = { c, b, hor, cx, cy, W, H };
    }
    let p = best.hor ? best.b.x0 : best.b.y0;
    it.forEach(b => { L.badges.push({ li: b.li, x: best.hor ? p + b.w / 2 : best.cx, y: best.hor ? best.cy : p + b.h / 2, ...{ w: b.w, h: b.h, f: b.f } }); p += (best.hor ? b.w : b.h) + g; });
    boxes.push(best.b);
  }
  /* Ringlinien haben kein Ende: Nummer auf den längsten Abschnitt */
  if (set.badges) doc.lines.forEach((l, li) => {
    if (LW.ends(l).length) return; let best = null;
    for (const p of L.paths) if (p.li === li) for (let i = 1; i < p.pts.length; i++) { const d = LW.dist(p.pts[i], p.pts[i - 1]); if (!best || d > best.d) best = { d, x: (p.pts[i].x + p.pts[i - 1].x) / 2, y: (p.pts[i].y + p.pts[i - 1].y) / 2 }; }
    if (best) { const b = badgeBox(doc, l); L.badges.push({ li, x: best.x, y: best.y, w: b.w, h: b.h, f: b.f }); boxes.push({ id: 'b' + l.id, x0: best.x - b.w / 2, x1: best.x + b.w / 2, y0: best.y - b.h / 2, y1: best.y + b.h / 2 }); }
  });
  /* Nummern unterwegs: am längsten freien Stück, in Bündeln nebeneinander versetzt */
  doc.lines.forEach((l, li) => {
    if (!l.mid) return; let best = null;
    for (const t of L.atoms.values()) { const i = t.use.findIndex(u => u.li === li); if (i < 0) continue; const len = LW.dist(t.p, t.q); if (!best || len > best.len) best = { t, i, len, u: t.use[i] }; } if (!best) return;
    const b = badgeBox(doc, l), t = best.t, d = V(t.p, t.q), o = best.u.off * t.o, M = t.use.map(u => doc.lines[u.li].mid), n = M.filter(Boolean).length, q = M.slice(0, best.i).filter(Boolean).length, c = Math.min(b.w + 6, best.len / n), e = best.len / 2 + (q - (n - 1) / 2) * c;
    const x = t.p.x + d.x * e - d.y * o, y = t.p.y + d.y * e + d.x * o; L.badges.push({ li, x, y, w: b.w, h: b.h, f: b.f }); boxes.push({ id: 'm' + l.id, x0: x - b.w / 2, x1: x + b.w / 2, y0: y - b.h / 2, y1: y + b.h / 2 });
  });
  const nb = new Map(); doc.lines.forEach(l => l.routes.forEach(r => r.forEach((s, i) => { if (!nb.has(s)) nb.set(s, new Set()); if (i) { nb.get(s).add(r[i - 1]); } if (r[i + 1]) nb.get(s).add(r[i + 1]); })));
  const order = [...new Set([...doc.lines.flatMap(l => l.routes.flat()), ...doc.stations.map(s => s.id)])].map(i => L.M.get(i)).filter(m => m && !tips.has(m) && seen(m));
  const put = (m, l) => { drop(m.s.id); boxes.push(...l.bs); L.labels.set(m.s.id, l); };
  order.filter(m => m.type === 'box').forEach(m => put(m, make(m, 'C')));
  order.filter(m => m.type !== 'box' && m.s.label !== 'auto').forEach(m => put(m, make(m, m.s.label)));
  let auto = order.filter(m => m.type !== 'box' && m.s.label === 'auto');
  if (keep) auto = auto.filter(m => { const p = keep.get(m.s.id); if (p) put(m, make(m, p)); return !p; });
  for (let pass = 0; pass < (keep ? 1 : 3); pass++) for (const m of auto) {
    let best = null; const near = [...(nb.get(m.s.id) || [])].map(i => L.labels.get(i)?.pos).filter(Boolean);
    for (const [pos, c0] of PREF) { const p0 = c0 - 0.45 * near.filter(p => p === pos).length; if (best && p0 >= best.c) continue; const l = make(m, pos), c = p0 + cost(l.bs, m.s.id, best ? best.c - p0 : Infinity); if (!best || c < best.c) best = { c, l }; }
    put(m, best.l);
  }
  /* Hinweise an Abschnitten, z. B. „gesperrt bis März“ */
  for (const s of S) if (s.o.note) {
    const f = fs * 0.78, w = LW.measure(s.o.note, f, true, set.font) + f, h = f * 1.55, len = LW.plen(s.pts); let best = null;
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) for (const sd of s.sd ? [-s.sd, s.sd] : [1, -1]) { const p = LW.along(s.pts, len * t), nx = -p.d.y * sd, ny = p.d.x * sd, o = s.hw + 5 + (sd === s.sd ? 12 : 0) + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2, x = p.x + nx * o, y = p.y + ny * o, b = { id: 'n', x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }, c = cost([b], '') + Math.abs(t - 0.5) * 4; if (!best || c < best.c) best = { c, b, x, y }; }
    boxes.push(best.b); L.notes.push({ x: best.x, y: best.y, w, h, f, text: s.o.note, state: s.o.state });
  }
  /* Liniennummern an der Strecke: farbig neben dem Bündel, in Abständen wiederholt */
  if (set.along) {
    const f = fs * 0.74, done = [], sp = f * 0.45;
    for (const t0 of [...L.atoms.values()].sort((a, b) => LW.dist(b.p, b.q) - LW.dist(a.p, a.q))) {
      const e = { pts: [t0.p, t0.q], hw: t0.w / 2 }, len = LW.plen(e.pts); if (len < f * 2) continue; const d0 = V(t0.p, t0.q), li = [...t0.use].sort((a, b) => (Math.abs(d0.y) > 0.4 ? -Math.sign(d0.y) : Math.sign(d0.x)) * t0.o * (a.off - b.off)).map(u => u.li), key = [...li].sort().join(), it = li.map(i => ({ li: i, t: doc.lines[i].num || '?', w: LW.measure(doc.lines[i].num || '?', f, true, set.font) })), W = it.reduce((a, b) => a + b.w + sp, -sp), H = f * 1.15; let best = null;
      const mid = LW.along(e.pts, len / 2); if (done.some(q => q.key === key && LW.dist(q, mid) < 260)) continue;
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) for (const sd of [1, -1]) { const p = LW.along(e.pts, len * t), nx = -p.d.y * sd, ny = p.d.x * sd, o = e.hw + 6 + Math.abs(nx) * W / 2 + Math.abs(ny) * H / 2, x = p.x + nx * o, y = p.y + ny * o, b = { id: 'z', x0: x - W / 2, x1: x + W / 2, y0: y - H / 2, y1: y + H / 2 }, c = cost([{ ...b, x0: b.x0 - 5, x1: b.x1 + 5, y0: b.y0 - 2, y1: b.y1 + 2 }], '') + (best ? 0.01 : 0); if (!best || c < best.c) best = { c, b, x, y }; }
      if (best.c > (done.some(q => q.key === key) ? 1 : 6)) continue; boxes.push(best.b); done.push({ key, x: best.x, y: best.y }); let p = best.x - W / 2; L.along.push({ y: best.y, f, it: it.map(q => { const o = { ...q, x: p }; p += q.w + sp; return o; }), b: best.b });
    }
  }
}
LW.V = V;
if (typeof module !== 'undefined') module.exports = LW;
})(typeof window !== 'undefined' ? window : globalThis);
