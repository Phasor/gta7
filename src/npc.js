// Other people in the world: men and women who wander the field.
// They can be shot. A wounded one runs up to the player and hits back: women
// slap him in the face, men punch him to the floor. One with no health left
// falls over, and a replacement appears somewhere else a few seconds later.
//
// The bodies and their standing, walking and running animations come from the
// same maker as the player's avatar (Ready Player Me), in public/models/people.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { turnBoneBy } from './player.js';
import { pushOut, floorAt, addObstacle, waterDepthAt, wind, rayToObstacle } from './world.js';
import { GANGS, POSTS } from './gangs.js';
import { sfx } from './sound.js';
import { FIGHTERS } from './boxing.js';
import { onJamaica } from './airport.js';
import { canCross, CROSSINGS } from './traffic.js';

const FOLDER = `${import.meta.env.BASE_URL}models/people/`;

// Who is out there. `clothes` turns the colours of the outfit round the colour
// wheel (in degrees) so the same body gives several different looks.
// `home` is where they hang about: the first six live round Palm Ave, and the
// rest among the skyscrapers of Miami.
const CITY_HUES = [0, 140, 200, 250, 90];
const NAMES = ['Maria', 'Dave', 'Carmen', 'Earl', 'Lucia', 'Hank', 'Rosa', 'Bobby', 'Gloria', 'Wayne', 'Ana', 'Travis', 'Marisol', 'Duke', 'Tina', 'Ray',
  'Yolanda', 'Cody', 'Esther', 'Luis', 'Barb', 'Mateo', 'Debbie', 'Chuck', 'Ines', 'Randy', 'Pilar', 'Otis', 'Shelly', 'Jorge', 'Dot', 'Buck', 'Nina', 'Clyde', 'Elena', 'Gus'];
// The crowd: 36 ordinary people. They are not tied to one place. Instead they are always
// somewhere on the pavements near the player (see "The crowd" below), so wherever he goes
// there are people about, and nobody far away has to be worked out or drawn.
// Every one of them is different: their own clothes, shoes, hair and skin (one of nine outfits for the men and nine
// for the women), their own height and build, perhaps glasses, a hat, a moustache or earrings; and their own temper.
const TEMPERS = ['calm', 'timid', 'hothead', 'friendly', 'grumpy', 'tough'];
const PEOPLE = Array.from({ length: 36 }, (_, i) => ({
  kind: i % 2 ? 'man' : 'woman',
  clothes: CITY_HUES[(i * 2 + (i % 2)) % 5],
  look: Math.floor(i / 2) % 9,
  face: i,
  height: 0.86 + (i * 7 % 11) * 0.022,                                // from short to tall
  build: [0.86, 0.92, 0.97, 1.0, 1.04, 1.1, 1.18, 1.27, 0.9][i * 5 % 9], // from slight to broad
  belly: [1, 1, 1.12, 1, 1.3, 1, 1.2, 1.42, 1][i * 5 % 9],            // and some carry more round the middle than others
  temper: TEMPERS[(i * 5 + Math.floor(i / 6)) % 6],
  stream: true,
  name: NAMES[i],
}));
// The two outside Snappy's burger bar, at the end of Brew St: Chad (tanned) and Dre (black). See "The two outside Snappy's" below.
PEOPLE.push(
  { kind: 'man', clothes: 200, height: 1.0, build: 1.02, temper: 'hothead', name: 'Chad', duo: 'tan', skin: 'tan', home: [643, -72] },
  { kind: 'man', clothes: 0, height: 1.06, build: 1.14, temper: 'tough', name: 'Dre', duo: 'dark', skin: 'dark', home: [644.4, -72.7] },
);
const LOOKS = {
  man: [
    { top: 0xd9281e, bottom: 0x2a3f6a, shoes: 0xf2f0ea, hair: 0x1a1410 },
    { top: 0xf4f2ea, bottom: 0x8a7a5a, shoes: 0x6b4a30, hair: 0x6a4a24, skin: 'tan' },
    { top: 0x2f8fd0, bottom: 0x16181c, shoes: 0x16181c, hair: 0xd9b866 },
    { top: 0xffd21a, bottom: 0x3a4a2a, shoes: 0xd9281e, hair: 0x16181c, skin: 'dark' },
    { top: 0x3fa85a, bottom: 0xd9d2c0, shoes: 0x2a5fb0, hair: 0xb0522a },
    { top: 0x22252b, bottom: 0x4a5568, shoes: 0xf2f0ea, hair: 0x9a9a9a },
    { top: 0xff8a3a, bottom: 0x2a3f6a, shoes: 0x6b4a30, hair: 0x3a2414, skin: 'dark' },
    { top: 0x8a4fd0, bottom: 0x16181c, shoes: 0xf2f0ea, hair: 0x1a1410, skin: 'tan' },
    { top: 0x3fe0d8, bottom: 0xf4f2ea, shoes: 0x8a7a5a, hair: 0xe6e2d8 },
  ],
  woman: [
    { top: 0xff5fa2, bottom: 0x2a3f6a, shoes: 0xf2f0ea, hair: 0x3a2414 },
    { top: 0xf4f2ea, bottom: 0xd9281e, shoes: 0xd9281e, hair: 0x16181c, skin: 'dark' },
    { top: 0x3fa8ff, bottom: 0xf4f2ea, shoes: 0x8a7a5a, hair: 0xe0c070 },
    { top: 0xffd21a, bottom: 0x16181c, shoes: 0x16181c, hair: 0xb0522a },
    { top: 0x2fb3a8, bottom: 0x6a4a8a, shoes: 0xf2f0ea, hair: 0x1a1410, skin: 'tan' },
    { top: 0xd9281e, bottom: 0x4a5568, shoes: 0x16181c, hair: 0xd9d4cc },
    { top: 0x8a4fd0, bottom: 0xd9d2c0, shoes: 0x6b4a30, hair: 0x6a4a24, skin: 'dark' },
    { top: 0xff8a3a, bottom: 0x2a5f3a, shoes: 0xf2c230, hair: 0x16181c },
    { top: 0x16181c, bottom: 0xff5fa2, shoes: 0xff5fa2, hair: 0xc04a8a, skin: 'tan' },
  ],
};

const WALK_SPEED = 1.4;
const RUN_SPEED = 4.2;
const HEALTH = 100;
const DAMAGE = 34;        // three shots
const RADIUS = 0.35;      // the body counts as an upright cylinder for bullets
const HEIGHT = 1.75;
const RESPAWN_TIME = 7;
const GANG_RESPAWN = 45;   // a gang member who is shot is replaced after this long

// Four armed members for each gang, standing on their turf.
for (const [key, gang] of Object.entries(GANGS)) {
  POSTS.forEach(([px, pz], i) => PEOPLE.push({
    kind: 'man', clothes: gang.clothes, height: 0.98 + i * 0.025, gang: key,
    post: [gang.turf[0] + px, gang.turf[1] - gang.front * pz],
  }));
}
// The boxers at the Miami Fight Club, who wait beside the ring until someone challenges them.
FIGHTERS.forEach((fighter, i) => PEOPLE.push({ kind: 'man', clothes: fighter.clothes, height: fighter.height, fighter: i, home: fighter.post }));
const STRIKE_RANGE = 0.8; // how close they get before swinging
const STRIKE_TIME = 0.68; // seconds for the whole swing: drawn back, thrown, followed through, and brought back

// --- Loading -----------------------------------------------------------------

// Animations are recorded moving forward; keep the character on the spot (the
// game moves it instead) by removing the steady drift from the hips.
function onTheSpot(clip, name) {
  for (const track of clip.tracks) {
    if (!track.name.endsWith('Hips.position')) continue;
    const v = track.values, last = v.length - 3, length = track.times[track.times.length - 1] || 1;
    const drift = [v[last] - v[0], v[last + 1] - v[1], v[last + 2] - v[2]];
    for (let i = 0; i < track.times.length; i++) {
      const part = track.times[i] / length;
      for (let axis = 0; axis < 3; axis++) v[i * 3 + axis] -= drift[axis] * part;
    }
  }
  clip.name = name;
  return clip;
}

// A copy of a material with the outfit's colours changed: coloured cloth is turned
// round the colour wheel and white cloth is dyed. Skin, hair and anything else in
// the brown-to-peach range is left alone.
const recoloured = new Map();
function recolour(material, degrees) {
  const image = material.map?.image;
  if (!degrees || !image) return material;
  // Whole outfits in one colour: a prisoner's orange overalls, a lifeguard's red kit, and the four people in the vault job.
  const dyeHue = { prison: 0.07, lifeguard: 0.995, zora: 0.78, spike: 0.34, baron: 0.99, joe: 0.12, doctor: 0.55, army: 0.21 }[degrees];
  const fatigues = degrees === 'army'; // (olive drab: dull and dark)
  const whiteCoat = degrees === 'doctor';
  const cacheKey = material.uuid + ':' + degrees; // repainting is slow, so each outfit is only made once
  if (recoloured.has(cacheKey)) return recoloured.get(cacheKey);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = pixels.data, colour = new THREE.Color(), hsl = {};
  const dye = new THREE.Color().setHSL(degrees / 360, 0.55, 0.62);
  for (let i = 0; i < d.length; i += 4) {
    colour.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255).getHSL(hsl);
    const skinOrHair = hsl.h < 0.14 || hsl.h > 0.97;
    if (skinOrHair && hsl.s >= 0.08) continue;
    if (dyeHue !== undefined) colour.setHSL(dyeHue, whiteCoat ? 0.06 : fatigues ? 0.4 : 0.95, whiteCoat ? 0.62 + hsl.l * 0.32 : fatigues ? 0.14 + hsl.l * 0.3 : 0.3 + hsl.l * 0.35);
    else if (hsl.s >= 0.08) colour.setHSL((hsl.h + degrees / 360) % 1, hsl.s, hsl.l); // coloured cloth: new colour
    else colour.multiply(dye);                                                   // white or grey cloth: dyed
    d[i] = colour.r * 255; d[i + 1] = colour.g * 255; d[i + 2] = colour.b * 255;
  }
  ctx.putImageData(pixels, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.flipY = material.map.flipY;
  map.colorSpace = material.map.colorSpace;
  map.wrapS = material.map.wrapS;
  map.wrapT = material.map.wrapT;
  const copy = material.clone();
  copy.map = map;
  recoloured.set(cacheKey, copy);
  return copy;
}

