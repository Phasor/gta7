// Threads: a small clothes and accessories shop on Brew St, next door to the barber on the police-station side.
// Suits and jackets on the rails, shoes and folded shirts on the shelves, sunglasses and gold on the counter.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior } from './world.js';
import { block, canvasTexture } from './house.js';
import { label } from './store.js';

const SLAB = 0.15;
// What is for sale. An outfit dyes his own suit: jacket, trousers and shoes. (null: as it came.)
export const OUTFITS = [
  { key: 'own', name: 'Your own suit', price: 0, blurb: 'The one you walked in wearing' },
  { key: 'linen', name: 'White linen suit', price: 60, blurb: 'Very Miami. Keep away from red wine', top: 0xf6f1e4, bottom: 0xf6f1e4, shoes: 0x9a7a52 },
  { key: 'tux', name: 'Black tuxedo', price: 80, blurb: 'For casinos, weddings and funerals', top: 0x26272c, bottom: 0x26272c, shoes: 0x1a1a1c },
  { key: 'navy', name: 'Navy suit', price: 55, blurb: 'Says "bank manager". Nobody will look twice', top: 0x2a3f72, bottom: 0x2a3f72, shoes: 0x4a3524 },
  { key: 'tropic', name: 'Teal jacket, white trousers', price: 45, blurb: 'Loud, in a good way', top: 0x1fa8a0, bottom: 0xf4f0e6, shoes: 0xf4f0e6 },
  { key: 'blazer', name: 'Red blazer, black trousers', price: 45, blurb: 'You will be seen coming', top: 0xc8281e, bottom: 0x26272c, shoes: 0x1a1a1c },
  { key: 'sun', name: 'Yellow jacket, blue jeans', price: 35, blurb: 'Cheerful', top: 0xf2c21e, bottom: 0x3a5f9a, shoes: 0xf4f0e6 },
  { key: 'track', name: 'Green tracksuit', price: 30, blurb: 'Comfortable. That is all it is', top: 0x2a9a4a, bottom: 0x2a9a4a, shoes: 0xf4f0e6 },
  { key: 'camo', name: 'Olive jacket, sand trousers', price: 30, blurb: 'Good for standing in hedges', top: 0x5a6a3a, bottom: 0xc9b88a, shoes: 0x4a3524 },
];
export const ACCESSORIES = [
  { key: 'shades', name: 'Sunglasses', price: 15, blurb: 'Black, and darker than they need to be' },
  { key: 'movie', name: 'Movie glasses', price: 5, blurb: 'One red lens, one blue. Straight out of the cinema' },
  { key: 'chain', name: 'Gold chain', price: 60, blurb: 'Heavy. It is meant to be' },
  { key: 'watch', name: 'Gold watch', price: 45, blurb: 'Tells the time, and tells people things' },
  { key: 'bracelet', name: 'Silver bracelet', price: 20, blurb: 'On the other wrist' },
  { key: 'earring', name: 'Gold earring', price: 18, blurb: 'Just the one' },
  { key: 'tooth', name: 'Silver tooth', price: 35, blurb: 'It catches the light when you grin' },
  { key: 'pack', name: 'Backpack', price: 25, blurb: 'Canvas, with leather straps' },
];

