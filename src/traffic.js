// Traffic on the main road. A handful of cars drive both ways, keeping to the
// right. They are only ever near the player: one that falls far behind is taken
// away and brought back somewhere ahead, out of sight. They slow down and stop
// for people, parked cars and each other, and hoot if they are held up.
import * as THREE from 'three';
import { buildCar, seatPeople } from './cars.js';
import { label } from './store.js';

const LANES = { 1: -3.0, [-1]: -6.0 };            // heading +X keeps to the far lane, heading -X to the near one
const ROAD_FROM = -330, ROAD_TO = 915;            // the stretch of road they use
const KINDS = [['saloon', 'grey saloon', 0x8f9396], ['saloon', 'red saloon', 0xa8281e], ['taxi', 'taxi', 0xf2c21e], ['jeep', 'green 4x4', 0x2f5a3a], ['saloon', 'black saloon', 0x1b1c1e],
  ['muscle', 'blue muscle car', 0x2456c9], ['saloon', 'silver saloon', 0xc9ccd0], ['sports', 'white sports car', 0xf2f0ea], ['taxi', 'taxi', 0xf2c21e], ['jeep', 'white 4x4', 0xeeeeea], ['convertible', 'yellow convertible', 0xffd21a], ['convertible', 'blue convertible', 0x2a7fd0]];

