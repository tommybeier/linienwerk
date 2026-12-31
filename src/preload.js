const { contextBridge, ipcRenderer, webUtils } = require('electron');
const call = ch => (...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('desktop', {
  open: call('open'), importFile: call('importFile'), openPath: call('openPath'), save: call('save'), exportFile: call('exportFile'), exportPdf: call('exportPdf'),
  linux: process.platform === 'linux', mainMenu: (x, y) => ipcRenderer.send('mainMenu', x, y),
  reveal: call('reveal'), iconSearch: call('iconSearch'), iconSvgs: call('iconSvgs'), start: call('start'), menu: s => ipcRenderer.send('state', s), closeNow: () => ipcRenderer.send('closeNow'),
  dropped: f => ipcRenderer.invoke('dropped', webUtils.getPathForFile(f)),
  onCmd: f => ipcRenderer.on('cmd', (_, c, v) => f(c, v))
});
