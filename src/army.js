// Fort Gator: an army air base on the far side of the mainland from Miami Airport, down a road of its own from
// the city. A wire fence all round with a guarded gate, watch towers, barracks, a headquarters with a control tower
// and a turning radar dish, two big arched hangars, an apron and a runway, fuel tanks, jeeps; and the aircraft:
// two fighter jets and a scout plane, all of which can be flown. It is a restricted area.
import * as THREE from 'three';
import { addObstacle } from './world.js';
import { clearings } from './grass.js';
import { block, canvasTexture } from './house.js';
import { label } from './store.js';
import { windowPane, weathered } from './panes.js';
import { wingPair, fin, wheelLeg, makePropPlane, fuselage, navLights } from './airport.js';
import { buildCar } from './cars.js';

export const FORT = { west: 190, east: 470, north: -250, south: -430, gateX: 312 }; // (north is the side nearest the city)
const GROUND = 0.05;
const testBurn = new URLSearchParams(location.search).has('burn'); // ?burn lights every afterburner, for checking how they look
const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

// A fighter jet: a long pointed body, a bubble canopy, swept wings, two leaning tail fins, two engines side by
// side at the back, and missiles under the wings. Its nose is toward +Z.
function makeFighter() {
  const plane = new THREE.Group(), grey = plain(0x7f888c, 0.45, { metalness: 0.35 }), dark = plain(0x4d5559, 0.5, { metalness: 0.3 }), black = plain(0x141618, 0.5);
  const body = fuselage([[8.4, 0.001], [7.6, 0.16], [6.2, 0.42], [4.2, 0.74], [2.0, 0.92], [-1.5, 0.98], [-4.5, 0.94], [-6.6, 0.8], [-6.9, 0.72]], { stripe: '#7f888c', windows: null, base: '#868f93', belly: '#a9b0b3', military: true }); // a panelled, two-grey skin
  body.scale.set(1.3, 0.92, 1);
  body.position.y = 2.0;
  body.castShadow = true;
  plane.add(body);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), plain(0x1c2c3a, 0.06, { metalness: 0.8 }));
  canopy.scale.set(0.82, 0.72, 2.3);
  canopy.position.set(0, 2.72, 3.5);
  plane.add(canopy);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.4, 12).rotateX(Math.PI / 2), dark);                    // the radar nose, a darker grey
  nose.position.set(0, 2.0, 7.75);
  plane.add(nose);
  const wing = wingPair([[0, 2.4], [5.6, -2.4], [5.6, -3.6], [0, -3.4]], 0.14, grey);
  wing.position.set(0, 2.0, 0.2);
  plane.add(wing);
  const tailplane = wingPair([[0, 1.0], [3.0, -0.9], [3.0, -1.7], [0, -1.2]], 0.1, grey);
  tailplane.position.set(0, 2.0, -5.6);
  plane.add(tailplane);
  for (const side of [-1, 1]) {
    const tail = fin([[1.6, 0], [-1.2, 0], [-2.3, 2.6], [-1.3, 2.6]], 0.1, grey);                                 // twin fins, leaning outward
    tail.position.set(side * 0.85, 2.7, -4.6);
    tail.rotation.z = -side * 0.32;
    plane.add(tail);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 3.0), dark);                                     // an air intake down each side
    intake.position.set(side * 1.25, 1.85, 1.6);
    plane.add(intake);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.06), black);
    mouth.position.set(side * 1.25, 1.85, 3.12);
    plane.add(mouth);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.2, 16).rotateX(Math.PI / 2), black);   // the engines
    nozzle.position.set(side * 0.52, 2.0, -7.2);
    plane.add(nozzle);
    for (const out of [2.6, 4.2]) {                                                                              // missiles on rails under the wing
      const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10).rotateX(Math.PI / 2), plain(0xe8e6de, 0.5));
      missile.position.set(side * out, 1.72, -0.4 - out * 0.35);
      plane.add(missile);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 10).rotateX(Math.PI / 2), plain(0xc0281e, 0.5));
      tip.position.set(side * out, 1.72, 1.0 - out * 0.35);
      plane.add(tip);
    }
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), new THREE.MeshBasicMaterial({ map: label('★ 0' + (side > 0 ? 1 : 2), null, '#7f888c', '#c8141e', 256, 96) }));
    mark.position.set(side * 1.29, 2.35, -3.2);
    mark.rotation.y = side * Math.PI / 2;
    plane.add(mark);
  }
  wheelLeg(plane, 0, 5.0, 0.85, 0.22);
  wheelLeg(plane, -1.3, -1.6, 0.85, 0.3);
  wheelLeg(plane, 1.3, -1.6, 0.85, 0.3);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 18, Math.PI), dark);                           // the frame across the canopy, and the rail round its foot
  hoop.position.set(0, 2.66, 4.3); hoop.scale.set(1, 0.9, 1);
  plane.add(hoop);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 1.1, 6).rotateX(Math.PI / 2), black);       // the long probe on the nose
  probe.position.set(0, 2.0, 8.95);
  plane.add(probe);
  for (const side of [-1, 1]) {
    for (const out of [2.6, 4.2]) { const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 1.3), dark); pylon.position.set(side * out, 1.86, -0.5 - out * 0.35); plane.add(pylon); }        // what the missiles hang from
    const petals = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 6, 16), plain(0x5a544c, 0.4, { metalness: 0.8 })); petals.position.set(side * 0.52, 2.0, -7.78); plane.add(petals);     // the rim of each jet pipe
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: 0x1a0f0a })); glow.position.set(side * 0.52, 2.0, -7.7); glow.rotation.y = Math.PI; plane.add(glow);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.9), new THREE.MeshBasicMaterial({ color: 0xd8e68a })); strip.position.set(side * 1.29, 2.2, 5.0); plane.add(strip);       // pale strips for flying in formation at night
  }
  navLights(plane, { left: [5.62, 2.05, -3.0], right: [-5.62, 2.05, -3.0], tail: [0, 2.0, -6.95], top: [0, 2.95, 0.5] });
  plane.traverse((part) => { if (part.isMesh) part.castShadow = true; });
  // The afterburners: a tongue of flame out of each jet pipe, blue-white at its heart and orange round it. It is only
  // there with the engines running, it grows as the throttle is opened, and it never holds quite still.
  const flames = [-1, 1].map((side) => {
    const flame = new THREE.Group(), shape = new THREE.ConeGeometry(1, 1, 16, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2); // (a cone lying on its side, its point trailing behind)
    const glow = (colour, opacity) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const outer = new THREE.Mesh(shape, glow(0xff7a1e, 0.55)), middle = new THREE.Mesh(shape, glow(0xffd070, 0.6)), core = new THREE.Mesh(shape, glow(0x9fd0ff, 0.85));
    outer.scale.set(0.4, 0.4, 1); middle.scale.set(0.27, 0.27, 0.72); core.scale.set(0.15, 0.15, 0.42);
    flame.add(outer, middle, core);
    flame.position.set(side * 0.52, 2.0, -7.75);
    flame.visible = false;
    plane.add(flame);
    return flame;
  });
  return { group: plane, props: [], flames };
}

