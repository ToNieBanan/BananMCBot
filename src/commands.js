'use strict';
const { normalize, itemId, MOBS } = require('./catalog');
const { BUILDINGS } = require('./buildings');

const HELP = [
  'Komendy BananMCBot: pomoc | status | gdzie | eq | stop',
  'tu | chodz za mna | ochraniaj | idz do <x> <y> <z>',
  'zdobadz <surowiec> [ile] np. zdobadz drewno 16, zdobadz zelazo 5',
  'scraftuj <rzecz> [ile] np. scraftuj stol, scraftuj pochodnie 16',
  'buduj dom | buduj wieza | buduj mur | buduj platforma | buduj farma | buduj zagroda',
  'baza | idz do bazy | zapisz <nazwa> | punkty | daj <rzecz> | jedz | zaloz | podnies | zabij <mob>'
];
function amount(words, fallback) {
  const n = words.map(w => parseInt(w, 10)).find(v => Number.isFinite(v) && v > 0);
  return n ? Math.min(n, 512) : fallback;
}
function parseCommand(raw, botNick) {
  let text = String(raw || '').trim();
  if (botNick) {
    const re = new RegExp('^' + botNick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[,:]?\\s+', 'i');
    text = text.replace(re, '');
  }
  const t = normalize(text);
  if (!t) return null;
  const w = t.split(' ');
  const rest = w.slice(1).join(' ');
  if (['pomoc', 'komendy', 'help'].includes(w[0])) return { type: 'help' };
  if (['stop', 'zostan', 'czekaj', 'stoj'].includes(t)) return { type: 'stop' };
  if (['status', 'jak tam', 'co robisz'].includes(t)) return { type: 'status' };
  if (['gdzie', 'pozycja', 'koordy'].includes(t)) return { type: 'where' };
  if (['eq', 'ekwipunek'].includes(t)) return { type: 'inventory' };
  if (['elo', 'siema', 'czesc', 'hej', 'dzien dobry'].includes(t)) return { type: 'greet' };
  if (['dzieki', 'dziekuje', 'dobry bot'].includes(t)) return { type: 'thanks' };
  if (['tu', 'przyjdz', 'do mnie', 'chodz tu'].includes(t)) return { type: 'come' };
  if (t === 'chodz za mna' || t === 'za mna') return { type: 'follow' };
  if (w[0] === 'chodz' && w[1] === 'za' && w[2]) return { type: 'follow', target: w[2] };
  if (['ochraniaj', 'pilnuj', 'chron mnie'].includes(t)) return { type: 'guard' };
  if (w[0] === 'ochraniaj' && w[1]) return { type: 'guard', target: w[1] };
  if (['baza', 'ustaw baze', 'to jest baza'].includes(t)) return { type: 'setBase' };
  if (['idz do bazy', 'wroc', 'do bazy'].includes(t)) return { type: 'goBase' };
  if (w[0] === 'zapisz' && w[1]) return { type: 'savePoint', name: w.slice(1).join(' ') };
  if (t === 'punkty') return { type: 'points' };
  if (w[0] === 'usun' && w[1] && w[1] !== 'obszar') return { type: 'deletePoint', name: w.slice(1).join(' ') };
  if (w[0] === 'idz' && w[1] === 'do') {
    const nums = w.slice(2).map(Number);
    if (nums.length >= 3 && nums.slice(0, 3).every(Number.isFinite)) return { type: 'goto', x: nums[0], y: nums[1], z: nums[2] };
    if (nums.length === 2 && nums.every(Number.isFinite)) return { type: 'goto', x: nums[0], z: nums[1] };
    return { type: 'gotoPoint', name: w.slice(2).join(' ') };
  }
  if (['zdobadz', 'zbierz', 'wykop', 'przynies', 'kop'].includes(w[0])) {
    const name = w.slice(1).filter(x => !/^\d+$/.test(x)).join(' ');
    return { type: 'gather', item: itemId(name), name, count: amount(w, 8) };
  }
  if (['scraftuj', 'zrob', 'stworz', 'craftuj'].includes(w[0])) {
    const name = w.slice(1).filter(x => !/^\d+$/.test(x)).join(' ');
    return { type: 'craft', item: itemId(name), name, count: amount(w, 1) };
  }
  if (w[0] === 'buduj') {
    const name = w[1] || '';
    if (BUILDINGS[name]) return { type: 'build', building: name };
    return { type: 'buildUnknown', name: rest };
  }
  if (w[0] === 'daj') {
    const name = w.slice(1).filter(x => !/^\d+$/.test(x)).join(' ');
    return { type: 'give', item: itemId(name), name, count: amount(w, 64) };
  }
  if (w[0] === 'wyrzuc') {
    const name = w.slice(1).filter(x => !/^\d+$/.test(x)).join(' ');
    return { type: 'drop', item: itemId(name), name, count: amount(w, 64) };
  }
  if (w[0] === 'trzymaj') return { type: 'hold', item: itemId(rest), name: rest };
  if (t === 'zaloz' || t === 'zaloz zbroje') return { type: 'armor' };
  if (t === 'jedz') return { type: 'eat' };
  if (t === 'podnies' || t === 'zbierz drop') return { type: 'pickup' };
  if (w[0] === 'zabij') {
    const mob = MOBS[w[1]] || w[1];
    return { type: 'kill', mob, name: rest };
  }
  if (w[0] === 'chat' || w[0] === 'powiedz') return { type: 'say', text: text.split(/\s+/).slice(1).join(' ') };
  if (w[0] === 'czy' && w[1] === 'masz') return { type: 'has', item: itemId(w.slice(2).join(' ')), name: w.slice(2).join(' ') };
  if (w[0] === 'ile' && w[1] === 'masz') return { type: 'has', item: itemId(w.slice(2).join(' ')), name: w.slice(2).join(' ') };
  return { type: 'unknown', text: t };
}
module.exports = { parseCommand, HELP };
