// The Bahamas: four small, flat, sandy cays on a wide bank of clear shallow water, south-east of Miami.
// On the big one, Gator Cay: a sand airstrip with a ticket hut, an open beach bar, a row of painted beach
// huts you can walk into, sun loungers, and a wooden pier with the Lucky Gator casino boat tied up at
// the end of it. A sandbar you can wade along joins it to Conch Cay, where an old wreck lies on the beach.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior, addTerrain, sea } from './world.js';
import { daylight } from './grass.js';
import { block, canvasTexture, speckle, makeMaterials, addPalm } from './house.js';
import { label } from './store.js';

const BX = 2050, BZ = 820, KEY = 0.68;         // the middle of the big cay, and how high its sand stands
// Each cay: where it is (from the middle of the big one), how far it runs east-west and north-south, and a wobble to its shore.
const CAYS = [
  { x: 0, z: 0, rx: 125, rz: 56, p: 0.7 },      // Gator Cay
  { x: -45, z: 150, rx: 46, rz: 32, p: 2.1 },   // Conch Cay
  { x: 150, z: 118, rx: 17, rz: 14, p: 4.0 },   // a sandbar with three palms
  { x: 175, z: -105, rx: 38, rz: 26, p: 5.3 },  // Beacon Cay
];
const BANK = { x: 40, z: 20, rx: 290, rz: 240 }; // the shallow bank they all stand on
const BAR = { x0: -52, x1: -38, z0: 44, z1: 126 }; // the sandbar between the two biggest
const edge = (cay, angle) => 1 + 0.09 * Math.sin(3 * angle + cay.p) + 0.05 * Math.sin(5 * angle + 2 * cay.p);
const mean = (cay) => (cay.rx + cay.rz) / 2;
const inCay = (cay, x, z, grow) => { const dx = (x - cay.x) / cay.rx, dz = (z - cay.z) / cay.rz; return Math.hypot(dx, dz) < edge(cay, Math.atan2(dz, dx)) * (1 + grow / mean(cay)); };
// Is this spot (measured from the middle of the big cay) on dry sand? grow: so many metres further out (or, if less than 0, in).
const onLand = (x, z, grow = 0) => CAYS.some((cay) => inCay(cay, x, z, grow));
const shorePoint = (cay, angle, grow) => { const f = edge(cay, angle) * (1 + grow / mean(cay)); return [cay.x + cay.rx * f * Math.cos(angle), cay.z + cay.rz * f * Math.sin(angle)]; };
export const onBahamas = (x, z) => Math.abs(x - BX) < 340 && Math.abs(z - BZ) < 300 && onLand(x - BX, z - BZ);

