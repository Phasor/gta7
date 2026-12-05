// Shop shelving: a real unit (a back, two ends and four boards) stocked with bottles, tins, boxes and packets,
// each product in a run of several, facing out into the shop.
import * as THREE from 'three';

let parts = null;
function make() {
  if (parts) return parts;
  const drawn = (w, h, draw) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d'), w, h); const picture = new THREE.CanvasTexture(canvas); picture.colorSpace = THREE.SRGBColorSpace; return picture; };
  // Labels are drawn in white and greys, so that each product can be given its own colour.
  const boxFront = drawn(64, 96, (ink, w, h) => { ink.fillStyle = '#fff'; ink.fillRect(0, 0, w, h); ink.fillStyle = '#d0d0d0'; ink.fillRect(0, 0, w, 20); ink.fillStyle = '#f6f6f6'; ink.beginPath(); ink.ellipse(32, 52, 22, 17, 0, 0, 7); ink.fill(); ink.fillStyle = '#555'; ink.fillRect(10, 6, 44, 7); ink.fillRect(16, 78, 32, 4); ink.fillRect(20, 86, 24, 3); ink.fillStyle = '#888'; ink.beginPath(); ink.arc(32, 52, 9, 0, 7); ink.fill(); });
  const band = drawn(64, 32, (ink, w, h) => { ink.fillStyle = '#fff'; ink.fillRect(0, 0, w, h); ink.fillStyle = '#e8e8e8'; ink.fillRect(0, 6, w, 20); ink.fillStyle = '#555'; ink.fillRect(6, 11, 22, 4); ink.fillRect(6, 18, 14, 3); ink.fillStyle = '#999'; ink.beginPath(); ink.arc(46, 16, 7, 0, 7); ink.fill(); });
  band.wrapS = THREE.RepeatWrapping; band.repeat.x = 2;
  const profile = [[0.001, 0], [0.034, 0], [0.036, 0.02], [0.036, 0.13], [0.03, 0.16], [0.014, 0.19], [0.013, 0.235], [0.016, 0.24], [0.001, 0.24]].map(([r, y]) => new THREE.Vector2(r, y));
  parts = {
    bottle: [new THREE.LatheGeometry(profile, 10), new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1 })],
    tin: [new THREE.CylinderGeometry(0.034, 0.034, 0.11, 12).translate(0, 0.055, 0), new THREE.MeshStandardMaterial({ map: band, roughness: 0.35, metalness: 0.5 })],
    box: [new THREE.BoxGeometry(0.13, 0.2, 0.055).translate(0, 0.1, 0), new THREE.MeshStandardMaterial({ map: boxFront, roughness: 0.8 })],
    packet: [new THREE.BoxGeometry(0.15, 0.15, 0.07).translate(0, 0.075, 0), new THREE.MeshStandardMaterial({ map: boxFront, roughness: 0.6 })],
  };
  return parts;
}
const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// A unit standing against a side wall, running along z. (x, z): its middle. base: the floor. face: +1 or -1, the way
// its open front looks along x. colours: what the goods come in. wood: what it is made of.
export function buildShelf(scene, x, base, z, length, face, colours, wood) {
  const kit = make(), board = (w, h, d, bx, by, bz) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); mesh.position.set(bx, base + by, bz); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); };
  board(0.04, 2.0, length, x - face * 0.2, 1.0, z);                                    // the back
  for (const end of [-1, 1]) board(0.44, 2.0, 0.04, x, 1.0, z + end * (length / 2 - 0.02)); // the ends
  const LEVELS = [0.1, 0.56, 1.02, 1.48];
  for (const level of [...LEVELS, 1.97]) board(0.44, 0.03, length, x, level, z);        // four shelves and a top
  const perRow = Math.floor((length - 0.24) / 0.19), count = LEVELS.length * perRow * 2, kinds = Object.keys(kit);
  const meshes = Object.fromEntries(kinds.map((kind) => [kind, new THREE.InstancedMesh(kit[kind][0], kit[kind][1], count)])), used = Object.fromEntries(kinds.map((kind) => [kind, 0]));
  const at = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), face > 0 ? Math.PI / 2 : -Math.PI / 2), where = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color();
  LEVELS.forEach((level, row) => {
    for (let item = 0; item < perRow; item++) {
      const run = Math.floor(item / 4), seed = chance(row * 7 + x, run + z);            // four of each thing, side by side
      if (seed < 0.07) continue;                                                        // (a gap: sold out)
      const kind = kinds[Math.floor(seed * 37) % kinds.length], tall = 0.85 + chance(run, row + 5) * 0.4;
      tint.set(colours[Math.floor(seed * 101) % colours.length]);
      for (let deep = 0; deep < 2; deep++) {
        if (deep && chance(item + 3, row + z) < 0.25) continue;                         // the row behind is not always full
        where.set(x + face * (0.1 - deep * 0.16), base + level + 0.016, z - length / 2 + 0.2 + item * 0.19);
        meshes[kind].setMatrixAt(used[kind], at.compose(where, turn, size.set(1, tall, 1)));
        meshes[kind].setColorAt(used[kind]++, tint);
      }
    }
  });
  for (const kind of kinds) { meshes[kind].count = used[kind]; meshes[kind].frustumCulled = false; scene.add(meshes[kind]); }
}