// --- Junctions, traffic lights and signs -------------------------------------------------------------------
// Two junctions (Brew St, and the airport road) and two pedestrian crossings, each with lights. A light is green
// for fifteen seconds, amber for three, and red for twelve. Everything that drives itself stops at a red one.
const SIGNALS = [{ x: 624, half: 8, offset: 0 }, { x: 416, half: 8, offset: 11 }, { x: 300, half: 4, offset: 5, crossing: true }, { x: 760, half: 4, offset: 19, crossing: true }];
const CYCLE = 30;
let signalClock = 0;
const lightOf = (signal) => { const t = (signalClock + signal.offset) % CYCLE; return t < 15 ? 'green' : t < 18 ? 'amber' : 'red'; };
// How far ahead the stop line is that something at x, going this way, has to stop at (Infinity: nothing to stop for).
export function stopAhead(x, dir, speed = 8) {
  let room = Infinity;
  for (const signal of SIGNALS) {
    const along = (signal.x - dir * signal.half - x) * dir;
    if (along < -1 || along > 70) continue;
    const light = lightOf(signal);
    if (light === 'green' || (light === 'amber' && along < speed * 0.9)) continue; // (too close to stop on amber: it goes through)
    room = Math.min(room, Math.max(0, along));
  }
  return room;
}
// Did something that went from wasX to x along the main road just cross a stop line while its light was red?
export function ranRed(wasX, x, z) {
  if (z > -1.2 || z < -7.8 || wasX === x) return false;
  const dir = x > wasX ? 1 : -1;
  return SIGNALS.some((signal) => { const line = signal.x - dir * signal.half; return (wasX - line) * dir < 0 && (x - line) * dir >= 0 && lightOf(signal) === 'red'; });
}
function createSignals(scene) {
  const flat = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const steel = flat(0x3a3f44, 0.5, { metalness: 0.5 }), housing = flat(0x16181a, 0.7), white = flat(0xe8e6de, 0.8);
  const box = (material, w, h, d, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = true; scene.add(mesh); return mesh; };
  const paint = (w, d, x, z) => { box(white, w, 0.012, d, x, 0.091, z).castShadow = false; };
  for (const signal of SIGNALS) {
    signal.lamps = [];
    for (const dir of [1, -1]) {
      const line = signal.x - dir * signal.half, kerb = dir > 0 ? -1.3 : -7.65, lane = LANES[dir];
      paint(0.4, 2.9, line + dir * 0.3, lane);                                                   // the stop line
      // A post on the kerb with an arm out over the lane, and the lights hanging from it facing the cars.
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.4, 10), steel);
      post.position.set(line, 2.7, kerb);
      post.castShadow = true;
      scene.add(post);
      box(steel, 0.1, 0.1, Math.abs(lane - kerb) + 0.3, line, 5.3, (lane + kerb) / 2);
      for (const [hy, hz] of [[4.75, lane], [2.9, kerb]]) {                                      // one over the road, and a second lower down on the post
        box(housing, 0.26, 0.98, 0.34, line, hy, hz);
        ['red', 'amber', 'green'].forEach((colour, n) => {
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 14), new THREE.MeshBasicMaterial({ color: 0x111111 }));
          lamp.rotation.z = Math.PI / 2;
          lamp.position.set(line - dir * 0.14, hy + 0.3 - n * 0.3, hz);
          scene.add(lamp);
          signal.lamps.push({ lamp, colour });
          box(housing, 0.16, 0.03, 0.26, line - dir * 0.2, hy + 0.42 - n * 0.3, hz);            // a hood over each lamp
        });
      }
    }
    // Zebra crossings: one in the middle of a pedestrian crossing, one on each side of a junction.
    for (const cx of signal.crossing ? [signal.x] : [signal.x - signal.half + 2.6, signal.x + signal.half - 2.6]) for (let z = -7.2; z < -1.7; z += 0.9) paint(2.6, 0.45, cx, z);
  }
  // Signs along the road, on the right-hand kerb for the traffic they face.
  const sign = (x, dir, picture, wide, tall, high = 2.5) => {
    const z = dir > 0 ? -1.3 : -7.65, turn = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, high + tall / 2, 8), steel);
    pole.position.set(x, (high + tall / 2) / 2, z);
    scene.add(pole);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: picture, transparent: true, alphaTest: 0.5 }));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: picture, color: 0x4a4e52, transparent: true, alphaTest: 0.5 }));
    face.position.set(x - dir * 0.045, high, z); face.rotation.y = turn;
    back.position.set(x - dir * 0.04, high, z); back.rotation.y = turn + Math.PI;
    scene.add(face, back);
  };
  const drawn = (w, h, draw) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d'), w, h); const picture = new THREE.CanvasTexture(canvas); picture.colorSpace = THREE.SRGBColorSpace; return picture; };
  const words = (ink, lines, size, x, y, gap, colour) => { ink.fillStyle = colour; ink.textAlign = 'center'; ink.textBaseline = 'middle'; lines.forEach((line, n) => { ink.font = `bold ${Array.isArray(size) ? size[n] : size}px Arial, sans-serif`; ink.fillText(line, x, y + n * gap); }); };
  const limit = drawn(128, 160, (ink, w, h) => { ink.fillStyle = '#f4f4f0'; ink.fillRect(0, 0, w, h); ink.strokeStyle = '#16181c'; ink.lineWidth = 6; ink.strokeRect(6, 6, w - 12, h - 12); words(ink, ['SPEED', 'LIMIT', '30'], [26, 26, 64], w / 2, 34, 30, '#16181c'); ink.font = 'bold 64px Arial'; });
  const diamond = (lines) => drawn(160, 160, (ink, w) => { ink.translate(w / 2, w / 2); ink.rotate(Math.PI / 4); ink.fillStyle = '#f2c21e'; ink.fillRect(-54, -54, 108, 108); ink.strokeStyle = '#16181c'; ink.lineWidth = 5; ink.strokeRect(-48, -48, 96, 96); ink.rotate(-Math.PI / 4); words(ink, lines, 22, 0, -(lines.length - 1) * 12, 24, '#16181c'); });
  const stop = drawn(160, 160, (ink, w) => { ink.fillStyle = '#c41f1f'; ink.beginPath(); for (let k = 0; k < 8; k++) ink.lineTo(w / 2 + Math.cos(Math.PI / 8 + k * Math.PI / 4) * 78, w / 2 + Math.sin(Math.PI / 8 + k * Math.PI / 4) * 78); ink.fill(); ink.strokeStyle = '#fff'; ink.lineWidth = 6; ink.beginPath(); for (let k = 0; k <= 8; k++) ink.lineTo(w / 2 + Math.cos(Math.PI / 8 + k * Math.PI / 4) * 68, w / 2 + Math.sin(Math.PI / 8 + k * Math.PI / 4) * 68); ink.stroke(); words(ink, ['STOP'], 48, w / 2, w / 2 + 2, 0, '#fff'); });
  for (const x of [-250, 60, 200, 470, 700]) sign(x, 1, limit, 0.6, 0.75);
  for (const x of [880, 690, 520, 330, 120, -150]) sign(x, -1, limit, 0.6, 0.75);
  const lightsAhead = diamond(['SIGNAL', 'AHEAD']), people = diamond(['PED', 'XING']);
  for (const signal of SIGNALS) for (const dir of [1, -1]) sign(signal.x - dir * (signal.half + 32), dir, signal.crossing ? people : lightsAhead, 0.95, 0.95, 2.6);
  sign(398, 1, label('AIRPORT', 'NEXT LEFT', '#1a6a3a', '#ffffff', 256, 128), 1.5, 0.75, 2.9);
  sign(434, -1, label('AIRPORT', 'NEXT RIGHT', '#1a6a3a', '#ffffff', 256, 128), 1.5, 0.75, 2.9);
  // Stop signs where Brew St comes out onto the main road from each side.
  for (const [x, z, turn] of [[627.6, -9.4, Math.PI], [620.4, 0.4, 0]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8), steel);
    pole.position.set(x, 1.45, z);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: stop, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    face.position.set(x, 2.5, z + (turn ? -0.045 : 0.045)); face.rotation.y = turn;
    scene.add(pole, face);
  }
}
const LAMP = { red: [0xff2a1a, 0x3a0a08], amber: [0xffb01a, 0x3a2a08], green: [0x2aff5a, 0x083a14] };
function updateSignals(dt) {
  signalClock += dt;
  for (const signal of SIGNALS) { const now = lightOf(signal); for (const { lamp, colour } of signal.lamps || []) lamp.material.color.setHex(LAMP[colour][colour === now ? 0 : 1]); }
}

