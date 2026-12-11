// A pickup truck you can drive: a big American-style pickup with a long
// bonnet, a two-door cab, an open load bed, chrome bumpers and chunky tyres.
// The model, the driving and the engine sound are all made in code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pushOut, floorAt, waterDepthAt, sea, EAST_EDGE } from './world.js';

const WHEEL_RADIUS = 0.42;
const WHEELBASE = 3.4;        // distance between the front and back axles
const TOP_SPEED = 27;         // metres per second, about 60 mph
const REVERSE_SPEED = 7;

// Builds the truck at (x, z) pointing along `heading` (0 faces +Z).
export function createTruck(scene, renderer, x, z, heading) {
  // Shiny paint and chrome need surroundings to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const shiny = (color, roughness, metalness, intensity = 0.7) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: reflections, envMapIntensity: intensity });

  const paint = shiny(0xa8231c, 0.28, 0.35);           // deep red
  const chrome = shiny(0xdfe2e4, 0.12, 1, 1.1);
  const glass = shiny(0x10161a, 0.05, 0.6, 1.2);
  const black = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.95 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  const tail = new THREE.MeshBasicMaterial({ color: 0xd0201a });
  const plate = new THREE.MeshBasicMaterial({ color: 0xf2f0e6 });

  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const part = (material, w, h, d, px, py, pz, round = 0.05, parent = group) => {
    const geometry = round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(round, Math.min(w, h, d) * 0.45)) : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Chassis and wheel wells.
  part(black, 1.7, 0.28, 5.2, 0, 0.52, 0, 0);
  for (const wz of [1.75, -1.65]) part(black, 2.0, 0.62, 1.12, 0, 0.66, wz, 0.12);

  // Bonnet, front wings, grille, headlights and bumper.
  part(paint, 1.98, 0.42, 1.6, 0, 0.8, 1.9, 0.08);
  part(paint, 1.9, 0.36, 1.58, 0, 1.08, 1.88, 0.12);
  part(paint, 0.7, 0.06, 1.2, 0, 1.27, 1.8, 0.03);          // raised centre of the bonnet
  part(chrome, 1.5, 0.44, 0.08, 0, 0.98, 2.68, 0.03);
  part(black, 1.36, 0.32, 0.09, 0, 0.98, 2.685, 0.02);
  for (const gy of [0.9, 0.98, 1.06]) part(chrome, 1.36, 0.025, 0.1, 0, gy, 2.69, 0);
  for (const side of [-1, 1]) {
    part(lamp, 0.26, 0.2, 0.06, side * 0.83, 1.02, 2.67, 0.03);
    part(chrome, 0.3, 0.24, 0.05, side * 0.83, 1.02, 2.655, 0.03);
    part(new THREE.MeshBasicMaterial({ color: 0xf0a020 }), 0.26, 0.07, 0.06, side * 0.83, 0.85, 2.67, 0.02); // indicators
  }
  part(chrome, 2.06, 0.2, 0.26, 0, 0.55, 2.74, 0.06);
  part(black, 0.5, 0.1, 0.05, 0, 0.55, 2.88, 0);

  // Cab: doors, roof, windows, mirrors and handles.
  part(paint, 1.98, 0.78, 1.95, 0, 0.94, 0.15, 0.08);
  part(paint, 1.78, 0.62, 1.5, 0, 1.6, 0.0, 0.14);
  const windscreen = part(glass, 1.58, 0.52, 0.05, 0, 1.58, 0.76, 0.02);
  windscreen.rotation.x = -0.3;
  part(glass, 1.5, 0.4, 0.04, 0, 1.62, -0.745, 0.02);
  for (const side of [-1, 1]) {
    part(glass, 0.04, 0.4, 1.12, side * 0.885, 1.62, 0.0, 0.02);
    part(paint, 0.1, 0.14, 0.2, side * 1.06, 1.38, 0.72, 0.04);     // mirror
    part(chrome, 0.03, 0.04, 0.16, side * 0.995, 1.2, -0.25, 0);    // door handle
    part(black, 0.012, 0.74, 0.012, side * 0.992, 0.95, -0.72, 0);  // door edges
    part(black, 0.012, 0.74, 0.012, side * 0.992, 0.95, 1.0, 0);
    part(chrome, 0.02, 0.03, 4.9, side * 0.995, 0.78, -0.1, 0);     // chrome strip along the side
    part(black, 0.3, 0.06, 1.7, side * 0.95, 0.42, 0.15, 0.02);     // step under the door
  }

  // Load bed: sides, tailgate, dark liner, tail lights, rear bumper and number plate.
  part(paint, 1.98, 0.36, 2.02, 0, 0.71, -1.8, 0.06);
  for (const side of [-1, 1]) {
    part(paint, 0.12, 0.46, 2.02, side * 0.93, 1.1, -1.8, 0.04);
    part(tail, 0.14, 0.3, 0.06, side * 0.9, 1.08, -2.82, 0.02);
  }
  part(paint, 1.98, 0.46, 0.1, 0, 1.1, -2.77, 0.04);
  part(paint, 1.74, 0.46, 0.08, 0, 1.1, -0.84, 0.03);
  part(black, 1.74, 0.03, 1.86, 0, 0.9, -1.8, 0);
  part(chrome, 0.5, 0.05, 0.02, 0, 1.2, -2.825, 0);          // tailgate handle
  part(chrome, 2.06, 0.18, 0.24, 0, 0.55, -2.86, 0.06);
  part(plate, 0.32, 0.16, 0.02, 0, 0.56, -2.99, 0);
  part(black, 0.08, 0.08, 0.5, 0.6, 0.38, -2.7, 0.03);       // exhaust

  // Wheels: tyre, chrome hub and five spokes. The front pair turn to steer.
  const spinners = [], steerers = [];
  for (const [wx, wz, front] of [[0.92, 1.75, true], [-0.92, 1.75, true], [0.92, -1.65, false], [-0.92, -1.65, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, WHEEL_RADIUS, wz);
    const wheel = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 24), rubber);
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.31, 20), chrome);
    hub.rotation.z = Math.PI / 2;
    wheel.add(tyre, hub);
    for (let spoke = 0; spoke < 5; spoke++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.44), black);
      bar.rotation.x = spoke * Math.PI / 5;
      wheel.add(bar);
    }
    pivot.add(wheel);
    group.add(pivot);
    spinners.push(wheel);
    if (front) steerers.push(pivot);
  }

  group.position.set(x, floorAt(new THREE.Vector3(x, 0, z)), z);
  group.rotation.y = heading;
  scene.add(group);
  return { group, spinners, steerers, heading, speed: 0, steer: 0, engine: null };
}

