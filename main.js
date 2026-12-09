const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
app.whenReady().then(() => {
  const w = new BrowserWindow({ width: 1500, height: 900, backgroundColor: '#1d1f23', autoHideMenuBar: true,
    webPreferences: { nodeIntegration: true, contextIsolation: false } });
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'));
});
ipcMain.handle('pick-dir', async () => {
  const r = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('save-file', async () => { const r = await dialog.showSaveDialog({ defaultPath: 'project.tsproj', filters: [{ name: 'Project', extensions: ['tsproj'] }] }); return r.canceled ? null : r.filePath; });
ipcMain.handle('open-file', async () => { const r = await dialog.showOpenDialog({ filters: [{ name: 'Project', extensions: ['tsproj'] }], properties: ['openFile'] }); return r.canceled ? null : r.filePaths[0]; });
app.on('window-all-closed', () => app.quit());
