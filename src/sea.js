// The sea: past the far end of Miami the road runs out onto a sandy beach
// and turquoise water that goes on to the horizon. It is beyond the last
// buildings, so nothing in the city is in its way.
// On the beach: palm trees, umbrellas and sun loungers, a lifeguard tower, a
// volleyball net and a wooden pier. You can wade in and swim; sailing boats
// bob further out.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { sea, addObstacle, addFloor, addInterior, waterDepthAt, swellAt, EAST_EDGE } from './world.js';
import { clearings, daylight } from './grass.js';
import { block, canvasTexture, speckle, makeMaterials, addPalm } from './house.js';
import { label } from './store.js';

const SAND = 0.15;         // the beach stands a little above the grass
const WATER_CELL = 1.5;    // the size of the smallest squares the water's surface is made of, under the camera
const WATER = 0.17;
const PIER = 0.8;          // height of the pier's deck

// The look of the water. It is clear enough to see the sand, the fish and the swimmer's own legs
// through it, and it carries a true mirror image of the sky, the boats, the pier and the player
// (tDiffuse, drawn for it by the Reflector it is used with).
function seaShader(shoreX, fog, sunDirection) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      color: { value: null },
      textureMatrix: { value: null },
      time: { value: 0 },
      daylight,
      shoreX: { value: shoreX },
      rough: { value: 0 },
      calmMap: { value: null },
      calmBox: { value: new THREE.Vector4(0, 0, 1, 1) },
      sunDir: { value: sunDirection.clone().normalize() },
      hazeColor: { value: fog.color },
      hazeRange: { value: new THREE.Vector2(fog.near, fog.far) },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec3 vWorld;
      varying vec4 vMirror;
      uniform float time, shoreX, rough;
      uniform sampler2D calmMap;
      uniform vec4 calmBox;
      float crest(float a) { float s = 0.5 + 0.5 * sin(a); return s * s * 2.0 - 0.75; }
      // The swell: big waves rolling in toward the beach. (world.js has the same sum, for whatever floats.)
      float swell(vec2 p) {
        float calm = texture2D(calmMap, (p - calmBox.xy) * calmBox.zw).r;
        float fade = smoothstep(0.0, 26.0, p.x - shoreX) * (1.0 - calm);
        return (crest(p.x * 0.165 + p.y * 0.02 + time * 1.15) * 0.55 + crest(p.x * 0.29 - p.y * 0.07 + time * 1.6) * 0.26 + sin(p.x * 0.6 + p.y * 0.33 + time * 2.3) * 0.1) * rough * fade;
      }
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        world.y += swell(world.xz);
        vWorld = world.xyz;
        vMirror = textureMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float daylight;
      uniform vec3 sunDir, hazeColor;
      uniform float time, shoreX, rough;
      uniform sampler2D calmMap;
      uniform vec4 calmBox;
      float crest(float a) { float s = 0.5 + 0.5 * sin(a); return s * s * 2.0 - 0.75; }
      // The swell: big waves rolling in toward the beach. (world.js has the same sum, for whatever floats.)
      float swell(vec2 p) {
        float calm = texture2D(calmMap, (p - calmBox.xy) * calmBox.zw).r;
        float fade = smoothstep(0.0, 26.0, p.x - shoreX) * (1.0 - calm);
        return (crest(p.x * 0.165 + p.y * 0.02 + time * 1.15) * 0.55 + crest(p.x * 0.29 - p.y * 0.07 + time * 1.6) * 0.26 + sin(p.x * 0.6 + p.y * 0.33 + time * 2.3) * 0.1) * rough * fade;
      }
      uniform vec2 hazeRange;
      uniform sampler2D tDiffuse;
      varying vec3 vWorld;
      varying vec4 vMirror;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // Waves: long swells rolling in toward the beach, with smaller chop on top.
      float waves(vec2 p) {
        return sin(p.x * 0.33 + time * 1.3) * 0.45 + sin(p.x * 0.8 + p.y * 0.25 + time * 1.9) * 0.2
             + noise(p * 0.5 + time * 0.25) * 0.5 + noise(p * 2.3 - time * 0.5) * 0.2;
      }

      void main() {
        vec2 p = vWorld.xz;
        float out_ = p.x - shoreX;                       // metres out from the water's edge
        if (out_ < 0.0) discard;                         // (the sheet of water follows the camera about: none of it on the land)
        float h = waves(p), big = swell(p), chop = 0.4 + 1.3 * rough;   // a green-flag day: only tiny shimmers
        vec3 normal = normalize(vec3((h - waves(p + vec2(0.25, 0.0))) * chop + (big - swell(p + vec2(0.5, 0.0))) * 3.6, 1.8,
                                     (h - waves(p + vec2(0.0, 0.25))) * chop + (big - swell(p + vec2(0.0, 0.5))) * 3.6));
        vec3 toEye = cameraPosition - vWorld;
        float dist = length(toEye);
        vec3 v = toEye / dist;

        // Seen from underneath: a bright, shifting ceiling of light.
        if (cameraPosition.y < vWorld.y) {
          float shimmer = noise(p * 0.7 + time * 0.5) * 0.6 + noise(p * 2.1 - time * 0.7) * 0.4;
          vec3 ceiling = mix(vec3(0.10, 0.46, 0.55), vec3(0.78, 0.96, 1.0), smoothstep(0.35, 0.9, shimmer)) * daylight;
          float murk = smoothstep(2.0, 44.0, dist);              // further off it is lost in the blue-green of the water
          gl_FragColor = vec4(mix(ceiling, hazeColor, murk), mix(0.82, 1.0, murk));
          return;
        }

        // Clear turquoise in the shallows, deepening to blue further out.
        vec3 col = mix(vec3(0.02, 0.62, 0.66), vec3(0.01, 0.30, 0.55), smoothstep(0.0, 70.0, out_));
        col = mix(col, vec3(0.02, 0.16, 0.36), smoothstep(60.0, 400.0, out_));
        col *= 0.88 + 0.24 * noise(p * 0.12 + time * 0.02);

        // A net of sunlight dancing on the sand, seen through the shallows.
        float net = pow(1.0 - abs(noise(p * 0.9 + time * 0.3) - noise(p * 0.9 - time * 0.25 + 7.0)), 9.0);
        col += vec3(0.9, 1.0, 0.85) * net * 0.22 * (1.0 - smoothstep(0.0, 45.0, out_));

        // Sky reflected at low angles, and the sun sparkling on the waves.
        float glance = pow(1.0 - max(dot(normal, v), 0.0), 3.0);
        col *= daylight;
        // The mirror image, rippled by the waves. Faint looking straight down, strong at a low angle.
        vec3 mirror = texture2D(tDiffuse, vMirror.xy / vMirror.w + normal.xz * 0.09).rgb;
        float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(normal, v), 0.0), 3.5);
        float shine = clamp(max(fresnel, 0.14), 0.0, 1.0);           // (always a little, so he can see himself looking down)
        col = mix(col, mirror, shine * 0.9);
        col += vec3(1.0, 0.95, 0.8) * pow(max(dot(reflect(-sunDir, normal), v), 0.0), 120.0) * 0.9;

        // White foam: a wobbly line at the water's edge and lines of surf rolling in behind it.
        float edge = 1.0 - smoothstep(0.0, 1.4 + sin(p.y * 0.5 + time) * 0.6, out_);
        float surf = smoothstep(0.62, 0.8, noise(vec2(p.y * 0.35, out_ * 0.7 + time * 0.9))) * (1.0 - smoothstep(2.0, 9.0 + 36.0 * rough, out_)) * (0.3 + rough);
        // White horses on the tops of the big waves.
        // The faces of the big waves are dark, their backs are light, and there is a broken line of white along each crest.
        float slope = (swell(p + vec2(0.5, 0.0)) - big) * 2.0;
        col *= 1.0 - clamp(slope * 1.1, -0.22, 0.45);
        float top = crest(p.x * 0.165 + p.y * 0.02 + time * 1.15);
        float caps = smoothstep(0.95, 1.2, top) * smoothstep(0.25, 0.7, rough) * step(0.02, abs(big)) * smoothstep(0.25, 0.6, noise(vec2(p.y * 0.3, p.x * 0.05 + time * 0.2)));
        // Rip currents, on a red-flag day: gaps in the surf where a river of churned-up water runs straight out to sea.
        float rip = 0.0;
        for (int i = 0; i < 4; i++) { float zc = i == 0 ? -140.0 : i == 1 ? -70.0 : i == 2 ? 150.0 : 240.0; rip = max(rip, 1.0 - smoothstep(3.5, 8.0, abs(p.y - zc + sin(out_ * 0.08) * 2.0))); }
        rip *= smoothstep(0.7, 0.95, rough) * smoothstep(1.0, 8.0, out_) * (1.0 - smoothstep(95.0, 130.0, out_));
        col = mix(col, vec3(0.42, 0.52, 0.44) * daylight, rip * 0.45);                                   // sandy, stirred-up water
        float streaks = smoothstep(0.55, 0.75, noise(vec2(p.y * 1.1, out_ * 0.22 - time * 1.5))) * rip;
        float foam = clamp(edge + surf * 0.8 * (1.0 - rip) + caps * 0.8 + streaks * 0.6, 0.0, 1.0) * 0.85;
        col = mix(col, vec3(1.0) * daylight, foam);

        col = mix(col, hazeColor, smoothstep(hazeRange.x, hazeRange.y, dist));
        // Clear water: looking down you see right through to the bottom; at a low angle it is all reflection.
        float see = mix(0.2, 0.74, smoothstep(0.0, 55.0, out_));     // the deeper the water, the bluer and less see-through
        float alpha = max(max(mix(see, 0.95, fresnel), foam), rip * 0.5);
        gl_FragColor = vec4(col, alpha);
      }`,
  };
}

// A small sailing boat, as scenery out on the water.
function makeSailboat(hullColour, sailColour) {
  const boat = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: hullColour, roughness: 0.5 });
  const sail = new THREE.MeshStandardMaterial({ color: sailColour, roughness: 0.9, side: THREE.DoubleSide });
  block(boat, hull, 2.2, 0.9, 6.5, 0, 0.35, 0);
  block(boat, hull, 1.5, 0.8, 1.6, 0, 0.4, 3.6);
  block(boat, new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.6 }), 1.6, 0.6, 2.2, 0, 1.1, -0.8); // cabin
  block(boat, new THREE.MeshStandardMaterial({ color: 0x8a6240, roughness: 0.7 }), 0.12, 9, 0.12, 0, 5.2, 0.6);   // mast
  const shape = (points) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, sail);
    mesh.castShadow = true;
    boat.add(mesh);
  };
  shape([0, 1.6, 0.5, 0, 9.4, 0.6, 0, 1.6, -3.2]);  // mainsail
  shape([0, 1.4, 0.8, 0, 8.6, 0.7, 0, 1.4, 3.9]);   // jib
  return boat;
}

// Builds the beach and sea. The water's edge is at x = shoreX; the beach lies before it.
export function createSea(scene, shoreX, fog, sunDirection) {
  Object.assign(sea, { active: true, x: shoreX });
  const kit = makeMaterials();
  const group = new THREE.Group();
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const beachStart = shoreX - 40, beachLength = 700;

  // Sand, running under the water's edge, and no grass anywhere from the beach onward.
  const sand = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#e9d6a4';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 5000, 0.06);
    for (let i = 0; i < 12; i++) { // ripples left by the wind
      ctx.strokeStyle = 'rgba(160,130,80,0.18)';
      ctx.beginPath();
      const y = Math.random() * s;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.3, y + 6, s * 0.6, y - 6, s, y);
      ctx.stroke();
    }
  }, 14, 120) });
  block(group, sand, 40.4, SAND, beachLength, beachStart + 20.2, SAND / 2, 0).castShadow = false;
  // The sea bed: sand sloping down from the water's edge to nine metres deep, then flat.
  const bedSand = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#e2cf9c';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 5000, 0.07);
    for (let i = 0; i < 9; i++) { // ripples left by the waves
      ctx.strokeStyle = 'rgba(150,120,70,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const y = (i + 0.5) * s / 9;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.3, y + 5, s * 0.6, y - 5, s, y);
      ctx.stroke();
    }
  }, 1, 1) });
  const bed = new THREE.BufferGeometry();
  const stations = [[0, SAND], [76, SAND - 9.12], [2600, SAND - 9.12]], halfLong = 2100, corners = [], lookups = [];
  for (const [out, height] of stations) for (const side of [-1, 1]) { corners.push(shoreX + out, height, side * halfLong); lookups.push(out / 5, side * halfLong / 5); }
  bed.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  bed.setAttribute('uv', new THREE.Float32BufferAttribute(lookups, 2));
  bed.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]);
  bed.computeVertexNormals();
  const seaBed = new THREE.Mesh(bed, bedSand);
  seaBed.receiveShadow = true;
  addFloor(beachStart, shoreX + 22, -beachLength / 2, beachLength / 2, SAND);
  clearings[42].set(beachStart - 0.5, -5000, 9000, 5000);

  // The water.
  // It is a mirror: each frame it draws a small upside-down picture of the things marked for it
  // (the sky, the player, the boats, the pier and the beach), which the water's surface then shows.
  const sheet = new THREE.BufferGeometry();
  {
    const marks = [0];
    for (let step = WATER_CELL; marks[marks.length - 1] < 2900; step *= 1.045) marks.push(marks[marks.length - 1] + step);
    const line = [...marks.slice(1).reverse().map((m) => -m), ...marks], n = line.length, points = new Float32Array(n * n * 3), faces = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      points[(j * n + i) * 3] = line[i]; points[(j * n + i) * 3 + 1] = line[j];
      if (i && j) { const a = (j - 1) * n + i - 1, b = a + 1, c = a + n, d = c + 1; faces.push(a, b, c, b, d, c); }
    }
    sheet.setAttribute('position', new THREE.BufferAttribute(points, 3));
    sheet.setIndex(faces);
    sheet.computeVertexNormals();
  }
  const water = new Reflector(sheet, { shader: seaShader(shoreX, fog, sunDirection), textureWidth: 512, textureHeight: 512, clipBias: 0.03, multisample: 0 });
  water.material.uniforms.daylight = daylight;                 // (kept as the shared values, so the water darkens at night with everything else)
  water.material.uniforms.hazeColor.value = fog.color;
  Object.assign(water.material, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  water.camera.layers.set(1);                                  // the mirror only looks at things on layer 1
  water.renderOrder = 2;                                       // drawn after the jellyfish and anything else see-through that is under it
  water.rotation.x = -Math.PI / 2;
  water.position.set(shoreX + 1300, WATER, 0);
  water.frustumCulled = false;
  const flatMap = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  flatMap.needsUpdate = true;
  water.material.uniforms.calmMap.value = flatMap;
  group.add(water);

  // A promenade wall along the back of the beach, with a gap where the road arrives, and a sign.
  const stone = plain(0xd9d2c0, 0.9);
  for (const [from, to] of [[-beachLength / 2, -13], [4, beachLength / 2]]) {
    block(group, stone, 0.6, 0.75, to - from, beachStart - 0.3, 0.375, (from + to) / 2);
    addObstacle(beachStart - 0.6, beachStart, from, to, 0.75);
  }
  for (const pz of [-13.5, 4.5]) block(group, plain(0x3fb6c4, 0.6), 0.9, 1.3, 0.9, beachStart - 0.3, 0.65, pz);
  const boardZ = 9;
  for (const pz of [boardZ - 2.2, boardZ + 2.2]) { block(group, plain(0x8a6240, 0.7), 0.25, 3.2, 0.25, beachStart + 3, 1.6, pz); addObstacle(beachStart + 2.8, beachStart + 3.2, pz - 0.2, pz + 0.2, 3.3); }
  block(group, new THREE.MeshBasicMaterial({ map: label('PALM BEACH', 'CHECK THE FLAG BEFORE YOU SWIM', '#2f9bb5', '#fff8e8', 1024, 256) }), 0.14, 1.3, 5.2, beachStart + 3, 2.7, boardZ);

  // Palm trees along the top of the beach.
  for (let pz = -beachLength / 2 + 14; pz < beachLength / 2; pz += 26) {
    if (pz > -22 && pz < 14) continue; // keep the road's end clear
    const px = beachStart + 4 + Math.random() * 6, height = 7 + Math.random() * 3;
    addPalm(group, kit, px, pz, height, (Math.random() - 0.3) * 2.4);
    addObstacle(px - 0.25, px + 0.25, pz - 0.25, pz + 0.25, height * 0.5);
  }

  // Umbrellas with a pair of sun loungers under each, and towels on the sand.
  const colours = [0xe0483a, 0x2f8fd0, 0xf2c230, 0xf07a1c, 0x8a4fd0, 0xf2f0e6];
  let n = 0;
  for (let pz = -150; pz <= 150; pz += 15) {
    if (pz > -24 && pz < 20) continue;
    const px = shoreX - 13 - (n % 3) * 7, colour = colours[n++ % colours.length];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), plain(0xf2f0e6, 0.5));
    pole.position.set(px, SAND + 1.2, pz);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 12), plain(colour, 0.8, { side: THREE.DoubleSide }));
    shade.position.set(px, SAND + 2.45, pz);
    shade.castShadow = true;
    group.add(pole, shade);
    for (const side of [-1, 1]) {
      block(group, plain(0xf2f0e6, 0.6), 0.65, 0.1, 1.9, px + 0.4, SAND + 0.32, pz + side * 0.75);       // lounger
      block(group, plain(colour, 0.9), 0.6, 0.06, 1.2, px + 0.4, SAND + 0.4, pz + side * 0.75 + 0.2);    // its cushion
      const back = block(group, plain(0xf2f0e6, 0.6), 0.65, 0.1, 0.75, px + 0.4, SAND + 0.55, pz + side * 0.75 - 0.95);
      back.rotation.x = -0.7;
    }
    block(group, plain(colours[(n + 2) % colours.length], 1), 1.0, 0.02, 1.9, px + 3.2, SAND + 0.012, pz + 0.6).rotation.y = 0.4; // towel
  }

  // The lifeguard station: a low white surf-rescue building with a glassed-in lookout on its
  // roof, rescue boards outside, and a tall pole flying today's flag. It faces the sea (+X).
  const tx = shoreX - 17, tz = -34;
  const white = plain(0xf4f2ea, 0.85), blue = plain(0x1f6fb5, 0.6), redPaint = plain(0xd9281e, 0.6), dark = plain(0x26343c, 0.2);
  block(group, plain(0xcfc8b6, 1), 6.0, 0.2, 5.4, tx, SAND + 0.1, tz);                                  // concrete apron
  block(group, white, 5.0, 2.7, 4.4, tx, SAND + 1.55, tz);                                              // the building
  block(group, blue, 5.06, 0.5, 4.46, tx, SAND + 0.45, tz);                                             // blue band round the bottom
  block(group, white, 5.6, 0.18, 5.0, tx, SAND + 2.99, tz);                                             // roof, overhanging
  block(group, redPaint, 5.64, 0.1, 5.04, tx, SAND + 3.13, tz);
  block(group, dark, 0.05, 1.0, 2.6, tx + 2.52, SAND + 1.9, tz - 0.5);                                  // big window toward the sea
  block(group, blue, 0.06, 2.0, 0.95, tx + 2.52, SAND + 1.2, tz + 1.5);                                 // door
  block(group, new THREE.MeshBasicMaterial({ map: label('LIFEGUARD', 'PALM BEACH SURF RESCUE', '#d9281e', '#fff8e8', 512, 128) }), 0.05, 0.6, 3.6, tx + 2.54, SAND + 2.62, tz);
  block(group, new THREE.MeshBasicMaterial({ map: label('LIFEGUARD', null, '#d9281e', '#fff8e8', 512, 96) }), 0.05, 0.5, 3.2, tx - 2.54, SAND + 2.5, tz);
  // The lookout on the roof: glass all round under a red cap, and a rail.
  block(group, white, 2.6, 0.5, 2.8, tx + 0.8, SAND + 3.43, tz);
  block(group, dark, 2.5, 1.0, 2.7, tx + 0.8, SAND + 4.18, tz);
  for (const [cx, cz] of [[-1.25, -1.35], [1.25, -1.35], [-1.25, 1.35], [1.25, 1.35]]) block(group, white, 0.12, 1.0, 0.12, tx + 0.8 + cx, SAND + 4.18, tz + cz);
  block(group, redPaint, 3.2, 0.16, 3.4, tx + 0.8, SAND + 4.76, tz);
  block(group, white, 0.06, 0.06, 4.8, tx - 2.6, SAND + 3.9, tz);
  for (const pz of [-2.3, 0, 2.3]) block(group, white, 0.06, 0.8, 0.06, tx - 2.6, SAND + 3.5, tz + pz);
  // Rescue boards leaning on the wall, and a rescue float on a hook.
  for (const [pz, colour] of [[-2.9, 0xf2c230], [-3.3, 0xd9281e]]) {
    const board = block(group, plain(colour, 0.5), 0.5, 2.6, 0.09, tx + 1.2, SAND + 1.45, tz + pz);
    board.rotation.x = pz < -3 ? -0.2 : -0.12;
  }
  block(group, plain(0xe0661e, 0.5), 0.14, 0.7, 0.26, tx + 2.6, SAND + 1.6, tz + 0.7);
  addObstacle(tx - 2.5, tx + 2.5, tz - 2.2, tz + 2.2, SAND + 5);
  // The flag: high on a pole beside the station. Its colour is set each day by the game.
  const flagCloth = new THREE.MeshBasicMaterial({ color: 0x2fae4a, side: THREE.DoubleSide });
  block(group, plain(0x8f9396, 0.5), 0.1, 9, 0.1, tx + 3.6, SAND + 4.5, tz + 3.4);
  block(group, flagCloth, 0.04, 1.2, 2.0, tx + 3.6, SAND + 8.3, tz + 4.45);
  addObstacle(tx + 3.5, tx + 3.7, tz + 3.3, tz + 3.5, 9);
  // A board by the way onto the beach that says what each flag means.
  const key = document.createElement('canvas');
  key.width = 512;
  key.height = 384;
  const pen = key.getContext('2d');
  pen.fillStyle = '#fff8e8';
  pen.fillRect(0, 0, 512, 384);
  pen.fillStyle = '#1f6fb5';
  pen.fillRect(0, 0, 512, 70);
  pen.fillStyle = '#fff8e8';
  pen.font = 'bold 40px Arial, sans-serif';
  pen.textAlign = 'center';
  pen.fillText('BEACH FLAGS', 256, 50);
  pen.textAlign = 'left';
  [['#2fae4a', 'GREEN', 'Go swim'], ['#f2c230', 'YELLOW', 'Swim with caution'], ['#d9281e', 'RED', 'High waves'], ['#7a3fc0', 'PURPLE', 'Dangerous sea life']].forEach(([colour, name, meaning], i) => {
    pen.fillStyle = colour;
    pen.fillRect(26, 92 + i * 72, 92, 52);
    pen.fillStyle = '#16181c';
    pen.font = 'bold 30px Arial, sans-serif';
    pen.fillText(name, 138, 116 + i * 72);
    pen.font = '25px Arial, sans-serif';
    pen.fillText(meaning, 138, 143 + i * 72);
  });
  const keyPicture = new THREE.CanvasTexture(key);
  keyPicture.colorSpace = THREE.SRGBColorSpace;
  const keyX = beachStart + 9, keyZ = -19;
  for (const side of [-1, 1]) { block(group, plain(0x8a6240, 0.7), 0.16, 2.9, 0.16, keyX, SAND + 1.45, keyZ + side * 1.3); addObstacle(keyX - 0.1, keyX + 0.1, keyZ + side * 1.3 - 0.1, keyZ + side * 1.3 + 0.1, 3); }
  block(group, new THREE.MeshBasicMaterial({ map: keyPicture }), 0.08, 1.8, 2.4, keyX, SAND + 1.95, keyZ);
  const guard = {
    flag: flagCloth,
    post: { x: tx + 3.9, z: tz - 0.6, facing: Math.PI / 2, lifeguard: true },   // where the lifeguard stands watching the water
    ashore: new THREE.Vector3(tx + 5.5, SAND, tz + 1.5),                          // where he lays someone he has pulled out
  };

  // Volleyball net.
  const vx = shoreX - 22, vz = 42;
  for (const side of [-1, 1]) { block(group, plain(0x8f9396, 0.5), 0.1, 2.5, 0.1, vx, SAND + 1.25, vz + side * 4.6); addObstacle(vx - 0.1, vx + 0.1, vz + side * 4.6 - 0.1, vz + side * 4.6 + 0.1, 2.6); }
  block(group, new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0.03, 1.0, 9.2, vx, SAND + 1.95, vz);
  block(group, plain(0xf2f0e6, 0.8), 0.05, 0.07, 9.2, vx, SAND + 2.45, vz);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), plain(0xf2f0e6, 0.7));
  ball.position.set(vx + 2.5, SAND + 0.16, vz - 1.4);
  group.add(ball);

  // A wooden pier out over the water. You can walk along it and jump off.
  const pierZ = 70, pierFrom = shoreX - 12, pierTo = shoreX + 75, pierLength = pierTo - pierFrom;
  const plank = new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#9a8262';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 500, 0.08);
    ctx.fillStyle = 'rgba(30,22,14,0.7)';
    for (let x = 0; x < s; x += 8) ctx.fillRect(x, 0, 1.5, s);
  }, 40, 1) });
  const post = plain(0x5c4a36, 0.9);
  block(group, plank, pierLength, 0.14, 4, pierFrom + pierLength / 2, PIER - 0.07, pierZ);
  const pierRamp = block(group, plank, 4.2, 0.12, 4, pierFrom - 1.9, (PIER + SAND) / 2, pierZ);
  pierRamp.rotation.z = 0.16;
  for (let px = pierFrom + 1; px <= pierTo; px += 6) for (const side of [-1, 1]) {
    block(group, post, 0.28, 3.4, 0.28, px, 0.1, pierZ + side * 1.9);
    block(group, post, 0.14, 1.1, 0.14, px, PIER + 0.55, pierZ + side * 1.9);                       // rail posts
  }
  for (const side of [-1, 1]) block(group, post, pierLength - 5, 0.08, 0.1, pierFrom + pierLength / 2 - 2.5, PIER + 1.05, pierZ + side * 1.9); // handrails, open at the far end
  addFloor(pierFrom, pierTo, pierZ - 2, pierZ + 2, PIER);
  sea.docks.push({ minX: pierFrom - 4, maxX: pierTo, minZ: pierZ - 2, maxZ: pierZ + 2 });
  for (const px of [pierFrom + 20, pierFrom + 50]) {                                                  // lamp posts along it
    block(group, post, 0.12, 3, 0.12, px, PIER + 1.5, pierZ - 1.9);
    block(group, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.3, 0.3, 0.3, px, PIER + 3.1, pierZ - 1.9);
  }

  // Marker buoys, and sailing boats further out.
  const floats = [];
  for (let pz = -120; pz <= 120; pz += 40) {
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), plain(pz % 80 ? 0xf07a1c : 0xe0483a, 0.5));
    buoy.position.set(shoreX + 85, WATER + 0.1, pz + 20);
    group.add(buoy);
    floats.push({ object: buoy, height: WATER + 0.1, phase: pz, lean: 0 });
  }
  for (const [bx, bz, turn, hull, sail] of [[150, -90, 0.6, 0xf2f0e6, 0xf2f0e6], [230, 60, -1.1, 0x2f5a8a, 0xf2e6c8], [330, -20, 2.2, 0xc23a2e, 0xf2f0e6], [190, 210, 0.2, 0xf2f0e6, 0x3fb6c4]]) {
    const boat = makeSailboat(hull, sail);
    boat.position.set(shoreX + bx, WATER, bz);
    boat.rotation.y = turn;
    group.add(boat);
    floats.push({ object: boat, height: WATER, phase: bx, lean: 0.05 });
  }

  // The fishing boat, tied up across the end of the pier. Walk off the end of the pier onto it.
  const fishing = addFishingBoat(group, pierTo + 2.7, pierZ);
  const boatBox = fishing.box;

  // Jet skis moored along the pier. Walk out, stand beside one and press F to ride it.
  const skis = [[26, -1, 0xf2c230, 0x1c1d1f], [36, 1, 0xe0483a, 0xf2f0e6], [46, -1, 0x2f8fd0, 0xf2f0e6], [56, 1, 0xf2f0e6, 0x8a4fd0]].map(([out, side, hull, trim], i) => {
    const ski = makeJetSki(hull, trim);
    ski.position.set(shoreX + out, WATER, pierZ + side * 3.4);
    ski.rotation.order = 'YXZ';
    const heading = Math.PI / 2; // pointing out to sea
    ski.rotation.y = heading;
    const wake = makeSpray();
    group.add(ski, wake);
    return { group: ski, wake, heading, speed: 0, steer: 0, phase: i * 1.7, engine: null, jetSki: true, seat: { back: -0.25, height: 0.62 } };
  });

  group.traverse((part) => part.layers.enable(1)); // everything on the beach and the water shows in the mirror
  // Speed boats, moored in the lagoon off Jamaica's beach, by the bar and the hut. Wade out and press F.
  for (const [bx, bz, colour, turn] of [[2694, 15, 0xd9281e, -0.35], [2706, 17, 0xf4f2ea, 0.3], [2744, 19, 0x1f6fb5, -0.2], [2756, 20, 0xfed100, 0.35]]) {
    const boat = makeSpeedboat(colour), wake = makeSpray();
    boat.position.set(bx, WATER, bz);
    boat.rotation.order = 'YXZ';
    boat.rotation.y = turn;
    wake.scale.setScalar(1.8);
    group.add(boat, wake);
    skis.push({ group: boat, wake, heading: turn, speed: 0, steer: 0, phase: bx, engine: null, jetSki: true, speedboat: true, top: 46, seat: { back: -0.55, height: 0.5 } });
  }
  scene.add(group, seaBed);
  return { water, floats, skis, shoreX, boatBox, fishing, guard, pier: { z: pierZ, from: pierFrom, to: pierTo } };
}

// Each frame: the waves move, and anything floating bobs on them.
// How rough the sea is under each flag (and in a hurricane).
const ROUGH = { green: 0.05, purple: 0.14, yellow: 0.45, red: 1, storm: 1.3 };
// Once the islands are made: a map of the sheltered water round them, where the big waves do not reach.
export function shelterIslands(seaParts) {
  const n = 256, x0 = 1700, z0 = -1140, w = 1920, h = 2300, raw = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const x = x0 + (i + 0.5) / n * w, z = z0 + (j + 0.5) / n * h;
    if (sea.lands.some((land) => land(x, z) !== undefined)) raw[j * n + i] = 1;
  }
  const single = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { // soften the edge, so the waves die away over thirty metres
    let sum = 0, count = 0;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < n && jj < n) { sum += raw[jj * n + ii]; count++; } }
    const value = i === 0 || j === 0 || i === n - 1 || j === n - 1 ? 0 : Math.round(Math.min(1, sum / count * 1.6) * 255);
    single[j * n + i] = value;
    data[(j * n + i) * 4] = value; data[(j * n + i) * 4 + 3] = 255;
  }
  const map = new THREE.DataTexture(data, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  sea.calm = { data: single, n, x0, z0, w, h };
  seaParts.water.material.uniforms.calmMap.value = map;
  seaParts.water.material.uniforms.calmBox.value.set(x0, z0, 1 / w, 1 / h);
}
export function updateSea(seaParts, time, dt = 0.016, viewer = null, flag = 'green') {
  const uniforms = seaParts.water.material.uniforms;
  uniforms.time.value = sea.time = time;
  sea.rough += ((ROUGH[flag] ?? 0.05) - sea.rough) * Math.min(1, dt * 0.25); // the sea gets up, and goes down, slowly
  if (seaParts.roughNow !== undefined) sea.rough = seaParts.roughNow;         // (set at once, for a test)
  uniforms.rough.value = sea.rough;
  if (viewer) seaParts.water.position.set(Math.round(viewer.x / WATER_CELL) * WATER_CELL, WATER, Math.round(viewer.z / WATER_CELL) * WATER_CELL); // the fine part of the water's surface stays under the camera
  for (const float of seaParts.floats) {
    float.object.position.y = float.height + swellAt(float.object.position.x, float.object.position.z) + Math.sin(time * 1.2 + float.phase) * 0.12;
    float.object.rotation.z = Math.sin(time * 0.9 + float.phase) * float.lean;
  }
}

// --- Jet skis --------------------------------------------------------------------------

const SKI_TOP_SPEED = 32; // metres per second, about 70 mph

// A speed boat: a pointed white-decked hull with a coloured side, a raked windscreen, two seats,
// a wheel, and a big outboard engine on the back. Faces +Z, with its waterline at height 0.
function makeSpeedboat(colour) {
  const boat = new THREE.Group();
  const paint = (color, roughness = 0.35, metalness = 0.2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const side = paint(colour), deck = paint(0xf4f2ea), black = paint(0x151617, 0.7, 0), chrome = paint(0xdfe2e4, 0.15, 0.9), seat = paint(0xf2e6c0, 0.8, 0);
  const part = (material, w, h, d, x, y, z, turnY = 0, tiltX = 0) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.rotation.set(tiltX, turnY, 0); mesh.castShadow = true; boat.add(mesh); return mesh; };
  part(side, 2.0, 0.75, 4.2, 0, 0.1, -0.7);                       // the hull
  part(side, 1.42, 0.75, 1.42, 0, 0.1, 1.4, Math.PI / 4);         // ...coming to a point at the bow
  part(deck, 1.9, 0.06, 1.6, 0, 0.5, 0.7);                        // foredeck
  part(deck, 1.34, 0.06, 1.34, 0, 0.5, 1.4, Math.PI / 4);
  part(black, 1.84, 0.05, 2.5, 0, -0.05, -1.4);                   // the floor of the cockpit
  for (const edge of [-1, 1]) part(deck, 0.14, 0.1, 4.2, edge * 0.94, 0.52, -0.7); // gunwales
  part(paint(0x16222e, 0.08, 0.7), 1.7, 0.5, 0.05, 0, 0.78, -0.1, 0, -0.5); // windscreen
  part(chrome, 1.76, 0.04, 0.06, 0, 1.0, -0.22);
  for (const edge of [-0.48, 0.48]) { part(seat, 0.6, 0.12, 0.6, edge, 0.18, -1.0); part(seat, 0.6, 0.6, 0.12, edge, 0.46, -1.32); } // two seats
  part(seat, 1.7, 0.14, 0.55, 0, 0.18, -2.3);                     // a bench across the back
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), black);
  wheel.position.set(-0.48, 0.62, -0.42);
  wheel.rotation.x = -0.5;
  boat.add(wheel);
  part(black, 0.42, 0.7, 0.5, 0, 0.55, -3.0);                     // the outboard engine
  part(black, 0.14, 0.9, 0.16, 0, -0.1, -3.05);
  part(paint(0xc9ccd0, 0.3, 0.6), 0.44, 0.1, 0.52, 0, 0.93, -3.0);
  return boat;
}

// A jet ski. Faces +Z, with its waterline at height 0.
function makeJetSki(hullColour, trimColour) {
  const ski = new THREE.Group();
  const paint = (color, roughness = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.2 });
  const hull = paint(hullColour), trim = paint(trimColour), black = paint(0x151617, 0.7);
  // Hull: a long shape, pointed at the bow and rising toward it.
  const outline = new THREE.Shape();
  outline.moveTo(-0.55, -1.5); outline.lineTo(0.55, -1.5); outline.lineTo(0.6, 0.4);
  outline.quadraticCurveTo(0.45, 1.5, 0, 1.75); outline.quadraticCurveTo(-0.45, 1.5, -0.6, 0.4); outline.lineTo(-0.55, -1.5);
  const hullMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3 }), hull);
  hullMesh.rotation.x = Math.PI / 2;   // lay the outline flat: its length runs along Z
  hullMesh.position.y = 0.36;
  hullMesh.castShadow = true;
  ski.add(hullMesh);
  block(ski, black, 1.3, 0.1, 3.0, 0, 0.0, -0.1);                 // dark underside
  block(ski, trim, 0.62, 0.2, 1.5, 0, 0.48, 0.75);                // raised bonnet
  block(ski, black, 0.42, 0.14, 1.25, 0, 0.56, -0.55);            // saddle
  block(ski, black, 0.5, 0.12, 0.3, 0, 0.5, -1.25);               // back of the seat
  block(ski, trim, 0.16, 0.36, 0.2, 0, 0.72, 0.42).rotation.x = -0.35; // steering column
  block(ski, black, 0.82, 0.05, 0.06, 0, 0.9, 0.36);              // handlebars
  for (const side of [-1, 1]) block(ski, black, 0.14, 0.07, 0.07, side * 0.4, 0.9, 0.36);
  block(ski, new THREE.MeshStandardMaterial({ color: 0x0d1318, roughness: 0.1, metalness: 0.6 }), 0.4, 0.16, 0.04, 0, 0.84, 0.62).rotation.x = -0.6; // little windscreen
  for (const side of [-1, 1]) block(ski, trim, 0.03, 0.16, 2.2, side * 0.66, 0.3, -0.2);          // stripe along each side
  block(ski, black, 0.2, 0.14, 0.2, 0, 0.12, -1.6);               // jet nozzle
  return ski;
}

// The plume of spray a jet ski throws up behind it.
function makeSpray() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createLinearGradient(0, 0, 0, 128);
  fade.addColorStop(0, 'rgba(255,255,255,0.95)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(38, 0); ctx.lineTo(64, 128); ctx.lineTo(0, 128);
  ctx.fill();
  const spray = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 10),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0, depthWrite: false }));
  spray.geometry.rotateX(-Math.PI / 2);
  spray.geometry.translate(0, 0, -6.6); // trails out behind
  spray.renderOrder = 2;
  return spray;
}

// input: { throttle: -1..1, steer: -1 (right) .. 1 (left), brake }. Hold W to go, like the truck.
export function updateJetSkis(seaParts, time, dt, ridden, input) {
  const { shoreX, pier } = seaParts;
  for (const ski of seaParts.skis) {
    const position = ski.group.position;
    if (ski === ridden) {
      if (input.throttle > 0) ski.speed += 15 * (1 - ski.speed / (ski.top || SKI_TOP_SPEED)) * dt;
      else if (input.throttle < 0) ski.speed -= (ski.speed > 0.5 ? 16 : 4) * dt;
      if (input.brake) ski.speed -= ski.speed * Math.min(1, 3 * dt);
      ski.steer += (input.steer - ski.steer) * Math.min(1, 5 * dt);
      ski.heading += ski.steer * 1.7 * THREE.MathUtils.clamp(ski.speed / 6, -1, 1) * dt; // only turns while moving
    } else {
      ski.steer *= 1 - Math.min(1, 3 * dt);
    }
    ski.speed -= ski.speed * 0.5 * dt; // the water slows it down
    ski.speed = Math.max(ski.speed, -3);
    const wasX = position.x, wasZ = position.z;
    position.x += Math.sin(ski.heading) * ski.speed * dt;
    position.z += Math.cos(ski.heading) * ski.speed * dt;
    // Out among the islands: it will not run up a beach.
    if (position.x > shoreX + 300 && waterDepthAt(position) < 0.6) { position.x = wasX; position.z = wasZ; ski.speed *= 1 - Math.min(1, 6 * dt); }

    // Stay on the water: it runs aground on the beach, stops at the edge of the map, and bumps off the pier.
    if (position.x < shoreX + 3) { position.x = shoreX + 3; ski.speed *= 1 - Math.min(1, 5 * dt); }
    position.x = Math.min(position.x, EAST_EDGE - 20); // (the open sea runs out past Jamaica and Cuba)
    position.z = THREE.MathUtils.clamp(position.z, -1100, 1100);
    if (position.x < pier.to + 1.8 && Math.abs(position.z - pier.z) < 3.0) {
      if (position.x > pier.to + 0.8) position.x = pier.to + 1.8;
      else position.z = pier.z + (position.z < pier.z ? -3.0 : 3.0);
      ski.speed *= 1 - Math.min(1, 4 * dt);
    }

    const hull = seaParts.boatBox; // ...and off the fishing boat
    if (seaParts.fishing.moored && position.x > hull.minX - 0.8 && position.x < hull.maxX + 0.8 && position.z > hull.minZ - 0.8 && position.z < hull.maxZ + 0.8) {
      position.x = hull.maxX + 0.8;
      ski.speed *= 1 - Math.min(1, 4 * dt);
    }

    // Bobbing, leaning into turns, and the bow lifting at speed.
    position.y = WATER + swellAt(position.x, position.z) + Math.sin(time * 1.8 + ski.phase) * 0.04 + Math.min(ski.speed, 25) * 0.004;
    ski.group.rotation.y = ski.heading;
    ski.group.rotation.x = -Math.min(Math.max(ski.speed, 0), 22) * 0.008 + Math.sin(time * 1.4 + ski.phase) * 0.02;
    ski.group.rotation.z = -ski.steer * Math.min(ski.speed, 20) * 0.022 + Math.sin(time * 1.1 + ski.phase) * 0.03;
    ski.wake.position.set(position.x, position.y + 0.03, position.z);
    ski.wake.rotation.y = ski.heading;
    ski.wake.material.opacity = THREE.MathUtils.clamp((ski.speed - 1.5) / 14, 0, 0.85);
    if (ski.engine) ski.engine.tone.frequency.setTargetAtTime(95 + Math.abs(ski.speed) * 7, ski.engine.context.currentTime, 0.08); // a higher whine than the truck
  }
}

// The jet ski within reach of `position`, if any.
// One more jet ski, moored somewhere else (off the pier in the Bahamas).
export function addJetSki(seaParts, x, z, heading, hull, trim) {
  const ski = makeJetSki(hull, trim), wake = makeSpray();
  ski.position.set(x, WATER, z);
  ski.rotation.order = 'YXZ';
  ski.rotation.y = heading;
  seaParts.skis[0].group.parent.add(ski, wake);
  seaParts.skis.push({ group: ski, wake, heading, speed: 0, steer: 0, phase: x * 0.37, engine: null, jetSki: true, seat: { back: -0.25, height: 0.62 } });
}
export function jetSkiNear(seaParts, position) {
  return seaParts.skis.find((ski) => Math.hypot(ski.group.position.x - position.x, ski.group.position.z - position.z) < 3.8) || null;
}

// Where someone getting off `ski` would step to: onto the pier if alongside, or the beach if close. Null out at sea.
export function seaLanding(seaParts, ski) {
  const position = ski.group.position, { pier, shoreX } = seaParts;
  if (Math.abs(position.z - pier.z) < 5 && position.x > pier.from && position.x < pier.to + 3) {
    return new THREE.Vector3(THREE.MathUtils.clamp(position.x, pier.from + 1, pier.to - 1), PIER, pier.z + (position.z < pier.z ? -0.8 : 0.8));
  }
  if (position.x < shoreX + 9) return new THREE.Vector3(shoreX - 1.5, SAND, position.z);
  if (position.x > shoreX + 300) { // by an island: onto the nearest bit of beach or shallows
    for (let reach = 2.5; reach <= 9; reach += 1.3) for (let around = 0; around < 10; around++) {
      const spot = new THREE.Vector3(position.x + Math.cos(around * 0.628) * reach, 0.7, position.z + Math.sin(around * 0.628) * reach);
      if (waterDepthAt(spot) < 0.6) return spot;
    }
  }
  return null;
}

// --- The fishing boat ----------------------------------------------------------------------

const DECK = 0.9; // height of the boat's deck, just above the pier

// A working fishing boat, "Lucky Catch", moored with its side against the end of the
// pier. You can walk all over the deck and into the wheelhouse, and take the wheel
// to sail her (see the functions after this one).
// (bx, bz) is the middle of the boat; the bow points toward +Z.
function addFishingBoat(group, bx, bz) {
  const boat = new THREE.Group();
  boat.position.set(bx, 0, bz);
  const plain = (color, roughness = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const white = plain(0xf2f0e8, 0.6), blue = plain(0x1f5a8a, 0.6), rust = plain(0x8a4a2a, 0.9), dark = plain(0x26282b, 0.7);
  const steel = plain(0x9ea3a7, 0.4, { metalness: 0.6 }), rope = plain(0xcdbb8e, 1);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.25, depthWrite: false });
  const planks = new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#a58a62';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 500, 0.08);
    ctx.fillStyle = 'rgba(40,28,16,0.7)';
    for (let x = 0; x < s; x += 8) ctx.fillRect(x, 0, 1.5, s);
  }, 0.5, 0.2) });
  const put = (material, w, h, d, x, y, z) => block(boat, material, w, h, d, x, DECK + y, z); // y: height above the deck
  const solids = []; // everything solid aboard, so it can all be switched off while she is under way
  // Each is remembered by where it sits on the boat, so it can be put back wherever she comes to rest.
  const solid = (x, z, w, d, height) => solids.push({ x, z, w, d, height: DECK + height, box: addObstacle(bx + x - w / 2, bx + x + w / 2, bz + z - d / 2, bz + z + d / 2, DECK + height) });
  const thing = (material, w, h, d, x, z) => { solid(x, z, w, d, h); return put(material, w, h, d, x, h / 2, z); };

  // Hull: flat stern, straight sides, and a pointed bow. White above a blue waterline.
  const outline = new THREE.Shape([[-2.5, -7], [2.5, -7], [2.5, 3], [0, 7.5], [-2.5, 3]].map(([x, z]) => new THREE.Vector2(x, z)));
  const flat = (material, depth, y, scale = 1) => { // the outline laid flat, `depth` thick, with its top at height y
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false }), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.set(scale, scale, 1);
    mesh.position.y = y;
    mesh.castShadow = true;
    boat.add(mesh);
  };
  flat(white, 0.75, DECK);
  flat(blue, 0.9, DECK - 0.75, 0.99);
  flat(planks, 0.03, DECK + 0.03, 0.96); // the deck

  // Bulwarks (the low walls round the deck), with a gap where the gangway comes aboard.
  const wall = (x, z, w, d) => { thing(white, w, 0.75, d, x, z); put(blue, w + 0.08, 0.07, d + 0.08, x, 0.78, z); };
  wall(0, -6.9, 5, 0.2);              // stern
  wall(2.4, -2, 0.2, 10);             // right side
  wall(-2.4, -4.1, 0.2, 5.8);         // left side, aft of the gangway
  wall(-2.4, 1.8, 0.2, 2.4);          // left side, forward of it
  for (const side of [-1, 1]) {       // the two sides of the bow, running in to the point
    const length = Math.hypot(2.4, 4.4);
    const bowWall = put(white, 0.2, 0.75, length, side * 1.2, 0.375, 5.2);
    bowWall.rotation.y = -side * Math.atan2(2.4, 4.4);
    const cap = put(blue, 0.28, 0.07, length, side * 1.2, 0.78, 5.2);
    cap.rotation.y = bowWall.rotation.y;
    for (let i = 0; i <= 6; i++) solid(side * (2.4 - i * 0.4), 3 + i * 0.73, 0.45, 0.75, 0.75);
  }
  put(planks, 1.5, 0.06, 1.7, -3.0, -0.07, -0.3); // gangway plank from the pier
  for (const z of [-1.3, 0.7]) put(steel, 0.06, 1.0, 0.06, -2.4, 0.5, z);

  // Wheelhouse: four walls with windows all round, a doorway at the back, and a roof.
  const H = 2.2, x0 = 1.5, zBack = 1.5, zFront = 4.6, zMid = (zBack + zFront) / 2, depth = zFront - zBack;
  const panel = (w, d, x, z, windowed) => {
    put(white, w, 0.95, d, x, 0.475, z);                       // lower wall
    put(white, w, H - 1.85, d, x, 1.85 + (H - 1.85) / 2, z);   // above the windows
    if (windowed) put(glass, Math.max(0.04, w - 0.1), 0.9, Math.max(0.04, d - 0.1), x, 1.4, z);
    else put(white, w, 0.9, d, x, 1.4, z);
    solid(x, z, w, d, H);
  };
  panel(0.12, depth, -x0, zMid, true);
  panel(0.12, depth, x0, zMid, true);
  panel(x0 * 2, 0.12, 0, zFront, true);
  panel(0.95, 0.12, -1.02, zBack, false);                      // back wall, either side of the door
  panel(0.95, 0.12, 1.02, zBack, false);
  put(white, 1.1, H - 1.95, 0.12, 0, 1.95 + (H - 1.95) / 2, zBack);
  for (const [px, pz] of [[-x0, zBack], [x0, zBack], [-x0, zFront], [x0, zFront]]) put(blue, 0.16, H, 0.16, px, H / 2, pz); // corner posts
  put(blue, x0 * 2 + 0.5, 0.12, depth + 0.6, 0, H + 0.06, zMid); // roof
  const interior = addInterior(bx - x0 + 0.1, bx + x0 - 0.1, bz + zBack + 0.1, bz + zFront - 0.1, DECK + H);
  put(new THREE.MeshBasicMaterial({ map: label('LUCKY CATCH', null, '#1f5a8a', '#f2f0e8', 512, 96) }), 2.2, 0.36, 0.03, 0, 2.05, zBack - 0.08);

  // Inside: the console with the wheel, a screen and throttle, the skipper's stool, and a bench.
  thing(dark, 2.6, 1.0, 0.6, 0, zFront - 0.45);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 20), plain(0x8a6240, 0.5));
  wheel.position.set(-0.4, DECK + 1.2, zFront - 0.82);
  boat.add(wheel);
  for (let spoke = 0; spoke < 3; spoke++) put(plain(0x8a6240, 0.5), 0.5, 0.03, 0.03, -0.4, 1.2, zFront - 0.82).rotation.z = spoke * Math.PI / 3;
  put(new THREE.MeshBasicMaterial({ color: 0x2fa0c0 }), 0.5, 0.32, 0.03, 0.55, 1.2, zFront - 0.72); // fish finder
  put(steel, 0.05, 0.22, 0.05, 1.05, 1.1, zFront - 0.6);                                              // throttle lever
  thing(dark, 0.4, 0.7, 0.4, -0.4, zFront - 1.5);
  thing(plain(0x8a6240, 0.6), 0.5, 0.45, 1.4, 1.15, zBack + 0.95);
  put(plain(0xe0483a, 0.9), 0.5, 0.06, 1.4, 1.15, 0.48, zBack + 0.95);

  // On the roof: a mast with a light, a radar bar, and a boom reaching back over the working deck.
  put(steel, 0.1, 3.0, 0.1, 0, H + 1.6, zBack + 0.5);
  put(new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.16, 0.16, 0.16, 0, H + 3.15, zBack + 0.5);
  put(white, 1.3, 0.1, 0.16, 0, H + 0.45, zFront - 0.8);
  // The big automatic fishing pole: a long boom reaching out past the stern, with a
  // cable and hook that it lowers into the sea and winds back up by itself.
  const boomLength = 9.6, boomTilt = 0.22;
  const boom = put(steel, 0.12, 0.12, boomLength, 0, H + 1.9, zBack - 4.4);
  boom.rotation.x = boomTilt;
  put(steel, 0.07, 1.5, 0.07, 0, H + 1.15, zBack - 1.2).rotation.x = -0.5;   // strut holding it up
  const tip = new THREE.Vector3(0, DECK + H + 1.9 + Math.sin(boomTilt) * boomLength / 2, zBack - 4.4 - Math.cos(boomTilt) * boomLength / 2);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), rust);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.copy(tip);
  const cableShape = new THREE.BoxGeometry(0.03, 1, 0.03);
  cableShape.translate(0, -0.5, 0); // hangs down from its top end
  const cable = new THREE.Mesh(cableShape, dark);
  cable.position.copy(tip);
  const hook = new THREE.Group();
  hook.position.copy(tip);
  block(hook, rust, 0.16, 0.22, 0.16, 0, 0, 0);
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI * 1.4), steel);
  curl.position.y = -0.17;
  hook.add(curl);
  boat.add(pulley, cable, hook);
  const rig = { tip, cable, hook, stowed: DECK + H + 0.9 };

  // Working deck: a heap of net with floats, crates of fish, a winch, a cool box, rods and rope.
  const net = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), plain(0x3f7a5a, 1, { flatShading: true }));
  net.scale.set(1.2, 0.45, 1.1);
  net.position.set(1.1, DECK + 0.35, -5.3);
  boat.add(net);
  solid(1.1, -5.3, 1.9, 1.7, 0.7);
  for (const [fx, fz] of [[0.5, -4.8], [1.5, -5.0], [1.1, -5.9], [1.9, -5.6]]) {
    const float = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), plain(0xf07a1c, 0.6));
    float.position.set(fx, DECK + 0.72, fz);
    boat.add(float);
  }
  for (const [cx, cz, level] of [[-1.5, -5.6, 0], [-1.5, -4.7, 0], [-1.5, -5.15, 1]]) {
    put(plain(0x2f8fd0, 0.7), 0.85, 0.34, 0.6, cx, 0.17 + level * 0.36, cz);
    for (let fish = 0; fish < 4; fish++) {                     // silver fish packed in ice
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), plain(0xc9d2d8, 0.25, { metalness: 0.7 }));
      body.scale.set(2.3, 0.5, 0.8);
      body.position.set(cx - 0.18 + (fish % 2) * 0.36, DECK + 0.37 + level * 0.36, cz - 0.14 + (fish >> 1) * 0.28);
      boat.add(body);
    }
  }
  solid(-1.5, -5.15, 0.9, 1.6, 0.75);
  thing(rust, 0.8, 0.6, 0.6, 0, -2.6);                          // winch
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 14), rope);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, DECK + 0.75, -2.6);
  boat.add(drum);
  thing(white, 0.7, 0.45, 0.45, 1.8, -1.0);                     // cool box
  put(blue, 0.72, 0.06, 0.47, 1.8, 0.48, -1.0);
  for (const rx of [-1.6, -0.8, 0.8, 1.6]) {                    // fishing rods in holders along the stern
    const rod = put(dark, 0.025, 2.6, 0.025, rx, 1.6, -6.75);
    rod.rotation.x = -0.35;
  }
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 16), rope);
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-1.7, DECK + 0.1, -1.6);
  boat.add(coil);
  for (const side of [-1, 1]) {                                 // lifebuoys on the wheelhouse
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 18), plain(0xe0483a, 0.6));
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * (x0 + 0.1), DECK + 1.15 - 0.6, zMid);
    boat.add(ring);
  }
  // Her name on the stern, and mooring ropes to the pier.
  put(new THREE.MeshBasicMaterial({ map: label('LUCKY CATCH', 'MIAMI', '#f2f0e8', '#1f5a8a', 512, 128) }), 2.6, 0.5, 0.03, 0, -0.3, -7.03);
  for (const z of [-5, 2.2]) {
    const line = put(rope, 1.6, 0.04, 0.04, -3.1, 0.35, z);
    line.rotation.z = 0.35;
  }

  group.add(boat);
  // You can stand anywhere on the boat (and on the plank across to it) instead of being in the water.
  const box = { minX: bx - 2.5, maxX: bx + 2.5, minZ: bz - 7, maxZ: bz + 7.5 };
  const floor = addFloor(box.minX - 0.4, box.maxX, box.minZ, box.maxZ, DECK);
  const dock = { minX: box.minX - 0.6, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ };
  sea.docks.push(dock);
  const wake = makeSpray();
  wake.scale.set(2.4, 1, 2.2);
  group.add(wake);
  return {
    box, group: boat, wake, rig, solids, floor, dock, interior, berth: { x: bx, z: bz }, helm: { x: 0, z: zFront - 1.5 },
    // The same areas measured on the boat herself: [min x, max x, min z, max z].
    hullArea: [-2.5, 2.5, -7, 7.5], floorArea: [-2.9, 2.5, -7, 7.5], dockArea: [-3.1, 2.5, -7, 7.5],
    cabinArea: [-x0 + 0.1, x0 - 0.1, zBack + 0.1, zFront - 0.1],
    moored: true, heading: 0, speed: 0, steer: 0, throttle: 0, phase: 0, engine: null,
    fishing: true, stand: true, seat: { back: zFront - 1.5, height: DECK + 0.4 }, // he stands at the wheel
  };
}

// --- Sailing the fishing boat -----------------------------------------------------------------
// Tied up, she is a solid place to walk about on. Under way she is a vehicle, steered
// from the wheel, and nobody can walk on her until she is tied up again.

const BOAT_TOP_SPEED = 14; // metres per second, about 30 mph

// A spot on the boat (measured from her middle, bow toward +z) as a place on the map.
export function onBoat(f, x, z, y = DECK) {
  const c = Math.cos(f.heading), s = Math.sin(f.heading), at = f.group.position;
  return new THREE.Vector3(at.x + x * c + z * s, y, at.z - x * s + z * c);
}

// Make the boat solid where she lies: put her walls, deck and cabin back in the world
// at her present position. (She is always square to the map when at rest.)
function settle(f) {
  const area = ([x0, x1, z0, z1]) => {
    const a = onBoat(f, x0, z0), b = onBoat(f, x1, z1);
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };
  for (const o of f.solids) Object.assign(o.box, area([o.x - o.w / 2, o.x + o.w / 2, o.z - o.d / 2, o.z + o.d / 2]), { height: o.height });
  Object.assign(f.box, area(f.hullArea));
  Object.assign(f.floor, area(f.floorArea), { height: DECK });
  Object.assign(f.dock, area(f.dockArea));
  Object.assign(f.interior, area(f.cabinArea));
}

// The fishing boat, if he is standing at her wheel (while she is at rest), ready to take it.
export function fishingBoatNear(seaParts, position) {
  const f = seaParts.fishing;
  if (!f.moored || position.y < 0.5) return null;
  const wheel = onBoat(f, f.helm.x, f.helm.z);
  return Math.hypot(position.x - wheel.x, position.z - wheel.z) < 1.5 ? f : null;
}

// Where someone swimming beside the boat would climb aboard, or null if he isn't beside her.
export function climbAboardSpot(seaParts, position) {
  const f = seaParts.fishing, box = f.box;
  if (!f.moored || position.y > 0.4) return null;
  if (position.x < box.minX - 3.5 || position.x > box.maxX + 3.5 || position.z < box.minZ - 3.5 || position.z > box.maxZ + 3.5) return null;
  return onBoat(f, 0, -4.1);
}

// Let go: everything aboard stops being solid so she can move.
export function castOff(seaParts) {
  const f = seaParts.fishing;
  if (!f.moored) return;
  f.moored = false;
  for (const o of f.solids) o.box.height = -Infinity;
  f.floor.height = 0;
  for (const area of [f.dock, f.interior]) area.maxX = area.minX - 1;
}

// He lets go of the wheel. Close to the pier she goes back into her berth. Anywhere
// else she drops anchor on the spot, swinging round to lie square, so he can walk
// about on deck out at sea. Returns where he ends up standing.
export function leaveFishingBoat(seaParts) {
  const f = seaParts.fishing, at = f.group.position;
  f.throttle = 0;
  f.speed = 0;
  if (Math.hypot(at.x - f.berth.x, at.z - f.berth.z) < 16) {
    at.set(f.berth.x, 0, f.berth.z);
    f.heading = 0;
  } else {
    at.y = 0;
    f.heading = Math.round(f.heading / (Math.PI / 2)) * (Math.PI / 2);
  }
  f.group.rotation.set(0, f.heading, 0);
  f.moored = true;
  settle(f);
  return onBoat(f, f.helm.x, f.helm.z - 0.9);
}
// input: { throttle: -1..1 (moves the throttle lever), steer: -1 (right) .. 1 (left), cut: back to idle }.
export function updateFishingBoat(seaParts, time, dt, ridden, input) {
  const f = seaParts.fishing, position = f.group.position, { shoreX, pier } = seaParts;
  if (f.moored) { f.wake.material.opacity = 0; return; }
  if (f === ridden) {
    f.throttle = THREE.MathUtils.clamp(f.throttle + input.throttle * 0.4 * dt, -0.2, 1);
    if (input.cut) f.throttle = 0;
    f.steer += (input.steer - f.steer) * Math.min(1, 2 * dt);
    f.heading += f.steer * 0.55 * THREE.MathUtils.clamp(f.speed / 5, -1, 1) * dt; // a heavy boat turns slowly
  } else {
    f.throttle = 0;
    f.steer *= 1 - Math.min(1, 2 * dt);
  }
  f.speed += (f.throttle * BOAT_TOP_SPEED - f.speed) * Math.min(1, 0.5 * dt);
  position.x += Math.sin(f.heading) * f.speed * dt;
  position.z += Math.cos(f.heading) * f.speed * dt;

  // She needs deep water, stays on the map, and can't go through the pier.
  if (position.x < shoreX + 14) { position.x = shoreX + 14; f.speed *= 1 - Math.min(1, 3 * dt); }
  position.x = Math.min(position.x, shoreX + 420);
  position.z = THREE.MathUtils.clamp(position.z, -1100, 1100);
  if (position.x < pier.to + 2.7 && Math.abs(position.z - pier.z) < 5.5) {
    if (position.x > pier.to - 1) position.x = pier.to + 2.7;
    else position.z = pier.z + (position.z < pier.z ? -5.5 : 5.5);
    f.speed *= 1 - Math.min(1, 3 * dt);
  }

  // Rolling on the swell, heeling a little in turns.
  position.y = swellAt(position.x, position.z) * 0.6 + Math.sin(time * 1.1) * 0.06; // (a big boat rides over the waves more than up and down them)
  f.group.rotation.set(Math.sin(time * 0.9) * 0.015 - Math.max(f.speed, 0) * 0.002, f.heading, Math.sin(time * 1.3) * 0.025 - f.steer * f.speed * 0.006, 'YXZ');
  f.wake.position.set(position.x, WATER + 0.03, position.z);
  f.wake.rotation.y = f.heading;
  f.wake.material.opacity = THREE.MathUtils.clamp((f.speed - 0.8) / 8, 0, 0.8);
  if (f.engine) f.engine.tone.frequency.setTargetAtTime(52 + Math.abs(f.speed) * 4, f.engine.context.currentTime, 0.15); // a slow diesel thud
}