// Stock for shelves that are already built: each entry is a space on a shelf (where it is, how big, what colour),
// and is filled with real things of about that size: bottles in the tall spaces, tins and packets in the short ones,
// boxes stood face-out, each kind in runs along the shelf. The shelves run along Z and are looked at from the side.
// items: [{ px, y (the middle of the space), pz, w, h, d, color }], measured inside `parent`.
export function stockGoods(parent, items, kindsAllowed = ['bottle', 'tin', 'box', 'packet']) {
  const kit = make(), lists = { bottle: [], tin: [], box: [], packet: [] };
  for (const item of items) {
    const base = item.y - item.h / 2, seed = Math.abs(Math.sin(item.color * 0.0137 + Math.round(base * 10) * 3.1)), deep = item.w > 0.2 ? [-0.075, 0.075] : [0];
    let kind = kindsAllowed[Math.floor(seed * 97) % kindsAllowed.length];
    if (kind === 'bottle' && item.h < 0.17) kind = kindsAllowed.includes('tin') ? 'tin' : 'packet';
    for (const back of deep) {
      if (deep.length > 1 && back === deep[0] && chance(item.pz * 9, base * 7) < 0.12) continue;                    // (one taken from the front of the row)
      const x = item.px + back;
      if (kind === 'bottle') lists.bottle.push([x, base, item.pz, 1, item.h / 0.24 * 0.97, 1, item.color]);
      else if (kind === 'tin') { const high = item.h > 0.21 ? 2 : 1; for (let n = 0; n < high; n++) lists.tin.push([x, base + n * item.h / high, item.pz, 1.15, item.h / high / 0.11 * 0.96, 1.15, item.color]); }
      else if (kind === 'box') lists.box.push([x, base, item.pz, Math.min(1.25, item.d * 0.9 / 0.13), item.h / 0.2 * 0.97, 1.6, item.color]);
      else lists.packet.push([x, base, item.pz, Math.min(1.1, item.d * 0.92 / 0.15), Math.min(1.5, item.h / 0.15 * 0.95), 1.4, item.color]);
    }
  }
  const at = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), where = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color();
  for (const [kind, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(kit[kind][0], kit[kind][1], list.length);
    list.forEach(([x, y, z, sx, sy, sz, colour], n) => { mesh.setMatrixAt(n, at.compose(where.set(x, y, z), turn, size.set(sx, sy, sz))); mesh.setColorAt(n, tint.set(colour)); });
    mesh.frustumCulled = false;
    parent.add(mesh);
  }
}
