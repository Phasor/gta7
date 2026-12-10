// The street that runs past the house and the corner shop: two lanes of
// asphalt with painted lines, kerbs and pavements on both sides, a zebra
// crossing by the shop, street lamps, a fire hydrant and a street sign.
import * as THREE from 'three';
import { addObstacle, addFloor, addTerrain } from './world.js';
import { clearings } from './grass.js';
import { block, canvasTexture, speckle } from './house.js';

const LENGTH = 1900;   // the street runs the whole way across the map, along X, out to the city
const KERB = 0.13;     // how high the pavement stands above the road
const LOW = 0.05;      // ...and how high it is where the kerb has been dropped, at a crossing or across a side road
const FLARE = 0.6;     // the length of the slope down to a dropped kerb

// --- What pavements and kerbs are made of -----------------------------------------------------------------
// Paving: separate slabs, 75 cm square, laid in two staggered rows. No two are quite the same colour; the joints
// between them are dark and sunk; a few are cracked, a few stained, and the odd one has been replaced with a newer,
// paler slab. (The picture is 6 m of pavement long and 1.5 m across. upright: for a pavement that runs along Z.)
function drawOn(wide, tall, upright, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = upright ? tall : wide; canvas.height = upright ? wide : tall;
  const ctx = canvas.getContext('2d');
  if (upright) ctx.setTransform(0, 1, 1, 0, 0, 0);
  draw(ctx, wide, tall);
  const picture = new THREE.CanvasTexture(canvas);
  picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}
