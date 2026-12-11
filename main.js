const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

function writeLog(message) {
  try {
    const dir = path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'vexora.log'), new Date().toISOString() + ' ' + message + '\n');
  } catch (_) {}
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const iconPath = path.join(__dirname, 'renderer', 'resources', 'icons', 'exe_icon.png');
  const w = new BrowserWindow({
    width: 1500,
    height: 900,
    minWidth: 1050,
    minHeight: 680,
    backgroundColor: '#1d1f23',
    autoHideMenuBar: true,
    ...(fs.existsSync(iconPath) ? { icon: iconPath } : {}),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  w.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    writeLog('[renderer console level=' + level + '] ' + message + ' (' + sourceId + ':' + line + ')');
  });
  w.webContents.on('did-fail-load', (_event, code, description, url) => {
    writeLog('[load failure ' + code + '] ' + description + ' ' + url);
  });
  w.webContents.on('render-process-gone', (_event, details) => {
    writeLog('[renderer process gone] ' + JSON.stringify(details));
    dialog.showErrorBox('VEXORA — ошибка редактора',
      'Процесс интерфейса завершился: ' + details.reason +
      '. Журнал: ' + path.join(app.getPath('userData'), 'logs', 'vexora.log'));
  });

  w.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  if (process.env.VEXORA_DEBUG === '1') w.webContents.openDevTools({ mode: 'detach' });
});

ipcMain.handle('pick-dir', async () => {
  const r = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('save-file', async () => {
  const r = await dialog.showSaveDialog({
    defaultPath: 'project.tsproj',
    filters: [{ name: 'Project', extensions: ['tsproj'] }]
  });
  return r.canceled ? null : r.filePath;
});
ipcMain.handle('open-file', async () => {
  const r = await dialog.showOpenDialog({
    filters: [{ name: 'Project', extensions: ['tsproj'] }],
    properties: ['openFile']
  });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('docs-path', () => app.getPath('documents'));
ipcMain.handle('show-item', (_e, p) => { shell.showItemInFolder(p); });
app.on('window-all-closed', () => app.quit());
