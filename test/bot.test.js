'use strict';
const test = require('node:test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const { Vec3 } = require('vec3');
const { parseCommand } = require('../src/commands');
const { itemId, normalize } = require('../src/catalog');
const { building, BUILDINGS } = require('../src/buildings');
const { BananBot } = require('../src/bot-engine');

test('parser polskich komend', () => {
  assert.deepStrictEqual(parseCommand('zdobądź drewno 16'), { type: 'gather', item: 'oak_log', name: 'drewno', count: 16 });
  assert.strictEqual(parseCommand('zdobadz zelazo 5').item, 'iron_ingot');
  assert.strictEqual(parseCommand('chodź za mną').type, 'follow');
  assert.strictEqual(parseCommand('ochraniaj').type, 'guard');
  assert.strictEqual(parseCommand('buduj wieza').building, 'wieza');
  assert.strictEqual(parseCommand('scraftuj kamienny kilof').item, 'stone_pickaxe');
  assert.strictEqual(parseCommand('idz do 100 64 -200').x, 100);
  assert.strictEqual(parseCommand('BananMCBot, tu', 'BananMCBot').type, 'come');
  assert.strictEqual(normalize('Zażółć gęślą'), 'zazolc gesla');
  assert.strictEqual(itemId('iron_pickaxe'), 'iron_pickaxe');
});
test('budowle maja bloki i materialy', () => {
  for (const name of Object.keys(BUILDINGS)) {
    const plan = building(name);
    assert.ok(plan.blocks.length > 20, name);
    assert.ok(Object.keys(plan.materials).length >= 2, name);
  }
  assert.ok(building('dom').materials.oak_planks > 50);
});
test('GUI ma wszystkie kontrolki', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
  for (const id of ['host','port','username','owner','version','auth','connect','disconnect','cmd','send','log','inv'])
    assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(html.includes('BananMCBot'));
});
function mockBot() {
  const bot = new EventEmitter();
  bot.username = 'BananMCBot'; bot.health = 20; bot.food = 18; bot.version = '1.21.11';
  bot.entity = { position: new Vec3(10, 64, 10), yaw: 0 };
  bot.entities = {}; bot.players = { Mateusz: { entity: { type: 'player', username: 'Mateusz', position: new Vec3(12, 64, 10) } } };
  bot.inventory = { items: () => [{ name: 'oak_log', count: 5, type: 1 }, { name: 'bread', count: 2, type: 2 }] };
  bot.chats = []; bot.chat = m => bot.chats.push(m);
  bot.quit = () => {}; bot.clearControlStates = () => {}; bot.setControlState = () => {};
  bot.pathfinder = { setGoal: g => { bot.goal = g; }, goto: async () => {} };
  bot.blockAt = () => ({ name: 'grass_block', position: new Vec3(10, 63, 10) });
  return bot;
}
test('silnik: status, eq, baza, stop na mocku', async () => {
  const engine = new BananBot({ botFactory: () => mockBot() });
  const logs = []; engine.on('log', t => logs.push(t));
  engine.connect({ owner: 'Mateusz' });
  engine.bot.emit('spawn');
  assert.strictEqual(engine.status().online, true);
  engine.handleCommand('status', 'Mateusz');
  engine.handleCommand('eq', 'Mateusz');
  engine.handleCommand('baza', 'Mateusz');
  assert.deepStrictEqual(engine.points.baza, { x: 10, y: 64, z: 10 });
  engine.handleCommand('stop', 'Mateusz');
  assert.ok(logs.join('\n').includes('HP 20/20'));
  assert.ok(logs.join('\n').includes('oak_log x5'));
  engine.disconnect();
});
test('silnik: obcy gracz nie wydaje komend wlascicielowi', () => {
  const engine = new BananBot({ botFactory: () => mockBot() });
  engine.connect({ owner: 'Mateusz' });
  engine.bot.emit('spawn');
  const before = engine.bot.chats.length;
  engine.onChat('Obcy', 'stop');
  assert.strictEqual(engine.bot.chats.length, before);
  engine.disconnect();
});
