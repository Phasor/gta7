// The skate park, on the plaza between Miramar Suites and the basketball court: a half pipe, a kicker ramp, a
// grind rail and a low box, with three skaters who are always there. Boards lie about for anybody to ride.
import * as THREE from 'three';
import { addTerrain, addFloor } from './world.js';
import { block } from './house.js';
import { label } from './store.js';

const GROUND = 0.07;                      // the park's concrete, a shade above the plaza
const FLAT = 1.5, R = 2.6, TOP = 2.0;     // the half pipe, seen end-on: half its flat bottom, the radius of its curve, the height of its decks
const CURVE = Math.sqrt(R * R - (R - TOP) * (R - TOP)), DECK = 1.3, WIDE = 7;
// How high the pipe stands, this far from its middle (undefined beyond its decks).
function pipeHeight(across) {
  const a = Math.abs(across);
  if (a <= FLAT) return 0;
  if (a <= FLAT + CURVE) return R - Math.sqrt(R * R - (a - FLAT) * (a - FLAT));
  return a <= FLAT + CURVE + DECK ? TOP : undefined;
}

// A skateboard. Its nose is toward +Z.
export function buildBoard(colour) {
  const group = new THREE.Group(), flat = (color, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  group.rotation.order = 'YXZ';
  const add = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.21, 0.018, 0.56), flat(0x1b1c1e, 0.95), 0, 0.105, 0);                          // the deck: black grip tape on top
  add(new THREE.BoxGeometry(0.2, 0.012, 0.55), flat(colour, 0.5), 0, 0.092, 0);                              // ...and its painted underside
  for (const end of [-1, 1]) { const tail = add(new THREE.BoxGeometry(0.21, 0.018, 0.15), flat(0x1b1c1e, 0.95), 0, 0.122, end * 0.345); tail.rotation.x = -end * 0.32; } // the nose and tail, kicked up
  const spinners = [];
  for (const end of [-1, 1]) {
    add(new THREE.BoxGeometry(0.16, 0.03, 0.05), flat(0xc9ccd0, 0.3, 0.8), 0, 0.072, end * 0.2);              // the trucks
    for (const side of [-1, 1]) { const wheel = add(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 12), flat(0xf2e9c8, 0.5), side * 0.1, 0.03, end * 0.2); wheel.rotation.z = Math.PI / 2; spinners.push(wheel); }
  }
  return { group, spinners, steerers: [] };
}

