/* Linienwerk – Bedienung */
(function (LW) {
'use strict';
const $ = i => document.getElementById(i), D = window.desktop || null, cv = $('cv'), ov = $('ov'), stage = $('stage');
const A = window.App = { doc: null, L: null, path: null, saved: '', view: { x: 60, y: 60, k: 1 }, tool: 'select', sel: [], tab: 'lines', query: '', undo: [], redo: [], now: '', riverKind: 'river', block: { state: 'closed', sev: false, note: '', mid: true, only: '', from: null }, areaKind: 'zone', iconKind: 'info', draft: null, active: null, clip: null, trip: { from: '', to: '', res: null }, guides: [], mouse: { x: 0, y: 0 } };
const COLL = { station: 'stations', line: 'lines', area: 'areas', river: 'rivers', icon: 'icons', text: 'texts', link: 'links' };
A.obj = s => (!s ? null : s.k === 'legend' ? A.doc.legend : s.k === 'edge' ? { id: s.id } : A.doc[COLL[s.k]].find(o => o.id === s.id));
const st = id => A.doc.stations.find(s => s.id === id), line = id => A.doc.lines.find(l => l.id === id);
const isSel = (k, id) => A.sel.some(s => s.k === k && s.id === id);
const ser = () => JSON.stringify(A.doc);

/* ---- Werkzeuge ---- */
const I = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TOOLS = {
  select: ['Auswahl', 'V', '<path d="M6 3.500l12 9.500-5.500.8 3 6-2.500 1.200-3-6L6 19z"/>', 'Klicken wählt aus, Ziehen verschiebt. Rahmen aufziehen wählt mehrere. Leertaste oder rechte Maustaste halten verschiebt die Ansicht.'],
  station: ['Station', 'S', '<path d="M2 12h5M17 12h5"/><circle cx="12" cy="12" r="5"/>', 'Klick setzt eine Station. Auf einer Linie wird sie dort eingefügt.'],
  line: ['Linie', 'L', '<path d="M3 19h5l9-9h4"/><circle cx="5" cy="19" r="1.500" fill="currentColor"/><circle cx="19" cy="10" r="1.500" fill="currentColor"/>', ''],
  bind: ['Binden', 'B', '<path d="M3 8h18M3 16h4M17 16h4M10 16h4"/><path d="M12 11.500v.01" stroke-width="2.600"/>', 'Linie wählen, dann die Strecke anklicken, neben der sie verlaufen soll.'],
  block: ['Sperren', 'X', '<path d="M2 12h4M18 12h4"/><path d="M8 8l8 8M16 8l-8 8" stroke-width="2.600"/>', 'Abschnitt anklicken, oder zwei Stationen nacheinander für die ganze Strecke dazwischen.'],
  area: ['Fläche', 'F', '<path d="M8 4h9l4 6-4 9H7l-4-8z"/>', 'Ecken anklicken. Eingabe oder Doppelklick schließt die Fläche, Esc bricht ab.'],
  river: ['Fluss', 'W', '<path d="M3 7c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0"/>', 'Rechts Fluss oder Grenze wählen, dann Punkte anklicken. Eingabe oder Doppelklick beendet, Esc bricht ab.'],
  icon: ['Symbol', 'Y', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 11v5M12 8v.01"/>', 'Rechts ein Symbol wählen, dann Station oder freie Stelle anklicken.'],
  text: ['Text', 'T', '<path d="M5 6V4.500h14V6M12 4.500v15M9 19.500h6"/>', 'Klick setzt einen Text.'],
  link: ['Fußweg', 'U', '<circle cx="5" cy="18" r="2.500"/><circle cx="19" cy="6" r="2.500"/><path d="M8 15.500l8-7" stroke-dasharray="0.1 4" stroke-width="2.600"/>', 'Zwei Stationen nacheinander anklicken, um sie mit einem Fußweg zu verbinden.'],
  route: ['Route', 'R', '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>', 'Start und Ziel im Plan anklicken oder rechts auswählen.']
};
$('tools').innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button data-a="tool" data-v="${k}" title="${t[0]} (${t[1]})">${I(t[2])}${t[0]}</button>`).join('');
$('filegrp').innerHTML = `<button data-a="new" title="Neuer Plan (Strg+N)">Neu</button><button data-a="open" title="Plan öffnen (Strg+O)">Öffnen</button><button data-a="import" title="Anderen Plan in diesen einfügen">Importieren</button><button data-a="save" title="Speichern (Strg+S)">Speichern</button>`;
$('undogrp').innerHTML = `<button data-a="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig">${I('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>')}</button><button data-a="redo" title="Wiederholen (Strg+Y)" aria-label="Wiederholen">${I('<path d="M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3"/>')}</button>`;

/* ---- Zeichnen ---- */
const dirtyFlag = { map: 0, list: 0, panel: 0 }; let raf = 0, down = false;
const refresh = (...w) => { (w.length ? w : ['map', 'list', 'panel']).forEach(x => (dirtyFlag[x] = 1)); if (!raf) raf = requestAnimationFrame(flush); };
A.refresh = refresh;
function flush() {
  raf = 0; const keep = document.activeElement, kid = keep && keep.id;
  if (dirtyFlag.map) { dirtyFlag.map = 0; drawMap(); }
  if (down && (dirtyFlag.list || dirtyFlag.panel)) return; // während gedrückter Maustaste bleiben Knöpfe stehen
  if (dirtyFlag.list) { dirtyFlag.list = 0; const t = $('list').scrollTop; $('list').innerHTML = LW.panels.list(A); $('list').scrollTop = t; document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === A.tab)); }
  if (dirtyFlag.panel) { dirtyFlag.panel = 0; const r = $('right'), same = r.dataset.s === JSON.stringify(A.sel) + A.tool, t = r.scrollTop; r.innerHTML = LW.panels.inspector(A); r.dataset.s = JSON.stringify(A.sel) + A.tool; r.scrollTop = same ? t : 0; chrome(); }
  if (kid && document.activeElement !== keep && $(kid)) { const n = $(kid); n.focus({ preventScroll: true }); if (n.type === 'search' || n.type === 'text') n.setSelectionRange(n.value.length, n.value.length); }
}
/* Nur geänderte SVG-Teile austauschen: unveränderte Knoten behalten Layout und Textmaße */
function morph(a, b) {
  if (a.isEqualNode(b)) return;
  if (a.nodeType !== 1 || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
  for (const n of a.getAttributeNames()) if (!b.hasAttribute(n)) a.removeAttribute(n);
  for (const n of b.getAttributeNames()) { const v = b.getAttribute(n); if (a.getAttribute(n) !== v) a.setAttribute(n, v); }
  const x = [...a.childNodes], y = [...b.childNodes], m = Math.min(x.length, y.length);
  for (let i = 0; i < m; i++) morph(x[i], y[i]);
  for (let i = m; i < x.length; i++) x[i].remove(); if (y.length > m) a.append(...y.slice(m));
}
const svgCache = {};
const setSvg = (id, s) => { if (svgCache[id] === s) return; svgCache[id] = s; const e = $(id), n = e.cloneNode(false); n.innerHTML = s; morph(e, n); };
let dotKey = '';
function drawMap() {
  const f = A.sel.length === 1 && A.sel[0].k === 'line' ? A.sel[0].id : A.tool === 'line' && A.draft ? A.draft.line : A.tool === 'bind' && A.active ? A.active : undefined, T = A.trip; if (T.from && !st(T.from)) T.from = ''; if (T.to && !st(T.to)) T.to = ''; T.res = A.tool === 'route' && T.from && T.to && T.from !== T.to ? LW.trip(A.doc, T.from, T.to) : null;
  const o = { focus: f, trip: T.res }, q = A.part;
  if (!q || !q.cut) { const r = LW.draw(A.doc, q ? { ...o, part: { ...q, live: false } } : o); A.L = r.L; setSvg('base', r.base); setSvg('top', r.top); }
  if (q) { const again = q.cut; q.cut = 1; const r = LW.draw(A.doc, { ...o, part: { ...q, live: true } }); A.L = r.L; setSvg('live', r.top); if (again) return overlay(); } else setSvg('live', '');
  ['world', 'world2'].forEach(w => $(w).setAttribute('font-family', `"${A.doc.set.font}", Arial, sans-serif`));
  $('paper').setAttribute('fill', A.doc.set.bg); $('stage').style.background = A.doc.set.bg; $('empty').hidden = !!(A.doc.stations.length || A.doc.areas.length || A.doc.rivers.length || A.doc.texts.length || A.doc.icons.length || A.draft || A.tool !== 'select'); drawView(); overlay();
}
/* Die Zeichenfläche ist ringsum größer als das Fenster. Beim Verschieben und Zoomen (live) bewegt sich nur das fertig
   gemalte Bild; neu gezeichnet wird, wenn die Bewegung ruht, der Rand aufgebraucht oder das Bild zu stark vergrößert ist. */
const drawn = { x: 0, y: 0, k: 0, w: 0, h: 0, mx: 0, my: 0 }; let settleT = 0;
const place = (x, y, s) => { const t = x || y || s !== 1 ? `translate(${x}px,${y}px) scale(${s})` : ''; cv.style.transform = ov.style.transform = t; };
function moveView() {
  const v = A.view, d = drawn, s = v.k / d.k, x = v.x - s * d.x, y = v.y - s * d.y; clearTimeout(settleT);
  const bare = x - s * d.mx > 0 || y - s * d.my > 0 || x + s * (d.w + d.mx) < d.w || y + s * (d.h + d.my) < d.h;
  // beim Verkleinern darf der Rand kurz leer bleiben
  if (!d.k || s > 3 || s < 0.4 || (bare && s >= 1)) { drawView(); overlay(); return; }
  place(x, y, s); $('zoom').textContent = Math.round(v.k * 100) + ' %'; settleT = setTimeout(() => { drawView(); overlay(); }, 140);
}
function drawView() {
  const v = A.view, g = A.doc.set.grid, r = stage.getBoundingClientRect(), d = drawn; clearTimeout(settleT);
  if (r.width !== d.w || r.height !== d.h) {
    d.w = r.width; d.h = r.height; d.mx = Math.round(d.w / 4); d.my = Math.round(d.h / 4);
    for (const e of [cv, ov]) Object.assign(e.style, { left: -d.mx + 'px', top: -d.my + 'px', width: d.w + 2 * d.mx + 'px', height: d.h + 2 * d.my + 'px', transformOrigin: `${d.mx}px ${d.my}px` });
  }
  d.x = v.x; d.y = v.y; d.k = v.k; place(0, 0, 1); for (const w of ['world', 'world2']) $(w).setAttribute('transform', `translate(${v.x + d.mx} ${v.y + d.my}) scale(${v.k})`);
  const x0 = Math.floor(-(v.x + d.mx) / v.k / g) * g, y0 = Math.floor(-(v.y + d.my) / v.k / g) * g, p = $('dots'), gr = $('grid'), m = g * v.k < 9 ? g * 4 : g; const dk = [m, v.k, A.doc.set.bg].join(); if (dk !== dotKey) { dotKey = dk; p.setAttribute('width', m); p.setAttribute('height', m); p.innerHTML = [[0, 0], [m, 0], [0, m], [m, m]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${1.1 / v.k}" fill="${LW.lum(A.doc.set.bg) > 0.4 ? '#8c9aa5' : '#66727c'}" opacity=".6"/>`).join(''); }
  gr.setAttribute('x', x0 - m); gr.setAttribute('y', y0 - m); gr.setAttribute('width', (d.w + 2 * d.mx) / v.k + 3 * m); gr.setAttribute('height', (d.h + 2 * d.my) / v.k + 3 * m); gr.style.display = A.doc.set.showGrid ? '' : 'none';
  $('zoom').textContent = Math.round(v.k * 100) + ' %';
}
const hullD = h => (h.length === 1 ? `M${h[0].x} ${h[0].y}h0.01` : 'M' + h.map(p => p.x + ' ' + p.y).join('L') + 'Z');
const handle = (p, k, i, small) => { const r = (small ? 4 : 6) / A.view.k; return `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${small ? '#005b94' : '#fff'}" stroke="${small ? '#fff' : '#005b94'}" stroke-width="${(small ? 1.5 : 2.5) / A.view.k}"/>`; };
const midpts = (o, closed) => o.pts.map((p, i) => { const q = o.pts[i + 1] || (closed ? o.pts[0] : null); return q && { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, i }; }).filter(Boolean);
function overlay() {
  const k = 1 / A.view.k, L = A.L; let s = ''; const box = (x0, y0, x1, y1) => `<rect x="${x0 - 4 * k}" y="${y0 - 4 * k}" width="${x1 - x0 + 8 * k}" height="${y1 - y0 + 8 * k}" fill="none" stroke="#005b94" stroke-width="${2 * k}" stroke-dasharray="${5 * k} ${3 * k}"/>`;
  for (const q of A.sel) {
    const o = A.obj(q); if (!o) continue;
    if (q.k === 'station') { const m = L.M.get(q.id), r = m.r * 2 + 11 * k; s += `<path d="${hullD(m.hull)}" fill="none" stroke="#005b94" stroke-opacity=".3" stroke-width="${r}" stroke-linecap="round" stroke-linejoin="round"/>` + (A.sel.length === 1 && m.s.label === 'free' ? `<path d="M${m.cx} ${m.cy}L${m.s.x + m.s.lx} ${m.s.y + m.s.ly}" stroke="#005b94" stroke-width="${k}" stroke-dasharray="${3 * k}"/>` : ''); }
    if (q.k === 'edge') { const e = L.E.get(q.id); if (e) { s += `<g opacity=".35">${e.draw.map(z => `<path d="M${z.pts.map(p => p.x + ' ' + p.y).join('L')}" fill="none" stroke="#005b94" stroke-width="${LW.lineW(A.doc, A.doc.lines[z.li]) + 9 * k}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>`; (A.doc.edges[q.id]?.pts || []).forEach(p => (s += handle(p))); } }
    if (q.k === 'area' || q.k === 'river') { const c = q.k === 'area'; s += `<path d="M${o.pts.map(p => p.x + ' ' + p.y).join('L')}${c ? 'Z' : ''}" fill="none" stroke="#005b94" stroke-width="${1.5 * k}" stroke-dasharray="${5 * k} ${3 * k}"/>`; midpts(o, c).forEach(p => (s += handle(p, 0, 0, 1))); o.pts.forEach(p => (s += handle(p))); }
    if (q.k === 'link') { const a = L.M.get(o.a), b = L.M.get(o.b); s += `<path d="M${a.cx} ${a.cy}L${b.cx} ${b.cy}" stroke="#005b94" stroke-opacity=".35" stroke-width="${6 + 9 * k}" stroke-linecap="round"/>`; }
    if (q.k === 'icon') s += box(o.x - o.size / 2, o.y - o.size / 2, o.x + o.size / 2, o.y + o.size / 2);
    if (q.k === 'text') { const b = LW.textBox(A.doc, o); s += box(b.x0, b.y0, b.x1, b.y1); }
    if (q.k === 'legend' && L.legend) s += box(o.x, o.y, o.x + L.legend.w, o.y + L.legend.h);
  }
  const m = A.mouse, d = A.draft;
  for (const g of A.guides) s += `<path d="M${g[0].x} ${g[0].y}L${g[1].x} ${g[1].y}" stroke="#e0218a" stroke-width="${1.5 * k}" stroke-dasharray="${6 * k} ${4 * k}"/>`;
  const pin = (id, t) => { const q = id && L.M.get(id); if (q) s += `<g transform="translate(${q.cx} ${q.cy - q.r}) scale(${k})"><path d="M0 0C-3-9-13-14-13-25a13 13 0 0 1 26 0C13-14 3-9 0 0z" fill="#005387" stroke="#fff" stroke-width="2"/><text y="-20" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${t}</text></g>`; };
  if (A.tool === 'route') { pin(A.trip.from, 'A'); pin(A.trip.to, 'B'); }
  if (A.tool === 'link' && d?.from) { const a = L.M.get(d.from); if (a) s += `<path d="M${a.cx} ${a.cy}L${m.x} ${m.y}" stroke="#14171a" stroke-width="3.600" stroke-linecap="round" stroke-dasharray="0.1 7"/>`; }
  if (A.tool === 'block' && A.block.from) { const a = L.M.get(A.block.from); if (a) s += `<path d="${hullD(a.hull)}" fill="none" stroke="#c8202f" stroke-opacity=".45" stroke-width="${a.r * 2 + 11 * k}" stroke-linecap="round" stroke-linejoin="round"/>`; }
  if ((A.tool === 'block' || A.tool === 'bind') && A.over) { const h = A.tool === 'block' && hit(m, ['station']), e = !h && hit(m, ['edge']), z = e && L.E.get(e.id); if (z) s += `<path d="M${z.pts.map(p => p.x + ' ' + p.y).join('L')}" fill="none" stroke="${A.tool === 'block' ? '#c8202f' : '#005b94'}" stroke-opacity=".4" stroke-width="${z.hw * 2 + 8 * k}" stroke-linecap="round" stroke-linejoin="round"/>`; }
  if (A.tool === 'line' && d) {
    const l = line(d.line), last = l && st(lastOf(d)); 
    if (last && A.over) { const h = hit(m, ['station']), to = h ? st(h.id) : snap(m); if (LW.dist(to, last) > 1) { const r = l.routes[d.ri], bf = st(d.end === 'end' ? r[r.length - 2] : r[1]); s += `<path d="${LW.roundPath(LW.route(last, to, A.doc.set.mode, 'auto', bf), A.doc.set.radius)}" fill="none" stroke="${l.color}" stroke-opacity=".55" stroke-width="${LW.lineW(A.doc, l)}" stroke-linecap="round"/>`; if (!h) s += `<circle cx="${to.x}" cy="${to.y}" r="${5}" fill="#fff" stroke="${l.color}" stroke-width="2.500"/>`; } }
    if (last) s += `<circle cx="${last.x}" cy="${last.y}" r="${(A.L.M.get(last.id)?.r || 6) + 5 * k}" fill="none" stroke="#005b94" stroke-width="${2.5 * k}"/>`;
  }
  if ((A.tool === 'area' || A.tool === 'river') && d?.pts) { const p = [...d.pts, constrain(m, d.pts[d.pts.length - 1])]; s += A.tool === 'area' ? `<path d="M${p.map(q => q.x + ' ' + q.y).join('L')}Z" fill="${LW.AREAS[A.areaKind].color}" fill-opacity=".6" stroke="#005b94" stroke-width="${2 * k}"/>` : `<path d="${LW.roundPath(p, 30)}" fill="none" stroke="#8cc8ea" stroke-opacity=".8" stroke-width="18" stroke-linecap="round"/>`; d.pts.forEach(q => (s += handle(q))); }
  if (A.tool === 'station' && A.over && !$('inline').offsetParent) { const h = hit(m, ['station']); if (!h) { const p = onEdge(m)?.p || snap(m); s += `<circle cx="${p.x}" cy="${p.y}" r="6" fill="#fff" fill-opacity=".8" stroke="#005b94" stroke-width="2"/>`; } }
  if (A.tool === 'icon' && A.over && !hit(m, ['station', 'label'])) s += `<g opacity=".6">${LW.icon(A.iconKind, snap(m).x, snap(m).y, 24)}</g>`;
  if (A.marquee) { const q = A.marquee; s += `<rect x="${Math.min(q.a.x, q.b.x)}" y="${Math.min(q.a.y, q.b.y)}" width="${Math.abs(q.a.x - q.b.x)}" height="${Math.abs(q.a.y - q.b.y)}" fill="#005b94" fill-opacity=".1" stroke="#005b94" stroke-width="${1.5 * k}"/>`; }
  $('over').innerHTML = s;
}
function chrome() {
  document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === A.tool));
  document.querySelectorAll('header [data-a=mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === A.doc.set.mode)); $('b-snap').setAttribute('aria-pressed', A.doc.set.snap);
  document.querySelector('[data-a=undo]').disabled = !A.undo.length; document.querySelector('[data-a=redo]').disabled = !A.redo.length;
  cv.setAttribute('class', A.pan ? 'c-panning' : A.space ? 'c-pan' : A.tool === 'select' ? 'c-select' : 'c-add');
  let h = TOOLS[A.tool][3];
  if (A.tool === 'line') { const l = line(A.draft?.line || A.active), t = l ? 'Linie ' + (l.num || '?') : 'Neue Linie'; h = A.draft ? `${t}: nächste Station anklicken, ins Leere klicken legt eine neue an. Umschalt+Klick folgt einer vorhandenen Strecke, Strg+Klick folgt ihr ohne Halt. Strg+Klick ins Leere endet mit Pfeil. Eingabe beendet.` : `${t}: Startpunkt anklicken. Eine Endstation setzt die Linie fort, eine andere Station beginnt einen Ast.`; }
  $('hint').textContent = h;
}

/* ---- Linux: Kopfleiste ersetzt Titelbalken und Menüzeile ---- */
if (D?.linux) {
  document.documentElement.classList.add('linux'); $('doctitle').hidden = $('mainmenu').hidden = false;
  const open = () => { const r = $('mainmenu').getBoundingClientRect(); D.mainMenu(r.left, r.bottom + 4); };
  $('mainmenu').onclick = open; document.addEventListener('keydown', e => { if (e.key === 'F10' && !e.shiftKey) { e.preventDefault(); open(); } });
}

/* ---- Rückgängig, Sichern ---- */
let autoT;
const isDirty = () => A.now !== A.saved;
const state = () => { D?.menu({ dirty: isDirty(), name: A.doc.name }); if (D?.linux) $('doctitle').textContent = (isDirty() ? '● ' : '') + A.doc.name; clearTimeout(autoT); autoT = setTimeout(stash, 500); };
const stash = () => { try { localStorage.setItem('linienwerk.auto', JSON.stringify({ doc: A.now, path: A.path, dirty: isDirty() })); } catch {} };
const commit = () => { LW.prune(A.doc); if (A.doc.legend.auto) LW.draw(A.doc); const n = ser(); if (n === A.now) return refresh(); A.undo.push(A.now); if (A.undo.length > 200) A.undo.shift(); A.redo = []; A.now = n; state(); refresh(); };
A.commit = commit;
const okIcon = () => { if (!LW.ICONS[A.iconKind] && !A.doc.glyphs.some(g => g.id === A.iconKind)) A.iconKind = 'info'; };
const restore = (from, to) => { if (A[from].length === 0) return; A[to].push(A.now); A.now = A[from].pop(); A.doc = JSON.parse(A.now); A.sel = A.sel.filter(s => A.obj(s)); okIcon(); if (A.draft?.line && (!line(A.draft.line) || !line(A.draft.line).routes[A.draft.ri]?.length)) A.draft = null; if (!line(A.active)) A.active = null; state(); refresh(); };
const load = (doc, path, clean = true) => { closeInline(false); A.doc = doc; A.path = path || null; A.undo = []; A.redo = []; A.sel = []; A.draft = null; A.active = null; A.tool = 'select'; A.query = ''; A.block.from = null; okIcon(); LW.draw(A.doc); A.now = ser(); A.saved = clean ? A.now : ''; state(); drawMap(); fit(); refresh(); };
A.load = load;

/* ---- Meldungen und Dialoge ---- */
const toast = (t, act, fn) => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { fn(); e.remove(); }; e.append(b); } $('toasts').replaceChildren(e); setTimeout(() => e.remove(), act ? 8000 : 4500); };
const dlg = $('dlg'); let dlgDone = null;
const ask = (html, big) => new Promise(r => { dlg.className = big === true ? 'big' : big || ''; dlg.innerHTML = html; dlgDone = r; dlg.returnValue = ''; dlg.showModal(); if (big === true) { dlg.scrollTop = 0; dlg.focus({ preventScroll: true }); dlg.scrollTop = 0; } });
dlg.addEventListener('close', () => { const f = dlgDone; dlgDone = null; f && f(dlg.returnValue); });
dlg.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) dlg.close(b.dataset.c); });
const guard = async () => { if (!isDirty()) return true; const r = await ask(`<h2>Änderungen speichern?</h2><p class="note">„${LW.esc(A.doc.name)}“ hat ungespeicherte Änderungen.</p><div class="btns"><button class="b" data-c="">Abbrechen</button><button class="b" data-c="no">Nicht speichern</button><button class="pri" data-c="yes">Speichern</button></div>`); return r === 'no' || (r === 'yes' && await save()); };
const download = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
async function save(as) {
  closeInline(true); LW.prune(A.doc); const t = JSON.stringify(A.doc, null, 1), n = A.now;
  if (!D) { download(A.doc.name + '.netzplan', t, 'application/json'); A.saved = n; state(); return true; }
  const r = await D.save(as ? null : A.path, A.doc.name, t); if (!r) return false; if (r.error) { toast('Speichern hat nicht geklappt. ' + r.error); return false; }
  A.path = r.path; A.saved = n;
  if (A.doc.name === 'Neuer Plan') { const b = r.path.split(/[\\/]/).pop().replace(/\.netzplan$/i, ''); if (b && b !== 'Neuer Plan') { A.doc.name = b; commit(); return save(); } } // Planname übernimmt den Dateinamen
  state(); toast('Gespeichert'); return true;
}
const take = r => { if (!r) return; if (r.error) return toast(r.error); try { const j = JSON.parse(r.text); load(LW.normalize(j), r.path); if (j.v > LW.FORMAT) toast('Dieser Plan stammt aus einer neueren Version. Einzelne Angaben können fehlen.'); } catch (e) { toast(e instanceof SyntaxError ? 'Die Datei ist beschädigt und lässt sich nicht lesen.' : e.message); } };