export function createTraffic(scene, renderer, count = 10) {
  createSignals(scene);
  const traffic = [];
  let made = 0;
  // One more car for the pool (also used to replace one the player has stolen).
  traffic.add = () => {
    const [style, name, colour] = KINDS[made++ % KINDS.length];
    const car = Object.assign(buildCar(renderer, style, colour), { name, active: false, retry: Math.random() * 3, dir: 1, wait: 0, stun: 0, cruise: 10, traffic: true });
    seatPeople(car, Math.random() < 0.5 ? 2 : 1); // somebody at the wheel, and half the time a passenger too
    car.group.visible = false;
    scene.add(car.group);
    traffic.push(car);
    return car;
  };
  for (let i = 0; i < count; i++) traffic.add();
  return traffic;
}

// view: where the player is and which way the camera looks { x, z, cx, cz, fx, fz }.
// blockers: things in the road to stop for: [{ x, z, r }].
// onHoot(car): called when a held-up driver sounds the horn.
export function updateTraffic(traffic, dt, view, blockers, onHoot) {
  updateSignals(dt);
  const nearRoad = Math.abs(view.z + 4.5) < 130;
  for (const car of traffic) {
    const position = car.group.position;
    if (!car.active) {
      // Waiting to be put on the road: somewhere 100 m or more off, behind the camera or a speck ahead.
      car.retry -= dt;
      if (car.retry > 0 || !nearRoad) continue;
      car.retry = 0.8 + Math.random() * 1.5;
      const dir = Math.random() < 0.5 ? 1 : -1, x = view.x + (Math.random() < 0.5 ? -1 : 1) * (105 + Math.random() * 35);
      if (x < ROAD_FROM || x > ROAD_TO) continue;
      if (traffic.some((other) => other.active && other.dir === dir && Math.abs(other.group.position.x - x) < 16)) continue;
      const dx = x - view.cx, dz = LANES[dir] - view.cz, distance = Math.hypot(dx, dz);
      if ((dx * view.fx + dz * view.fz) / distance > 0.25 && distance < 118) continue; // he would see it appear
      Object.assign(car, { active: true, dir, speed: 9, cruise: 9 + Math.random() * 4, wait: 0, stun: 0 });
      position.set(x, 0, LANES[dir]);
      car.group.rotation.set(0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      car.group.visible = true;
      continue;
    }
    // Left far behind, or at the end of the road: off it goes.
    if (Math.abs(position.x - view.x) > 160 || position.x < ROAD_FROM - 5 || position.x > ROAD_TO + 5) {
      car.active = false;
      car.group.visible = false;
      car.retry = 1 + Math.random() * 2;
      continue;
    }
    // How much clear road is ahead in this lane?
    let gap = 60;
    const ahead = (x, z, radius) => {
      const along = (x - position.x) * car.dir;
      if (along > 0.5 && along < gap + radius && Math.abs(z - position.z) < 1.25 + radius) gap = Math.max(0, along - radius);
    };
    for (const blocker of blockers) ahead(blocker.x, blocker.z, blocker.r);
    for (const other of traffic) if (other !== car && other.active && other.dir === car.dir) ahead(other.group.position.x, other.group.position.z, 2.3);
    // A red light (or an amber one it has time to stop for): it pulls up at the stop line.
    const line = stopAhead(position.x + car.dir * 2.3, car.dir, car.speed), atLight = line < gap - 4.5;
    if (atLight) gap = line + 4.5;
    car.stun = Math.max(0, car.stun - dt);
    const want = car.stun > 0 ? 0 : gap < 4.5 ? 0 : Math.min(car.cruise, (gap - 4.5) * 1.1);
    car.tailPaint?.color.setHex(want < car.speed - 0.4 || car.speed < 0.3 ? 0xff3a2a : 0x8a1410); // brake lights
    car.speed += Math.max(-16 * dt, Math.min(4.5 * dt, want - car.speed));
    car.speed = Math.max(0, car.speed);
    position.x += car.dir * car.speed * dt;
    for (const wheel of car.spinners) wheel.rotation.x += car.speed * dt / 0.34;
    // Held up for a while: the horn.
    car.wait = car.speed < 0.5 && car.stun <= 0 && !atLight ? car.wait + dt : 0; // (nobody hoots at a red light)
    if (car.wait > 2.2) { car.wait = -2.5 - Math.random() * 3; onHoot?.(car); }
  }
}

// --- Jamaica's road ---------------------------------------------------------------------------------------
// Cars and motorbikes drive back and forth along the island's one road, from Kingston out to the
// airstrip, keeping to the right and turning round at each end. They stop for anybody in the way.

// A motorbike with its rider. Faces +Z.
function buildBike(colour) {
  const group = new THREE.Group();
  const mat = (color, roughness = 0.5, metalness = 0.3) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const paint = mat(colour, 0.35), black = mat(0x151617, 0.8, 0), chrome = mat(0xc9ccd0, 0.2, 0.9), skin = mat(0x6a4630, 0.8, 0), cloth = mat(0xf2f0e6, 0.9, 0), jeans = mat(0x2f4a6a, 0.9, 0);
  const part = (geometry, material, x, y, z, rx = 0, rz = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz); mesh.castShadow = true; group.add(mesh); return mesh; };
  const spinners = [0.68, -0.62].map((z) => {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.31, z);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 18), black);
    tyre.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), chrome);
    hub.rotation.z = Math.PI / 2;
    wheel.add(tyre, hub);
    group.add(wheel);
    return wheel;
  });
  part(new THREE.BoxGeometry(0.16, 0.2, 0.75), black, 0, 0.5, 0.02);                      // engine and frame
  part(new THREE.BoxGeometry(0.24, 0.2, 0.42), paint, 0, 0.76, 0.2);                      // tank
  part(new THREE.BoxGeometry(0.22, 0.09, 0.55), black, 0, 0.74, -0.3);                    // seat
  part(new THREE.BoxGeometry(0.2, 0.06, 0.3), paint, 0, 0.62, -0.62, 0.2);                // rear mudguard
  part(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), chrome, 0, 0.6, 0.62, -0.42);    // front forks
  part(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), chrome, 0, 0.95, 0.5, 0, Math.PI / 2); // handlebars
  part(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 0.84, 0.66); // headlamp
  part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), chrome, 0.12, 0.38, -0.4, Math.PI / 2); // exhaust
  return { group, spinners, wheel: 0.31 };
}