export function createArmyBase(scene, renderer) {
  const F = FORT, wide = F.east - F.west, deep = F.north - F.south, cx = (F.west + F.east) / 2, cz = (F.north + F.south) / 2;
  const olive = plain(0x5a6442, 0.9, { map: weathered() }), drab = plain(0x4a5238, 0.9), steel = plain(0x9aa0a4, 0.4, { metalness: 0.7 }), dark = plain(0x26282b, 0.7);
  const concrete = plain(0xa6a59c, 0.9), tarmac = plain(0x3d3e40, 0.95), white = new THREE.MeshBasicMaterial({ color: 0xe8e6de }), yellow = new THREE.MeshBasicMaterial({ color: 0xe3b21e });
  const put = (material, w, h, d, x, y, z) => block(scene, material, w, h, d, x, y, z);
  const flat = (material, w, d, x, z, y = GROUND) => { const mesh = put(material, w, 0.02, d, x, y, z); mesh.castShadow = false; return mesh; };
  const solid = (x, z, w, d, height) => addObstacle(x - w / 2, x + w / 2, z - d / 2, z + d / 2, height);

  // --- The ground, and the road down from the city ---
  flat(plain(0x8f8b78, 1), wide, deep, cx, cz, 0.03);
  clearings[33].set(F.west - 1, F.south - 1, F.east + 1, F.north + 1);
  flat(tarmac, 6, -9 - F.north + 0.5, F.gateX, (F.north - 9) / 2, 0.062);
  clearings[34].set(F.gateX - 4, F.north - 1, F.gateX + 4, -8);
  for (let z = -16; z > F.north + 4; z -= 9) flat(yellow, 0.12, 3, F.gateX, z, 0.068);
  flat(tarmac, 6, 96, F.gateX, F.north - 48, 0.056);                                                    // ...and on in through the gate to the apron
  // --- The fence: steel posts, wire mesh, and coils of barbed wire along the top ---
  const mesh = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide, alphaTest: 0.5, map: canvasTexture(64, (ctx, s) => {
    ctx.clearRect(0, 0, s, s); ctx.strokeStyle = '#b4babe'; ctx.lineWidth = 2.5;
    for (let i = -s; i < s * 2; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i + s, 0); ctx.lineTo(i, s); ctx.stroke(); }
  }, 1, 1) });
  const HIGH = 3.2, wire = plain(0xc9ccd0, 0.3, { metalness: 0.8 });
  const run = (x0, z0, x1, z1) => {
    const long = Math.hypot(x1 - x0, z1 - z0), alongX = z0 === z1, panel = new THREE.Mesh(new THREE.PlaneGeometry(long, HIGH), mesh.clone());
    panel.material.map = mesh.map.clone(); panel.material.map.repeat.set(long / 1.2, HIGH / 1.2); panel.material.map.wrapS = panel.material.map.wrapT = THREE.RepeatWrapping; panel.material.map.needsUpdate = true;
    panel.position.set((x0 + x1) / 2, HIGH / 2, (z0 + z1) / 2);
    if (!alongX) panel.rotation.y = Math.PI / 2;
    panel.userData.noSolid = true;
    scene.add(panel);
    for (let d = 0; d <= long + 0.01; d += long / Math.round(long / 6)) put(steel, 0.1, HIGH + 0.4, 0.1, x0 + (x1 - x0) * d / long, (HIGH + 0.4) / 2, z0 + (z1 - z0) * d / long);
    put(wire, alongX ? long : 0.05, 0.05, alongX ? 0.05 : long, (x0 + x1) / 2, HIGH + 0.02, (z0 + z1) / 2).userData.noSolid = true;
    put(wire, alongX ? long : 0.05, 0.05, alongX ? 0.05 : long, (x0 + x1) / 2, HIGH + 0.3, (z0 + z1) / 2).userData.noSolid = true;
    solid((x0 + x1) / 2, (z0 + z1) / 2, alongX ? long : 0.3, alongX ? 0.3 : long, HIGH + 2);
  };
  run(F.west, F.north, F.gateX - 4.5, F.north); run(F.gateX + 4.5, F.north, F.east, F.north);          // the north side, with the gateway in it
  run(F.west, F.south, F.east, F.south); run(F.west, F.south, F.west, F.north); run(F.east, F.south, F.east, F.north);
  // --- The gate: a guard hut, a barrier standing open, sandbags, and the sign ---
  put(olive, 3, 2.6, 3, F.gateX + 7, 1.3, F.north - 2.4); put(drab, 3.4, 0.2, 3.4, F.gateX + 7, 2.7, F.north - 2.4);
  put(windowPane(), 0.06, 0.9, 1.6, F.gateX + 5.48, 1.6, F.north - 2.4);
  solid(F.gateX + 7, F.north - 2.4, 3, 3, 3);
  put(steel, 0.2, 1.1, 0.2, F.gateX + 4.1, 0.55, F.north - 1);
  { const arm = put(new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTexture(64, (ctx, s) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#c0281e' : '#f2f0e8'; ctx.fillRect(i * 8, 0, 8, s); } }, 3, 1) }), 7.4, 0.12, 0.12, F.gateX + 1.5, 3.3, F.north - 1); arm.rotation.z = 0.95; arm.userData.noSolid = true; } // the barrier, raised
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) for (let n = 0; n < 5 - row; n++) { const bag = put(plain(0x9a8e6a, 1), 0.7, 0.26, 0.42, F.gateX + side * (5.2 + n * 0.72 + row * 0.36) - (side > 0 ? 0 : 0), 0.13 + row * 0.26, F.north + 2.2); bag.userData.noSolid = true; }
  for (const side of [-1, 1]) solid(F.gateX + side * 6.8, F.north + 2.2, 3.8, 0.5, 0.9);
  put(new THREE.MeshBasicMaterial({ map: label('ВОЕННАЯ БАЗА', 'RUSSIAN AIR BASE · RESTRICTED AREA · KEEP OUT', '#8a1a1a', '#f7d24a', 1024, 224) }), 9, 1.9, 0.14, F.gateX - 11, 2.4, F.north + 0.4);
  for (const end of [-4, 4]) put(steel, 0.16, 3.4, 0.16, F.gateX - 11 + end, 1.7, F.north + 0.4);
  // --- Watch towers, at two corners ---
  for (const [tx, tz] of [[F.west + 8, F.north - 8], [F.east - 8, F.south + 8]]) {
    for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) put(steel, 0.18, 8, 0.18, tx + lx, 4, tz + lz);
    put(drab, 3.4, 0.2, 3.4, tx, 8.1, tz); put(drab, 3.4, 1.0, 0.1, tx, 8.7, tz - 1.65); put(drab, 3.4, 1.0, 0.1, tx, 8.7, tz + 1.65); put(drab, 0.1, 1.0, 3.4, tx - 1.65, 8.7, tz); put(drab, 0.1, 1.0, 3.4, tx + 1.65, 8.7, tz);
    put(drab, 3.9, 0.16, 3.9, tx, 10.9, tz).userData.noSolid = true;
    for (const [lx, lz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) put(steel, 0.1, 2.7, 0.1, tx + lx, 9.55, tz + lz).userData.noSolid = true;
    put(new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0.5, 0.5, 0.3, tx, 9.4, tz + (tz > cz ? -1.7 : 1.7)).userData.noSolid = true; // a searchlight
    solid(tx, tz, 3, 3, 8);
  }
  // --- Three barracks huts in a row ---
  for (let n = 0; n < 3; n++) {
    const bx = F.west + 34, bz = F.north - 26 - n * 18;
    put(olive, 26, 3.2, 8, bx, 1.6, bz);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 26.6, 3).rotateZ(Math.PI / 2), drab);                    // a low pitched roof
    roof.scale.y = 0.42; roof.rotation.x = Math.PI / 6 * 0; roof.position.set(bx, 3.2 + 0.95, bz); roof.rotation.x = -Math.PI / 2; roof.castShadow = true; roof.userData.noSolid = true;
    scene.add(roof);
    for (let w = -10; w <= 10; w += 5) { put(windowPane(), 1.3, 1.0, 0.08, bx + w, 1.8, bz + 4.02); put(windowPane(), 1.3, 1.0, 0.08, bx + w, 1.8, bz - 4.02); }
    put(dark, 1.1, 2.1, 0.08, bx + 12.4, 1.05, bz + 4.03);
    put(new THREE.MeshBasicMaterial({ map: label('КАЗАРМА ' + 'АБВ'[n], null, '#8a1a1a', '#f7d24a', 256, 64) }), 2.6, 0.5, 0.06, bx + 12.4, 2.6, bz + 4.04);
    solid(bx, bz, 26, 8, 5);
  }
  // --- Headquarters and the control tower, with the radar turning on top ---
  const hx = F.west + 96, hz = F.north - 30;
  put(olive, 18, 5.2, 11, hx, 2.6, hz); put(drab, 18.6, 0.3, 11.6, hx, 5.35, hz);
  for (let w = -6; w <= 6; w += 4) for (const level of [1.6, 3.9]) put(windowPane(), 1.6, 1.1, 0.08, hx + w, level, hz + 5.52);
  put(dark, 1.6, 2.3, 0.08, hx, 1.15, hz + 5.53);
  put(new THREE.MeshBasicMaterial({ map: label('ШТАБ', 'HEADQUARTERS · 1st RED AIR WING', '#8a1a1a', '#f7d24a', 512, 128) }), 5, 1.1, 0.08, hx, 4.6, hz + 5.56);
  solid(hx, hz, 18, 11, 7);
  put(concrete, 5, 15, 5, hx + 13, 7.5, hz); solid(hx + 13, hz, 5, 5, 16);
  put(windowPane(), 6.6, 2.4, 6.6, hx + 13, 16.2, hz).userData.noSolid = true;
  put(drab, 7.2, 0.3, 7.2, hx + 13, 17.55, hz).userData.noSolid = true; put(drab, 7.2, 0.3, 7.2, hx + 13, 14.9, hz).userData.noSolid = true;
  const radar = new THREE.Group();
  { const dish = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 8, 0, Math.PI * 2, 0, 0.9), plain(0xd0d4d8, 0.4, { metalness: 0.5, side: THREE.DoubleSide })); dish.rotation.x = Math.PI / 2 + 0.25; dish.position.set(0, 1.5, -1.7); radar.add(dish);
    radar.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 8), steel)); radar.children[1].position.y = 0.8; }
  radar.position.set(hx + 13, 17.7, hz);
  scene.add(radar);
  // --- Two hangars: arched roofs of corrugated iron, open at the front, toward the apron ---
  const iron = new THREE.MeshStandardMaterial({ color: 0x8a917c, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide, map: canvasTexture(64, (ctx, s) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#c4c4c4'; ctx.fillRect(0, i * 8, s, 8); } }, 1, 10) });
  const hangars = [F.east - 110, F.east - 52].map((gx, n) => {
    const gz = F.north - 72, R = 15, LONG = 28;
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LONG, 28, 1, true, 0, Math.PI), iron);
    arch.rotation.set(Math.PI / 2, 0, Math.PI / 2);                                                                             // lying down, its open side on the ground
    arch.scale.z = 0.72;                                                                                                        // (lower than it is wide)
    arch.position.set(gx, 0, gz);
    arch.castShadow = true; arch.userData.noSolid = true;
    scene.add(arch);
    const back = new THREE.Mesh(new THREE.CircleGeometry(R, 28, 0, Math.PI), iron);
    back.scale.y = 0.72; back.position.set(gx, 0, gz + LONG / 2); back.userData.noSolid = true;
    scene.add(back);
    flat(concrete, R * 2 - 1, LONG, gx, gz, 0.045);
    put(new THREE.MeshBasicMaterial({ map: label('АНГАР ' + (n + 1), null, '#8a1a1a', '#f7d24a', 256, 96) }), 4, 1.2, 0.1, gx, R * 0.72 + 0.9, gz - LONG / 2).userData.noSolid = true;
    for (const side of [-1, 1]) { solid(gx + side * (R - 0.6), gz, 1.4, LONG, 6); for (let lamp = -1; lamp <= 1; lamp++) put(new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.3, 0.12, 1.6, gx + side * 6, R * 0.72 - 1.7, gz + lamp * 8).userData.noSolid = true; }
    solid(gx, gz + LONG / 2, R * 2, 0.6, 12);
    for (const [ox, oz] of [[-9, 9], [9.5, 10], [-10, 2]]) { put(plain(0x6b5a3a, 0.9), 1.4, 1.1, 1.4, gx + ox, 0.55, gz + oz); solid(gx + ox, gz + oz, 1.4, 1.4, 1.2); }   // crates of spares
    return { x: gx, z: gz - LONG / 2 };
  });
  // --- The apron and the runway ---
  const apronZ = F.north - 104, runwayZ = F.south + 26;
  flat(tarmac, 170, 34, F.east - 92, apronZ, 0.05);
  flat(tarmac, wide - 16, 26, cx, runwayZ, 0.05);
  for (let x = F.west + 20; x < F.east - 20; x += 14) flat(white, 7, 0.4, x, runwayZ, 0.064);
  for (const end of [F.west + 12, F.east - 12]) for (let bar = -4; bar <= 4; bar++) flat(white, 5, 1.1, end, runwayZ + bar * 2.6, 0.064);
  for (const side of [-1, 1]) flat(white, wide - 16, 0.3, cx, runwayZ + side * 12.4, 0.064);
  flat(yellow, 0.3, 52, F.east - 92, (apronZ + runwayZ) / 2 - 4, 0.064);                                                         // the taxi line from the apron
  // --- A helicopter pad, fuel tanks, and a flag ---
  { const pad = new THREE.Mesh(new THREE.CircleGeometry(9, 32), tarmac); pad.rotation.x = -Math.PI / 2; pad.position.set(F.west + 60, 0.052, F.north - 116); scene.add(pad);
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.0, 40), white); ring.rotation.x = -Math.PI / 2; ring.position.set(F.west + 60, 0.066, F.north - 116); scene.add(ring);
    flat(white, 0.7, 6, F.west + 57.6, F.north - 116, 0.066); flat(white, 0.7, 6, F.west + 62.4, F.north - 116, 0.066); flat(white, 5, 0.7, F.west + 60, F.north - 116, 0.066); }
  for (let n = 0; n < 3; n++) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 22), plain(0xe8e6de, 0.5, { map: weathered() }));
    tank.position.set(F.east - 16, 2.5, F.north - 20 - n * 9); tank.castShadow = true; scene.add(tank);
    put(new THREE.MeshBasicMaterial({ map: label('FUEL', 'NO SMOKING', '#c0281e', '#ffffff', 256, 128) }), 0.06, 1.0, 2.0, F.east - 19.25, 2.6, F.north - 20 - n * 9);
    solid(F.east - 16, F.north - 20 - n * 9, 6.4, 6.4, 5.5);
  }
  put(steel, 0.14, 11, 0.14, hx - 13, 5.5, hz + 9); solid(hx - 13, hz + 9, 0.4, 0.4, 11);
  { const flag = put(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, map: canvasTexture(128, (ctx, s) => { // the red flag, with the hammer and sickle and a star in gold in the corner by the pole
      const k = s / 128;
      ctx.fillStyle = '#c4161c'; ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = ctx.fillStyle = '#f7c81e'; ctx.lineCap = 'round';
      ctx.lineWidth = 7 * k; ctx.beginPath(); ctx.arc(36 * k, 52 * k, 20 * k, -0.5 * Math.PI, 0.75 * Math.PI); ctx.stroke();
      ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(22 * k, 66 * k); ctx.lineTo(14 * k, 74 * k); ctx.stroke();
      ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(54 * k, 74 * k); ctx.lineTo(26 * k, 42 * k); ctx.stroke();
      ctx.save(); ctx.translate(25 * k, 41 * k); ctx.rotate(-0.72); ctx.fillRect(-10 * k, -5 * k, 20 * k, 9 * k); ctx.restore();
      ctx.lineWidth = 2 * k; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 4 : 10) * k; ctx.lineTo(36 * k + Math.cos(a) * r, 18 * k + Math.sin(a) * r); } ctx.closePath(); ctx.stroke();
    }, 1, 1) }), 3.2, 1.9, 0.04, hx - 11.3, 9.9, hz + 9); flag.userData.noSolid = true; }

  // --- The aircraft: two fighters on the apron in front of their hangars, and a scout plane beside them ---
  const flights = [
    [makeFighter(), 'fighter jet', hangars[0].x, apronZ + 6, { top: 190, takeoff: 62, turn: 0.95, climb: 0.42 }],
    [makeFighter(), 'fighter jet', hangars[1].x, apronZ + 6, { top: 190, takeoff: 62, turn: 0.95, climb: 0.42 }],
    [makeFighter(), 'fighter jet', F.east - 150, apronZ + 6, { top: 190, takeoff: 62, turn: 0.95, climb: 0.42 }],                   // (a third fighter, where the scout plane used to stand)
  ];
  const planes = flights.map(([model, name, x, z, flight]) => {
    model.group.rotation.order = 'YXZ';
    model.group.position.set(x, 0.07, z);
    model.group.rotation.y = Math.PI;                                                                                           // facing the runway
    scene.add(model.group);
    return { ...model, ...flight, name, plane: true, own: true, army: true, reach: 5.5, camFar: name === 'fighter jet' ? 6.2 : undefined, home: new THREE.Vector3(x, 0.07, z), homeHeading: Math.PI, heading: Math.PI, speed: 0, steer: 0, throttle: 0, vy: 0, pitch: 0, roll: 0, engine: null, spinners: [], steerers: [] };
  });
  // --- Two jeeps, parked by headquarters ---
  const jeeps = [[hx - 6, hz + 9.5, Math.PI / 2], [hx + 3, hz + 9.5, Math.PI / 2]].map(([x, z, heading]) => {
    const jeep = Object.assign(buildCar(renderer, 'jeep', 0x4f5a36), { name: 'army jeep', heading, army: true });
    jeep.group.position.set(x, 0, z);
    jeep.group.rotation.y = heading;
    scene.add(jeep.group);
    return jeep;
  });
  // The soldiers: two on the gate, one outside headquarters, one by each hangar.
  const say = ['Nyet. This is a restricted area. Turn round.', 'Authorised personnel only, tovarishch.', 'Move along. Nothing to see here.', 'You are a long way from where you should be.'];
  // --- The checkpoint, half-way down the road: concrete blocks to slow a car to a crawl, a sign, and three soldiers ---
  const CZ = -150;
  for (const [bx, bz] of [[F.gateX - 1.7, CZ + 3], [F.gateX + 1.7, CZ - 5]]) { put(concrete, 2.8, 0.85, 0.6, bx, 0.43, bz); for (let stripe = -1; stripe <= 1; stripe++) put(yellow, 0.5, 0.86, 0.62, bx + stripe * 0.95, 0.43, bz); solid(bx, bz, 2.8, 0.6, 1.1); } // (set left and right, so that you have to weave through)
  put(new THREE.MeshBasicMaterial({ map: label('СТОЙ! · CHECKPOINT', 'STOP · NO ENTRY · ARMED GUARDS', '#c0281e', '#ffffff', 1024, 224) }), 5.2, 1.1, 0.1, F.gateX - 6.2, 2.5, CZ + 6);
  for (const end of [-2.3, 2.3]) put(steel, 0.12, 3.1, 0.12, F.gateX - 6.2 + end, 1.55, CZ + 6);
  for (let row = 0; row < 3; row++) for (let n = 0; n < 4 - row; n++) put(plain(0x9a8e6a, 1), 0.7, 0.26, 0.42, F.gateX + 5 + n * 0.72 + row * 0.36, 0.13 + row * 0.26, CZ + 1).userData.noSolid = true;
  solid(F.gateX + 6.1, CZ + 1, 3.0, 0.5, 0.9);
  const soldiers = [[F.gateX - 4.2, CZ + 2, 0, 'check'], [F.gateX + 4.4, CZ - 1, 0, 'check'], [F.gateX - 4.0, CZ - 6, 0, 'check'], [F.gateX - 3.4, F.north - 1.5, 0], [F.gateX + 4.6, F.north - 3.2, 0], [hx + 2.4, hz + 6.6, 0], [hangars[0].x - 11, hangars[0].z - 3, Math.PI], [hangars[1].x + 11, hangars[1].z - 3, Math.PI]]
    .map(([x, z, facing], n) => ({ x, z, facing, special: true, rifle: true, dye: 'army', name: ['Private Volkov', 'Corporal Petrov', 'Private Sokolov', 'Private Orlov', 'Corporal Kozlov', 'Sergeant Morozov', 'Airman Lebedev', 'Airman Zaitsev'][n], say: say[n % say.length], check: n < 3 }));
  return { planes, jeeps, soldiers, checkpointZ: CZ, update: (dt) => {
    radar.rotation.y += dt * 0.9;
    const now = performance.now() / 1000;
    for (const plane of planes) {
      if (!plane.flames) continue;
      const power = testBurn ? 1 : plane.engine ? Math.max(0, plane.throttle) : 0;                                                    // (no flame from a parked plane)
      plane.burn = (plane.burn || 0) + (power - (plane.burn || 0)) * Math.min(1, 3 * dt);
      plane.flames.forEach((flame, n) => {
        flame.visible = plane.burn > 0.04;
        const flicker = 1 + Math.sin(now * 37 + n * 2) * 0.07 + Math.sin(now * 61 + n) * 0.05;
        flame.scale.set(0.8 + plane.burn * 0.35 + (flicker - 1) * 0.6, 0.8 + plane.burn * 0.35 + (flicker - 1) * 0.6, (0.6 + plane.burn * 4.6) * flicker);
      });
    }
  } };
}