// Which part of the body each bit of somebody's picture belongs to: 1 shoes, 2 legs, 3 head, 4 the top half.
// (Everybody is one mesh with one picture wrapped round it, so this is worked out from which bone moves each triangle.)
const regionMasks = new Map();
function regionMask(part, w, h, flip) {
  const key = `${part.geometry.uuid}:${w}`;
  if (regionMasks.has(key)) return regionMasks.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const g = part.geometry, uv = g.attributes.uv, index = g.index, bone = g.attributes.skinIndex, weight = g.attributes.skinWeight, bones = part.skeleton?.bones || [];
  const regionOf = (v) => {
    let best = 0, most = -1;
    for (let k = 0; k < 4; k++) { const wgt = weight.getComponent(v, k); if (wgt > most) { most = wgt; best = bone.getComponent(v, k); } }
    const name = bones[best]?.name || '';
    return /Foot|Toe/.test(name) ? 1 : /Leg|Hips/.test(name) ? 2 : /Head|Neck|Eye/.test(name) ? 3 : 4;
  };
  const count = index ? index.count : uv.count;
  for (let n = 0; n < count; n += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (index ? index.getX(n + k) : n + k)), region = Math.max(regionOf(a), regionOf(b) === regionOf(c) ? regionOf(b) : 0) || regionOf(a);
    ctx.fillStyle = ctx.strokeStyle = `rgb(${region * 50},0,0)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const v of [a, b, c]) { const x = uv.getX(v) * w, y = (flip ? 1 - uv.getY(v) : uv.getY(v)) * h; if (v === a) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const data = ctx.getImageData(0, 0, w, h).data, regions = new Uint8Array(w * h);
  for (let i = 0; i < regions.length; i++) { const id = Math.round(data[i * 4] / 50); regions[i] = Math.abs(data[i * 4] - id * 50) < 10 ? id : 0; }
  regionMasks.set(key, regions);
  return regions;
}
// Where on the head each bit of the picture is. For every point of the head (and the eyeballs) this works out where
// it sits, measured from the middle of the head bone (x across, y up, z out through the face); and from that, for every
// pixel of the picture that is on the head, the same. With that, a cheek can be told from a chin, and a brow from a lip.
const headPoints = new Map(), headMaps = new Map(), headAt = new THREE.Vector3();
function headVerts(part) {
  const g = part.geometry, key = g.uuid;
  if (headPoints.has(key)) return headPoints.get(key);
  const bones = part.skeleton?.bones || [], head = bones.findIndex((bone) => bone.name === 'Head'), eye = bones.find((bone) => bone.name === 'LeftEye');
  let out = null;
  if (head >= 0 && eye && eye.parent === bones[head] && g.attributes.skinIndex) {
    const toHead = new THREE.Matrix4().multiplyMatrices(part.skeleton.boneInverses[head], part.bindMatrix);
    const position = g.attributes.position, skinIndex = g.attributes.skinIndex, skinWeight = g.attributes.skinWeight, count = position.count;
    const local = new Float32Array(count * 3), is = new Uint8Array(count); // is: 0 not the head, 1 the head, 2 an eyeball
    const ex = Math.abs(eye.position.x), ey = eye.position.y, ez = eye.position.z;
    let browZ = -9, mouthZ = -9, eyeFront = -9, lipZ = -9;
    for (let v = 0; v < count; v++) {
      let best = 0, most = -1;
      for (let k = 0; k < 4; k++) { const weight = skinWeight.getComponent(v, k); if (weight > most) { most = weight; best = skinIndex.getComponent(v, k); } }
      const name = bones[best]?.name || '';
      is[v] = /Eye/.test(name) ? 2 : /^Head/.test(name) ? 1 : 0;
      if (!is[v]) continue;
      headAt.fromBufferAttribute(position, v).applyMatrix4(toHead);
      local[v * 3] = headAt.x; local[v * 3 + 1] = headAt.y; local[v * 3 + 2] = headAt.z;
      const u = Math.abs(headAt.x), dy = headAt.y - ey;
      if (is[v] === 2) eyeFront = Math.max(eyeFront, headAt.z);
      else if (Math.abs(u - ex) < 0.014 && dy > 0.01 && dy < 0.022) browZ = Math.max(browZ, headAt.z);
      else if (u < 0.012 && dy > -0.072 && dy < -0.06) mouthZ = Math.max(mouthZ, headAt.z);
      else if (u > 0.008 && u < 0.02 && dy > -0.058 && dy < -0.048) lipZ = Math.max(lipZ, headAt.z);
    }
    out = { local, is, ex, ey, ez, browZ: browZ > -9 ? browZ : ez + 0.02, mouthZ: mouthZ > -9 ? mouthZ : ez + 0.0125, eyeFront: eyeFront > -9 ? eyeFront : ez + 0.012, lipZ: lipZ > -9 ? lipZ : ez + 0.024 };
  }
  headPoints.set(key, out);
  return out;
}
function headMap(part, w, h, flip) {
  const key = part.geometry.uuid + ':' + w;
  if (headMaps.has(key)) return headMaps.get(key);
  const verts = headVerts(part);
  let out = null;
  if (verts) {
    const g = part.geometry, uv = g.attributes.uv, index = g.index, { local, is } = verts;
    const pos = new Float32Array(w * h * 3).fill(NaN), eye = new Uint8Array(w * h);
    const count = index ? index.count : uv.count;
    for (let n = 0; n < count; n += 3) {
      const a = index ? index.getX(n) : n, b = index ? index.getX(n + 1) : n + 1, c = index ? index.getX(n + 2) : n + 2;
      if (!is[a] || !is[b] || !is[c]) continue;
      const ax = uv.getX(a) * w, ay = (flip ? 1 - uv.getY(a) : uv.getY(a)) * h, bx = uv.getX(b) * w, by = (flip ? 1 - uv.getY(b) : uv.getY(b)) * h, cx = uv.getX(c) * w, cy = (flip ? 1 - uv.getY(c) : uv.getY(c)) * h;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const eyeball = is[a] === 2 && is[b] === 2 && is[c] === 2;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)) + 1), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const wb = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / area, wc = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area, wa = 1 - wb - wc;
        if (wa < -0.12 || wb < -0.12 || wc < -0.12) continue; // (a little over the edge, so that no seam is left out)
        const inside = wa >= 0 && wb >= 0 && wc >= 0, i = y * w + x;
        if (!inside && pos[i * 3] === pos[i * 3]) continue;   // (somebody else's pixel already)
        for (let k = 0; k < 3; k++) pos[i * 3 + k] = wa * local[a * 3 + k] + wb * local[b * 3 + k] + wc * local[c * 3 + k];
        eye[i] = eyeball ? 1 : 0;
      }
    }
    out = { pos, eye, ...verts };
  }
  headMaps.set(key, out);
  return out;
}
// Somebody's own outfit: the top, the legs and the shoes each dyed their own colour (keeping the folds and shading
// of the cloth), the hair its own colour, and the skin its own tone.
const dressed = new Map();
function dress(part, person) {
  const material = part.material, image = material.map?.image, look = LOOKS[person.kind]?.[person.look];
  if (!image || !look || !part.geometry.attributes.skinIndex) return recolour(material, person.clothes);
  const key = `${material.uuid}:${person.kind}:${person.look}`;
  if (dressed.has(key)) return dressed.get(key);
  const w = Math.min(1024, image.width), h = Math.round(image.height * w / image.width);
  const regions = regionMask(part, w, h, material.map.flipY);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h), d = pixels.data;
  // What each pixel is: 0 leave alone, 1 shoes, 2 legs' cloth, 3 hair, 4 the top's cloth, 5 skin, 6 a painted eyebrow
  // (painted over with skin: they have real ones now, that move), 7 an eyeball.
  const what = new Uint8Array(w * h), sum = [0, 0, 0, 0, 0], many = [0, 0, 0, 0, 0];
  const face = headMap(part, w, h, material.map.flipY), P = face?.pos, ex = face?.ex, ey = face?.ey, ez = face?.ez;
  const bare = [0, 0, 0, 0]; // the skin of the face as it is in the picture, added up
  if (P) for (let i = 0; i < what.length; i++) {
    if (regions[i] !== 3 || P[i * 3] !== P[i * 3] || P[i * 3 + 2] - ez < -0.035) continue;
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], high = Math.max(r, g, b), low = Math.min(r, g, b);
    if (r > g && g >= b && high >= 70 && high - low >= 18) { bare[0] += r; bare[1] += g; bare[2] += b; bare[3]++; }
  }
  const bareLum = bare[3] ? (0.299 * bare[0] + 0.587 * bare[1] + 0.114 * bare[2]) / bare[3] / 255 : 0.6;
  for (let i = 0; i < what.length; i++) {
    const region = regions[i];
    if (!region) continue;
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], high = Math.max(r, g, b), low = Math.min(r, g, b), lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const warm = r > g && g >= b && high >= 70 && high - low >= 18;
    let kind = region;
    if (region === 3) kind = lum < 0.3 || (!warm && lum < 0.5) ? 3 : warm ? 5 : 0;      // on the head: hair and eyebrows, skin, or (teeth, eyes) left alone
    if (region === 3 && P && P[i * 3] === P[i * 3]) {
      const u = Math.abs(P[i * 3]), dy = P[i * 3 + 1] - ey, front = P[i * 3 + 2] - ez > -0.035;
      if (face.eye[i]) kind = 7;                                                           // an eyeball
      else if (front && dy > 0.0085 && dy < 0.04 && u < ex + 0.036 && (kind === 3 || lum < bareLum * 0.88)) kind = 6; // a painted eyebrow
      else if (front && dy <= 0.0085 && u < 0.07 && kind === 3) kind = 0;                   // eyelashes, nostrils, the line of the mouth: dark, but not hair
    }
    else if (region !== 1 && warm && lum >= 0.3) kind = 5;                              // bare arms, hands, neck, legs
    what[i] = kind;
    if (kind && kind < 5) { sum[kind] += lum; many[kind]++; }
  }
  const tones = [null, look.shoes, look.bottom, look.hair, look.top].map((hex) => (hex === undefined || hex === null ? null : new THREE.Color(hex))), skin = SKIN[look.skin ?? OTHER_TONES[(person.look * 2 + (person.kind === 'man' ? 1 : 0)) % OTHER_TONES.length]];
  // Skin is not one flat colour. It is ruddier in some places and sallower in others, a touch warmer where the blood
  // is near the surface, and it carries the odd freckle and mole.
  const faceTone = [0, 0, 0, 0]; // the colour of the skin of the face, added up
  // Who this is, as far as their face goes: grey or white hair means lines; some of the men have not shaved; some have a mole.
  const hairHsl = tones[3] ? tones[3].getHSL({}) : { s: 1, l: 0 }, old = hairHsl.s < 0.2 && hairHsl.l > 0.5, man = person.kind === 'man';
  const stubbly = man && person.look % 3 === 0, mole = (person.look * 7 + (man ? 3 : 0)) % 11, moleX = (mole % 2 ? 1 : -1) * (0.03 + (mole % 5) * 0.005), moleY = -0.03 - (mole % 4) * 0.011;
  const beard = tones[3] ? [tones[3].r * 90 + 30, tones[3].g * 90 + 30, tones[3].b * 90 + 30] : [50, 45, 42];
  const hump = (du, dv, wide, tall) => Math.exp(-(du * du) / (wide * wide) - (dv * dv) / (tall * tall));
  const line = (off, thick) => Math.max(0, 1 - Math.abs(off) / thick);
  const toSegment = (u, v, ax, ay, bx, by) => { const t = Math.max(0, Math.min(1, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(u - ax - t * (bx - ax), v - ay - t * (by - ay)); };
  const mottle = (x, y) => Math.sin(x * 0.045 + Math.sin(y * 0.031) * 2.1) * Math.cos(y * 0.052 + Math.sin(x * 0.027) * 1.7);
  for (let i = 0; i < what.length; i++) {
    const kind = what[i];
    if (!kind) continue;
    if (kind === 7) continue;                                                             // (eyes are left as they are)
    if (kind === 5 || kind === 6) {
      const x = i % w, y = (i / w) | 0, patch = mottle(x, y), fine = ((x * 73856093) ^ (y * 19349663)) & 1023;
      let r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      if (kind === 6 && bare[3]) { r = bare[0] / bare[3] * 0.9; g = bare[1] / bare[3] * 0.88; b = bare[2] / bare[3] * 0.87; } // where an eyebrow was painted: skin
      if (skin) { r *= skin[0]; g *= skin[1]; b *= skin[2]; }
      if (P && regions[i] === 3 && P[i * 3] === P[i * 3]) {
        // The face. Blood shows through at the cheeks, the nose, the ears and the chin; the skin under the eyes is
        // thin and darker; the lips have a colour of their own. And then whatever the years have done.
        const u = Math.abs(P[i * 3]), dy = P[i * 3 + 1] - ey, dz = P[i * 3 + 2] - ez, front = Math.min(1, Math.max(0, (dz + 0.05) / 0.03));
        const ear = u > 0.074 && dz > -0.12 && dz < -0.045 && dy > -0.045 && dy < 0.03 ? 0.8 : 0;
        const red = (0.95 * hump(u - ex - 0.014, dy + 0.045, 0.024, 0.022) + 0.75 * hump(u, dy + 0.036, 0.016, 0.016) + 0.35 * hump(u, dy + 0.105, 0.022, 0.016)) * front + ear;
        const lip = Math.exp(-(((u / 0.027) ** 2 + ((dy + 0.066) / 0.0085) ** 2) ** 1.5)) * front;
        let shade = (old ? 0.95 : 0.5) * hump(u - ex, dy + 0.0165, 0.016, 0.0065) * front;                          // under the eyes
        shade += (old ? 0.75 : 0.22) * line(toSegment(u, dy, 0.021, -0.037, 0.034, -0.073), 0.0016) * front;         // the fold from nose to mouth
        if (old) {
          if (u < 0.05 && dz > -0.03) for (const up of [0.036, 0.046, 0.056]) shade += 0.6 * line(dy - up - 0.002 * Math.cos(u * 70), 0.0013); // the forehead
          const out = u - ex - 0.017;
          if (out > 0 && out < 0.016) for (const fan of [-0.55, 0, 0.55]) shade += 0.55 * line(dy - fan * out, 0.0011) * front;                // the corners of the eyes
          shade += 0.4 * line(dy + 0.022 + 0.3 * Math.abs(u - ex), 0.0012) * (Math.abs(u - ex) < 0.014 ? 1 : 0) * front;                       // bags
          if (fine > 1016) shade += 0.5;                                                                                                        // the odd spot
        }
        if (mole < 6) shade += 1.6 * hump(P[i * 3] - moleX, dy - moleY, 0.0024, 0.0024) * front;                     // a mole
        r *= 1 + 0.1 * red; g *= 1 - 0.07 * red; b *= 1 - 0.09 * red;
        r *= 1 + 0.05 * lip; g *= 1 - (man ? 0.17 : 0.1) * lip; b *= 1 - (man ? 0.14 : 0.08) * lip;
        const dim = Math.min(0.62, 0.3 * shade);
        r *= 1 - dim * 0.9; g *= 1 - dim; b *= 1 - dim * 0.95;
        if (stubbly && lip < 0.25) { // not shaved today: the jaw, the chin, the upper lip
          const jaw = Math.min(1, Math.max(0, (-0.044 - dy) / 0.012)) * Math.min(1, Math.max(0, (dy + 0.15) / 0.02)) * Math.min(1, Math.max(0, (dz + 0.085) / 0.03)) * Math.min(1, Math.max(0, (0.085 - u) / 0.02));
          const grow = jaw * ((fine & 7) < 3 ? 0.34 : 0.15);
          r += (beard[0] - r) * grow; g += (beard[1] - g) * grow; b += (beard[2] - b) * grow;
        }
      }
      r *= 1.02 + patch * 0.05; g *= 1 + patch * 0.015; b *= 1 - patch * 0.03;          // ruddy here, sallow there
      if (fine < 3) { r *= 0.72; g *= 0.62; b *= 0.55; }                                  // a freckle
      else { const grain = 0.985 + (fine & 31) / 31 * 0.03; r *= grain; g *= grain; b *= grain; } // pores: never perfectly smooth
      d[i * 4] = Math.min(255, r); d[i * 4 + 1] = Math.min(255, g); d[i * 4 + 2] = Math.min(255, b);
      if (regions[i] === 3) { faceTone[0] += d[i * 4]; faceTone[1] += d[i * 4 + 1]; faceTone[2] += d[i * 4 + 2]; faceTone[3]++; }
      continue;
    }
    const tone = tones[kind];
    if (!tone) continue;
    const lum = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255, mean = sum[kind] / Math.max(1, many[kind]) || 0.3;
    const f = Math.min(1.5, Math.max(0.14, lum / mean * 0.8)) * 255;                      // as light or dark as it was, compared with the rest of that garment
    d[i * 4] = Math.min(255, tone.r * f); d[i * 4 + 1] = Math.min(255, tone.g * f); d[i * 4 + 2] = Math.min(255, tone.b * f);
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  Object.assign(map, { flipY: material.map.flipY, colorSpace: material.map.colorSpace, wrapS: material.map.wrapS, wrapT: material.map.wrapT });
  const copy = material.clone();
  copy.map = map;
  if (faceTone[3]) copy.userData.skin = [faceTone[0] / faceTone[3] / 255, faceTone[1] / faceTone[3] / 255, faceTone[2] / faceTone[3] / 255];
  if (P) copy.userData.brows = true; // (the painted eyebrows are gone: this face wants real ones)
  if (!material.roughnessMap) { // skin has a soft sheen to it, hair and leather shine, and cloth is dull
    const sheen = document.createElement('canvas'), sw = w >> 1, sh = h >> 1;
    sheen.width = sw; sheen.height = sh;
    const ink = sheen.getContext('2d'), shine = ink.createImageData(sw, sh), s = shine.data, GLOSS = [215, 120, 235, 125, 235, 118, 118, 22]; // by what it is: nothing, shoes, legs, hair, top, skin, (skin where a brow was), an eyeball: wet
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const n = (y * sw + x) * 4, kind = what[(y * 2) * w + x * 2]; s[n] = 255; s[n + 1] = GLOSS[kind] + (kind === 5 || kind === 6 ? ((x * 31 + y * 17) & 15) - 8 : 0); s[n + 2] = 0; s[n + 3] = 255; }
    ink.putImageData(shine, 0, 0);
    const rough = new THREE.CanvasTexture(sheen);
    Object.assign(rough, { flipY: material.map.flipY, wrapS: material.map.wrapS, wrapT: material.map.wrapT, colorSpace: THREE.NoColorSpace });
    copy.roughnessMap = rough;
    copy.roughness = 1;
  }
  dressed.set(key, copy);
  return copy;
}
// Things that make one face different from the next: glasses or sunglasses, a moustache, a hat, earrings.
function addFace(model, person) {
  const head = model.getObjectByName('Head'), i = person.face;
  if (!head) return;
  const flat = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const wear = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); head.add(mesh); return mesh; };
  const hairTone = LOOKS[person.kind][person.look].hair;
  // Hair long enough to move: worn loose to the shoulders. Each lock hangs from a pivot of its own,
  // so it can swing as they walk and lift in the wind.
  {
    const locks = [], strand = flat(hairTone, 0.85);
    const lock = (parent, x, y, z, length, thick, wide = thick) => { const pivot = new THREE.Group(); pivot.position.set(x, y, z); const hank = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick * 0.72, length, 7), strand); hank.scale.z = wide / thick; hank.position.y = -length / 2; hank.castShadow = true; pivot.add(hank); parent.add(pivot); locks.push({ pivot, lean: 0, gain: 1, phase: x * 40 + locks.length }); return pivot; };
    if (person.kind === 'woman' && i % 3 === 1) {   // loose, to the shoulders: a curtain of locks round the back of the head
      for (let n = 0; n < 15; n++) { const round = (n - 7) / 7 * 1.8; lock(head, Math.sin(round) * 0.1, 0.115, -Math.cos(round) * 0.094, 0.19 + (n % 3) * 0.02, 0.024, 0.007).rotation.y = -round; locks[locks.length - 1].lean = 0.06; }
    }
    if (locks.length) model.userData.hair = locks;
  }
  if (i % 5 === 1) { // sunglasses
    const dark = flat(0x0c0d10, 0.15, { metalness: 0.6 });
    for (const side of [-1, 1]) { wear(new THREE.BoxGeometry(0.052, 0.034, 0.012), dark, side * 0.034, 0.088, 0.112); wear(new THREE.BoxGeometry(0.008, 0.008, 0.11), dark, side * 0.068, 0.092, 0.06); }
    wear(new THREE.BoxGeometry(0.02, 0.008, 0.01), dark, 0, 0.096, 0.112);
  } else if (i % 7 === 2) { // glasses
    const wire = flat(0x2a2a2e, 0.3, { metalness: 0.7 });
    for (const side of [-1, 1]) { wear(new THREE.TorusGeometry(0.024, 0.004, 6, 16), wire, side * 0.034, 0.088, 0.112); wear(new THREE.BoxGeometry(0.006, 0.006, 0.11), wire, side * 0.064, 0.09, 0.06); }
    wear(new THREE.BoxGeometry(0.02, 0.005, 0.005), wire, 0, 0.092, 0.112);
  }
  if (person.kind === 'man' && i % 3 === 0) { // a moustache: two halves that follow the lip round, not a block stuck on the front
    let skinned = null;
    model.traverse((part) => { if (part.isSkinnedMesh && part.skeleton?.bones.some((bone) => bone.name === 'Head')) skinned = part; });
    const at = skinned ? headVerts(skinned) : null, paint = flat(new THREE.Color(hairTone).multiplyScalar(0.85), 0.9);
    for (const side of [-1, 1]) { const half = wear(new THREE.SphereGeometry(1, 12, 8), paint, side * 0.0135, (at ? at.ey - 0.0535 : 0.034), (at ? at.lipZ - 0.0012 : 0.108)); half.scale.set(0.0155, 0.0042, 0.0036); half.rotation.set(0, side * 0.42, -side * 0.16); }
  }
  if (person.kind === 'woman' && i % 4 === 0) for (const side of [-1, 1]) wear(new THREE.TorusGeometry(0.018, 0.004, 6, 12), flat(0xe6b83a, 0.3, { metalness: 0.8 }), side * 0.082, 0.04, 0.012); // gold hoops
  const cloth = [0xd9281e, 0x2a5fb0, 0xf4f2ea, 0x16181c, 0x3fa85a, 0xffd21a][i % 6];
  if (i % 9 === 4) {        // a baseball cap
    wear(new THREE.SphereGeometry(0.118, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), flat(cloth, 0.8), 0, 0.125, 0.005);
    wear(new THREE.BoxGeometry(0.14, 0.01, 0.1), flat(cloth, 0.8), 0, 0.14, 0.14);
  } else if (i % 9 === 7) { // a straw sun hat
    wear(new THREE.CylinderGeometry(0.24, 0.25, 0.012, 20), flat(0xe6c86a, 0.95), 0, 0.185, 0.01);
    wear(new THREE.CylinderGeometry(0.105, 0.115, 0.09, 16), flat(0xe6c86a, 0.95), 0, 0.23, 0.01);
    wear(new THREE.CylinderGeometry(0.117, 0.117, 0.022, 16), flat(cloth, 0.8), 0, 0.198, 0.01);
  } else if (i % 9 === 0 && i) { // a woolly hat
    wear(new THREE.SphereGeometry(0.124, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), flat(cloth, 1), 0, 0.118, 0.0);
  }
}
// A copy of a material with the skin made darker: 'dark' or 'tan'. Clothes are left as they are.
const SKIN = { dark: [0.4, 0.36, 0.34], tan: [0.72, 0.64, 0.56], deep: [0.3, 0.26, 0.25], brown: [0.56, 0.48, 0.43], olive: [0.88, 0.8, 0.68], pale: [1.04, 1.0, 0.98] };
const OTHER_TONES = [null, 'olive', 'pale', 'brown', null, 'deep']; // for the looks that do not say
function reskin(material, tone) {
  const image = material.map?.image;
  if (!image || !SKIN[tone]) return material;
  const cacheKey = `${material.uuid}:skin:${tone}`;
  if (recoloured.has(cacheKey)) return recoloured.get(cacheKey);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height), d = pixels.data, [r, g, b] = SKIN[tone];
  for (let i = 0; i < d.length; i += 4) {
    const high = Math.max(d[i], d[i + 1], d[i + 2]), low = Math.min(d[i], d[i + 1], d[i + 2]);
    // Skin is the warm, light part of the picture: more red than green, more green than blue.
    if (high < 70 || high - low < 18 || !(d[i] > d[i + 1] && d[i + 1] >= d[i + 2])) continue;
    d[i] *= r; d[i + 1] *= g; d[i + 2] *= b;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  Object.assign(map, { flipY: material.map.flipY, colorSpace: material.map.colorSpace, wrapS: material.map.wrapS, wrapT: material.map.wrapT });
  const copy = material.clone();
  copy.map = map;
  recoloured.set(cacheKey, copy);
  return copy;
}
// The crowd are darker-skinned while they are on Jamaica, and as they were on the mainland.
function setSkin(npc, island) {
  if (npc.ownSkin || !!npc.island === island) return; // (somebody with their own skin tone keeps it)
  npc.island = island;
  npc.model.traverse((part) => {
    if (!part.isMesh) return;
    part.userData.mainland ??= part.material;
    part.material = island ? reskin(part.userData.mainland, npc.tone) : part.userData.mainland;
  });
  if (npc.face) npc.face.lidPaint.color.copy(npc.face.lidTone).multiply(island && SKIN[npc.tone] ? faceTint.setRGB(...SKIN[npc.tone]) : faceTint.setRGB(1, 1, 1));
}

async function loadKind(loader, kind) {
  const [body, idle, walk, run] = await Promise.all(
    ['', '_idle', '_walk', '_run'].map((part) => loader.loadAsync(`${FOLDER}${kind}${part}.glb`))
  );
  body.scene.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = true;
      part.frustumCulled = false; // animated meshes can be wrongly hidden otherwise
    }
  });
  return {
    scene: body.scene,
    clips: [onTheSpot(idle.animations[0], 'Idle'), onTheSpot(walk.animations[0], 'Walk'), onTheSpot(run.animations[0], 'Run')].map((clip) => { clip.tracks = clip.tracks.filter((track) => !track.name.endsWith('.scale')); return clip; }), // (nobody's shape is changed by the way they walk)
  };
}

// Put an NPC somewhere new near `around`, alive and standing.
function place(npc, around) {
  clearGore(npc);
  const angle = Math.random() * Math.PI * 2, distance = 12 + Math.random() * 35;
  const limit = npc.halfMap - 2;
  npc.group.position.set(
    THREE.MathUtils.clamp(around.x + Math.cos(angle) * distance, -limit, limit), 0,
    THREE.MathUtils.clamp(around.z + Math.sin(angle) * distance, -limit, limit)
  );
  pushOut(npc.group.position, 0.6); // not inside a building
  if (npc.post) npc.group.position.copy(npc.post); // gang members always come back to their turf
  npc.group.rotation.y = Math.random() * Math.PI * 2;
  npc.tilt.rotation.set(0, 0, 0);
  npc.tilt.position.y = 0;
  if (npc.deathPose) { // straighten out the limbs from the last fall
    for (const { bone, from } of npc.deathPose) bone.quaternion.copy(from);
    npc.deathPose = null;
  }
  Object.assign(npc, { health: HEALTH, state: 'idle', timer: 1 + Math.random() * 4, fall: 0, notice: null, grudge: null, hold: null, calling: 0, tired: 0, look: null, reel: null, hungUp: false, bolt: 0 });
}

// Choose somewhere to stroll to, `near`..`far` metres away.
function wander(npc, near, far) {
  const position = npc.group.position;
  const angle = Math.random() * Math.PI * 2, distance = near + Math.random() * (far - near);
  const limit = npc.halfMap - 2;
  npc.target.set(
    THREE.MathUtils.clamp(position.x + Math.cos(angle) * distance, -limit, limit), 0,
    THREE.MathUtils.clamp(position.z + Math.sin(angle) * distance, -limit, limit)
  );
  npc.state = 'walk';
  npc.timer = 15; // give up if something is in the way
}

// testSpot: if given, the first NPC stands still there (used for checking things work).
// testKind: 'man' or 'woman', which of them that first NPC should be.
// cashierSpots: a list of { x, z, facing }, each of which gets a shopkeeper. They
// never leave their spot; they just stand at the till and turn their head to watch the player.
// officerPosts: a list of { x, z, facing }. Each gets a uniformed police officer who
// stands guard there, chases the player when he is wanted, and walks back afterwards.
export function createNpcs(scene, halfMap, testSpot, testKind, cashierSpots, officerPosts) {
  const npcs = [];
  const loader = new GLTFLoader();
  Promise.all([loadKind(loader, 'woman'), loadKind(loader, 'man')]).then(([woman, man]) => {
    const kinds = { woman, man };
    // A person sitting on a motorbike: one of the ordinary men or women, leaning forward with hands on the bars.
    npcs.makeRider = (n) => {
      const kind = n % 2 ? kinds.woman : kinds.man, model = cloneSkinned(kind.scene);
      model.traverse((part) => { if (part.isMesh) part.material = reskin(recolour(part.material, CITY_HUES[n % 5]), n % 3 ? 'dark' : 'tan'); });
      new THREE.AnimationMixer(model).clipAction(kind.clips[0]).play().getMixer().update(0); // start from the way they stand
      const bend = (name, angle) => { model.updateMatrixWorld(true); const bone = model.getObjectByName(name); if (bone) turnBoneBy(bone, swing.setFromAxisAngle(axis.set(1, 0, 0), angle)); };
      bend('Spine', 0.42);
      for (const side of ['Left', 'Right']) { bend(`${side}UpLeg`, -1.75); bend(`${side}Leg`, 1.5); bend(`${side}Arm`, -1.5); bend(`${side}ForeArm`, -0.2); }
      bend('Head', -0.35);
      return model;
    };

    // Put somebody's two hands on something: each arm is bent, a joint at a time, until the hand is at the place
    // given (x: how far out to each side, y: how high, z: how far in front, measured from between their feet).
    const gripWith = (model, grip) => {
      const hand = new THREE.Vector3(), joint = new THREE.Vector3(), goal = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), turn = new THREE.Quaternion();
      for (const side of ['Left', 'Right']) {
        const arm = model.getObjectByName(`${side}Arm`), fore = model.getObjectByName(`${side}ForeArm`), wrist = model.getObjectByName(`${side}Hand`);
        if (!arm || !fore || !wrist) continue;
        model.updateMatrixWorld(true);
        wrist.getWorldPosition(hand);
        goal.set((hand.x >= 0 ? 1 : -1) * grip.x, grip.y, grip.z);
        for (let pass = 0; pass < 10; pass++) for (const bone of [fore, arm]) {
          model.updateMatrixWorld(true);
          wrist.getWorldPosition(hand);
          bone.getWorldPosition(joint);
          a.copy(hand).sub(joint); b.copy(goal).sub(joint);
          if (a.lengthSq() < 1e-6 || b.lengthSq() < 1e-6) continue;
          turnBoneBy(bone, turn.setFromUnitVectors(a.normalize(), b.normalize()));
        }
      }
      model.updateMatrixWorld(true);
    };
    // Somebody sitting in a car. n picks who; passenger: hands in the lap instead of on the wheel; hat: a brimmed hat (the player's own).
    npcs.makeSitter = (n, { passenger = false, hat = null } = {}) => {
      const kind = n % 2 ? kinds.woman : kinds.man, model = cloneSkinned(kind.scene);
      model.traverse((part) => { if (part.isMesh) { part.material = recolour(part.material, CITY_HUES[n % 5]); if (n % 3 === 0) part.material = reskin(part.material, n % 2 ? 'dark' : 'tan'); part.frustumCulled = false; } });
      new THREE.AnimationMixer(model).clipAction(kind.clips[0]).play().getMixer().update(0);
      const bend = (name, angle) => { model.updateMatrixWorld(true); const bone = model.getObjectByName(name); if (bone) turnBoneBy(bone, swing.setFromAxisAngle(axis.set(1, 0, 0), angle)); };
      const swingY = (name, angle) => { model.updateMatrixWorld(true); const bone = model.getObjectByName(name); if (bone) turnBoneBy(bone, swing.setFromAxisAngle(axis.set(0, 1, 0), angle)); };
      for (const side of ['Left', 'Right']) { // (the arms start out held straight out to the sides: they come round to the front, and down a little)
        bend(`${side}UpLeg`, -1.5); bend(`${side}Leg`, 1.4);
        swingY(`${side}Arm`, (side === 'Left' ? -1 : 1) * (passenger ? 1.45 : 1.25));
        bend(`${side}Arm`, passenger ? 0.75 : 0.3);
      }
      if (hat) {
        const felt = new THREE.MeshStandardMaterial({ color: hat, roughness: 0.85 }), head = model.getObjectByName('Head');
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.112, 0.1, 14), felt), brim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.014, 16), felt);
        crown.position.y = 0.21; brim.position.y = 0.165;
        head?.add(crown, brim);
      }
      model.userData.grip = (grip) => gripWith(model, grip); // (the car tells them where its wheel is)
      return model;
    };

    // Somebody standing on a scooter: upright, hands out on the bars. hat: a brimmed hat (the player's own).
    npcs.makeStander = (hat = null) => {
      const model = cloneSkinned(kinds.man.scene);
      model.traverse((part) => { if (part.isMesh) part.frustumCulled = false; });
      new THREE.AnimationMixer(model).clipAction(kinds.man.clips[0]).play().getMixer().update(0);
      model.updateMatrixWorld(true);
      const spine = model.getObjectByName('Spine');
      if (spine) turnBoneBy(spine, swing.setFromAxisAngle(axis.set(1, 0, 0), 0.16)); // leaning in to the bars
      gripWith(model, { x: 0.2, y: 0.93, z: 0.36 });                                  // a hand on each grip of the handlebars
      if (hat) {
        const felt = new THREE.MeshStandardMaterial({ color: hat, roughness: 0.85 }), head = model.getObjectByName('Head');
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.112, 0.1, 14), felt), brim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.014, 16), felt);
        crown.position.y = 0.21; brim.position.y = 0.165;
        head?.add(crown, brim);
      }
      return model;
    };

    npcs.cashiers = [];
    for (const cashierSpot of cashierSpots || []) {
      const base = cashierSpot.woman ? woman : man;
      const model = cloneSkinned(base.scene);
      if (cashierSpot.wear) addHeadwear(model, cashierSpot.wear); // a hat or hair that nobody else has
      if (cashierSpot.uniform) addUniform(model); // the police desk officer
      else model.traverse((part) => { if (part.isMesh) part.material = recolour(part.material, cashierSpot.dye || (cashierSpot.prisoner ? 'prison' : cashierSpot.lifeguard ? 'lifeguard' : cashierSpot.drinker ? [40, 150, 300][(cashierSpot.x | 0) % 3] : 330)); });
      if (cashierSpot.skin) model.traverse((part) => { if (part.isMesh) part.material = reskin(part.material, cashierSpot.skin); });
      if (cashierSpot.rifle) { // a rifle, carried in the right hand with its muzzle toward the ground
        const gun = new THREE.Group(), black = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.5, metalness: 0.4 }), wood = new THREE.MeshStandardMaterial({ color: 0x5a3f26, roughness: 0.7 });
        const piece = (material, w, h, d, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = true; gun.add(mesh); return mesh; };
        piece(black, 0.045, 0.5, 0.06, 0, 0.3, 0);          // the body and the barrel
        piece(black, 0.025, 0.3, 0.025, 0, 0.68, 0.005);
        piece(wood, 0.04, 0.28, 0.075, 0, -0.06, -0.01);    // the stock
        piece(black, 0.035, 0.05, 0.16, 0, 0.26, 0.09);     // the magazine
        const flash = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd86a }));
        flash.position.set(0, 0.88, 0.005); flash.scale.set(1, 1.8, 1); flash.visible = false;
        gun.add(flash);
        gun.position.set(0, 0.06, 0.04);
        model.getObjectByName('RightHand')?.add(gun);
        model.userData.flash = flash;
      }
      if (cashierSpot.phone) { // a phone in the right hand
        const phone = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.012), new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.3, emissive: 0x3a6a8a, emissiveIntensity: 0.6 }));
        phone.position.set(0, 0.1, 0.04);
        model.getObjectByName('RightHand')?.add(phone);
      }
      if (cashierSpot.bag) { // a shopping bag hanging from the left hand
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.1), new THREE.MeshStandardMaterial({ color: cashierSpot.bag, roughness: 0.9 }));
        bag.position.set(0, 0.27, 0.02);
        model.getObjectByName('LeftHand')?.add(bag);
      }
      if (cashierSpot.drinker) { // a bottle in the right hand
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x5a3414, roughness: 0.25 }));
        bottle.position.set(0, 0.1, 0.05);
        model.getObjectByName('RightHand')?.add(bottle);
      }
      // Their own build. (Only for those who simply stand: anybody sitting, dancing, running, or holding a bottle, a bag
      // or a phone stays the size that their chair or their grip was worked out for.)
      const stander = !['sits', 'dancer', 'drinker', 'phone', 'bag', 'runner', 'swimmer', 'footballer', 'lifeguard'].some((flag) => cashierSpot[flag]);
      const quirk = (n) => { const v = Math.sin(cashierSpot.x * 12.9898 + cashierSpot.z * 78.233 + n * 37.7) * 43758.5453; return v - Math.floor(v); };
      if (stander) shapeBody(model, 0.95 + quirk(1) * 0.1, 0.94 + quirk(2) * 0.2, quirk(3) > 0.62 ? 1.1 + quirk(4) * 0.24 : 1);
      model.traverse((part) => { if (part.isMesh) part.material = sheen(part.material); });
      const face = makeFaceLife(model, SKIN[cashierSpot.skin]);
      const group = new THREE.Group();
      group.position.set(cashierSpot.x, cashierSpot.y ?? 0, cashierSpot.z); // (y: for people who stand upstairs)
      group.position.y = floorAt(group.position);
      group.rotation.y = cashierSpot.facing;
      group.add(model);
      scene.add(group);
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(base.clips[0]).play(); // standing idle
      const runAction = cashierSpot.inmate ? mixer.clipAction(base.clips[1]) : cashierSpot.lifeguard || cashierSpot.runner ? mixer.clipAction(base.clips[2]) : null; // the lifeguard is the one who has to run (inmates walk)
      if (runAction) { runAction.play(); runAction.setEffectiveWeight(0); }
      const bones = ['Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine'].map((name) => model.getObjectByName(name));
      npcs.cashiers.push({ runAction, idleAction: mixer.clipAction(base.clips[0]), name: cashierSpot.name, group, model, mixer, bones, clean: bones.map((bone) => bone.quaternion.clone()), look: 0,
        cashier: true, spot: cashierSpot, home: group.position.clone(), facing: cashierSpot.facing, handsUp: 0, choke: 0, chokeTime: 0, dead: 0, fall: 0,
        meek: !cashierSpot.uniform && !cashierSpot.prisoner && !cashierSpot.special, // shop staff put their hands up at the sight of a gun
        cb: { neck: bones[0], head: bones[1], armL: bones[2], armR: bones[3], foreL: bones[4], foreR: bones[5], spine: bones[6] },
        flash: model.userData.flash || null, face, stander, parts: { neck: bones[0], head: bones[1], armL: bones[2], armR: bones[3], foreL: bones[4], foreR: bones[5], chest: bones[6] } });
      if (!cashierSpot.swimmer && !cashierSpot.runner && !cashierSpot.inmate) npcs.cashiers[npcs.cashiers.length - 1].block = addObstacle(cashierSpot.x - 0.3, cashierSpot.x + 0.3, cashierSpot.z - 0.3, cashierSpot.z + 0.3, group.position.y + 2.1, cashierSpot.y ? group.position.y - 0.3 : undefined);
    }

    npcs.officers = [];
    for (const post of officerPosts || []) {
      const model = cloneSkinned(man.scene);
      addUniform(model);
      { const quirk = (n) => { const v = Math.sin(post.x * 12.9898 + post.z * 78.233 + n * 37.7) * 43758.5453; return v - Math.floor(v); }; shapeBody(model, 0.96 + quirk(1) * 0.1, 0.96 + quirk(2) * 0.16, quirk(3) > 0.7 ? 1.1 + quirk(4) * 0.2 : 1); } // no two officers the same build
      model.traverse((part) => { if (part.isMesh) part.material = sheen(part.material); });
      const group = new THREE.Group();
      group.position.set(post.x, 0, post.z);
      group.rotation.y = post.facing;
      const tilt = new THREE.Group(); // tips over when he is killed
      tilt.add(model);
      group.add(tilt);
      scene.add(group);
      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      for (const clip of man.clips) {
        const action = mixer.clipAction(clip);
        action.play();
        action.setEffectiveWeight(clip.name === 'Idle' ? 1 : 0);
        actions[clip.name] = action;
      }
      npcs.officers.push({ group, tilt, model, mixer, actions, post, pace: 0, officer: true, state: 'idle', health: OFFICER_HEALTH, fall: 0, timer: 0, face: makeFaceLife(model) });
    }
    const people = testKind === 'man' ? [PEOPLE[1], PEOPLE[0], ...PEOPLE.slice(2)] : PEOPLE;

    // Bullet streaks for the gangs' guns.
    const crews = {};
    npcs.crews = crews;
    npcs.tracers = Array.from({ length: 8 }, () => {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, fog: false })
      );
      line.frustumCulled = false;
      scene.add(line);
      return line;
    });
    npcs.nextTracer = 0;

    people.forEach((person, i) => {
      const { scene: body, clips } = kinds[person.kind];
      const model = cloneSkinned(body);
      model.scale.set(person.height * (person.build || 1), person.height, person.height * (person.build || 1));
      model.traverse((part) => { if (part.isMesh) part.material = person.stream ? dress(part, person) : person.skin ? reskin(recolour(part.material, person.clothes), person.skin) : recolour(part.material, person.clothes); });
      if (person.stream) addFace(model, person);
      if (person.stream) { // their shape: a belly, and a head that stays head-sized however broad they are
        const girth = person.build || 1, belly = person.belly || 1, part = (name) => model.getObjectByName(name);
        shapeBody(model, 1, 1, belly, girth);
        model.userData.face = makeFaceLife(model, undefined, LOOKS[person.kind]?.[person.look]?.hair);
      }

      const tilt = new THREE.Group();   // tips over when they fall
      tilt.add(model);
      const group = new THREE.Group();  // position on the map and the way they face
      group.add(tilt);
      scene.add(group);

      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      for (const clip of clips) {
        const action = mixer.clipAction(clip);
        action.play();
        action.setEffectiveWeight(clip.name === 'Idle' ? 1 : 0);
        actions[clip.name] = action;
      }

      const bone = (name) => model.getObjectByName(name);
      const arm = [bone('RightArm'), bone('RightForeArm'), bone('RightHand')];
      const npc = {
        kind: person.kind, group, tilt, model, mixer, actions, halfMap, arm,
        // The striking arm's animated pose, saved so the swing can be undone each frame.
        clean: [...arm.slice(0, 2), ...(person.stream ? ['Head', 'Neck', 'Spine2', 'LeftArm', 'LeftForeArm'].map(bone) : [])].filter(Boolean).map((part) => ({ bone: part, rotation: part.quaternion.clone() })),
        parts: person.stream ? { head: bone('Head'), neck: bone('Neck'), chest: bone('Spine2'), armL: bone('LeftArm'), foreL: bone('LeftForeArm'), armR: arm[0], foreR: arm[1] } : null,
        hair: model.userData.hair || null,
        face: model.userData.face || null,
        home: person.home ? new THREE.Vector3(person.home[0], 0, person.home[1]) : null,
        target: new THREE.Vector3(), pace: 0, strikeTime: 0, struck: false, still: false,
        stream: !!person.stream, name: person.name, chatter: 4 + Math.random() * 25, tone: i % 3 ? 'dark' : 'tan',
        temper: person.temper, friendly: person.temper === 'friendly', ownSkin: !!LOOKS[person.kind]?.[person.look]?.skin && !!person.stream,
        stride: person.stream ? { calm: 1, timid: 1.12, hothead: 1.2, friendly: 0.9, grumpy: 0.82, tough: 1.05 }[person.temper] : 1,
        maxHealth: person.temper === 'tough' ? 170 : person.temper === 'timid' ? 80 : HEALTH,
      };
      if (person.fighter !== undefined) { // a boxer: gloves on, and he stays in his corner
        npc.fighter = person.fighter;
        npc.corner = new THREE.Vector3(person.home[0], 0, person.home[1]);
        npc.still = true;
        addGloves(model, FIGHTERS[person.fighter].champion ? 0xd9a83a : 0xc0281e);
      }
      // The bones that move when someone has them by the throat (the right arm is already in the list above).
      npc.cb = { neck: bone('Neck'), head: bone('Head'), armL: bone('LeftArm'), armR: arm[0], foreL: bone('LeftForeArm'), foreR: arm[1], spine: bone('Spine') };
      for (const part of [npc.cb.neck, npc.cb.head, npc.cb.armL, npc.cb.foreL, npc.cb.spine]) npc.clean.push({ bone: part, rotation: part.quaternion.clone() });
      if (person.gang) {
        const gang = GANGS[person.gang];
        npc.gang = person.gang;
        npc.post = new THREE.Vector3(person.post[0], 0, person.post[1]);
        npc.postFacing = gang.front > 0 ? 0 : Math.PI;
        npc.crew = (crews[person.gang] ??= { name: gang.name, alert: 0 });
        npc.flash = addGangGear(model, gang.colour);
        npc.shootTimer = 1 + Math.random();
      }
      place(npc, new THREE.Vector3(person.home?.[0] ?? 0, 0, person.home?.[1] ?? 0));
      if (npc.post) npc.group.rotation.y = npc.postFacing;
      if (npc.corner) toCorner(npc);
      if (i === 0 && testSpot) {
        npc.group.position.copy(testSpot);
        npc.group.rotation.y = 0;
        npc.still = true;
        npc.stream = false;
      }
if (npc.stream) { npc.away = true; npc.retry = 0; npc.first = true; npc.group.visible = false; } // put on a pavement near the player on the first frame
      if (person.duo) { // the two outside Snappy's: each knows his spot, and his friend
        npc.duo = person.duo;
        npc.spot = new THREE.Vector3(person.home[0], 0, person.home[1]);
        npc.group.position.copy(npc.spot);
        npc.group.rotation.y = -Math.PI / 2;
        (npcs.duo ??= []).push(npc);
        if (npcs.duo.length === 2) { npcs.duo[0].partner = npcs.duo[1]; npcs.duo[1].partner = npcs.duo[0]; }
      }
      npcs.push(npc);
    });
  });
  return npcs;
}

// --- Voices ------------------------------------------------------------------
// Said out loud, through the speakers, in an American voice: the computer's own (there is no recording of a person
// in the game). who: 0 for the first man (lighter), 1 for the second (deeper).
try { window.speechSynthesis?.getVoices(); } catch { /* no voices here */ }
export function sayAloud(text, who = 0, pitch = null, rate = 1.05) {
  try {
    const synth = window.speechSynthesis;
    if (!synth || navigator.webdriver) return;                              // (nothing is said in the hidden test browser)
    const american = synth.getVoices().filter((voice) => /^en[-_]US/i.test(voice.lang));
    // The browser's "natural" voices sound like people; its old ones sound like a machine. So: a natural one if there is
    // one (a different man for each of the two), and it is left to speak in its own voice, not pitched up or down.
    const natural = american.filter((voice) => /Natural|Neural/i.test(voice.name));
    const wanted = who ? ['Christopher', 'Eric', 'Roger', 'Davis', 'Tony'] : ['Guy', 'Andrew', 'Brian', 'Steffan', 'Jason'];
    const named = wanted.map((name) => natural.find((voice) => voice.name.includes(name))).find(Boolean);
    const men = american.filter((voice) => /David|Mark|Guy|Christopher|Eric|Roger|Andrew|Brian|Steffan|Davis|Tony|Jason/i.test(voice.name));
    const pool = men.length ? men : american;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'en-US';
    line.voice = named || natural[who % (natural.length || 1)] || pool[who % (pool.length || 1)] || null;
    const human = !!(named || natural.length);
    line.pitch = human ? 1 : pitch ?? (who ? 0.7 : 1.1);
    line.rate = human ? 1 : rate;
    line.volume = 1;
    synth.speak(line);
  } catch { /* no voices here */ }
}
// "Ow! Ma nose!" If somebody has put a real recording at public/sounds/ow-ma-nose.mp3, that is what is played;
// otherwise the computer's American voice says it, high and fast.
function cryNose() {
  if (navigator.webdriver) return;
  let said = false;
  const fall = () => { if (!said) { said = true; try { window.speechSynthesis?.cancel(); } catch { /* */ } sayAloud('Owww! Ma nose! Ma nose!', 0, 1.6, 1.25); } };
  try {
    const clip = new Audio(`${import.meta.env.BASE_URL}sounds/ow-ma-nose.mp3`);
    clip.addEventListener('error', fall);
    clip.play().catch(fall);
  } catch { fall(); }
}
// He has been punched on the nose: both hands go to it, he howls, and his friend comes for whoever did it,
// and keeps on swinging for two minutes by the clock on the wall.
const RAGE_TIME = 120;
function noseHit(npc) {
  const fresh = !(npc.nose > 3.2);                                         // (hit again while he is still howling: he does not start over)
  npc.nose = 5.5;
  npc.coming = false;
  npc.rage = 0; npc.state = 'idle';                                        // (the fight has gone out of him)
  if (fresh) { speak(npc, 'OW! MA NOSE!', 3.2); cryNose(); }
  if (location.search.includes('punch')) console.log('TEST nose: ow ma nose');
  const mate = npc.partner;
  if (!mate || mate.state === 'dead') return;
  if (mate.rage > 0) { mate.rage = mate.timer = RAGE_TIME; return; }      // (already on him: the two minutes start again)
  Object.assign(mate, { rage: RAGE_TIME, rageHits: 0, state: 'chase', timer: RAGE_TIME, coming: false, sizeUp: 0.3, talkTime: 0 });
  setTimeout(() => { if (mate.state !== 'dead') { speak(mate, 'You hit my boy?! Come here!', 3.2); sayAloud('You hit my boy? Come here!', 1, 0.7, 1.15); } }, 1300);
}
// Both hands clamped over his nose, bent over it, rocking.
function poseNose(npc, dt) {
  const cb = npc.cb, w = Math.min(1, (5.5 - npc.nose) / 0.18) * Math.min(1, npc.nose / 0.5), now = performance.now() * 0.001;
  const side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  for (const [upper, fore] of [[cb.armL, cb.foreL], [cb.armR, cb.foreR]]) { turnBoneBy(upper, swing.setFromAxisAngle(side, -1.0 * w)); turnBoneBy(fore, swing.setFromAxisAngle(side, -2.05 * w)); }
  turnBoneBy(cb.spine, swing.setFromAxisAngle(side, (0.3 + Math.sin(now * 5) * 0.06) * w));
  turnBoneBy(cb.head, swing.setFromAxisAngle(side, 0.3 * w));
  turnBoneBy(cb.head, swing.setFromAxisAngle(UP, Math.sin(now * 9) * 0.12 * w));
  void dt;
}
const DUO_LINES = {
  tan: ['Hey! Ugly! Yeah, you, with the stupid hat!', 'Look at this clown. Who dressed you, your mom?', 'You stink, old man. You smell like a dumpster.'],
  dark: ['Nobody wants you here, loser. Now you pay.', 'Wrong street, fool. You are gonna regret it.', 'Shut your mouth. We are gonna shut it for you.'],
};

// --- Sounds ------------------------------------------------------------------

// A slap is a very short burst of bright noise; a punch is a duller, heavier thud.
let audio = null;
export function playStrike(kind) {
  try {
    audio ??= new AudioContext();
// How each one is made: how long the burst of noise rings, what is let through, how loud; and for the heavy ones a thump underneath.
    const made = { slap: [0.018, 'bandpass', 1900, 1.4, 0], punch: [0.04, 'lowpass', 320, 2.4, 0], jab: [0.022, 'bandpass', 760, 1.9, 0], heavy: [0.05, 'lowpass', 270, 2.6, 0.5],
      kick: [0.06, 'lowpass', 190, 2.6, 0.7], block: [0.03, 'lowpass', 520, 1.2, 0] }[kind] || [0.04, 'lowpass', 320, 2.4, 0];
    const punch = kind !== 'slap', vary = 0.9 + Math.random() * 0.2;                     // (no two land quite alike)
    const now = audio.currentTime, length = Math.floor(audio.sampleRate * 0.2);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    const fade = audio.sampleRate * made[0];
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / fade);
    const noise = audio.createBufferSource();
    noise.buffer = buffer;
    const tone = audio.createBiquadFilter();
    tone.type = made[1];
    tone.frequency.value = made[2] * vary;
    tone.Q.value = 0.7;
    const volume = audio.createGain();
volume.gain.value = made[3];
    noise.connect(tone).connect(volume).connect(audio.destination);
    noise.start(now);
    if (made[4]) { // the weight of it: a short low thump that drops as it dies
      const thump = audio.createOscillator(), level = audio.createGain();
      thump.frequency.setValueAtTime(120 * vary, now); thump.frequency.exponentialRampToValueAtTime(48, now + 0.12);
      level.gain.setValueAtTime(made[4], now); level.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      thump.connect(level).connect(audio.destination); thump.start(now); thump.stop(now + 0.18);
    }
    void punch;
  } catch {
    // No sound available.
  }
}

// --- Behaviour ---------------------------------------------------------------

// For testing: set debug.pace to 1 or 2 to hold every NPC in the walk or run animation.
export const debug = { pace: null };

const UP = new THREE.Vector3(0, 1, 0), NO_TURN = new THREE.Quaternion();
const swing = new THREE.Quaternion();
const face = new THREE.Vector3(), reach = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), limb = new THREE.Vector3();

// Swing the right arm at the player's face. `t` runs 0..1 through the strike.
function poseStrike(npc, playerPosition, t) {
  const cb = npc.cb, smooth = THREE.MathUtils.smoothstep, side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  const guardUp = Math.min(1, t * 6) * Math.min(1, (1 - t) * 4);          // the other hand comes up to cover the chin
  let strength, angle, back = 0;
  if (npc.kind === 'woman') {
    // Slap: the arm lifts wound back on her right, then sweeps across past his face, and her shoulders go round with it.
    strength = Math.min(1, t * 5) * Math.min(1, (1 - t) * 3.5);
    const sweep = smooth(t, 0.25, 0.6);
    angle = -1.3 + sweep * 2.1;
    if (cb) turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, (sweep * 2 - 1) * 0.4 * strength));
  } else {
    // Punch: the fist is drawn back first with the shoulder behind it, then driven out at his face with the whole
    // body turning into it; it hangs there for a moment as he follows through, and comes back slower than it went.
    back = smooth(t, 0, 0.22) * (1 - smooth(t, 0.24, 0.4));
    const out = t < 0.24 ? 0 : t < 0.45 ? ((t - 0.24) / 0.21) ** 2 : t < 0.6 ? 1 : 1 - smooth(t, 0.6, 1);
    strength = Math.max(out, back * 0.75);
    angle = 0;
    if (cb) {
      turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, 0.6 * out - 0.4 * back));  // shoulders: wound back, then thrown round
      turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.2 * out - 0.06 * back)); // and his weight goes in behind it
      turnBoneBy(cb.armL, swing.setFromAxisAngle(side, -0.95 * guardUp));
      turnBoneBy(cb.foreL, swing.setFromAxisAngle(side, -1.35 * guardUp));
    }
  }

  face.copy(playerPosition).setY(playerPosition.y + 1.6);
  npc.arm[0].getWorldPosition(from);
  reach.copy(face).sub(from).normalize().applyAxisAngle(UP, angle);
  if (back > 0.01 && strength > 0) { // (while it is being drawn back the arm points down and behind him, not at the face)
    to.set(0, -0.75, -0.65).applyQuaternion(npc.group.quaternion).normalize();
    const share = Math.min(1, back * 0.75 / strength) * (1 - smooth(t, 0.24, 0.4));
    reach.lerp(to, share).normalize();
  }
  for (let i = 0; i < 2; i++) {
    npc.arm[i].getWorldPosition(from);
    npc.arm[i + 1].getWorldPosition(to);
    limb.copy(to).sub(from).normalize();
    swing.setFromUnitVectors(limb, reach);
    turnBoneBy(npc.arm[i], swing.slerpQuaternions(NO_TURN, swing.clone(), strength));
  }
}

// Somebody who has just been hit: the head goes back from one on the chin, round from a hook, and they fold in the
// middle over a kick; fast at first and then slowly back. `amount` is how far through it they are (0..1).
function poseReact(npc, dt) {
  const r = npc.react, cb = npc.cb;
  r.t += dt / 0.46;
  if (r.t >= 1) { npc.react = null; return; }
  const k = (r.t < 0.18 ? Math.sin(r.t / 0.18 * Math.PI / 2) : 0.5 + 0.5 * Math.cos((r.t - 0.18) / 0.82 * Math.PI)) * r.power;
  const side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  if (r.where === 'body') {
    turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.55 * k));
    turnBoneBy(cb.head, swing.setFromAxisAngle(side, 0.3 * k));
    for (const [upper, fore] of [[cb.armL, cb.foreL], [cb.armR, cb.foreR]]) { turnBoneBy(upper, swing.setFromAxisAngle(side, -0.35 * k)); turnBoneBy(fore, swing.setFromAxisAngle(side, -0.9 * k)); } // arms come in over where it hurts
  } else if (r.where === 'side') {
    turnBoneBy(cb.head, swing.setFromAxisAngle(UP, 0.8 * k * r.turn));
    turnBoneBy(cb.neck, swing.setFromAxisAngle(UP, 0.3 * k * r.turn));
    turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, 0.3 * k * r.turn));
    turnBoneBy(cb.spine, swing.setFromAxisAngle(side, -0.08 * k));
  } else {
    turnBoneBy(cb.head, swing.setFromAxisAngle(side, -0.55 * k));
    turnBoneBy(cb.neck, swing.setFromAxisAngle(side, -0.25 * k));
    turnBoneBy(cb.spine, swing.setFromAxisAngle(side, -0.16 * k));
    turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, 0.12 * k * r.turn));
  }
}
// Both forearms up in front of the face: a blow taken on the arms.
function poseBlock(npc, dt) {
  npc.block -= dt;
  const w = Math.min(1, npc.block / 0.12) * Math.min(1, (0.45 - npc.block) / 0.05 + 0.4), cb = npc.cb;
  const side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  for (const [upper, fore] of [[cb.armL, cb.foreL], [cb.armR, cb.foreR]]) { turnBoneBy(upper, swing.setFromAxisAngle(side, -1.2 * w)); turnBoneBy(fore, swing.setFromAxisAngle(side, -1.55 * w)); }
  turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.1 * w));
}
// He has hit them (and they are still standing): they reel from it, are knocked back a step, and for a moment can do nothing.
// where: 'head' (a straight punch), 'side' (a hook) or 'body' (a kick).
export function reactNpc(npc, fromPosition, where = 'head', power = 1) {
  if (!npc.cb || npc.state === 'dead') return;
  const position = npc.group.position, dx = position.x - fromPosition.x, dz = position.z - fromPosition.z, far = Math.hypot(dx, dz) || 1;
  const weak = weakness(npc), turn = Math.random() < 0.5 ? -1 : 1, long = 0.9 + weak * 1.4 + Math.random() * 0.5;
  npc.react = { t: 0, where, power: Math.min(1.5, power * (1 + 0.45 * weak)), turn };
  npc.stun = 0.3 * power * (1 + 1.3 * weak);                               // the more they have taken, the longer each one stops them
  if (!npc.still || npc.fighter !== undefined) npc.shove = { x: dx / far * 3.4 * power * (1 + 0.6 * weak), z: dz / far * 3.4 * power * (1 + 0.6 * weak) };
  if (npc.fighter === undefined && (where !== 'head' || power >= 0.9 || weak > 0.4)) npc.hold = { where: where === 'body' ? 'body' : 'head', time: long, long, hand: turn };
  npc.tired = Math.min(1, (npc.tired || 0) + 0.05);
}
// --- What people notice -----------------------------------------------------------------------------------------
// Nobody sees through a wall, or out of the back of their head. Somebody sees a thing if it is near enough, more or
// less in front of them (people take in a little over half of what is round them), and nothing solid is in between.
let clock = 0, tick = 0; // seconds the people have been going: for remembering how long ago something was
const eyeAt = new THREE.Vector3(), gaze = new THREE.Vector3();
const ordinary = (npc) => !npc.away && npc.state !== 'dead' && !npc.gang && !npc.duo && !npc.officer && npc.fighter === undefined;
const weakness = (npc) => Math.min(1, Math.max(0, 1 - npc.health / (npc.maxHealth ?? HEALTH))); // 0 fresh .. 1 about to drop
const vigour = (npc) => (npc.fighter !== undefined ? 1 : (1 - 0.28 * (npc.tired || 0) - 0.4 * Math.max(0, weakness(npc) - 0.3)) * (npc.hurtLeg > 0 ? 0.5 : 1)); // how fast they can still move
function clearTo(npc, x, y, z) {
  const p = npc.group.position;
  eyeAt.set(p.x, p.y + 1.6, p.z);
  gaze.set(x - p.x, y + 1.5 - eyeAt.y, z - p.z);
  const far = gaze.length();
  if (far < 1) return true;
  gaze.divideScalar(far);
  return rayToObstacle(eyeAt, gaze, far) >= far - 0.4;
}
export function canSee(npc, x, y, z, range = 30) {
  const p = npc.group.position, dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz);
  if (far > range || Math.abs(y - p.y) > 3) return false;
  const facing = npc.group.rotation.y + (npc.lookYaw || 0);                // (which way their head is turned counts too)
  if (far > 1.5 && (Math.sin(facing) * dx + Math.cos(facing) * dz) / far < -0.2) return false; // behind them
  return clearTo(npc, x, y, z);
}
// Something has happened at this spot (he has hit somebody, shot somebody, taken a car). Those who saw it, and those
// near enough to hear it, stop and look; what each does next is up to them (see the "noticed" part of the update).
// Gives back the ones who actually know what happened: they are the ones who could ring the police.
export function alarmNpcs(npcs, x, y, z, level = 1, loud = false) {
  const saw = [];
  for (const npc of npcs) {
    if (!ordinary(npc) || npcs.grip?.victim === npc || npc.state === 'chase' || npc.state === 'strike' || npc.state === 'mug' || npc.stabber) continue;
    const p = npc.group.position, far = Math.hypot(p.x - x, p.z - z);
    if (far > 30 || Math.abs(p.y - y) > 3) continue;
    const seen = canSee(npc, x, y, z, 30), heard = !seen && (loud || (far < 9 && clearTo(npc, x, y, z)));
    if (!seen && !heard) continue;
    if (seen || loud) {
      saw.push(npc);
      if ((level >= 2 || far < 8) && !npc.grudge) npc.grudge = { kind: 'saw', until: clock + 240, left: false }; // they will know him again
    }
    if (npc.face) npc.face.blinkIn = Math.min(npc.face.blinkIn, 0.05 + Math.random() * 0.25);                   // (a start)
    if (npc.state !== 'idle' && npc.state !== 'walk') continue;
    if (npc.notice) { npc.notice.level = Math.max(npc.notice.level, level); continue; }
    npc.notice = { x, z, level, loud, t: 0, wait: (seen ? 0.25 : 0.5) + Math.random() * 0.6 + far * 0.015, what: null, depth: 0, from: null };
  }
  return saw.sort((a, b) => Math.hypot(a.group.position.x - x, a.group.position.z - z) - Math.hypot(b.group.position.x - x, b.group.position.z - z));
}
// A noise (a shot, a horn, a crash): heads turn towards it, up and down the street, each in their own time.
export function noiseAt(npcs, x, z, range = 30) {
  for (const npc of npcs) {
    if (npc.away || npc.state === 'dead') continue;
    const far = Math.hypot(npc.group.position.x - x, npc.group.position.z - z);
    if (far > range || far < 1.5) continue;
    npc.look = { x, z, time: 1.2 + Math.random() * 1.8, wait: Math.random() * 0.35 + far * 0.004, player: false };
    if (npc.face) npc.face.blinkIn = Math.min(npc.face.blinkIn, 0.05 + Math.random() * 0.25);
  }
}
// One step away from a place, at a given speed (never into the sea, never through a wall).
function stepAway(npc, fromX, fromZ, speed, dt) {
  const position = npc.group.position, ax = position.x - fromX, az = position.z - fromZ, far = Math.hypot(ax, az) || 1, wasX = position.x, wasZ = position.z;
  position.x += ax / far * speed * dt;
  position.z += az / far * speed * dt;
  if (npc.lane?.area && !onJamaica(position.x, position.z, 0.95)) { position.x = wasX; position.z = wasZ; }
  pushOut(position, 0.35);
  return Math.atan2(ax, az);
}
// The head goes where the attention goes: round to a noise, or to him as he walks by; and it is never held dead still.
function poseLook(npc, dt, playerPosition) {
  const look = npc.look, p = npc.group.position, cb = npc.cb;
  let want = 0;
  if (look) {
    if (look.wait > 0) look.wait -= dt;
    else {
      look.time -= dt;
      let turn = Math.atan2((look.player ? playerPosition.x : look.x) - p.x, (look.player ? playerPosition.z : look.z) - p.z) - npc.group.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      want = Math.abs(turn) < 2.3 ? THREE.MathUtils.clamp(turn, -1.15, 1.15) : 0;   // (right behind: no neck goes that far)
      if (look.time <= 0) npc.look = null;
    }
  }
  npc.seed ??= Math.random() * 100;
  const now = performance.now() * 0.001, calm = npc.state === 'idle' || npc.state === 'walk';
  const drift = calm ? Math.sin(now * 0.31 + npc.seed) * 0.05 + Math.sin(now * 0.83 + npc.seed * 2) * 0.025 : 0;
  npc.lookYaw = (npc.lookYaw || 0) + (want - (npc.lookYaw || 0)) * Math.min(1, 6 * dt);
  const yaw = npc.lookYaw + drift;
  if (Math.abs(yaw) > 0.004) { if (cb.neck) turnBoneBy(cb.neck, swing.setFromAxisAngle(UP, yaw * 0.35)); turnBoneBy(cb.head, swing.setFromAxisAngle(UP, yaw * 0.65)); }
}
// Talking with their hands: while they speak, a forearm comes up and moves with the words (which hand, or both, is a
// habit of theirs). And whoever is being spoken to nods along now and then.
function poseTalk(npc, dt, talking) {
  const cb = npc.cb, now = performance.now() * 0.001 + (npc.seed || 0), free = npc.state === 'idle' && !(npc.calling > 0) && !npc.hold && !(npc.choke > 0.01);
  npc.gab = (npc.gab || 0) + ((talking && free ? 1 : 0) - (npc.gab || 0)) * Math.min(1, 5 * dt);
  const side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  if (npc.chat && !talking && free) turnBoneBy(cb.head, swing.setFromAxisAngle(side, Math.max(0, Math.sin(now * 1.3)) ** 6 * 0.14));
  const w = npc.gab;
  if (w < 0.02) return;
  const beat = Math.sin(now * 5.2) * 0.5 + Math.sin(now * 2.3) * 0.5, habit = (npc.seed || 0) % 3;
  const hands = habit < 1 ? [[cb.armL, cb.foreL]] : habit < 2 ? [[cb.armR, cb.foreR]] : [[cb.armL, cb.foreL], [cb.armR, cb.foreR]];
  for (const [upper, fore] of hands) {
    turnBoneBy(upper, swing.setFromAxisAngle(side, (-0.22 - 0.08 * beat) * w));
    turnBoneBy(fore, swing.setFromAxisAngle(side, (-1.05 - 0.3 * beat) * w));
  }
  turnBoneBy(cb.head, swing.setFromAxisAngle(side, Math.sin(now * 3.4) * 0.045 * w));
  turnBoneBy(cb.head, swing.setFromAxisAngle(UP, Math.sin(now * 1.9) * 0.06 * w));
}
// Hurt, and showing it: a hand goes to where they were hit and stays there a moment; the more they have taken the
// more they stoop; and somebody who has been at it a while heaves for breath.
function poseHurt(npc, dt) {
  const cb = npc.cb, side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone(), now = performance.now() * 0.001;
  const h = npc.hold;
  if (h) {
    h.time -= dt;
    const w = Math.max(0, Math.min(1, h.time / 0.35) * Math.min(1, (h.long - h.time) / 0.18));
    if (h.time <= 0) npc.hold = null;
    else if (npc.state === 'strike') { /* (busy hitting back) */ }
    else if (h.where === 'leg') { // doubled right over, reaching down for it
      turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.72 * w));
      turnBoneBy(cb.head, swing.setFromAxisAngle(side, 0.25 * w));
      const [upper, fore] = h.hand < 0 ? [cb.armL, cb.foreL] : [cb.armR, cb.foreR];
      turnBoneBy(upper, swing.setFromAxisAngle(side, -0.35 * w)); turnBoneBy(fore, swing.setFromAxisAngle(side, -0.25 * w));
    } else if (h.where === 'arm') { // the other hand clamped over it, and the shoulder dropped
      const [upper, fore] = h.hand < 0 ? [cb.armL, cb.foreL] : [cb.armR, cb.foreR];
      turnBoneBy(upper, swing.setFromAxisAngle(side, -0.5 * w)); turnBoneBy(fore, swing.setFromAxisAngle(side, -1.75 * w));
      turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, -0.3 * h.hand * w)); turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.2 * w));
    } else if (h.where === 'body') {
      for (const [upper, fore] of [[cb.armL, cb.foreL], [cb.armR, cb.foreR]]) { turnBoneBy(upper, swing.setFromAxisAngle(side, -0.3 * w)); turnBoneBy(fore, swing.setFromAxisAngle(side, -1.5 * w)); }
      turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.32 * w));
      turnBoneBy(cb.head, swing.setFromAxisAngle(side, 0.2 * w));
    } else {
      const [upper, fore] = h.hand < 0 ? [cb.armL, cb.foreL] : [cb.armR, cb.foreR];
      turnBoneBy(upper, swing.setFromAxisAngle(side, -0.95 * w));
      turnBoneBy(fore, swing.setFromAxisAngle(side, -2.1 * w));
      turnBoneBy(cb.head, swing.setFromAxisAngle(side, 0.22 * w));
      turnBoneBy(cb.spine, swing.setFromAxisAngle(side, 0.1 * w));
    }
  }
  if (npc.hurtLeg > 0) { // a bad leg: they lurch over it with every step
    npc.hurtLeg -= dt;
    if (npc.pace > 0.25) { const front = swing.setFromAxisAngle(limb.set(0, 0, 1).applyQuaternion(npc.group.quaternion), Math.max(0, Math.sin(now * 6.5)) * 0.2); turnBoneBy(cb.spine, front); }
  }
  const tired = npc.tired || 0, stoop = Math.max(0, weakness(npc) - 0.35) * 0.42 + tired * 0.12 + (npc.hurtLeg > 0 ? 0.1 : 0);
  const puff = tired > 0.15 ? Math.sin(now * (3 + 2 * tired) + (npc.seed || 0)) * 0.05 * tired : 0;
  if (stoop + Math.abs(puff) > 0.005) { turnBoneBy(cb.spine, swing.setFromAxisAngle(side, stoop + puff)); turnBoneBy(cb.head, swing.setFromAxisAngle(side, -puff - stoop * 0.3)); }
}
// What they say: on seeing something bad and running, on seeing it and staying, on meeting him again, on having had enough.
const SEEN_RUN = ['Oh my God!', 'Run!', 'He is crazy! Go, go!', 'Get away from him!', 'No, no, no!', 'I am out of here!'];
const SEEN_STAY = ['Hey! Leave them alone!', 'Did you see that?', 'What is he doing?!', 'That is not right.', 'Somebody do something!', 'Hey! HEY!', 'Unbelievable.'];
const SEEN_NEXT = ['What? What happened?', 'What is going on?', 'Why is everybody running?', 'Huh?'];
const BACK_SCARED = ['Not you again!', 'Stay away from me!', 'It is him! Get away!', 'Oh no. No, no.', 'Please, not again!'];
const BACK_ANGRY = ['You again!', 'Back for more?', 'I have not forgotten you, pal.', 'Remember me? I remember you.'];
const BACK_WARY = ['That is him. That is the one.', 'I saw what you did.', 'Keep away from me.', 'I know your face.'];
const BEATEN = ['Okay! Okay! Enough!', 'Stop! I am done!', 'No more! Please!', 'All right, all right! You win!'];
const lately = [];
function pickNew(lines) { // (not something that was said a moment ago)
  let line = pick(lines);
  for (let n = 0; n < 6 && lately.includes(line); n++) line = pick(lines);
  lately.push(line);
  if (lately.length > 12) lately.shift();
  return line;
}
// --- Wounds that show -------------------------------------------------------------------------------------------
const bloodPaint = new THREE.MeshStandardMaterial({ color: 0x7a0c0c, roughness: 0.22 }), stainPaint = new THREE.MeshStandardMaterial({ color: 0x4f0707, roughness: 0.4 }), bloodBall = new THREE.SphereGeometry(1, 10, 8);
const skinOf = (npc) => { let skinned = null; npc.model.traverse((part) => { if (part.isSkinnedMesh && part.skeleton?.bones.some((bone) => bone.name === 'Head')) skinned = part; }); return skinned; };
// How far out the face comes at a given place on it (so that blood sits on the skin, not in front of it or inside it).
function surfaceAt(at, x, y, radius = 0.009) {
  let z = -9;
  for (let v = 0; v < at.is.length; v++) if (at.is[v] === 1 && Math.abs(at.local[v * 3] - x) < radius && Math.abs(at.local[v * 3 + 1] - y) < radius) z = Math.max(z, at.local[v * 3 + 2]);
  return z > -9 ? z : at.ez + 0.02;
}
// Blood on a face. It builds: a nosebleed after the second blow, then a split lip, a cut over the eye, and so on, a
// mark more for each one they take. (It stays on them, alive or not, until they are gone from the street.)
export function bloodyFace(npc, blows) {
  const head = npc.cb?.head;
  if (!head || npc.cashier) return;
  if (!npc.gore) {
    const skinned = skinOf(npc), at = skinned ? headVerts(skinned) : null;
    if (!at) return;
    npc.gore = [[0.009, -0.05, 0.005, 0.012], [-0.012, -0.068, 0.012, 0.005], [0.03, 0.02, 0.012, 0.005], [-0.045, -0.035, 0.013, 0.011], [0.006, -0.086, 0.005, 0.014], [-0.03, 0.032, 0.005, 0.016], [0.04, -0.06, 0.011, 0.008], [-0.008, -0.052, 0.005, 0.012]]
      .map(([dx, dy, wide, tall]) => { const mark = new THREE.Mesh(bloodBall, bloodPaint); mark.position.set(dx, at.ey + dy, surfaceAt(at, dx, at.ey + dy) - 0.0008); mark.scale.set(wide, tall, 0.0028); mark.visible = false; head.add(mark); return mark; });
  }
  npc.gore.forEach((mark, n) => { if (n < blows - 1) mark.visible = true; });
}
// Where the knife went in: a dark wet stain on their clothes, front or back, wherever he was standing.
const chests = new Map(), chestAt = new THREE.Vector3();
export function stabMark(npc, fromPosition) {
  const skinned = skinOf(npc), bone = npc.model.getObjectByName('Spine2') || npc.model.getObjectByName('Spine1');
  if (!skinned || !bone || npc.cashier) return;
  const key = skinned.geometry.uuid + bone.name;
  if (!chests.has(key)) { // the points of the body that this bone carries, measured from the bone
    const g = skinned.geometry, bones = skinned.skeleton.bones, index = bones.findIndex((one) => one.name === bone.name), points = [];
    if (index >= 0) {
      const toBone = new THREE.Matrix4().multiplyMatrices(skinned.skeleton.boneInverses[index], skinned.bindMatrix);
      for (let v = 0; v < g.attributes.position.count; v++) {
        let best = 0, most = -1;
        for (let k = 0; k < 4; k++) { const weight = g.attributes.skinWeight.getComponent(v, k); if (weight > most) { most = weight; best = g.attributes.skinIndex.getComponent(v, k); } }
        if (best !== index) continue;
        chestAt.fromBufferAttribute(g.attributes.position, v).applyMatrix4(toBone);
        points.push(chestAt.x, chestAt.y, chestAt.z);
      }
    }
    chests.set(key, points);
  }
  const points = chests.get(key);
  if (points.length < 9) return;
  const p = npc.group.position, facing = npc.group.rotation.y, way = Math.sin(facing) * (fromPosition.x - p.x) + Math.cos(facing) * (fromPosition.z - p.z) > 0 ? 1 : -1;
  let pick = 0, most = -9;
  for (let tries = 0; tries < 40; tries++) { const v = ((Math.random() * points.length / 3) | 0) * 3; if (Math.abs(points[v]) < 0.11 && points[v + 2] * way > most) { most = points[v + 2] * way; pick = v; } }
  const mark = new THREE.Mesh(bloodBall, stainPaint);
  mark.position.set(points[pick], points[pick + 1], points[pick + 2]);
  mark.scale.set(0.026 + Math.random() * 0.016, 0.034 + Math.random() * 0.022, 0.006);
  bone.add(mark);
  (npc.stains ??= []).push(mark);
  if (npc.stains.length > 6) npc.stains.shift().removeFromParent();
}
function clearGore(npc) { // somebody new: no blood on them
  if (npc.gore) for (const mark of npc.gore) mark.visible = false;
  if (npc.stains) { for (const mark of npc.stains) mark.removeFromParent(); npc.stains = null; }
  npc.hurtLeg = 0;
}
// Shot, and still on their feet. What it does depends on where it went: in the leg they double over it and limp from
// then on; in the arm they clutch it; in the body they fold; a graze to the head snaps it back. Gang members shout
// for help and stop shooting for a moment.
const SHOT = { leg: ['AGH! My leg!', 'My leg! He shot my leg!', 'I cannot walk!'], arm: ['My arm! Aah!', 'He got my arm!'], body: ['I am hit!', 'Oh God, I am shot!', 'Help me! I am bleeding!'], head: ['Aaagh!', 'My head!'] };
const GANG_SHOT = ['I am hit! I am hit!', 'Cover me!', 'He got me! Light him up!', 'Agh! Get this fool!', 'Man down! Man down!'];
export function woundNpc(npc, part, fromPosition) {
  if (npc.state === 'dead' || !npc.cb) return;
  reactNpc(npc, fromPosition, part === 'head' ? 'head' : 'body', part === 'leg' ? 1.3 : part === 'arm' ? 0.8 : 1.1);
  const long = part === 'leg' ? 2.4 : 1.9;
  npc.hold = { where: part, time: long, long, hand: Math.random() < 0.5 ? -1 : 1 };
  if (part === 'leg') npc.hurtLeg = 60;
  if (npc.gang) { npc.shootTimer = Math.max(npc.shootTimer || 0, 1.7); npc.aiming = false; speak(npc, pick(GANG_SHOT), 2.6); }
  else speak(npc, pick(SHOT[part] || SHOT.body), 2.6);
}
// On the phone to the police: one hand up at the ear.
function poseCall(npc, dt) {
  npc.calling -= dt;
  const cb = npc.cb, side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone(), front = limb.set(0, 0, 1).applyQuaternion(npc.group.quaternion).clone();
  turnBoneBy(cb.armR, swing.setFromAxisAngle(side, -0.55));
  turnBoneBy(cb.armR, swing.setFromAxisAngle(front, -0.25));
  turnBoneBy(cb.foreR, swing.setFromAxisAngle(side, -2.35));
  turnBoneBy(cb.head, swing.setFromAxisAngle(front, -0.12));
}
// Do they slip it altogether? Somebody who is squaring up to him sees it coming now and then, and sways out of the
// way with a quick step to one side: the fist (or the boot) finds nothing but air.
export function dodgeNpc(npc, fromPosition) {
  if (!npc.cb || npc.stun > 0 || npc.dodge > 0 || npc.nose > 0 || (npc.state !== 'chase' && npc.state !== 'strike')) return false;
  if (npc.state === 'strike' && npc.strikeTime > 0.2 && npc.strikeTime < 0.6) return false; // (in the middle of a swing of their own)
  if (Math.random() > (npc.duo ? 0.24 : npc.fighter !== undefined ? 0.14 : npc.temper === 'tough' ? 0.2 : npc.temper === 'hothead' ? 0.16 : 0.1)) return false;
  const position = npc.group.position, dx = position.x - fromPosition.x, dz = position.z - fromPosition.z, far = Math.hypot(dx, dz) || 1;
  npc.dodge = 0.4;
  npc.dodgeSide = Math.random() < 0.5 ? -1 : 1;
  npc.shove = { x: (-dz / far * npc.dodgeSide * 0.8 + dx / far * 0.4) * 3, z: (dx / far * npc.dodgeSide * 0.8 + dz / far * 0.4) * 3 };
  return true;
}
// Swaying out of the way: the body leans off to one side from the hips, and the head goes with it.
function poseDodge(npc, dt) {
  npc.dodge -= dt;
  const w = Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - npc.dodge / 0.4))), cb = npc.cb;
  const front = limb.set(0, 0, 1).applyQuaternion(npc.group.quaternion).clone(), side = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
  turnBoneBy(cb.spine, swing.setFromAxisAngle(front, 0.5 * w * npc.dodgeSide));
  turnBoneBy(cb.head, swing.setFromAxisAngle(front, 0.2 * w * npc.dodgeSide));
  turnBoneBy(cb.spine, swing.setFromAxisAngle(side, -0.14 * w));
}
// Do they get their arms up in time? Only somebody who is squaring up to him already: the tough ones and the boxers most often.
export function guardNpc(npc) {
  if (!npc.cb || npc.stun > 0 || (npc.state !== 'chase' && npc.state !== 'strike')) return false;
  if (npc.state === 'strike' && npc.strikeTime > 0.2) return false;       // (in the middle of a swing of their own: wide open)
  if (Math.random() > (npc.fighter !== undefined ? 0.16 : npc.temper === 'tough' ? 0.3 : npc.temper === 'hothead' ? 0.2 : 0.12)) return false;
  npc.block = 0.45;
  return true;
}

// onStrike(kind, npc) is called at the moment a slap or punch lands on the player.
// What a gang member wears and carries: a black balaclava with two holes cut
// for the eyes, a scarf in the gang's colour, and a pistol in the right hand.
// Returns the muzzle flash, so it can be lit when he fires.
let balaclavaKnit = null;
function addGangGear(model, colour) {
  if (!balaclavaKnit) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#131315';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, y, 256, 1); } // knitted ribs
    ctx.globalCompositeOperation = 'destination-out'; // cut the eye holes right through
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(64 + side * 11.5, 62, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    balaclavaKnit = new THREE.CanvasTexture(canvas);
    balaclavaKnit.colorSpace = THREE.SRGBColorSpace;
  }
  const wear = (bone, geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    model.getObjectByName(bone)?.add(mesh);
    return mesh;
  };
  const mask = wear('Head', new THREE.SphereGeometry(0.123, 24, 16), new THREE.MeshStandardMaterial({ map: balaclavaKnit, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide }), 0, 0.1, 0.006);
  mask.scale.set(1, 1.2, 1.1);
  wear('Head', new THREE.CylinderGeometry(0.088, 0.1, 0.07, 16), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9 }), 0, -0.04, 0.005); // scarf

  const metal = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.4, metalness: 0.6 });
  wear('RightHand', new THREE.BoxGeometry(0.035, 0.2, 0.05), metal, 0, 0.14, 0.035);  // slide and barrel, pointing the way the hand points
  wear('RightHand', new THREE.BoxGeometry(0.034, 0.06, 0.11), metal, 0, 0.07, -0.01);  // grip
  const flash = wear('RightHand', new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 0, 0.28, 0.035);
  flash.castShadow = false;
  flash.visible = false;
  return flash;
}

// A gang member fires at the player.
function gangShot(npcs, npc, playerPosition, playerDistance, gangs) {
  const hit = Math.random() < (playerDistance < 12 ? 0.55 : 0.3);
  const miss = hit ? 0 : 1;
  npc.arm[2].getWorldPosition(from);
  to.set(playerPosition.x + (Math.random() - 0.5) * 3 * miss, playerPosition.y + 1.2 + Math.random() * 1.5 * miss, playerPosition.z + (Math.random() - 0.5) * 3 * miss);
  const line = npcs.tracers[npcs.nextTracer++ % npcs.tracers.length];
  const points = line.geometry.attributes.position;
  points.setXYZ(0, from.x, from.y, from.z);
  points.setXYZ(1, to.x, to.y, to.z);
  points.needsUpdate = true;
  line.material.opacity = 0.9;
  npc.flash.visible = true;
  npc.flashTime = 0.07;
  sfx('shot');
  gangs?.onShot?.(npc, hit);
}

// Hold the gun arm straight out at the player.
function poseAim(npc, playerPosition) {
  face.copy(playerPosition).setY(playerPosition.y + 1.3);
  for (let i = 0; i < 2; i++) {
    npc.arm[i].getWorldPosition(from);
    npc.arm[i + 1].getWorldPosition(to);
    limb.copy(to).sub(from).normalize();
    reach.copy(face).sub(from).normalize();
    turnBoneBy(npc.arm[i], swing.setFromUnitVectors(limb, reach));
  }
}

// A police uniform, added to a copy of the man: peaked cap with a badge, a gold
// badge on the chest, a shoulder radio, and a duty belt with a holster.
function addUniform(model) {
  const navy = new THREE.MeshStandardMaterial({ color: 0x18233f, roughness: 0.7 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9b23a, roughness: 0.3, metalness: 0.8 });
  const wear = (bone, geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    model.getObjectByName(bone)?.add(mesh);
    return mesh;
  };
  wear('Head', new THREE.CylinderGeometry(0.112, 0.104, 0.06, 18), navy, 0, 0.185, 0.005);    // cap band
  wear('Head', new THREE.CylinderGeometry(0.135, 0.114, 0.045, 18), navy, 0, 0.235, 0.0);     // flared crown
  wear('Head', new THREE.CylinderGeometry(0.115, 0.115, 0.012, 18, 1, false, -1.0, 2.0), black, 0, 0.16, 0.04); // peak
  wear('Head', new THREE.BoxGeometry(0.04, 0.045, 0.012), gold, 0, 0.2, 0.108);               // cap badge
  wear('Spine2', new THREE.BoxGeometry(0.05, 0.06, 0.014), gold, 0.085, 0.07, 0.118);         // chest badge
  wear('Spine2', new THREE.BoxGeometry(0.05, 0.08, 0.035), black, -0.13, 0.13, 0.085);        // shoulder radio
  wear('Hips', new THREE.BoxGeometry(0.36, 0.06, 0.245), black, 0, 0.07, 0.005);              // duty belt
  wear('Hips', new THREE.BoxGeometry(0.05, 0.05, 0.012), gold, 0, 0.07, 0.13);                // buckle
  wear('Hips', new THREE.BoxGeometry(0.06, 0.16, 0.09), black, -0.2, -0.01, 0.01);            // holster
  wear('Hips', new THREE.BoxGeometry(0.05, 0.07, 0.06), black, 0.19, 0.03, 0.05);             // handcuff pouch
}

const OFFICER_RUN = 5.6, OFFICER_WALK = 1.5;
const OFFICER_HEALTH = 130, OFFICER_RESPAWN = 45; // tougher than most; a new officer takes over the post after a while

// police: { wanted, canCatch, onArrest(officer) }. While `wanted` is true the officers run the player down.
// gangs: { canTarget, onShot(npc, hit), onAlert(npc) }. Gang members shoot at the player when he
// trespasses on their turf or attacks one of them.
export function updateNpcs(npcs, playerPosition, dt, onStrike, police, gangs) {
  const view = npcs.view || { x: playerPosition.x, z: playerPosition.z, cx: playerPosition.x, cz: playerPosition.z, fx: 0, fz: 0 };
  npcs.quiet = (npcs.quiet || 0) - dt; // a pause between passers-by speaking
  clock += dt;
  tick++;
  view.stormy = !!npcs.stormy;          // a hurricane: people get off the streets
  view.drawn = 0;
  for (const npc of npcs) if (npc.stream && !npc.away && npc.group.visible) view.drawn++; // how many of the crowd are on screen
  for (const crew of Object.values(npcs.crews || {})) crew.alert = Math.max(0, crew.alert - dt);
  for (const line of npcs.tracers || []) line.material.opacity = Math.max(0, line.material.opacity - dt * 7);
  for (const cop of npcs.officers || []) {
    if (cop.state === 'dead') { // shot, stabbed or beaten down: he falls, and later a new officer takes his post
      cop.timer -= dt;
      const rising = cop.timer <= 0;
      cop.fall = Math.min(1, cop.fall + dt * 2.2);
      const tipped = cop.fall * cop.fall;
      cop.tilt.rotation[cop.fallWay[0]] = cop.fallWay[1] * Math.PI / 2 * tipped;
      cop.tilt.position.y = 0.12 * tipped;
      for (const { bone, from, to: limp } of cop.deathPose) bone.quaternion.slerpQuaternions(from, limp, tipped);
      if (rising) {
        cop.tilt.rotation.set(0, 0, 0);
        cop.tilt.position.y = 0;
        for (const { bone, from } of cop.deathPose) bone.quaternion.copy(from);
        if (!cop.getUp) { cop.group.position.set(cop.post.x, 0, cop.post.z); cop.health = OFFICER_HEALTH; } // (only thrown down: he gets up where he is)
        Object.assign(cop, { deathPose: null, state: 'idle', fall: 0, getUp: false });
      }
      continue;
    }
    cop.state = 'idle';
    const position = cop.group.position;
    cop.group.visible = inSight(view, position);
    let pace = 0, heading = cop.post.facing;
    if (police?.wanted && Math.hypot(playerPosition.x - position.x, playerPosition.z - position.z) < 450) { // (only the police who are anywhere near: Miami's do not swim to Jamaica)
      const dx = playerPosition.x - position.x, dz = playerPosition.z - position.z, distance = Math.hypot(dx, dz) || 1;
      heading = Math.atan2(dx, dz);
      if (distance < 1.4 && police.canCatch) police.onArrest(cop);
      else if (distance > 1.1) {
        const stride = Math.min(OFFICER_RUN * dt, distance - 1.0), wasX = position.x, wasZ = position.z;
        position.x += dx / distance * stride;
        position.z += dz / distance * stride;
        pace = 2;
        if (waterDepthAt(position) > 0.35) { position.x = wasX; position.z = wasZ; pace = 0; } // an officer does not walk out over the water: he stops at its edge
      }
    } else {
      const dx = cop.post.x - position.x, dz = cop.post.z - position.z, distance = Math.hypot(dx, dz);
      if (distance > 0.3) { // walking back to his post
        position.x += dx / distance * OFFICER_WALK * dt;
        position.z += dz / distance * OFFICER_WALK * dt;
        heading = Math.atan2(dx, dz);
        pace = 1;
      }
    }
    pushOut(position, 0.35);
    position.y = floorAt(position);
    let turn = heading - cop.group.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    cop.group.rotation.y += turn * Math.min(1, 10 * dt);
    cop.pace += (pace - cop.pace) * Math.min(1, 6 * dt);
    cop.actions.Idle.setEffectiveWeight(Math.max(0, 1 - cop.pace));
    cop.actions.Walk.setEffectiveWeight(cop.pace <= 1 ? cop.pace : 2 - cop.pace);
    cop.actions.Run.setEffectiveWeight(Math.max(0, cop.pace - 1));
    if (!cop.group.visible) continue; /* out of sight: no need to animate him */
    cop.mixer.update(dt);
    if (cop.face && cop.state !== 'dead') liveFace(cop, dt, speeches.some((speech) => speech.who === cop));
  }
  // The cashier: stands still, and his head follows the player round the shop.
  for (const cashier of npcs.cashiers || []) {
    // Shop staff who are out of sight are neither drawn nor moved.
    if (cashier.block) { cashier.blockHigh ??= cashier.block.height; cashier.block.height = cashier.dead > 0 ? 0 : cashier.blockHigh; } // (once they are down, they are no longer in the way)
    cashier.group.visible = inSight(view, cashier.group.position, 110);
    if (!cashier.group.visible && npcs.grip?.victim !== cashier && !cashier.runTo) continue; // (a lifeguard on a rescue keeps going, seen or not)
    cashier.bones.forEach((bone, i) => bone.quaternion.copy(cashier.clean[i])); // undo last frame's head turn
    if (cashier.dead <= 0) cashier.mixer.update(dt);
    cashier.bones.forEach((bone, i) => cashier.clean[i].copy(bone.quaternion));
    if (cashier.dead <= 0) { fidget(cashier, dt); if (cashier.face) liveFace(cashier, dt, speeches.some((speech) => speech.who === cashier)); } // they glance about, shift their weight, blink, and their mouths move when they speak
    if (cashier.spot?.runner) { // an athlete: the race moves them; here they just run or stand
      cashier.pace = (cashier.pace || 0) + ((cashier.running ? 1 : 0) - (cashier.pace || 0)) * Math.min(1, 8 * dt);
      cashier.runAction.setEffectiveWeight(cashier.pace);
      cashier.idleAction.setEffectiveWeight(1 - cashier.pace);
      cashier.mixer.update(dt * cashier.pace * 0.5); // (a sprinter's legs go faster than a jogger's)
      continue;
    }
    if (cashier.spot?.swimmer) {
      // Somebody having a swim: lying in the water doing a front crawl, round and round in a lazy loop.
      const lap = performance.now() * 0.00016 + cashier.home.x, reach = 5 + (cashier.home.z % 3);
      const px = cashier.home.x + Math.cos(lap) * reach, pz = cashier.home.z + Math.sin(lap * 0.83) * reach * 0.7;
      cashier.group.rotation.y = Math.atan2(px - cashier.group.position.x, pz - cashier.group.position.z);
      cashier.group.position.set(px, -0.14 + Math.sin(performance.now() * 0.002 + cashier.home.x) * 0.03, pz);
      cashier.model.rotation.x = 1.3;
      const side = axis.set(1, 0, 0).applyQuaternion(cashier.group.quaternion), stroke = performance.now() * 0.0042 + cashier.home.z;
      for (const [upper, fore, lag] of [[cashier.cb.armL, cashier.cb.foreL, 0], [cashier.cb.armR, cashier.cb.foreR, Math.PI]]) {
        turnBoneBy(upper, swing.setFromAxisAngle(side, Math.atan2(Math.sin(stroke + lag), Math.cos(stroke + lag))));
        turnBoneBy(fore, swing.setFromAxisAngle(side, -0.8 * Math.max(0, Math.sin(stroke + lag - 1.9))));
      }
      turnBoneBy(cashier.cb.head, swing.setFromAxisAngle(side, -0.8));
      continue;
    }
    // Strangled: he drops behind the counter, and someone new takes over the till after a while.
    if (cashier.dead > 0) {
      cashier.dead -= dt;
      cashier.fall = Math.min(1, cashier.fall + dt * 2);
      if (cashier.dead <= 0) { cashier.fall = 0; cashier.choke = 0; cashier.bend = 0; cashier.group.position.copy(cashier.home); cashier.group.rotation.y = cashier.facing; }
    }
    cashier.model.rotation.x = -Math.PI / 2 * cashier.fall * cashier.fall;
    cashier.model.position.y = 0.12 * cashier.fall;
    const held = npcs.grip?.victim === cashier;
    cashier.choke += ((held ? 1 : 0) - cashier.choke) * Math.min(1, 5 * dt);
    if (held) cashier.chokeTime = npcs.grip.time;
    // Held by the throat he is pulled a step forward and bent over the counter toward the
    // player (he stays on his own side of it); let go, he straightens up and steps back.
    let standX = cashier.home.x, standZ = cashier.home.z, bend = 0;
    if (held) {
      const hx = playerPosition.x - cashier.home.x, hz = playerPosition.z - cashier.home.z, apart = Math.hypot(hx, hz) || 1;
      standX += hx / apart * 0.55;
      standZ += hz / apart * 0.55;
      bend = Math.min(1.0, Math.max(0, apart - 1.0) / 0.45); // the further away he is, the further over he is hauled
      cashier.group.rotation.y = Math.atan2(hx, hz);
    }
    cashier.bend = (cashier.bend || 0) + (bend - (cashier.bend || 0)) * Math.min(1, 5 * dt);
    if (cashier.runTo && cashier.dead <= 0) {
      // The lifeguard on a rescue: he sprints down the sand and ploughs out through the water.
      const place = cashier.group.position, rx = cashier.runTo.x - place.x, rz = cashier.runTo.z - place.z, left = Math.hypot(rx, rz);
      const depth = waterDepthAt(place);
      cashier.running = left > (cashier.spot?.inmate ? 0.25 : 0.7);
      if (cashier.running) {
        const stride = Math.min(left, (cashier.spot?.inmate ? cashier.spot.pace || 1.3 : depth > 0.5 ? 3.4 : 6.5) * dt);
        place.x += rx / left * stride;
        place.z += rz / left * stride;
        cashier.group.rotation.y = Math.atan2(rx, rz);
      }
      place.y = depth > 0 ? -Math.min(depth, 1.1) : floorAt(place);
    } else if (cashier.dead <= 0) {
      cashier.running = false;
      cashier.group.position.x += (standX - cashier.group.position.x) * Math.min(1, 5 * dt);
      cashier.group.position.z += (standZ - cashier.group.position.z) * Math.min(1, 5 * dt);
    }
    if (cashier.runAction) {
      cashier.pace = (cashier.pace || 0) + ((cashier.running ? 1 : 0) - (cashier.pace || 0)) * Math.min(1, 8 * dt);
      cashier.runAction.setEffectiveWeight(cashier.pace);
      cashier.idleAction.setEffectiveWeight(1 - cashier.pace);
    }
    if (cashier.bend > 0.01) {
      const side = axis.set(1, 0, 0).applyQuaternion(cashier.group.quaternion);
      turnBoneBy(cashier.cb.spine, swing.setFromAxisAngle(side, cashier.bend));
      turnBoneBy(cashier.cb.head, swing.setFromAxisAngle(side, -0.6 * cashier.bend)); // his face stays up, toward the player
    }
    if (cashier.choke > 0.01) poseChoked(cashier, cashier.choke, cashier.chokeTime / CHOKE_TIME);
    if (cashier.dead > 0) continue;
    const dx = playerPosition.x - cashier.group.position.x, dz = playerPosition.z - cashier.group.position.z;
    // A gun in the shop: his hands go up.
    const scared = npcs.threat && cashier.meek && !held && Math.hypot(dx, dz) < 7 && Math.abs(playerPosition.y - cashier.group.position.y) < 2;
    cashier.handsUp += ((scared ? 1 : 0) - cashier.handsUp) * Math.min(1, 4 * dt);
    if (cashier.spot?.drinker && !held) { // now and then, a swig from the bottle
      cashier.sip = Math.max(0, (cashier.sip || 0) - dt);
      const beat = Math.sin(performance.now() * 0.0007 + cashier.home.x * 3), lift = Math.max(cashier.sip > 0 ? Math.sin(Math.min(1, cashier.sip / 2.4) * Math.PI) : 0, Math.max(0, beat - 0.82) / 0.18);
      cashier.drink = (cashier.drink || 0) + (lift - (cashier.drink || 0)) * Math.min(1, 6 * dt);
      const side = axis.set(1, 0, 0).applyQuaternion(cashier.group.quaternion);
      turnBoneBy(cashier.cb.armR, swing.setFromAxisAngle(side, -0.7 * cashier.drink));
      turnBoneBy(cashier.cb.foreR, swing.setFromAxisAngle(side, -1.75 * cashier.drink));
      turnBoneBy(cashier.cb.head, swing.setFromAxisAngle(side, -0.25 * cashier.drink));
    }
    if (cashier.spot?.sits && !held && cashier.dead <= 0 && !cashier.running) { // sitting on a bench: thighs out in front, shins down, hands on the knees
      cashier.legs ??= ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'].map((name) => cashier.group.getObjectByName(name));
      cashier.group.position.y = (cashier.spot.inmate ? cashier.group.position.y : cashier.home.y) - 0.44;
      const side = axis.set(1, 0, 0).applyQuaternion(cashier.group.quaternion);
      for (let k = 0; k < 4; k++) if (cashier.legs[k]) turnBoneBy(cashier.legs[k], swing.setFromAxisAngle(side, k < 2 ? -1.5 : 1.5));
      if (!cashier.spot.phone) for (const [upper, fore] of [[cashier.cb.armL, cashier.cb.foreL], [cashier.cb.armR, cashier.cb.foreR]]) { turnBoneBy(upper, swing.setFromAxisAngle(side, -0.45)); turnBoneBy(fore, swing.setFromAxisAngle(side, -0.5)); }
      else { turnBoneBy(cashier.cb.armL, swing.setFromAxisAngle(side, -0.45)); turnBoneBy(cashier.cb.foreL, swing.setFromAxisAngle(side, -0.5)); }
    }
    if (cashier.spot?.phone && !held && !scared && cashier.dead <= 0) { // looking at a phone: it is held up in front of the chest, head bowed over it, thumb going
      const side = axis.set(1, 0, 0).applyQuaternion(cashier.group.quaternion), thumb = Math.sin(performance.now() * 0.006 + cashier.home.x) * 0.04;
      turnBoneBy(cashier.cb.armR, swing.setFromAxisAngle(side, -0.5));
      turnBoneBy(cashier.cb.foreR, swing.setFromAxisAngle(side, -1.45 + thumb));
      turnBoneBy(cashier.cb.head, swing.setFromAxisAngle(side, 0.38));
    }
    if (cashier.spot?.dancer && !held && !scared) { // dancing: bouncing on the beat, turning this way and that, arms going
      const beat = performance.now() * 0.001 * Math.PI * 2 * (122 / 60) + cashier.home.x * 2.3, style = Math.floor(Math.abs(cashier.home.x * 7)) % 3;
      cashier.group.position.y = cashier.home.y + Math.abs(Math.sin(beat / 2)) * 0.07;
      cashier.group.rotation.y = cashier.facing + Math.sin(beat / 4) * 0.7;
      const front = axis.set(0, 0, 1).applyQuaternion(cashier.group.quaternion);
      turnBoneBy(cashier.cb.spine, swing.setFromAxisAngle(front, Math.sin(beat / 2) * 0.16));
      turnBoneBy(cashier.cb.head, swing.setFromAxisAngle(front, -Math.sin(beat / 2) * 0.12));
      const up = style === 0 ? 1.5 + Math.sin(beat) * 0.35 : style === 1 ? 0.7 + Math.sin(beat / 2) * 0.6 : 0.45 + Math.abs(Math.sin(beat / 2)) * 0.5; // hands in the air, waving side to side, or pumping at the waist
      turnBoneBy(cashier.cb.armL, swing.setFromAxisAngle(front, up));
      turnBoneBy(cashier.cb.armR, swing.setFromAxisAngle(front, -(style === 1 ? 0.7 - Math.sin(beat / 2) * 0.6 : up)));
      turnBoneBy(cashier.cb.foreL, swing.setFromAxisAngle(front, 0.7 + Math.sin(beat) * 0.4));
      turnBoneBy(cashier.cb.foreR, swing.setFromAxisAngle(front, -0.7 - Math.sin(beat + 1) * 0.4));
    }
    if (cashier.handsUp > 0.01) {
      const front = axis.set(0, 0, 1).applyQuaternion(cashier.group.quaternion), h = cashier.handsUp;
      turnBoneBy(cashier.cb.armL, swing.setFromAxisAngle(front, 1.9 * h));
      turnBoneBy(cashier.cb.armR, swing.setFromAxisAngle(front, -1.9 * h));
      turnBoneBy(cashier.cb.foreL, swing.setFromAxisAngle(front, 1.0 * h));
      turnBoneBy(cashier.cb.foreR, swing.setFromAxisAngle(front, -1.0 * h));
    }
    let want = Math.atan2(dx, dz) - cashier.group.rotation.y;
    want = Math.atan2(Math.sin(want), Math.cos(want));
    if (Math.hypot(dx, dz) > 9) want = 0;                 // nobody about: looks straight ahead
    want = THREE.MathUtils.clamp(want, -1.3, 1.3);        // a neck only turns so far
    cashier.look += (want - cashier.look) * Math.min(1, 4 * dt);
    turnBoneBy(cashier.bones[0], swing.setFromAxisAngle(UP, cashier.look * 0.35));
    turnBoneBy(cashier.bones[1], swing.setFromAxisAngle(UP, cashier.look * 0.65));
  }

  for (const npc of npcs) {
    const position = npc.group.position;
    npc.timer -= dt;
    // Crowd members with no place near the player wait off the map until one comes free.
    if (npc.away) {
      npc.retry -= dt;
      if (npc.retry <= 0) { npc.retry = 0.6 + Math.random() * 0.8; joinCrowd(npc, view); }
      continue;
    }
    npc.group.visible = inSight(view, position);

    if (npc.state === 'dead') {
      // Topple over (backwards, forwards or to one side) with limbs going
      // limp, then lie there until it's time to be replaced.
      const rising = npc.getUp && npc.timer <= 0; // only thrown to the floor: he gets back up
      npc.fall = rising ? npc.fall - dt * 2.2 : Math.min(1, npc.fall + dt * 2.2 * (npc.fallPace || 1));
      if (npc.reel) { // still going backwards from the blow as they go down
        position.x += npc.reel.x * dt; position.z += npc.reel.z * dt;
        const keep = Math.max(0, 1 - 4.5 * dt);
        npc.reel.x *= keep; npc.reel.z *= keep;
        pushOut(position, 0.35);
        if (Math.hypot(npc.reel.x, npc.reel.z) < 0.12) npc.reel = null;
      }
      if (rising && npc.fall <= 0) {
        npc.tilt.rotation.set(0, 0, 0);
        npc.tilt.position.y = 0;
        for (const { bone, from } of npc.deathPose) bone.quaternion.copy(from);
        Object.assign(npc, { deathPose: null, state: 'idle', timer: 0.4, fall: 0, getUp: false });
        continue;
      }
      // Down, but not giving up: a moment after hitting the floor they push themselves half-way up, and sink
      // back. (Those who were only knocked over try twice, and then make it.)
      npc.down = npc.fall >= 1 ? (npc.down || 0) + dt : 0;
      const tries = npc.getUp ? [1.0, 2.6] : [1.2], heave = tries.reduce((most, at) => Math.max(most, npc.down > at && npc.down < at + 1.3 ? Math.sin((npc.down - at) / 1.3 * Math.PI) : 0), 0);
      const lying = Math.max(0, npc.fall - 0.24 * heave);
      const tipped = lying * lying; // slow at first, then faster, like a real fall
      npc.tilt.rotation[npc.fallWay[0]] = npc.fallWay[1] * Math.PI / 2 * tipped;
      npc.tilt.position.y = 0.12 * tipped;
      npc.tilt.rotation.y = (npc.roll || 0) * tipped;                          // (nobody lands dead straight)
for (const { bone, from, to: limp } of npc.deathPose) bone.quaternion.slerpQuaternions(from, limp, tipped);
      // The knees give first: they sag at the legs for a moment, and it is from there that they topple.
      const buckle = Math.sin(Math.PI * Math.min(1, npc.fall / 0.62)) * (rising ? 0.5 : npc.crumple || 1);
      if (buckle > 0.01) {
        npc.legs ??= ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'].map((name) => npc.model.getObjectByName(name));
        const across = limb.set(1, 0, 0).applyQuaternion(npc.group.quaternion).clone();
        for (let i = 0; i < 4; i++) if (npc.legs[i]) turnBoneBy(npc.legs[i], swing.setFromAxisAngle(across, (i < 2 ? -0.62 : 1.24) * buckle));
        npc.tilt.position.y -= 0.17 * buckle;
      }
      if (npc.timer <= 0 && npc.stream) leaveCrowd(npc);                              // a new face turns up somewhere out of sight
      else if (npc.timer <= 0 && !npc.still) place(npc, npc.home ?? playerPosition); // city people come back in the city
      else if (npc.timer <= 0 && npc.corner && !npc.getUp && !npc.inBout) reviveNpc(npc); // a boxer is back on his feet in his corner
      continue;
    }

if (npc.stun > 0) npc.stun -= dt;
    if (npc.rage > 0) npc.rage -= dt;
    if (npc.tired > 0) npc.tired = Math.max(0, npc.tired - dt * (npc.state === 'chase' || npc.state === 'strike' ? 0.012 : 0.05)); // they get their breath back, slowly
    const stunned = npc.stun > 0;
    if (npc.shove) { // knocked back a step by a blow
      position.x += npc.shove.x * dt; position.z += npc.shove.z * dt;
      const keep = Math.max(0, 1 - 8 * dt);
      npc.shove.x *= keep; npc.shove.z *= keep;
      if (Math.hypot(npc.shove.x, npc.shove.z) < 0.15) npc.shove = null;
    }
    const toPlayerX = playerPosition.x - position.x, toPlayerZ = playerPosition.z - position.z;
    const playerDistance = Math.hypot(toPlayerX, toPlayerZ);
    // Left behind: once he is a long way off (or well behind the camera), this person is taken away and can turn up ahead instead.
    if (npc.chat && npc.state !== 'idle' && npc.state !== 'walk') endChat(npc.chat); // (something more pressing came up)
    if (npc.stream && npcs.grip?.victim !== npc && (npc.state === 'idle' || npc.state === 'walk') && !(npc.talkTime > 0) && !npc.chat
      && (playerDistance > GONE || (playerDistance > 58 && !npc.group.visible && Math.random() < dt * 0.6)
        || (playerDistance > 72 && view.drawn > MOST_DRAWN + 2 && Math.random() < dt)
        || (view.stormy && (playerDistance > 22 || !npc.group.visible) && Math.random() < dt * 0.6))) { // (and in a hurricane everybody hurries indoors) // (and when too many are on screen, the furthest specks go)
      if (npc.group.visible) view.drawn--;
      leaveCrowd(npc);
      continue;
    }
    // Passers-by say something now and then when he is close, and cry out at the sight of a gun.
    npc.chatter -= dt;
    if (!npc.gang && npc.fighter === undefined && playerDistance < 7 && npc.chatter <= 0 && npcs.quiet <= 0 && (npc.state === 'idle' || npc.state === 'walk')) {
      speak(npc, pickNew(npcs.threat ? SCARED : npc.lane?.island ? (position.z < -500 ? CUBAN : ISLAND) : npc.temper && Math.random() < 0.6 ? MOODS[npc.temper] : AMBIENT));
      npc.look = { player: true, time: 2.6, wait: 0 };
      if (npc.temper === 'friendly') npc.chatter = 8 + Math.random() * 12; else if (npc.temper === 'grumpy' || npc.temper === 'timid') npc.chatter = 30 + Math.random() * 40; // (some never stop talking; some hardly start)
      npc.chatter = 18 + Math.random() * 30;
      npcs.quiet = 3.5;
    }
    // Now and then (one time in twenty that he comes close to somebody) they walk over to him and start talking.
    const close = playerDistance < 6;
    if (close && !npc.wasClose && npc.stream && !npc.gang && npc.fighter === undefined && (npc.state === 'idle' || npc.state === 'walk') && !npc.chat && !(npc.talkTime > 0) && !npcs.threat && !view.stormy && npcs.grip?.victim !== npc && (debug.greet || Math.random() < 1 / 20)) npc.approach = 10;
    if (close) npc.wasClose = true; else if (playerDistance > 9) npc.wasClose = false;
    // A glance at him as he goes by (most people; not everybody).
    if (playerDistance < 6 && !npc.glanced && (npc.state === 'idle' || npc.state === 'walk')) { npc.glanced = true; if (!npc.look && Math.random() < 0.65) npc.look = { player: true, time: 0.7 + Math.random() * 1.4, wait: Math.random() * 0.5 }; }
    else if (playerDistance > 10) npc.glanced = false;
    // They remember. Somebody he hit, or who watched him do something bad, knows him when he comes back: the nervous
    // ones get out of his way, the ones with a temper come and finish it, and the rest keep an eye on him.
    if (npc.grudge && (npc.state === 'idle' || npc.state === 'walk')) {
      const g = npc.grudge;
      if (clock > g.until) npc.grudge = null;
      else if (playerDistance > 20) g.left = true;
      else if (g.left && playerDistance < 11 && !npc.notice && !(npc.calling > 0) && npcs.grip?.victim !== npc && canSee(npc, playerPosition.x, playerPosition.y, playerPosition.z, 11)) {
        g.left = false;
        if (npc.chat) endChat(npc.chat);
        npc.talkTime = 0; npc.approach = 0;
        if (g.kind === 'hit' && (npc.temper === 'hothead' || npc.temper === 'tough' || npc.temper === 'grumpy') && weakness(npc) < 0.6) { speak(npc, pick(BACK_ANGRY), 3); npc.state = 'chase'; npc.timer = 20; npc.grudge = null; }
        else if (g.kind === 'hit' || npc.temper === 'timid') { speak(npc, pick(BACK_SCARED), 3); npc.state = 'flee'; npc.timer = 7; }
        else { speak(npc, pick(BACK_WARY), 3); npc.notice = { x: playerPosition.x, z: playerPosition.z, level: 1, loud: false, t: 0, wait: 0, what: 'back', until: 5 + Math.random() * 3, depth: 2, from: null }; }
      }
    }
    let pace = 0;       // 0 standing, 1 walking, 2 running
    let heading = null; // the way they want to face
    const held = npcs.grip?.victim === npc;
    // Islanders passing close to one another sometimes stop to talk.
    if (npc.lane?.island && !npc.chat && !held && (npc.state === 'idle' || npc.state === 'walk') && !(npc.talkTime > 0) && !npcs.threat && !view.stormy && (npc.chatWait = (npc.chatWait ?? Math.random() * 20) - dt) <= 0) {
      npc.chatWait = 3 + Math.random() * 4; // (look again in a few seconds)
      const friend = npcs.find((one) => one !== npc && one.lane?.island && !one.away && !one.chat && !(one.talkTime > 0) && (one.state === 'idle' || one.state === 'walk')
        && Math.abs(one.group.position.y - position.y) < 1 && Math.hypot(one.group.position.x - position.x, one.group.position.z - position.z) < 6 && Math.hypot(one.group.position.x - position.x, one.group.position.z - position.z) > 1.2);
      if (friend && playerDistance < 45) {
        const talks = position.z < -500 ? CUBA_TALK : YARD_TALK;
        npc.chat = friend.chat = { a: npc, b: friend, time: 0, next: 0.8, said: 0, lines: pick(talks) };
        npc.state = friend.state = 'idle';
      }
    }
    npc.choke = (npc.choke || 0) + ((held ? 1 : 0) - (npc.choke || 0)) * Math.min(1, 5 * dt);
    if (held) npc.chokeTime = npcs.grip.time;

if (held) {
      // Held by the throat: pulled in close, face to face, and going nowhere.
      position.x += (npcs.grip.spot.x - position.x) * Math.min(1, 6 * dt);
      position.z += (npcs.grip.spot.z - position.z) * Math.min(1, 6 * dt);
      heading = Math.atan2(toPlayerX, toPlayerZ);
      npc.aiming = false;
    } else if (npc.duo && npc.state !== 'chase' && npc.state !== 'strike') {
      // The two outside Snappy's. They stand about on the forecourt; when he comes near they stroll over and say
      // their piece (the tanned one first, then his friend), stand with him a while, and wander back.
      npc.state = 'idle';
      npc.again = (npc.again || 0) - dt;
      if (npc.partner && npc.partner.state !== 'dead') { // (they stand side by side, not one inside the other)
        const px = position.x - npc.partner.group.position.x, pz = position.z - npc.partner.group.position.z, gap = Math.hypot(px, pz);
        if (gap < 1.1 && gap > 0.01) { position.x += px / gap * (1.1 - gap) * Math.min(1, 4 * dt); position.z += pz / gap * (1.1 - gap) * Math.min(1, 4 * dt); }
      }
      const homeX = npc.spot.x - position.x, homeZ = npc.spot.z - position.z, fromHome = Math.hypot(homeX, homeZ);
      if (npc.nose > 0) {
        npc.nose -= dt;
        heading = Math.atan2(toPlayerX, toPlayerZ);
      } else if (npc.coming && playerDistance < 17 && !npcs.threat) {
        heading = Math.atan2(toPlayerX, toPlayerZ);
        const arm = npc.duo === 'tan' ? 1.7 : 2.3;
        if (playerDistance > arm + 0.15) { const stride = Math.min(WALK_SPEED * 1.2 * dt, playerDistance - arm); position.x += toPlayerX / playerDistance * stride; position.z += toPlayerZ / playerDistance * stride; pace = 1; }
        else if (!npc.said) {
          npc.sayIn = (npc.sayIn ?? (npc.duo === 'tan' ? 0.2 : 3.6)) - dt;
          if (npc.sayIn <= 0) { npc.said = true; npc.stay = npc.duo === 'tan' ? 5.4 : 1.9; const line = DUO_LINES[npc.duo][npcs.duoTurn % 3]; speak(npc, line, 4.5); sayAloud(line.replace('Snappy\'s', 'Snappys'), npc.duo === 'tan' ? 0 : 1); npcs.quiet = 5; }
        } else if ((npc.stay -= dt) <= 0) { // enough talk: they start it. Fists up, and in they come, and they keep at it for well over a minute
          npc.coming = false;
          if (npc.duo === 'tan') { speak(npc, 'Get him!', 2); sayAloud('Get him!', 0); }
          Object.assign(npc, { state: 'chase', rage: 80, timer: 80, rageHits: 0, sizeUp: undefined, strikeTime: 0, struck: false });
        }
      } else {
        if (npc.coming) { npc.coming = false; }
        npc.said = false; npc.sayIn = undefined;
        if (fromHome > 0.35) { position.x += homeX / fromHome * Math.min(WALK_SPEED * dt, fromHome); position.z += homeZ / fromHome * Math.min(WALK_SPEED * dt, fromHome); heading = Math.atan2(homeX, homeZ); pace = 1; }
        else {
          heading = playerDistance < 12 ? Math.atan2(toPlayerX, toPlayerZ) : -Math.PI / 2;
          if (playerDistance < 9 && npc.again <= 0 && !npcs.threat && npc.duo === 'tan') { // "Yo!": over they both come
            npcs.duoTurn = (npcs.duoTurn ?? -1) + 1;
            for (const one of [npc, npc.partner]) if (one && one.state !== 'dead' && !(one.rage > 0)) { one.coming = true; one.again = 45; }
          }
        }
      }
    } else if (npc.gang) {
      // Gang members guard their turf. Come too close, or hurt one, and the whole gang opens fire.
      npc.flashTime = (npc.flashTime || 0) - dt;
      if (npc.flashTime <= 0) npc.flash.visible = false;
      const canTarget = gangs?.canTarget ?? true;
      if (npc.crew.alert <= 0 && playerDistance < 9 && canTarget) {
        npc.crew.alert = 20;
        gangs?.onAlert?.(npc);
      }
      if (npc.crew.alert > 0 && canTarget) {
        if (playerDistance < 32) npc.crew.alert = Math.max(npc.crew.alert, 12); // stays angry while he is near
        heading = Math.atan2(toPlayerX, toPlayerZ);
        const hurtBad = weakness(npc) > 0.5 || npc.hurtLeg > 0;
        if (hurtBad && playerDistance < 26) { stepAway(npc, playerPosition.x, playerPosition.z, 1.5 * vigour(npc), dt); pace = 0.9; } // badly hit: he backs off, still facing him
        else if (!hurtBad && playerDistance > 11 && playerDistance < 60) { // closes in to shooting range
          position.x += toPlayerX / playerDistance * RUN_SPEED * 0.7 * dt;
          position.z += toPlayerZ / playerDistance * RUN_SPEED * 0.7 * dt;
          pace = 2;
        }
        npc.shootTimer -= dt;
        if (npc.shootTimer <= 0 && playerDistance < 38) {
          npc.shootTimer = 0.9 + Math.random() * 1.1;
          gangShot(npcs, npc, playerPosition, playerDistance, gangs);
        }
        npc.aiming = true;
      } else {
        npc.aiming = false;
        const dx = npc.post.x - position.x, dz = npc.post.z - position.z, distance = Math.hypot(dx, dz);
        if (distance > 0.4) { // strolls back to his spot
          position.x += dx / distance * WALK_SPEED * dt;
          position.z += dz / distance * WALK_SPEED * dt;
          heading = Math.atan2(dx, dz);
          pace = 1;
        } else {
          heading = npc.postFacing;
        }
      }
    } else if (npc.calling > 0 && (npc.state === 'idle' || npc.state === 'walk' || npc.state === 'flee')) {
      // Ringing the police. They do not take their eyes off him: as he comes nearer they back away, and if he comes
      // for them (or has a gun out) they turn and run, phone still at their ear.
      if (npc.chat) endChat(npc.chat);
      Object.assign(npc, { state: 'idle', timer: Math.max(npc.timer, 1.5), notice: null, talkTime: 0, approach: 0 });
      npc.bolt = playerDistance < 4.5 || (npcs.threat && playerDistance < 14) ? 1.4 : Math.max(0, (npc.bolt || 0) - dt);
      if (npc.bolt > 0) { heading = stepAway(npc, playerPosition.x, playerPosition.z, RUN_SPEED * 0.9 * vigour(npc), dt); pace = 2; }
      else { heading = Math.atan2(toPlayerX, toPlayerZ); if (playerDistance < 10) { stepAway(npc, playerPosition.x, playerPosition.z, 1.05, dt); pace = 0.7; } }
    } else if (npc.notice && (npc.state === 'idle' || npc.state === 'walk')) {
      // They have noticed something. First they stop and look (a beat late, the way people do; and somebody who only
      // caught it from the person next to them looks at that person first). Then it depends who they are: some run,
      // some back off and watch, some just stand and stare. And whatever they do, the people near them notice that.
      const n = npc.notice;
      if (npc.chat) endChat(npc.chat);
      Object.assign(npc, { state: 'idle', timer: Math.max(npc.timer, 1), talkTime: 0, approach: 0 });
      n.t += dt;
      if (!n.what && n.from && !n.from.away) heading = Math.atan2(n.from.group.position.x - position.x, n.from.group.position.z - position.z);
      else if (n.t > Math.min(0.3, n.wait)) heading = playerDistance < 40 ? Math.atan2(toPlayerX, toPlayerZ) : Math.atan2(n.x - position.x, n.z - position.z);
      const bolt = () => { npc.notice = null; npc.state = 'flee'; npc.timer = 5 + Math.random() * 5; };
      if (!n.what && n.t > n.wait) {
        const nerve = ({ timid: 0.05, calm: 0.5, friendly: 0.45, grumpy: 0.65, hothead: 0.85, tough: 1 }[npc.temper] ?? 0.5) + Math.random() * 0.3;
        const fright = (n.level >= 3 ? 0.95 : n.level === 2 ? 0.7 : 0.3) + (n.loud ? 0.25 : 0) + (playerDistance < 6 ? 0.15 : 0) - (n.depth ? 0.2 : 0);
        if (nerve < fright && !npc.still) { bolt(); if (npcs.quiet <= 0) { speak(npc, pick(SEEN_RUN), 2.4); npcs.quiet = 1.2; } }
        else {
          n.what = playerDistance < 8 ? 'back' : 'watch';
          n.until = n.t + 4 + Math.random() * 6;
          if (npcs.quiet <= 0 && Math.random() < 0.6) { speak(npc, pick(n.depth ? SEEN_NEXT : SEEN_STAY), 3); npcs.quiet = 1.8; }
        }
        if (n.depth < 2) for (const other of npcs) { // ...and it spreads
          if (other === npc || !ordinary(other) || other.notice || other.calling > 0 || (other.state !== 'idle' && other.state !== 'walk')) continue;
          const there = other.group.position;
          if (Math.hypot(there.x - position.x, there.z - position.z) < 10 && Math.abs(there.y - position.y) < 3 && clearTo(other, position.x, position.y, position.z))
            other.notice = { x: n.x, z: n.z, level: n.level, loud: false, t: 0, wait: 0.5 + Math.random() * 0.9, what: null, depth: n.depth + 1, from: npc };
        }
      } else if (n.what) {
        if (playerDistance < 3.2 && npc.temper !== 'tough' && npc.temper !== 'hothead' && !npc.still) bolt();           // he is coming this way
        else if (n.what === 'back' && playerDistance < 9 && !npc.still) { stepAway(npc, playerPosition.x, playerPosition.z, 1.0, dt); pace = 0.7; }
        if (npc.notice && n.t > n.until) { npc.notice = null; npc.timer = 0.3; }
      }
    } else if (npc.state === 'mug') {
      // A mugger: runs up to him and stands there with the knife out.
      heading = Math.atan2(toPlayerX, toPlayerZ);
      if (playerDistance > 1.7) {
        const stride = Math.min(RUN_SPEED * 1.15 * dt, playerDistance - 1.6);
        position.x += toPlayerX / playerDistance * stride;
        position.z += toPlayerZ / playerDistance * stride;
        pace = 2;
      }
    } else if (npc.chat && !(npc.talkTime > 0) && (npc.state === 'idle' || npc.state === 'walk')) {
      // Stopped for a chat with somebody: they stand face to face and take turns to speak.
      const chat = npc.chat, other = chat.a === npc ? chat.b : chat.a;
      if (other.chat !== chat || other.away || (other.state !== 'idle' && other.state !== 'walk') || npcs.threat || view.stormy) endChat(chat);
      else {
        npc.state = 'idle';
        heading = Math.atan2(other.group.position.x - position.x, other.group.position.z - position.z);
        if (chat.a === npc && (chat.time += dt) >= chat.next) {
          if (chat.said >= chat.lines.length) endChat(chat);
          else {
            const talker = chat.said % 2 ? chat.b : chat.a, line = chat.lines[chat.said++];
            speak(talker, line, 2.6);
            chat.next = chat.time + 2.0 + line.length * 0.03 + Math.random() * 1.3; // (nobody answers on the beat)
          }
        }
      }
    } else if (npc.approach > 0 && (npc.state === 'idle' || npc.state === 'walk') && !npc.chat) {
      // Coming over for a word: they walk up to him, stop at arm's length, and say what is on their mind.
      npc.approach -= dt;
      heading = Math.atan2(toPlayerX, toPlayerZ);
      if (npcs.threat || playerDistance > 13) npc.approach = 0;                       // (he has gone, or pulled a gun: never mind)
      else if (playerDistance > 1.7) { const stride = Math.min(WALK_SPEED * 1.15 * dt, playerDistance - 1.6); position.x += toPlayerX / playerDistance * stride; position.z += toPlayerZ / playerDistance * stride; pace = 1; npc.state = 'idle'; }
      else { npc.approach = 0; npc.talkTime = 9; npcs.quiet = 4; speak(npc, pick(OPENERS[npc.lane?.island ? (position.z < -500 ? 'cuba' : 'island') : npc.temper] || OPENERS.calm), 4.5); }
    } else if (npc.talkTime > 0 && (npc.state === 'idle' || npc.state === 'walk')) {
      // Being spoken to: they stop and face him.
      npc.talkTime -= dt;
      heading = Math.atan2(toPlayerX, toPlayerZ);
      if (playerDistance > 9) npc.talkTime = 0;
    } else if (npc.state === 'flee') {
      // Running for it: straight away from him, as fast as they can go.
      const fx = position.x - playerPosition.x, fz = position.z - playerPosition.z, far = Math.hypot(fx, fz) || 1, wasX = position.x, wasZ = position.z;
      position.x += fx / far * RUN_SPEED * vigour(npc) * dt;                    // (hurt, or out of breath, they do not get away so fast)
      position.z += fz / far * RUN_SPEED * vigour(npc) * dt;
      if (npc.lane?.area && !onJamaica(position.x, position.z, 0.95)) { position.x = wasX; position.z = wasZ; } // (not into the sea)
      pushOut(position, 0.35);
      heading = Math.atan2(fx, fz);
      pace = 2;
      if (npc.timer <= 0) { npc.state = 'idle'; npc.timer = 1; }
    } else if (npc.state === 'idle' && npc.cross?.stage === 'wait') {
      // At the kerb, waiting to cross: they face the road and watch the lights. When the traffic is held, over they go.
      heading = npc.lane === LANES[0] ? 0 : Math.PI;
      npc.cross.waited += dt;
      if (npc.cross.waited > 45) { npc.cross = null; npc.timer = 0; }                       // (given up)
      else if (npc.cross.waited > 0.8 && canCross(npc.cross.x)) {
        npc.cross.stage = 'go';
        npc.nextLane = npc.cross.to;
        npc.target.set(npc.cross.x + (Math.random() - 0.5) * 0.8, 0, npc.cross.to.at);
        npc.state = 'walk';
        npc.timer = 25;
      }
    } else if (npc.state === 'idle') {
      if (npc.timer <= 0 && !npc.still) { if (npc.stream) stroll(npc); else wander(npc, 6, 18); }
    } else if (npc.state === 'walk') {
      const dx = npc.target.x - position.x, dz = npc.target.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.5 || npc.timer <= 0) {
        npc.state = 'idle';
        npc.timer = npc.lane?.area ? (Math.random() < 0.3 ? 0.3 : 2 + Math.random() * 9) : Math.random() < 0.6 ? 0 : 1.5 + Math.random() * 4; // on the pavements most keep walking; islanders stop and stand about
        if (npc.nextLane) { npc.lane = npc.nextLane; npc.nextLane = null; }
        if (npc.cross?.stage === 'to' && distance < 0.5) { npc.cross.stage = 'wait'; npc.timer = 99; }   // at the kerb: now they wait
        else if (npc.cross) npc.cross = null;                                                             // across (or never got there)
      } else {
        const beforeX = position.x, beforeZ = position.z;
        if (npc.lane?.area) {
          // An islander ambles: the path bends one way and then the other, and nobody walks at quite the same speed.
          npc.seed ??= Math.random() * 100;
          const bend = Math.sin(performance.now() * 0.0005 * (0.6 + (npc.seed % 1)) + npc.seed) * Math.min(0.9, distance / 6);
          const way = Math.atan2(dx, dz) + bend, speed = WALK_SPEED * (0.7 + (npc.seed % 7) / 12);
          position.x += Math.sin(way) * speed * dt;
          position.z += Math.cos(way) * speed * dt;
          heading = way;
          if (!onJamaica(position.x, position.z, 0.95)) { position.x = beforeX; position.z = beforeZ; npc.timer = 0; } // never into the sea
        } else {
          const brisk = npc.cross?.stage === 'go' ? 1.3 : 1;                 // (nobody dawdles in the middle of the road)
          position.x += dx / distance * WALK_SPEED * (npc.stride || 1) * brisk * dt; // (everybody walks at their own pace)
          position.z += dz / distance * WALK_SPEED * (npc.stride || 1) * brisk * dt;
          heading = Math.atan2(dx, dz);
        }
        pushOut(position, 0.35);
        pace = 1;
        // Not getting anywhere? Something solid is in the way. Rather than walk on the spot
        // against it, they turn round and go another way.
        const made = Math.hypot(position.x - beforeX, position.z - beforeZ);
        npc.stuck = made < WALK_SPEED * dt * 0.45 ? (npc.stuck || 0) + dt : 0;
        if (npc.stuck > 0.5) {
          npc.stuck = 0;
          npc.blocked = (npc.blocked || 0) + 1;
          if (npc.stream && npc.blocked >= 4 && !npc.group.visible) leaveCrowd(npc); // properly boxed in, and nobody is looking
          else if (npc.stream) { npc.dir = -npc.dir; npc.nextLane = null; stroll(npc, true); }
          else wander(npc, 4, 12);
          if (npc.away) continue;
        } else if (made > WALK_SPEED * dt * 0.9) npc.blocked = 0;
      }
    } else if (npc.state === 'chase') {
      // Angry: run straight at the player.
      heading = Math.atan2(toPlayerX, toPlayerZ);
const street = npc.fighter === undefined;                                // (boxers come straight in; people in the street square up first)
      if (stunned) {
        // reeling: nothing, for a moment
      } else if (street && playerDistance <= STRIKE_RANGE + 0.5 && (npc.sizeUp ??= (0.15 + Math.random() * 0.75) * (1 + 1.6 * (npc.tired || 0)) + (Math.random() < 0.18 ? 0.5 + Math.random() * 0.7 : 0)) > 0) {
        // Sizing him up: a step or two round to one side, and nobody waits the same length of time before they swing.
        npc.sizeUp -= dt;
        npc.circle ??= Math.random() < 0.5 ? -1 : 1;
        if (Math.random() < dt * 0.5) npc.circle = -npc.circle;                // (round the other way)
        const inOut = playerDistance < 0.95 ? -0.7 : Math.sin(clock * 3.1 + (npc.seed || 0)) * 0.5; // in and out as they go round
        position.x += (-toPlayerZ * npc.circle * 1.15 + toPlayerX * inOut) / playerDistance * dt;
        position.z += (toPlayerX * npc.circle * 1.15 + toPlayerZ * inOut) / playerDistance * dt;
        pace = 0.8;
      } else if (playerDistance <= STRIKE_RANGE + (street ? 0.5 : 0)) {
        npc.state = 'strike';
        npc.strikeTime = 0;
        npc.struck = false;
        npc.sizeUp = undefined; npc.circle = undefined;
        npc.tempo = (0.85 + Math.random() * 0.4) * (1 - 0.25 * (npc.tired || 0)); // no two swings at the same speed, and slower as they tire
        npc.tired = Math.min(1, (npc.tired || 0) + 0.045);
      } else if (npc.timer <= 0) {
        npc.state = 'idle'; // gave up
        npc.timer = 2;
      } else {
        const stride = Math.min(RUN_SPEED * vigour(npc) * dt, playerDistance - STRIKE_RANGE + 0.05);
        position.x += toPlayerX / playerDistance * stride;
        position.z += toPlayerZ / playerDistance * stride;
        pace = 2;
      }
    } else if (npc.state === 'strike') {
      heading = Math.atan2(toPlayerX, toPlayerZ);
if (!stunned) npc.strikeTime += dt / STRIKE_TIME * (npc.quick || 1) * (npc.tempo || 1); // (boxers swing faster)
      if (!stunned && npc.strikeTime > 0.2 && npc.strikeTime < 0.45 && playerDistance > STRIKE_RANGE) { // they step in behind the punch
        const stepIn = Math.min(3.2 * dt, playerDistance - STRIKE_RANGE);
        position.x += toPlayerX / playerDistance * stepIn; position.z += toPlayerZ / playerDistance * stepIn;
      }
      if (!npc.struck && npc.strikeTime >= 0.45) {
        npc.struck = true;
        if (playerDistance < STRIKE_RANGE + 0.6) { // he may have dodged
          // (In a rage he does not stop to watch him fall: quick ones to the head, and every fifth is the big one that puts him down.)
          const kind = npc.rage > 0 ? (npc.rageHits++ % 5 === 4 ? 'punch' : 'jab') : npc.kind === 'man' ? 'punch' : 'slap';
          playStrike(kind === 'punch' && npc.rage > 0 ? 'heavy' : kind);
          onStrike?.(kind, npc);
        }
      }
      if (npc.strikeTime >= 1) {
        if (npc.rage > 0) { npc.state = 'chase'; npc.timer = npc.rage; npc.strikeTime = 0; npc.struck = false; npc.sizeUp = (0.1 + Math.random() * 0.3) * (1 + 1.5 * (npc.tired || 0)) + (Math.random() < 0.12 ? 0.6 : 0); } // not finished with him: again, and again (with a breath between, as it goes on)
        else if (npc.duo) { npc.state = 'idle'; npc.timer = 1; }
        else if (!npc.still && npc.fighter === undefined && (npc.temper === 'hothead' || npc.temper === 'tough') && npc.timer > 3 && weakness(npc) < 0.7) { npc.state = 'chase'; npc.strikeTime = 0; npc.struck = false; } // one is not enough for somebody like that
        else if (npc.still) { npc.state = 'idle'; npc.timer = 99; } else if (npc.stream) stroll(npc); else wander(npc, 10, 18); // point made; they walk off
      }
    }

    // Weight: nobody starts, stops or turns in an instant; everybody has a pace of their own; and people on the move
    // step round each other (always to the same side, the way people do) instead of walking through one another.
    const onFoot = npc.state === 'walk' || npc.state === 'chase' || npc.state === 'flee';
    if (onFoot && npc.last && dt > 0) {
      const mx = position.x - npc.last.x, mz = position.z - npc.last.z;
      if (Math.hypot(mx, mz) < 1.2) {
        npc.gait ??= 0.84 + Math.random() * 0.34;
        const quick = npc.state === 'walk' ? npc.gait * (npc.hurtLeg > 0 ? 0.55 : 1) : 1, ease = Math.min(1, (npc.state === 'walk' ? 4.5 : 9) * dt);
        npc.vx = (npc.vx || 0) + (mx / dt * quick - (npc.vx || 0)) * ease;
        npc.vz = (npc.vz || 0) + (mz / dt * quick - (npc.vz || 0)) * ease;
        position.x = npc.last.x + npc.vx * dt;
        position.z = npc.last.z + npc.vz * dt;
      } else npc.vx = npc.vz = 0;                                             // (moved somewhere else entirely)
      for (const other of npcs) {
        if (other === npc || other.state === 'dead' || other.away) continue;
        const ox = position.x - other.group.position.x, oz = position.z - other.group.position.z, gap = Math.hypot(ox, oz);
        if (gap < 0.75 && gap > 0.001) { const shove = (0.75 - gap) * 0.5; position.x += (ox / gap - oz / gap * 0.7) * shove; position.z += (oz / gap + ox / gap * 0.7) * shove; }
        else if (npc.state === 'walk' && gap < 2.1 && gap > 0.001) { // somebody right in front: they ease off and drift round, before it comes to bumping
          const fx = Math.sin(npc.group.rotation.y), fz = Math.cos(npc.group.rotation.y);
          if ((-ox * fx - oz * fz) / gap > 0.7) { const near = (2.1 - gap) / 1.35; position.x += (-fx * WALK_SPEED * 0.45 + fz * 0.6) * near * dt; position.z += (-fz * WALK_SPEED * 0.45 - fx * 0.6) * near * dt; }
        }
      }
      if (npc.state === 'walk' && playerDistance < 2.1 && playerDistance > 0.3) { // and the same for him: round, not into
        const fx = Math.sin(npc.group.rotation.y), fz = Math.cos(npc.group.rotation.y);
        if ((toPlayerX * fx + toPlayerZ * fz) / playerDistance > 0.7) { const near = (2.1 - playerDistance) / 1.8; position.x += (-fx * WALK_SPEED * 0.45 + fz * 0.6) * near * dt; position.z += (-fz * WALK_SPEED * 0.45 - fx * 0.6) * near * dt; }
      }
    } else if (!onFoot) npc.vx = npc.vz = 0;
    pushOut(position, 0.35); // can't walk through walls
    position.y = floorAt(position);
    const going = npc.last && dt > 0 ? Math.hypot(position.x - npc.last.x, position.z - npc.last.z) / dt : WALK_SPEED;
    (npc.last ??= { x: 0, z: 0 }).x = position.x; npc.last.z = position.z;
    if (npc.state === 'walk') pace = Math.min(pace, going / WALK_SPEED * 1.2);  // held up, they stand and wait, rather than walking on the spot

    if (heading !== null) {
      // Turn to face that way, taking the short way round.
      let turn = heading - npc.group.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      npc.group.rotation.y += turn * Math.min(1, (npc.state === 'walk' ? 5 : 10) * dt); // (a stroller turns in an arc; somebody in a hurry snaps round)
    }

    if (debug.pace !== null) pace = debug.pace;
    npc.pace += (pace - npc.pace) * Math.min(1, 6 * dt);
    const p = npc.pace;
    npc.actions.Idle.setEffectiveWeight(Math.max(0, 1 - p));
    npc.actions.Walk.setEffectiveWeight(p <= 1 ? p : 2 - p);
    npc.actions.Run.setEffectiveWeight(Math.max(0, p - 1));

    // Undo last frame's arm swing before animating (the animation system only
    // rewrites a bone when its animated value changes), then remember the clean pose.
    if (!npc.group.visible) continue; // out of sight: no need to animate them
    // Far down the street nobody can tell whether somebody moves thirty times a second or sixty: people a long way off
    // (who are only strolling or standing) are animated every other picture, and the very distant ones every fourth.
    npc.owed = (npc.owed || 0) + dt;
    const every = npc.state !== 'idle' && npc.state !== 'walk' ? 1 : playerDistance > 95 ? 4 : playerDistance > 42 ? 2 : 1;
    if (every > 1 && (tick + (npc.slot ??= (Math.random() * 4) | 0)) % every) continue;
    const step = npc.owed;
    npc.owed = 0;
    for (const { bone, rotation } of npc.clean) bone.quaternion.copy(rotation);
    npc.mixer.update(step * (npc.state === 'walk' ? Math.max(0.55, Math.min(1.4, going / WALK_SPEED)) : 1)); // their legs keep time with the ground they cover
    for (const entry of npc.clean) entry.rotation.copy(entry.bone.quaternion);
    if (npc.state === 'strike') poseStrike(npc, playerPosition, Math.min(1, npc.strikeTime));
    if (npc.react && npc.cb) poseReact(npc, step);
    if (npc.block > 0 && npc.cb) poseBlock(npc, step);
    if (npc.dodge > 0 && npc.cb) poseDodge(npc, step);
    const talking = speeches.some((speech) => speech.who === npc);
    if (npc.cb && npc.state !== 'strike') { poseLook(npc, step, playerPosition); poseTalk(npc, step, talking); }
    if (npc.cb) poseHurt(npc, step);
    if (npc.calling > 0 && npc.cb) poseCall(npc, step);
    if (npc.nose > 0 && npc.cb && npc.state !== 'dead') poseNose(npc, step);
    if (npc.gang && npc.aiming) poseAim(npc, playerPosition);
    if (npc.state === 'mug') poseAim(npc, playerPosition); // the knife, held out at him
    if (npc.choke > 0.01) poseChoked(npc, npc.choke, (npc.chokeTime || 0) / CHOKE_TIME);
    if (npc.parts) fidget(npc, step);
    if (npc.hair) swayHair(npc, step, going);
    if (npc.face) liveFace(npc, step, talking, playerDistance < 25);
  }
}

// What somebody says when they come over to him of their own accord. (He can answer with T.)
const OPENERS = {
  calm: ['Excuse me, have you got the time?', 'Sorry to bother you. Is the beach this way?', 'Do I know you from somewhere?', 'Nice day for it, isn\'t it?'],
  friendly: ['Hey! You look like you know this town. Where is good to eat?', 'Love the hat! Where did you get it?', 'Hi there! Lovely day, isn\'t it? I just had to say.', 'You look lost, friend. Can I help?'],
  timid: ['Um, sorry... is this the way to the bank?', 'Excuse me... you dropped... oh. No. Sorry.', 'Sorry, could you tell me where the police station is?'],
  hothead: ['Hey. You. Were you looking at me just now?', 'You are in my way. Twice now. What is your problem?', 'Oi! That your truck parked like that?'],
  grumpy: ['You. Is that your dog that keeps barking?', 'In my day people looked where they were going.', 'Have you seen the price of beer in this town? Have you?'],
  tough: ['Got a light?', 'You from round here? Did not think so.', 'Word of advice: stay off Brew St after dark.'],
  island: ['Wah gwaan, stranger? First time pon di island?', 'Yuh want a tour? Mi know every corner.', 'Bredda, yuh look like yuh need a cold drink.'],
  cuba: ['¡Oye, amigo! ¿Primera vez en Cuba?', 'Psst. You want cigars? Very good, very cheap.', '¿Americano? Welcome, welcome!'],
};
// The small things people do without thinking: glance round, look at their watch, scratch their head, shift their weight.
const fidgetTurn = new THREE.Quaternion(), fidgetAxis = new THREE.Vector3();
function fidget(npc, dt) {
  const calm = npc.cashier ? npc.dead <= 0 && !(npc.choke > 0.01) && !(npc.handsUp > 0.05) && !npc.running : (npc.state === 'idle' || npc.state === 'walk') && !npc.chat && !(npc.choke > 0.01);
  if (!npc.fidget) {
    if (!calm) return;
    npc.fidgetWait = (npc.fidgetWait ?? 2 + Math.random() * 9) - dt;
    if (npc.fidgetWait > 0) return;
    const kinds = npc.cashier && !npc.stander ? ['look', 'look', 'shift'] : npc.state === 'walk' ? ['look', 'look', 'watch'] : ['look', 'look', 'watch', 'scratch', 'shift', 'shift']; // (anybody sitting or holding something keeps their arms where they are)
    npc.fidget = { kind: debug.fidget || kinds[(Math.random() * kinds.length) | 0], t: 0, long: 1.8 + Math.random() * 1.6, way: Math.random() < 0.5 ? -1 : 1 };
  }
  const now = npc.fidget;
  now.t += dt;
  if (now.t >= now.long || !calm) { npc.fidget = null; npc.fidgetWait = debug.fidget ? 0.6 : 3 + Math.random() * 11; return; }
  const amount = Math.sin(Math.PI * now.t / now.long) ** 0.6, parts = npc.parts, facing = npc.group.quaternion;
  const turn = (bone, x, y, z, angle) => { if (bone) turnBoneBy(bone, fidgetTurn.setFromAxisAngle(fidgetAxis.set(x, y, z).applyQuaternion(facing).normalize(), angle)); };
  if (now.kind === 'look') { turn(parts.neck, 0, 1, 0, now.way * 0.3 * amount); turn(parts.head, 0, 1, 0, now.way * 0.5 * amount); }
  else if (now.kind === 'watch') { turn(parts.armL, 1, 0, 0, -0.55 * amount); turn(parts.foreL, 1, 0, 0, -1.35 * amount); turn(parts.foreL, 0, 1, 0, -0.5 * amount); turn(parts.head, 1, 0, 0, 0.38 * amount); turn(parts.head, 0, 1, 0, 0.25 * amount); }
  else if (now.kind === 'scratch') { turn(parts.armR, 1, 0, 0, -2.0 * amount); turn(parts.foreR, 1, 0, 0, -1.5 * amount + Math.sin(now.t * 15) * 0.1 * amount); turn(parts.head, 0, 0, 1, -0.12 * amount); }
  else { turn(parts.chest, 0, 0, 1, now.way * 0.09 * amount); turn(parts.head, 0, 0, 1, -now.way * 0.07 * amount); }
}
// --- Faces that are alive ---------------------------------------------------------------------------------
// Eyes: they blink every few seconds, and now and then glance to one side and back (not often: mostly people look
// where they are going). Mouths: while somebody is speaking, their mouth opens and closes with the words.
const faceTint = new THREE.Color(), eyeTurn = new THREE.Quaternion(), eyeAim = new THREE.Euler();
// Somebody's build: how tall, how broad, how much they carry round the middle. (The head stays head-sized however
// broad they are. alreadyBroad: for people whose breadth has been set already, so that only the head needs putting right.)
function shapeBody(model, tall, girth, belly, alreadyBroad = 0) {
  const part = (name) => model.getObjectByName(name);
  if (!alreadyBroad) { model.scale.x *= tall * girth; model.scale.y *= tall; model.scale.z *= tall * girth; }
  if (belly !== 1 && part('Spine') && part('Spine1')) { part('Spine').scale.set(belly, 1, belly * 1.08); part('Spine1').scale.set(1 / belly, 1, 1 / (belly * 1.08)); }
  if (part('Head')) part('Head').scale.setScalar(1 / (alreadyBroad || girth) ** 0.75);
}
// Skin with a soft sheen to it, where cloth is dull: a copy of a material with a map of where it shines.
const sheens = new Map();
function sheen(material) {
  const image = material.map?.image;
  if (!image || material.roughnessMap) return material;
  if (sheens.has(material.uuid)) return sheens.get(material.uuid);
  const canvas = document.createElement('canvas'), s = 256;
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, s, s);
  const pixels = ctx.getImageData(0, 0, s, s), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const high = Math.max(d[i], d[i + 1], d[i + 2]), low = Math.min(d[i], d[i + 1], d[i + 2]), skin = high >= 40 && high - low >= 10 && d[i] > d[i + 1] && d[i + 1] >= d[i + 2]; // skin is the warm part of the picture
    d[i] = 255; d[i + 1] = skin ? 116 + ((i >> 2) * 7 & 15) : 226; d[i + 2] = 0; d[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const rough = new THREE.CanvasTexture(canvas);
  Object.assign(rough, { flipY: material.map.flipY, wrapS: material.map.wrapS, wrapT: material.map.wrapT, colorSpace: THREE.NoColorSpace });
  const copy = material.clone();
  copy.roughnessMap = rough;
  copy.roughness = 1;
  sheens.set(material.uuid, copy);
  return copy;
}
function makeFaceLife(model, tint, hair) {
  const head = model.getObjectByName('Head'), eyes = ['LeftEye', 'RightEye'].map((name) => model.getObjectByName(name)).filter((eye) => eye && eye.parent === head);
  if (!head || eyes.length < 2) return null;
  let tone = null;
  model.traverse((part) => { if (part.isMesh && part.material.userData?.skin) tone = part.material.userData.skin; });
  const lidTone = new THREE.Color().setRGB(...(tone || [0.78, 0.58, 0.46].map((part, n) => part * (tint?.[n] ?? 1))), THREE.SRGBColorSpace).multiplyScalar(0.92), lidPaint = new THREE.MeshStandardMaterial({ color: lidTone.clone(), roughness: 0.75 });
  const lids = eyes.map((eye) => { const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 8), lidPaint); lid.position.copy(eye.position); lid.position.z += 0.0035; lid.scale.set(1.3, 1, 0.55); lid.visible = false; head.add(lid); return lid; });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a0d0a, roughness: 0.6 }));
  mouth.position.set(0, eyes[0].position.y - 0.066, eyes[0].position.z + 0.0125);
  mouth.scale.set(1.25, 0.3, 0.3);
  mouth.visible = false;
  head.add(mouth);
  // The small things that are only seen close to: a glint in each eye, lips that part over teeth when they speak,
  // and eyebrows (the colour of their hair) that go up when they are frightened and down when they are angry.
  let skinned = null, wantBrows = false;
  model.traverse((part) => { if (part.isSkinnedMesh && part.skeleton?.bones.some((bone) => bone.name === 'Head')) { skinned = part; wantBrows = wantBrows || !!part.material.userData?.brows; } });
  const at = skinned ? headVerts(skinned) : null, extras = new THREE.Group();
  head.add(extras);
  const small = (geometry, paint, x, y, z) => { const mesh = new THREE.Mesh(geometry, paint); mesh.position.set(x, y, z); extras.add(mesh); return mesh; };
  const ball = new THREE.SphereGeometry(1, 12, 8), eyeFront = at?.eyeFront ?? eyes[0].position.z + 0.012;
  const glintPaint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glints = eyes.map((eye) => { const glint = small(ball, glintPaint, eye.position.x + 0.0032, eye.position.y + 0.0034, eyeFront - 0.0004); glint.scale.setScalar(0.0014); return glint; });
  const lipPaint = new THREE.MeshStandardMaterial({ color: lidTone.clone().multiply(new THREE.Color(0.84, 0.58, 0.58)), roughness: 0.42 });
  const lipTop = small(ball, lipPaint, 0, mouth.position.y + 0.0036, mouth.position.z + 0.0012), lipLow = small(ball, lipPaint, 0, mouth.position.y - 0.0042, mouth.position.z + 0.0012);
  lipTop.scale.set(0.0175, 0.0022, 0.0042); lipLow.scale.set(0.016, 0.0028, 0.0048);
  const teeth = small(new THREE.BoxGeometry(0.023, 0.0042, 0.003), new THREE.MeshStandardMaterial({ color: 0xf1eee4, roughness: 0.25 }), 0, mouth.position.y + 0.0016, mouth.position.z + 0.0034);
  lipTop.visible = lipLow.visible = teeth.visible = false;
  let brows = [];
  if (wantBrows && hair !== undefined) {
    const browPaint = new THREE.MeshStandardMaterial({ color: new THREE.Color(hair).multiplyScalar(0.82), roughness: 0.9 });
    brows = [1, -1].map((side) => { const brow = small(ball, browPaint, side * (at.ex + 0.003), at.ey + 0.0155, at.browZ - 0.0019); brow.scale.set(0.0175, 0.0026, 0.003); brow.rotation.set(0, side * 0.3, -side * 0.1); return { mesh: brow, side, y: brow.position.y }; });
  }
  return { extras, glints, lipTop, lipLow, lipY: lipLow.position.y, teeth, brows, brow: 0, eyes: eyes.map((bone) => ({ bone, rest: bone.quaternion.clone() })), lids, lidTone, lidPaint, mouth, blinkIn: 1 + Math.random() * 4, blink: 0, lookIn: Math.random() * 3, yaw: 0, pitch: 0, wantYaw: 0, wantPitch: 0, said: 0 };
}
function liveFace(npc, dt, talking, near = true) {
  const face = npc.face;
  if (face.extras) face.extras.visible = near; // (the small things are only there when he is near enough to see them)
  if ((face.blinkIn -= dt) <= 0) { face.blink = 0.15; face.blinkIn = Math.random() < 0.12 ? 0.3 : 1.8 + Math.random() * 3.6; } // (now and then, two blinks close together)
  face.blink = Math.max(0, face.blink - dt);
  const shut = face.blink > 0 ? Math.sin(Math.PI * (1 - face.blink / 0.15)) : 0;
  for (const lid of face.lids) { lid.visible = shut > 0.08; lid.scale.y = 0.2 + 0.85 * shut; }
  if (face.glints) for (const glint of face.glints) glint.visible = shut < 0.5;
  if (face.brows?.length) { // up (and together) with fright, down with anger, and a little life in them while they talk
    const scared = npc.state === 'flee' || !!npc.notice || npc.calling > 0 || npc.handsUp > 0.05 || npc.choke > 0.3 || npc.nose > 0, angry = npc.state === 'chase' || npc.state === 'strike' || npc.state === 'mug' || npc.rage > 0;
    const want = scared ? 1 : angry ? -1 : talking ? 0.3 + 0.3 * Math.sin(face.said * 2.1) : 0;
    face.brow += (want - face.brow) * Math.min(1, 8 * dt);
    for (const brow of face.brows) { brow.mesh.position.y = brow.y + (face.brow > 0 ? 0.0042 : 0.0026) * face.brow; brow.mesh.rotation.z = -brow.side * (0.1 + (face.brow > 0 ? 0.2 : 0.32) * face.brow); }
  }
  if ((face.lookIn -= dt) <= 0) { // mostly straight ahead; a glance aside one time in three
    const glance = !talking && !(npc.talkTime > 0) && Math.random() < 0.5;
    if (glance && Math.random() < 0.35 && face.blink <= 0) face.blink = 0.15; // (eyes often shut for an instant as they move)
    face.wantYaw = glance ? (Math.random() - 0.5) * 0.62 : 0;
    face.wantPitch = glance ? (Math.random() - 0.5) * 0.18 : 0;
    face.lookIn = glance ? 0.4 + Math.random() * 1.1 : 0.9 + Math.random() * 2.8;
  }
  const lead = THREE.MathUtils.clamp((npc.lookYaw || 0) * 0.5, -0.3, 0.3);   // looking round: the eyes get there first
  face.yaw += (face.wantYaw + lead - face.yaw) * Math.min(1, 16 * dt);            // eyes move in quick jumps
  face.pitch += (face.wantPitch - face.pitch) * Math.min(1, 16 * dt);
  eyeTurn.setFromEuler(eyeAim.set(face.pitch, face.yaw, 0));
  for (const eye of face.eyes) eye.bone.quaternion.copy(eye.rest).premultiply(eyeTurn);
  if (talking) {
    face.said += dt;
    const open = Math.abs(Math.sin(face.said * 11.5)) * (0.45 + 0.55 * Math.abs(Math.sin(face.said * 3.7 + 1)));  // syllables, in bursts like words
    face.mouth.visible = open > 0.14;
    face.mouth.scale.y = 0.22 + open * 0.75;
    if (face.teeth) { // the lips part, and there are teeth behind them
      face.lipTop.visible = face.lipLow.visible = open > 0.14;
      face.lipLow.position.y = face.lipY - open * 0.0042;
      face.teeth.visible = open > 0.34;
    }
  } else { face.mouth.visible = false; if (face.teeth) face.lipTop.visible = face.lipLow.visible = face.teeth.visible = false; }
}
// Hair swings back as they walk, bounces with each step, and lifts in the wind.
function swayHair(npc, dt, going) {
  const now = performance.now() / 1000, speed = Math.min(6, going || 0);
  npc.hairSwing = (npc.hairSwing || 0) + (speed * 0.085 - (npc.hairSwing || 0)) * Math.min(1, 4 * dt);
  const bounce = Math.sin(now * 9) * 0.07 * Math.min(1, speed / 1.4), gust = 0.035 + 0.3 * wind.strength.value;
  for (const lock of npc.hair) {
    const breeze = Math.sin(now * 1.7 + lock.phase) * gust;
    lock.pivot.rotation.x = lock.lean + (npc.hairSwing + bounce + breeze) * lock.gain;
    lock.pivot.rotation.z = Math.sin(now * 1.3 + lock.phase * 1.7) * gust * 0.6 * lock.gain;
  }
}

// --- The crowd ------------------------------------------------------------------------------------
// Ordinary people keep to the pavements: both sides of the long main road, and both sides of
// Brew St either side of the junction. Each lane is a straight line with nothing built on it.
const LANES = [
  { along: 'x', at: -7.95, from: -300, to: 930, wide: 0.5 }, { along: 'x', at: -0.8, from: -300, to: 930, wide: 0.6 }, // (the near one keeps clear of the lamp posts)
  { along: 'z', at: 620.3, from: -54, to: -11.5, wide: 0.4 }, { along: 'z', at: 627.4, from: -54, to: -11.5, wide: 0.3 }, // (kept clear of the lamp posts and signs)
  { along: 'z', at: 620.3, from: 2.5, to: 33, wide: 0.4 }, { along: 'z', at: 627.4, from: 2.5, to: 33, wide: 0.3 },
];
// On Jamaica: the street through the town, and two paths by the airstrip and the houses there.
// (On Jamaica nobody keeps to a line: they wander anywhere on the island. See ISLAND below.)
const ISLAND_AREA = { island: true, area: true };
const HANGOUTS = [[2683, -924], [2696, -924], [2696, -911], [2667, -908], [2676, -904], [2684, -896], [2650, -918], [2700, -918], [2740, -900], [2751, -866], [2620, -918], [3180, -22], [3148, -55], [3090, -55], [3220, -55], [3232, -42], [3204, -12], [2702, -27], [2745, -22], [2830, -108], [2880, -112], [2790, -110], [2760, -5]];
const LANE_ODDS = [0, 0, 0, 0, 1, 1, 1, 1, 2, 3, 4, 5]; // most people are on the main road
const FAR = 92, GONE = 112;   // how far out people are put, and how far away they are taken off again
const MOST_DRAWN = 14;        // no more than this many are brought into view ahead of him
const spot = new THREE.Vector3();
// Whether somebody at `position` could be on screen: close by, or roughly in front of the camera.
function inSight(view, position, limit = 170) {
  const dx = position.x - view.cx, dz = position.z - view.cz, distance = Math.hypot(dx, dz);
  if (distance < 9) return true;
  if (distance > limit) return false;
  if (view.fx === 0 && view.fz === 0) return true; // looking straight up or down: everything might be
  return (dx * view.fx + dz * view.fz) / distance > 0.25;
}
// Take somebody out of the crowd (they are parked far off the map, and nothing is worked out for them).
function leaveCrowd(npc) {
  clearGore(npc);
  npc.away = true;
  npc.retry = 0.3 + Math.random();
  npc.group.visible = false;
  npc.group.position.set(1e5, -500, 1e5);
}
// Bring somebody into the crowd on a pavement near the player, but never where he would see them pop up:
// only behind the camera, or so far ahead that they are a speck.
function joinCrowd(npc, view) {
  if (view.stormy) return; // nobody comes out in a hurricane
  for (let attempt = 0; attempt < 6; attempt++) {
    const lane = view.x > 2300 ? ISLAND_AREA : LANES[LANE_ODDS[(Math.random() * LANE_ODDS.length) | 0]];
    if (lane.area) { // on Jamaica: anywhere on the island, most of them in and around the town and the airstrip
      const angle = Math.random() * Math.PI * 2, far = 16 + Math.random() * (FAR - 16);
      spot.set(view.x + Math.cos(angle) * far, 0, view.z + Math.sin(angle) * far);
      if (!onJamaica(spot.x, spot.z)) continue;
      pushOut(spot, 0.5);
    }
    const off = lane.area ? 0 : Math.abs((lane.along === 'x' ? view.z : view.x) - lane.at);
    if (off > FAR) continue;
    const reach = Math.sqrt(FAR * FAR - off * off);
    const t = lane.area ? 0 : (lane.along === 'x' ? view.x : view.z) + (Math.random() * 2 - 1) * reach;
    if (t < lane.from || t > lane.to) continue;
    const width = lane.wide ?? 0.8;
    if (lane.area) { /* already placed */ } else if (lane.along === 'x') spot.set(t, 0, lane.at + (Math.random() - 0.5) * width); else spot.set(lane.at + (Math.random() - 0.5) * width, 0, t);
    const distance = Math.hypot(spot.x - view.x, spot.z - view.z);
    // Never where he would see them appear: either out of sight and fairly close, or a speck in the
    // distance ahead. And only so many in front of him at once, so the game never has a crowd to draw.
    const seen = inSight(view, spot);
    if (seen && view.drawn >= MOST_DRAWN) continue;
    if (npc.first ? distance < 5 : distance < 16 || (seen ? distance < 74 : distance > 56)) continue;
    if (seen) view.drawn++;
    setSkin(npc, !!lane.island);
    // Stand them up fresh: on their feet, full health, limbs straight.
    npc.tilt.rotation.set(0, 0, 0);
    npc.tilt.position.y = 0;
    if (npc.deathPose) { for (const { bone, from } of npc.deathPose) bone.quaternion.copy(from); npc.deathPose = null; }
    Object.assign(npc, { health: npc.maxHealth ?? HEALTH, state: 'idle', timer: Math.random() * 2, fall: 0, away: false, first: false, lane, nextLane: null,
      dir: Math.random() < 0.5 ? -1 : 1, stuck: 0, blocked: 0, talkTime: 0, getUp: false, cross: null, stabber: false, notice: null, grudge: null, hold: null, calling: 0, tired: 0, look: null, reel: null, hungUp: false, bolt: 0 });
    npc.group.position.copy(spot);
    npc.group.rotation.y = lane.area ? Math.random() * Math.PI * 2 : lane.along === 'x' ? npc.dir * Math.PI / 2 : (npc.dir > 0 ? 0 : Math.PI);
    return;
  }
}
// Somebody gets out of a car at (x, z): one of the crowd who is not on the street just now (or the one furthest off),
// stood up there, who then walks away to the nearest pavement like anybody else.
export function stepOut(npcs, x, z, facing = 0) {
  let who = null, best = -1;
  for (const npc of npcs) {
    if (!npc.stream || npc.still || npc.chat || npc.cross) continue;
    if (!npc.away && npc.state !== 'idle' && npc.state !== 'walk') continue;
    const far = npc.away ? 1e9 : Math.hypot(npc.group.position.x - x, npc.group.position.z - z);
    if (far > best && far > 50) { best = far; who = npc; }
  }
  if (!who) return null;
  let lane = ISLAND_AREA;
  if (x < 2300) { // the nearest pavement
    let off = Infinity;
    for (const one of LANES) { const t = one.along === 'x' ? x : z, gap = Math.abs((one.along === 'x' ? z : x) - one.at) + Math.max(0, one.from - t, t - one.to); if (gap < off) { off = gap; lane = one; } }
  }
  setSkin(who, !!lane.island);
  who.tilt.rotation.set(0, 0, 0);
  who.tilt.position.y = 0;
  if (who.deathPose) { for (const { bone, from } of who.deathPose) bone.quaternion.copy(from); who.deathPose = null; }
  Object.assign(who, { health: who.maxHealth ?? HEALTH, state: 'idle', timer: 1.1, fall: 0, away: false, first: false, lane, nextLane: null,
    dir: Math.random() < 0.5 ? -1 : 1, stuck: 0, blocked: 0, talkTime: 0, getUp: false, cross: null, stabber: false, notice: null, grudge: null, hold: null, calling: 0, tired: 0, look: null, reel: null, hungUp: false, bolt: 0 });
  who.group.position.set(x, 0, z);
  who.group.rotation.y = facing;
  who.group.visible = true;
  return who;
}
// Walk on along the pavement: usually the same way, sometimes back, now and then across the road.
function stroll(npc, straightBack = false) {
  const lane = npc.lane, position = npc.group.position;
  if (lane.area) { // an islander: off in any direction, to anywhere that is dry land
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Math.random() * Math.PI * 2, far = 3 + Math.random() * 22;
      npc.target.set(position.x + Math.cos(angle) * far, 0, position.z + Math.sin(angle) * far);
      if (attempt === 0 && Math.random() < 0.45) { // drawn to wherever people gather, if one is near: the market, the bar, the church, the street, the airstrip
        const near = HANGOUTS.filter(([hx, hz]) => Math.hypot(hx - position.x, hz - position.z) < 75);
        if (near.length) { const [hx, hz] = near[(Math.random() * near.length) | 0]; npc.target.set(hx + (Math.random() - 0.5) * 12, 0, hz + (Math.random() - 0.5) * 12); }
      }
      if (onJamaica(npc.target.x, npc.target.z)) break;
      npc.target.copy(position);
    }
    npc.state = 'walk';
    npc.timer = 30;
    return;
  }
  if (!straightBack && Math.random() < 0.2) npc.dir = -npc.dir;
  const here = lane.along === 'x' ? position.x : position.z;
  let t = here + npc.dir * (10 + Math.random() * 28);
  if (t < lane.from + 1 || t > lane.to - 1) { npc.dir = -npc.dir; t = THREE.MathUtils.clamp(here + npc.dir * 14, lane.from + 1, lane.to - 1); }
  let across = lane;
  npc.cross = null;
  if (!straightBack && (lane === LANES[0] || lane === LANES[1]) && Math.random() < 0.22) { // over to the other pavement: by the nearest crossing, not just anywhere
    const nearest = CROSSINGS.reduce((best, x) => (Math.abs(x - here) < Math.abs(best - here) ? x : best));
    if (Math.abs(nearest - here) < 75) {
      npc.cross = { x: nearest + (Math.random() - 0.5) * 1.8, to: LANES[lane === LANES[0] ? 1 : 0], stage: 'to', waited: 0 };
      npc.target.set(npc.cross.x, 0, lane === LANES[0] ? -7.8 : -1.2);      // to the kerb, at the crossing
      npc.dir = nearest > here ? 1 : -1;
      npc.state = 'walk';
      npc.timer = 70;
      return;
    }
  }
  const side = across.at + (Math.random() - 0.5) * (across.wide ?? 0.8);
  if (lane.along === 'x') npc.target.set(t, 0, side); else npc.target.set(side, 0, t);
  npc.state = 'walk';
  npc.timer = 45;
}

// --- Talking --------------------------------------------------------------------------------------
// Whatever anyone is saying at the moment: [{ who, text, time }]. The game draws these as speech bubbles.
export const speeches = [];
export function speak(who, text, time = 3.6) {
  const already = speeches.find((speech) => speech.who === who);
  if (already) Object.assign(already, { text, time });
  else speeches.push({ who, text, time });
}
const pick = (lines) => lines[(Math.random() * lines.length) | 0];
const AMBIENT = ['You hear about the bank?', 'Traffic is terrible today.', 'Is it always this humid?', 'Ferry is late again.', 'Smells like rain.', 'Long day.', 'Hot one today, huh?', 'Nice hat.', 'You seen the size of the gators in that lake?', 'Morning.', 'Excuse me.', 'I love this town.', 'Rent went up again.',
  'Did you hear about the fight club?', 'I could go for a cold beer.', 'Watch out for the Sharks round here.', 'My feet are killing me.', 'Is that the guy from the penthouse?',
  'Lost fifty at the casino last night.', 'Somebody stole my cousin\'s car.', 'Beach is lovely this time of day.', 'Hey.', 'Fish are biting off the pier, I hear.', 'Too many cops about lately.'];
// What two islanders say when they stop for a chat: one line each, turn about.
const YARD_TALK = [
  ['Wah gwaan, bredda?', 'Mi deh yah, yuh know. Everyting criss.', 'Yuh a go a di dance tonight?', 'Ya mon! Mi nah miss dat.', 'Likkle more den.', 'Walk good.'],
  ['Yow! Long time mi nuh see yuh.', 'A true. Mi did deh a country.', 'How di family?', 'Dem alright. Mama still a cook up a storm.', 'Tell har mi seh howdy.', 'Mi will. Bless up.'],
  ['Yuh hear seh hurricane a come?', 'Again?! Lawd have mercy.', 'Mi a go board up di window dem.', 'Mi too. Cyaan tek no chance.'],
  ['Di fish dem a bite today?', 'Nuh much. Two likkle snapper, dat a it.', 'Try down by di reef.', 'Tomorrow, if God spare life.'],
  ['Yuh taste Miss Icilda ackee an saltfish yet?', 'Every mawnin, mon! It sweet cyaan done.', 'Mi a go get some now.', 'Hurry up, it soon finish.'],
  ['Di sun hot today, eeh?', 'It a bun mi up! Mi need a cold drink.', 'Come we go a di beach bar.', 'Yuh a buy?', 'Cho! A yuh turn.', 'Alright, alright. Come.'],
  ['Yuh see di race pon di track?', 'Mi see it! Di bwoy fast like lightning.', 'Him a go win gold, mi tell yuh.', 'Jamaica to di world!'],
  ['Mi cyar bruk dung again.', 'Again? Yuh fi sell dat ole ting.', 'Who a go buy it?', 'True ting. Hahaha!'],
  ['Yuh see di stranger wid di hat?', 'Mi see him. Him look like trouble.', 'Nah, him alright. Him buy a round a di bar.', 'Den him a mi fren!'],
  ['Mango season soon come.', 'Mi cyaan wait. Julie mango a di best.', 'East Indian sweeter.', 'Yuh mad? Julie all day.'],
];
const CUBA_TALK = [
  ['¡Oye, asere! ¿Qué bolá?', 'Aquí, en la lucha. ¿Y tú?', 'Bien, bien. ¿Dominó esta noche?', '¡Claro! Trae el ron.'],
  ['¡Qué calor hoy!', 'Terrible. Vamos por un café.', 'Tú pagas.', '¡Siempre yo! Bueno, vamos.'],
  ['¿Viste el carro de Yunior?', 'El rosado? ¡Qué belleza!', 'Sesenta años y camina.', 'Mejor que el mío.'],
];
function endChat(chat) {
  for (const one of [chat.a, chat.b]) if (one.chat === chat) { one.chat = null; one.chatWait = 35 + Math.random() * 50; one.timer = 0.3 + Math.random(); }
}
const ISLAND = ['Wah gwaan?', 'Everyting irie, mon.', 'One love.', 'Respect, bredda.', 'Bless up.', 'Ya mon.', 'No problem, mon.', 'Mi deh yah.', 'Walk good.', 'Big up yuhself.', 'Soon come.', 'Yuh try di jerk chicken yet?', 'Di mountains dem look sweet today.', 'Welcome to yard!', 'Likkle more.', 'Irie.'];
const CUBAN = ['¡Hola!', '¿Qué bolá?', 'Buenos días, amigo.', 'Bienvenido a Cuba.', '¡Qué calor!', 'You like the old cars, eh?', 'Best coffee in the world, at the plaza.', '¡Oye!', 'Tranquilo, tranquilo.', 'Dominoes tonight, you coming?', '¡Vamos!', 'Hasta luego.'];
const SCARED = ['He\'s got a gun!', 'Don\'t shoot!', 'Whoa, whoa, easy!', 'Somebody call the police!', 'Please, I have kids!', 'Put that thing away!'];
// What each sort of person says as he goes by...
const MOODS = {
  calm: ['Morning.', 'Nice day for it.', 'No rush.', 'Take it easy.', 'Lovely evening.'],
  timid: ['Oh! Sorry.', 'Excuse me, sorry.', 'I do not want any trouble.', 'Um. Hello.', 'Sorry, sorry.'],
  hothead: ['What are YOU looking at?', 'Move it.', 'Got a problem?', 'Out of my way.', 'Do not push your luck.'],
  friendly: ['Hey there! Lovely day!', 'How are you doing?', 'Love the hat!', 'Have a great one!', 'Hi! Hi! Good to see you!', 'You look well!'],
  grumpy: ['Hmph.', 'Kids today.', 'This town has gone downhill.', 'Too hot. Too loud.', 'Mind where you are walking.', 'Typical.'],
  tough: ['Yeah?', 'Keep walking.', 'Seen worse.', 'Nothing scares me.', 'Try me.'],
};
// ...and what he says when somebody hits him.
const HIT_BACK = {
  timid: ['Please! Do not hurt me!', 'HELP! Somebody help!', 'Take whatever you want!', 'Leave me alone!'],
  hothead: ['YOU ARE DEAD!', 'I will tear your head off!', 'Big mistake, pal. BIG mistake!', 'Come here, you little...'],
  tough: ['Is that all you have got?', 'My turn.', 'You should not have done that.'],
  grumpy: ['Right. That does it.', 'I have had enough of people like you!'],
  friendly: ['Hey! What was that for?!', 'I thought we were getting on!'],
};
MOODS.calm.push('Afternoon.', 'Quiet today.', 'Good to be out.', 'Not a cloud up there.', 'Mind how you go.');
MOODS.timid.push('Oh. Hello.', 'After you. Sorry.', 'I was just... never mind.', 'Is it safe round here?');
MOODS.hothead.push('Watch it.', 'You want to say something?', 'Keep staring. See what happens.', 'Not today, pal.');
MOODS.friendly.push('Beautiful day, right?', 'Hey, good to see a friendly face!', 'You have a good one now!', 'Nice to see you out and about!');
MOODS.grumpy.push('Nobody says excuse me any more.', 'Noise, noise, noise.', 'What now?', 'Should be a law against it.');
MOODS.tough.push('You lost?', 'Walk on.', 'I have seen you around.', 'Do not start.');
HIT_BACK.timid.push('Why?! What did I do?', 'Somebody! Please!');
HIT_BACK.hothead.push('Oh, it is ON!', 'You just made my day, pal!');
HIT_BACK.tough.push('Okay. Now I am awake.', 'You hit like my grandmother.');
HIT_BACK.grumpy.push('You little thug!', 'I am too old for this, but here we go!');
HIT_BACK.friendly.push('Are you out of your mind?!', 'That is not okay! Not okay!');
const ANGRY = ['What is WRONG with you?!', 'Oh, you want some?!', 'Come here!', 'You picked the wrong one, pal!', 'That\'s it!'];
// The nearest living person in front of him, close enough to speak to.
export function findListener(npcs, position, facing) {
  let best = null, nearest = 4.5;
  const consider = (who) => {
    const dx = who.group.position.x - position.x, dz = who.group.position.z - position.z, distance = Math.hypot(dx, dz);
    if (distance >= nearest || Math.abs(who.group.position.y - position.y) > 1.2) return;
    if (distance > 0.3 && (dx * Math.sin(facing) + dz * Math.cos(facing)) / distance < 0.1) return;
    best = who;
    nearest = distance;
  };
  for (const npc of npcs) if (npc.state !== 'dead' && !npc.away) consider(npc);
  for (const cop of npcs.officers || []) if (cop.state !== 'dead') consider(cop);
  for (const cashier of npcs.cashiers || []) if (cashier.dead <= 0) consider(cashier);
  return best;
}
// What somebody says back to whatever the player typed. Returns { text, angry, gift }.
const has = (text, words) => words.some((word) => new RegExp(`(^|[^a-z])${word}`).test(text));
const PLACES = [
  [['police', 'cop', 'jail', 'prison'], 'The police station? Bottom of Brew St. Hard to miss the patrol cars.'],
  [['beer', 'drink', 'bar', 'pub'], 'Cold Ones, top of Brew St. Cheapest beer in Miami.'],
  [['casino', 'gambl', 'slot', 'roulette'], 'Lucky Palm Casino, on the main road. Don\'t bet the rent.'],
  [['gun', 'weapon', 'knife', 'shoot'], 'Big Al\'s Guns, back on Palm Ave across from the gas station.'],
  [['bank', 'atm', 'cash machine'], 'There\'s a cash machine outside Aqua Tower, and one by the casino.'],
  [['box', 'fight', 'ring', 'champ'], 'Fight Club is next to Mirage. Nobody beats Iron Vic.'],
  [['fish', 'boat', 'sea', 'beach', 'pier', 'jet ski'], 'Keep going past the towers till you hit the beach. Boats are on the pier.'],
  [['lake', 'gator', 'alligator', 'swim'], 'The lake is out past Palm Ave. I would not swim in it.'],
  [['gym', 'train', 'weights', 'muscle'], 'Iron Gator Gym, on Palm Ave. Do you even lift?'],
  [['food', 'eat', 'hungry', 'snack', 'shop', 'store', 'cigarette', 'smoke'], 'Sunny\'s Mart on Palm Ave has snacks, smokes, the lot.'],
  [['hospital', 'doctor', 'hurt', 'sick'], 'Miami General is on the main road. Big red cross on it.'],
  [['car', 'taxi', 'truck', 'drive', 'ride'], 'Plenty of cars parked about. Not that I am suggesting anything.'],
];
export function replyTo(who, said, friends = []) {
  const text = said.toLowerCase();
  who.talkTime = 7;
  const rude = has(text, ['stupid', 'idiot', 'ugly', 'hate you', 'shut up', 'dumb', 'loser', 'fat', 'moron', 'jerk', 'fool', 'trash', 'clown', 'suck', 'f+u+c+k', 'sh+i+t', 'b+i+t+c+h', 'ass(hole)?( |$)', 'kill you', 'punch you', 'fight me', 'your mom', 'your mum']);
  if (who.officer || who.spot?.uniform) {
    if (rude) return { text: 'Watch your mouth, or you are spending the night in the cells.' };
    if (has(text, ['help', 'crime', 'stole', 'robbed'])) return { text: 'Report it at the front desk.' };
    return { text: pick(['Move along, sir.', 'Keep your nose clean.', 'Nothing to see here.', 'Stay out of trouble.']) };
  }
  if (who.spot?.runner) return { text: pick(['See you on the track.', 'You will be looking at my back.', 'Good luck. You will need it.', 'Gold is mine.']) };
  if (who.spot?.swimmer) return { text: pick(['Di wata nice today!', 'Come in, mon, it warm!', 'Mind di flag, yuh hear?', 'Lovely day for a swim!']) };
  if (who.spot?.special) return { text: who.spot.say || 'Press E if you have business with me.' };
  if ((who.lane?.island || who.spot?.skin) && who.group.position.z < -500) { // on Cuba
    if (has(text, ['stupid', 'idiot', 'ugly', 'hate you', 'shut up', 'dumb', 'loser', 'moron', 'fool', 'clown'])) return { text: pick(['¿Qué dijiste?! Say that again!', '¡Ven acá!', 'You want trouble, eh?']), angry: true };
    if (has(text, ['friend', 'buddy', 'amigo', 'pals?( |$)'])) {
      if (!who.name) return { text: 'Estoy trabajando. Later.' };
      if (friends.includes(who.name)) return { text: 'We are already amigos! Call me.' };
      if (who.saidNo) return { text: 'I said no, amigo.' };
      if (Math.random() < 0.5) return { text: pick(['¡Claro! Amigos. Here is my number.', 'Sí, why not. Call me.']), friend: true };
      who.saidNo = true;
      return { text: pick(['No, gracias.', 'I do not know you.']) };
    }
    if (has(text, ['hi', 'hello', 'hey', 'hola', 'sup', 'whats up', "what's up"])) return { text: pick(['¡Hola! ¿Qué tal?', '¡Buenas!', '¿Qué bolá, asere?']) };
    if (has(text, ['how are you', 'how r u', 'you ok', 'you good'])) return { text: pick(['Bien, bien. Y tú?', 'Aquí, en la lucha.', 'No me quejo.']) };
    if (has(text, ['your name', 'who are you', 'ur name'])) return { text: who.name ? 'Me llamo ' + who.name + '. Mucho gusto.' : 'I just work here.' };
    if (has(text, ['thank', 'gracias', 'thx'])) return { text: pick(['De nada.', 'No hay problema.']) };
    if (has(text, ['bye', 'adios', 'see you', 'later'])) { who.talkTime = 1; return { text: pick(['Hasta luego.', 'Chao, chao.', 'Cuídate.']) }; }
    if (has(text, ['bar', 'coffee', 'drink', 'food', 'eat', 'mojito'])) return { text: 'Bar La Plaza, in the square by the capitol. Ask for Ernesto.' };
    if (has(text, ['plane', 'airport', 'fly', 'ticket', 'home', 'jamaica', 'miami', 'leave'])) return { text: 'Señora Reyes sells tickets, where the road meets the airstrip. East of town.' };
    if (has(text, ['car', 'drive', 'classic'])) return { text: 'Beautiful, no? Sixty years old and still running. Do not touch.' };
    if (text.includes('?')) return { text: pick(['No sé, amigo.', 'Quién sabe.', 'Good question.']) };
    return { text: pick(['Sí, sí.', 'Claro.', 'Así es.', 'Vale.', 'Mmm. Bueno.']) };
  }
  const yard = who.lane?.island || who.spot?.skin; // an islander answers the island way
  if (yard) {
    if (has(text, ['stupid', 'idiot', 'ugly', 'hate you', 'shut up', 'dumb', 'loser', 'moron', 'fool', 'clown'])) return who.cashier ? { text: 'Cho! Mind yuh manners, mon.' } : { text: pick(['A wah yuh a seh?!', 'Yuh a look trouble, bwoy?', 'Cho! Come yah!']), angry: true };
    if (has(text, ['friend', 'buddy', 'pals?( |$)', 'bredda', 'bredren'])) {
      if (!who.name) return { text: 'Mi a work, mon. Later.' };
      if (friends.includes(who.name)) return { text: 'Wi a bredren already! Call mi any time.' };
      if (who.saidNo) return { text: 'Mi seh no already, mon.' };
      if (Math.random() < (who.friendly ? 0.92 : who.temper === 'grumpy' ? 0.12 : who.temper === 'timid' || who.temper === 'tough' ? 0.3 : 0.5)) return { text: pick(['Ya mon! Bredren fi life. Tek mi number.', 'Yes I! Wi a friend now.', 'Irie. Call mi any time.']), friend: true };
      who.saidNo = true;
      return { text: pick(['Nah, mon.', 'Mi nuh know yuh so.', 'Mi have nuff friend already.']) };
    }
    if (has(text, ['hi', 'hello', 'hey', 'yo( |$)', 'sup', 'wah gwaan', 'whats up', "what's up"])) return { text: pick(['Wah gwaan!', 'Yes I! Everyting good?', 'Hail up, bredda.', 'Bless.']) };
    if (has(text, ['how are you', 'how r u', 'you ok', 'you good', 'how you doing'])) return { text: pick(['Mi deh yah, yuh know.', 'Everyting irie.', 'Mi good, give thanks.', 'Nuh worry yuhself. Mi alright.']) };
    if (has(text, ['your name', 'who are you', 'ur name'])) return { text: who.name ? 'Dem call mi ' + who.name + '. An yuh?' : 'Mi just a work yah so.' };
    if (has(text, ['thank', 'thx', 'cheers'])) return { text: pick(['Respect.', 'No problem, mon.', 'Bless up.']) };
    if (has(text, ['bye', 'goodbye', 'see you', 'later'])) { who.talkTime = 1; return { text: pick(['Likkle more.', 'Walk good.', 'Inna di morrows.']) }; }
    if (has(text, ['money', 'cash', 'bucks', 'give me', 'gimme', 'lend'])) return { text: pick(['Mi bruk, mon.', 'Money nuh grow pon tree.', 'Go ask Winston a di bar.']) };
    if (has(text, ['bar', 'beer', 'drink'])) return { text: 'Di Irie Beach Bar deh pon di west side, by di water. Winston will sort yuh out.' };
    if (has(text, ['town', 'kingston', 'market', 'food', 'eat', 'chicken', 'church'])) return { text: 'Kingston deh pon di south side. Market, church, an di best jerk chicken.' };
    if (has(text, ['plane', 'airport', 'fly', 'ticket', 'home', 'miami', 'leave'])) return { text: 'Coconut Pete sell ticket by di airstrip, up north-west.' };
    if (has(text, ['mountain', 'hill'])) return { text: 'Di Blue Mountains, east side. Sweetest coffee inna di world grow up deh.' };
    if (has(text, ['love', 'nice', 'cool', 'beautiful', 'great', 'like'])) return { text: pick(['Give thanks!', 'Yuh too kind.', 'Nuff respect.']) };
    if (text.includes('?')) return { text: pick(['Mi nuh know, mon.', 'A good question dat.', 'Could be. Who fi seh?']) };
    return { text: pick(['Ya mon.', 'Seen.', 'A so it go.', 'True ting.', 'Irie.', 'Zeen.']) };
  }
  if (who.spot?.lifeguard) return { text: who.flagLine || 'Check the flag before you go in.' };
  if (who.gang) return { text: pick(['Get off our turf.', 'You talking to ME?', 'Walk away while you still can.', 'Wrong corner, friend.']) };
  if (who.spot?.prisoner && who.spot.skin) return { text: pick(['Mi neva do nuttin, officer!', 'Yuh have a cigarette?', 'A wah dem lock yuh up for?', 'Move ova, dat a fi mi bench.', 'Di food inna yah terrible, mon.', 'Mi a get out tomorrow. Dem seh dat every day.']) };
  if (who.spot?.prisoner) return { text: pick(['I didn\'t do it.', 'Got a cigarette?', 'Get me out of here, man.', 'The food in here is terrible.']) };
  if (rude) return who.cashier ? { text: 'There is no need for that. Buy something or leave.' } : { text: pick(['WHAT did you just say to me?!', 'Say that again. I dare you.', 'Oh, it is ON.']), angry: true };
  // Asking to be friends. They only are if they say yes; a drink bought for them helps a lot.
  if (has(text, ['friend', 'buddy', 'mates?( |$)', 'pals?( |$)', 'bff', 'amigo'])) {
    if (!who.name) return { text: 'I am working. Maybe another time.' };
    if (friends.includes(who.name)) return { text: 'We are already friends! Call me any time.' };
    if (who.saidNo) return { text: 'I already said no.' };
    if (Math.random() < (who.friendly ? 0.92 : who.temper === 'grumpy' ? 0.12 : who.temper === 'timid' || who.temper === 'tough' ? 0.3 : 0.5)) return { text: pick(['Yes! Friends. Here is my number.', 'Sure, why not. Call me some time.', 'Yeah, alright. Friends.', 'I would like that. Put my number in your phone.']), friend: true };
    who.saidNo = true;
    return { text: pick(['No.', 'Uh... no thanks.', 'I have enough friends.', 'I do not really know you.']) };
  }
  // Asking the way comes first, so "hello, where is the police station" gets directions and not just "hello".
  if (has(text, ['where', 'how do i', 'direction', 'find', 'way to'])) for (const [words, answer] of PLACES) if (has(text, words)) return { text: answer };
  if (has(text, ['hi', 'hello', 'hey', 'yo( |$)', 'sup', 'howdy', 'hola', 'good morning', 'good evening', 'whats up', 'what\'s up'])) return { text: pick(['Hey there!', 'Hello! Lovely day.', 'Oh, hi.', 'Hey, how is it going?', 'Hola!']) };
  if (has(text, ['how are you', 'how r u', 'how you doing', 'how are u', 'you ok', 'you good'])) return { text: pick(['Can\'t complain. Well, I can, but who listens?', 'Living the dream.', 'Better now the sun is out.', 'Tired. You?']) };
  if (has(text, ['your name', 'who are you', 'who r u', 'whats ur name', 'ur name'])) return { text: who.name ? `I'm ${who.name}. And you are?` : who.fighter !== undefined ? 'You will know my name when you wake up.' : 'I just work here.' };
  if (has(text, ['money', 'cash', 'dollar', 'bucks', 'spare', 'give me', 'gimme', 'lend'])) {
    if (!who.cashier && Math.random() < 0.2) return { text: 'Fine. Here is five bucks. Now leave me alone.', gift: 5 };
    return { text: pick(['Do I look like a cash machine?', 'I am broke, pal.', 'Get a job.', 'Try the bookie at the Fight Club.']) };
  }
  if (has(text, ['thank', 'thx', 'cheers'])) return { text: pick(['No problem.', 'Any time.', 'You got it.']) };
  if (has(text, ['bye', 'goodbye', 'see you', 'see ya', 'later', 'cya'])) { who.talkTime = 1; return { text: pick(['See ya.', 'Take care.', 'Stay safe out there.']) }; }
  if (has(text, ['sorry', 'my bad', 'apolog'])) return { text: pick(['It is fine.', 'Forget about it.', 'Just watch it next time.']) };
  if (has(text, ['love', 'nice', 'cool', 'beautiful', 'pretty', 'handsome', 'great', 'awesome', 'like you', 'like your', 'cute'])) return { text: pick(['Aw, thanks!', 'You are too kind.', 'Well aren\'t you sweet.', 'Ha! Thank you.']) };
  if (has(text, ['joke', 'funny', 'laugh'])) return { text: pick(['Why did the gator cross the road? To eat the chicken.', 'My bank balance. That is the joke.', 'I would tell you one, but I have to be somewhere.']) };
  if (has(text, ['weather', 'hot', 'sun', 'rain'])) return { text: 'It is Florida. It is hot. It is always hot.' };
  if (has(text, ['time', 'clock', 'late'])) return { text: 'No watch, sorry. Look at the sky.' };
  if (has(text, ['help', 'lost', 'where', 'how do i', 'direction', 'find'])) {
    for (const [words, answer] of PLACES) if (has(text, words)) return { text: answer };
    return { text: 'Where are you trying to get to? Most things are on the main road or Brew St.' };
  }
  for (const [words, answer] of PLACES) if (has(text, words)) return { text: answer };
  if (who.cashier) return { text: pick(['Are you buying anything?', 'Press E if you want to see what we have.', 'Uh-huh. Anything else?']) };
  if (text.includes('?')) return { text: pick(['No idea, sorry.', 'Why are you asking me?', 'Could be. Who knows?', 'Hmm. Good question.', 'Ask the bookie, he knows everything.']) };
  return { text: pick(['Uh-huh.', 'If you say so.', 'Is that right?', 'Okay then.', 'Ha. Sure.', 'You are a strange one.', 'Right...', 'Good talk.']) };
}

