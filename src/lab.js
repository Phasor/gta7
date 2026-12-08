// Medical Unit 9, in a quiet corner of Fort Gator. A blockhouse on two levels: steps outside lead up to the door, and
// inside is a duty room with a sergeant behind a counter and army posters on the walls. He wants a number before he
// will let anybody past the steel gate; the number is there to be found, in the small print of one of the posters.
// Past the gate, a staircase goes down to the room below. Something is kept there, behind glass.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior } from './world.js';
import { block } from './house.js';
import { label } from './store.js';

const W = 9, D = 11;                       // across, and front to back (the front faces +z)
const G = 0.15, F2 = 2.7, TOP = 5.7;       // the lower floor, the upper floor, and the roof
const STEPS = 11, RISE = (F2 - G) / STEPS, RUN = 0.44, STAIR_HEAD = 1.0, STAIR_FOOT = STAIR_HEAD - STEPS * RUN, WELL = -2.85; // the stairs inside, down the west wall
const DOOR_X = 2.0, CODE = '13689442';

// A printed poster: a headline, a picture made of a few shapes, and lines of smaller writing underneath.
function poster(headline, body, paper, ink, accent, draw) {
  const canvas = document.createElement('canvas'), w = 720, h = 1008;
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ink; ctx.lineWidth = 10; ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.fillStyle = accent; ctx.fillRect(18, 18, w - 36, 190);
  ctx.fillStyle = paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const heads = headline.split('\n');
  ctx.font = `bold ${heads.length > 1 ? 74 : 92}px Impact, Arial Black, sans-serif`;
  heads.forEach((text, n) => ctx.fillText(text, w / 2, 113 + (n - (heads.length - 1) / 2) * 80, w - 80));
  draw?.(ctx, w, h);
  ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 27px Arial, sans-serif';
  let y = draw ? 560 : 270;
  for (const paragraph of body) {
    let lineText = '';
    for (const word of paragraph.split(' ')) {
      if (ctx.measureText(lineText + word).width > w - 110) { ctx.fillText(lineText, 55, y); y += 35; lineText = ''; }
      lineText += word + ' ';
    }
    ctx.fillText(lineText, 55, y);
    y += 52;
  }
  ctx.font = 'bold 20px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FORT GATOR  ·  1st GATOR AIR WING  ·  FORM 9-M', w / 2, h - 44);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map });
}

