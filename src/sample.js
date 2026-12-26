/* Beispielnetz der erfundenen Stadt Falkenmünde und Namensideen */
(function (LW) {
'use strict';
LW.sample = () => {
  const d = LW.blank(), id = {}; d.name = 'Liniennetz Falkenmünde';
  const S = (k, name, x, y, o = {}) => { const s = { id: 's' + (d.stations.length + 1), name, x, y, type: 'auto', label: 'auto', lx: 20, ly: 0, bold: false, hide: false, icons: [], ...o }; id[k] = s.id; d.stations.push(s); };
  S('eul', 'Eulenhorst', 80, 260); S('wie', 'Wiesengrund', 140, 320); S('kup', 'Kupfergraben', 220, 400); S('zol', 'Altes Zollhaus', 340, 400); S('rat', 'Rathaus', 440, 400, { icons: ['info'] });
  S('hbf', 'Hauptbahnhof', 580, 400, { type: 'hub', bold: true, icons: ['train', 'lift'] }); S('ope', 'Opernplatz', 680, 400, { icons: ['theatre'] }); S('gla', 'Glasmacherstraße', 780, 400); S('ost', 'Osttor', 880, 400, { icons: ['lift'] }); S('mue', 'Mühlenbruch', 960, 320); S('fal', 'Falkenstein', 1020, 260, { icons: ['castle'] });
  S('nor', 'Nordhafen', 580, 60, { icons: ['ferry'] }); S('fis', 'Fischmarkt', 580, 140); S('sal', 'Salzspeicher', 580, 220, { icons: ['museum'] }); S('dom', 'Domplatz', 580, 320);
  S('vol', 'Volksgarten', 580, 500, { icons: ['tree', 'lift'] }); S('ste', 'Sternwarte', 580, 580); S('sue', 'Südpark', 640, 680, { icons: ['stadium'] }); S('zie', 'Ziegelhütte', 780, 680);
  S('flu', 'Flughafen', 1000, 80, { icons: ['plane', 'lift'] }); S('luf', 'Luftschiffwerft', 900, 80); S('mes', 'Messe', 800, 80); S('the', 'Lichtspielhaus', 680, 220);
  S('tuc', 'Tuchmarkt', 440, 500); S('wei', 'Weidendamm', 360, 580); S('klo', 'Klosterberg', 280, 660, { icons: ['uni'] }); S('hir', 'Hirschau', 160, 660, { icons: ['park'] });
  S('moo', 'Moorfeld', 80, 500, { icons: ['park'] }); S('tor', 'Torfkanal', 200, 500); S('lin', 'Lindenhof', 340, 500); S('gas', 'Gaswerk', 700, 500); S('son', 'Sonnenhang', 980, 400); S('rab', 'Rabenfels', 1080, 400, { icons: ['hospital'] });
  S('str', 'Strandbad', 220, 100, { icons: ['beach'] }); S('due', 'Dünenweg', 280, 180); S('wer', 'Alte Werft', 340, 300); S('sta', 'Stahlwerk', 780, 580); S('hei', 'Heidekrug', 780, 760, { icons: ['bike'] });
  S('kun', 'Kunsthalle', 440, 220); S('kas', 'Kastanienallee', 780, 300); S('moe', 'Möweninsel', 400, 60);
  const L = (num, type, color, r, o = {}) => d.lines.push({ id: 'l' + (d.lines.length + 1), num, name: '', color, type, style: 'solid', w: 1, routes: [r.split(' ').map(k => id[k])], ...o });
  L('U1', 'ubahn', '#d7263d', 'eul wie kup zol rat hbf ope gla ost mue fal');
  L('U2', 'ubahn', '#0a5cb8', 'nor fis sal dom hbf vol ste sue zie');
  L('U3', 'ubahn', '#f2a900', 'flu luf mes the dom rat tuc wei klo hir');
  L('S1', 'sbahn', '#1f8a4c', 'moo tor lin tuc vol gas ost son rab');
  L('S2', 'sbahn', '#7b3fa0', 'str due wer zol lin tuc vol gas sta zie hei');
  L('7', 'tram', '#d64f93', 'due kun sal the kas gla sta', { w: 0.65 });
  L('F', 'faehre', '#00a3ad', 'nor moe str', { style: 'dash', w: 0.6 });
  const A = (kind, name, color, p, o = {}) => d.areas.push({ id: 'a' + (d.areas.length + 1), kind, name, color, round: 24, pts: p.map(([x, y]) => ({ x, y })), ...o });
  A('zone', 'B', '#f1f3f4', [[20, 180], [180, 20], [1060, 20], [1200, 160], [1200, 700], [1080, 820], [120, 820], [20, 720]], { tx: 60, ty: 780 });
  A('zone', 'A', '#e1e6e9', [[380, 180], [820, 180], [920, 280], [920, 480], [800, 600], [420, 600], [300, 480], [300, 260]], { tx: 860, ty: 260, round: 40 });
  A('water', 'Falkenbucht', '#bfe0f2', [[-20, -80], [720, -80], [720, -20], [620, 80], [460, 80], [420, 120], [330, 120], [290, 80], [140, 80], [100, 120], [-20, 120]], { tx: 150, ty: -10, round: 30 });
  A('green', '', '#cfe6c4', [[480, 640], [580, 640], [620, 680], [620, 780], [520, 780], [440, 720], [440, 680]], { round: 40 });
  d.rivers.push({ id: 'r1', name: 'Falke', color: '#bfe0f2', w: 20, at: 78, pts: [[510, 70], [510, 460], [670, 620], [900, 620], [1000, 720], [1200, 720]].map(([x, y]) => ({ x, y })) });
  d.legend = { on: true, x: 1250, y: -80, cols: 1, signs: true };
  // Regionalexpress: folgt der U2, hält aber nur an wichtigen Stationen und verlässt den Plan mit einem Pfeil
  S('kal', 'Kaltenbrunn', 640, 860, { type: 'open' }); L('RE5', 'regio', '#8c5a2b', 'nor hbf sue', { takt: 'stündlich' }); const re = d.lines[d.lines.length - 1]; re.skip = []; LW.bind(d, re, {}); re.routes[0].push(id.kal);
  d.info = { stand: '12/2026', by: 'Verkehrsbetriebe Falkenmünde' };
  return d;
};
const A = ['Eulen', 'Falken', 'Linden', 'Kupfer', 'Silber', 'Mond', 'Nebel', 'Dorn', 'Raben', 'Wolfs', 'Birken', 'Stein', 'Sonnen', 'Winter', 'Mühlen', 'Königs', 'Glas', 'Salz', 'Hirsch', 'Ahorn', 'Bären', 'Krähen', 'Moos', 'Sturm', 'Fuchs', 'Erlen', 'Kaiser', 'Schwanen', 'Tannen', 'Ziegel'];
const B = ['brück', 'feld', 'hain', 'tal', 'berg', 'grund', 'stein', 'furt', 'horst', 'au', 'bach', 'winkel', 'hof', 'damm', 'tor', 'platz', 'allee', 'ufer', 'heide', 'markt', 'graben', 'werder', 'wiesen', 'höhe', 'steg'];
LW.randomName = used => { for (let i = 0; i < 60; i++) { const n = A[Math.random() * A.length | 0] + B[Math.random() * B.length | 0]; if (!used.has(n) && !/^Falkenstein|Birkenau$/.test(n)) return n; } return 'Neue Station'; };
})(window.LW);