/* ---- Koordinaten und Treffer ---- */
const pt = e => { const r = stage.getBoundingClientRect(), v = A.view; return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k }; };
const snap = p => { const g = A.doc.set.grid; return A.doc.set.snap ? { x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g } : { x: Math.round(p.x), y: Math.round(p.y) }; };
const constrain = (p, last) => {
  if (!last || A.doc.set.mode === 'free' || A.shift) return snap(p);
  const dx = p.x - last.x, dy = p.y - last.y, a = Math.abs(dx), b = Math.abs(dy); if (a < b * 0.414) return { x: last.x, y: snap(p).y }; if (b < a * 0.414) return { x: snap(p).x, y: last.y };
  const g = A.doc.set.snap ? A.doc.set.grid : 1, m = Math.round((a + b) / 2 / g) * g; return { x: last.x + Math.sign(dx) * m, y: last.y + Math.sign(dy) * m };
};
function hit(p, only) {
  const L = A.L, d = A.doc, t = 6 / A.view.k, ok = k => !only || only.includes(k); let best = null;
  if (ok('station')) { for (const m of L.M.values()) { const q = LW.polyDist(p, m.hull, true).d - m.r; if (q < t && (!best || q < best.q)) best = { k: 'station', id: m.s.id, q }; if (m.hull.length > 2 && LW.inside(p, m.hull)) return { k: 'station', id: m.s.id }; } if (best) return best; }
  if (ok('label')) for (const l of L.labels.values()) { let q = p; if (l.rot) { const a = -l.rot * Math.PI / 180, x = p.x - l.x, y = p.y - l.y; q = { x: l.x + x * Math.cos(a) - y * Math.sin(a), y: l.y + x * Math.sin(a) + y * Math.cos(a) }; } const x0 = l.x - l.W * l.al, y0 = l.rot ? l.y - l.H / 2 : l.y; if (q.x > x0 - 1 && q.x < x0 + l.W + 1 && q.y > y0 && q.y < y0 + l.H) return { k: 'label', id: l.s.id }; }
  if (ok('line')) for (const b of L.badges) if (Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2) return { k: 'line', id: d.lines[b.li].id };
  const off = x => d.set.hide.includes(x), lock = d.set.lock || off('areas');
  if (ok('icon') && !off('icons')) for (const i of d.icons) if (Math.max(Math.abs(p.x - i.x), Math.abs(p.y - i.y)) < i.size / 2 + t / 2) return { k: 'icon', id: i.id };
  if (ok('text') && !off('texts')) for (const x of d.texts) { const b = LW.textBox(d, x); if (p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1) return { k: 'text', id: x.id }; }
  if (ok('legend') && L.legend) { const g = d.legend; if (p.x > g.x && p.x < g.x + L.legend.w && p.y > g.y && p.y < g.y + L.legend.h) return { k: 'legend', id: 'legend' }; }
  if (ok('link') && !off('links')) for (const w of d.links) { const a = L.M.get(w.a), b = L.M.get(w.b); if (LW.segDist(p, { x: a.cx, y: a.cy }, { x: b.cx, y: b.cy }) < 3 + t / 2) return { k: 'link', id: w.id }; }
  if (ok('edge')) { for (const e of L.E.values()) for (const z of e.draw) { const q = LW.polyDist(p, z.pts).d - LW.lineW(d, d.lines[z.li]) / 2; if (q < t && (!best || q < best.q)) best = { k: 'edge', id: e.k, q }; } if (best) return best; }
  if (lock) return null;
  if (ok('atext')) for (const a of d.areas) if (a.name) { const q = LW.areaLabelPos(a, d.set), z = d.set.size * (a.kind === 'zone' ? 1.1 : 0.7); if (Math.abs(p.x - q.x) < Math.max(z, a.name.length * z * 0.5) && Math.abs(p.y - q.y) < z) return { k: 'atext', id: a.id }; }
  if (ok('river')) for (const r of d.rivers) if (LW.polyDist(p, r.pts).d < r.w / 2 + t / 2) return { k: 'river', id: r.id };
  if (ok('area')) for (let i = d.areas.length; i--;) if (LW.inside(p, d.areas[i].pts)) return { k: 'area', id: d.areas[i].id };
  return null;
}
const onEdge = p => { const h = hit(p, ['edge']); if (!h) return null; const e = A.L.E.get(h.id); let b = null; for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], c = e.pts[i], l = LW.dist(a, c), t = Math.max(0, Math.min(1, ((p.x - a.x) * (c.x - a.x) + (p.y - a.y) * (c.y - a.y)) / (l * l || 1))); let q = { x: a.x + t * (c.x - a.x), y: a.y + t * (c.y - a.y) }; if (A.doc.set.snap) { const s = snap(q); if (LW.segDist(s, a, c) < 0.5) q = s; } const d = LW.dist(p, q); if (!b || d < b.d) b = { d, p: { x: Math.round(q.x), y: Math.round(q.y) }, i }; } return { key: h.id, ...b }; };