// The thing downstairs (a creature of our own): tall, hunched and thin, with dark wet skin, a row of spines down its
// back, four small amber eyes, hands that end in long claws, and a wide jaw of needle teeth that drops open when
// somebody comes up to the glass.
function makeAlien() {
  const alien = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x4a3f45, roughness: 0.28 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a2226, roughness: 0.4 });
  const eyePaint = new THREE.MeshBasicMaterial({ color: 0xffb020 }), tooth = new THREE.MeshStandardMaterial({ color: 0xe9e2cc, roughness: 0.3 }), gullet = new THREE.MeshStandardMaterial({ color: 0x5a0d12, roughness: 0.5 });
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const part = (parent, material, sx, sy, sz, x, y, z) => { const mesh = new THREE.Mesh(ball, material); mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  const limb = (parent, length, thick, x, y, z) => { const pivot = new THREE.Group(); pivot.position.set(x, y, z); const bone = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick * 0.8, length, 8), skin); bone.position.y = -length / 2; bone.castShadow = true; pivot.add(bone); parent.add(pivot); return pivot; };
  // It goes on all fours: a long body carried level, high at the shoulder, on four thin legs bent like a dog's.
  part(alien, skin, 0.11, 0.1, 0.22, 0, 0.56, 0.16);                               // a deep, narrow chest
  part(alien, skin, 0.08, 0.075, 0.2, 0, 0.53, -0.14);                             // a lean belly
  part(alien, dark, 0.09, 0.085, 0.11, 0, 0.52, -0.3);                             // hips
  const neck = new THREE.Group(); neck.position.set(0, 0.6, 0.36); neck.rotation.x = 0.75; alien.add(neck);     // the neck reaches forward
  { const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.12, 8), skin); stalk.position.y = 0.03; neck.add(stalk); }
  const head = new THREE.Group(); head.position.set(0, 0.1, 0); head.rotation.x = -0.75; neck.add(head);
  part(head, skin, 0.15, 0.13, 0.16, 0, 0.14, -0.02);                             // the great dome of the skull
  part(head, skin, 0.1, 0.12, 0.1, 0, 0.04, 0.02);                                // tapering to a small chin
  const eyes = [[-0.07, 0.11], [0.07, 0.11], [-0.04, 0.15], [0.04, 0.15]].map(([ex, ey]) => part(head, eyePaint, 0.012, 0.009, 0.008, ex, ey, 0.118 - Math.abs(ex) * 0.25)); // four small eyes, like embers
  const lids = eyes.map((eye) => { const lid = part(head, skin, 0.015, 0.012, 0.01, eye.position.x, eye.position.y, eye.position.z); lid.visible = false; return lid; });
  // The jaw: hinged at the back of the head, with needle teeth above and below, and red inside.
  part(head, gullet, 0.075, 0.03, 0.06, 0, 0.0, 0.05);
  const spike = new THREE.ConeGeometry(0.006, 0.035, 6);
  for (let n = -4; n <= 4; n++) { const fang = new THREE.Mesh(spike, tooth); fang.position.set(n * 0.016, 0.012, 0.1 - Math.abs(n) * 0.006); fang.rotation.x = Math.PI; head.add(fang); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.005, -0.02); head.add(jaw);
  part(jaw, skin, 0.085, 0.028, 0.085, 0, -0.03, 0.06);
  for (let n = -4; n <= 4; n++) { const fang = new THREE.Mesh(spike, tooth); fang.position.set(n * 0.015, 0.008, 0.125 - Math.abs(n) * 0.007); jaw.add(fang); }
  for (let n = 0; n < 6; n++) { const spine = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09 - n * 0.008, 6), dark); spine.position.set(0, 0.67 - n * 0.012, 0.26 - n * 0.11); spine.rotation.x = -0.35; alien.add(spine); } // spines down the back
  const arms = [-1, 1].map((side) => {
    const upper = limb(alien, 0.3, 0.024, side * 0.11, 0.56, 0.3), fore = limb(upper, 0.3, 0.017, 0, -0.3, 0); // the front legs
    for (let finger = -1; finger <= 1; finger++) { const digit = limb(fore, 0.1, 0.007, finger * 0.016, -0.3, 0); digit.rotation.z = finger * 0.25; const claw = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.07, 6), tooth); claw.position.y = -0.13; claw.rotation.x = Math.PI; digit.add(claw); }
    upper.rotation.z = side * 0.08;
    upper.rotation.x = -0.5; fore.rotation.x = 0.9;
    return { upper, fore, side };
  });
  for (const side of [-1, 1]) { const thigh = limb(alien, 0.3, 0.03, side * 0.09, 0.54, -0.3), shin = limb(thigh, 0.3, 0.02, 0, -0.3, 0); thigh.rotation.x = -0.75; shin.rotation.x = 1.25; thigh.rotation.z = side * 0.06; part(shin, dark, 0.028, 0.014, 0.055, 0, -0.3, 0.03).rotation.x = -0.5; } // the back legs
  { const tail = limb(alien, 0.45, 0.022, 0, 0.55, -0.38); tail.rotation.x = -2.0; }                                        // and a thin tail, held out behind
  alien.scale.setScalar(1.45);                                                    // (the size of a big dog, and longer)
  alien.rotation.x = 0;
  return { group: alien, neck, head, eyes, lids, arms, jaw };
}