const probe = new THREE.Vector3(), pushed = new THREE.Vector3();

// input: { throttle: -1..1, steer: -1 (right) .. 1 (left), handbrake }
export function updateTruck(truck, input, dt, halfMap) {
  // Speed up, slow down, or coast to a stop.
  const speed = truck.speed, top = truck.topSpeed || TOP_SPEED; // (the cars each have their own top speed)
  if (input.throttle > 0) truck.speed += (speed < -0.2 ? 18 : 9 * (1 - speed / top)) * dt;
  else if (input.throttle < 0) truck.speed -= (speed > 0.5 ? 18 : 5 * (1 + speed / REVERSE_SPEED)) * dt;
  else truck.speed -= Math.sign(speed) * Math.min(Math.abs(speed), (1.5 + Math.abs(speed) * 0.25) * dt);
  if (input.handbrake) truck.speed -= Math.sign(truck.speed) * Math.min(Math.abs(truck.speed), 26 * dt);
  truck.speed = THREE.MathUtils.clamp(truck.speed, -REVERSE_SPEED, top);

  // Steering: the faster it goes, the less the wheels can turn.
  const fullLock = 0.6 / (1 + Math.abs(truck.speed) * 0.09);
  truck.steer += (input.steer * fullLock - truck.steer) * Math.min(1, 6 * dt);
  // Tyres only grip so hard. The car can turn its nose faster than it can change the way it is actually going,
  // so cornered too fast (or with the handbrake on) the tail steps out and it slides, scrubbing off speed.
  const grip = (input.handbrake ? 4.5 : truck.bike ? 9 : 11.5) * (input.throttle < 0 && speed > 6 && !input.handbrake ? 0.8 : 1), pace = Math.abs(truck.speed); // (braking hard throws the weight forward: the back goes light)
  truck.locked = !truck.plane && ((input.handbrake && pace > 4) || (input.throttle < 0 && speed > 10)); // wheels locked up: they squeal and leave rubber
  const wantTurn = (truck.speed / WHEELBASE) * Math.tan(truck.steer), mostTurn = pace > 3 ? grip / pace : 1e6;
  truck.heading += THREE.MathUtils.clamp(wantTurn, -mostTurn * (input.handbrake ? 3 : 1.7), mostTurn * (input.handbrake ? 3 : 1.7)) * dt;
  if (truck.going === undefined || pace < 3 || truck.speed < 0) truck.going = truck.heading;
  let off = truck.heading - truck.going;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  truck.going += THREE.MathUtils.clamp(off, -mostTurn * dt, mostTurn * dt);
  off = truck.heading - truck.going;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  if (Math.abs(off) > 0.9) truck.going = truck.heading - Math.sign(off) * 0.9;           // (it never ends up going completely sideways)
  truck.skid = pace > 6 ? Math.abs(off) : 0;                                            // how hard it is sliding (for the squeal of the tyres)
  truck.speed -= Math.sign(truck.speed) * Math.min(pace, truck.skid * pace * 1.4 * dt);

  const position = truck.group.position;
  const forwardX = Math.sin(truck.heading), forwardZ = Math.cos(truck.heading);
  const wasX = position.x, wasZ = position.z;
  position.x += Math.sin(truck.going) * truck.speed * dt;
  position.z += Math.cos(truck.going) * truck.speed * dt;
  // Out on an island there is no kerb to stop it: it will not drive into the sea.
  if (position.x > sea.x + 300 && waterDepthAt(position) > 0.3) { position.x = wasX; position.z = wasZ; truck.speed = 0; }

  // Bumping into things: check the front, middle and back of the truck, and
  // shove it out of anything solid. Hitting something kills most of the speed.
  let hit = false, shoveX = 0, shoveZ = 0;
  for (const along of [1.9, 0, -1.9]) {
    probe.set(position.x + forwardX * along, position.y, position.z + forwardZ * along);
    pushed.copy(probe);
    pushOut(pushed, 1.0);
    if (pushed.x !== probe.x || pushed.z !== probe.z) {
      position.x += pushed.x - probe.x;
      position.z += pushed.z - probe.z;
      shoveX += pushed.x - probe.x; shoveZ += pushed.z - probe.z;
      hit = true;
    }
  }
  // A real crash (fast, and head on): it stops dead, bounces back off whatever it hit, and rocks on its springs.
  // A glancing scrape along a wall only drags the speed down.
  const headOn = hit ? -(shoveX * forwardX + shoveZ * forwardZ) * Math.sign(speed) / Math.max(1e-4, Math.abs(speed) * dt) : 0;
  if (hit && !truck.wasHit && Math.abs(speed) > 6 && headOn > 0.5 && !truck.plane) {
    truck.speed = -speed * 0.16;
    truck.pitchV = (truck.pitchV || 0) + Math.sign(speed) * Math.min(1.5, Math.abs(speed) * 0.09);
    truck.rollV = (truck.rollV || 0) + (Math.random() - 0.5) * 0.9;
  } else if (hit) truck.speed *= Math.max(0, 1 - 7 * dt);
  truck.wasHit = hit;
  truck.bump = hit ? Math.abs(speed) : 0; // how fast it was going when it hit something (for dents)

  const limit = halfMap - 3;
  position.x = THREE.MathUtils.clamp(position.x, -limit, EAST_EDGE); // (the world runs on east, out to Jamaica)
  position.z = THREE.MathUtils.clamp(position.z, -limit, limit);
  position.y += (floorAt(position) - position.y) * Math.min(1, 12 * dt); // up and down kerbs

  // The body has weight: it rolls outward in a corner, the nose dips under braking and lifts under power, and
  // it rocks back after a bump. (Each settles on its springs rather than snapping into place.)
  const sideways = truck.speed * truck.speed * Math.tan(truck.steer) / WHEELBASE, gained = (truck.speed - speed) / Math.max(dt, 1e-3);
  const wantRoll = THREE.MathUtils.clamp(-sideways * (truck.bike ? -0.03 : 0.0075), -0.11, 0.11) * (truck.bike ? 2.2 : 1);
  const wantPitch = THREE.MathUtils.clamp(-gained * 0.0042, -0.05, 0.065) + (hit ? 0.05 : 0);
  truck.rollV = ((truck.rollV || 0) + (wantRoll - (truck.roll || 0)) * 70 * dt) * Math.max(0, 1 - 9 * dt);
  truck.roll = (truck.roll || 0) + truck.rollV * dt;
  truck.pitchV = ((truck.pitchV || 0) + (wantPitch - (truck.pitch || 0)) * 60 * dt) * Math.max(0, 1 - 8 * dt);
  truck.pitch = (truck.pitch || 0) + truck.pitchV * dt;
  if (!Number.isFinite(truck.roll) || !Number.isFinite(truck.pitch) || !Number.isFinite(truck.going)) { truck.roll = truck.pitch = truck.rollV = truck.pitchV = 0; truck.going = truck.heading; } // (never let a bad number through)
  truck.group.rotation.y = truck.heading;
  truck.group.rotation.z = truck.roll;
  if (!truck.plane) truck.group.rotation.x = truck.pitch;
  for (const pivot of truck.steerers) pivot.rotation.y = truck.steer;
  for (const wheel of truck.spinners) wheel.rotation.x += truck.speed * dt / WHEEL_RADIUS;

  // Bumps: going up or down a kerb (or over rough ground) gives a thump, and rocks the car on its springs.
  const ground = floorAt(position), step = ground - (truck.lastGround ?? ground);
  truck.lastGround = ground;
  const rough = position.x > 2300 && Math.abs(truck.speed) > 6 && Math.random() < dt * 1.6;      // (the islands' dirt roads are never smooth)
  if ((Math.abs(step) > 0.03 && Math.abs(truck.speed) > 1.5) || rough) {
    thump(truck, rough ? 0.35 : Math.min(1, 0.4 + Math.abs(truck.speed) / 14));
    truck.pitchV = (truck.pitchV || 0) + (step > 0 ? -0.5 : 0.4) * (rough ? 0.4 : 1);
  }
  if (truck.engine) { // each engine has its own voice; all of them rise with speed, and work harder under power
    const { context, voice, tone, tone2, muffle, volume, wind, windTone } = truck.engine, now = context.currentTime, pace = Math.abs(truck.speed);
    if (truck.board) { // a skateboard: no motor, just the rumble of small hard wheels on concrete
      tone.frequency.setTargetAtTime(70 + pace * 16, now, 0.08);
      volume.gain.setTargetAtTime(Math.min(0.035, pace * 0.005), now, 0.08);
    } else if (truck.scooter) { // an electric motor: silent standing still, a rising whirr as it goes
      tone.frequency.setTargetAtTime(240 + pace * 70, now, 0.08);
      volume.gain.setTargetAtTime(Math.min(0.05, pace * 0.007) * (input.throttle ? 1 : 0.6), now, 0.1);
    } else {
      // Gears: the note climbs through each gear, drops as it changes up, and climbs again.
      const span = Math.max(7, (truck.topSpeed || TOP_SPEED) / 4), gear = Math.min(3, Math.floor(pace / span)), revs = gear ? 0.45 + 0.55 * Math.min(1.3, (pace - gear * span) / span) : pace / span;
      const note = truck.plane ? voice.base + pace * voice.rise + (input.throttle ? voice.kick : 0) : voice.base + revs * span * voice.rise * (1.6 + gear * 0.5) + (input.throttle ? voice.kick : 0);
      tone.frequency.setTargetAtTime(note, now, 0.1);
      tone2?.frequency.setTargetAtTime(note * voice.ratio, now, 0.1);
      muffle?.frequency.setTargetAtTime(voice.cut * (input.throttle ? 1.6 : 1) * (1 + pace / 40), now, 0.12);
      volume.gain.setTargetAtTime(voice.loud * (input.throttle ? 1.6 : 1), now, 0.15);
    }
    if (wind) { // the wind: nothing in town, a rush on the open road, a roar flat out (and more of it with the roof off)
      const rush = Math.min(1, Math.max(0, (pace - 13) / 24));
      wind.gain.setTargetAtTime(rush * rush * (truck.shape?.open || truck.bike ? 0.2 : 0.11), now, 0.25);
      windTone.frequency.setTargetAtTime(450 + pace * 34, now, 0.25);
    }
  }
}

