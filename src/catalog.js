'use strict';
// Własny katalog BananMCBot: polskie nazwy -> nazwy Minecrafta.
const ITEMS = {
  drewno: 'oak_log', pien: 'oak_log', pnie: 'oak_log', kloda: 'oak_log',
  deski: 'oak_planks', deska: 'oak_planks', patyki: 'stick', patyk: 'stick',
  kamien: 'cobblestone', bruk: 'cobblestone', gladki_kamien: 'stone',
  ziemia: 'dirt', piasek: 'sand', zwir: 'gravel', glina: 'clay_ball',
  wegiel: 'coal', zelazo: 'iron_ingot', surowka_zelaza: 'raw_iron',
  zloto: 'gold_ingot', diament: 'diamond', diamenty: 'diamond',
  redstone: 'redstone', lapis: 'lapis_lazuli', szmaragd: 'emerald',
  miedz: 'copper_ingot', obsydian: 'obsidian', szklo: 'glass',
  stol: 'crafting_table', warsztat: 'crafting_table', piec: 'furnace',
  skrzynia: 'chest', beczka: 'barrel', lozko: 'white_bed',
  pochodnie: 'torch', pochodnia: 'torch', drzwi: 'oak_door',
  plot: 'oak_fence', furtka: 'oak_fence_gate', drabina: 'ladder',
  schody: 'oak_stairs', plyta: 'oak_slab', cegly: 'bricks',
  kamienne_cegly: 'stone_bricks', szyba: 'glass_pane',
  wiadro: 'bucket', tarcza: 'shield', luk: 'bow', strzaly: 'arrow',
  nozyce: 'shears', krzesiwo: 'flint_and_steel', kompas: 'compass',
  miska: 'bowl', butelka: 'glass_bottle', lodka: 'oak_boat',
  ksiazka: 'book', papier: 'paper', cukier: 'sugar', dzwignia: 'lever',
  przycisk: 'oak_button', kowadlo: 'anvil', latarnia: 'lantern',
  ognisko: 'campfire', lejek: 'hopper', welna: 'white_wool',
  chleb: 'bread', jablko: 'apple', zlote_jablko: 'golden_apple',
  mieso: 'cooked_beef', stek: 'cooked_beef', kurczak: 'cooked_chicken',
  marchew: 'carrot', ziemniak: 'potato', burak: 'beetroot',
  zboze: 'wheat', nasiona: 'wheat_seeds', trzcina: 'sugar_cane',
  dynia: 'pumpkin', melon: 'melon_slice', kaktus: 'cactus',
  bambus: 'bamboo', skora: 'leather', pioro: 'feather', kosc: 'bone',
  sznurek: 'string', proch: 'gunpowder', perla: 'ender_pearl',
  drewniany_kilof: 'wooden_pickaxe', kamienny_kilof: 'stone_pickaxe',
  zelazny_kilof: 'iron_pickaxe', zloty_kilof: 'golden_pickaxe',
  diamentowy_kilof: 'diamond_pickaxe', kilof: 'stone_pickaxe',
  drewniany_miecz: 'wooden_sword', kamienny_miecz: 'stone_sword',
  zelazny_miecz: 'iron_sword', diamentowy_miecz: 'diamond_sword', miecz: 'stone_sword',
  drewniana_siekiera: 'wooden_axe', kamienna_siekiera: 'stone_axe',
  zelazna_siekiera: 'iron_axe', diamentowa_siekiera: 'diamond_axe', siekiera: 'stone_axe',
  drewniana_lopata: 'wooden_shovel', kamienna_lopata: 'stone_shovel',
  zelazna_lopata: 'iron_shovel', lopata: 'stone_shovel',
  drewniana_motyka: 'wooden_hoe', kamienna_motyka: 'stone_hoe', motyka: 'stone_hoe',
  skorzany_helm: 'leather_helmet', zelazny_helm: 'iron_helmet', diamentowy_helm: 'diamond_helmet',
  skorzany_napiersnik: 'leather_chestplate', zelazny_napiersnik: 'iron_chestplate', diamentowy_napiersnik: 'diamond_chestplate',
  skorzone_spodnie: 'leather_leggings', zelazne_spodnie: 'iron_leggings', diamentowe_spodnie: 'diamond_leggings',
  skorzone_buty: 'leather_boots', zelazne_buty: 'iron_boots', diamentowe_buty: 'diamond_boots'
};
// Surowiec -> bloki, które bot kopie/zbiera.
const RESOURCES = {
  oak_log: ['oak_log', 'birch_log', 'spruce_log', 'jungle_log', 'acacia_log', 'dark_oak_log', 'mangrove_log', 'cherry_log'],
  cobblestone: ['stone', 'cobblestone', 'andesite', 'diorite', 'granite'],
  stone: ['stone'], dirt: ['dirt', 'grass_block'], sand: ['sand'], gravel: ['gravel'],
  clay_ball: ['clay'], coal: ['coal_ore', 'deepslate_coal_ore'],
  raw_iron: ['iron_ore', 'deepslate_iron_ore'], iron_ingot: ['iron_ore', 'deepslate_iron_ore'],
  gold_ingot: ['gold_ore', 'deepslate_gold_ore'], diamond: ['diamond_ore', 'deepslate_diamond_ore'],
  redstone: ['redstone_ore', 'deepslate_redstone_ore'], lapis_lazuli: ['lapis_ore', 'deepslate_lapis_ore'],
  emerald: ['emerald_ore', 'deepslate_emerald_ore'], copper_ingot: ['copper_ore', 'deepslate_copper_ore'],
  obsidian: ['obsidian'], wheat: ['wheat'], carrot: ['carrots'], potato: ['potatoes'],
  beetroot: ['beetroots'], sugar_cane: ['sugar_cane'], pumpkin: ['pumpkin'],
  melon_slice: ['melon'], cactus: ['cactus'], bamboo: ['bamboo'],
  apple: ['oak_leaves', 'dark_oak_leaves'], white_wool: []
};
// Proste przepisy awaryjne, gdy bot nie ma jeszcze danych receptur z serwera.
const SIMPLE_CRAFTS = {
  oak_planks: { from: 'oak_log', need: 1, gives: 4 },
  stick: { from: 'oak_planks', need: 2, gives: 4 },
  crafting_table: { from: 'oak_planks', need: 4, gives: 1 },
  chest: { from: 'oak_planks', need: 8, gives: 1 },
  furnace: { from: 'cobblestone', need: 8, gives: 1 },
  torch: { from: 'coal', need: 1, gives: 4, extra: 'stick' }
};
const MOBS = {
  zombie: 'zombie', szkielet: 'skeleton', creeper: 'creeper', pajak: 'spider',
  enderman: 'enderman', czarownica: 'witch', krowa: 'cow', swinia: 'pig',
  owca: 'sheep', kura: 'chicken', kurczak_mob: 'chicken', krolik: 'rabbit',
  koza: 'goat', kon: 'horse', wilk: 'wolf', kot: 'cat', villager: 'villager',
  wiesniak: 'villager', blaze: 'blaze', slime: 'slime', szlam: 'slime'
};
const FOOD = ['cooked_beef','cooked_porkchop','cooked_chicken','cooked_mutton','cooked_rabbit','bread','baked_potato','carrot','apple','cooked_cod','cooked_salmon','melon_slice','sweet_berries','cookie','pumpkin_pie'];
function normalize(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l').replace(/[^a-z0-9_ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function itemId(name) {
  const n = normalize(name).replace(/ /g, '_');
  if (ITEMS[n]) return ITEMS[n];
  if (/^[a-z0-9_]+$/.test(n)) return n; // angielska nazwa z gry
  return null;
}
module.exports = { ITEMS, RESOURCES, SIMPLE_CRAFTS, MOBS, FOOD, normalize, itemId };