export function createIslandTraffic(scene, renderer, path) {
  const legs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1], length = Math.hypot(x1 - x0, z1 - z0);
    legs.push({ x0, z0, dx: (x1 - x0) / length, dz: (z1 - z0) / length, from: total, length });
    total += length;
  }
  const MAKES = [['saloon', 0xf2c230], ['bike', 0xd9281e], ['jeep', 0x2fa85a], ['bike', 0x111111], ['taxi', 0xf2f0e6], ['bike', 0x3fa0e0], ['saloon', 0xa8281e], ['convertible', 0xff8a1e]];
  const make = ([style, colour], i) => {
    const made = style === 'bike' ? buildBike(colour) : buildCar(renderer, style, colour);
    if (style !== 'bike') seatPeople(made, Math.random() < 0.5 ? 2 : 1);
    made.group.visible = false;
    scene.add(made.group);
    return { ...made, style, colour, bike: style === 'bike', s: (i + 0.5) / MAKES.length * total, dir: i % 2 ? 1 : -1, speed: 0, cruise: style === 'bike' ? 13 : 9 + (i % 3), heading: 0 };
  };
  const list = MAKES.map(make);
  let made = MAKES.length;
  // When one is stolen, another just like it drives in from whichever end of the road is further from (x, z).
  list.add = (like, x, z) => {
    const one = make([like.style, like.colour], made++), last = legs[legs.length - 1];
    const fromStart = Math.hypot(legs[0].x0 - x, legs[0].z0 - z) > Math.hypot(last.x0 + last.dx * last.length - x, last.z0 + last.dz * last.length - z);
    Object.assign(one, { s: fromStart ? 4 : total - 4, dir: fromStart ? 1 : -1 });
    list.push(one);
    return one;
  };
  return Object.assign(list, { legs, total });
}