/* ---- Modelländerungen ---- */
const addStation = (p, name) => { const s = { id: LW.nextId(A.doc, 's'), name: name ?? 'Station ' + (A.doc.stations.length + 1), x: p.x, y: p.y, type: 'auto', label: 'auto', lx: 20, ly: 0, bold: false, hide: false, sub: '', state: 'ok', note: '', tip: 'arrow', mk: '', icons: [] }; A.doc.stations.push(s); return s; };
const splitEdge = (key, p, at) => {
  const s = addStation(p), [a, b] = key.split('|'), o = A.doc.edges[key] || {}, pts = o.pts || [], e = A.L.E.get(key);
  // Stützpunkte vor und hinter der neuen Station aufteilen
  const pos = q => { let n = 0; for (let i = 1; i < e.pts.length; i++) { if (LW.segDist(q, e.pts[i - 1], e.pts[i]) < 1) return n + LW.dist(q, e.pts[i - 1]); n += LW.dist(e.pts[i], e.pts[i - 1]); } return n; }, me = pos(p);
  const put = (x, y, list) => { const k = LW.key(x, y), c = { ...o }; delete c.pts; if (o.min) c.min = Math.max(0.5, Math.round(o.min) / 2); if (o.dir) c.dir = k.startsWith(x + '|') === key.startsWith(a + '|') ? o.dir : -o.dir; if (list.length) c.pts = k.startsWith(x + '|') ? list : [...list].reverse(); A.doc.edges[k] = c; };
  put(a, s.id, pts.filter(q => pos(q) < me)); put(s.id, b, pts.filter(q => pos(q) >= me)); delete A.doc.edges[key];
  // gebundene Linien fahren an der neuen Station ebenfalls durch
  A.doc.lines.forEach(l => { if (l.skip?.some(q => q === a || q === b) && l.routes.some(r => r.some((q, i) => i && LW.key(r[i - 1], q) === key))) l.skip.push(s.id); });
  A.doc.lines.forEach(l => (l.routes = l.routes.map(r => r.flatMap((x, i) => (i && LW.key(r[i - 1], x) === key ? [s.id, x] : [x]))))); return s;
};
const newLine = () => { const n = A.doc.lines.length, u = new Set(A.doc.lines.map(l => l.num)), c = new Set(A.doc.lines.map(l => l.color)); let i = 1; while (u.has('U' + i)) i++; const l = { id: LW.nextId(A.doc, 'l'), num: 'U' + i, name: '', color: LW.PALETTE.find(x => !c.has(x)) || LW.PALETTE[n % LW.PALETTE.length], type: 'ubahn', style: 'solid', w: 1, mid: false, takt: '', pace: 1, skip: [], routes: [[]] }; A.doc.lines.push(l); return l; };
const lastOf = d => { const r = line(d.line)?.routes[d.ri] || []; return d.end === 'end' ? r[r.length - 1] : r[0]; };
const addLink = (a, b) => { let w = A.doc.links.find(x => LW.key(x.a, x.b) === LW.key(a, b)); if (!w) { w = { id: LW.nextId(A.doc, 'w'), a, b, min: 5 }; A.doc.links.push(w); } A.tool = 'select'; A.sel = [{ k: 'link', id: w.id }]; commit(); };
function lineClick(p, shift, ctrl) {
  const h = hit(p, ['station']); let l = line(A.active); if (!l) { l = newLine(); A.active = l.id; }
  let s = h ? st(h.id) : null, d = A.draft; const e = !s && onEdge(p); if (!s && e) s = splitEdge(e.key, e.p); let tip = false; if (!s) { tip = ctrl && !!d; s = addStation(snap(p), tip ? '' : undefined); if (tip) s.type = 'open'; } if (l.skip?.includes(s.id)) l.skip = l.skip.filter(x => x !== s.id);
  A.sel = [{ k: 'line', id: l.id }]; A.tab = 'lines';
  if (!d) {
    if (!l.routes[0].length) { l.routes[0] = [s.id]; A.draft = { line: l.id, ri: 0, end: 'end' }; }
    else {
      let ri = l.routes.findIndex(r => r[r.length - 1] === s.id && !LW.isRing(r)), end = 'end'; if (ri < 0) { ri = l.routes.findIndex(r => r[0] === s.id && !LW.isRing(r)); end = 'start'; if (ri > 0) ri = -1; }
      if (ri < 0) { l.routes.push([s.id]); ri = l.routes.length - 1; end = 'end'; } A.draft = { line: l.id, ri, end };
    }
  } else {
    const r = l.routes[d.ri], last = lastOf(d); if (s.id === last) return commit();
    const bound = ctrl && !tip && LW.bindPath(A.doc, l, last, s.id)?.path, way = bound || (shift && LW.findPath(A.doc, last, s.id)); if (bound) l.skip = [...(l.skip || []), ...bound.slice(1, -1)]; else if (ctrl && !tip) toast('Zwischen diesen Stationen gibt es keine vorhandene Strecke.'); const add = way ? way.slice(1) : [s.id];
    add.forEach(x => (d.end === 'end' ? r.push(x) : r.unshift(x))); if (LW.isRing(r)) { A.draft = null; toast('Ringlinie geschlossen'); }
  }
  if (tip) { A.draft = null; A.tool = 'select'; A.sel = [{ k: 'station', id: s.id }]; commit(); flush(); if (A.L.M.get(s.id)) { toast('Offenes Ende gesetzt. Rechts kannst du Ziel und Form ändern.'); rename(s); } return; }
  commit();
}
/* ---- Binden und Sperren ---- */
const bindClick = p => {
  const l = line(A.active), h = hit(p, ['edge']); if (!h) { const b = hit(p, ['line']); if (b) { A.active = b.id; refresh(); } return; }
  const e = A.L.E.get(h.id), li = A.doc.lines.indexOf(l);
  if (!l) { const z = e.draw.map(q => ({ q, d: LW.polyDist(p, q.pts).d })).sort((a, b) => a.d - b.d)[0]; A.active = A.doc.lines[z.q.li].id; return refresh(); }
  if (e.lines.includes(li) && e.lines.length === 1) { const n = LW.bind(A.doc, l, { from: e.a, to: e.b }); if (n) { commit(); toast('Abschnitt gebunden'); } else toast('Hier fährt nur diese Linie. Klicke auf die Strecke, der sie folgen soll.'); return; }
  if (e.lines.includes(li)) return toast('Die Linie verläuft hier schon auf dieser Strecke.');
  const r = LW.bindVia(A.doc, l, h.id); if (!r) return toast('Dieser Abschnitt liegt nicht zwischen zwei Halten der Linie.'); commit(); toast(`Linie ${l.num || '?'} folgt jetzt dieser Strecke${r.n ? ` und fährt an ${r.n} ${r.n === 1 ? 'Station' : 'Stationen'} durch` : ''}.`);
};
const setTrack = keys => {
  const b = A.block, O = keys.map(k => (A.doc.edges[k] ||= {})), off = b.state === 'ok' || O.every(o => o.state === b.state && !!o.sev === (b.state === 'closed' && b.sev) && (o.note || '') === b.note.trim() && (o.only || []).join() === b.only);
  keys.forEach(k => { const o = A.doc.edges[k]; for (const x of ['state', 'sev', 'note', 'only']) delete o[x]; if (off) return; if (b.only && !A.L.E.get(k).lines.some(i => A.doc.lines[i].id === b.only)) return; o.state = b.state; if (b.state === 'closed' && b.sev) o.sev = true; if (b.note.trim()) o.note = b.note.trim(); if (b.only) o.only = [b.only]; }); return off;
};
const blockClick = p => {
  const b = A.block, h = hit(p, ['station', 'label']);
  if (h) { if (!b.from || !st(b.from)) { b.from = h.id; return overlay(); } if (b.from === h.id) { b.from = null; return overlay(); }
    const w = LW.findPath(A.doc, b.from, h.id); b.from = null; if (!w) { overlay(); return toast('Zwischen diesen Stationen gibt es keine Strecke.'); } const off = setTrack(w.slice(1).map((x, i) => LW.key(w[i], x)));
    if (b.mid && b.state !== 'thin') w.slice(1, -1).forEach(x => { const s = st(x); if (off) { if (s.state !== 'ok') s.state = 'ok'; } else if (!b.only && s.state === 'ok') s.state = b.state; }); return commit(); }
  const e = hit(p, ['edge']); if (e) { setTrack([e.id]); commit(); } else { b.from = null; overlay(); }
};
function finishDraft(cancel) {
  const d = A.draft; if (!d) return false; A.draft = null;
  if (d.line) { const l = line(d.line); if (l) l.routes = l.routes.filter((r, i) => i === 0 || r.length > 1); commit(); }
  else if (!cancel && d.pts) {
    const p = d.pts.filter((q, i) => !i || LW.dist(q, d.pts[i - 1]) > 1);
    if (A.tool === 'area' && p.length > 2) { const a = { id: LW.nextId(A.doc, 'a'), kind: A.areaKind, name: '', color: LW.AREAS[A.areaKind].color, pts: p, round: 20 }; if (a.kind === 'zone') a.name = String.fromCharCode(65 + A.doc.areas.filter(x => x.kind === 'zone').length % 26); A.doc.areas.push(a); A.tool = 'select'; A.sel = [{ k: 'area', id: a.id }]; }
    else if (A.tool === 'river' && p.length > 1) { const bo = A.riverKind === 'border', r = { id: LW.nextId(A.doc, 'r'), kind: A.riverKind, name: bo ? 'Verbundgrenze' : '', color: bo ? '#8a2f7b' : '#bfe0f2', w: bo ? 3 : 18, at: 50, pts: p }; A.doc.rivers.push(r); A.tool = 'select'; A.sel = [{ k: 'river', id: r.id }]; }
    commit();
  } else refresh();
  return true;
}