// --- One-of-a-kind headwear ---------------------------------------------------------------------
// For the people in the vault job, so each can be told from everyone else at a glance.
function addHeadwear(model, kind) {
  const head = model.getObjectByName('Head');
  if (!head) return;
  const cloth = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const wear = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; head.add(mesh); return mesh; };
  if (kind === 'tophat') {                 // a tall red top hat
    wear(new THREE.CylinderGeometry(0.17, 0.17, 0.014, 20), cloth(0xc0281e), 0, 0.2, 0.01);
    wear(new THREE.CylinderGeometry(0.108, 0.104, 0.2, 20), cloth(0xc0281e), 0, 0.3, 0.01);
    wear(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 20), cloth(0x16181c), 0, 0.225, 0.01);
  } else if (kind === 'mohawk') {          // a row of green spikes from front to back
    for (let i = 0; i < 6; i++) {
      const spike = wear(new THREE.ConeGeometry(0.035, 0.2 - Math.abs(i - 2.5) * 0.025, 6), cloth(0x3fd04a, { roughness: 0.4 }), 0, 0.25 - Math.abs(i - 2.5) * 0.012, 0.085 - i * 0.04);
      spike.rotation.x = (2.5 - i) * 0.16;
    }
  } else if (kind === 'straw') {           // a wide straw sun hat
    wear(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 22), cloth(0xe6c86a, { roughness: 0.95 }), 0, 0.185, 0.01);
    wear(new THREE.CylinderGeometry(0.105, 0.115, 0.1, 18), cloth(0xe6c86a, { roughness: 0.95 }), 0, 0.235, 0.01);
    wear(new THREE.CylinderGeometry(0.117, 0.117, 0.025, 18), cloth(0x7a5a2a), 0, 0.2, 0.01);
  } else if (kind === 'scarf') {           // a purple headscarf and big gold earrings
    wear(new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), cloth(0x8a3fc0), 0, 0.105, -0.005);
    for (const side of [-1, 1]) wear(new THREE.TorusGeometry(0.03, 0.007, 6, 14), new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.3, metalness: 0.8 }), side * 0.1, 0.03, 0.01);
  } else if (kind === 'hood') {            // a dark hood pulled right up
    wear(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), cloth(0x1b1d22), 0, 0.1, -0.02);
  } else if (kind === 'cap') {             // a flat grey cap
    wear(new THREE.CylinderGeometry(0.125, 0.118, 0.045, 18), cloth(0x6f7376), 0, 0.19, 0.0);
    wear(new THREE.BoxGeometry(0.16, 0.012, 0.09), cloth(0x6f7376), 0, 0.172, 0.13);
  }
}