export function createClothesShop(scene, x, z) {
  // Laid out facing +Z, then turned to face Brew St (west).
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = -Math.PI / 2;
  scene.add(group);
  const place = (lx, lz) => [x - lz, z + lx];
  const solid = (lx, lz, w, d, height) => { const [wx, wz] = place(lx, lz); return addObstacle(wx - d / 2, wx + d / 2, wz - w / 2, wz + w / 2, height); };
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const put = (material, w, h, d, px, y, pz) => block(group, material, w, h, d, px, SLAB + y, pz);
  const sign = (text, small, background, ink, w = 512, h = 128) => new THREE.MeshBasicMaterial({ map: label(text, small, background, ink, w, h) });
  const W = 5, D = 8, H = 3.1, fz = D / 2 - 0.1;
  const wall = plain(0xf2ead8, 0.9), trim = plain(0x1f2a44, 0.6), chrome = plain(0xc9ccd0, 0.2, { metalness: 0.9 }), wood = plain(0x8a6a48, 0.6), dark = plain(0x1b1c1e, 0.6);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  const boards = new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTexture(64, (ctx, s) => { ctx.fillStyle = '#a8845a'; ctx.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(60,40,20,${0.1 + Math.random() * 0.15})`; ctx.fillRect(0, i * 16, s, 15); ctx.fillStyle = 'rgba(40,25,10,0.5)'; ctx.fillRect(0, i * 16 + 15, s, 1); } }, 3, 5) });
  block(group, plain(0xb9b3a6, 1), W + 0.3, SLAB, D + 0.3, 0, SLAB / 2, 0);
  put(boards, W - 0.4, 0.02, D - 0.4, 0, 0.01, 0).castShadow = false;
  put(wall, W, H, 0.2, 0, H / 2, -D / 2 + 0.1);
  put(wall, 0.2, H, D, -W / 2 + 0.1, H / 2, 0);
  put(wall, 0.2, H, D, W / 2 - 0.1, H / 2, 0);
  // The front: a doorway in the middle, and a shop window either side of it with a mannequin standing in each.
  for (const side of [-1, 1]) {
    put(wall, 0.3, H, 0.2, side * 2.35, H / 2, fz); put(wall, 0.2, H, 0.2, side * 0.8, H / 2, fz);
    put(wall, 1.4, 0.55, 0.2, side * 1.5, 0.275, fz); put(glass, 1.4, 1.85, 0.05, side * 1.5, 1.475, fz);
    solid(side * 1.6, fz, 1.8, 0.2, H + 1);
  }
  put(wall, W, H - 2.4, 0.2, 0, 2.4 + (H - 2.4) / 2, fz);
  put(plain(0xf4f3ee, 0.6), W + 0.4, 0.2, D + 0.4, 0, H + 0.1, 0);
  put(trim, W + 0.06, 0.4, 0.04, 0, H - 0.25, D / 2 + 0.02);
  put(sign('THREADS', 'CLOTHES · SHADES · GOLD', '#1f2a44', '#fff6dc', 1024, 224), 4.4, 1.0, 0.12, 0, H + 0.72, D / 2 - 0.1);
  const COLOURS = [0xf6f1e4, 0x26272c, 0x2a3f72, 0x1fa8a0, 0xc8281e, 0xf2c21e, 0x2a9a4a, 0x5a6a3a, 0x8a4fd0, 0xff8a3a, 0x3a5f9a, 0xe8e6de];
  const mannequin = (lx, lz, jacket, legs) => { // a dummy in a jacket and trousers
    const skin = plain(0xe8e2d6, 0.5);
    for (const leg of [-1, 1]) put(plain(legs, 0.9), 0.15, 0.85, 0.16, lx + leg * 0.1, 0.43, lz);
    put(plain(jacket, 0.9), 0.44, 0.62, 0.24, lx, 1.16, lz);
    for (const arm of [-1, 1]) put(plain(jacket, 0.9), 0.11, 0.6, 0.13, lx + arm * 0.28, 1.14, lz);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), skin); head.position.set(lx, SLAB + 1.62, lz); head.scale.y = 1.2; group.add(head);
    put(skin, 0.07, 0.08, 0.07, lx, 1.5, lz);
    solid(lx, lz, 0.6, 0.4, 1.8);
  };
  mannequin(-1.5, fz - 0.5, 0xf6f1e4, 0xf6f1e4);
  mannequin(1.5, fz - 0.5, 0xc8281e, 0x26272c);
  // A rail of jackets and shirts down the left wall, on hangers.
  put(chrome, 0.04, 0.04, 4.6, -W / 2 + 0.55, 1.75, -0.6);
  for (const end of [-2.9, 1.7]) put(chrome, 0.04, 1.75, 0.04, -W / 2 + 0.55, 0.875, end);
  for (let n = 0; n < 19; n++) {
    const lz = -2.7 + n * 0.23, tall = 0.5 + (n * 7 % 5) * 0.06, colour = COLOURS[(n * 5) % COLOURS.length];
    put(plain(colour, 0.9), 0.46, tall, 0.045, -W / 2 + 0.55, 1.68 - tall / 2, lz);          // the garment, hanging square to the rail
    put(plain(colour, 0.9), 0.2, 0.09, 0.05, -W / 2 + 0.55, 1.7, lz);                          // its shoulders
    put(chrome, 0.012, 0.06, 0.012, -W / 2 + 0.55, 1.77, lz);                                  // the hook of the hanger
  }
  solid(-W / 2 + 0.55, -0.6, 0.6, 4.7, 1.9);
  // Shelves down the right wall: shoes in pairs, and folded shirts in stacks.
  for (const [level, kind] of [[0.35, 'shoes'], [0.85, 'shirts'], [1.35, 'shoes'], [1.85, 'shirts']]) {
    put(wood, 0.5, 0.04, 4.2, W / 2 - 0.45, level, -0.8);
    for (let n = 0; n < 9; n++) {
      const lz = -2.7 + n * 0.46, colour = COLOURS[(n * 3 + Math.round(level * 4)) % COLOURS.length];
      if (kind === 'shoes') for (const pair of [-0.07, 0.07]) { put(plain(colour, 0.5), 0.26, 0.09, 0.1, W / 2 - 0.45, level + 0.065, lz + pair); put(plain(colour, 0.5), 0.1, 0.07, 0.1, W / 2 - 0.5, level + 0.14, lz + pair); }
      else for (let fold = 0; fold < 2 + (n % 3); fold++) put(plain(COLOURS[(n + fold * 2) % COLOURS.length], 0.95), 0.34, 0.045, 0.3, W / 2 - 0.45, level + 0.045 + fold * 0.05, lz);
    }
  }
  for (const end of [-2.9, 1.3]) put(wood, 0.5, 2.1, 0.04, W / 2 - 0.45, 1.05, end);
  solid(W / 2 - 0.45, -0.8, 0.55, 4.3, 2.2);
  // The counter at the back: a till, a stand of sunglasses, a tray of gold, and a tall mirror on the wall behind.
  put(wood, 2.6, 1.0, 0.6, 0, 0.5, -D / 2 + 1.5);
  put(glass, 2.5, 0.02, 0.56, 0, 1.01, -D / 2 + 1.5);
  put(dark, 0.36, 0.14, 0.4, 0.95, 1.09, -D / 2 + 1.5);
  put(chrome, 0.03, 0.4, 0.03, -0.9, 1.22, -D / 2 + 1.5);
  for (let row = 0; row < 3; row++) for (const side of [-1, 1]) { put(dark, 0.12, 0.035, 0.012, -0.9 + side * 0.09, 1.12 + row * 0.11, -D / 2 + 1.53); }
  const gold = plain(0xe6b83a, 0.25, { metalness: 0.9 });
  put(plain(0x1f2a44, 0.9), 0.5, 0.02, 0.3, -0.1, 1.03, -D / 2 + 1.5);
  for (let n = 0; n < 4; n++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14), gold); ring.rotation.x = Math.PI / 2; ring.position.set(-0.28 + n * 0.12, SLAB + 1.05, -D / 2 + 1.5); group.add(ring); }
  put(new THREE.MeshStandardMaterial({ color: 0xcfe6f2, roughness: 0.05, metalness: 0.9 }), 0.9, 1.9, 0.04, -1.6, 1.2, -D / 2 + 0.22);
  put(trim, 1.0, 2.0, 0.03, -1.6, 1.2, -D / 2 + 0.21);
  solid(0, -D / 2 + 1.5, 2.6, 0.6, 1.2);
  for (const lz of [-1.8, 1.2]) put(new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), 1.2, 0.04, 0.2, 0, H - 0.03, lz);
  const glow = new THREE.PointLight(0xfff0d8, 18, 11, 1.5);
  glow.position.set(0, SLAB + H - 0.6, 0);
  group.add(glow);
  solid(0, -D / 2 + 0.1, W, 0.2, H + 1);
  solid(-W / 2 + 0.1, 0, 0.2, D, H + 1);
  solid(W / 2 - 0.1, 0, 0.2, D, H + 1);
  addFloor(x - D / 2 - 0.15, x + D / 2 + 0.15, z - W / 2 - 0.15, z + W / 2 + 0.15, SLAB);
  addInterior(x - D / 2 + 0.3, x + D / 2 - 0.3, z - W / 2 + 0.3, z + W / 2 - 0.3, SLAB + H);
  const [cx, cz] = place(0, -D / 2 + 2.5), [kx, kz] = place(0, -D / 2 + 0.75);
  return { counter: { x: cx, z: cz }, keeper: { x: kx, z: kz, y: SLAB, facing: -Math.PI / 2, woman: true, skin: 'tan', special: true, name: 'Coco at Threads', say: 'Press E at the counter, darling. We will find you something.' } };
}

// --- Wearing things --------------------------------------------------------------------------------------
// A piece of his suit, dyed: its own folds, seams and shading are kept, and only the colour changes.
export function dyeSuit(model, outfit) {
  model.traverse((part) => {
    if (!part.isMesh || !part.material?.map) return;
    const which = /Top/i.test(part.name) ? 'top' : /Bottom/i.test(part.name) ? 'bottom' : /Footwear|Shoe/i.test(part.name) ? 'shoes' : null;
    if (!which) return;
    part.userData.asBought ??= part.material;
    const colour = outfit?.[which];
    if (colour === undefined) { part.material = part.userData.asBought; return; }
    if (!part.userData.undyed) { // the cloth with its colour taken out, leaving light and shade
      const image = part.userData.asBought.map.image, w = Math.min(1024, image.width), h = Math.round(image.height * w / image.width), canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h), d = pixels.data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const mean = sum / (d.length / 4) || 100;
      for (let i = 0; i < d.length; i += 4) { const light = Math.min(255, (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / mean * 190); d[i] = d[i + 1] = d[i + 2] = light; }
      ctx.putImageData(pixels, 0, 0);
      const old = part.userData.asBought.map, map = new THREE.CanvasTexture(canvas);
      Object.assign(map, { flipY: old.flipY, colorSpace: old.colorSpace, wrapS: old.wrapS, wrapT: old.wrapT });
      part.userData.undyed = part.userData.asBought.clone();
      part.userData.undyed.map = map;
    }
    part.material = part.userData.undyed.clone();
    part.material.color.set(colour);
  });
}
// Something to wear: returns the thing itself and the name of the bone it goes on.
export function makeAccessory(key) {
  const flat = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const gold = flat(0xe6b83a, 0.25, { metalness: 0.9 }), silver = flat(0xd0d4d8, 0.25, { metalness: 0.9 });
  const thing = new THREE.Group(), add = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; thing.add(mesh); return mesh; };
  if (key === 'shades') {
    const dark = flat(0x0c0d10, 0.12, { metalness: 0.7 });
    for (const side of [-1, 1]) { add(new THREE.BoxGeometry(0.056, 0.036, 0.012), dark, side * 0.035, 0.088, 0.114); add(new THREE.BoxGeometry(0.008, 0.008, 0.115), dark, side * 0.07, 0.094, 0.06); }
    add(new THREE.BoxGeometry(0.02, 0.008, 0.01), dark, 0, 0.098, 0.114);
    return { thing, bone: 'Head' };
  }
  if (key === 'movie') { // card frames, one red lens and one blue
    const card = flat(0xf4f2ea, 0.9), lens = (colour) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.1, transparent: true, opacity: 0.78, emissive: colour, emissiveIntensity: 0.25 });
    add(new THREE.BoxGeometry(0.158, 0.05, 0.006), card, 0, 0.088, 0.113);
    add(new THREE.BoxGeometry(0.056, 0.032, 0.008), lens(0xe01818), -0.037, 0.088, 0.115);
    add(new THREE.BoxGeometry(0.056, 0.032, 0.008), lens(0x1848e0), 0.037, 0.088, 0.115);
    for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.03, 0.115), card, side * 0.078, 0.09, 0.058);
    return { thing, bone: 'Head' };
  }
  if (key === 'tooth') { add(new THREE.BoxGeometry(0.011, 0.012, 0.006), silver, 0.011, 0.016, 0.1135); return { thing, bone: 'Head' }; } // one silver tooth, at the front
  if (key === 'earring') { add(new THREE.TorusGeometry(0.014, 0.004, 6, 12), gold, -0.083, 0.04, 0.012); return { thing, bone: 'Head' }; }
  if (key === 'chain') { // worn outside the jacket: a long loop of links lying on the chest, with a medallion at the bottom
    const links = 26;
    for (let n = 0; n < links; n++) {
      const round = n / links * Math.PI * 2, link = add(new THREE.TorusGeometry(0.011, 0.0042, 5, 10), gold, Math.sin(round) * 0.085, 0.085 + Math.cos(round) * 0.125, 0.128 + Math.cos(round) * -0.035);
      link.rotation.z = -round; link.rotation.y = n % 2 ? Math.PI / 2 : 0;           // each link turned across the last, as a chain is
    }
    add(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16), gold, 0, -0.065, 0.166).rotation.x = Math.PI / 2;
    return { thing, bone: 'Spine2' };
  }
  if (key === 'watch' || key === 'bracelet') {
    const metal = key === 'watch' ? gold : silver;
    add(new THREE.TorusGeometry(0.034, key === 'watch' ? 0.009 : 0.006, 6, 16), metal, 0, 0.235, 0).rotation.x = Math.PI / 2; // round the wrist (the bone runs down the forearm)
    if (key === 'watch') add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), flat(0xf4f0e0, 0.3), 0, 0.235, 0.036).rotation.x = Math.PI / 2;
    return { thing, bone: key === 'watch' ? 'LeftForeArm' : 'RightForeArm' };
  }
  if (key === 'pack') {
    const canvas = flat(0x6a6f4a, 0.95), leather = flat(0x6b4a30, 0.7);
    add(new THREE.BoxGeometry(0.3, 0.38, 0.14), canvas, 0, 0.02, -0.19);
    add(new THREE.BoxGeometry(0.22, 0.14, 0.05), canvas, 0, -0.06, -0.27);
    add(new THREE.BoxGeometry(0.31, 0.05, 0.15), leather, 0, 0.19, -0.19);
    for (const side of [-1, 1]) { add(new THREE.BoxGeometry(0.045, 0.4, 0.02), leather, side * 0.11, 0.04, 0.125); add(new THREE.BoxGeometry(0.045, 0.02, 0.27), leather, side * 0.11, 0.235, -0.01); }
    return { thing, bone: 'Spine2' };
  }
  return null;
}