export function createSkatePark(scene, cx, cz) {
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const concrete = plain(0xb9b6ae, 0.75), ply = plain(0xb88a52, 0.7), steel = plain(0xc9ccd0, 0.25, { metalness: 0.9 }), paint = plain(0x1f9ab0, 0.7);
  const slab = block(scene, concrete, 20, 0.04, 26, cx, GROUND - 0.02, cz);
  slab.castShadow = false;
  for (const [w, d, x, z] of [[20, 0.25, 0, -13], [20, 0.25, 0, 13], [0.25, 26, -10, 0], [0.25, 26, 10, 0]]) block(scene, paint, w, 0.012, d, cx + x, GROUND + 0.006, cz + z).castShadow = false; // a painted line round the edge
  // --- The half pipe: a U of plywood on a timber frame, steel coping along both lips, a deck and a rail at each end ---
  const px = cx, pz = cz - 6, reach = FLAT + CURVE + DECK, outline = new THREE.Shape();
  outline.moveTo(-reach, 0);
  outline.lineTo(-reach, TOP);
  for (let step = 0; step <= 40; step++) { const across = -(FLAT + CURVE) + step / 40 * 2 * (FLAT + CURVE); outline.lineTo(across, pipeHeight(across) + 0.02); }
  outline.lineTo(reach, TOP);
  outline.lineTo(reach, 0);
  const pipe = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: WIDE, bevelEnabled: false, curveSegments: 1 }), ply);
  pipe.position.set(px, GROUND, pz - WIDE / 2);
  pipe.castShadow = true; pipe.receiveShadow = true;
  pipe.userData.noSolid = true;                                               // (it is for riding up, not for bumping into)
  scene.add(pipe);
  for (const side of [-1, 1]) {
    const coping = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, WIDE, 10), steel); coping.rotation.x = Math.PI / 2; coping.position.set(px + side * (FLAT + CURVE), GROUND + TOP + 0.02, pz); coping.userData.noSolid = true; scene.add(coping);
    block(scene, steel, 0.05, 0.05, WIDE, px + side * (reach - 0.05), GROUND + TOP + 1.0, pz).userData.noSolid = true;      // the rail along the back of the deck
    for (let post = -3; post <= 3; post += 2) block(scene, steel, 0.05, 1.0, 0.05, px + side * (reach - 0.05), GROUND + TOP + 0.5, pz + post * 1.1).userData.noSolid = true;
    block(scene, plain(0x1b1c1e, 0.9), 0.02, TOP - 0.1, WIDE - 0.2, px + side * (reach + 0.005), GROUND + TOP / 2, pz).userData.noSolid = true;
  }
  block(scene, new THREE.MeshBasicMaterial({ map: label('SKATE PARK', 'RIDE AT YOUR OWN RISK', '#1b1c1e', '#f2c21e', 512, 128) }), 0.04, 0.8, 3.2, px + reach + 0.03, GROUND + 1.15, pz).userData.noSolid = true;
  // --- A kicker (a short ramp to jump off), a grind rail, and a low box ---
  const kick = { x: cx - 5.5, z: cz + 4.5, wide: 2.4, long: 2.6, tall: 0.75 }, box = { x: cx, z: cz + 9.3, w: 3.2, d: 1.5, tall: 0.36 };
  const wedge = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(kick.long, 0), new THREE.Vector2(kick.long, kick.tall)]);
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: kick.wide, bevelEnabled: false }), ply);
  ramp.rotation.y = -Math.PI / 2;                                             // (its slope climbs toward +Z)
  ramp.position.set(kick.x + kick.wide / 2, GROUND, kick.z - kick.long / 2);
  ramp.castShadow = true; ramp.userData.noSolid = true;
  scene.add(ramp);
  block(scene, steel, 0.06, 0.06, 5, cx + 5, GROUND + 0.42, cz + 5).userData.noSolid = true;
  for (const end of [-2.2, 0, 2.2]) block(scene, steel, 0.06, 0.4, 0.06, cx + 5, GROUND + 0.2, cz + 5 + end).userData.noSolid = true;
  block(scene, concrete, box.w, box.tall, box.d, box.x, GROUND + box.tall / 2, box.z).userData.noSolid = true;
  for (const side of [-1, 1]) block(scene, steel, box.w, 0.04, 0.04, box.x, GROUND + box.tall + 0.005, box.z + side * (box.d / 2 - 0.02)).userData.noSolid = true;
  addFloor(box.x - box.w / 2, box.x + box.w / 2, box.z - box.d / 2, box.z + box.d / 2, GROUND + box.tall);
  // The ground here rises and falls: the curve of the pipe, its decks, and the slope of the kicker.
  const height = (x, z) => {
    if (Math.abs(z - pz) < WIDE / 2) { const h = pipeHeight(x - px); if (h !== undefined) return GROUND + h; }
    if (Math.abs(x - kick.x) < kick.wide / 2 && z > kick.z - kick.long / 2 && z < kick.z + kick.long / 2) return GROUND + (z - (kick.z - kick.long / 2)) / kick.long * kick.tall;
    return -Infinity;
  };
  addTerrain(height);

  // --- The regulars: two working the pipe from side to side, one doing laps of the park ---
  const skaters = [
    { pipe: true, lane: -1.8, swing: FLAT + CURVE * 0.86, beat: 1.42, phase: 0, colour: 0xc8281e, board: 0x3fe0d8 },
    { pipe: true, lane: 1.6, swing: FLAT + CURVE * 0.7, beat: 1.55, phase: 2.1, colour: 0x2a5fb0, board: 0xf2c21e },
    { pipe: false, phase: 0, speed: 4.6, colour: 0x2a9a4a, board: 0xff8a1e },
  ];
  for (const skater of skaters) { skater.ride = buildBoard(skater.board); skater.ride.group.visible = false; scene.add(skater.ride.group); }
  let clock = 0;
  const update = (dt, makeStander) => {
    clock += dt;
    for (const skater of skaters) {
      const board = skater.ride.group;
      if (!skater.figure && makeStander) { skater.figure = makeStander(skater.colour); skater.figure.position.set(0, 0.11, 0); skater.figure.rotation.y = 1.25; board.add(skater.figure); board.visible = true; } // side-on, the way a skater stands
      if (!skater.figure) continue;
      if (skater.pipe) { // from one wall to the other and back, like a pendulum: fast across the bottom, hanging for a moment at the top of each side
        const angle = clock * skater.beat + skater.phase, across = Math.sin(angle) * skater.swing, a = Math.abs(across);
        const rise = a <= FLAT ? 0 : (a - FLAT) / Math.sqrt(Math.max(0.01, R * R - (a - FLAT) * (a - FLAT))) * Math.sign(across);
        board.position.set(px + across, GROUND + pipeHeight(across) + 0.02, pz + skater.lane);
        board.rotation.set(-Math.atan(rise), Math.PI / 2, 0);
        skater.figure.rotation.z = Math.cos(angle) * 0.12;                    // leaning into it
        for (const wheel of skater.ride.spinners) wheel.rotation.x += Math.cos(angle) * skater.swing * skater.beat * dt / 0.03;
      } else { // laps round the bottom half of the park, popping the board into the air now and then
        skater.phase += skater.speed * dt / 6;
        const x = cx + Math.cos(skater.phase) * 7.4, z = cz + 5.6 + Math.sin(skater.phase) * 5.2;
        const hop = Math.max(0, Math.sin(skater.phase * 2.5)) ** 8 * 0.55;
        board.position.set(x, Math.max(GROUND, height(x, z)) + hop, z);
        board.rotation.set(hop > 0.02 ? -0.25 : 0, Math.atan2(-Math.sin(skater.phase) * 7.4, Math.cos(skater.phase) * 5.2), 0);
        for (const wheel of skater.ride.spinners) wheel.rotation.x += skater.speed * dt / 0.03;
      }
    }
  };
  return { update, height, boards: [[cx - 8.2, cz + 1.2, 0xd9281e], [cx - 7.4, cz + 2.0, 0x8a4fd0], [cx + 8.3, cz - 0.5, 0x3fa8ff], [cx + 7.2, cz + 11, 0xf4f0e6]], ground: GROUND };
}