// --- Boxers -------------------------------------------------------------------------------------
// Boxing gloves on both hands.
function addGloves(model, colour) {
  const leather = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45 });
  for (const hand of ['LeftHand', 'RightHand']) {
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), leather);
    glove.scale.set(1, 1.3, 1.05);
    glove.position.set(0, 0.075, 0.01);
    glove.castShadow = true;
    model.getObjectByName(hand)?.add(glove);
  }
}
function toCorner(npc) {
  npc.group.position.copy(npc.corner);
  npc.group.rotation.y = -Math.PI / 2; // facing the ring
}
// Put a boxer back in his corner, on his feet and fresh.
export function reviveNpc(npc) {
  place(npc, npc.corner);
  toCorner(npc);
  npc.timer = 99;
  npc.getUp = false;
}
// Thrown to the floor: he stays down (nobody gets back up any more), and is replaced like anyone else who is out cold.
export function floorNpc(npc, byPosition, seconds) {
  if (npc.state === 'dead') return;
  const position = npc.group.position;
  npc.group.rotation.y = Math.atan2(byPosition.x - position.x, byPosition.z - position.z);
  Object.assign(npc, { state: 'dead', fall: 0, timer: Math.max(seconds, npc.officer ? OFFICER_RESPAWN : RESPAWN_TIME), getUp: false, fallWay: FALL_WAYS[0], aiming: false, fallPace: 1, crumple: 1, roll: (Math.random() - 0.5) * 0.6, reel: null, calling: 0, hungUp: true, notice: null, hold: null });
  npc.deathPose = makeDeathPose(npc);
}