const pavingKit = {};
export function pavingMaterial(upright = false) {
  if (pavingKit[upright]) return pavingKit[upright];
  const W = 1024, H = 256, S = W / 8, slabs = [];
  for (let row = 0; row < 2; row++) for (let col = -1; col < 8; col++) slabs.push({ x: col * S + (row ? S / 2 : 0), y: row * S, light: [128, 142, 150, 158, 166, 174, 184, 196][(Math.random() * 8) | 0] + Math.random() * 8, warm: Math.random() * 6 - 3, fresh: Math.random() < 0.06, crack: Math.random() < 0.16, stain: Math.random() < 0.22, sunk: Math.random() < 0.09, seed: Math.random() * 1000,
    level: 0.7 + Math.random() * 0.3, lean: Math.random() < 0.3 ? 0.13 : 0.04, way: Math.random() * 6.28,          // no two slabs lie quite level: each sits a shade higher or lower, and some have tipped
    chip: Math.random() < 0.1 ? (Math.random() * 4) | 0 : -1, chipSize: 9 + Math.random() * 10,                        // a corner knocked off
    dirt: Math.random() < 0.28 ? (Math.random() * 4) | 0 : -1 });                                                     // a little dirt settled in one corner (only a little)
  for (const slab of slabs) if (slab.crack) { // where each crack runs (so that it is drawn the same in the picture and in the relief)
    let cx = slab.x + 4 + Math.random() * 30, cy = slab.y + 4;
    slab.path = [[cx, cy]];
    while (cy < slab.y + S - 6) { cx += Math.random() * 26 - 9; cy += 8 + Math.random() * 14; slab.path.push([Math.min(slab.x + S - 4, Math.max(slab.x + 4, cx)), Math.min(slab.y + S - 4, cy)]); }
  }
  const grey = (v) => { const g = Math.max(0, Math.min(255, v)) | 0; return `rgb(${g},${g},${g})`; };
  const cracked = (ctx, slab) => { ctx.beginPath(); slab.path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); };
  const chipped = (ctx, slab) => { const right = slab.chip % 2, low = slab.chip > 1, px = slab.x + (right ? S - 2 : 2), py = slab.y + (low ? S - 2 : 2), c = slab.chipSize; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (right ? -c : c), py); ctx.lineTo(px, py + (low ? -c * 0.8 : c * 0.8)); ctx.fill(); }; // (eight greys, from charcoal to pale)
  const lay = (relief) => (ctx) => {
    ctx.fillStyle = relief ? '#000' : '#292725'; ctx.fillRect(0, 0, W, H);                             // the joints: whatever shows between the slabs
    for (const slab of slabs) {
      const { x, y } = slab, tone = slab.fresh ? slab.light + 22 : slab.light;
      ctx.fillStyle = relief ? grey((slab.sunk ? 0.55 : slab.level) * 200) : `rgb(${tone + slab.warm},${tone},${tone + 2 - slab.warm})`;
      ctx.fillRect(x + 2, y + 2, S - 4, S - 4);
      if (!relief) { // concrete, not a flat grey: cloudy where it was trowelled, flecked with the stones in the mix, and darker round the edges where the dirt settles
        ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, S - 4, S - 4); ctx.clip();
        for (let cloud = 0; cloud < 5; cloud++) { const cx = x + Math.random() * S, cy = y + Math.random() * S, r = 18 + Math.random() * 44, puff = ctx.createRadialGradient(cx, cy, 0, cx, cy, r), shade = Math.random() < 0.5 ? '255,255,255' : '0,0,0'; puff.addColorStop(0, `rgba(${shade},0.07)`); puff.addColorStop(1, `rgba(${shade},0)`); ctx.fillStyle = puff; ctx.fillRect(x, y, S, S); }
        for (let fleck = 0; fleck < 150; fleck++) { ctx.fillStyle = `rgba(${Math.random() < 0.55 ? '255,255,255' : '20,20,22'},${0.08 + Math.random() * 0.14})`; ctx.fillRect(x + Math.random() * S, y + Math.random() * S, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6); }
        const rim = ctx.createRadialGradient(x + S / 2, y + S / 2, S * 0.36, x + S / 2, y + S / 2, S * 0.74); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(20,18,16,0.2)'); ctx.fillStyle = rim; ctx.fillRect(x, y, S, S);
        ctx.restore();
      }
      if (relief) {                                                                                      // (each slab's edges are a little rounded off, and its top leans a little one way)
        const base = (slab.sunk ? 0.55 : slab.level) * 255, lean = slab.lean * 255, dx = Math.cos(slab.way) * S / 2, dy = Math.sin(slab.way) * S / 2, slope = ctx.createLinearGradient(x + S / 2 - dx, y + S / 2 - dy, x + S / 2 + dx, y + S / 2 + dy);
        slope.addColorStop(0, grey(base - lean)); slope.addColorStop(1, grey(base + lean));
        ctx.fillStyle = slope; ctx.fillRect(x + 6, y + 6, S - 12, S - 12);
        ctx.strokeStyle = ctx.fillStyle = '#000'; ctx.lineWidth = 2.2;
        if (slab.crack) cracked(ctx, slab);
        if (slab.chip >= 0) chipped(ctx, slab);
        continue;
      }
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 2, y + 2, S - 4, 2); ctx.fillRect(x + 2, y + 2, 2, S - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(x + 2, y + S - 4, S - 4, 2); ctx.fillRect(x + S - 4, y + 2, 2, S - 4);
      if (slab.stain) { const sx = x + 20 + Math.random() * (S - 40), sy = y + 20 + Math.random() * (S - 40), r = 12 + Math.random() * 26, blot = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); blot.addColorStop(0, 'rgba(50,44,36,0.3)'); blot.addColorStop(1, 'rgba(50,44,36,0)'); ctx.fillStyle = blot; ctx.fillRect(x + 2, y + 2, S - 4, S - 4); }
      if (slab.crack) { ctx.strokeStyle = 'rgba(40,36,30,0.75)'; ctx.lineWidth = 1.4; cracked(ctx, slab); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.8; ctx.save(); ctx.translate(1.3, 0.6); cracked(ctx, slab); ctx.restore(); } // (with a pale lip along one side of it)
      if (slab.chip >= 0) { ctx.fillStyle = 'rgba(34,31,28,0.8)'; chipped(ctx, slab); }
      if (slab.dirt >= 0) { const cx = x + (slab.dirt % 2 ? S - 4 : 4), cy = y + (slab.dirt > 1 ? S - 4 : 4), settle = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.5); settle.addColorStop(0, 'rgba(46,40,32,0.2)'); settle.addColorStop(1, 'rgba(46,40,32,0)'); ctx.fillStyle = settle; ctx.fillRect(x + 2, y + 2, S - 4, S - 4); }
    }
    if (!relief) { for (let i = 0; i < 30; i++) { const slab = slabs[(Math.random() * slabs.length) | 0], along = Math.random() < 0.5; ctx.fillStyle = 'rgba(70,96,50,0.5)'; ctx.fillRect(slab.x + (along ? Math.random() * S : 0), slab.y + (along ? 0 : Math.random() * S), along ? 8 + Math.random() * 22 : 2.5, along ? 2.5 : 8 + Math.random() * 22); } // moss, here and there in the joints
      for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); } for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(40,38,34,0.5)'; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, 1.5 + Math.random() * 2, 0, 7); ctx.fill(); } } // grit, and old chewing gum
  };
  const bump = drawOn(W, H, upright, lay(true));
  bump.colorSpace = THREE.NoColorSpace;
  return (pavingKit[upright] = new THREE.MeshStandardMaterial({ roughness: 0.92, map: drawOn(W, H, upright, lay(false)), bumpMap: bump, bumpScale: 2.6 }));
}
// Kerb: a line of separate kerbstones, each 90 cm long, pale along the top edge where they have worn smooth and
// dark along the bottom where the dirt of the gutter gathers. (The picture is four stones: 3.6 m.)
const kerbKit = {};
export function kerbMaterial(upright = false) {
  if (kerbKit[upright]) return kerbKit[upright];
  const W = 512, H = 64, S = W / 4, tones = Array.from({ length: 4 }, () => 190 + Math.random() * 26),
    stones = tones.map((tone, n) => ({ high: 0.82 + Math.random() * 0.18,                                               // each stone has settled to its own height
      chips: Array.from({ length: (Math.random() * 3) | 0 }, () => [n * S + 8 + Math.random() * (S - 30), 6 + Math.random() * 12, 4 + Math.random() * 7]), // bites out of the top edge, where wheels have struck it
      split: Math.random() < 0.3 ? n * S + 20 + Math.random() * (S - 40) : -1,                                         // one that has cracked right through
      scuffs: Array.from({ length: 1 + ((Math.random() * 3) | 0) }, () => [n * S + 8 + Math.random() * (S - 50), 2 + Math.random() * 10, 16 + Math.random() * 26, 2 + Math.random() * 5]) })),
    bitten = (ctx, [cx, cw, ch]) => { ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx + cw * 0.3, ch); ctx.lineTo(cx + cw * 0.75, ch * 0.7); ctx.lineTo(cx + cw, 0); ctx.fill(); },
    riven = (ctx, at) => { ctx.beginPath(); ctx.moveTo(at, 0); ctx.lineTo(at + 3, H * 0.3); ctx.lineTo(at - 2, H * 0.6); ctx.lineTo(at + 2, H); ctx.stroke(); };
  const lay = (relief) => (ctx) => {
    ctx.fillStyle = relief ? '#000' : '#3f3a33'; ctx.fillRect(0, 0, W, H);
    tones.forEach((tone, n) => {
      const stone = stones[n], level = (stone.high * 255) | 0;
      ctx.fillStyle = relief ? `rgb(${level},${level},${level})` : `rgb(${tone + 4},${tone},${tone - 10})`;
      ctx.fillRect(n * S + 2, 0, S - 4, H);
      if (relief) { ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.lineWidth = 2; stone.chips.forEach((chip) => bitten(ctx, chip)); if (stone.split >= 0) riven(ctx, stone.split); return; }
      const grime = ctx.createLinearGradient(0, H * 0.35, 0, H); grime.addColorStop(0, 'rgba(40,36,30,0)'); grime.addColorStop(1, 'rgba(40,36,30,0.45)');
      ctx.fillStyle = grime; ctx.fillRect(n * S + 2, 0, S - 4, H);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(n * S + 2, 0, S - 4, 5);
      for (const [sx, sy, sw, sh] of stone.scuffs) { ctx.fillStyle = 'rgba(30,28,26,0.42)'; ctx.fillRect(sx, sy, sw, sh); }                                         // black scuffs from tyres
      ctx.fillStyle = 'rgba(52,47,41,0.9)'; stone.chips.forEach((chip) => bitten(ctx, chip));                                                                         // the chips, showing the rough grey inside
      if (stone.split >= 0) { ctx.strokeStyle = 'rgba(40,36,30,0.8)'; ctx.lineWidth = 1.5; riven(ctx, stone.split); }
      for (let pit = 0; pit < 14; pit++) { ctx.fillStyle = 'rgba(60,54,46,0.35)'; ctx.fillRect(n * S + 4 + Math.random() * (S - 8), Math.random() * H, 2 + Math.random() * 2.5, 1.5 + Math.random() * 2); } // pitted with age
    });
    if (!relief) for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.06)`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
  };
  const bump = drawOn(W, H, upright, lay(true));
  bump.colorSpace = THREE.NoColorSpace;
  return (kerbKit[upright] = new THREE.MeshStandardMaterial({ roughness: 0.9, map: drawOn(W, H, upright, lay(false)), bumpMap: bump, bumpScale: 2.5 }));
}
// Lay a picture along a box so many metres to each repeat, carrying on from where the last box left off.
export function tileAlong(mesh, metres, from = 0, alongZ = false) {
  const uv = mesh.geometry.attributes.uv, long = alongZ ? mesh.geometry.parameters.depth : mesh.geometry.parameters.width;
  for (let i = 0; i < uv.count; i++) { if (alongZ) uv.setY(i, uv.getY(i) * long / metres + from / metres); else uv.setX(i, uv.getX(i) * long / metres + from / metres); }
  return mesh;
}

// nearZ: the edge of the street nearest the buildings. The street is 9 m wide in
// all: 1.5 m of pavement, 6 m of road, 1.5 m of pavement.
// shopX: where the corner shop is, for the crossing and the shop's entrance.
export function createRoad(scene, nearZ, shopX, shopForecourtZ) {
  const street = new THREE.Group();
  const roadNear = nearZ + 1.5, roadFar = nearZ + 7.5, farZ = nearZ + 9, middle = nearZ + 4.5;

  const asphalt = new THREE.MeshStandardMaterial({
    roughness: 0.95,
    map: canvasTexture(256, (ctx, size) => {
      ctx.fillStyle = '#4a4a48';
      ctx.fillRect(0, 0, size, size);
      speckle(ctx, size, 9000, 0.07);
      ctx.strokeStyle = 'rgba(20,20,20,0.5)'; // cracks
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        let cx = Math.random() * size, cy = Math.random() * size;
        ctx.moveTo(cx, cy);
        for (let step = 0; step < 6; step++) { cx += Math.random() * 40 - 20; cy += Math.random() * 40 - 20; ctx.lineTo(cx, cy); }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30,30,30,0.25)';  // darker strips where the tyres run
      ctx.fillRect(0, size * 0.18, size, size * 0.1);
      ctx.fillRect(0, size * 0.72, size, size * 0.1);
    }, LENGTH / 6, 1),
  });
  const paving = new THREE.MeshStandardMaterial({
    roughness: 1,
    map: canvasTexture(128, (ctx, size) => { // square slabs with a joint between each
      ctx.fillStyle = '#c4beb0';
      ctx.fillRect(0, 0, size, size);
      speckle(ctx, size, 2500, 0.06);
      ctx.fillStyle = 'rgba(70,65,55,0.5)';
      ctx.fillRect(0, 0, 2, size);
    }, LENGTH / 1.5, 1),
  });
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const kerbStone = plain(0xd3cec2, 0.9), white = plain(0xeeeae0, 0.7), yellow = plain(0xe3b21e, 0.7);
  const steel = plain(0x6f7376, 0.5, { metalness: 0.5 }), dark = plain(0x2a2b2c, 0.8), red = plain(0xc0281e, 0.5);

  // Road surface, pavements and kerbs.
  block(street, asphalt, LENGTH, 0.04, 6, 0, 0.02, middle).castShadow = false;
  // Each pavement is a run of slabs behind a line of kerbstones standing a little proud of it, with a gutter at
  // the foot of the kerb. At every crossing, and across the mouth of every side road, the kerb is dropped: the
  // pavement slopes down to the level of the road, with a strip of blistered paving to warn that the road is there.
  const slabs = pavingMaterial(), kerbs = kerbMaterial(), gutter = plain(0x57554f, 0.95);
  const blister = new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTexture(64, (ctx, s) => { ctx.fillStyle = '#d9b64a'; ctx.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = 'rgba(90,70,20,0.45)'; ctx.beginPath(); ctx.arc(i * 16 + 9, j * 16 + 9, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#f0d070'; ctx.beginPath(); ctx.arc(i * 16 + 8, j * 16 + 8, 4.4, 0, 7); ctx.fill(); } }, 6.5, 1.25) });
  const ZEBRAS = [shopX, 300, 410.6, 421.4, 618.6, 629.4, 760];
  const DROPS = {
    near: [[shopX - 1.5, shopX + 1.5], [298.5, 301.5], [308.6, 315.4], [409.1, 412.1], [419.9, 422.9], [617.1, 630.9], [758.5, 761.5]],   // (the long one is the mouth of Brew St, and the crossings either side of it)
    far: [[shopX - 1.5, shopX + 1.5], [298.5, 301.5], [409.1, 422.9], [617.1, 630.9], [758.5, 761.5]],                     // (here the airport road comes in too)
  };
  const slope = Math.atan2(KERB - LOW, FLARE), ramp = Math.hypot(FLARE, KERB - LOW);
  const lay = (material, long, tall, deep, x, top, z, from, metres) => { const piece = block(street, material, long, tall, deep, x, top - tall / 2, z); piece.castShadow = false; return tileAlong(piece, metres, from); };
  for (const [name, z0, kerbZ, gutterZ, warnZ] of [['near', nearZ, roadNear - 0.1, roadNear + 0.15, roadNear - 0.5], ['far', roadFar, roadFar + 0.1, roadFar - 0.15, roadFar + 0.5]]) {
    const zc = z0 + 0.75;
    lay(gutter, LENGTH, 0.012, 0.3, 0, 0.052, gutterZ, 0, 3);
    let at = -LENGTH / 2;
    for (const [x0, x1] of [...DROPS[name], [LENGTH / 2 + FLARE, LENGTH / 2 + FLARE]]) {
      const to = x0 - FLARE;                                                            // an ordinary stretch, up to where the next slope begins
      if (to > at) {
        lay(slabs, to - at, KERB, 1.5, (at + to) / 2, KERB, zc, at, 6);
        lay(kerbs, to - at, KERB + 0.035, 0.2, (at + to) / 2, KERB + 0.035, kerbZ, at, 3.6);
        addFloor(at, to, z0, z0 + 1.5, KERB);
      }
      if (x0 > LENGTH / 2) break;
      lay(slabs, x1 - x0, LOW + 0.2, 1.5, (x0 + x1) / 2, LOW, zc, x0, 6);                // the dropped part, level with the road
      lay(kerbs, x1 - x0, LOW + 0.212, 0.2, (x0 + x1) / 2, LOW + 0.012, kerbZ, x0, 3.6);
      for (const [edge, way] of [[x0, -1], [x1, 1]]) {                                  // ...and the slope down to it at each end
        for (const [material, deep, z, lift, metres] of [[slabs, 1.5, zc, 0, 6], [kerbs, 0.2, kerbZ, 0.024, 3.6]]) {
          const piece = block(street, material, ramp, 0.3, deep, edge + way * FLARE / 2 + way * Math.sin(slope) * 0.15, (KERB + LOW) / 2 + lift - Math.cos(slope) * 0.15, z);
          piece.rotation.z = way * slope;
          piece.castShadow = false;
          tileAlong(piece, metres, edge);
        }
      }
      at = x1 + FLARE;
    }
    for (const cross of ZEBRAS) block(street, blister, 2.6, 0.012, 0.5, cross, LOW + 0.007, warnZ).castShadow = false; // where to stop: you can feel it underfoot
  }
  // How high the pavement is where it has been dropped (everywhere else it is a flat floor, set out above).
  addTerrain((x, z) => {
    const drops = z > nearZ && z < roadNear ? DROPS.near : z > roadFar && z < farZ ? DROPS.far : null;
    if (!drops) return -Infinity;
    for (const [x0, x1] of drops) {
      if (x < x0 - FLARE || x > x1 + FLARE) continue;
      return x < x0 ? LOW + (KERB - LOW) * (x0 - x) / FLARE : x > x1 ? LOW + (KERB - LOW) * (x - x1) / FLARE : LOW;
    }
    return -Infinity;
  });

  // Painted lines: a white line along each edge and yellow dashes down the middle.
  for (const lineZ of [roadNear + 0.35, roadFar - 0.35]) block(street, white, LENGTH, 0.004, 0.11, 0, 0.042, lineZ).castShadow = false;
  const dashCount = Math.floor(LENGTH / 9);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.004, 0.12), yellow, dashCount);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < dashCount; i++) dashes.setMatrixAt(i, matrix.makeTranslation(-LENGTH / 2 + 4.5 + i * 9, 0.042, middle));
  street.add(dashes);

  // Zebra crossing in front of the shop, and a manhole cover or two.
  for (let stripe = 0; stripe < 7; stripe++) block(street, white, 2.6, 0.005, 0.45, shopX, 0.043, roadNear + 0.5 + stripe * 0.85).castShadow = false;
  for (const [mx, mz] of [[shopX - 14, middle - 1.4], [shopX - 40, middle + 1.2], [shopX + 22, middle - 1.1]]) {
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.006, 20), dark);
    cover.position.set(mx, 0.043, mz);
    street.add(cover);
  }

  // The shop's forecourt carries on down to the street.
  const gap = nearZ - shopForecourtZ;
  if (gap > 0) block(street, paving, 10, 0.06, gap + 0.2, shopX, 0.03, shopForecourtZ + gap / 2).castShadow = false;

  // Street lamps along the near pavement, leaning out over the road.
  for (let lampX = shopX - 99; lampX <= shopX + 81; lampX += 30) {
    const lamp = new THREE.Group();
    lamp.position.set(lampX, KERB, nearZ + 0.35);
    block(lamp, steel, 0.24, 0.3, 0.24, 0, 0.15, 0);
    block(lamp, steel, 0.11, 6, 0.11, 0, 3, 0);
    block(lamp, steel, 0.08, 0.08, 2.2, 0, 5.95, 1.05);
    block(lamp, dark, 0.3, 0.1, 0.7, 0, 5.9, 2.1);
    block(lamp, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.22, 0.03, 0.5, 0, 5.84, 2.1);
    street.add(lamp);
    addObstacle(lampX - 0.13, lampX + 0.13, nearZ + 0.22, nearZ + 0.48, 6);
  }

  // A fire hydrant and the street-name sign near the shop.
  const hydrantX = shopX - 6.5, hydrantZ = nearZ + 0.45;
  const hydrant = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 12), red);
  hydrant.position.set(hydrantX, KERB + 0.275, hydrantZ);
  hydrant.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), red);
  cap.position.set(hydrantX, KERB + 0.56, hydrantZ);
  street.add(hydrant, cap);
  block(street, red, 0.4, 0.1, 0.1, hydrantX, KERB + 0.36, hydrantZ);
  addObstacle(hydrantX - 0.15, hydrantX + 0.15, hydrantZ - 0.15, hydrantZ + 0.15, 0.8);

  const signX = shopX + 6.5, signZ = nearZ + 0.4;
  block(street, steel, 0.07, 2.9, 0.07, signX, KERB + 1.45, signZ);
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 256;
  nameCanvas.height = 64;
  const ctx = nameCanvas.getContext('2d');
  ctx.fillStyle = '#1f6b3a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PALM AVE', 128, 34);
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.SRGBColorSpace;
  block(street, new THREE.MeshBasicMaterial({ map: nameTexture }), 0.9, 0.22, 0.03, signX, KERB + 2.75, signZ);
  addObstacle(signX - 0.1, signX + 0.1, signZ - 0.1, signZ + 0.1, 3);

  // A small green road sign on the far pavement, facing along the road: "CITY 2 MILES".
  const cityX = shopX + 16, cityZ = farZ - 0.55;
  const cityCanvas = document.createElement('canvas');
  cityCanvas.width = 256;
  cityCanvas.height = 128;
  const sign = cityCanvas.getContext('2d');
  sign.fillStyle = '#1f6b3a';
  sign.fillRect(0, 0, 256, 128);
  sign.strokeStyle = '#ffffff';
  sign.lineWidth = 5;
  sign.strokeRect(6, 6, 244, 116);
  sign.fillStyle = '#ffffff';
  sign.textAlign = 'center';
  sign.textBaseline = 'middle';
  sign.font = 'bold 52px Arial, sans-serif';
  sign.fillText('CITY', 128, 44);
  sign.font = 'bold 36px Arial, sans-serif';
  sign.fillText('2 MILES', 128, 92);
  const cityTexture = new THREE.CanvasTexture(cityCanvas);
  cityTexture.colorSpace = THREE.SRGBColorSpace;
  block(street, new THREE.MeshBasicMaterial({ map: cityTexture }), 0.03, 0.55, 1.1, cityX, KERB + 1.75, cityZ);
  block(street, steel, 0.05, 0.6, 1.14, cityX + 0.03, KERB + 1.75, cityZ); // metal backing
  for (const postZ of [cityZ - 0.4, cityZ + 0.4]) block(street, steel, 0.06, 2.05, 0.06, cityX + 0.04, KERB + 1.02, postZ);
  addObstacle(cityX - 0.1, cityX + 0.15, cityZ - 0.5, cityZ + 0.5, 2.2);

  scene.add(street);
  clearings[5].set(-LENGTH / 2, nearZ - 0.05, LENGTH / 2, farZ + 0.05); // no grass on the street
  return street;
}
