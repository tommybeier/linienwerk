/* Linienwerk – Hauptprozess: Fenster, Menü, Dateien, PDF */
const { app, BrowserWindow, Menu, dialog, ipcMain, shell, session, net } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os');
const LINUX = process.platform === 'linux';
let win, dirty = false, title = '', closing = false, lastExport = null;
const known = new Set(); // Pfade, die über einen Dateidialog oder „Zuletzt geöffnet“ freigegeben sind
const recentFile = () => path.join(app.getPath('userData'), 'zuletzt.json');
let recent = [];
const FILT = [{ name: 'Linienwerk-Plan', extensions: ['netzplan'] }];
const cmd = (c, v) => win && win.webContents.send('cmd', c, v);
const addRecent = p => { known.add(p); recent = [p, ...recent.filter(x => x !== p)].slice(0, 8); try { fs.writeFileSync(recentFile(), JSON.stringify(recent)); } catch {} menu(); };
const read = p => { const text = fs.readFileSync(p, 'utf8'); addRecent(p); return { path: p, text }; };
const argFile = argv => argv.slice(1).find(a => /\.netzplan$/i.test(a) && fs.existsSync(a));
// Erst vollständig in eine Nachbardatei schreiben, dann ersetzen: ein Abbruch zerstört nie den alten Stand
const write = (p, data) => { const t = p + '.tmp'; fs.writeFileSync(t, data); fs.renameSync(t, p); };
// Pläne aus älteren Versionen vor dem ersten Überschreiben einmalig sichern
const keepOld = p => { if (!fs.existsSync(p)) return; let v; try { v = JSON.parse(fs.readFileSync(p, 'utf8')).v; } catch { return; } if (v !== 1 && v !== 2) return; const b = p.replace(/\.netzplan$/i, '') + ` (Sicherung 1.0.${v - 1}).netzplan`; if (!fs.existsSync(b)) fs.copyFileSync(p, b); };
const fail = e => ({ error: e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES' ? 'Die Datei ist gesperrt oder schreibgeschützt. Schließe sie in anderen Programmen oder wähle einen anderen Ort.' : e.code === 'ENOENT' ? 'Die Datei wurde nicht gefunden.' : e.code === 'ENOSPC' ? 'Auf dem Datenträger ist kein Platz mehr frei.' : e.message });
// Der GTK-Dialog ergänzt keine Endung. Gibt es die ergänzte Datei schon, hat er auch nicht nach dem Ersetzen gefragt.
const withExt = (p, ext) => {
  if (!LINUX || path.extname(p).toLowerCase() === '.' + ext) return p; p += '.' + ext; if (!fs.existsSync(p)) return p;
  return dialog.showMessageBoxSync(win, { type: 'warning', title: 'Linienwerk', message: `„${path.basename(p)}“ ersetzen?`, detail: 'Die Datei gibt es schon. Beim Ersetzen wird ihr Inhalt überschrieben.', buttons: ['Ersetzen', 'Abbrechen'], defaultId: 1, cancelId: 1 }) === 0 ? p : null;
};
const safe = n => (n || 'Plan').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim() || 'Plan';

function menu() {
  const it = (label, c, acc) => ({ label, accelerator: acc, registerAccelerator: false, click: () => cmd(c) });
  const macApp = process.platform === 'darwin' ? [{ label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }] : [];
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...macApp,
    { label: 'Datei', submenu: [it('Neu', 'new', 'CmdOrCtrl+N'), it('Öffnen …', 'open', 'CmdOrCtrl+O'), { label: 'Zuletzt geöffnet', enabled: recent.length > 0, submenu: recent.map(p => ({ label: path.basename(p, '.netzplan'), toolTip: p, click: () => cmd('openPath', p) })) }, it('Plan importieren …', 'import', 'CmdOrCtrl+I'), it('Beispielplan öffnen', 'sample'), { type: 'separator' }, it('Speichern', 'save', 'CmdOrCtrl+S'), it('Speichern unter …', 'saveas', 'CmdOrCtrl+Shift+S'), { type: 'separator' }, it('Exportieren …', 'export', 'CmdOrCtrl+E'), it('Linienverzeichnis', 'directory', 'CmdOrCtrl+L'), { type: 'separator' }, { label: 'Beenden', click: () => win.close() }] },
    { label: 'Bearbeiten', submenu: [it('Rückgängig', 'undo', 'CmdOrCtrl+Z'), it('Wiederholen', 'redo', 'CmdOrCtrl+Y'), { type: 'separator' }, it('Ausschneiden', 'cut', 'CmdOrCtrl+X'), it('Kopieren', 'copy', 'CmdOrCtrl+C'), it('Einfügen', 'paste', 'CmdOrCtrl+V'), it('Verdoppeln', 'dup', 'CmdOrCtrl+D'), { type: 'separator' }, it('Eigene Symbole …', 'glyphs', 'CmdOrCtrl+K'), { type: 'separator' }, it('Station suchen', 'find', 'CmdOrCtrl+F'), it('Alle Stationen auswählen', 'all', 'CmdOrCtrl+A'), it('Löschen', 'delete', 'Delete')] },
    { label: 'Ansicht', submenu: [it('Vergrößern', 'zoomin', 'Plus'), it('Verkleinern', 'zoomout', '-'), it('Ganzen Plan zeigen', 'fit', '0'), { type: 'separator' }, { label: 'Vollbild', role: 'togglefullscreen' }] },
    { label: 'Hilfe', submenu: [it('Bedienung und Tasten', 'help', 'F1')] }
  ]));
}
function create() {
  try { recent = JSON.parse(fs.readFileSync(recentFile(), 'utf8')).filter(p => typeof p === 'string' && fs.existsSync(p)); recent.forEach(p => known.add(p)); } catch {}
  win = new BrowserWindow({ width: 1500, height: 940, minWidth: 940, minHeight: 600, show: false, backgroundColor: '#ffffff', title: 'Linienwerk', ...(LINUX ? { titleBarStyle: 'hidden', titleBarOverlay: { color: '#005387', symbolColor: '#ffffff', height: 50 } } : {}), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false } });
  menu(); win.loadFile(path.join(__dirname, 'index.html'));
  const show = () => { if (win && !win.isDestroyed() && !win.isVisible()) { win.maximize(); win.show(); } };
  win.once('ready-to-show', show); setTimeout(show, 4000); // Rückfall, falls das Signal ausbleibt
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('page-title-updated', e => e.preventDefault());
  win.on('close', e => {
    if (!dirty || closing) return; e.preventDefault();
    const r = dialog.showMessageBoxSync(win, { type: 'warning', title: 'Linienwerk', message: `Änderungen an „${title}“ speichern?`, detail: 'Ohne Speichern gehen die letzten Änderungen verloren.', buttons: ['Speichern', 'Nicht speichern', 'Abbrechen'], defaultId: 0, cancelId: 2, noLink: true });
    if (r === 0) cmd('saveclose'); else if (r === 1) { cmd('discard'); }
  });
}
let pendingOpen = null;
app.on('open-file', (e, p) => {
  e.preventDefault();
  const full = path.resolve(p);
  if (win && !win.isDestroyed()) { known.add(full); cmd('openPath', full); }
  else pendingOpen = full;
});
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_, argv) => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); const f = argFile(argv); if (f) { known.add(path.resolve(f)); cmd('openPath', path.resolve(f)); } });
  app.whenReady().then(() => { session.defaultSession.setSpellCheckerEnabled(false); create(); }); app.on('window-all-closed', () => app.quit());
}
ipcMain.on('state', (_, s) => { dirty = !!s.dirty; title = String(s.name || ''); win.setTitle((dirty ? '● ' : '') + title + ' – Linienwerk'); });
// Linux: Hauptmenü aus der Kopfleiste öffnen, wie bei GNOME-Programmen üblich
ipcMain.on('mainMenu', (_, x, y) => { const m = Menu.getApplicationMenu(); if (win && m) m.popup({ window: win, x: Math.round(+x) || 0, y: Math.round(+y) || 0 }); });
ipcMain.on('closeNow', () => { closing = true; win.close(); });
ipcMain.handle('start', () => { const f = pendingOpen || argFile(process.argv); pendingOpen = null; try { return f ? read(path.resolve(f)) : null; } catch (e) { return fail(e); } });
ipcMain.handle('open', async () => { const r = await dialog.showOpenDialog(win, { title: 'Plan öffnen', filters: FILT, properties: ['openFile'] }); if (r.canceled) return null; try { return read(r.filePaths[0]); } catch (e) { return fail(e); } });
ipcMain.handle('importFile', async () => { const r = await dialog.showOpenDialog(win, { title: 'Plan importieren', filters: FILT, properties: ['openFile'] }); if (r.canceled) return null; try { return { text: fs.readFileSync(r.filePaths[0], 'utf8') }; } catch (e) { return fail(e); } });
ipcMain.handle('openPath', (_, p) => { if (!known.has(p)) return { error: 'Bitte öffne die Datei über „Öffnen“.' }; try { return read(p); } catch (e) { return fail(e); } });
ipcMain.handle('dropped', (_, p) => { if (!/\.netzplan$/i.test(p)) return { error: 'Bitte eine .netzplan-Datei hineinziehen.' }; try { return read(p); } catch (e) { return fail(e); } });
ipcMain.handle('save', async (_, p, name, text) => {
  if (!p || !known.has(p)) { const r = await dialog.showSaveDialog(win, { title: 'Plan speichern', defaultPath: path.join(p ? path.dirname(p) : app.getPath('documents'), safe(name) + '.netzplan'), filters: FILT }); if (r.canceled) return null; p = withExt(r.filePath, 'netzplan'); if (!p) return null; }
  try { keepOld(p); write(p, text); addRecent(p); return { path: p }; } catch (e) { return fail(e); }
});
const target = async (name, ext) => { const r = await dialog.showSaveDialog(win, { title: 'Exportieren', defaultPath: path.join(lastExport ? path.dirname(lastExport) : app.getPath('documents'), safe(name) + '.' + ext), filters: [{ name: ext.toUpperCase() + '-Datei', extensions: [ext] }] }); return r.canceled ? null : withExt(r.filePath, ext); };
ipcMain.handle('exportFile', async (_, name, ext, data) => { if (!['png', 'svg', 'csv'].includes(ext)) return { error: 'Unbekanntes Format' }; const p = await target(name, ext); if (!p) return null; try { write(p, typeof data === 'string' ? data : Buffer.from(data)); lastExport = p; return { path: p }; } catch (e) { return fail(e); } });
ipcMain.handle('exportPdf', async (_, name, o) => {
  const p = await target(name, 'pdf'); if (!p) return null; let w, dir;
  try {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'linienwerk-')); const f = path.join(dir, 'plan.html'); fs.writeFileSync(f, o.html);
    w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } }); await w.loadFile(f); await new Promise(r => setTimeout(r, 300));
    write(p, await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: o.size, landscape: o.landscape })); lastExport = p; return { path: p };
  } catch (e) { return fail(e); } finally { if (w) w.destroy(); if (dir) fs.rmSync(dir, { recursive: true, force: true }); }
});
let stack = null; const icons = () => (stack ||= require('./iconstack.js')(path.join(app.getPath('userData'), 'iconstack'), (u, o) => net.fetch(u, o)));
ipcMain.handle('iconSearch', async (_, q, lib, from) => { try { return await icons().search(String(q).slice(0, 80), String(lib || ''), from); } catch { return { error: 'Iconstack ist gerade nicht erreichbar. Prüfe deine Internetverbindung.' }; } });
ipcMain.handle('iconSvgs', async (_, list) => { try { return await icons().svgs(list); } catch { return []; } });
ipcMain.handle('reveal', () => { if (lastExport) shell.showItemInFolder(lastExport); });