const setTool = t => { closeInline(true); finishDraft(true); A.tool = t; if (t === 'route' && A.sel.length === 1 && A.sel[0].k === 'station') A.trip = { from: A.sel[0].id, to: '', res: null }; A.block.from = null; if (t === 'line' || t === 'bind') { const l = A.sel.length === 1 && A.sel[0].k === 'line' ? A.sel[0].id : null; A.active = l; } else if (t !== 'select') A.sel = []; refresh(); };
const select = (k, id) => { A.sel = k ? [{ k, id }] : []; refresh('map', 'list', 'panel'); };
const del = () => {
  if (!A.sel.length) return;
  for (const s of A.sel) { if (s.k === 'station') LW.removeStation(A.doc, s.id); else if (s.k === 'legend') A.doc.legend.on = false; else if (s.k === 'edge') { const [a, b] = s.id.split('|'); if (A.sel.length === 1 && A.doc.edges[s.id]) delete A.doc.edges[s.id]; else return toast('Einen Abschnitt trennst du, indem du eine Station aus der Linie entfernst.'); } else A.doc[COLL[s.k]] = A.doc[COLL[s.k]].filter(o => o.id !== s.id); }
  A.sel = []; if (!line(A.active)) A.active = null; if (A.draft?.line && !line(A.draft.line)) A.draft = null; commit();
};

/* ---- Direkte Texteingabe im Plan ---- */
const inl = $('inline'); let inlDone = null;
function openInline(obj, key, x, y, size) {
  const v = A.view, r = stage.getBoundingClientRect(); inl.hidden = false; inl.value = obj[key]; inl.style.fontSize = Math.max(14, size * v.k) + 'px'; inl.rows = obj[key].split('\n').length;
  inl.style.left = Math.max(4, Math.min(r.width - 170, x * v.k + v.x)) + 'px'; inl.style.top = Math.max(4, Math.min(r.height - 50, y * v.k + v.y)) + 'px';
  inlDone = ok => { inlDone = null; inl.hidden = true; const t = inl.value.trim(); if (ok && t && t !== obj[key]) { obj[key] = t; commit(); } else refresh('map'); };
  inl.focus(); inl.select();
}
function closeInline(ok) { if (inlDone) inlDone(ok); }
inl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); closeInline(true); } else if (e.key === 'Escape') closeInline(false); });
inl.addEventListener('blur', () => closeInline(true));
const rename = s => { const m = A.L.M.get(s.id), l = A.L.labels.get(s.id); openInline(s, 'name', l && !l.rot ? l.x - l.W * l.al - 6 / A.view.k : m.x1 + 4, l && !l.rot ? l.y - 5 / A.view.k : m.cy - 10, A.doc.set.size); };

/* ---- Hilfslinien beim Verschieben: gleiche Höhe, gleiche Spalte, 45° zur Nachbarstation ---- */
function guide(p, id) {
  A.guides = []; if (!id) return p; const free = !A.doc.set.snap, tol = free ? 6 / A.view.k : 0.5, mv = new Set(A.sel.map(s => s.id)), nb = new Set(); let q = { ...p };
  A.doc.lines.forEach(l => l.routes.forEach(r => r.forEach((s, i) => { if (s === id) { if (r[i - 1]) nb.add(r[i - 1]); if (r[i + 1]) nb.add(r[i + 1]); } })));
  const O = A.doc.stations.filter(s => !mv.has(s.id)), near = f => O.filter(s => Math.abs(f(s)) <= tol).sort((a, b) => nb.has(b.id) - nb.has(a.id) || LW.dist(a, p) - LW.dist(b, p))[0];
  const X = near(s => s.x - p.x), Y = near(s => s.y - p.y); if (X) q.x = X.x; if (Y) q.y = Y.y;
  if (X) A.guides.push([X, q]); if (Y) A.guides.push([Y, q]);
  if (!X && !Y) { const D = O.find(s => nb.has(s.id) && Math.abs(Math.abs(s.x - p.x) - Math.abs(s.y - p.y)) <= tol * 1.4); if (D) { const m = (Math.abs(D.x - p.x) + Math.abs(D.y - p.y)) / 2; q = { x: D.x + Math.sign(p.x - D.x) * m, y: D.y + Math.sign(p.y - D.y) * m }; A.guides.push([D, q]); } }
  return q;
}
/* ---- Kopieren, Einfügen, Importieren ---- */
const cut = f => { const P = [...f.stations, ...f.icons, ...f.texts, ...f.areas.flatMap(a => a.pts), ...f.rivers.flatMap(a => a.pts)]; return P.length ? { x: Math.min(...P.map(p => p.x)), y: Math.min(...P.map(p => p.y)), n: P.length } : null; };
const copy = () => { const f = LW.extract(A.doc, A.sel); if (!cut(f)) { if (A.sel[0]?.k === 'line') toast('Eine ganze Linie verdoppelst du mit Strg+D.'); return false; } A.clip = f; return true; };
const paste = (f, dx, dy, join) => { A.tool = 'select'; A.draft = null; A.sel = LW.insert(A.doc, f, dx, dy, join); commit(); };
const importPlan = r => {
  if (!r) return; if (r.error) return toast(r.error);
  try {
    const f = LW.normalize(JSON.parse(r.text)), empty = !A.doc.stations.length && !A.doc.areas.length && !A.doc.rivers.length && !A.doc.texts.length && !A.doc.icons.length;
    if (empty) { const p = A.path; A.doc = Object.assign(f, {}); A.path = p; A.sel = []; A.draft = null; A.tool = 'select'; commit(); flush(); fit(); return toast('„' + f.name + '“ importiert'); }
    const m = cut(f); if (!m) return toast('Der Plan ist leer.'); const b = LW.bounds(A.doc, { noLegend: true }), g = A.doc.set.grid, z = q => Math.round(q / g) * g;
    if (!A.doc.legend.auto && A.doc.legend.on) A.doc.legend.auto = true; // Legende rückt neben den größeren Plan
    paste(f, z(b.x + b.w + 6 * g - m.x), z(b.y + g - m.y), false); flush(); fit(); toast('„' + f.name + '“ importiert und ausgewählt. Du kannst alles zusammen verschieben.');
  } catch (e) { toast(e instanceof SyntaxError ? 'Die Datei ist beschädigt und lässt sich nicht lesen.' : e.message); }
};