// --- Strangling -------------------------------------------------------------------------------
export const CHOKE_TIME = 4.5; // seconds of squeezing before they go limp
const axis = new THREE.Vector3();
const smooth = (from, to, t) => { const u = Math.min(1, Math.max(0, (t - from) / (to - from))); return u * u * (3 - 2 * u); };

// Someone with hands round their throat: head forced back, their own hands come up to
// pull at the wrists, and they twist and struggle. As `progress` nears 1 the fight goes
// out of them: the arms sink and the head lolls forward.
function poseChoked(victim, weight, progress) {
  const cb = victim.cb, side = axis.set(1, 0, 0).applyQuaternion(victim.group.quaternion);
  const fight = 1 - smooth(0.68, 1, progress);
  const now = performance.now() * 0.001;
  const shake = (Math.sin(now * 13) * 0.6 + Math.sin(now * 21.7) * 0.4) * 0.07 * weight * fight;
  turnBoneBy(cb.head, swing.setFromAxisAngle(side, weight * (-0.45 * fight + 0.5 * (1 - fight))));
  turnBoneBy(cb.spine, swing.setFromAxisAngle(side, -0.14 * weight * fight));
  turnBoneBy(cb.spine, swing.setFromAxisAngle(UP, shake * 1.6));
  for (const [upper, fore, way] of [[cb.armL, cb.foreL, 1], [cb.armR, cb.foreR, -1]]) {
    turnBoneBy(upper, swing.setFromAxisAngle(side, (-1.15 + shake * way) * weight * fight));
    turnBoneBy(fore, swing.setFromAxisAngle(side, -1.25 * weight * fight));
  }
}

