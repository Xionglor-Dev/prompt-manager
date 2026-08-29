'use strict';

// PromptVault desktop shell.
// Wraps the static web app (index.html + css/ + js/) in a native window.
// All data still lives in the app's localStorage, which Electron persists
// under the OS user-data folder (e.g. ~/Library/Application Support/PromptVault).

const { app, BrowserWindow, Menu, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const isMac = process.platform === 'darwin';

// Only one running copy — a second launch focuses the existing window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    buildMenu();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (!isMac) app.quit();
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 720,
    minHeight: 520,
    show: false,
    backgroundColor: '#0f1115',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    // Centre the traffic lights in the app's 60px top bar (12px buttons -> y = 24).
    trafficLightPosition: { x: 14, y: 24 },
    autoHideMenuBar: !isMac,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => win.show());
  if (isMac) applyMacTitlebar(win);
  win.loadFile(path.join(__dirname, '..', 'index.html'));

  // Any link that leaves the app opens in the system browser, never in-app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file:')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  return win;
}

// On macOS the title bar is hidden and the traffic lights float over the page,
// so the web app's top bar is padded to make room for them and made draggable.
// Done from here (not in the app's own CSS) so the browser version is untouched.
const macTitlebarCss = fs.readFileSync(path.join(__dirname, 'mac-titlebar.css'), 'utf8');

function applyMacTitlebar(win) {
  const wc = win.webContents;
  const setClass = (name, on) =>
    wc.executeJavaScript(`document.documentElement.classList.toggle('${name}', ${on})`).catch(() => {});

  wc.on('dom-ready', () => {
    wc.insertCSS(macTitlebarCss).catch(() => {});
    setClass('electron-mac', true);
    setClass('electron-fullscreen', win.isFullScreen());
  });
  // The traffic lights disappear in full screen, so the padding goes too.
  win.on('enter-full-screen', () => setClass('electron-fullscreen', true));
  win.on('leave-full-screen', () => setClass('electron-fullscreen', false));
}

// A standard menu is required on macOS for Cmd+C / Cmd+V / Cmd+Q to work.
// The app's own shortcuts (Cmd+K, Cmd+N) are handled by the web app itself.
function buildMenu() {
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
