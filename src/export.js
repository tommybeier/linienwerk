/* Linienwerk – Linienverzeichnis und Export */
(function (LW) {
'use strict';
const e = LW.esc;
LW.dirCss = `.dv{color:#14171a;font:500 13px/1.4 Barlow,Arial,sans-serif}.dv h1{font-size:26px;margin:0 0 4px}.dv .s{color:#55616b;margin:0 0 20px}.dv section{break-inside:avoid;margin:0 0 22px;border-top:2px solid var(--c);padding-top:10px}.dv h2{display:flex;align-items:center;gap:10px;font-size:17px;margin:0 0 2px}.dv h2 b,.dv .x{display:inline-grid;place-items:center;font-weight:700;line-height:1}.dv h2 b{min-width:34px;height:24px;padding:0 7px;font-size:14px}.dv .x{min-width:20px;height:16px;padding:0 4px;font-size:11px;margin-left:4px;font-style:normal}.dv p{margin:0 0 8px;color:#55616b}.dv ol{columns:3 190px;column-gap:26px;margin:0 0 8px;padding:0;list-style:none}.dv li{break-inside:avoid;display:flex;flex-wrap:wrap;row-gap:2px;align-items:center;padding:2px 0 2px 16px;position:relative}.dv li::before{content:"";position:absolute;left:0;width:8px;height:8px;border-radius:50%;border:2px solid var(--c);box-sizing:border-box}.dv li span{flex:0 1 auto}.dv small{color:#55616b;font-size:11px;font-weight:700;margin-left:6px}.dv h1.g{font-size:20px;margin:30px 0 10px}.dv ul{columns:3 190px;column-gap:26px;margin:0 0 20px;padding:0}.dv ul li{padding-left:0}.dv ul li::before{display:none}`;
const tag = (l, t, c) => `<${t} class="${c}" style="${l.style === 'hollow' ? `box-shadow:inset 0 0 0 2px ${l.color}` : `background:${l.color};color:${LW.on(l.color)}`};border-radius:${l.type === 'sbahn' ? 12 : l.type === 'ubahn' ? 2 : 4}px">${e(l.num || '?')}</${t}>`;
LW.directory = doc => {
  const by = Object.fromEntries(doc.stations.map(s => [s.id, s])), nm = i => e(LW.plain(by[i])), used = new Set(doc.lines.flatMap(l => LW.halts(doc, l))), L = doc._L || (LW.draw(doc), doc._L), cell = s => { const m = L.M.get(s); return m && L.sg ? LW.cellOf(L.sg, { x: m.cx, y: m.cy }) : ''; };
  const notes = [...L.E.values()].filter(q => doc.edges[q.k]?.state).map(q => ({ q, o: doc.edges[q.k] }));
  return `<div class="dv"><h1>${e(doc.name)}</h1><p class="s">Linienverzeichnis · ${doc.lines.length} ${doc.lines.length === 1 ? 'Linie' : 'Linien'}, ${used.size} ${used.size === 1 ? 'Station' : 'Stationen'}</p>${doc.lines.map(l => {
    const en = LW.endText(l, nm), n = LW.halts(doc, l).length, thru = s => (l.skip || []).includes(s);
    return `<section style="--c:${l.color}"><h2>${tag(l, 'b', '')}${en || 'Ohne Verlauf'}</h2><p>${l.name ? e(l.name) + ' · ' : ''}${LW.TYPES[l.type]} · ${n} ${n === 1 ? 'Station' : 'Stationen'}${n > 1 ? ` · ${String(LW.lineTime(doc, l)).replace('.', ',')} Min. Fahrzeit` : ''}${l.takt ? ' · ' + e(l.takt) : ''}</p>${l.routes.map((r, i) => (r.length ? `${i ? `<p>Ast ab ${nm(r[0])}</p>` : ''}<ol>${(LW.isRing(r) ? r.slice(0, -1) : r).filter(s => !thru(s)).map(s => `<li><span>${LW.isOpen(by[s]) ? '→ ' + (by[s].name ? 'weiter nach ' + nm(s) : 'weiter außerhalb des Plans') : nm(s)}${by[s].state === 'plan' ? ' (geplant)' : by[s].state === 'closed' ? ' (gesperrt)' : ''}</span>${cell(s) ? `<small>${cell(s)}</small>` : ''}${LW.linesAt(doc, s).filter(q => q !== l).map(q => tag(q, 'i', 'x')).join('')}</li>`).join('')}</ol>` : '')).join('')}</section>`;
  }).join('')}${notes.length ? `<h1 class="g">Änderungen auf der Strecke</h1><ul>${notes.map(({ q, o }) => `<li><span><b>${nm(q.a)} – ${nm(q.b)}</b>: ${LW.TRACK[o.state].toLowerCase()}${o.note ? ', ' + e(o.note) : ''}${o.sev ? ', Ersatzverkehr (SEV)' : ''}</span>${o.only ? o.only.map(i => doc.lines.find(l => l.id === i)).filter(Boolean).map(l => tag(l, 'i', 'x')).join('') : ''}</li>`).join('')}</ul>` : ''}${used.size ? `<h1 class="g">Stationsregister</h1><ul class="rg">${doc.stations.filter(s => used.has(s.id)).sort((a, b) => LW.plain(a).localeCompare(LW.plain(b), 'de')).map(s => `<li><span>${nm(s.id)}</span>${cell(s.id) ? `<small>${cell(s.id)}</small>` : ''}${LW.linesAt(doc, s.id).map(l => tag(l, 'i', 'x')).join('')}</li>`).join('')}</ul>` : ''}${doc.info.stand || doc.info.by ? `<p class="s">${e([doc.info.stand && 'Stand: ' + doc.info.stand, doc.info.by].filter(Boolean).join(' · '))}</p>` : ''}</div>`;
};
LW.csv = doc => {
  const by = Object.fromEntries(doc.stations.map(s => [s.id, s])), q = v => { let t = String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, rows = [['Linie', 'Name', 'Verkehrsmittel', 'Ast', 'Nr.', 'Station', 'Umstieg', 'Tarifzone', 'Halt', 'Status', 'Planquadrat']], L = doc._L || (LW.draw(doc), doc._L);
  doc.lines.forEach(l => l.routes.forEach((r, ri) => r.forEach((s, i) => rows.push([l.num, l.name, LW.TYPES[l.type], ri || '', i + 1, by[s].name.replace(/\n/g, ' '), LW.linesAt(doc, s).filter(x => x !== l).map(x => x.num).join(', '), LW.panels.zoneOf(doc, by[s]), LW.isOpen(by[s]) ? 'offenes Ende' : (l.skip || []).includes(s) ? 'fährt durch' : 'ja', LW.STATES[by[s].state], L.sg ? LW.cellOf(L.sg, { x: L.M.get(s).cx, y: L.M.get(s).cy }) : '']))));
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
};
LW.png = async (doc, o) => {
  const r = LW.svg(doc, { ...o, width: o.width }), h = Math.round(o.width * r.h / r.w);
  if (o.width > 16000 || h > 16000 || o.width * h > 200e6) throw new Error('Das Bild wird zu groß. Wähle eine kleinere Breite.');
  const u = URL.createObjectURL(new Blob([r.svg], { type: 'image/svg+xml' })), im = new Image(); im.src = u;
  try {
    await im.decode(); const c = document.createElement('canvas'); c.width = o.width; c.height = h; const x = c.getContext('2d');
    x.drawImage(im, 0, 0, o.width, h); await new Promise(f => setTimeout(f, 150)); x.clearRect(0, 0, o.width, h); x.drawImage(im, 0, 0, o.width, h); // zweiter Durchgang: eingebettete Schrift ist dann sicher geladen
    const b = await new Promise(f => c.toBlob(f, 'image/png')); if (!b) throw new Error('Das Bild konnte nicht erzeugt werden. Wähle eine kleinere Breite.'); return new Uint8Array(await b.arrayBuffer());
  } finally { URL.revokeObjectURL(u); }
};
const MM = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
LW.pdfHtml = (doc, o) => {
  const r = LW.svg(doc, { ...o, fonts: false }), land = r.w >= r.h, [a, b] = MM[o.paper], [w, h] = land ? [b, a] : [a, b];
  return { size: o.paper, landscape: land, html: `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${e(doc.name)}</title><style>${LW.fontCss()}@page plan{size:${w}mm ${h}mm;margin:0}@page dir{size:210mm 297mm;margin:16mm 15mm}*{print-color-adjust:exact}body{margin:0}.pl{page:plan;width:${w}mm;height:${h - 0.5}mm;padding:8mm;box-sizing:border-box;background:${o.transparent ? '#fff' : doc.set.bg};overflow:hidden}.pl svg{width:100%;height:100%;display:block}.di{page:dir;break-before:page}${LW.dirCss}</style></head><body><div class="pl">${r.svg}</div>${o.dir ? `<div class="di">${LW.directory(doc)}</div>` : ''}</body></html>` };
};
})(window.LW);
