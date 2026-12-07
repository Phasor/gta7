// Snappy's: a burger bar at the end of Brew St in Miami, beside the police car park. A glass front, a counter with the menu up above it, the
// grill and the fryers behind, booths down both sides, and tables with umbrellas out on the forecourt.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior } from './world.js';
import { block, canvasTexture } from './house.js';
import { label } from './store.js';
import { clearings } from './grass.js';

const SLAB = 0.15;

// A menu board: a heading, and under it what there is and what it costs.
function board(heading, lines, background, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background; ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#ff8a1e'; ctx.fillRect(0, 0, 512, 70);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillText(heading, 256, 37);
  ctx.font = 'bold 34px system-ui, sans-serif';
  lines.forEach(([name, price], i) => {
    ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText(name, 26, 116 + i * 62);
    ctx.fillStyle = '#ffd75a'; ctx.textAlign = 'right'; ctx.fillText(`G$ ${price}`, 488, 116 + i * 62);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

export function createBurgerBar(scene, x, z) {
  // Laid out facing +Z, then turned to face the airport road (west).
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = -Math.PI / 2;
  scene.add(group);
  const place = (lx, lz) => [x - lz, z + lx];
  const solid = (lx, lz, w, d, height) => { const [wx, wz] = place(lx, lz); return addObstacle(wx - d / 2, wx + d / 2, wz - w / 2, wz + w / 2, height); };
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const put = (material, w, h, d, px, y, pz) => block(group, material, w, h, d, px, SLAB + y, pz);
  const sign = (text, small, background, ink, w = 512, h = 128) => new THREE.MeshBasicMaterial({ map: label(text, small, background, ink, w, h) });
  const round = (material, radius, height, px, y, pz, sides = 18) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, sides), material); mesh.position.set(px, SLAB + y, pz); mesh.castShadow = true; group.add(mesh); return mesh; };

  const W = 11, D = 9, H = 3.3, fz = D / 2 - 0.1, cz = -D / 2 + 3.0;
  const TEAL = 0x12a5a0, ORANGE = 0xff8a1e;
  const wall = plain(0xf4efe2, 0.9), teal = plain(TEAL, 0.55), orange = plain(ORANGE, 0.6), white = plain(0xfafaf6, 0.5), dark = plain(0x1b1c1e, 0.6);
  const chrome = plain(0xc9ccd0, 0.22, { metalness: 0.9 }), steel = plain(0xa9adb2, 0.35, { metalness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.2, depthWrite: false });
  const tiles = new THREE.MeshStandardMaterial({ roughness: 0.35, map: canvasTexture(64, (ctx, s) => { // teal and white, in checks
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#f3f1ea' : '#1c9c98'; ctx.fillRect(i * s / 2, j * s / 2, s / 2, s / 2); }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, s / 2, s / 2); ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
  }, 9, 7) });

  // The shell: a slab, a tiled floor, three walls, and a flat roof with a teal band right round it.
  block(group, plain(0xb9b3a6, 1), W + 0.3, SLAB, D + 0.3, 0, SLAB / 2, 0);
  put(tiles, W - 0.4, 0.02, D - 0.4, 0, 0.01, 0).castShadow = false;
  put(wall, W, H, 0.2, 0, H / 2, -D / 2 + 0.1);
  put(wall, 0.2, H, D, -W / 2 + 0.1, H / 2, 0);
  put(wall, 0.2, H, D, W / 2 - 0.1, H / 2, 0);
  put(white, W + 0.9, 0.22, D + 0.9, 0, H + 0.11, 0);
  put(teal, W + 1.0, 0.5, D + 1.0, 0, H - 0.2, 0);
  put(orange, W + 1.04, 0.1, D + 1.04, 0, H - 0.5, 0);
  // The front: all glass above a low wall, with the doorway in the middle.
  for (const side of [-1, 1]) {
    put(wall, 0.3, H, 0.2, side * (W / 2 - 0.15), H / 2, fz);
    put(wall, 0.2, H, 0.2, side * 0.9, H / 2, fz);
    put(teal, 4.3, 0.6, 0.2, side * 3.15, 0.3, fz);
    put(glass, 4.3, 2.0, 0.05, side * 3.15, 1.6, fz);
    put(chrome, 4.3, 0.05, 0.08, side * 3.15, 0.62, fz);
    put(chrome, 0.05, 2.0, 0.08, side * 3.15, 1.6, fz);
    solid(side * 3.2, fz, 4.8, 0.2, H + 1);
  }
  put(wall, W, H - 2.6, 0.2, 0, 2.6 + (H - 2.6) / 2, fz);
  put(sign("SNAPPY'S", 'BURGERS · FRIES · SHAKES', '#12a5a0', '#ffffff', 1024, 224), 6.4, 1.4, 0.14, 0, H + 0.95, D / 2 - 0.2);
  put(sign('OPEN', 'ALL DAY · ALL NIGHT', '#ff8a1e', '#ffffff', 256, 128), 0.9, 0.45, 0.04, 0, 2.3, fz + 0.12);
  // A doormat, and a bin by the door with a swing flap.
  put(dark, 1.4, 0.02, 0.8, 0, 0.02, fz - 0.6).castShadow = false;
  put(teal, 0.5, 1.05, 0.5, 1.55, 0.525, fz - 0.5);
  put(dark, 0.36, 0.2, 0.04, 1.55, 0.82, fz - 0.76);
  solid(1.55, fz - 0.5, 0.5, 0.5, 1.1);

  // The counter, right across: a steel top, two tills, a tray with a burger box and a cup on it, straws and napkins.
  put(teal, 7.4, 1.0, 0.7, -0.6, 0.5, cz);
  put(orange, 7.4, 0.08, 0.72, -0.6, 0.3, cz);
  put(steel, 7.5, 0.05, 0.8, -0.6, 1.025, cz);
  for (const lx of [-2.6, 0.9]) { put(dark, 0.4, 0.3, 0.36, lx, 1.2, cz - 0.05); put(plain(0x7fd6e0, 0.3, { emissive: 0x2a6a70 }), 0.32, 0.2, 0.02, lx, 1.24, cz - 0.24); }
  put(plain(0x8a5a3a, 0.7), 0.5, 0.02, 0.36, -0.9, 1.06, cz + 0.1);
  put(orange, 0.2, 0.1, 0.2, -1.0, 1.12, cz + 0.1);
  round(white, 0.05, 0.16, -0.72, 1.15, cz + 0.1, 12);
  round(chrome, 0.06, 0.2, 2.2, 1.15, cz + 0.15, 12);
  put(white, 0.2, 0.08, 0.2, 2.6, 1.09, cz + 0.15);
  solid(-0.6, cz, 7.4, 0.7, 1.15);
  put(teal, 2.1, 1.0, 0.08, 4.25, 0.5, cz);            // the flap the staff go through
  solid(4.25, cz, 2.3, 0.2, 1.15);
  // The menu, up above it, lit from behind.
  put(board('BURGERS', [['Snap Burger', 8], ['Double Gator', 12], ['Snappy Meal', 15]], '#16302e', '#ffffff'), 2.3, 1.35, 0.06, -3.0, 2.45, cz - 0.3);
  put(board('SIDES', [['Gator Bites', 7], ['Fries', 4], ['Fries to go', 4]], '#16302e', '#ffffff'), 2.3, 1.35, 0.06, -0.6, 2.45, cz - 0.3);
  put(board('DRINKS', [['Swamp Shake', 5], ['Cola', 3], ['Coffee', 2]], '#16302e', '#ffffff'), 2.3, 1.35, 0.06, 1.8, 2.45, cz - 0.3);
  put(dark, 7.3, 0.08, 0.1, -0.6, 3.17, cz - 0.3);

  // The kitchen behind: the grill with its hood, two fryers, the shake machine and the drinks taps.
  const kz = -D / 2 + 0.65;
  put(steel, 2.0, 0.9, 0.8, -3.4, 0.45, kz);
  put(dark, 1.8, 0.04, 0.6, -3.4, 0.92, kz);
  for (let n = 0; n < 4; n++) round(plain(0x5a3320, 0.8), 0.09, 0.03, -4.0 + n * 0.4, 0.955, kz, 12); // patties on the grill
  put(steel, 2.2, 0.45, 1.0, -3.4, 2.35, kz + 0.05);
  put(steel, 0.5, 0.6, 0.5, -3.4, 2.85, kz - 0.1);
  put(steel, 1.3, 0.9, 0.75, -1.4, 0.45, kz);
  for (const lx of [-1.7, -1.1]) { put(plain(0x3a2a12, 0.3), 0.42, 0.04, 0.5, lx, 0.9, kz); put(plain(0xe6b84a, 0.8), 0.3, 0.1, 0.34, lx, 0.94, kz); put(chrome, 0.03, 0.03, 0.4, lx, 1.02, kz + 0.3); }
  put(white, 0.7, 1.7, 0.7, 0.3, 0.85, kz);
  put(sign('SHAKES', 'SWAMP LIME · VANILLA', '#12a5a0', '#ffffff', 256, 128), 0.6, 0.3, 0.02, 0.3, 1.45, kz + 0.36);
  for (const lx of [0.15, 0.45]) put(chrome, 0.05, 0.14, 0.05, lx, 1.05, kz + 0.38);
  put(dark, 1.3, 1.5, 0.6, 1.9, 0.75, kz);
  for (let n = 0; n < 4; n++) put(plain([0xc8281e, 0xf2c21e, 0x2a9a4a, 0x8a5a3a][n], 0.4), 0.2, 0.3, 0.02, 1.45 + n * 0.3, 1.2, kz + 0.31);
  put(steel, 1.6, 0.9, 0.7, 3.9, 0.45, kz);
  for (let n = 0; n < 3; n++) { put(orange, 0.26, 0.12, 0.26, 3.4 + n * 0.45, 0.96, kz); put(white, 0.14, 0.18, 0.1, 3.4 + n * 0.45, 1.08, kz + 0.25); } // boxed burgers, and bags of fries, waiting
  solid(0, kz, W - 0.6, 0.9, 1.9);

  // Booths down both side walls: a white table between two padded benches.
  const booth = (lx, lz, pad) => {
    put(white, 1.1, 0.05, 0.75, lx, 0.76, lz);
    round(chrome, 0.05, 0.74, lx, 0.37, lz, 10);
    for (const end of [-1, 1]) {
      put(pad, 1.2, 0.14, 0.46, lx, 0.47, lz + end * 0.72);
      put(dark, 1.2, 0.4, 0.42, lx, 0.2, lz + end * 0.72);
      put(pad, 1.2, 0.62, 0.1, lx, 0.85, lz + end * 0.93);
    }
    put(plain(0xc8281e, 0.4), 0.05, 0.16, 0.05, lx - Math.sign(lx) * 0.42, 0.87, lz - 0.1);  // ketchup
    put(plain(0xf2c21e, 0.4), 0.05, 0.16, 0.05, lx - Math.sign(lx) * 0.42, 0.87, lz + 0.1);  // and mustard
    solid(lx, lz, 1.2, 2.1, 1.2);
  };
  booth(-4.75, 0.5, orange); booth(-4.75, 2.9, teal);
  booth(4.75, 0.5, teal); booth(4.75, 2.9, orange);
  // Two tall round tables in the middle, with stools.
  const highTable = (lx, lz) => {
    round(white, 0.42, 0.05, lx, 1.05, lz, 22); round(chrome, 0.04, 1.02, lx, 0.51, lz, 10); round(chrome, 0.24, 0.03, lx, 0.015, lz, 16);
    for (const end of [-1, 1]) { round(orange, 0.17, 0.07, lx, 0.72, lz + end * 0.72, 14); round(chrome, 0.03, 0.7, lx, 0.35, lz + end * 0.72, 8); }
    put(white, 0.34, 0.02, 0.24, lx, 1.09, lz);                                              // a tray somebody left
    round(white, 0.045, 0.14, lx + 0.1, 1.16, lz, 10);
    solid(lx, lz, 0.6, 0.6, 1.1);
  };
  highTable(-2.3, 2.2); highTable(2.6, 2.2);

  // Lights: strips in the ceiling, and one warm lamp for the whole room.
  for (const lz of [-2.6, 0.2, 2.8]) put(new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), 6, 0.04, 0.22, 0, H - 0.03, lz);
  const glow = new THREE.PointLight(0xfff0d8, 26, 14, 1.5);
  glow.position.set(0, SLAB + H - 0.6, 0.8);
  group.add(glow);

  // Out on the forecourt: paving laid over the grass, a tall sign by the road, and two tables with umbrellas.
  block(group, plain(0xb7b3aa, 0.95), W + 3, 0.08, 14, 0, 0.04, D / 2 + 6.9).castShadow = false;
  clearings[49].set(x - D / 2 - 14.5, z - W / 2 - 2, x + D / 2 + 1, z + W / 2 + 2);
  const sx = 4.4, sz = D / 2 + 8.4;
  block(group, steel, 0.24, 6.2, 0.24, sx, 3.1, sz);
  block(group, sign("SNAPPY'S", 'BURGERS', '#12a5a0', '#ffffff', 512, 256), 2.6, 1.5, 0.3, sx, 6.6, sz);
  block(group, orange, 2.7, 0.14, 0.34, sx, 5.8, sz);
  solid(sx, sz, 0.4, 0.4, 7.4);
  for (const [lx, shade] of [[-3.2, TEAL], [1.0, ORANGE]]) {
    const lz = D / 2 + 3.0;
    block(group, white, 1.5, 0.06, 0.8, lx, 0.75, lz);
    for (const end of [-1, 1]) { block(group, plain(0x8a6a48, 0.7), 1.5, 0.05, 0.3, lx, 0.45, lz + end * 0.7); for (const leg of [-0.6, 0.6]) block(group, steel, 0.05, 0.45, 0.05, lx + leg, 0.225, lz + end * 0.7); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 8), steel); pole.position.set(lx, 1.25, lz); group.add(pole);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.5, 8), plain(shade, 0.8, { side: THREE.DoubleSide })); canopy.position.set(lx, 2.45, lz); canopy.castShadow = true; group.add(canopy);
    solid(lx, lz, 1.5, 0.8, 0.8);
  }

  solid(0, -D / 2 + 0.1, W, 0.2, H + 1);
  solid(-W / 2 + 0.1, 0, 0.2, D, H + 1);
  solid(W / 2 - 0.1, 0, 0.2, D, H + 1);
  addFloor(x - D / 2 - 0.15, x + D / 2 + 0.15, z - W / 2 - 0.15, z + W / 2 + 0.15, SLAB);
  addInterior(x - D / 2 + 0.3, x + D / 2 - 0.3, z - W / 2 + 0.3, z + W / 2 - 0.3, SLAB + H);
  const [cx, cwz] = place(-0.9, cz + 1.25), [kx, kwz] = place(-0.9, cz - 0.95), [d1x, d1z] = place(2.6, 2.95), [d2x, d2z] = place(-2.3, 1.45);
  return {
    counter: { x: cx, z: cwz },
    keeper: { x: kx, z: kwz, y: SLAB, facing: -Math.PI / 2, woman: false, special: true, name: "Marco at Snappy's", say: 'Welcome to Snappy\'s! Press E at the counter to order.' },
    diners: [
      { x: d1x, z: d1z, y: SLAB, facing: Math.PI / 2, woman: true, name: 'Tasha', say: 'Get the Double Gator. Trust me.' },
      { x: d2x, z: d2z, y: SLAB, facing: -Math.PI / 2, name: 'Reggie', say: 'Best fries in Miami. Do not tell the mart I said so.' },
    ],
  };
}
