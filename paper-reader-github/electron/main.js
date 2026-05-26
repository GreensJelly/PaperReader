const { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu, nativeImage, clipboard, screen } = require('electron');
const path = require('path');
const https = require('https');
const http = require('http');

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
  });
}

let mainWindow = null;
let tray = null;
let captureInterval = null;
let lastClipboard = '';
let isExpanded = false;

const PET_SIZE = 80;
const PET_WINDOW_HEIGHT = 110;
const PANEL_WIDTH = 400;
const PANEL_HEIGHT = 700;

function getIconPath() {
  return path.join(__dirname, 'icon.ico');
}

function createWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: PET_SIZE,
    height: PET_WINDOW_HEIGHT,
    x: screenWidth - PET_SIZE - 30,
    y: screenHeight - PET_WINDOW_HEIGHT - 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    thickFrame: false,
    backgroundColor: '#00000000',
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const isDev = process.env.VITE_DEV_SERVER_URL;
  if (isDev) {
    mainWindow.loadURL(isDev);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; isExpanded = false; });
  startCapture();
}

function expandWindow() {
  if (!mainWindow || isExpanded) return;
  isExpanded = true;

  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
  const [currentX, currentY] = mainWindow.getPosition();

  let newX = currentX - PANEL_WIDTH + PET_SIZE;
  let newY = currentY - PANEL_HEIGHT + PET_WINDOW_HEIGHT;
  if (newX < 10) newX = 10;
  if (newY < 10) newY = 10;
  if (newX + PANEL_WIDTH > screenWidth - 10) newX = screenWidth - PANEL_WIDTH - 10;
  if (newY + PANEL_HEIGHT > screenHeight - 10) newY = screenHeight - PANEL_HEIGHT - 10;

  mainWindow.setResizable(true);
  mainWindow.setBounds({ x: newX, y: newY, width: PANEL_WIDTH, height: PANEL_HEIGHT }, true);
  mainWindow.webContents.send('window-expanded');
}

function collapseWindow() {
  if (!mainWindow || !isExpanded) return;
  isExpanded = false;

  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
  const [currentX, currentY] = mainWindow.getPosition();

  let newX = currentX + PANEL_WIDTH - PET_SIZE;
  let newY = currentY + PANEL_HEIGHT - PET_WINDOW_HEIGHT;
  if (newX + PET_SIZE > screenWidth - 10) newX = screenWidth - PET_SIZE - 10;
  if (newY + PET_WINDOW_HEIGHT > screenHeight - 10) newY = screenHeight - PET_WINDOW_HEIGHT - 10;

  mainWindow.setBounds({ x: newX, y: newY, width: PET_SIZE, height: PET_WINDOW_HEIGHT }, true);
  mainWindow.setResizable(false);
  mainWindow.webContents.send('window-collapsed');
}

function moveWindow(deltaX, deltaY) {
  if (!mainWindow) return;

  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
  const [currentX, currentY] = mainWindow.getPosition();
  const winBounds = mainWindow.getBounds();

  let newX = currentX + deltaX;
  let newY = currentY + deltaY;
  newX = Math.max(0, Math.min(newX, screenWidth - winBounds.width));
  newY = Math.max(0, Math.min(newY, screenHeight - winBounds.height));

  mainWindow.setPosition(Math.round(newX), Math.round(newY));
}

function startCapture() {
  if (captureInterval) clearInterval(captureInterval);
  captureInterval = setInterval(() => {
    try {
      const text = clipboard.readText();
      if (text && text !== lastClipboard && text.length > 10) {
        lastClipboard = text;
        mainWindow?.webContents.send('clipboard-captured', text);
      }
    } catch {}
  }, 1500);
}

function createTray() {
  const iconPath = getIconPath();
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('Paper Reader v1.5.0');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示悬浮窗', click: () => { mainWindow?.show(); mainWindow?.focus(); } },
    { label: '隐藏', click: () => mainWindow?.hide() },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() },
  ]));
  tray.on('click', () => { mainWindow?.show(); mainWindow?.focus(); });
}

app.whenReady().then(() => {
  createWindow();
  createTray();

  globalShortcut.register('CommandOrControl+Shift+P', () => {
    if (!mainWindow) return;
    mainWindow.isVisible() ? mainWindow.hide() : (mainWindow.show(), mainWindow.focus());
  });

  ipcMain.on('window-expand', expandWindow);
  ipcMain.on('window-collapse', collapseWindow);
  ipcMain.on('window-move', (_, dx, dy) => moveWindow(dx, dy));
  ipcMain.on('app-hide', () => mainWindow?.hide());
  ipcMain.on('start-capture', () => startCapture());
  ipcMain.on('stop-capture', () => { clearInterval(captureInterval); });
  ipcMain.handle('get-clipboard', () => clipboard.readText());
  ipcMain.handle('is-expanded', () => isExpanded);

  // Proxy HTTP/HTTPS requests through main process (avoids CORS issues)
  ipcMain.handle('api-fetch', async (_, url, options) => {
    return new Promise((resolve, reject) => {
      const parsed = new URL(url);
      const mod = parsed.protocol === 'https:' ? https : http;
      const req = mod.request(url, {
        method: options?.method || 'GET',
        headers: {
          'User-Agent': 'PaperReader/1.5.0 (mailto:paper-reader@example.com)',
          'Accept': options?.accept || '*/*',
          ...(options?.headers || {}),
        },
        timeout: 15000,
      }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            text: data,
          });
        });
      });
      req.on('error', (err) => reject(err.message));
      req.on('timeout', () => { req.destroy(); reject('Request timed out'); });
      req.end();
    });
  });
});

app.on('will-quit', () => {
  clearInterval(captureInterval);
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => app.quit());
