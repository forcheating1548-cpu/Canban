import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import fs from 'fs/promises';
import path from 'path';
import { BoardData } from '../shared/types';
import { loadBoardData, normalizeBoardData, saveBoardData } from './storage';
import { registerDailyHandlers } from './daily';

const APP_VERSION = app.getVersion();

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    backgroundColor: '#0F1117',
    title: `Canban — Дошка робіт (v${APP_VERSION})`,
    autoHideMenuBar: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    frame: false,
    transparent: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Додатковий захист: не даємо згорнути або розгорнути вікно
  const win = mainWindow;
  win.on('maximize', () => win.unmaximize());
  win.on('minimize', () => win.restore());

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('board:load', async () => {
    return loadBoardData();
  });

  ipcMain.handle('board:save', async (_event, data: BoardData) => {
    return saveBoardData(normalizeBoardData(data));
  });

  ipcMain.handle('app:get-autostart', () => {
    try {
      const settings = app.getLoginItemSettings();
      return Boolean(settings.openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle('app:set-autostart', (_event, enabled: boolean) => {
    try {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
        path: app.getPath('exe')
      });
      return Boolean(app.getLoginItemSettings().openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle('board:export-backup', async (_event, data: BoardData) => {
    if (!mainWindow) return { ok: false, error: 'Вікно недоступне' };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Експорт резервної копії Canban',
      defaultPath: `canban-backup-${dateStamp}.json`,
      filters: [{ name: 'JSON файли', extensions: ['json'] }]
    });

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }

    await fs.writeFile(result.filePath, JSON.stringify(normalizeBoardData(data), null, 2), 'utf-8');
    return { ok: true, path: result.filePath };
  });

  ipcMain.handle('board:import-backup', async () => {
    if (!mainWindow) return { ok: false, error: 'Вікно недоступне' };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Імпорт резервної копії Canban',
      properties: ['openFile'],
      filters: [{ name: 'JSON файли', extensions: ['json'] }]
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true };
    }

    try {
      const content = await fs.readFile(result.filePaths[0], 'utf-8');
      const normalized = normalizeBoardData(JSON.parse(content));
      await saveBoardData(normalized);
      return { ok: true, data: normalized };
    } catch {
      return { ok: false, error: 'Не вдалося прочитати файл резервної копії' };
    }
  });
}

let isShuttingDown = false;

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    registerIpcHandlers();
    registerDailyHandlers();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  // Вікно не можна закрити: закриваємо лише при вимкненні ПК (signout/shutdown)
  app.on('before-quit', (event) => {
    if (!isShuttingDown) {
      event.preventDefault();
    }
  });

  app.on('will-quit', () => {
    isShuttingDown = true;
  });

  app.on('window-all-closed', () => {
    // Не закриваємо програму при закритті вікна
  });
}