/* ---- Maus ---- */
let drag = null, lastClick = { t: 0 };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); const hadInline = !!inlDone; closeInline(true); if (document.activeElement !== document.body) document.activeElement.blur?.();
  if (dirtyFlag.map) flush(); // Treffer immer gegen den aktuellen Stand prüfen
  cv.setPointerCapture(e.pointerId); down = true; const p = (A.mouse = pt(e)); A.shift = e.shiftKey;
  if (e.button !== 0 || A.space) { drag = { pan: 1, x: e.clientX, y: e.clientY, vx: A.view.x, vy: A.view.y, right: e.button === 2 }; A.pan = 1; chrome(); return; }
  const dbl = performance.now() - lastClick.t < 380 && Math.hypot(e.clientX - lastClick.x, e.clientY - lastClick.y) < 6; lastClick = dbl ? { t: 0 } : { t: performance.now(), x: e.clientX, y: e.clientY };
  if (A.tool === 'station') { const h = hit(p, ['station', 'label']); if (h) { select('station', h.id); rename(st(h.id)); } else { const q = onEdge(p), s = q ? splitEdge(q.key, q.p) : addStation(snap(p)); A.sel = [{ k: 'station', id: s.id }]; A.tab = 'stations'; commit(); flush(); rename(s); } return; }
  if (A.tool === 'line') { if (dbl && A.draft) { finishDraft(); return; } if (!dbl) lineClick(p, e.shiftKey, e.ctrlKey || e.metaKey); return; }
  if (A.tool === 'bind') return bindClick(p); if (A.tool === 'block') return blockClick(p);
  if (A.tool === 'area' || A.tool === 'river') {
    if (!A.draft) A.draft = { pts: [snap(p)] }; else if (dbl) { finishDraft(); return; } else { const a = A.draft.pts; if (A.tool === 'area' && a.length > 2 && LW.dist(p, a[0]) < 10 / A.view.k) { finishDraft(); return; } a.push(constrain(p, a[a.length - 1])); } overlay(); return;
  }
  if (A.tool === 'icon') { const h = hit(p, ['station', 'label']); if (h) { const s = st(h.id), i = s.icons.indexOf(A.iconKind); if (i < 0) s.icons.push(A.iconKind); else s.icons.splice(i, 1); } else { const q = snap(p); A.doc.icons.push({ id: LW.nextId(A.doc, 'i'), kind: A.iconKind, x: q.x, y: q.y, size: 24 }); } commit(); return; }
  if (A.tool === 'route') { const h = hit(p, ['station', 'label']); if (!h) return; const T = A.trip; if (!T.from || T.to) A.trip = { from: h.id, to: '', res: null }; else if (h.id !== T.from) T.to = h.id; refresh(); return; }
  if (A.tool === 'link') { const h = hit(p, ['station', 'label']); if (!h) return; const f = A.draft?.from; if (!f) { A.draft = { from: h.id }; overlay(); } else if (f !== h.id) { A.draft = null; addLink(f, h.id); } return; }
  if (A.tool === 'text') { const h = hit(p, ['text']); let t = h && A.obj(h); if (!t) { const q = snap(p); t = { id: LW.nextId(A.doc, 't'), text: 'Text', x: q.x, y: q.y, size: 20, color: A.doc.set.ink, bold: false, bg: '' }; A.doc.texts.push(t); } A.tool = 'select'; A.sel = [{ k: 'text', id: t.id }]; commit(); flush(); openInline(t, 'text', t.x, t.y - t.size, t.size); return; }
  /* Auswahlwerkzeug: zuerst Griffe der aktuellen Auswahl */
  const s1 = A.sel.length === 1 ? A.sel[0] : null, tol = 9 / A.view.k;
  if (s1 && ['edge', 'area', 'river'].includes(s1.k)) {
    const o = s1.k === 'edge' ? A.doc.edges[s1.id] || {} : A.obj(s1), i = (o.pts || []).findIndex(q => LW.dist(p, q) < tol);
    if (i >= 0) { if (dbl) { if (s1.k === 'edge' || o.pts.length > (s1.k === 'area' ? 3 : 2)) { o.pts.splice(i, 1); if (s1.k === 'edge' && !o.pts.length) delete o.pts; commit(); } return; } drag = { vert: o.pts, i, p }; return; }
    if (s1.k !== 'edge') { const m = midpts(o, s1.k === 'area').find(q => LW.dist(p, q) < tol); if (m) { o.pts.splice(m.i + 1, 0, snap(m)); drag = { vert: o.pts, i: m.i + 1, p, moved: 1 }; refresh('map'); return; } }
  }
  const h = hit(p);
  if (dbl && h) { if (h.k === 'station' || h.k === 'label') { select('station', h.id); rename(st(h.id)); return; } if (h.k === 'text') { const t = A.obj(h); openInline(t, 'text', t.x, t.y - t.size, t.size); return; } }
  if (!h || (h.k === 'area' && !isSel('area', h.id))) { drag = { marq: 1, p, hit: h, add: e.shiftKey, prev: e.shiftKey ? A.sel : [] }; return; }
  if (h.k === 'label') { if (!isSel('station', h.id)) select('station', h.id); drag = { label: st(h.id), p }; return; }
  if (h.k === 'atext') { if (!isSel('area', h.id)) select('area', h.id); drag = { atext: A.doc.areas.find(a => a.id === h.id), p }; return; }
  if (h.k === 'edge') { if (!isSel('edge', h.id)) select('edge', h.id); drag = { edge: h.id, p }; return; }
  if (h.k === 'line' || h.k === 'link') { select(h.k, h.id); return; }
  if (e.shiftKey && ['station', 'icon', 'text'].includes(h.k)) { const m = A.sel.filter(x => ['station', 'icon', 'text'].includes(x.k)); A.sel = isSel(h.k, h.id) ? m.filter(x => x.id !== h.id) : [...m, { k: h.k, id: h.id }]; refresh(); return; }
  if (!isSel(h.k, h.id)) select(h.k, h.id);
  const ids = new Set(A.sel.filter(s => s.k === 'station').map(s => s.id)), items = [];
  A.sel.forEach(s => { const o = A.obj(s); if (o.pts) { o.pts.forEach(q => items.push({ o: q, x: q.x, y: q.y })); if (o.tx !== undefined) items.push({ t: o, x: o.tx, y: o.ty }); } else items.push({ o, x: o.x, y: o.y }); });
  for (const [k, o] of Object.entries(A.doc.edges)) if (o.pts && k.split('|').every(x => ids.has(x))) o.pts.forEach(q => items.push({ o: q, x: q.x, y: q.y }));
  const lead = A.obj(h).pts ? A.obj(h).pts[0] : A.obj(h); drag = { move: items, p, lead: { x: lead.x, y: lead.y }, st: h.k === 'station' ? h.id : null };
});
cv.addEventListener('pointermove', e => {
  const p = (A.mouse = pt(e)); A.shift = e.shiftKey; A.over = true; $('pos').textContent = `${Math.round(p.x)} · ${Math.round(p.y)}`;
  if (!drag) { if (A.tool !== 'select') overlay(); else { const h = hit(p); cv.style.cursor = h && h.k !== 'area' ? (h.k === 'line' ? 'pointer' : 'move') : ''; } return; }
  if (drag.pan) { A.view.x = drag.vx + e.clientX - drag.x; A.view.y = drag.vy + e.clientY - drag.y; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = 1; moveView(); return; }
  if (!drag.moved && Math.hypot(p.x - drag.p.x, p.y - drag.p.y) * A.view.k < 4) return; drag.moved = 1;
  if (drag.marq) { A.marquee = { a: drag.p, b: p }; const x0 = Math.min(p.x, drag.p.x), x1 = Math.max(p.x, drag.p.x), y0 = Math.min(p.y, drag.p.y), y1 = Math.max(p.y, drag.p.y), inn = o => o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1, m = new Map(drag.prev.filter(s => ['station', 'icon', 'text'].includes(s.k)).map(s => [s.id, s])); A.doc.stations.filter(inn).forEach(s => m.set(s.id, { k: 'station', id: s.id })); A.doc.icons.filter(inn).forEach(s => m.set(s.id, { k: 'icon', id: s.id })); A.doc.texts.filter(inn).forEach(s => m.set(s.id, { k: 'text', id: s.id })); A.sel = [...m.values()]; overlay(); return; }
  if (drag.vert) { const q = drag.vert[drag.i], n = snap(p); q.x = n.x; q.y = n.y; }
  if (drag.edge) { const k = drag.edge, o = (A.doc.edges[k] ||= {}), e2 = A.L.E.get(k), f = LW.polyDist(drag.p, e2.pts).i, a = (o.pts ||= []); let i = 0; const along = q => { let n = 0; for (let z = 1; z < e2.pts.length; z++) { if (LW.segDist(q, e2.pts[z - 1], e2.pts[z]) < 1) return n + LW.dist(q, e2.pts[z - 1]); n += LW.dist(e2.pts[z], e2.pts[z - 1]); } return n; }; let me = 0; for (let z = 1; z <= f; z++) me += LW.dist(e2.pts[z], e2.pts[z - 1]); me += LW.dist(drag.p, e2.pts[f]); while (i < a.length && along(a[i]) < me) i++; a.splice(i, 0, snap(p)); drag = { vert: a, i, p, moved: 1 }; }
  if (drag.label) { const s = drag.label, l = A.L.labels.get(s.id); if (!drag.o) { const rt = l.al === 1; drag.o = { x: l.rot ? 14 : l.x + (l.al === 0.5 ? -l.W / 2 : 0) - s.x, y: l.rot ? 0 : l.y + l.H / 2 - s.y }; if (rt && l.rot) drag.o.x = -14; } s.label = 'free'; s.lx = Math.round(drag.o.x + p.x - drag.p.x); s.ly = Math.round(drag.o.y + p.y - drag.p.y); }
  if (drag.atext) { const a = drag.atext, q = (drag.o ||= LW.areaLabelPos(a, A.doc.set)); a.tx = Math.round(q.x + p.x - drag.p.x); a.ty = Math.round(q.y + p.y - drag.p.y); }
  if (drag.move) { if (A.sel[0]?.k === 'legend') A.doc.legend.auto = false; const n = guide(snap({ x: drag.lead.x + p.x - drag.p.x, y: drag.lead.y + p.y - drag.p.y }), drag.st), dx = n.x - drag.lead.x, dy = n.y - drag.lead.y; drag.move.forEach(i => { if (i.t) { i.t.tx = i.x + dx; i.t.ty = i.y + dy; } else { i.o.x = i.x + dx; i.o.y = i.y + dy; } }); }
  A.part ||= partOf(drag); refresh('map');
});
/* Ziehen in großen Plänen: Unbeteiligtes bleibt als fertiges Bild stehen, nur betroffene Linien und Stationen laufen mit */
// Namen bleiben liegen, außer an bewegten Stationen und ihren Nachbarn
const keepOf = moved => {
  const free = new Set(moved), keep = new Map();
  A.doc.lines.forEach(l => l.routes.forEach(r => r.forEach((x, i) => { if (moved.has(x)) { if (i) free.add(r[i - 1]); if (r[i + 1]) free.add(r[i + 1]); } })));
  for (const [id, l] of A.L.labels) if (!free.has(id)) keep.set(id, l.pos); return keep;
};
const partOf = d => {
  const D = A.doc; if (D.stations.length < 80) return null; const st = new Set(), lines = new Set();
  if (d.label) return { st: st.add(d.label.id), lines, keep: keepOf(st) };
  if (d.vert) { if (A.sel[0]?.k !== 'edge') return null; A.L.E.get(A.sel[0].id)?.lines.forEach(i => lines.add(D.lines[i].id)); }
  else if (d.move) { if (A.sel.some(s => s.k !== 'station')) return null; A.sel.forEach(s => st.add(s.id)); D.lines.forEach(l => { if (l.routes.some(r => r.some(x => st.has(x)))) lines.add(l.id); }); }
  else return null;
  const keep = keepOf(st);
  D.lines.forEach(l => { if (lines.has(l.id)) l.routes.forEach(r => r.forEach(x => st.add(x))); }); return { st, lines, keep };
};
const up = e => {
  if (!down) return; down = false; A.part = null; A.guides = []; const d = drag; drag = null;
  if (d?.pan) { A.pan = 0; if (d.right && !d.moved && A.draft) finishDraft(); chrome(); }
  else if (d?.marq) { A.marquee = null; if (!d.moved) { if (d.hit) select(d.hit.k, d.hit.id); else if (!d.add) A.sel = []; } refresh(); }
  else if (d?.moved) commit();
  setTimeout(() => refresh(), 30);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { A.over = false; $('pos').textContent = ''; if (A.tool !== 'select') overlay(); });