// Who he could get his hands on: the nearest living person in front of him. Shop staff
// can be reached across their counter. Returns an NPC or a cashier, or null.
export function findGrab(npcs, position, facing) {
  let best = null, nearest = Infinity;
  const consider = (who, reach) => {
    const dx = who.group.position.x - position.x, dz = who.group.position.z - position.z, distance = Math.hypot(dx, dz);
    if (distance > reach || distance >= nearest || Math.abs(who.group.position.y - position.y) > 1) return;
    if (distance > 0.2 && (dx * Math.sin(facing) + dz * Math.cos(facing)) / distance < 0.3) return; // behind him
    best = who;
    nearest = distance;
  };
  for (const npc of npcs) if (npc.state !== 'dead') consider(npc, 1.6);
  for (const cashier of npcs.cashiers || []) if (cashier.dead <= 0) consider(cashier, 2.5);
  return best;
}
// Where their neck is, for his hands to go to.
export function neckSpot(victim, out) {
  return victim.cb.neck.getWorldPosition(out);
}
// The squeezing has done its work. Returns true if it was an NPC who can drop cash.
export function strangle(victim, byPosition) {
  if (victim.cashier) { victim.dead = 120; victim.fall = 0; return false; }
  hitNpc(victim, byPosition, 1e6);
  return true;
}