// What each kind of engine sounds like. type: the buzz of the main note; ratio and mix: a second note laid over it;
// base, rise and kick: its pitch standing still, how fast that climbs with speed, and the jump under power;
// cut: how muffled it is; throb: an uneven beat (a big V8, a diesel); loud: how loud.
const VOICES = {
  truck: { type: 'sawtooth', type2: 'square', ratio: 0.5, mix: 0.5, base: 46, rise: 4.6, kick: 12, cut: 300, throb: 21, depth: 0.25, loud: 0.06 },      // a pickup: low and lumpy
  saloon: { type: 'sawtooth', type2: 'sine', ratio: 2, mix: 0.25, base: 60, rise: 5.2, kick: 12, cut: 430, throb: 0, depth: 0, loud: 0.045 },           // quiet and smooth
  taxi: { type: 'sawtooth', type2: 'square', ratio: 1.5, mix: 0.3, base: 56, rise: 4.8, kick: 10, cut: 520, throb: 33, depth: 0.18, loud: 0.05 },      // tired, with a rattle in it
  sports: { type: 'sawtooth', type2: 'sawtooth', ratio: 2.01, mix: 0.6, base: 98, rise: 10.5, kick: 34, cut: 1500, throb: 0, depth: 0, loud: 0.05 },   // high and hard: it screams
  muscle: { type: 'sawtooth', type2: 'square', ratio: 0.5, mix: 0.9, base: 39, rise: 3.6, kick: 16, cut: 340, throb: 13, depth: 0.5, loud: 0.085 },    // a big V8: a deep, uneven burble
  jeep: { type: 'square', type2: 'sawtooth', ratio: 0.5, mix: 0.6, base: 42, rise: 3.4, kick: 9, cut: 250, throb: 27, depth: 0.42, loud: 0.07 },       // a diesel: it clatters
  convertible: { type: 'sawtooth', type2: 'triangle', ratio: 1.5, mix: 0.5, base: 72, rise: 7, kick: 22, cut: 850, throb: 9, depth: 0.2, loud: 0.055 }, // a cruiser with a bark
  bike: { type: 'sawtooth', type2: 'square', ratio: 2, mix: 0.4, base: 84, rise: 9, kick: 28, cut: 1100, throb: 40, depth: 0.3, loud: 0.05 },           // a motorbike: buzzy
};
// A thump from underneath: a wheel dropping off a kerb or finding a pothole.
function thump(truck, hard) {
  const engine = truck.engine;
  if (!engine) return;
  try {
    const { context } = engine, now = context.currentTime, knock = context.createOscillator(), gain = context.createGain();
    knock.frequency.setValueAtTime(110, now);
    knock.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(0.32 * hard, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);
    knock.connect(gain).connect(context.destination);
    knock.start(now); knock.stop(now + 0.22);
    if (engine.hiss) { // ...and the rattle of everything in the car
      const rattle = context.createBufferSource(), band = context.createBiquadFilter(), level = context.createGain();
      rattle.buffer = engine.hiss; band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = 0.8;
      level.gain.setValueAtTime(0.1 * hard, now); level.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      rattle.connect(band).connect(level).connect(context.destination);
      rattle.start(now); rattle.stop(now + 0.16);
    }
  } catch { /* no sound: it still drives */ }
}
// Start or stop the engine sound.
export function setEngine(truck, running) {
  try {
    if (running && !truck.engine) {
      const context = new AudioContext(), voice = truck.board ? { type: 'sawtooth', base: 70, cut: 420, loud: 0 } : truck.scooter ? { type: 'triangle', base: 240, cut: 2600, loud: 0 } : VOICES[truck.voice] || VOICES[truck.bike ? 'bike' : 'truck'];
      const tone = context.createOscillator(), muffle = context.createBiquadFilter(), volume = context.createGain();
      tone.type = voice.type;
      tone.frequency.value = voice.base;
      muffle.type = 'lowpass';
      muffle.frequency.value = voice.cut;
      volume.gain.value = voice.loud;
      tone.connect(muffle).connect(volume).connect(context.destination);
      tone.start();
      let tone2 = null;
      if (voice.type2) { // the second note
        tone2 = context.createOscillator();
        const share = context.createGain();
        tone2.type = voice.type2;
        tone2.frequency.value = voice.base * voice.ratio;
        share.gain.value = voice.mix;
        tone2.connect(share).connect(muffle);
        tone2.start();
      }
      if (voice.throb) { // the uneven beat of the engine, as a flutter in its loudness
        const beat = context.createOscillator(), depth = context.createGain();
        beat.type = 'square';
        beat.frequency.value = voice.throb;
        depth.gain.value = voice.loud * voice.depth;
        beat.connect(depth).connect(volume.gain);
        beat.start();
      }
      // The wind: a hiss that is silent until the car is really moving.
      const hiss = context.createBuffer(1, context.sampleRate, context.sampleRate), data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const air = context.createBufferSource(), windTone = context.createBiquadFilter(), wind = context.createGain();
      air.buffer = hiss; air.loop = true;
      windTone.type = 'bandpass'; windTone.frequency.value = 500; windTone.Q.value = 0.5;
      wind.gain.value = 0;
      air.connect(windTone).connect(wind).connect(context.destination);
      air.start();
      truck.engine = { context, tone, tone2, muffle, volume, voice, wind, windTone, hiss };
    } else if (!running && truck.engine) {
      truck.engine.tone.stop();
      truck.engine.context.close();
      truck.engine = null;
    }
  } catch {
    // No sound available: the truck still drives.
  }
}
