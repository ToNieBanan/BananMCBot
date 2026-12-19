'use strict';
const { EventEmitter } = require('events');
const fs = require('fs');
const path = require('path');
const { Vec3 } = require('vec3');
const { parseCommand, HELP } = require('./commands');
const { RESOURCES, FOOD, normalize } = require('./catalog');
const { building } = require('./buildings');

const sleep = ms => new Promise(r => setTimeout(r, ms));
class Cancelled extends Error {}
const HOSTILE = new Set(['zombie','skeleton','creeper','spider','enderman','witch','husk','drowned','stray','pillager','vindicator','phantom','slime','magma_cube','blaze','wither_skeleton']);

class BananBot extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.opts = opts;
    this.bot = null;
    this.task = null;          // {name, cancelled}
    this.followTarget = null;
    this.guard = false;
    this.points = {};
    this.dataFile = opts.dataFile || null;
    this.loadPoints();
    this.botFactory = opts.botFactory || null;
    this.lastChatAt = 0;
  }
  loadPoints() {
    try { if (this.dataFile && fs.existsSync(this.dataFile)) this.points = JSON.parse(fs.readFileSync(this.dataFile, 'utf8')).points || {}; } catch {}
  }
  savePoints() {
    try {
      if (!this.dataFile) return;
      fs.mkdirSync(path.dirname(this.dataFile), { recursive: true });
      fs.writeFileSync(this.dataFile, JSON.stringify({ points: this.points }, null, 2));
    } catch {}
  }
  log(text) { this.emit('log', String(text)); }
  status() {
    const b = this.bot;
    if (!b || !b.entity) return { online: false, task: this.task ? this.task.name : null };
    const p = b.entity.position;
    return {
      online: true, username: b.username, health: Math.round(b.health ?? 20), food: Math.round(b.food ?? 20),
      x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z),
      task: this.task ? this.task.name : (this.followTarget ? 'chodze za ' + this.followTarget : null),
      inventory: (b.inventory ? b.inventory.items() : []).map(i => ({ name: i.name, count: i.count }))
    };
  }
  emitStatus() { this.emit('status', this.status()); }

  connect(cfg) {
    this.disconnect();
    this.cfg = cfg;
    let bot;
    if (this.botFactory) bot = this.botFactory(cfg);
    else {
      const mineflayer = require('mineflayer');
      const { pathfinder, Movements } = require('mineflayer-pathfinder');
      bot = mineflayer.createBot({
        host: cfg.host || 'localhost', port: Number(cfg.port) || 25565,
        username: cfg.username || 'BananMCBot',
        auth: cfg.auth === 'microsoft' ? 'microsoft' : 'offline',
        version: cfg.version && cfg.version !== 'auto' ? cfg.version : undefined,
        checkTimeoutInterval: 60000
      });
      bot.loadPlugin(pathfinder);
      bot.once('spawn', () => {
        try { bot.pathfinder.setMovements(new Movements(bot)); } catch {}
      });
    }
    this.bot = bot;
    bot.on('spawn', () => { this.log('Bot jest w grze jako ' + bot.username); this.say('Czesc! Jestem BananMCBot. Napisz: pomoc'); this.emitStatus(); this.startLoops(); });
    bot.on('chat', (user, message) => { if (user !== bot.username) this.onChat(user, message); });
    bot.on('whisper', (user, message) => { if (user !== bot.username) this.onChat(user, message); });
    bot.on('health', () => this.emitStatus());
    bot.on('death', () => this.log('Bot zginal, odradza sie.'));
    bot.on('kicked', r => this.log('Wyrzucono bota: ' + String(r).slice(0, 200)));
    bot.on('error', e => this.log('Blad: ' + (e && e.message ? e.message : e)));
    bot.on('end', () => { this.log('Bot rozlaczony.'); this.emitStatus(); });
    if (bot.on) bot.on('messagestr', m => this.emit('gamechat', m));
    return bot;
  }
  disconnect() {
    this.stopTask();
    this.followTarget = null; this.guard = false;
    if (this.loops) { clearInterval(this.loops); this.loops = null; }
    if (this.bot) { try { this.bot.quit(); } catch {} this.bot = null; }
    this.emitStatus();
  }
  startLoops() {
    if (this.loops) clearInterval(this.loops);
    this.loops = setInterval(async () => {
      const b = this.bot; if (!b || !b.entity) return;
      try {
        if ((b.food ?? 20) <= 8 || (b.health ?? 20) <= 8) await this.eat(true);
        if (this.guard) await this.guardTick();
        const lava = b.blockAt && b.blockAt(b.entity.position);
        if (lava && /lava|fire/.test(lava.name)) { b.setControlState('jump', true); setTimeout(() => b.setControlState && b.setControlState('jump', false), 600); }
      } catch {}
      this.emitStatus();
    }, 3000);
  }
  say(text) {
    this.log('Bot: ' + text);
    const b = this.bot; if (!b || !b.chat) return;
    const now = Date.now();
    const wait = Math.max(0, 700 - (now - this.lastChatAt));
    this.lastChatAt = now + wait;
    setTimeout(() => { try { b.chat(String(text).slice(0, 240)); } catch {} }, wait);
  }
  onChat(user, message) {
    this.emit('gamechat', '<' + user + '> ' + message);
    const owner = this.cfg && this.cfg.owner;
    if (owner && normalize(user) !== normalize(owner)) return;
    this.handleCommand(message, user);
  }
  stopTask() {
    if (this.task) this.task.cancelled = true;
    this.task = null;
    const b = this.bot;
    if (b && b.pathfinder) { try { b.pathfinder.setGoal(null); } catch {} }
    if (b && b.clearControlStates) { try { b.clearControlStates(); } catch {} }
  }
  check(task) { if (task && task.cancelled) throw new Cancelled('stop'); }
  async runTask(name, fn) {
    this.stopTask(); this.followTarget = null; this.guard = false;
    const task = { name, cancelled: false };
    this.task = task; this.emitStatus();
    try { await fn(task); if (!task.cancelled) this.say('Gotowe: ' + name); }
    catch (e) { if (!(e instanceof Cancelled)) this.say('Nie udalo sie (' + name + '): ' + String(e.message || e).slice(0, 140)); }
    finally { if (this.task === task) this.task = null; this.emitStatus(); }
  }
  playerEntity(name) {
    const b = this.bot; if (!b) return null;
    const target = name || (this.cfg && this.cfg.owner);
    if (target && b.players && b.players[target] && b.players[target].entity) return b.players[target].entity;
    if (target && b.entities) {
      const found = Object.values(b.entities).find(e => e.type === 'player' && normalize(e.username || '') === normalize(target));
      if (found) return found;
    }
    // LAN bez wlasciciela: najblizszy gracz
    if (b.entities && b.entity) {
      const players = Object.values(b.entities).filter(e => e.type === 'player' && e !== b.entity && e.position);
      players.sort((a, c) => a.position.distanceTo(b.entity.position) - c.position.distanceTo(b.entity.position));
      return players[0] || null;
    }
    return null;
  }
  async goto(pos, range = 1, task) {
    const b = this.bot;
    this.check(task);
    if (!b.pathfinder) { await b.lookAt(pos); return; }
    const { goals } = require('mineflayer-pathfinder');
    await b.pathfinder.goto(new goals.GoalNear(pos.x, pos.y, pos.z, range));
    this.check(task);
  }
  count(item) {
    if (!this.bot || !this.bot.inventory) return 0;
    return this.bot.inventory.items().filter(i => i.name === item).reduce((s, i) => s + i.count, 0);
  }
  findItem(item) { return this.bot.inventory.items().find(i => i.name === item) || null; }
  async equipBest(kind) {
    const b = this.bot;
    const tiers = ['netherite', 'diamond', 'iron', 'golden', 'stone', 'wooden'];
    for (const t of tiers) {
      const item = this.findItem(t + '_' + kind);
      if (item) { await b.equip(item, 'hand'); return item; }
    }
    return null;
  }
  async pickup(task) {
    const b = this.bot;
    for (let round = 0; round < 12; round++) {
      this.check(task);
      const drops = Object.values(b.entities || {}).filter(e => e.name === 'item' && e.position && e.position.distanceTo(b.entity.position) < 24);
      if (!drops.length) break;
      drops.sort((a, c) => a.position.distanceTo(b.entity.position) - c.position.distanceTo(b.entity.position));
      try { await this.goto(drops[0].position, 0, task); } catch { break; }
      await sleep(250);
    }
  }
  async gather(item, count, task) {
    const b = this.bot;
    if (!item) throw new Error('nie znam takiej rzeczy');
    if (this.count(item) >= count) return;
    const blockNames = RESOURCES[item];
    if (!blockNames || !blockNames.length) {
      // moze da sie scraftowac
      await this.craft(item, count - this.count(item), task);
      return;
    }
    const mcData = require('minecraft-data')(b.version);
    const ids = blockNames.map(n => mcData.blocksByName[n] && mcData.blocksByName[n].id).filter(v => v !== undefined);
    if (/ore|stone|cobblestone|obsidian/.test(item) || blockNames.some(n => /ore|stone/.test(n))) await this.equipBest('pickaxe');
    if (item === 'oak_log') await this.equipBest('axe');
    let guard = 0;
    while (this.count(item) < count && guard++ < count * 4 + 20) {
      this.check(task);
      const positions = b.findBlocks ? b.findBlocks({ matching: ids, maxDistance: 64, count: 12 }) : [];
      if (!positions.length) throw new Error('nie widze w poblizu: ' + item + ' (podejdz blizej surowca)');
      positions.sort((a, c) => a.distanceTo(b.entity.position) - c.distanceTo(b.entity.position));
      const pos = positions[0];
      const block = b.blockAt(pos);
      if (!block) continue;
      try { await this.goto(pos, 3, task); } catch { await sleep(300); continue; }
      try {
        await b.lookAt(pos.offset(0.5, 0.5, 0.5));
        if (b.canDigBlock && !b.canDigBlock(block)) { await this.goto(pos, 2, task); }
        await b.dig(block);
      } catch (e) { if (e instanceof Cancelled) throw e; await sleep(300); }
      await this.pickup(task);
    }
    if (this.count(item) < count) throw new Error('zebralem tylko ' + this.count(item) + '/' + count + ' ' + item);
  }
  async ensureTable(task) {
    const b = this.bot;
    const mcData = require('minecraft-data')(b.version);
    const tableId = mcData.blocksByName.crafting_table.id;
    const near = b.findBlock ? b.findBlock({ matching: tableId, maxDistance: 24 }) : null;
    if (near) { await this.goto(near.position, 2, task); return near; }
    if (!this.findItem('crafting_table')) await this.craft('crafting_table', 1, task, true);
    const item = this.findItem('crafting_table');
    if (!item) throw new Error('nie mam stolu warsztatowego');
    const ground = b.blockAt(b.entity.position.offset(1, -1, 0));
    await b.equip(item, 'hand');
    await b.placeBlock(ground, new Vec3(0, 1, 0));
    await sleep(300);
    return b.findBlock({ matching: tableId, maxDistance: 8 });
  }
  async craft(item, count, task, noTable) {
    const b = this.bot;
    if (!item) throw new Error('nie znam takiej rzeczy');
    const mcData = require('minecraft-data')(b.version);
    const itemData = mcData.itemsByName[item];
    if (!itemData) throw new Error('nie ma takiej rzeczy w grze: ' + item);
    // skladniki podstawowe zdobadz sam
    if (item === 'oak_planks' && this.count('oak_log') < Math.ceil(count / 4)) await this.gather('oak_log', Math.ceil(count / 4), task);
    if (['stick','crafting_table','chest','oak_door','oak_fence','ladder','wooden_pickaxe','wooden_sword','wooden_axe'].includes(item)
        && this.count('oak_planks') < 8) await this.craft('oak_planks', 16, task, true);
    if (item === 'stick' && this.count('stick') < count && this.count('oak_planks') < 2) await this.craft('oak_planks', 8, task, true);
    if (/_pickaxe|_sword|_axe|_shovel|_hoe/.test(item) && this.count('stick') < 2) await this.craft('stick', 4, task, true);
    if (/stone_/.test(item) && this.count('cobblestone') < 3) await this.gather('cobblestone', 8, task);
    if (/iron_/.test(item) && this.count('iron_ingot') < 3) await this.gather('iron_ingot', 3, task);
    if (item === 'furnace' && this.count('cobblestone') < 8) await this.gather('cobblestone', 8, task);
    if (item === 'torch') {
      if (this.count('coal') < Math.ceil(count / 4)) await this.gather('coal', Math.ceil(count / 4), task);
      if (this.count('stick') < 1) await this.craft('stick', 4, task, true);
    }
    let made = 0, guard = 0;
    while (made < count && guard++ < 40) {
      this.check(task);
      let recipes = b.recipesFor ? b.recipesFor(itemData.id, null, 1, null) : [];
      let table = null;
      if (!recipes.length && !noTable) {
        table = await this.ensureTable(task);
        recipes = b.recipesFor(itemData.id, null, 1, table);
      }
      if (!recipes.length) throw new Error('brakuje skladnikow na ' + item + ' (mam: ' + this.status().inventory.map(i => i.name + ' x' + i.count).join(', ') + ')');
      const before = this.count(item);
      await b.craft(recipes[0], 1, table);
      made += Math.max(1, this.count(item) - before);
      await sleep(200);
    }
  }
  async ensureMaterial(block, need, task) {
    const have = this.count(block);
    if (have >= need) return;
    const missing = need - have;
    if (RESOURCES[block] && RESOURCES[block].length) { await this.gather(block, need, task); return; }
    try { await this.craft(block, missing, task); } catch { /* sprobuj zebrac skladnik */ }
    if (this.count(block) < need && block === 'oak_planks') { await this.gather('oak_log', Math.ceil(need / 4), task); await this.craft('oak_planks', need, task, true); }
    if (this.count(block) < need) throw new Error('brakuje materialu ' + block + ' (' + this.count(block) + '/' + need + ')');
  }
  async build(name, task) {
    const b = this.bot;
    const plan = building(name);
    if (!plan) throw new Error('nie znam budowli ' + name);
    const yaw = b.entity.yaw;
    const fx = Math.round(-Math.sin(yaw)), fz = Math.round(-Math.cos(yaw));
    const rx = fz, rz = -fx;
    const origin = b.entity.position.floored().offset(fx * 6, 0, fz * 6);
    // znajdz poziom gruntu
    let groundY = origin.y;
    for (let y = origin.y + 3; y > origin.y - 6; y--) {
      const blk = b.blockAt(new Vec3(origin.x, y, origin.z));
      if (blk && blk.name !== 'air' && blk.name !== 'water') { groundY = y + 1; break; }
    }
    origin.y = groundY;
    for (const [block, need] of Object.entries(plan.materials)) {
      if (['water', 'farmland', 'torch', 'ladder', 'white_bed'].includes(block)) continue;
      await this.ensureMaterial(block, need, task);
    }
    let placed = 0;
    for (const part of plan.blocks) {
      this.check(task);
      if (part.block === 'water') continue;
      const pos = new Vec3(origin.x + rx * part.dx + fx * part.dz, origin.y + part.dy, origin.z + rz * part.dx + fz * part.dz);
      const existing = b.blockAt(pos);
      if (existing && existing.name === part.block) continue;
      const item = this.findItem(part.block) || (part.block === 'farmland' ? this.findItem('dirt') : null);
      if (!item) continue;
      try {
        await this.goto(pos, 3, task);
        await b.equip(item, 'hand');
        const below = b.blockAt(pos.offset(0, -1, 0));
        const ref = below && below.name !== 'air' ? below : b.blockAt(pos.offset(1, 0, 0));
        if (!ref || ref.name === 'air') continue;
        const face = ref.position.equals(pos.offset(0, -1, 0)) ? new Vec3(0, 1, 0) : new Vec3(-1, 0, 0);
        await b.lookAt(pos.offset(0.5, 0.5, 0.5));
        await b.placeBlock(ref, face);
        placed++;
      } catch (e) { if (e instanceof Cancelled) throw e; }
      if (placed % 20 === 0) this.emitStatus();
    }
    this.say('Budowla ' + name + ' gotowa, postawilem ' + placed + ' blokow.');
  }
  async eat(silent) {
    const b = this.bot;
    const food = b.inventory.items().find(i => FOOD.includes(i.name));
    if (!food) { if (!silent) this.say('Nie mam jedzenia.'); return; }
    await b.equip(food, 'hand');
    await b.consume();
    if (!silent) this.say('Zjadlem ' + food.name + '.');
  }
  async armor() {
    const b = this.bot;
    const slots = [['helmet', 'head'], ['chestplate', 'torso'], ['leggings', 'legs'], ['boots', 'feet']];
    for (const [kind, slot] of slots) {
      const item = b.inventory.items().filter(i => i.name.endsWith('_' + kind))
        .sort((a, c) => c.name.length - a.name.length)[0];
      if (item) { try { await b.equip(item, slot); } catch {} }
    }
    this.say('Zalozylem najlepsza zbroje jaka mam.');
  }
  async guardTick() {
    const b = this.bot;
    const target = this.playerEntity(this.followTarget);
    if (!target) return;
    const mob = Object.values(b.entities || {})
      .filter(e => HOSTILE.has(e.name) && e.position && e.position.distanceTo(target.position) < 10)
      .sort((a, c) => a.position.distanceTo(b.entity.position) - c.position.distanceTo(b.entity.position))[0];
    if (mob) {
      await this.equipBest('sword');
      try { await this.goto(mob.position, 2, null); await b.lookAt(mob.position.offset(0, 1, 0)); b.attack(mob); } catch {}
    }
  }
  follow(name, guard) {
    const b = this.bot;
    const target = this.playerEntity(name);
    if (!target) { this.say('Nie widze gracza' + (name ? ' ' + name : '') + '.'); return; }
    this.stopTask();
    this.followTarget = target.username || name || 'gracz';
    this.guard = !!guard;
    if (b.pathfinder) {
      const { goals } = require('mineflayer-pathfinder');
      b.pathfinder.setGoal(new goals.GoalFollow(target, 2), true);
    }
    this.say((guard ? 'Pilnuje gracza ' : 'Chodze za graczem ') + this.followTarget + '. Napisz stop, zeby przerwac.');
    this.emitStatus();
  }
  handleCommand(raw, user) {
    const cmd = parseCommand(raw, this.bot && this.bot.username);
    if (!cmd) return null;
    const b = this.bot;
    switch (cmd.type) {
      case 'help': HELP.forEach((h, i) => setTimeout(() => this.say(h), i * 750)); break;
      case 'greet': this.say('Elo! Jestem BananMCBot. Napisz: pomoc'); break;
      case 'thanks': this.say('Nie ma sprawy!'); break;
      case 'stop': this.stopTask(); this.followTarget = null; this.guard = false; this.say('Stop, zatrzymalem sie.'); this.emitStatus(); break;
      case 'status': { const s = this.status(); this.say(s.online ? 'HP ' + s.health + '/20, glod ' + s.food + '/20, pozycja ' + s.x + ' ' + s.y + ' ' + s.z + (s.task ? ', robie: ' + s.task : ', nic nie robie') : 'Nie jestem w grze.'); break; }
      case 'where': { const s = this.status(); this.say('Jestem na ' + s.x + ' ' + s.y + ' ' + s.z); break; }
      case 'inventory': { const inv = this.status().inventory; this.say(inv.length ? 'Mam: ' + inv.map(i => i.name + ' x' + i.count).join(', ').slice(0, 220) : 'Ekwipunek pusty.'); break; }
      case 'has': this.say(cmd.item ? 'Mam ' + cmd.item + ' x' + this.count(cmd.item) : 'Nie znam takiej rzeczy.'); break;
      case 'come': this.runTask('przychodze do Ciebie', async task => {
        const target = this.playerEntity(user === 'gui' ? null : user);
        if (!target) throw new Error('nie widze Cie w grze');
        await this.goto(target.position, 2, task);
      }); break;
      case 'follow': this.follow(cmd.target || (user !== 'gui' ? user : null), false); break;
      case 'guard': this.follow(cmd.target || (user !== 'gui' ? user : null), true); break;
      case 'goto': this.runTask('ide do ' + cmd.x + ' ' + (cmd.y ?? '') + ' ' + cmd.z, async task => {
        const y = cmd.y !== undefined ? cmd.y : b.entity.position.y;
        await this.goto(new Vec3(cmd.x, y, cmd.z), 1, task);
      }); break;
      case 'gotoPoint': {
        const p = this.points[normalize(cmd.name)] || (this.playerEntity(cmd.name) ? this.playerEntity(cmd.name).position : null);
        if (!p) { this.say('Nie znam punktu ' + cmd.name + '. Zapisz go: zapisz ' + cmd.name); break; }
        this.runTask('ide do ' + cmd.name, async task => this.goto(new Vec3(p.x, p.y, p.z), 1, task));
        break;
      }
      case 'setBase': {
        const p = b.entity.position.floored();
        this.points.baza = { x: p.x, y: p.y, z: p.z }; this.savePoints();
        this.say('Baza zapisana na ' + p.x + ' ' + p.y + ' ' + p.z); break;
      }
      case 'goBase': {
        const p = this.points.baza;
        if (!p) { this.say('Nie ma bazy. Stan w bazie i napisz: baza'); break; }
        this.runTask('wracam do bazy', async task => this.goto(new Vec3(p.x, p.y, p.z), 1, task));
        break;
      }
      case 'savePoint': {
        const p = b.entity.position.floored();
        this.points[normalize(cmd.name)] = { x: p.x, y: p.y, z: p.z }; this.savePoints();
        this.say('Zapisalem punkt ' + cmd.name + ' na ' + p.x + ' ' + p.y + ' ' + p.z); break;
      }
      case 'points': this.say('Punkty: ' + (Object.keys(this.points).join(', ') || 'brak')); break;
      case 'deletePoint': delete this.points[normalize(cmd.name)]; this.savePoints(); this.say('Usunalem punkt ' + cmd.name); break;
      case 'gather': this.runTask('zdobywam ' + (cmd.item || cmd.name) + ' x' + cmd.count, async task => {
        await this.gather(cmd.item, cmd.count, task);
        this.say('Mam ' + cmd.item + ' x' + this.count(cmd.item));
      }); break;
      case 'craft': this.runTask('craftuje ' + (cmd.item || cmd.name) + ' x' + cmd.count, async task => {
        await this.craft(cmd.item, cmd.count, task);
        this.say('Scraftowalem ' + cmd.item + ', mam x' + this.count(cmd.item));
      }); break;
      case 'build': this.runTask('buduje ' + cmd.building, async task => this.build(cmd.building, task)); break;
      case 'buildUnknown': this.say('Umiem budowac: dom, wieza, mur, platforma, farma, zagroda.'); break;
      case 'give': this.runTask('daje ' + (cmd.item || cmd.name), async task => {
        const target = this.playerEntity(user === 'gui' ? null : user);
        if (target) await this.goto(target.position, 2, task);
        const item = this.findItem(cmd.item);
        if (!item) throw new Error('nie mam ' + cmd.item);
        await b.toss(item.type, null, Math.min(cmd.count, item.count));
      }); break;
      case 'drop': this.runTask('wyrzucam ' + (cmd.item || cmd.name), async () => {
        const item = this.findItem(cmd.item);
        if (!item) throw new Error('nie mam ' + cmd.item);
        await b.toss(item.type, null, Math.min(cmd.count, item.count));
      }); break;
      case 'hold': this.runTask('biore do reki ' + (cmd.item || cmd.name), async () => {
        const item = this.findItem(cmd.item);
        if (!item) throw new Error('nie mam ' + cmd.item);
        await b.equip(item, 'hand');
      }); break;
      case 'armor': this.armor(); break;
      case 'eat': this.eat(false); break;
      case 'pickup': this.runTask('podnosze przedmioty', async task => this.pickup(task)); break;
      case 'kill': this.runTask('zabijam ' + cmd.mob, async task => {
        await this.equipBest('sword');
        for (let i = 0; i < 30; i++) {
          this.check(task);
          const mob = Object.values(b.entities || {}).filter(e => e.name === cmd.mob && e.position)
            .sort((a, c) => a.position.distanceTo(b.entity.position) - c.position.distanceTo(b.entity.position))[0];
          if (!mob) { if (i === 0) throw new Error('nie widze moba ' + cmd.mob); break; }
          await this.goto(mob.position, 2, task);
          await b.lookAt(mob.position.offset(0, 1, 0));
          b.attack(mob);
          await sleep(600);
        }
        await this.pickup(task);
      }); break;
      case 'say': this.say(cmd.text); break;
      default: this.say('Nie rozumiem. Napisz: pomoc');
    }
    return cmd;
  }
}
module.exports = { BananBot, Cancelled };
