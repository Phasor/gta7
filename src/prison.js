// Miami State Prison, behind the police station on Brew St. A low, windowless concrete block, half sunk into the
// ground like a bunker (five cells, a day room and a canteen under strip lights), and out the back an exercise yard
// open to the sky, shut in by high walls and wire.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior } from './world.js';
import { clearings } from './grass.js';
import { block } from './house.js';
import { label } from './store.js';

const SLAB = 0.15, H = 3.1;
export const PRISON_PLAN = { west: 604, east: 644, north: -92, south: -104, yardSouth: -128, cellBack: -92.3, bars: -96.5, canteenWest: 627, hall: -99.5, yardDoor: 612 };

export function createPrison(scene) {
  const P = PRISON_PLAN, flat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const concrete = flat(0x8d8f8c), dark = flat(0x5d605f), floor = flat(0x6a6d6c, 0.8), steel = flat(0x9aa0a4, 0.4, { metalness: 0.7 }), paintGreen = flat(0x5f7a6a), wood = flat(0x6b4a30, 0.7);
  const wall = (x0, x1, z0, z1, tall = H, base = SLAB, material = concrete) => { block(scene, material, Math.abs(x1 - x0), tall, Math.abs(z1 - z0), (x0 + x1) / 2, base + tall / 2, (z0 + z1) / 2); addObstacle(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), base + tall + 2); };
  const cx = (P.west + P.east) / 2;
  clearings[43].set(P.west - 1.5, P.yardSouth - 1.5, P.east + 1.5, P.north + 4);

  // --- The block ---
  block(scene, floor, P.east - P.west, SLAB, P.north - P.south, cx, SLAB / 2, (P.north + P.south) / 2).castShadow = false;
  addFloor(P.west, P.east, P.south, P.north, SLAB);
  addInterior(P.west + 0.3, P.east - 0.3, P.south + 0.3, P.north - 0.3, SLAB + H, 0);
  block(scene, dark, P.east - P.west + 0.6, 0.35, P.north - P.south + 0.6, cx, SLAB + H + 0.17, (P.north + P.south) / 2);        // the roof: one flat slab
  wall(P.west, P.east, P.north, P.north - 0.3);                                                                               // front (the way in is a steel door that stays shut)
  wall(P.west, P.west + 0.3, P.north, P.south);
  wall(P.east - 0.3, P.east, P.north, P.south);
  wall(P.west, P.yardDoor - 0.8, P.south + 0.3, P.south);                                                                     // back wall, with the doorway out to the yard
  wall(P.yardDoor + 0.8, P.east, P.south + 0.3, P.south);
  block(scene, concrete, 1.6, H - 2.2, 0.3, P.yardDoor, SLAB + 2.2 + (H - 2.2) / 2, P.south + 0.15);
  block(scene, steel, 1.5, 2.3, 0.08, 640, SLAB + 1.15, P.north + 0.03);                                                      // the front door, from outside
  block(scene, new THREE.MeshBasicMaterial({ map: label('MIAMI STATE PRISON', 'DEPARTMENT OF CORRECTIONS', '#22262b', '#e8e6de', 1024, 200) }), 9, 1.3, 0.1, cx, SLAB + H - 0.9, P.north + 0.08);
  for (let x = P.west + 3; x < P.east; x += 6) block(scene, dark, 0.5, H + 0.3, 0.4, x, SLAB + (H + 0.3) / 2, P.north + 0.18);   // buttresses along the front
  // Strip lights down the day room and the canteen (they go out at night).
  const tube = new THREE.MeshBasicMaterial({ color: 0xf2f6ff });
  for (let x = P.west + 4; x < P.east - 1; x += 6) block(scene, tube, 2.4, 0.06, 0.25, x, SLAB + H - 0.05, P.hall);
  for (const z of [-94.5, -101.5]) block(scene, tube, 0.25, 0.06, 2.4, 635.5, SLAB + H - 0.05, z);
  for (let x = P.west + 2; x < P.east; x += 5) { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 8), steel); pipe.rotation.z = Math.PI / 2; pipe.position.set(x + 0.5, SLAB + H - 0.3, P.south + 0.9); scene.add(pipe); } // pipes along the back wall

  // --- Five cells along the front wall: bars across, a bunk, a toilet and a shelf in each ---
  const cells = [], bars = [];
  for (let i = 0; i < 5; i++) {
    const x0 = P.west + 0.3 + i * 4.3, x1 = x0 + 4.3, mid = (x0 + x1) / 2;
    wall(x1 - 0.1, x1 + 0.1, P.cellBack, P.bars);                                                                             // the wall between this cell and the next
    for (const [from, to] of [[x0, mid - 0.65], [mid + 0.65, x1 - 0.1]]) { for (let bx = from + 0.12; bx < to; bx += 0.17) bars.push([bx, P.bars]); addObstacle(from, to, P.bars - 0.08, P.bars + 0.08, SLAB + H + 1); block(scene, steel, to - from, 0.07, 0.07, (from + to) / 2, SLAB + 2.25, P.bars); }
    block(scene, steel, 4.2, 0.09, 0.09, mid, SLAB + H - 0.25, P.bars);
    block(scene, steel, 0.9, 0.07, 1.95, x0 + 0.65, SLAB + 0.45, P.cellBack - 1.1);                                           // bunk
    block(scene, flat(0x8a9aa0, 1), 0.85, 0.1, 1.9, x0 + 0.65, SLAB + 0.54, P.cellBack - 1.1);
    block(scene, flat(0xe8e6de, 0.4), 0.42, 0.4, 0.5, x1 - 0.55, SLAB + 0.2, P.cellBack - 0.45);                              // toilet
    block(scene, steel, 0.6, 0.04, 0.25, x1 - 0.5, SLAB + 1.4, P.cellBack - 0.2);
    block(scene, new THREE.MeshBasicMaterial({ map: label(`CELL ${i + 1}`, null, '#22262b', '#e8e6de', 256, 96) }), 0.9, 0.32, 0.04, mid, SLAB + H - 0.5, P.bars - 0.1);
    // The cell door: a barred panel that slides across the gap at night.
    const door = new THREE.Group();
    for (let k = 0; k < 8; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), steel); bar.position.set(-0.6 + k * 0.17, 1.1, 0); door.add(bar); }
    for (const y of [0.1, 1.1, 2.15]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.06), steel); rail.position.y = y; door.add(rail); }
    door.position.set(mid + 1.3, SLAB, P.bars - 0.06);
    scene.add(door);
    const lock = addObstacle(mid - 0.66, mid + 0.66, P.bars - 0.08, P.bars + 0.08, 0);                                        // (only solid while it is shut)
    cells.push({ x: mid, z: P.cellBack - 2.2, doorX: mid, door, lock, shut: 0 });
  }
  const barMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, H - 0.2, 6), steel, bars.length), at = new THREE.Matrix4();
  bars.forEach(([bx, bz], n) => barMesh.setMatrixAt(n, at.makeTranslation(bx, SLAB + (H - 0.2) / 2, bz)));
  scene.add(barMesh);

  // --- The day room: benches against the back wall, and a notice board ---
  for (const x of [607.5, 617, 622]) { block(scene, wood, 2.4, 0.08, 0.45, x, SLAB + 0.46, P.south + 0.75); for (const end of [-1, 1]) block(scene, steel, 0.06, 0.45, 0.4, x + end * 1.05, SLAB + 0.23, P.south + 0.75); }
  block(scene, new THREE.MeshBasicMaterial({ map: label('RULES', 'BELLS: YARD · CANTEEN · LIGHTS OUT · WAKE UP', '#e8e6de', '#22262b', 512, 160) }), 2.2, 0.7, 0.04, 620, SLAB + 1.8, P.south + 0.34);

  // --- The canteen, at the east end: a serving hatch, and two long tables with benches ---
  wall(P.canteenWest - 0.1, P.canteenWest + 0.1, P.north - 0.3, -97.5);
  wall(P.canteenWest - 0.1, P.canteenWest + 0.1, -101.5, P.south + 0.3);
  block(scene, concrete, 0.2, H - 2.3, 4, P.canteenWest, SLAB + 2.3 + (H - 2.3) / 2, -99.5);
  block(scene, new THREE.MeshBasicMaterial({ map: label('CANTEEN', null, '#22262b', '#e8e6de', 256, 96) }), 0.04, 0.4, 1.4, P.canteenWest - 0.13, SLAB + 2.6, -99.5);
  block(scene, steel, 6, 1.0, 0.7, 636, SLAB + 0.5, -93.6);                                                                   // the counter
  addObstacle(633, 639, -93.95, -93.25, SLAB + 1.2);
  for (let pot = 0; pot < 4; pot++) { const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12), steel); pan.position.set(634 + pot * 1.3, SLAB + 1.12, -93.6); scene.add(pan); }
  block(scene, new THREE.MeshBasicMaterial({ map: label('TODAY: STEW', 'SAME AS YESTERDAY', '#e8e6de', '#22262b', 256, 128) }), 1.4, 0.6, 0.04, 641.5, SLAB + 2.1, P.north - 0.34);
  const seats = [];
  for (const tx of [631.5, 639]) {
    block(scene, paintGreen, 1.0, 0.06, 5.2, tx, SLAB + 0.78, -99.2);
    for (const end of [-2.3, 0, 2.3]) block(scene, steel, 0.08, 0.76, 0.08, tx, SLAB + 0.38, -99.2 + end);
    for (const side of [-1, 1]) { block(scene, wood, 0.36, 0.06, 5.2, tx + side * 0.85, SLAB + 0.46, -99.2); for (let k = 0; k < 4; k++) seats.push({ x: tx + side * 0.85, z: -101.2 + k * 1.3, facing: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
  }

  // --- The yard: concrete, high walls with wire along the top, a painted running line, weights and benches ---
  const yardMid = (P.south + P.yardSouth) / 2, deep = P.south - P.yardSouth, high = 4.6;
  block(scene, flat(0x9a9a94, 1), P.east - P.west, 0.06, deep, cx, 0.03, yardMid).castShadow = false;
  wall(P.west, P.west + 0.4, P.south, P.yardSouth, high, 0);
  wall(P.east - 0.4, P.east, P.south, P.yardSouth, high, 0);
  wall(P.west, P.east, P.yardSouth, P.yardSouth + 0.4, high, 0);
  const wire = flat(0xc9ccd0, 0.3, { metalness: 0.8 });
  for (const [x, z, long, turned] of [[P.west + 0.2, yardMid, deep, true], [P.east - 0.2, yardMid, deep, true], [cx, P.yardSouth + 0.2, P.east - P.west, false]]) {
    for (let k = 0; k < long / 0.7; k++) { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 5, 12), wire); coil.position.set(turned ? x : x - long / 2 + k * 0.7, high + 0.3, turned ? z - long / 2 + k * 0.7 : z); coil.rotation.y = turned ? 0 : Math.PI / 2; scene.add(coil); }
  }
  const line = new THREE.MeshBasicMaterial({ color: 0xe8e6de });
  for (const [w, d, x, z] of [[30, 0.12, cx, P.south - 3], [30, 0.12, cx, P.yardSouth + 3], [0.12, deep - 6, cx - 15, yardMid], [0.12, deep - 6, cx + 15, yardMid]]) block(scene, line, w, 0.012, d, x, 0.067, z).castShadow = false;
  // The weights: a bench with a loaded bar on its rack, and a rack of dumb-bells.
  const iron = flat(0x26282b, 0.5, { metalness: 0.6 }), weights = { x: 636, z: -121 };
  block(scene, flat(0x1b1c1e, 0.8), 0.45, 0.12, 1.5, weights.x, 0.5, weights.z);
  for (const end of [-0.6, 0.6]) block(scene, steel, 0.08, 0.46, 0.08, weights.x, 0.23, weights.z + end);
  for (const side of [-1, 1]) block(scene, steel, 0.07, 1.1, 0.07, weights.x + side * 0.6, 0.55, weights.z - 0.5);
  { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 8), steel); bar.rotation.z = Math.PI / 2; bar.position.set(weights.x, 1.1, weights.z - 0.5); scene.add(bar);
    for (const side of [-1, 1]) for (const out of [0.75, 0.84]) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16), iron); plate.rotation.z = Math.PI / 2; plate.position.set(weights.x + side * out, 1.1, weights.z - 0.5); scene.add(plate); } }
  block(scene, steel, 1.6, 0.5, 0.4, weights.x + 3, 0.25, weights.z);
  for (let k = 0; k < 4; k++) for (const end of [-1, 1]) { const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), iron); bell.rotation.z = Math.PI / 2; bell.position.set(weights.x + 2.45 + k * 0.37 + end * 0.08, 0.6, weights.z); scene.add(bell); }
  addObstacle(weights.x - 0.3, weights.x + 0.3, weights.z - 0.8, weights.z + 0.8, 0.7);
  for (const x of [610, 620]) { block(scene, wood, 2.6, 0.08, 0.5, x, 0.46, P.yardSouth + 1.0); for (const end of [-1, 1]) block(scene, steel, 0.06, 0.45, 0.45, x + end * 1.1, 0.23, P.yardSouth + 1.0); }
  // A watch tower outside the far corner.
  block(scene, dark, 0.3, 7, 0.3, P.east + 1.4, 3.5, P.yardSouth - 1.4);
  block(scene, concrete, 2.6, 0.2, 2.6, P.east + 1.4, 7.1, P.yardSouth - 1.4);
  block(scene, flat(0x24343c, 0.2, { transparent: true, opacity: 0.5 }), 2.4, 1.2, 2.4, P.east + 1.4, 7.9, P.yardSouth - 1.4);
  block(scene, dark, 3.0, 0.2, 3.0, P.east + 1.4, 8.6, P.yardSouth - 1.4);
  addObstacle(P.east + 1.2, P.east + 1.6, P.yardSouth - 1.6, P.yardSouth - 1.2, 7);

  return {
    cells, seats, weights, tube,
    counter: { x: 636, z: -95.0 },
    cook: { x: 636, z: -92.95, facing: Math.PI, special: true, name: 'Cook', dye: 'doctor', say: 'Stew. Press E. Do not ask what is in it.' },
    guard: { x: 625.3, z: -103.0, facing: 0, uniform: true, name: 'Officer Grady', say: 'Keep it moving. Bells mean what they say.' },
    cell: new THREE.Vector3(cells[2].x, SLAB, cells[2].z),
    release: new THREE.Vector3(640, 0, P.north + 2.6),
    posts: [],
  };
}
// Each frame: the cell doors slide shut or open.
export function updatePrison(prison, dt, locked, dark = locked) {
  for (const cell of prison.cells) {
    cell.shut += ((locked ? 1 : 0) - cell.shut) * Math.min(1, 3 * dt);
    cell.door.position.x = cell.doorX + 1.3 * (1 - cell.shut);
    cell.lock.height = cell.shut > 0.5 ? SLAB + H + 1 : 0;
  }
  prison.tube.color.setHex(dark ? 0x20242c : 0xf2f6ff);
}