// blockers: people in the road to stop for: [{ x, z }]. active: only worked out while the player is on or near Jamaica.
export function updateIslandTraffic(list, dt, blockers, active) {
  for (const one of list) {
    one.group.visible = active;
    if (!active) continue;
    const leg = list.legs.findLast((part) => one.s >= part.from) || list.legs[0];
    const along = Math.min(leg.length, one.s - leg.from), dx = leg.dx * one.dir, dz = leg.dz * one.dir;
    const x = leg.x0 + leg.dx * along - dz * 1.7, z = leg.z0 + leg.dz * along + dx * 1.7; // keeping to the right
    // Anything ahead in this lane?
    let gap = 40;
    for (const blocker of blockers) {
      const bx = blocker.x - x, bz = blocker.z - z, ahead = bx * dx + bz * dz;
      if (ahead > 0.3 && ahead < Math.min(gap, 11) && Math.abs(bx * dz - bz * dx) < 1.5) gap = ahead; // (they only see what is close: step out late and they cannot stop)
    }
    for (const other of list) if (other !== one && other.dir === one.dir) { const ahead = (other.s - one.s) * one.dir; if (ahead > 0 && ahead < gap) gap = ahead - 2.5; }
    const nearCorner = Math.min(along, leg.length - along) < 7 ? 0.5 : 1;        // slow for the bends
    one.stun = Math.max(0, (one.stun || 0) - dt);                                  // (stopped for a moment after hitting somebody)
    const want = gap < 4.5 || one.stun > 0 ? 0 : Math.min(one.cruise * nearCorner, (gap - 4.5) * 1.2);
    one.speed = Math.max(0, one.speed + Math.max(-18 * dt, Math.min(5 * dt, want - one.speed)));
    one.s += one.dir * one.speed * dt;
    if (one.s >= list.total - 3 || one.s <= 3) { one.dir = -one.dir; one.s = Math.min(list.total - 3.01, Math.max(3.01, one.s)); } // the end of the road: round it turns
    let turn = Math.atan2(dx, dz) - one.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    one.heading += turn * Math.min(1, 4 * dt);
    one.group.position.set(x, 0.72, z);
    one.group.rotation.set(0, one.heading, one.bike ? -turn * 0.6 : 0);          // a bike leans into the bend
    for (const wheel of one.spinners) wheel.rotation.x += one.speed * dt / (one.wheel || 0.34);
  }
}
