'use strict';
// Generator budowli BananMCBot. Zwraca listę {dx,dy,dz,block} względem startu.
function box(list, x0, y0, z0, x1, y1, z1, block, hollow) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    if (hollow && x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1) continue;
    list.push({ dx: x, dy: y, dz: z, block });
  }
}
function remove(list, x, y, z) {
  const i = list.findIndex(b => b.dx === x && b.dy === y && b.dz === z);
  if (i >= 0) list.splice(i, 1);
}
function set(list, x, y, z, block) { remove(list, x, y, z); list.push({ dx: x, dy: y, dz: z, block }); }

function dom() {
  const b = [];
  box(b, -3, 0, -3, 3, 0, 3, 'oak_planks');                    // podłoga
  box(b, -3, 1, -3, 3, 3, 3, 'oak_planks', true);              // ściany
  for (const [x, z] of [[-3,-3],[3,-3],[-3,3],[3,3]]) for (let y = 1; y <= 3; y++) set(b, x, y, z, 'oak_log');
  remove(b, 0, 1, 3); remove(b, 0, 2, 3);                      // drzwi
  set(b, 0, 1, 3, 'oak_door');
  for (const x of [-2, 2]) { set(b, x, 2, 3, 'glass_pane'); set(b, x, 2, -3, 'glass_pane'); }
  set(b, -3, 2, 0, 'glass_pane'); set(b, 3, 2, 0, 'glass_pane');
  for (let i = 0; i <= 3; i++) box(b, -4 + i, 4 + i, -4, 4 - i, 4 + i, 4, 'oak_stairs'); // dach warstwami
  set(b, -2, 1, -2, 'crafting_table'); set(b, 2, 1, -2, 'furnace');
  set(b, -2, 1, 2, 'chest'); set(b, 2, 1, 2, 'white_bed');
  set(b, 0, 3, 0, 'torch');
  return b;
}
function wieza() {
  const b = [];
  box(b, -2, 0, -2, 2, 8, 2, 'cobblestone', true);
  box(b, -3, 9, -3, 3, 9, 3, 'cobblestone');
  for (let x = -3; x <= 3; x += 2) { set(b, x, 10, -3, 'cobblestone'); set(b, x, 10, 3, 'cobblestone'); }
  for (let z = -1; z <= 1; z += 2) { set(b, -3, 10, z, 'cobblestone'); set(b, 3, 10, z, 'cobblestone'); }
  remove(b, 0, 1, 2); remove(b, 0, 2, 2); set(b, 0, 1, 2, 'oak_door');
  for (let y = 1; y <= 8; y++) set(b, 0, y, -1, 'ladder');
  set(b, 0, 10, 0, 'torch');
  return b;
}
function mur() {
  const b = [];
  for (let x = -6; x <= 6; x++) for (let y = 0; y <= 2; y++) {
    if (x === 0 && y < 2) continue;
    b.push({ dx: x, dy: y, dz: 0, block: 'cobblestone' });
  }
  for (let x = -6; x <= 6; x += 2) b.push({ dx: x, dy: 3, dz: 0, block: 'cobblestone' });
  set(b, 0, 0, 0, 'oak_fence_gate');
  return b;
}
function platforma() {
  const b = [];
  box(b, -4, 0, -4, 4, 0, 4, 'oak_planks');
  for (let x = -4; x <= 4; x++) { set(b, x, 1, -4, 'oak_fence'); set(b, x, 1, 4, 'oak_fence'); }
  for (let z = -3; z <= 3; z++) { set(b, -4, 1, z, 'oak_fence'); set(b, 4, 1, z, 'oak_fence'); }
  set(b, 0, 1, 0, 'crafting_table'); set(b, 2, 1, 2, 'chest'); set(b, -2, 1, -2, 'torch');
  return b;
}
function farma() {
  const b = [];
  box(b, -4, 0, -4, 4, 0, 4, 'farmland');
  for (let x = -4; x <= 4; x++) { set(b, x, 1, -5, 'oak_fence'); set(b, x, 1, 5, 'oak_fence'); }
  for (let z = -4; z <= 4; z++) { set(b, -5, 1, z, 'oak_fence'); set(b, 5, 1, z, 'oak_fence'); }
  remove(b, 0, 1, 5); set(b, 0, 1, 5, 'oak_fence_gate');
  set(b, 0, 0, 0, 'water');
  return b;
}
function zagroda() {
  const b = [];
  for (let x = -4; x <= 4; x++) { set(b, x, 0, -4, 'oak_fence'); set(b, x, 0, 4, 'oak_fence'); }
  for (let z = -3; z <= 3; z++) { set(b, -4, 0, z, 'oak_fence'); set(b, 4, 0, z, 'oak_fence'); }
  remove(b, 0, 0, 4); set(b, 0, 0, 4, 'oak_fence_gate');
  set(b, -3, 0, -3, 'hay_block'); set(b, 3, 0, -3, 'torch');
  return b;
}
const BUILDINGS = { dom, domek: dom, wieza, mur, platforma, farma, zagroda };
function building(name) {
  const fn = BUILDINGS[String(name || '').toLowerCase()];
  if (!fn) return null;
  const blocks = fn().sort((a, b) => a.dy - b.dy || Math.abs(a.dx) + Math.abs(a.dz) - (Math.abs(b.dx) + Math.abs(b.dz)));
  const materials = {};
  for (const b of blocks) materials[b.block] = (materials[b.block] || 0) + 1;
  return { name, blocks, materials };
}
module.exports = { BUILDINGS, building };