export function createLab(scene, x, z) {
  const lab = new THREE.Group();
  lab.position.set(x, 0, z);
  scene.add(lab);
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const m = { olive: plain(0x5a6442, 0.9), drab: plain(0x454d34, 0.9), wall: plain(0xb9c2ae, 0.9), cellar: plain(0x6a6e68, 1), concrete: plain(0x9d9c93, 0.95), lino: plain(0x7c8576, 0.5),
    steel: plain(0x9aa0a4, 0.35, { metalness: 0.7 }), dark: plain(0x1f2123, 0.6), wood: plain(0x5c4a2e, 0.6), light: new THREE.MeshBasicMaterial({ color: 0xfdfbe8 }), green: new THREE.MeshBasicMaterial({ color: 0x8dffb0 }),
    screen: new THREE.MeshBasicMaterial({ color: 0x35d07a }), red: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfffe0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false }) };
  const put = (material, w, h, d, lx, y, lz) => block(lab, material, w, h, d, lx, y, lz);
  const solid = (lx, lz, w, d, height, base) => addObstacle(x + lx - w / 2, x + lx + w / 2, z + lz - d / 2, z + lz + d / 2, height, base);
  const floor = (x0, x1, z0, z1, height) => addFloor(x + x0, x + x1, z + z0, z + z1, height);
  const sign = (text, small, background, ink, w = 512, h = 128) => new THREE.MeshBasicMaterial({ map: label(text, small, background, ink, w, h) });
  const H = TOP, fz = D / 2, UP = F2 - 0.3; // (UP: the base of anything that is only in the way upstairs)

  // --- The shell ---
  put(m.concrete, W + 0.5, G, D + 0.5, 0, G / 2, 0);
  put(m.olive, W, H, 0.2, 0, H / 2, -fz + 0.1); solid(0, -fz + 0.1, W, 0.2, H + 1);                                   // back
  for (const side of [-1, 1]) { put(m.olive, 0.2, H, D, side * (W / 2 - 0.1), H / 2, 0); solid(side * (W / 2 - 0.1), 0, 0.2, D, H + 1); } // the two sides
  const leftW = DOOR_X - 0.65 + W / 2, rightW = W / 2 - DOOR_X - 0.65;                                                 // the front, with the doorway in it upstairs
  put(m.olive, leftW, H, 0.2, -W / 2 + leftW / 2, H / 2, fz - 0.1); solid(-W / 2 + leftW / 2, fz - 0.1, leftW, 0.2, H + 1);
  put(m.olive, rightW, H, 0.2, W / 2 - rightW / 2, H / 2, fz - 0.1); solid(W / 2 - rightW / 2, fz - 0.1, rightW, 0.2, H + 1);
  put(m.olive, 1.3, F2, 0.2, DOOR_X, F2 / 2, fz - 0.1); solid(DOOR_X, fz - 0.1, 1.3, 0.2, F2 - 0.4);                    // under the door
  put(m.olive, 1.3, H - F2 - 2.15, 0.2, DOOR_X, F2 + 2.15 + (H - F2 - 2.15) / 2, fz - 0.1);                              // and over it
  for (const side of [-1, 1]) put(m.dark, 0.08, 2.15, 0.26, DOOR_X + side * 0.65, F2 + 1.075, fz - 0.1);
  put(m.dark, 1.38, 0.08, 0.26, DOOR_X, F2 + 2.19, fz - 0.1);
  put(m.drab, W + 0.6, 0.25, D + 0.6, 0, H + 0.12, 0);                                                                // the roof
  put(sign('MEDICAL UNIT 9', 'AUTHORISED MEDICAL STAFF ONLY', '#3a4428', '#f2e9c8', 1024, 224), 4.6, 1.0, 0.08, -1.6, F2 + 2.1, fz + 0.02);
  put(m.red, 0.16, 0.16, 0.1, DOOR_X + 1.0, F2 + 2.0, fz + 0.03);                                                     // a red lamp by the door
  for (const lx of [-2.6, 0.2, 3.4]) { put(plain(0x1d2b24, 0.15, { metalness: 0.5 }), 1.2, 0.7, 0.06, lx === 3.4 ? 3.55 : lx, F2 + 1.75, lx === 3.4 ? fz + 0.01 : -fz - 0.01); } // narrow dark windows, high up
  // --- The steps outside, up the front wall to the door ---
  const OUT = 11, OUT_RISE = F2 / OUT, OUT_RUN = 0.42, landingLeft = DOOR_X - 0.8, stepsLeft = landingLeft - OUT * OUT_RUN;
  for (let i = 0; i < OUT; i++) {
    const height = (i + 1) * OUT_RISE, lx = stepsLeft + OUT_RUN * (i + 0.5);
    put(m.concrete, OUT_RUN, height, 1.4, lx, height / 2, fz + 0.7);
    floor(lx - OUT_RUN / 2, lx + OUT_RUN / 2, fz, fz + 1.4, height);
    if (height > 0.75) solid(lx, fz + 0.7, OUT_RUN, 1.4, height - 0.5);
  }
  put(m.concrete, 1.6, F2, 1.4, DOOR_X, F2 / 2, fz + 0.7);                                                            // the landing
  floor(landingLeft, landingLeft + 1.6, fz - 0.25, fz + 1.4, F2);
  solid(DOOR_X, fz + 0.7, 1.6, 1.4, F2 - 0.5);
  { const rail = put(m.steel, Math.hypot(OUT * OUT_RUN, F2), 0.05, 0.05, stepsLeft + OUT * OUT_RUN / 2, F2 / 2 + 1.0, fz + 1.38); rail.rotation.z = Math.atan2(F2, OUT * OUT_RUN); }
  put(m.steel, 1.6, 0.05, 0.05, DOOR_X, F2 + 1.0, fz + 1.38);
  for (const lx of [stepsLeft + 0.2, stepsLeft + OUT * OUT_RUN / 2, landingLeft, landingLeft + 1.55]) { const up = Math.min(F2, Math.max(0, (lx - stepsLeft) / (OUT * OUT_RUN)) * F2); put(m.steel, 0.05, 1.0, 0.05, lx, up + 0.5, fz + 1.38); }
  put(m.steel, 0.05, 1.0, 0.05, landingLeft + 1.58, F2 + 0.5, fz + 0.7); put(m.steel, 0.05, 0.05, 1.4, landingLeft + 1.58, F2 + 1.0, fz + 0.7);
  solid(landingLeft + 1.62, fz + 0.7, 0.08, 1.4, F2 + 1.1, UP);                                                       // (the end of the landing: no walking off it)

  // --- The floor between, with the stairwell in the west side of it ---
  const slab = (x0, x1, z0, z1) => { put(m.concrete, x1 - x0, 0.25, z1 - z0, (x0 + x1) / 2, F2 - 0.125, (z0 + z1) / 2); floor(x0, x1, z0, z1, F2); };
  slab(WELL, W / 2 - 0.2, -fz + 0.2, fz - 0.2);
  slab(-W / 2 + 0.2, WELL, STAIR_HEAD, fz - 0.2);
  put(m.lino, W - 0.4 - (WELL + W / 2 - 0.2), 0.02, D - 0.4, (WELL + W / 2 - 0.2) / 2, F2 + 0.01, 0).castShadow = false;
  put(m.lino, WELL + W / 2 - 0.2, 0.02, fz - 0.2 - STAIR_HEAD, (-W / 2 + 0.2 + WELL) / 2, F2 + 0.01, (STAIR_HEAD + fz - 0.2) / 2).castShadow = false;
  put(m.cellar, W - 0.4, 0.02, D - 0.4, 0, G + 0.01, 0).castShadow = false;
  floor(-W / 2 + 0.2, W / 2 - 0.2, -fz + 0.2, fz - 0.2, G);
  // The stairs: down the west wall, from the gate to the room below.
  const stairX = (-W / 2 + 0.2 + WELL) / 2, stairW = WELL + W / 2 - 0.2;
  for (let i = 0; i < STEPS - 1; i++) {
    const height = F2 - (i + 1) * RISE, lz = STAIR_HEAD - RUN * (i + 0.5);
    put(m.concrete, stairW, height - G, RUN, stairX, G + (height - G) / 2, lz);
    put(m.dark, stairW, 0.02, 0.06, stairX, height + 0.01, lz + RUN / 2 - 0.03);
    floor(-W / 2 + 0.2, WELL, lz - RUN / 2, lz + RUN / 2, height);
  }
  put(m.wall, 0.12, H - G, STAIR_HEAD - STAIR_FOOT, WELL, G + (H - G) / 2, (STAIR_HEAD + STAIR_FOOT) / 2);            // the wall beside the stairs, floor to roof
  solid(WELL, (STAIR_HEAD + STAIR_FOOT) / 2, 0.12, STAIR_HEAD - STAIR_FOOT, H + 1);
  put(m.wall, 0.12, H - F2, STAIR_FOOT + fz - 0.2, WELL, F2 + (H - F2) / 2, (STAIR_FOOT - fz + 0.2) / 2);             // ...carried on upstairs to the back wall
  solid(WELL, (STAIR_FOOT - fz + 0.2) / 2, 0.12, STAIR_FOOT + fz - 0.2, H + 1, UP);
  put(m.cellar, 0.12, F2 - 0.25 - G, fz - 0.2 - STAIR_HEAD, WELL, G + (F2 - 0.25 - G) / 2, (STAIR_HEAD + fz - 0.2) / 2); // and downstairs to the front wall
  solid(WELL, (STAIR_HEAD + fz - 0.2) / 2, 0.12, fz - 0.2 - STAIR_HEAD, F2 - 0.4);
  put(m.cellar, stairW, F2 - 0.25 - G, 0.12, stairX, G + (F2 - 0.25 - G) / 2, STAIR_HEAD + 0.06);                      // (boxed in under the landing)
  put(m.steel, 0.05, 0.05, STEPS * RUN, -W / 2 + 0.28, (F2 + G) / 2 + 0.95, (STAIR_HEAD + STAIR_FOOT) / 2).rotation.x = -Math.atan2(F2 - G, STEPS * RUN); // a handrail

  // --- The gate at the head of the stairs: steel bars, shut until the sergeant says otherwise ---
  const gate = new THREE.Group();
  gate.position.set(stairX, F2, STAIR_HEAD + 0.04);
  for (let bar = -0.6; bar <= 0.61; bar += 0.15) block(gate, m.steel, 0.035, 2.2, 0.035, bar, 1.1, 0);
  for (const y of [0.1, 1.1, 2.15]) block(gate, m.steel, stairW, 0.06, 0.05, 0, y, 0);
  block(gate, m.dark, 0.16, 0.22, 0.09, 0.5, 1.1, 0.04);
  lab.add(gate);
  const gateBlock = solid(stairX, STAIR_HEAD + 0.04, stairW, 0.12, H + 1, F2 - 1.2);
  const gateLamp = put(m.red, 0.1, 0.1, 0.06, WELL + 0.03, F2 + 2.35, STAIR_HEAD + 0.5);
  put(sign('NO ENTRY', 'MEDICAL STAFF ONLY', '#c0281e', '#ffffff', 512, 160), 0.03, 0.42, 1.3, WELL + 0.08, F2 + 1.9, STAIR_HEAD + 1.4);

  // --- Upstairs: the duty room ---
  put(m.wall, W - 0.42, H - F2 - 0.1, 0.04, 0, F2 + (H - F2) / 2, -fz + 0.22);                                         // the walls inside, painted
  for (const side of [-1, 1]) put(m.wall, 0.04, H - F2 - 0.1, D - 0.42, side * (W / 2 - 0.22), F2 + (H - F2) / 2, 0);
  put(m.wall, leftW - 0.2, H - F2 - 0.1, 0.04, -W / 2 + leftW / 2 + 0.1, F2 + (H - F2) / 2, fz - 0.22);
  put(m.wall, rightW - 0.2, H - F2 - 0.1, 0.04, W / 2 - rightW / 2 - 0.1, F2 + (H - F2) / 2, fz - 0.22);
  put(m.wall, W - 0.4, 0.04, D - 0.4, 0, H - 0.03, 0).castShadow = false;                                              // the ceiling
  for (const [lx, lz] of [[1, 2.6], [1, -2.6]]) put(m.light, 1.5, 0.05, 0.3, lx, H - 0.08, lz);
  const dutyGlow = new THREE.PointLight(0xf6f3e2, 22, 14, 1.5);
  dutyGlow.position.set(0.8, H - 0.8, 0.5);
  lab.add(dutyGlow);
  const COUNTER_Z = -1.3, counterX = (WELL + 0.06 + W / 2 - 0.2) / 2, counterW = W / 2 - 0.2 - WELL - 0.06 - 1.0;      // (a gap at the stairwell end, for him to get in and out)
  put(m.wood, counterW, 1.05, 0.7, counterX + 0.5, F2 + 0.525, COUNTER_Z); put(m.drab, counterW + 0.06, 0.06, 0.8, counterX + 0.5, F2 + 1.08, COUNTER_Z);
  solid(counterX + 0.5, COUNTER_Z, counterW, 0.7, F2 + 1.15, UP);
  put(sign('DUTY SERGEANT', null, '#3a4428', '#f2e9c8', 512, 96), 1.8, 0.34, 0.03, counterX + 0.5, F2 + 0.6, COUNTER_Z + 0.37);
  put(m.dark, 0.5, 0.36, 0.05, 2.6, F2 + 1.3, COUNTER_Z - 0.1); put(m.screen, 0.44, 0.3, 0.01, 2.6, F2 + 1.3, COUNTER_Z - 0.13); // his screen
  put(m.dark, 0.22, 0.08, 0.3, 0.2, F2 + 1.15, COUNTER_Z);                                                             // a telephone
  put(m.red, 0.12, 0.05, 0.12, 0.9, F2 + 1.13, COUNTER_Z - 0.15);                                                       // and the alarm button
  for (let i = 0; i < 5; i++) put(i % 2 ? m.drab : m.steel, 0.8, 1.7, 0.5, -1.6 + i * 0.85, F2 + 0.85, -fz + 0.5);     // lockers along the back
  solid(0.1, -fz + 0.5, 4.3, 0.5, F2 + 1.8, UP);
  put(m.wood, 0.45, 0.45, 1.5, W / 2 - 0.5, F2 + 0.225, 4.4); solid(W / 2 - 0.5, 4.4, 0.45, 1.5, F2 + 0.5, UP);        // a bench by the door
  // The posters. Three are what you would expect. The fourth, by the bench, has the number in it.
  const emblem = (ctx, w) => { ctx.fillStyle = '#3a4428'; ctx.beginPath(); ctx.arc(w / 2, 370, 120, 0, 7); ctx.fill(); ctx.fillStyle = '#e3b21e'; ctx.beginPath(); for (let p = 0; p < 10; p++) { const r = p % 2 ? 42 : 100, a = p * Math.PI / 5 - Math.PI / 2; ctx.lineTo(w / 2 + Math.cos(a) * r, 370 + Math.sin(a) * r); } ctx.fill(); };
  const lips = (ctx, w) => { ctx.fillStyle = '#1f2123'; ctx.fillRect(w / 2 - 150, 330, 300, 90); ctx.fillStyle = '#e3b21e'; for (let tooth = 0; tooth < 11; tooth++) ctx.fillRect(w / 2 - 138 + tooth * 26, 362, 14, 26); ctx.fillStyle = '#c0281e'; ctx.fillRect(w / 2 - 190, 300, 380, 22); ctx.fillRect(w / 2 - 190, 428, 380, 22); };
  const badge = (ctx, w) => { ctx.fillStyle = '#f2e9c8'; ctx.fillRect(w / 2 - 130, 270, 260, 250); ctx.strokeStyle = '#1f2123'; ctx.lineWidth = 6; ctx.strokeRect(w / 2 - 130, 270, 260, 250); ctx.fillStyle = '#7c8576'; ctx.beginPath(); ctx.arc(w / 2, 350, 46, 0, 7); ctx.fill(); ctx.fillRect(w / 2 - 70, 400, 140, 60); ctx.fillStyle = '#1f2123'; ctx.fillRect(w / 2 - 100, 478, 200, 12); };
  const posters = [
    [poster('FORT GATOR\nNEEDS YOU', ['Fly with the 1st Gator Air Wing. Good pay, three meals, and the fastest aircraft in the state.', 'See the recruiting sergeant in Barracks A.'], '#f2e9c8', '#1f2123', '#3a4428', emblem), -fz + 0.25, 3.3, 0],
    [poster('KEEP IT\nZIPPED', ['What you see at Fort Gator stays at Fort Gator.', 'Careless talk in town costs lives. Not a word about Unit 9: not to your friends, not to your mother.'], '#e9dfc0', '#1f2123', '#c0281e', lips), null, -3.6, 1],
    [poster('SHOW YOUR\nBADGE', ['No badge, no entry. No number, no entry. No exceptions, whatever your rank.', 'Strangers are to be reported to the duty sergeant at once.'], '#f2e9c8', '#1f2123', '#2a4a6a', badge), null, -0.4, 1],
    [poster('HYGIENE\nORDERS', ['1. All staff are to wash their hands before and after any contact with the specimen. Gloves and masks are to be worn below stairs at all times.',
      '2. Any bite, scratch, burn or unusual dream is to be reported to the medical officer, quoting staff reference 13689442, before going off duty.',
      '3. Do not feed it. Do not tap the glass. Do not look it in the eyes for longer than you must.', '4. Lights below stairs are to be left on. It does not like the dark, and nor will you.'], '#eef0e4', '#1f2123', '#4a5238', null), null, 2.5, 1],
  ];
  for (const [paint, backZ, along, east] of posters) {
    if (east && along > 2) put(paint, 0.02, 2.03, 1.45, W / 2 - 0.25, F2 + 1.45, along); // (the one that matters is the biggest: its small print can be read from where he stands)
    else if (east) put(paint, 0.02, 1.4, 1.0, W / 2 - 0.25, F2 + 1.65, along);
    else put(paint, 1.0, 1.4, 0.02, along, F2 + 1.65, backZ + 0.02);
  }

  // --- Downstairs: the room where it is kept ---
  for (const side of [-1, 1]) put(m.cellar, 0.04, F2 - 0.25 - G, D - 0.42, side * (W / 2 - 0.22), G + (F2 - 0.25 - G) / 2, 0);
  put(m.cellar, W - 0.42, F2 - 0.25 - G, 0.04, 0, G + (F2 - 0.25 - G) / 2, -fz + 0.22); put(m.cellar, W - 0.42, F2 - 0.25 - G, 0.04, 0, G + (F2 - 0.25 - G) / 2, fz - 0.22);
  for (const [lx, lz] of [[0.8, 3], [0.8, -0.2]]) put(m.green, 1.2, 0.04, 0.2, lx, F2 - 0.28, lz);
  const cellGlow = new THREE.PointLight(0x9dffc0, 16, 12, 1.6);
  cellGlow.position.set(1.6, F2 - 0.7, -2.4);
  lab.add(cellGlow);
  const CELL_Z = -1.6, CELL_X = 0.2;                                                                                   // the cell: the back corner, glass in front and at the side, in a steel frame
  const cellW = W / 2 - 0.24 - CELL_X, cellD = CELL_Z + fz - 0.24, roomH = F2 - 0.25 - G;
  const frontGlass = put(m.glass, cellW, roomH, 0.05, CELL_X + cellW / 2, G + roomH / 2, CELL_Z); put(m.glass, 0.05, roomH, cellD, CELL_X, G + roomH / 2, CELL_Z - cellD / 2);
  solid(CELL_X + cellW / 2, CELL_Z, cellW, 0.14, F2 - 0.4); solid(CELL_X, CELL_Z - cellD / 2, 0.14, cellD, F2 - 0.4);
  for (const y of [G + 0.04, G + roomH - 0.04]) { put(m.steel, cellW, 0.08, 0.1, CELL_X + cellW / 2, y, CELL_Z); put(m.steel, 0.1, 0.08, cellD, CELL_X, y, CELL_Z - cellD / 2); }
  for (const lx of [CELL_X, CELL_X + cellW / 2, W / 2 - 0.26]) put(m.steel, 0.1, roomH, 0.1, lx, G + roomH / 2, CELL_Z);
  put(m.steel, 0.1, roomH, 0.1, CELL_X, G + roomH / 2, -fz + 0.28);
  put(m.dark, 0.2, 0.3, 0.06, CELL_X + cellW / 2 + 0.25, G + 1.3, CELL_Z + 0.06); put(m.red, 0.05, 0.05, 0.02, CELL_X + cellW / 2 + 0.25, G + 1.4, CELL_Z + 0.1); // the lock
  put(sign('SPECIMEN 7', 'DO NOT TAP THE GLASS', '#1f2123', '#8dffb0', 512, 160), 1.5, 0.46, 0.03, CELL_X + 1.1, G + roomH - 0.4, CELL_Z + 0.05);
  put(plain(0xdfe4dc, 0.8), 1.7, 0.35, 0.7, W / 2 - 1.2, G + 0.175, -fz + 0.7);                                         // a bunk, too big for it
  put(m.steel, 0.3, 0.3, 0.3, CELL_X + 0.6, G + 0.15, -fz + 0.6);                                                       // and a bowl
  put(m.wood, 1.6, 0.06, 0.7, -1.4, G + 0.78, 2.4); for (const [lx, lz] of [[-2.1, 2.1], [-0.7, 2.1], [-2.1, 2.7], [-0.7, 2.7]]) put(m.steel, 0.05, 0.75, 0.05, lx, G + 0.375, lz); // a desk for whoever watches it
  solid(-1.4, 2.4, 1.6, 0.7, G + 0.85);
  put(m.dark, 0.55, 0.4, 0.05, -1.4, G + 1.05, 2.65); put(m.screen, 0.49, 0.34, 0.01, -1.4, G + 1.05, 2.62);
  for (let i = 0; i < 3; i++) put(m.steel, 0.5, 1.5, 0.5, 3.9, G + 0.75, 1.2 + i * 0.6);                                // cabinets of instruments
  solid(3.9, 1.8, 0.5, 1.8, G + 1.6);
  const alien = makeAlien();
  const alienHome = new THREE.Vector3(CELL_X + cellW / 2 + 0.3, G, CELL_Z - cellD / 2 - 0.2);
  alien.group.position.copy(alienHome);
  lab.add(alien.group);

  addInterior(x - W / 2 + 0.2, x + W / 2 - 0.2, z - fz + 0.2, z + fz - 0.2, H - 0.08, F2);
  addInterior(x - W / 2 + 0.2, x + W / 2 - 0.2, z - fz + 0.2, z + fz - 0.2, F2 - 0.27);

  let opened = 0, isOpen = false, blink = 2, near = 0;
  let hunting = 0, huntOver = 0, slide = 0, onCatch = null; // hunting: 0 in its cell, 1 out and after him, 2 it has him
  const toward = new THREE.Vector3();
  return {
    code: CODE,
    keeper: { x: x + 1.6, z: z + COUNTER_Z - 1.3, y: F2, facing: 0, woman: false, special: true, dye: 'army', labDesk: true, name: 'Sergeant Voss', say: 'Identify yourself.' },
    desk: { x: x + 1.6, z: z + COUNTER_Z + 1.4, y: F2 },
    inside: (position) => Math.abs(position.x - x) < W / 2 && Math.abs(position.z - z) < fz && position.y < H,
    lock: { x: x + CELL_X + cellW / 2 + 0.25, z: z + CELL_Z + 0.5 },
    loose: () => hunting > 0,
    // Somebody has opened the cell. The glass slides back, and it comes out a great deal faster than it went in.
    release(caught) { if (hunting) return; hunting = 1; onCatch = caught; },
    open() { isOpen = true; gateBlock.height = 0; gateBlock.base = 0; gateLamp.material = m.green; },
    update(dt, playerPosition) {
      // The gate swings back against the wall.
      opened += ((isOpen ? 1 : 0) - opened) * Math.min(1, 3 * dt);
      gate.rotation.y = -opened * 1.5;
      gate.position.x = stairX - opened * 0.55; gate.position.z = STAIR_HEAD + 0.04 + opened * 0.6;
      // The thing in the cell. It watches whoever is in the room, breathing slowly; and when somebody comes up to the
      // glass, it comes up to the glass too, and puts a hand on it.
      const now = performance.now() * 0.001, a = alien, below = playerPosition.y < F2 - 0.6 && Math.abs(playerPosition.x - x) < W / 2 && Math.abs(playerPosition.z - z) < fz;
      toward.set(playerPosition.x - x - a.group.position.x, 0, playerPosition.z - z - a.group.position.z);
      const far = toward.length() || 1;
      slide += ((hunting ? 1 : 0) - slide) * Math.min(1, 5 * dt);
      frontGlass.position.x = CELL_X + cellW / 2 - slide * 1.8;
      if (hunting) {
        if (hunting === 1) {
          const step = Math.min(far, 7.5 * dt);
          a.group.position.x += toward.x / far * step; a.group.position.z += toward.z / far * step;
          a.group.position.y += (playerPosition.y - a.group.position.y) * Math.min(1, 6 * dt);
          a.group.rotation.y = Math.atan2(toward.x, toward.z);
          a.neck.rotation.y = 0; a.head.rotation.x = -0.95; a.jaw.rotation.x = 0.8;
          for (const arm of a.arms) { arm.upper.rotation.x = -0.5 + Math.sin(now * 17 + arm.side * 1.5) * 0.7; arm.fore.rotation.x = 0.9; }
          if (far < 1.0 && Math.abs(playerPosition.y - a.group.position.y) < 1.2) { hunting = 2; huntOver = 4; onCatch?.(); }
        } else {
          // It has him down: over him, head going from side to side, jaws working.
          if (far > 0.55) { a.group.position.x += toward.x / far * Math.min(far - 0.5, 4 * dt); a.group.position.z += toward.z / far * Math.min(far - 0.5, 4 * dt); }
          a.group.rotation.y = Math.atan2(toward.x, toward.z);
          a.neck.rotation.y = Math.sin(now * 23) * 0.55; a.head.rotation.x = -0.35; a.jaw.rotation.x = 0.35 + Math.abs(Math.sin(now * 15)) * 0.5;
          for (const arm of a.arms) { arm.upper.rotation.x = -0.9 + Math.sin(now * 19 + arm.side) * 0.35; arm.fore.rotation.x = 0.7; }
          if ((huntOver -= dt) <= 0) { hunting = 0; a.group.position.copy(alienHome); }
        } // (and afterwards it is back behind the glass, as if nothing had happened)
        return;
      }
      near += ((below && far < 4.2 ? 1 : 0) - near) * Math.min(1, 1.5 * dt);
      a.group.position.z = alienHome.z + near * (CELL_Z - 1.15 - alienHome.z);
      a.group.position.y = alienHome.y + Math.sin(now * 1.1) * 0.006;
      const want = below ? Math.atan2(toward.x, toward.z) : 0.4 + Math.sin(now * 0.23) * 0.8;
      let turn = want - a.group.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      a.group.rotation.y += turn * Math.min(1, 1.6 * dt);
      a.neck.rotation.y = Math.max(-0.9, Math.min(0.9, turn * 0.8));
      a.head.rotation.z = Math.sin(now * 0.37) * 0.12 * (below ? 1 : 0.3);                                               // its head tips to one side, like a bird's
      a.head.rotation.x = -0.75 + 0.18 - 0.2 * near;                                                                            // (hunched; it lifts its head as he comes)
      a.jaw.rotation.x = 0.08 + near * (0.55 + Math.sin(now * 7) * 0.05);                                                // and the jaw drops open
      if ((blink -= dt) < 0) blink = 3 + Math.random() * 5;
      for (const lid of a.lids) lid.visible = blink < 0.14;
      for (const arm of a.arms) { const lift = arm.side > 0 ? near : 0; /* one front claw comes up and scrapes at the glass */ arm.upper.rotation.x = -0.5 - 0.95 * lift + Math.sin(now * 0.9 + arm.side) * 0.03 + (lift > 0.5 ? Math.sin(now * 5) * 0.12 : 0); arm.fore.rotation.x = 0.9 - 0.65 * lift; }
    },
  };
}