document.addEventListener('pointerdown', e => { if (e.target.closest('#cv')) return; down = true; }, true);
document.addEventListener('pointerup', e => { if (e.target.closest?.('#cv') || drag) return; down = false; setTimeout(() => { if (dirtyFlag.list || dirtyFlag.panel) refresh('list', 'panel'); }, 30); }, true);
const zoomAt = (f, x, y) => { const v = A.view, k = Math.max(0.1, Math.min(8, v.k * f)); v.x = x - (x - v.x) * k / v.k; v.y = y - (y - v.y) * k / v.k; v.k = k; moveView(); };
stage.addEventListener('wheel', e => { e.preventDefault(); closeInline(true); const r = stage.getBoundingClientRect(); if (e.shiftKey) { A.view.x -= e.deltaY || e.deltaX; moveView(); } else zoomAt(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
const zoomC = f => { const r = stage.getBoundingClientRect(); zoomAt(f, r.width / 2, r.height / 2); };
function fit() { const b = LW.bounds(A.doc), r = stage.getBoundingClientRect(), m = 36, k = Math.min(2, (r.width - 2 * m) / b.w, (r.height - 2 * m) / b.h); if (!(r.width > 0)) return; A.view = { k, x: (r.width - b.w * k) / 2 - b.x * k, y: (r.height - b.h * k) / 2 - b.y * k }; drawView(); overlay(); }
A.fit = fit;
const center = s => { const r = stage.getBoundingClientRect(), v = A.view, x = s.x * v.k + v.x, y = s.y * v.k + v.y; if (x < 60 || y < 60 || x > r.width - 60 || y > r.height - 60) { v.x = r.width / 2 - s.x * v.k; v.y = r.height / 2 - s.y * v.k; drawView(); } };

/* ---- Eingabefelder ---- */
const target = b => { if (b === '@name') return [A.doc, 'name']; const q = b.split('.'); return q.length > 1 ? [q.slice(0, -1).reduce((o, k) => o[k], A.doc), q[q.length - 1]] : [A.obj(A.sel[0]), b]; };
const field = el => {
  const [o, k] = target(el.dataset.b); if (!o) return false; let v = el.value;
  if (el.type === 'checkbox') v = el.checked; else if (el.type === 'number' || el.type === 'range' || el.dataset.n) { v = parseFloat(v); if (!isFinite(v)) return false; if (el.min !== '' && el.min !== undefined) v = Math.max(+el.min, v); if (el.max !== '' && el.max !== undefined) v = Math.min(+el.max, v); if (k === 'cols') v = Math.round(v); }
  if (k === 'kind' && o.pts) { if (o.color === LW.AREAS[o.kind].color) o.color = LW.AREAS[v].color; } if (k === 'type' && COLL[A.sel[0]?.k] === 'lines') { if (v === 'faehre' && o.style === 'solid') { o.style = 'dash'; } if (['tram', 'bus'].includes(v) && o.w === 1) o.w = 0.65; }
  o[k] = v; return true;
};
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'q') { A.query = t.value; const q = t.value.toLowerCase(), sel = new Set(A.sel.map(s => s.id)); $('slist').innerHTML = LW.panels.stationRows(A, A.doc.stations.filter(s => s.name.toLowerCase().replace(/\n/g, ' ').includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de')), sel); return; }
  if (t.dataset.b && field(t)) refresh('map', 'list');
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.a === 'layer') { const h = A.doc.set.hide, i = h.indexOf(t.value); if (t.checked && i >= 0) h.splice(i, 1); else if (!t.checked && i < 0) h.push(t.value); commit(); return; }
  if (t.dataset.a === 'trip') { A.trip[t.dataset.v] = t.value; refresh(); return; } if (t.dataset.b) { field(t); commit(); return; }
  if (t.dataset.e === 'dir') return edgeSet('dir', +t.value || ''); if (t.dataset.e === 'note') return edgeSet('note', t.value.trim()); if (t.dataset.e === 'sev' || t.dataset.e === 'tunnel') return edgeSet(t.dataset.e, t.checked || '');
  if (t.dataset.bl) { A.block[t.dataset.bl] = t.type === 'checkbox' ? t.checked : t.value; return; }
  if (t.dataset.a === 'tbox') { const o = A.obj(A.sel[0]); if (t.checked) { o.bg = '#fff2c9'; if (LW.lum(o.color) > 0.5) o.color = '#14171a'; } else o.bg = ''; return commit(); }
  if (t.dataset.e === 'min') { const v = parseFloat(t.value); edgeSet('min', isFinite(v) && v > 0 ? Math.max(0.5, Math.min(6000, v)) : ''); return; }
  if (t.dataset.a === 'addstop' && t.value) { LW.assign(A.doc, A.obj(A.sel[0]), t.value); commit(); }
  if (t.dataset.a === 'ring') { const l = A.obj(A.sel[0]), r = l.routes[0]; if (LW.isRing(r)) r.pop(); else r.push(r[0]); commit(); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'f-name' && e.target.tagName === 'TEXTAREA' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.blur(); } });

/* ---- Reihenfolge der Stationen per Ziehen ---- */
let dragStop = null; const R = $('right');
R.addEventListener('dragstart', e => { const li = e.target.closest('.stops li'); if (!li) return; dragStop = { r: +li.parentNode.dataset.r, i: +li.dataset.i }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
R.addEventListener('dragover', e => { const li = e.target.closest('.stops li'); if (!li || !dragStop || +li.parentNode.dataset.r !== dragStop.r) return; e.preventDefault(); R.querySelectorAll('.over').forEach(x => x.classList.remove('over')); li.classList.add('over'); });
R.addEventListener('drop', e => { const li = e.target.closest('.stops li'); if (!li || !dragStop) return; e.preventDefault(); const l = A.obj(A.sel[0]), ring = LW.isRing(l.routes[dragStop.r]), r = ring ? l.routes[dragStop.r].slice(0, -1) : l.routes[dragStop.r]; let to = +li.dataset.i, fr = dragStop.i % r.length; const [x] = r.splice(fr, 1); if (to > fr) to--; r.splice(Math.min(to, r.length), 0, x); l.routes[dragStop.r] = LW.tidy(ring ? [...r, r[0]] : r); dragStop = null; down = false; commit(); });
R.addEventListener('dragend', () => { dragStop = null; down = false; refresh(); });

/* ---- Aktionen ---- */
const X = {
  tool: v => setTool(v), tab: v => { A.tab = v; refresh('list'); },
  mode: v => { A.doc.set.mode = v; A.doc.set.snap = v === 'octi'; commit(); if (v === 'free') toast('Freie Winkel: Stationen rasten nicht mehr ein. Einzelne Abschnitte kannst du trotzdem auf 45° stellen.'); else if (A.doc.stations.some(s => s.x % A.doc.set.grid || s.y % A.doc.set.grid)) toast('Einige Stationen liegen neben dem Raster.', 'Ausrichten', X.gridall); },
  snap: () => { A.doc.set.snap = !A.doc.set.snap; commit(); },
  undo: () => { closeInline(true); restore('undo', 'redo'); },
  copy: () => { if (copy()) toast('Kopiert. Mit Strg+V einfügen.'); }, cut: () => { if (copy()) del(); },
  paste: () => { const f = A.clip, m = f && cut(f); if (!m) return; const g = A.doc.set.grid, t = A.over ? snap(A.mouse) : { x: m.x + 2 * g, y: m.y + 2 * g }; paste(f, t.x - m.x, t.y - m.y, true); },
  dup: () => { if (A.sel.length === 1 && A.sel[0].k === 'line') { const l = line(A.sel[0].id), q = newLine(); Object.assign(q, { type: l.type, style: l.style, w: l.w, takt: l.takt, pace: l.pace, skip: [...(l.skip || [])], routes: l.routes.map(r => [...r]) }); A.sel = [{ k: 'line', id: q.id }]; return commit(); } const keep = A.clip; if (copy()) paste(A.clip, 2 * A.doc.set.grid, 2 * A.doc.set.grid, true); A.clip = keep; },
  import: async () => { closeInline(true); if (D) return importPlan(await D.importFile()); const i = document.createElement('input'); i.type = 'file'; i.accept = '.netzplan,.json'; i.onchange = async () => importPlan({ text: await i.files[0].text() }); i.click(); },
  find: () => { if (A.tool !== 'select') setTool('select'); A.tab = 'stations'; refresh('list'); flush(); $('q').focus(); $('q').select(); },
  tripswap: () => { const T = A.trip; [T.from, T.to] = [T.to, T.from]; refresh(); }, tripclear: () => { A.trip = { from: '', to: '', res: null }; refresh(); },
  walk: () => { const s = A.sel.filter(x => x.k === 'station'); if (s.length === 2) addLink(s[0].id, s[1].id); },
  sstate: v => { const s = A.obj(A.sel[0]); s.state = v; s.mk = ''; commit(); }, smark: v => { A.obj(A.sel[0]).mk = v; commit(); }, mark: (v, b) => { A.doc.set.look[b.dataset.k].mark = v; commit(); },
  lookall: () => { A.sel = []; if (A.tool !== 'select') A.tool = 'select'; refresh(); flush(); $('look').scrollIntoView({ block: 'start' }); },
  skip: v => { const l = A.obj(A.sel[0]); l.skip = (l.skip || []).includes(v) ? l.skip.filter(x => x !== v) : [...(l.skip || []), v]; commit(); },
  bindline: v => { A.active = v; refresh(); },
  bindall: () => { const l = cur(), n = LW.bind(A.doc, l, { max: 2.5 }); commit(); toast(n ? `${n} ${n === 1 ? 'Abschnitt' : 'Abschnitte'} gebunden` : 'Nichts zu binden.'); }, unbindall: () => { LW.unbind(cur()); commit(); },
  bind: v => { const [from, to] = v.split('|'); LW.bind(A.doc, cur(), { from, to }); commit(); }, unbind: v => { LW.unbind(cur(), ...v.split('|')); commit(); },
  openend: v => {
    const l = A.obj(A.sel[0]), en = LW.ends(l).find(x => x.s === v), s = st(v), nb = st(en.nb), g = A.doc.set.grid, d = LW.V(nb, s), e = A.L.E.get(LW.key(v, en.nb)), q = e ? (e.a === v ? [e.pts[1], e.pts[0]] : e.pts.slice(-2)) : [nb, s], u = LW.V(q[0], q[1]) || d, n = Math.max(3, Math.ceil(70 / g)), dg = Math.abs(u.x) > 0.3 && Math.abs(u.y) > 0.3, f = dg ? 0.75 : 1;
    const t = addStation({ x: Math.round(s.x + Math.sign(Math.round(u.x * 2)) * Math.round(n * f) * g), y: Math.round(s.y + Math.sign(Math.round(u.y * 2)) * Math.round(n * f) * g) }, ''); t.type = 'open';
    for (const r of l.routes) { if (r[r.length - 1] === v) { r.push(t.id); break; } if (r[0] === v) { r.unshift(t.id); break; } } A.sel = [{ k: 'station', id: t.id }]; commit(); flush(); rename(t);
  },
  estate: v => { const o = (A.doc.edges[A.sel[0].id] ||= {}); if (v === 'ok') for (const x of ['state', 'sev', 'note', 'only']) delete o[x]; else { o.state = v; if (v !== 'closed') delete o.sev; } commit(); },
  eonly: v => { const k = A.sel[0].id, o = A.doc.edges[k], all = A.L.E.get(k).lines.map(i => A.doc.lines[i].id), now = new Set((o.only || all).filter(x => all.includes(x))); now.has(v) ? now.delete(v) : now.add(v); if (!now.size) return toast('Mindestens eine Linie muss betroffen sein.'); if (now.size === all.length) delete o.only; else o.only = [...now]; commit(); },
  bstate: v => { A.block.state = v; refresh('panel'); },
  pickedge: v => { setTool('select'); select('edge', v); }, unblock: v => { const o = A.doc.edges[v]; for (const x of ['state', 'sev', 'note', 'only']) delete o[x]; commit(); }, unblockall: () => { for (const o of Object.values(A.doc.edges)) for (const x of ['state', 'sev', 'note', 'only']) delete o[x]; commit(); },
  rkind: v => { A.riverKind = v; refresh('panel'); }, rkset: v => { const r = A.obj(A.sel[0]); if (r.kind === v) return; r.kind = v; if (v === 'border') { r.w = 3; r.color = '#8a2f7b'; r.name ||= 'Verbundgrenze'; } else { r.w = 18; r.color = '#bfe0f2'; } commit(); },
  glyphs: async (v, b) => {
    closeInline(true); const how = b?.dataset?.use, o = A.sel.length === 1 ? A.obj(A.sel[0]) : null, cur0 = how === 'ikind' ? o?.kind : how === 'pickicon' ? A.iconKind : null, r = await LW.iconEditor(A, D, ask, cur0 && LW.glyphOf(cur0) ? cur0 : null); if (!r) return refresh();
    if (r.fresh) { if (how === 'sicon' && o?.icons) o.icons.push(r.id); else if (how === 'ikind' && o) o.kind = r.id; else { A.iconKind = r.id; if (A.tool !== 'icon') setTool('icon'); } } commit(); toast(r.fresh && !how ? 'Symbol gespeichert. Klicke auf eine Station oder freie Stelle, um es zu setzen.' : 'Symbol gespeichert');
  }, redo: () => restore('redo', 'undo'), delete: del,
  zoomin: () => zoomC(1.25), zoomout: () => zoomC(0.8), zoom100: () => zoomC(1 / A.view.k), fit,
  newline: () => { const l = newLine(); A.sel = [{ k: 'line', id: l.id }]; commit(); setTool('line'); },
  pick: (v, b) => { const k = b.dataset.k; if (A.tool !== 'select') setTool('select'); A.tab = k === 'line' ? 'lines' : k === 'station' ? 'stations' : A.tab; select(k, v); if (k === 'station') center(st(v)); },
  draw: () => { const id = A.sel[0].id, l = line(id); setTool('line'); A.active = id; A.sel = [{ k: 'line', id }]; if (l.routes[0].length && !LW.isRing(l.routes[0])) A.draft = { line: id, ri: 0, end: 'end' }; refresh(); },
  dice: () => { const s = A.obj(A.sel[0]); s.name = LW.randomName(new Set(A.doc.stations.map(x => x.name))); commit(); },
  assign: v => {
    const l = line(v), S = A.sel.filter(s => s.k === 'station').map(s => A.obj(s)); if (S.length === 1 && l.skip?.includes(S[0].id)) { l.skip = l.skip.filter(x => x !== S[0].id); return commit(); } const all = S.every(s => l.routes.some(r => r.includes(s.id)));
    if (all) S.forEach(s => LW.unassign(l, s.id));
    else { const n = S.filter(s => !l.routes.some(r => r.includes(s.id))); if (!l.routes[0].length && n.length > 2) { const w = Math.max(...n.map(s => s.x)) - Math.min(...n.map(s => s.x)), h = Math.max(...n.map(s => s.y)) - Math.min(...n.map(s => s.y)); n.sort((a, b) => (w >= h ? a.x - b.x : a.y - b.y)); l.routes[0] = n.map(s => s.id); } else n.forEach(s => LW.assign(A.doc, l, s.id)); }
    commit();
  },
  label: v => { A.obj(A.sel[0]).label = v; commit(); },
  sicon: v => { const s = A.obj(A.sel[0]), i = s.icons.indexOf(v); if (i < 0) s.icons.push(v); else s.icons.splice(i, 1); commit(); },
  ikind: v => { A.obj(A.sel[0]).kind = v; commit(); }, pickicon: v => { A.iconKind = v; refresh('panel'); }, akind: v => { A.areaKind = v; refresh('panel'); },
  color: v => { A.obj(A.sel[0]).color = v; commit(); }, lstyle: v => { A.obj(A.sel[0]).style = v; commit(); },
  rmstop: (v, b) => { const l = A.obj(A.sel[0]), ri = +b.dataset.r, r = l.routes[ri], ring = LW.isRing(r), i = +b.dataset.i; let q = ring ? r.slice(0, -1) : [...r]; q.splice(i % q.length, 1); q = LW.tidy(q); if (ring && q.length > 2) q.push(q[0]); l.routes[ri] = q; l.routes = l.routes.filter((x, n) => n === 0 || x.length > 1); if (A.draft && !l.routes[A.draft.ri]?.length) A.draft = null; commit(); },
  lup: () => mv(-1), ldown: () => mv(1), lrev: () => { const l = A.obj(A.sel[0]); l.routes[0].reverse(); A.draft = null; commit(); },
  emode: v => edgeSet('mode', v), ebend: v => edgeSet('bend', v), eclear: () => edgeSet('pts', ''), eauto: () => { peers(); edgeSet('order', ''); },
  eorder: (v, b) => { const id = A.sel[0].id, u = A.L.E.get(id).use.map(x => A.doc.lines[x.li].id), i = +v, j = i + +b.dataset.d; [u[i], u[j]] = [u[j], u[i]]; peers(); edgeSet('order', u); },
  split: () => { const id = A.sel[0].id, e = A.L.E.get(id); let t = 0; for (let i = 1; i < e.pts.length; i++) t += LW.dist(e.pts[i], e.pts[i - 1]); let h = t / 2, p = e.pts[0]; for (let i = 1; i < e.pts.length; i++) { const l = LW.dist(e.pts[i], e.pts[i - 1]); if (h <= l) { const q = LW.V(e.pts[i - 1], e.pts[i]); p = { x: Math.round(e.pts[i - 1].x + q.x * h), y: Math.round(e.pts[i - 1].y + q.y * h) }; break; } h -= l; } const o = onEdge(p); const s = splitEdge(id, o && o.key === id ? o.p : p); A.sel = [{ k: 'station', id: s.id }]; commit(); flush(); rename(s); },
  legauto: () => { A.doc.legend.auto = true; commit(); },
  zup: () => zmv(1), zdown: () => zmv(-1),
  gridall: () => { const g = A.doc.set.grid; A.doc.stations.forEach(s => { s.x = Math.round(s.x / g) * g; s.y = Math.round(s.y / g) * g; }); commit(); },
  align: v => {
    const S = A.sel.filter(s => s.k === 'station').map(s => A.obj(s)), g = A.doc.set.snap ? A.doc.set.grid : 1, rd = q => Math.round(q / g) * g;
    if (v === 'grid') S.forEach(s => { const q = A.doc.set.grid; s.x = Math.round(s.x / q) * q; s.y = Math.round(s.y / q) * q; });
    else if (v === 'dist') { const w = Math.max(...S.map(s => s.x)) - Math.min(...S.map(s => s.x)), h = Math.max(...S.map(s => s.y)) - Math.min(...S.map(s => s.y)); S.sort((a, b) => (w >= h ? a.x - b.x : a.y - b.y)); const a = { ...S[0] }, b = { ...S[S.length - 1] }; S.forEach((s, i) => { s.x = Math.round(a.x + (b.x - a.x) * i / (S.length - 1)); s.y = Math.round(a.y + (b.y - a.y) * i / (S.length - 1)); }); }
    else { const m = rd(S.reduce((a, s) => a + s[v], 0) / S.length); S.forEach(s => (s[v] = m)); }
    commit();
  },
  bulk: async () => {
    const r = await ask(`<h2>Mehrere Stationen anlegen</h2><label>Ein Name pro Zeile<textarea id="bk" rows="9" placeholder="Altstadt&#10;Marktplatz&#10;Hafen"></textarea></label><label>Gleich einer Linie zuordnen<select id="bl"><option value="">Noch nicht zuordnen</option>${A.doc.lines.map(l => `<option value="${l.id}">${LW.esc(l.num || '?')} ${LW.esc(l.name)}</option>`).join('')}<option value="+">Neue Linie anlegen</option></select></label><div class="btns"><button class="b" data-c="">Abbrechen</button><button class="pri" data-c="ok">Anlegen</button></div>`); if (r !== 'ok') return;
    const names = $('bk').value.split('\n').map(x => x.trim().slice(0, 200)).filter(Boolean).slice(0, 300), v = $('bl').value; if (!names.length) return; const has = A.doc.stations.length > 0, b = has ? LW.bounds(A.doc, { noLegend: true }) : { x: 0, y: -80, h: 0 }, g = A.doc.set.grid, l = v === '+' ? newLine() : line(v);
    const step = Math.max(80, Math.ceil(80 / g) * g), x0 = Math.ceil((b.x + 40) / g) * g, y0 = Math.ceil((b.y + b.h + 80) / g) * g, S = names.map((n, i) => addStation({ x: x0 + (i % 20) * step, y: y0 + Math.floor(i / 20) * 100 }, n)); if (l) { const q = l.routes[0]; if (LW.isRing(q)) S.forEach(s => LW.assign(A.doc, l, s.id)); else q.push(...S.map(s => s.id)); }
    A.sel = S.map(s => ({ k: 'station', id: s.id })); A.tab = 'stations'; commit(); flush(); fit();
  },
  new: async () => { closeInline(true); if (await guard()) load(LW.blank()); }, sample: async () => { if (await guard()) load(LW.normalize(JSON.parse(JSON.stringify(LW.sample())))); },
  open: async () => { closeInline(true); if (!(await guard())) return; if (D) return take(await D.open()); const i = document.createElement('input'); i.type = 'file'; i.accept = '.netzplan,.json'; i.onchange = async () => take({ text: await i.files[0].text() }); i.click(); },
  openPath: async p => { if (await guard()) take(await D.openPath(p)); },
  save: () => save(), saveas: () => save(true), saveclose: async () => { if (await save()) { stash(); D.closeNow(); } }, discard: () => { try { localStorage.setItem('linienwerk.auto', JSON.stringify(A.saved ? { doc: A.saved, path: A.path, dirty: false } : {})); } catch {} clearTimeout(autoT); D.closeNow(); },
  all: () => { A.tool = 'select'; A.sel = A.doc.stations.map(s => ({ k: 'station', id: s.id })); refresh(); },
  directory: async () => { closeInline(true); const r = await ask(`<style>${LW.dirCss}.dv{color:inherit!important}.dv p{color:var(--sub)!important}</style>${A.doc.lines.length ? LW.directory(A.doc) : '<h2>Linienverzeichnis</h2><p class="note">Sobald du Linien anlegst, stehen sie hier mit allen Stationen und Umstiegen.</p>'}<div class="btns">${A.doc.lines.length ? '<button class="b" data-c="csv">Als Tabelle (CSV)</button>' : ''}<button class="pri" data-c="">Schließen</button></div>`, true); if (r === 'csv') out(D ? await D.exportFile(A.doc.name + ' Linien', 'csv', LW.csv(A.doc)) : download('linien.csv', LW.csv(A.doc), 'text/csv')); },
  export: exportDlg,
  help: () => ask(`<h2>Bedienung und Tasten</h2><p class="note">Linienwerk ${LW.VERSION}</p><div class="keys">${[['V', 'Auswahl'], ['S', 'Station setzen'], ['L', 'Linie zeichnen'], ['F', 'Fläche: Zone, Wasser, Park'], ['W', 'Fluss oder Grenze'], ['B', 'Linie an eine Strecke binden'], ['X', 'Strecke sperren'], ['Y', 'Symbol'], ['T', 'Text'], ['U', 'Fußweg zwischen zwei Stationen'], ['R', 'Verbindung suchen'], ['Strg + C / X / V', 'Kopieren, ausschneiden, einfügen'], ['Strg + D', 'Auswahl oder Linie verdoppeln'], ['Strg + F', 'Station suchen'], ['Strg + I', 'Plan importieren'], ['G', 'Einrasten am Raster an/aus'], ['Mausrad', 'Vergrößern und verkleinern'], ['Leertaste + Ziehen', 'Ansicht verschieben (auch rechte Maustaste)'], ['Doppelklick', 'Station oder Text umbenennen'], ['Pfeiltasten', 'Auswahl verschieben'], ['Umschalt + Klick', 'Mehrere auswählen, beim Zeichnen vorhandener Strecke folgen'], ['Strg + Klick', 'Beim Zeichnen: Strecke ohne Halt folgen, im Leeren mit Pfeil enden'], ['Strg + K', 'Eigene Symbole'], ['Eingabe / Esc', 'Zeichnen beenden'], ['0', 'Ganzen Plan zeigen'], ['Strg + S', 'Speichern'], ['Strg + E', 'Exportieren']].map(([k, t]) => `<div><kbd>${k}</kbd></div><div>${t}</div>`).join('')}</div><div class="btns"><button class="pri" data-c="">Schließen</button></div>`)
};
const mv = d => { const l = A.doc.lines, i = l.findIndex(x => x.id === A.sel[0].id); [l[i], l[i + d]] = [l[i + d], l[i]]; commit(); };
const cur = () => (A.sel.length === 1 && A.sel[0].k === 'line' ? A.obj(A.sel[0]) : line(A.active));
const zmv = d => { const a = A.doc.areas, i = a.findIndex(x => x.id === A.sel[0].id), j = i + d; if (a[j]) { [a[i], a[j]] = [a[j], a[i]]; commit(); } };
const peers = () => { const e = A.L.E.get(A.sel[0].id); for (const t of A.L.atoms.values()) if (t.es.has(e)) for (const x of t.es) if (A.doc.edges[x.k]) delete A.doc.edges[x.k].order; }; // eine Trasse, eine Reihenfolge
const edgeSet = (k, v) => { const o = (A.doc.edges[A.sel[0].id] ||= {}); if (v === '') delete o[k]; else o[k] = v; commit(); };
const out = r => { if (!r) return; if (r.error) toast('Export hat nicht geklappt. ' + r.error); else toast('Exportiert: ' + r.path.split(/[\\/]/).pop(), 'Im Ordner zeigen', () => D.reveal()); };
let last = { fmt: 'png', width: 4000, paper: 'A3', dir: true, legend: true, transparent: false };
async function exportDlg() {
  closeInline(true); finishDraft(); if (!A.doc.stations.length && !A.doc.areas.length && !A.doc.texts.length) return toast('Der Plan ist noch leer.');
  const o = last, ro = (v, t, s) => `<label class="ck"><input type="radio" name="fmt" value="${v}"${o.fmt === v ? ' checked' : ''}><span><b>${t}</b><br><span style="color:var(--sub)">${s}</span></span></label>`;
  const p = ask(`<h2>Exportieren</h2>${ro('png', 'PNG', 'Bild für Web, Chat und Präsentation')}${ro('svg', 'SVG', 'Vektorgrafik zum Weiterbearbeiten, z. B. in Inkscape')}${ro('pdf', 'PDF', 'Zum Drucken, gestochen scharf in jeder Größe')}
<h3>Einstellungen</h3><label data-for="png">Breite<select id="x-w">${[[2000, '2000 Pixel'], [4000, '4000 Pixel'], [8000, '8000 Pixel, sehr groß']].map(([v, t]) => `<option value="${v}"${v === o.width ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label data-for="pdf">Papier<select id="x-p">${['A4', 'A3', 'A2', 'A1', 'A0'].map(v => `<option${v === o.paper ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label class="ck" data-for="pdf"><input type="checkbox" id="x-d"${o.dir ? ' checked' : ''}>Linienverzeichnis anhängen</label><label class="ck"><input type="checkbox" id="x-l"${o.legend ? ' checked' : ''}${A.doc.legend.on ? '' : ' disabled'}>Mit Legende</label><label class="ck" data-for="png svg"><input type="checkbox" id="x-t"${o.transparent ? ' checked' : ''}>Durchsichtiger Hintergrund</label>
<div class="btns"><button class="b" data-c="">Abbrechen</button><button class="pri" data-c="ok">Exportieren</button></div>`);
  const sync = () => { const f = dlg.querySelector('[name=fmt]:checked').value; dlg.querySelectorAll('[data-for]').forEach(x => (x.style.display = x.dataset.for.includes(f) ? '' : 'none')); }; dlg.querySelectorAll('[name=fmt]').forEach(x => (x.onchange = sync)); sync();
  if ((await p) !== 'ok') return; last = { fmt: dlg.querySelector('[name=fmt]:checked').value, width: +$('x-w').value, paper: $('x-p').value, dir: $('x-d').checked, legend: $('x-l').checked, transparent: $('x-t').checked };
  const q = { width: last.width, noLegend: !last.legend, transparent: last.transparent && last.fmt !== 'pdf', paper: last.paper, dir: last.dir }, n = A.doc.name; toast('Export läuft …');
  try {
    let r; if (last.fmt === 'svg') { const s = LW.svg(A.doc, { ...q, width: 0 }).svg; r = D ? await D.exportFile(n, 'svg', s) : download(n + '.svg', s, 'image/svg+xml'); }
    if (last.fmt === 'png') { const b = await LW.png(A.doc, q); r = D ? await D.exportFile(n, 'png', b) : download(n + '.png', b, 'image/png'); }
    if (last.fmt === 'pdf') { const h = LW.pdfHtml(A.doc, q); if (!D) return toast('PDF gibt es nur im Windows-Programm.'); r = await D.exportPdf(n, h); }
    $('toasts').replaceChildren(); out(r);
  } catch (e) { toast('Export hat nicht geklappt. ' + e.message); }
  refresh('map');
}
A.X = X;
document.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return; closeInline(true); X[b.dataset.a]?.(b.dataset.v, b); });

/* ---- Tastatur ---- */
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !['range', 'checkbox', 'color', 'radio'].includes(e.target.type), c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (dlg.open) return;
  if (c) { const m = { s: e.shiftKey ? 'saveas' : 'save', o: 'open', n: 'new', e: 'export', l: 'directory', f: 'find', i: 'import', k: 'glyphs' }[k] || (typing ? null : { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', a: 'all', c: 'copy', x: 'cut', v: 'paste', d: 'dup' }[k]); if (m) { e.preventDefault(); if (typing) e.target.blur(); X[m](); } return; }
  if (e.key === 'F1') return X.help(); if (typing) { if (e.key === 'Escape') e.target.blur(); return; } if (e.altKey) return;
  if (e.key === ' ') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); A.space = true; chrome(); } return; }
  if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return;
  const t = Object.entries(TOOLS).find(([, v]) => v[1].toLowerCase() === k); if (t) { e.preventDefault(); return setTool(t[0]); }
  if (k === 'g') return X.snap(); if (k === '0') return fit(); if (k === '+') return X.zoomin(); if (k === '-') return X.zoomout();
  if (e.key === 'Delete' || (e.key === 'Backspace')) { if (A.draft?.pts) { A.draft.pts.pop(); if (!A.draft.pts.length) A.draft = null; return overlay(); } return del(); }
  if (e.key === 'Enter') { finishDraft(); return; }
  if (e.key === 'Escape') { if (A.block.from) { A.block.from = null; return overlay(); } if (finishDraft(true)) return; if (A.tool !== 'select') return setTool('select'); A.sel = []; return refresh(); }
  if (['route', 'link', 'bind', 'block'].includes(A.tool)) return;
  const v = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (v && A.sel.length && e.target.type !== 'range') { e.preventDefault(); const g = A.doc.set.snap ? A.doc.set.grid : e.shiftKey ? 10 : 1; A.sel.forEach(s => { const o = A.obj(s); if (o.pts) { o.pts.forEach(p => { p.x += v[0] * g; p.y += v[1] * g; }); if (o.tx !== undefined) { o.tx += v[0] * g; o.ty += v[1] * g; } } else if (isFinite(o.x)) { if (s.k === 'legend') o.auto = false; o.x += v[0] * g; o.y += v[1] * g; } }); commit(); }
});
document.addEventListener('keyup', e => { if (e.key === ' ') { A.space = false; chrome(); } if (e.key === 'Shift') A.shift = false; });
window.addEventListener('blur', () => { A.space = false; });
new ResizeObserver(() => { if (A.doc) { drawView(); if (!A.fitted && stage.clientWidth > 300) { A.fitted = true; fit(); } } }).observe(stage);
document.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', async e => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); if (await guard()) take(D ? await D.dropped(f) : { text: await f.text() }); });
D?.onCmd((c, v) => { if (dlg.open && c !== 'discard') { if (c !== 'saveclose') return; dlg.close(''); } X[c]?.(v); });
window.addEventListener('beforeunload', stash);

/* ---- Start ---- */
(async () => {
  const s = document.createElement('style'); s.textContent = LW.fontCss(); document.head.append(s);
  await Promise.all(['Barlow', 'Overpass'].flatMap(f => [500, 700].map(w => document.fonts.load(`${w} 20px ${f}`, 'Aäł')))); LW.clearMeasure();
  let a = null; try { a = JSON.parse(localStorage.getItem('linienwerk.auto') || 'null'); } catch {}
  const f = D ? await D.start() : null;
  try { if (a?.doc) { load(LW.normalize(JSON.parse(a.doc)), a.path, !a.dirty); if (a.dirty && !f) toast('Dein letzter Stand ist wieder da. Er ist noch nicht gespeichert.'); } } catch { a = null; }
  if (!A.doc) load(LW.normalize(JSON.parse(JSON.stringify(LW.sample()))));
  if (f) { if (a?.dirty && !f.error) { if (await guard()) take(f); } else take(f); }
  document.body.dataset.ready = '1';
})();
})(window.LW);
