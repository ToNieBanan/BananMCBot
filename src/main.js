'use strict';
if (process.argv.includes('--self-test')) {
  require('./self-test');
  process.exit(0);
}
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { BananBot } = require('./bot-engine');

let win = null;
let engine = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 900, minHeight: 600,
    title: 'BananMCBot',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));
  const shotArg = process.argv.find(a => a.startsWith('--screenshot='));
  if (shotArg) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise(r => setTimeout(r, 1200));
      const img = await win.webContents.capturePage();
      fs.writeFileSync(shotArg.split('=')[1], img.toPNG());
      app.quit();
    });
  }
}
app.whenReady().then(() => {
  engine = new BananBot({ dataFile: path.join(app.getPath('userData'), 'bananmcbot-data.json') });
  const send = (channel, data) => { if (win && !win.isDestroyed()) win.webContents.send(channel, data); };
  engine.on('log', t => send('bot:log', t));
  engine.on('gamechat', t => send('bot:gamechat', t));
  engine.on('status', s => send('bot:status', s));
  ipcMain.on('bot:connect', (_e, cfg) => { try { engine.connect(cfg); } catch (e) { send('bot:log', 'Blad polaczenia: ' + e.message); } });
  ipcMain.on('bot:disconnect', () => engine.disconnect());
  ipcMain.on('bot:command', (_e, cmd) => {
    if (!engine.bot) { send('bot:log', 'Najpierw polacz bota.'); return; }
    engine.handleCommand(cmd, 'gui');
  });
  createWindow();
});
app.on('window-all-closed', () => { if (engine) engine.disconnect(); app.quit(); });