// Which living NPC, if any, a bullet travelling from `origin` along `direction`
// reaches first within `maxDistance`. Returns { npc, distance } or null.
export function findNpcHit(npcs, origin, direction, maxDistance) {
  let best = null;
  const a = direction.x * direction.x + direction.z * direction.z;
  if (a < 1e-8) return null;
  for (const npc of npcs) {
    if (npc.state === 'dead') continue;
    const p = npc.group.position;
    const ox = origin.x - p.x, oz = origin.z - p.z;
    const b = 2 * (ox * direction.x + oz * direction.z);
    const c = ox * ox + oz * oz - RADIUS * RADIUS;
    const inside = b * b - 4 * a * c;
    if (inside < 0) continue;
    const distance = (-b - Math.sqrt(inside)) / (2 * a);
    if (distance <= 0 || distance >= maxDistance || (best && distance >= best.distance)) continue;
    const height = origin.y + direction.y * distance - p.y;
    if (height >= 0 && height <= HEIGHT) best = { npc, distance, height };
  }
  return best;
}

// The ways a body can go down: [axis to tip around, direction].
const FALL_WAYS = [['x', -1], ['x', -1], ['x', 1], ['z', 1], ['z', -1]]; // back (most often), front, either side

// Work out a random limp pose for a falling body: where each limb ends up.
// Every death gets different arm, leg, back and head angles.
function makeDeathPose(npc) {
  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(npc.group.quaternion);
  const front = new THREE.Vector3(0, 0, 1).applyQuaternion(npc.group.quaternion);
  const any = (low, high) => low + Math.random() * (high - low);
  const turns = [
    ['Spine', front, any(-0.25, 0.25)], ['Spine', UP, any(-0.4, 0.4)], ['Head', UP, any(-0.7, 0.7)],
    ['LeftArm', front, any(0.2, 1.4)], ['LeftArm', side, any(-0.9, 0.9)],
    ['RightArm', front, -any(0.2, 1.4)], ['RightArm', side, any(-0.9, 0.9)],
    ['LeftForeArm', side, -any(0, 1.3)], ['RightForeArm', side, -any(0, 1.3)],
    ['LeftUpLeg', side, -any(0, 0.8)], ['LeftUpLeg', front, any(0, 0.3)],
    ['RightUpLeg', side, -any(0, 0.8)], ['RightUpLeg', front, -any(0, 0.3)],
    ['LeftLeg', side, any(0, 1.2)], ['RightLeg', side, any(0, 1.2)],
  ];
  const before = new Map();
  for (const [name, axis, angle] of turns) {
    const bone = npc.model.getObjectByName(name);
    if (!bone) continue;
    if (!before.has(bone)) before.set(bone, bone.quaternion.clone());
    turnBoneBy(bone, swing.setFromAxisAngle(axis, angle));
  }
  const pose = [...before].map(([bone, from]) => ({ bone, from, to: bone.quaternion.clone() }));
  for (const { bone, from } of pose) bone.quaternion.copy(from); // the fall eases into the pose
  return pose;
}

