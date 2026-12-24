/* Linienwerk – Verbindung zu Iconstack (iconstack.io). Läuft im Hauptprozess.
   Zuerst wird die Such-Schnittstelle gefragt. Antwortet sie nicht, dient das ebenfalls veröffentlichte
   Gesamtverzeichnis als Ersatz. Geladenes bleibt auf dem Rechner und steht danach auch ohne Internet bereit. */
const fs = require('fs'), path = require('path');
const API = 'https://sglpxftkuzsqdpdhftwv.supabase.co/functions/v1/', WEB = 'https://iconstack.io/api/';
const LIBS = { tabler: 'Tabler', lucide: 'Lucide', material: 'Material', phosphor: 'Phosphor', mingcute: 'MingCute', carbon: 'Carbon', 'fluent-ui': 'Fluent UI', solar: 'Solar', hugeicon: 'Hugeicons', iconoir: 'Iconoir', bootstrap: 'Bootstrap', heroicons: 'Heroicons', iconsax: 'Iconsax', iconamoon: 'IconaMoon', majesticon: 'Majesticons', line: 'Line', feather: 'Feather', octicons: 'Octicons', pixelart: 'Pixelart', radix: 'Radix', simple: 'Marken (Simple Icons)' };
const ORDER = Object.keys(LIBS), DAY = 864e5;
// Der Katalog ist englisch: gängige deutsche Begriffe werden übersetzt
const DE = { zug: 'train', bahn: 'train', züge: 'train', bahnhof: 'train', lok: 'locomotive', lokomotive: 'locomotive', straßenbahn: 'tram', tram: 'tram', 'u-bahn': 'subway', ubahn: 'subway', 's-bahn': 'train', sbahn: 'train', seilbahn: 'cable car', gondel: 'cable car', bus: 'bus', haltestelle: 'bus stop', taxi: 'taxi', auto: 'car', parken: 'parking', parkplatz: 'parking', fahrrad: 'bicycle', rad: 'bicycle', roller: 'scooter', motorrad: 'motorcycle', schiff: 'ship', boot: 'boat', fähre: 'ferry', hafen: 'anchor', anker: 'anchor', flugzeug: 'airplane', flughafen: 'airport', fliegen: 'airplane', fußgänger: 'walk', laufen: 'walk', gehen: 'walk', treppe: 'stairs', rolltreppe: 'escalator', aufzug: 'elevator', fahrstuhl: 'elevator', rollstuhl: 'wheelchair', barrierefrei: 'accessible', wc: 'toilet', toilette: 'toilet', kinderwagen: 'stroller', gepäck: 'luggage', koffer: 'luggage', fahrkarte: 'ticket', ticket: 'ticket', automat: 'vending', uhr: 'clock', zeit: 'clock', fahrplan: 'calendar', kalender: 'calendar', info: 'info', information: 'info', warnung: 'warning', achtung: 'alert', baustelle: 'construction', bau: 'construction', bagger: 'excavator', kran: 'crane', sperrung: 'barrier', gesperrt: 'ban', verboten: 'forbidden', stop: 'stop', schloss: 'castle', burg: 'castle', turm: 'tower', kirche: 'church', dom: 'church', moschee: 'mosque', synagoge: 'synagogue', tempel: 'temple', museum: 'museum', theater: 'theater', kino: 'movie', film: 'movie', musik: 'music', konzert: 'music', kunst: 'palette', galerie: 'palette', bibliothek: 'book', buch: 'book', schule: 'school', universität: 'graduation', uni: 'graduation', hochschule: 'graduation', krankenhaus: 'hospital', klinik: 'hospital', arzt: 'doctor', apotheke: 'pharmacy', feuerwehr: 'fire', feuer: 'fire', polizei: 'police', rathaus: 'government', stadt: 'city', dorf: 'village', haus: 'home', wohnen: 'home', hochhaus: 'building', gebäude: 'building', fabrik: 'factory', industrie: 'factory', werk: 'factory', lager: 'warehouse', büro: 'office', hotel: 'hotel', bett: 'bed', restaurant: 'restaurant', essen: 'restaurant', café: 'coffee', kaffee: 'coffee', bier: 'beer', markt: 'store', laden: 'store', einkaufen: 'shopping', einkauf: 'shopping', messe: 'exhibition', stadion: 'stadium', fußball: 'soccer', sport: 'sport', schwimmen: 'swimming', schwimmbad: 'swimming', bad: 'swimming', strand: 'beach', see: 'water', wasser: 'water', welle: 'waves', wellen: 'waves', fluss: 'river', brücke: 'bridge', tunnel: 'tunnel', berg: 'mountain', gebirge: 'mountain', wald: 'forest', baum: 'tree', park: 'tree', garten: 'flower', blume: 'flower', zoo: 'elephant', tier: 'paw', tiere: 'paw', hund: 'dog', pferd: 'horse', vogel: 'bird', fisch: 'fish', freizeitpark: 'ferris', riesenrad: 'ferris', spielplatz: 'playground', windrad: 'windmill', mühle: 'windmill', kraftwerk: 'power', strom: 'bolt', blitz: 'bolt', sonne: 'sun', mond: 'moon', nacht: 'moon', schnee: 'snow', ski: 'ski', wandern: 'hiking', zelt: 'tent', camping: 'tent', friedhof: 'grave', denkmal: 'monument', brunnen: 'fountain', bank: 'bank', geld: 'cash', post: 'mail', brief: 'mail', paket: 'package', telefon: 'phone', wlan: 'wifi', computer: 'computer', stern: 'star', herz: 'heart', krone: 'crown', flagge: 'flag', fahne: 'flag', karte: 'map', ort: 'pin', ziel: 'flag', kompass: 'compass', pfeil: 'arrow', links: 'left', rechts: 'right', oben: 'up', unten: 'down', kreuz: 'cross', haken: 'check', plus: 'plus', mensch: 'user', person: 'user', leute: 'users', familie: 'family', kind: 'child', werkzeug: 'tool', werkstatt: 'wrench', schlüssel: 'key', tür: 'door', eingang: 'entrance', ausgang: 'exit', müll: 'trash', rakete: 'rocket' };
const words = q => String(q).toLowerCase().trim().split(/[\s,]+/).filter(Boolean).slice(0, 5).flatMap(w => (DE[w] || w).split(' '));

