'use strict';
const $ = id => document.getElementById(id);
let mode = 'lan';
function setMode(m) {
  mode = m;
  $('tabLan').classList.toggle('active', m === 'lan');
  $('tabServer').classList.toggle('active', m === 'server');
  $('host').disabled = m === 'lan';
  if (m === 'lan') { $('host').value = 'localhost'; $('port').placeholder = 'port z czatu gry, np. 12345'; }
  else { if ($('host').value === 'localhost') $('host').value = ''; $('host').placeholder = 'np. bananearthsmp.minekeep.gg'; $('port').placeholder = '25565'; }
}
$('tabLan').onclick = () => setMode('lan');
$('tabServer').onclick = () => setMode('server');
function log(text) {
  const el = $('log');
  el.textContent += text + '\n';
  el.scrollTop = el.scrollHeight;
}
$('connect').onclick = () => {
  const cfg = {
    host: mode === 'lan' ? 'localhost' : ($('host').value.trim() || 'localhost'),
    port: Number($('port').value) || (mode === 'lan' ? 0 : 25565),
    username: $('username').value.trim() || 'BananMCBot',
    owner: $('owner').value.trim(),
    version: $('version').value,
    auth: $('auth').value
  };
  if (mode === 'lan' && !cfg.port) { log('Wpisz port LAN z czatu gry.'); $('port').focus(); return; }
  log('Lacze bota ' + cfg.username + ' z ' + cfg.host + ':' + cfg.port + ' ...');
  window.banan.connect(cfg);
};
$('disconnect').onclick = () => window.banan.disconnect();
function sendCmd(text) {
  const cmd = (text || $('cmd').value).trim();
  if (!cmd) return;
  log('> ' + cmd);
  window.banan.command(cmd);
  $('cmd').value = '';
}
$('send').onclick = () => sendCmd();
$('cmd').addEventListener('keydown', e => { if (e.key === 'Enter') sendCmd(); });
document.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => sendCmd(b.dataset.cmd));
window.banan.onLog(log);
window.banan.onGameChat(log);
window.banan.onStatus(s => {
  $('conn').textContent = s.online ? 'Online: ' + s.username : 'Offline';
  $('conn').className = 'badge ' + (s.online ? 'on' : 'off');
  $('hp').textContent = s.online ? s.health + '/20' : '–';
  $('food').textContent = s.online ? s.food + '/20' : '–';
  $('pos').textContent = s.online ? s.x + ' ' + s.y + ' ' + s.z : '–';
  $('task').textContent = s.task || 'nic';
  $('inv').textContent = s.online
    ? (s.inventory.length ? s.inventory.map(i => i.name + ' x' + i.count).join(', ') : 'Ekwipunek pusty.')
    : 'Bot nie jest w grze.';
});
log('BananMCBot gotowy. Otworz swiat na LAN, wpisz port i kliknij Polacz bota.');