// Make an NPC angry: they run at the player to hit him.
// Put a knife in somebody's hand (or take it away again).
export function armNpc(npc, armed) {
  if (!npc.blade && armed) {
    npc.blade = new THREE.Group();
    const steel = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.17, 0.035), new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.2, metalness: 0.9 }));
    steel.position.y = 0.2;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.035), new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.8 }));
    grip.position.y = 0.07;
    npc.blade.add(steel, grip);
    npc.arm[2].add(npc.blade);
  }
  if (npc.blade) npc.blade.visible = armed;
}
// Somebody near him, on foot and minding their own business, who could turn mugger: the nearest between 8 and 40 metres off.
export function pickMugger(npcs, position) {
  let best = null, nearest = 40;
  for (const npc of npcs) {
    if (!npc.stream || npc.away || (npc.state !== 'idle' && npc.state !== 'walk') || npc.talkTime > 0) continue;
    const distance = Math.hypot(npc.group.position.x - position.x, npc.group.position.z - position.z);
    if (distance > 8 && distance < nearest && Math.abs(npc.group.position.y - position.y) < 3) { nearest = distance; best = npc; }
  }
  return best;
}
// Send somebody walking off again, as one of the crowd.
export function dismissNpc(npc) {
  if (npc.state === 'dead') return;
  npc.state = 'idle';
  npc.timer = 0;
}
// The police take somebody away: off the street altogether.
export function arrestNpc(npc) {
  if (npc.state === 'dead' || npc.away) return;
  if (npc.chat) endChat(npc.chat);
  if (npc.stream) leaveCrowd(npc); else place(npc, npc.home ?? npc.group.position);
}
// Somebody takes to their heels, away from the player, for so many seconds.
export function scareNpc(npc, seconds) {
  if (npc.state === 'dead' || npc.officer || npc.gang) return;
  if (npc.chat) endChat(npc.chat);
  npc.talkTime = 0;
  npc.state = 'flee';
  npc.timer = seconds;
}
export function provokeNpc(npc) {
  if (npc.state === 'dead' || npc.state === 'strike' || npc.officer) return; // (officers just arrest you)
  if (npc.duo === 'tan') return;                                           // (he is too busy with his nose; it is his friend who comes)
  if (npc.gang) { npc.crew.alert = 25; return; } // hurt one and the whole gang turns on you
  // Nearly beaten, they have had enough: hands up, and off as fast as they still can.
  if (weakness(npc) > 0.72 && !(npc.rage > 0) && !npc.duo && npc.fighter === undefined && !npc.armed) { speak(npc, pick(BEATEN), 2.6); npc.talkTime = 0; npc.notice = null; npc.state = 'flee'; npc.timer = 10; return; }
  // What they do about it depends on who they are: the timid run, a hothead will not let it go, and most give up after a bit.
  if (npc.temper === 'timid' && !npc.armed) { speak(npc, pick(HIT_BACK.timid)); npc.talkTime = 0; npc.state = 'flee'; npc.timer = 9; return; }
  if (npc.fighter === undefined) speak(npc, pick(HIT_BACK[npc.temper] || ANGRY));
  npc.state = 'chase';
  npc.timer = { hothead: 60, tough: 45, grumpy: 30, friendly: 15 }[npc.temper] || 25; // seconds before they give up the chase
}

// A bullet fired from `shooterPosition` has hit this NPC. Returns true if it killed them.
export function hitNpc(npc, shooterPosition, damage = DAMAGE, way = null) {
  if (npc.state === 'dead') return false;
  if (npc.duo === 'tan' && way) noseHit(npc);                              // a fist (or a boot) in the face
  npc.health -= damage;
  npc.calling = 0; npc.hungUp = true; npc.notice = null;                   // (no more phone call)
  if (ordinary(npc) && !npc.stabber) npc.grudge = { kind: 'hit', until: clock + 300, left: false }; // they will know him again
  if (npc.health <= 0) {
    const position = npc.group.position;
    npc.state = 'dead';
    npc.fall = 0;
    npc.timer = npc.gang ? GANG_RESPAWN : npc.officer ? OFFICER_RESPAWN : RESPAWN_TIME;
    if (npc.gang) { npc.crew.alert = 25; npc.aiming = false; npc.flash.visible = false; }
    // Face the shooter, then fall a random way in a random heap.
    npc.group.rotation.y = Math.atan2(shooterPosition.x - position.x, shooterPosition.z - position.z);
    const hard = Math.min(1.5, damage / 18), dx = position.x - shooterPosition.x, dz = position.z - shooterPosition.z, far = Math.hypot(dx, dz) || 1;
    npc.fallPace = way ? (0.72 + 0.5 * hard) * (0.85 + Math.random() * 0.3) : 0.9 + Math.random() * 0.5; // a big one puts them down fast; a small one, on top of the rest, and they just fold
    npc.crumple = way === 'fold' ? 1.3 : way && hard < 0.6 ? 1.5 : 0.7 + Math.random() * 0.5;
    npc.roll = (Math.random() - 0.5) * 0.7;
    npc.reel = way && !npc.still ? { x: dx / far * (way === 'fold' ? 0.5 : 2.6 * hard), z: dz / far * (way === 'fold' ? 0.5 : 2.6 * hard) } : null;
    npc.hold = null; npc.look = null;
    npc.fallWay = way === 'fold' ? FALL_WAYS[2] : way === 'back' ? FALL_WAYS[0] : way === 'side' ? FALL_WAYS[Math.random() < 0.5 ? 3 : 4] : FALL_WAYS[(Math.random() * FALL_WAYS.length) | 0]; // (a fist or a boot sends them the way it was going)
    npc.react = null; npc.shove = null; npc.block = 0;
    npc.deathPose = makeDeathPose(npc);
    return true;
  }
  provokeNpc(npc);
  return false;
}