module.exports = (dir, fetcher) => {
  const mem = new Map(), busy = new Map(); let apiDown = 0; const safe = l => Object.prototype.hasOwnProperty.call(LIBS, l);
  const get = async (url, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetcher(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } finally { clearTimeout(t); } };
  const load = (name, url, ok) => {
    if (mem.has(name)) return Promise.resolve(mem.get(name)); if (busy.has(name)) return busy.get(name);
    const p = (async () => {
      const f = path.join(dir, name + '.json'); let old = null, fresh = false; try { const st = fs.statSync(f); old = JSON.parse(fs.readFileSync(f, 'utf8')); if (!ok(old)) old = null; fresh = !!old && Date.now() - st.mtimeMs < 60 * DAY; } catch {}
      if (!fresh) try { const t = await get(url, 90000), j = JSON.parse(t); if (!ok(j)) throw new Error('Format'); old = j; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); } catch {} } catch (e) { if (!old) throw e; }
      mem.set(name, old); return old;
    })().finally(() => busy.delete(name)); busy.set(name, p); return p;
  };
  const index = () => load('verzeichnis', WEB + 'icons-index.json', j => j && Array.isArray(j.icons)), lib = l => load('bibliothek-' + l, WEB + 'svg/' + l + '.json', j => j && typeof j === 'object' && Object.values(j).some(v => typeof v === 'string'));
  const local = async (w, l, from, n) => {
    const ix = await index(), out = [];
    for (const i of ix.icons) {
      if (!i || !safe(i.l) || (l ? i.l !== l : i.l === 'simple')) continue; const key = String(i.id).slice(i.l.length + 1).toLowerCase(), parts = key.split(/[^a-z0-9]+/), tags = i.t || []; let s = 0, all = true;
      for (const q of w) { const h = parts[0] === q ? 12 : parts.includes(q) ? 9 : tags.includes(q) ? 5 : q.length > 2 && key.includes(q) ? 4 : q.length > 2 && tags.some(t => String(t).includes(q)) ? 2 : 0; if (!h) { all = false; break; } s += h; }
      if (all) out.push([s * 10 - parts.length * 3 - ORDER.indexOf(i.l) * 0.6, i]);
    }
    out.sort((a, b) => b[0] - a[0]);
    // gleiche Bibliothek nicht am Stück: so stehen verschiedene Zeichenstile nebeneinander
    return { total: out.length, items: out.slice(from, from + n).map(([, i]) => ({ lib: i.l, id: String(i.id).slice(i.l.length + 1), name: String(i.n || i.id).slice(0, 60) })) };
  };
  return {
    LIBS,
    async search(q, l, from = 0, n = 48) {
      const w = words(q); if (!w.length) return { total: 0, items: [] }; if (l && !safe(l)) l = ''; from = Math.max(0, Math.min(5000, from | 0));
      if (Date.now() - apiDown > 6e5 && from <= 1000) try {
        const j = JSON.parse(await get(`${API}icon-search?q=${encodeURIComponent(w.join(' '))}${l ? '&library=' + l : ''}&limit=${n}&offset=${from}`, 5000));
        if (Array.isArray(j.results)) { const items = j.results.filter(r => r && safe(r.library) && (l || r.library !== 'simple')).map(r => ({ lib: r.library, id: String(r.id).startsWith(r.library + '-') ? String(r.id).slice(r.library.length + 1) : String(r.id), name: String(r.name || r.id).slice(0, 60) })); if (items.length || from) return { total: +j.total || items.length, items, via: 'api' }; }
      } catch { apiDown = Date.now(); }
      return { ...(await local(w, l, from, n)), via: 'verzeichnis' };
    },
    // mehrere Symbole auf einmal: [{lib,id}] → [svg|null]
    async svgs(list) {
      return Promise.all((Array.isArray(list) ? list : []).slice(0, 100).map(async o => {
        if (!o || !safe(o.lib)) return null; const id = String(o.id);
        try { const L = await lib(o.lib), v = Object.prototype.hasOwnProperty.call(L, id) ? L[id] : null; if (typeof v === 'string') return v; } catch {}
        if (Date.now() - apiDown > 6e5) try { const j = JSON.parse(await get(`${API}icon-svg?library=${o.lib}&id=${encodeURIComponent(id)}`, 5000)); if (typeof j.svg === 'string') return j.svg; } catch {} return null;
      }));
    }
  };
};
