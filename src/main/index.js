import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import { join, dirname } from 'path';
import { promises as fs } from 'fs';

// ---------------------------------------------------------------------------
// Data lives in the per-user app folder, which is OUTSIDE the app bundle:
//   macOS   ~/Library/Application Support/Ticktock/data.json
//   Windows %APPDATA%\Ticktock\data.json
// Uninstalling the app does not delete this folder, so tracked time and
// settings survive a reinstall automatically. Backup/Restore (below) gives
// the user an explicit, portable copy as well.
// ---------------------------------------------------------------------------
const dataFile = () => join(app.getPath('userData'), 'data.json');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 940,
    height: 800,
    minWidth: 720,
    minHeight: 560,
    title: 'Ticktock',
    backgroundColor: '#f4f4f1',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  });

  // electron-vite provides this URL in dev; in production we load the built file.
  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  // open external links in the system browser, not inside the app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---------------------------------------------------------------------------
// IPC: data persistence
// ---------------------------------------------------------------------------
ipcMain.handle('data:load', async () => {
  try {
    const raw = await fs.readFile(dataFile(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null; // first launch — renderer seeds defaults
  }
});

ipcMain.handle('data:save', async (_e, data) => {
  await fs.mkdir(dirname(dataFile()), { recursive: true });
  await fs.writeFile(dataFile(), JSON.stringify(data, null, 2), 'utf-8');
  return true;
});

ipcMain.handle('data:reveal', async () => {
  shell.showItemInFolder(dataFile());
  return true;
});

// Export a portable backup the user picks the location for.
ipcMain.handle('data:export', async (_e, data) => {
  const stamp = new Date().toISOString().slice(0, 10);
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Ticktock backup',
    defaultPath: join(app.getPath('documents'), `ticktock-backup-${stamp}.json`),
    filters: [{ name: 'JSON backup', extensions: ['json'] }]
  });
  if (canceled || !filePath) return { canceled: true };
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { canceled: false, filePath };
});

// Import a backup file; returns parsed data for the renderer to load.
ipcMain.handle('data:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Restore Ticktock backup',
    properties: ['openFile'],
    filters: [{ name: 'JSON backup', extensions: ['json'] }]
  });
  if (canceled || !filePaths || !filePaths[0]) return { canceled: true };
  try {
    const raw = await fs.readFile(filePaths[0], 'utf-8');
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !Array.isArray(data.entries)) {
      return { canceled: false, error: 'That file is not a valid Ticktock backup.' };
    }
    return { canceled: false, data };
  } catch (e) {
    return { canceled: false, error: 'Could not read that file: ' + e.message };
  }
});

// ---------------------------------------------------------------------------
// IPC: render the invoice HTML to a PDF and save it where the user chooses.
// ---------------------------------------------------------------------------
ipcMain.handle('invoice:save', async (_e, { html, defaultName, lastDir }) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save invoice PDF',
    defaultPath: join(lastDir || app.getPath('documents'), defaultName || 'invoice.pdf'),
    filters: [{ name: 'PDF document', extensions: ['pdf'] }]
  });
  if (canceled || !filePath) return { canceled: true };

  // Render the standalone invoice HTML in a hidden window, then print to PDF.
  const pdfWin = new BrowserWindow({
    show: false,
    webPreferences: { offscreen: false }
  });
  try {
    await pdfWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    // give web fonts a moment to load so the layout matches the preview
    await new Promise((r) => setTimeout(r, 400));
    const pdf = await pdfWin.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: { top: 0.6, bottom: 0.6, left: 0.5, right: 0.5 }
    });
    await fs.writeFile(filePath, pdf);
    return { canceled: false, filePath, dir: dirname(filePath) };
  } finally {
    pdfWin.destroy();
  }
});