export function createBahamas(scene) {
  const kit = makeMaterials();
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const sign = (text, small, background, ink, w = 512, h = 128) => new THREE.MeshBasicMaterial({ map: label(text, small, background, ink, w, h) });
  const put = (material, w, h, d, x, y, z) => block(scene, material, w, h, d, BX + x, KEY + y, BZ + z);
  const solid = (x, z, w, d, height, base) => addObstacle(BX + x - w / 2, BX + x + w / 2, BZ + z - d / 2, BZ + z + d / 2, KEY + height, base === undefined ? -Infinity : KEY + base);
  const flat = (material, w, d, x, z, y = 0.02) => { put(material, w, 0.03, d, x, y, z).castShadow = false; };
  const white = plain(0xf7f4ea, 0.8), wood = plain(0x8a6a44, 0.8), oldWood = plain(0x5e4630, 0.9), thatchStraw = plain(0xc9a85a, 1), steel = plain(0x8f9396, 0.4, { metalness: 0.6 }), dark = plain(0x1c1d1f, 0.6);
  const at = (x, z, extra = {}) => ({ x: BX + x, z: BZ + z, ...extra });

  // --- The cays themselves: pale sand, sloping down into the water all round ---
  const sandMap = canvasTexture(128, (ctx, s) => { ctx.fillStyle = '#f4e8c8'; ctx.fillRect(0, 0, s, s); speckle(ctx, s, 5000, 0.07); }, 0.14, 0.14);
  const sand = new THREE.MeshStandardMaterial({ roughness: 1, map: sandMap });
  const STEPS = 72;
  for (const cay of CAYS) {
    const outline = new THREE.Shape();
    outline.setFromPoints(Array.from({ length: STEPS }, (_, i) => { const [x, z] = shorePoint(cay, i / STEPS * Math.PI * 2, -0.5); return new THREE.Vector2(x, z); }));
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: 6, bevelEnabled: false });
    geometry.rotateX(Math.PI / 2);
    const slab = new THREE.Mesh(geometry, sand);
    slab.position.set(BX, KEY, BZ);
    slab.receiveShadow = true;
    scene.add(slab);
  }
  // A band going round every cay, made of rings at different distances from the shore.
  const band = (levels, material, order) => {
    const spots = [], tones = [], looks = [], faces = [];
    let start = 0;
    for (const cay of CAYS) {
      for (let i = 0; i <= STEPS; i++) for (const [grow, y, r, g, b, a] of levels) {
        const [x, z] = shorePoint(cay, i / STEPS * Math.PI * 2, grow);
        spots.push(BX + x, y, BZ + z); tones.push(r, g, b, a); looks.push(x, z);
      }
      const n = levels.length;
      for (let i = 0; i < STEPS; i++) for (let k = 0; k < n - 1; k++) { const p = start + i * n + k, q = p + n; faces.push(p, p + 1, q, q, p + 1, q + 1); }
      start += (STEPS + 1) * n;
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 4));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(looks, 2));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, material);
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  // The beach: dry at the top, dark and wet at the water's edge, and on down under the water.
  band([[-0.6, KEY + 0.004, 1, 1, 1, 1], [1.2, 0.36, 0.9, 0.86, 0.74, 1], [2.6, 0.1, 0.7, 0.64, 0.5, 1], [8, -0.7, 0.82, 0.8, 0.62, 1]],
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: sandMap, side: THREE.DoubleSide }), 0);
  addTerrain((x, z) => (onBahamas(x, z) ? KEY : -Infinity));
  // Dry sand, a strip to wade through round each cay (and along the sandbar), and water to swim in all over the bank.
  const onBar = (x, z, margin = 0) => x > BAR.x0 - margin && x < BAR.x1 + margin && z > BAR.z0 && z < BAR.z1;
  sea.lands.push((x, z) => {
    const lx = x - BX, lz = z - BZ;
    if (Math.hypot((lx - BANK.x) / BANK.rx, (lz - BANK.z) / BANK.rz) > 1) return undefined;
    if (onLand(lx, lz)) return 0;
    if (onLand(lx, lz, 5) || onBar(lx, lz)) return 0.5;
    return 1.5;
  });
  // The colour of the water: turquoise over the whole bank, and paler still in the shallows.
  {
    const look = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const spots = [], tones = [], faces = [], AROUND = 64, rings = [[0, 0.2, 0.82, 0.8, 0.44], [0.55, 0.2, 0.8, 0.8, 0.42], [0.84, 0.14, 0.68, 0.78, 0.32], [1, 0.1, 0.6, 0.72, 0]];
    for (let i = 0; i <= AROUND; i++) for (const [far, r, g, b, a] of rings) {
      const angle = i / AROUND * Math.PI * 2;
      spots.push(BX + BANK.x + Math.cos(angle) * BANK.rx * far, 0.2, BZ + BANK.z + Math.sin(angle) * BANK.rz * far); tones.push(r, g, b, a);
    }
    for (let i = 0; i < AROUND; i++) for (let k = 0; k < rings.length - 1; k++) { const p = i * rings.length + k, q = p + rings.length; faces.push(p, p + 1, q, q, p + 1, q + 1); }
    const disc = new THREE.BufferGeometry();
    disc.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    disc.setAttribute('color', new THREE.Float32BufferAttribute(tones, 4));
    disc.setIndex(faces);
    const bank = new THREE.Mesh(disc, look());
    bank.renderOrder = 3;
    scene.add(bank);
    const shallows = band([[0.5, 0.21, 0.78, 0.98, 0.9, 0.5], [6, 0.21, 0.55, 0.95, 0.88, 0.36], [22, 0.21, 0.3, 0.86, 0.82, 0]], look(), 4);
    shallows.receiveShadow = false;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(BAR.x1 - BAR.x0 + 4, BAR.z1 - BAR.z0), new THREE.MeshBasicMaterial({ color: 0xcdf7e6, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(BX + (BAR.x0 + BAR.x1) / 2, 0.22, BZ + (BAR.z0 + BAR.z1) / 2);
    strip.renderOrder = 4;
    scene.add(strip);
    bank.onBeforeRender = () => { const light = 0.2 + 0.8 * daylight.value; bank.material.color.setScalar(light); shallows.material.color.setScalar(light); strip.material.color.setRGB(0.8 * light, 0.97 * light, 0.9 * light); };
    bank.frustumCulled = false;
  }

  // --- Palms, and low green scrub in the middle of the bigger cays ---
  const kept = [[-100, 60, -26, -10], [60, 84, -22, 0], [18, 42, 4, 24], [-96, -16, 14, 30], [40, 50, 36, 60], [-30, 26, 30, 46]]; // clear ground: the airstrip, the hut, the bar, the beach huts, the pier, the loungers
  const clear = (x, z, margin = 2) => !kept.some(([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin);
  const palm = (x, z, tall, lean) => {
    const holder = new THREE.Group();
    holder.position.y = KEY;
    addPalm(holder, kit, BX + x, BZ + z, tall, lean);
    scene.add(holder);
    addObstacle(BX + x - 0.25, BX + x + 0.25, BZ + z - 0.25, BZ + z + 0.25, KEY + tall * 0.5, KEY - 1);
  };
  CAYS.forEach((cay, c) => {
    const count = [26, 12, 3, 9][c];
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.35 * Math.sin(i * 7.3 + c)) / count * Math.PI * 2, [x, z] = shorePoint(cay, angle, c === 2 ? -7 : -6 - (i % 3) * 4);
      if (clear(x, z)) palm(x, z, 6.5 + (i * 5 + c * 3) % 4, (i % 3) - 1);
    }
  });
  {
    const bushes = [];
    for (let tries = 0; tries < 700 && bushes.length < 90; tries++) {
      const cay = CAYS[tries % 4 === 3 ? 3 : tries % 4 === 1 ? 1 : 0], x = cay.x + (Math.random() * 2 - 1) * cay.rx, z = cay.z + (Math.random() * 2 - 1) * cay.rz;
      if (onLand(x, z, -11) && clear(x, z, 3)) bushes.push([x, z, 0.5 + Math.random() * 0.7]);
    }
    const scrub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: 1 }), bushes.length);
    const where = new THREE.Matrix4(), tint = new THREE.Color();
    bushes.forEach(([x, z, size], i) => { scrub.setMatrixAt(i, where.makeScale(size * 1.5, size * 0.75, size * 1.4).setPosition(BX + x, KEY + size * 0.3, BZ + z)); scrub.setColorAt(i, tint.set([0x4f8a3a, 0x3f7a34, 0x6a9a48][i % 3])); });
    scrub.frustumCulled = false;
    scrub.receiveShadow = true;
    scene.add(scrub);
  }

  // --- The airstrip: a strip of rolled, packed sand, with white stones down both sides ---
  flat(plain(0xd6c08c, 1), 150, 11, -20, -18);
  for (let i = 0; i <= 10; i++) for (const side of [-1, 1]) put(white, 0.5, 0.16, 0.5, -95 + i * 15, 0.08, -18 + side * 6);
  { // a windsock
    put(steel, 0.1, 5, 0.1, 58, 2.5, -27);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.7, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xf07a1c, roughness: 0.9, side: THREE.DoubleSide }));
    sock.rotation.z = Math.PI / 2 + 0.25;
    sock.position.set(BX + 58.9, KEY + 4.85, BZ - 27);
    scene.add(sock);
    solid(58, -27, 0.3, 0.3, 5);
  }
  // The ticket hut, at the east end of the strip.
  const hutX = 72, hutZ = -12;
  put(wood, 2.6, 1.05, 0.7, hutX, 0.53, hutZ);
  put(plain(0x14a3a8, 0.5), 2.7, 0.06, 0.8, hutX, 1.09, hutZ);
  for (const [px, pz] of [[-1.5, -1.6], [1.5, -1.6], [-1.5, 0.5], [1.5, 0.5]]) put(wood, 0.14, 2.7, 0.14, hutX + px, 1.35, hutZ + pz);
  {
    const thatch = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.3, 4), thatchStraw);
    thatch.rotation.y = Math.PI / 4;
    thatch.position.set(BX + hutX, KEY + 3.3, BZ + hutZ - 0.55);
    scene.add(thatch);
  }
  put(sign('TICKETS', 'GATOR AIR · THE BAHAMAS', '#14a3a8', '#ffffff', 512, 160), 2.5, 0.75, 0.06, hutX, 2.3, hutZ + 0.56);
  solid(hutX, hutZ, 2.6, 0.7, 1.2);
  put(sign('THE GATOR CAYS', 'WELCOME TO THE BAHAMAS', '#f7f4ea', '#0f6f78', 512, 160), 4.2, 1.3, 0.12, 62, 2.6, 2);
  for (const side of [-1, 1]) put(wood, 0.16, 2.6, 0.16, 62 + side * 1.9, 1.3, 2);
  solid(62, 2, 4.2, 0.3, 3.3);

  // --- The Sandbar: an open beach bar under a thatched roof ---
  const barX = 30, barZ = 14;
  put(wood, 5, 1.05, 0.9, barX, 0.53, barZ);
  put(plain(0x14a3a8, 0.5), 5.1, 0.06, 1.0, barX, 1.09, barZ);
  for (const [px, pz] of [[-2.9, -1.4], [2.9, -1.4], [-2.9, 2.2], [2.9, 2.2]]) put(wood, 0.18, 2.9, 0.18, barX + px, 1.45, barZ + pz);
  {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.9, 4), thatchStraw);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.72;
    roof.position.set(BX + barX, KEY + 3.85, BZ + barZ + 0.4);
    scene.add(roof);
  }
  put(sign('THE SANDBAR', 'COLD DRINKS · CONCH FRITTERS', '#0f6f78', '#ffffff', 512, 128), 3.6, 0.7, 0.06, barX, 2.5, barZ - 1.45);
  put(oldWood, 4.4, 1.6, 0.3, barX, 0.8, barZ + 2.0);                                              // the shelf of bottles behind the barman
  for (let bottle = 0; bottle < 9; bottle++) put(plain([0x2f8f4a, 0xb5651d, 0xf2f0e6, 0x8a3a1c][bottle % 4], 0.2), 0.11, 0.34, 0.11, barX - 1.8 + bottle * 0.45, 1.77, barZ + 2.0);
  for (let stool = 0; stool < 4; stool++) { put(wood, 0.36, 0.06, 0.36, barX - 1.8 + stool * 1.2, 0.74, barZ - 1.0); put(wood, 0.1, 0.72, 0.1, barX - 1.8 + stool * 1.2, 0.36, barZ - 1.0); }
  solid(barX, barZ, 5, 0.9, 1.2);
  solid(barX, barZ + 2.0, 4.4, 0.3, 1.7);

  // --- Beach huts: five of them in a row, each a different colour, with the door open to the sea ---
  const HUTS = [0x2fb5b0, 0xf2c230, 0xf07a3c, 0x8fd0a0, 0x6fb0e6];
  HUTS.forEach((colour, i) => {
    const x = -88 + i * 16, z = 22, w = 4.2, d = 4.2, H = 2.5, doorW = 1.2, paint = plain(colour, 0.85), side = (w - doorW) / 2;
    const wall = (cx, cz, ww, dd, tall = H, lift = 0) => { put(paint, ww, tall, dd, cx, lift + tall / 2, cz); if (!lift) solid(cx, cz, ww, dd, H + 0.5); };
    wall(x, z - d / 2 + 0.08, w, 0.16);
    wall(x - w / 2 + 0.08, z, 0.16, d);
    wall(x + w / 2 - 0.08, z, 0.16, d);
    wall(x - doorW / 2 - side / 2, z + d / 2 - 0.08, side, 0.16);
    wall(x + doorW / 2 + side / 2, z + d / 2 - 0.08, side, 0.16);
    wall(x, z + d / 2 - 0.08, doorW, 0.16, H - 2.1, 2.1);
    for (const end of [-1, 1]) put(white, 0.12, H, 0.12, x + end * (w / 2), H / 2, z + d / 2);     // white corner posts
    put(white, w + 0.1, 0.12, 0.2, x, H - 0.06, z + d / 2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.7, 4), thatchStraw);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(BX + x, KEY + H + 0.85, BZ + z);
    scene.add(roof);
    flat(wood, w - 0.3, d - 0.3, x, z, 0.03);                                                      // a boarded floor
    put(wood, 1.0, 0.3, 2.0, x - 1.3, 0.15, z - 0.8);                                              // a bed...
    put(white, 0.96, 0.16, 1.96, x - 1.3, 0.38, z - 0.8);
    put(plain(HUTS[(i + 2) % 5], 0.9), 0.96, 0.05, 0.9, x - 1.3, 0.48, z - 0.3);                   // ...with a bright blanket
    put(wood, 0.6, 0.55, 0.6, x + 1.4, 0.28, z - 1.4);                                             // and a little table
    solid(x - 1.3, z - 0.8, 1.0, 2.0, 0.6);
    solid(x + 1.4, z - 1.4, 0.6, 0.6, 0.6);
    put(sign(String(i + 1), null, '#f7f4ea', '#0f6f78', 128, 128), 0.34, 0.34, 0.03, x + 1.1, 1.9, z + d / 2 + 0.02);
    addInterior(BX + x - w / 2 + 0.16, BX + x + w / 2 - 0.16, BZ + z - d / 2 + 0.16, BZ + z + d / 2 - 0.16, KEY + H, KEY);
  });
  // Sun loungers and parasols down on the sand, and a hammock slung between two posts.
  [[-22, 38, 0xf2c230], [-10, 39, 0x2fb5b0], [4, 40, 0xf7f4ea], [16, 39, 0xf07a3c]].forEach(([x, z, colour]) => {
    for (const end of [-1, 1]) {
      put(wood, 0.7, 0.26, 1.9, x + end * 1.0, 0.13, z);
      put(white, 0.64, 0.08, 1.3, x + end * 1.0, 0.3, z + 0.28);
      const head = put(white, 0.64, 0.08, 0.66, x + end * 1.0, 0.46, z - 0.72);
      head.rotation.x = 0.6;
      solid(x + end * 1.0, z, 0.7, 1.9, 0.4);
    }
    put(white, 0.07, 2.3, 0.07, x, 1.15, z - 0.3);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.55, 10), plain(colour, 0.9, { side: THREE.DoubleSide }));
    shade.position.set(BX + x, KEY + 2.45, BZ + z - 0.3);
    scene.add(shade);
  });
  {
    const x = 60, z = 30;
    for (const end of [-1, 1]) { put(wood, 0.16, 1.7, 0.16, x + end * 1.7, 0.85, z); solid(x + end * 1.7, z, 0.2, 0.2, 1.7); }
    const sling = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.1, 10, 1, true, Math.PI * 0.5, Math.PI), plain(0xf2e6c0, 1, { side: THREE.DoubleSide }));
    sling.rotation.z = Math.PI / 2;
    sling.position.set(BX + x, KEY + 1.25, BZ + z);
    scene.add(sling);
  }

  // --- The pier, and the Lucky Gator tied up alongside the end of it ---
  const DECK = 0.36, pierX = 45, pierFrom = 44, pierTo = 104;                                      // (the deck's height above the sand)
  put(wood, 3, 0.14, pierTo - pierFrom, pierX, DECK - 0.07, (pierFrom + pierTo) / 2).receiveShadow = true;
  for (let z = pierFrom + 2; z <= pierTo; z += 6) for (const side of [-1, 1]) put(oldWood, 0.22, 2.6, 0.22, pierX + side * 1.4, DECK - 1.1, z);
  for (let z = pierFrom + 8; z < 72; z += 6) put(oldWood, 0.14, 0.9, 0.14, pierX + 1.4, DECK + 0.45, z);
  put(oldWood, 0.08, 0.08, 72 - pierFrom - 8, pierX + 1.4, DECK + 0.9, (pierFrom + 8 + 72) / 2 - 3);
  addFloor(BX + pierX - 1.5, BX + pierX + 1.5, BZ + pierFrom, BZ + pierTo, KEY + DECK);
  sea.docks.push({ minX: BX + pierX - 1.5, maxX: BX + pierX + 1.5, minZ: BZ + pierFrom, maxZ: BZ + pierTo });
  const slots = [];
  {
    const x0 = 46.5, x1 = 56, z0 = 74, z1 = 104, mid = (x0 + x1) / 2, wide = x1 - x0, long = z1 - z0;
    const hull = plain(0xf4f2ea, 0.5), trim = plain(0x0f5a4a, 0.5), gold = plain(0xd9b24a, 0.35, { metalness: 0.7 }), planks = plain(0xa07a4c, 0.8), glass = plain(0x24343c, 0.15, { metalness: 0.4 });
    put(hull, wide, 1.5, long, mid, DECK - 0.78, (z0 + z1) / 2);
    put(trim, wide + 0.06, 0.22, long + 0.06, mid, DECK - 0.42, (z0 + z1) / 2);
    put(planks, wide - 0.1, 0.05, long - 0.1, mid, DECK - 0.01, (z0 + z1) / 2).receiveShadow = true;
    const bow = put(hull, wide / Math.SQRT2, 1.5, wide / Math.SQRT2, mid, DECK - 0.78, z1);        // a pointed bow
    bow.rotation.y = Math.PI / 4;
    const bowTop = put(planks, wide / Math.SQRT2 - 0.1, 0.05, wide / Math.SQRT2 - 0.1, mid, DECK - 0.01, z1);
    bowTop.rotation.y = Math.PI / 4;
    addFloor(BX + x0, BX + x1, BZ + z0, BZ + z1 + 1.5, KEY + DECK);
    sea.docks.push({ minX: BX + x0, maxX: BX + x1, minZ: BZ + z0, maxZ: BZ + z1 + 1.5 });
    addObstacle(BX + x0 + 0.2, BX + x1, BZ + z0, BZ + z1 + 4, KEY + DECK - 0.1);                    // (the hull, to anybody in the water)
    // A rail round the deck, open where the pier comes alongside.
    const rail = (cx, cz, w, d) => { put(gold, w, 0.06, d, cx, DECK + 1.0, cz); solid(cx, cz, Math.max(w, 0.2), Math.max(d, 0.2), DECK + 1.1, DECK - 0.2); for (let n = 0, count = Math.round(Math.max(w, d) / 1.5); n <= count; n++) put(hull, 0.06, 1.0, 0.06, cx + (w > d ? -w / 2 + n * w / count : 0), DECK + 0.5, cz + (w > d ? 0 : -d / 2 + n * d / count)); };
    rail(mid, z0 + 0.1, wide - 0.3, 0.06);
    rail(x1 - 0.1, (z0 + z1) / 2, 0.06, long - 0.3);
    rail(x0 + 0.1, z0 + 3, 0.06, 5.6);
    rail(x0 + 0.1, z1 - 5, 0.06, 9.6);
    // The saloon: one long room with windows down both sides, and a door facing the pier.
    const sx0 = 48.6, sx1 = 55, sz0 = 80, sz1 = 98, H = 2.9, sm = (sx0 + sx1) / 2, doorZ = 89, doorW = 1.6;
    const wall = (cx, cz, w, d, tall = H, lift = 0) => { put(hull, w, tall, d, cx, DECK + lift + tall / 2, cz); if (!lift) solid(cx, cz, w, d, DECK + H + 0.6, DECK - 0.2); };
    wall(sm, sz0, sx1 - sx0, 0.16);
    wall(sm, sz1, sx1 - sx0, 0.16);
    wall(sx1, (sz0 + sz1) / 2, 0.16, sz1 - sz0);
    wall(sx0, (sz0 + doorZ - doorW / 2) / 2, 0.16, doorZ - doorW / 2 - sz0);
    wall(sx0, (sz1 + doorZ + doorW / 2) / 2, 0.16, sz1 - doorZ - doorW / 2);
    wall(sx0, doorZ, 0.16, doorW, H - 2.15, 2.15);
    for (const wz of [82.6, 85.4, 92.6, 95.4]) for (const wx of [sx0 - 0.09, sx1 + 0.09]) put(glass, 0.04, 1.0, 1.7, wx, DECK + 1.6, wz);
    put(trim, sx1 - sx0 + 0.9, 0.2, sz1 - sz0 + 0.9, sm, DECK + H + 0.1, (sz0 + sz1) / 2);         // the roof
    put(plain(0x7a1f24, 0.9), sx1 - sx0 - 0.4, 0.03, sz1 - sz0 - 0.4, sm, DECK + 0.02, (sz0 + sz1) / 2).castShadow = false; // a dark red carpet
    put(new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0.3, 0.05, 12, sm, DECK + H - 0.04, (sz0 + sz1) / 2);
    addInterior(BX + sx0 + 0.1, BX + sx1 - 0.1, BZ + sz0 + 0.1, BZ + sz1 - 0.1, KEY + DECK + H, KEY + DECK);
    put(sign('LUCKY GATOR', 'CASINO BOAT · SLOTS', '#0f5a4a', '#f2d06a', 1024, 256), 0.1, 1.5, 6, sx0 - 0.5, DECK + H + 1.0, doorZ);
    for (const end of [-1, 1]) put(gold, 0.1, 0.9, 0.1, sx0 - 0.5, DECK + H + 0.5, doorZ + end * 2.8);
    put(sign('LUCKY GATOR', null, '#0f5a4a', '#f2d06a', 512, 128), 0.05, 0.4, 1.5, sx0 - 0.1, DECK + 2.4, doorZ);
    { // the funnel, and a string of lamps along the roof
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 2.4, 14), trim);
      funnel.position.set(BX + sm, KEY + DECK + H + 1.4, BZ + sz0 + 3);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.76, 0.35, 14), gold);
      ring.position.set(BX + sm, KEY + DECK + H + 2.1, BZ + sz0 + 3);
      scene.add(funnel, ring);
      const lamp = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
      for (let z = sz0; z <= sz1; z += 1.5) for (const wx of [sx0 - 0.4, sx1 + 0.4]) put(lamp, 0.09, 0.09, 0.09, wx, DECK + H - 0.06, z);
    }
    // Inside: three slot machines down the far wall, and a card table at the bow end.
    for (const mz of [83, 85.6, 88.2]) {
      const mx = sx1 - 0.5;
      put(dark, 0.6, 1.7, 0.75, mx, DECK + 0.85, mz);
      put(new THREE.MeshBasicMaterial({ color: 0xffd75a }), 0.04, 0.36, 0.55, mx - 0.31, DECK + 1.28, mz);
      put(gold, 0.05, 0.1, 0.6, mx - 0.31, DECK + 1.6, mz);
      put(plain(0xc0281e, 0.4), 0.08, 0.08, 0.08, mx - 0.2, DECK + 1.2, mz + 0.45);
      put(steel, 0.05, 0.4, 0.05, mx - 0.2, DECK + 1.0, mz + 0.45);
      solid(mx, mz, 0.6, 0.75, DECK + 1.8, DECK - 0.2);
      slots.push({ x: BX + mx - 0.85, z: BZ + mz });
    }
    put(plain(0x1f6a3a, 0.95), 2.6, 0.08, 1.3, 51.4, DECK + 0.92, 95);
    put(oldWood, 2.7, 0.9, 1.4, 51.4, DECK + 0.45, 95);
    for (let card = 0; card < 5; card++) put(white, 0.14, 0.01, 0.2, 50.7 + card * 0.34, DECK + 0.97, 94.9);
    for (let chip = 0; chip < 4; chip++) put(plain([0xc0281e, 0x1c1d1f, 0x2f8fd0, 0xf2c230][chip], 0.5), 0.1, 0.05 + chip * 0.02, 0.1, 50.6 + chip * 0.16, DECK + 0.99 + chip * 0.01, 95.35);
    solid(51.4, 95, 2.7, 1.4, DECK + 1.0, DECK - 0.2);
  }

  // --- Conch Cay: an old wreck on the beach, and the man who lives beside it ---
  {
    const x = -60, z = 158, tilt = 0.32;
    const piece = (material, w, h, d, px, py, pz) => { const mesh = put(material, w, h, d, x + px, py, z + pz); mesh.rotation.z = tilt; return mesh; };
    piece(oldWood, 3.2, 1.6, 11, 0, 0.5, 0);
    piece(plain(0x3a2c20, 1), 2.6, 0.2, 10, 0.25, 1.32, 0);
    piece(oldWood, 0.2, 5.5, 0.2, 0.9, 3.4, 1);                                                    // what is left of the mast
    piece(plain(0x2f5f5a, 1), 3.26, 0.4, 11.06, -0.05, 0.25, 0);                                   // weed along her waterline
    for (let rib = 0; rib < 5; rib++) put(oldWood, 0.16, 1.5, 0.16, x - 2.4 + (rib % 2) * 0.3, 0.6, z - 4 + rib * 2).rotation.z = -0.5;
    solid(x, z, 3.4, 11, 2.2);
    put(wood, 0.16, 1.6, 0.16, -38, 0.8, 146); put(wood, 0.16, 1.6, 0.16, -34.6, 0.8, 146);        // his shelter: a sheet of sailcloth on two poles
    const sail = put(plain(0xe6dcc0, 1, { side: THREE.DoubleSide }), 3.6, 0.04, 2.6, -36.3, 1.45, 144.9);
    sail.rotation.x = -0.45;
    for (let stone = 0; stone < 7; stone++) put(plain(0x7a7466, 1), 0.3, 0.22, 0.3, -33 + Math.cos(stone * 0.9) * 0.7, 0.1, 149.5 + Math.sin(stone * 0.9) * 0.7); // and a ring of stones for his fire
    put(plain(0x1c1b1a, 1), 0.8, 0.1, 0.8, -33, 0.05, 149.5);
  }
  // --- Beacon Cay: a striped beacon to keep boats off the bank at night ---
  {
    const x = 175, z = -105;
    for (let ring = 0; ring < 5; ring++) {
      const part = new THREE.Mesh(new THREE.CylinderGeometry(0.75 - ring * 0.06, 0.81 - ring * 0.06, 1.6, 12), ring % 2 ? white : plain(0xc0281e, 0.7));
      part.position.set(BX + x, KEY + 0.8 + ring * 1.6, BZ + z);
      scene.add(part);
    }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }));
    lamp.position.set(BX + x, KEY + 8.4, BZ + z);
    scene.add(lamp);
    solid(x, z, 1.7, 1.7, 8.5);
  }

  return {
    station: { key: 'bahamas', name: 'The Bahamas', land: new THREE.Vector3(BX - 50, KEY, BZ - 18), arrive: new THREE.Vector3(BX + hutX + 4, KEY, BZ + hutZ + 6), desk: at(hutX, hutZ + 1.2),
      seller: at(hutX, hutZ - 1.0, { facing: 0, special: true, name: 'Miss Althea', woman: true, skin: 'dark', say: 'Press E for a ticket, darling.' }), facing: Math.PI },
    tills: [{ key: 'sandbar', ...at(barX, barZ - 1.6) }],
    slots,
    skis: [[pierX - 3.4, 66, 0x2fb5b0, 0xf2f0e6], [pierX - 3.4, 76, 0xf07a1c, 0x1c1d1f]].map(([x, z, hull, trim]) => ({ x: BX + x, z: BZ + z, heading: -Math.PI / 2, hull, trim })),
    people: [
      at(barX, barZ + 1.1, { facing: Math.PI, special: true, name: 'Cyril the barman', skin: 'dark', dye: 'spike', say: 'Press E. Something cold, boss?' }),
      at(barX - 1.8, barZ - 1.45, { facing: 0, name: 'Shanice', woman: true, skin: 'dark', drinker: true }),
      at(barX + 1.9, barZ - 1.4, { facing: 0.3, name: 'Big Leroy', skin: 'dark', drinker: true }),
      at(-48, 28.6, { facing: 0, name: 'Miss Pearl', woman: true, skin: 'dark', special: true, say: 'The huts are free, sweetheart. Pick one and put your feet up.' }),
      at(pierX + 0.6, 71, { y: KEY + DECK, facing: Math.PI, name: 'Captain Rolle', skin: 'tan', special: true, say: 'The Lucky Gator never leaves the pier, and the house never loses. Slots are inside, on your right.' }),
      at(51.4, 96.3, { y: KEY + DECK, facing: Math.PI, name: 'Dez the dealer', skin: 'dark', special: true, dye: 'doctor', say: 'Table is closed till sundown, boss. The slot machines are hungry, though.' }),
      at(-36.3, 147.4, { facing: 0, name: 'Old Ezra', skin: 'tan', special: true, say: 'Forty years on this cay. That boat was mine. The sea wanted her more than I did.' }),
      at(8, 66, { facing: 0, name: 'Tanya', woman: true, skin: 'dark', swimmer: true }),
      at(-12, 72, { facing: 0, name: 'Devon', skin: 'dark', swimmer: true }),
    ],
  };
}
