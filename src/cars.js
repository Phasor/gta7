// Other people's cars, parked around Miami and Palm Ave, that can be stolen and
// driven: a taxi, saloons, a sports car, a muscle car and a big 4x4. They drive
// with the same code as the pickup truck (see truck.js), so each one has the
// same parts: group, spinners, steerers, heading, speed, steer, engine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { floorAt } from './world.js';

// length, width: the body. body: how tall the lower body is. cabin: [height, length, how far back it sits].
// ride: how far the body is off the road. wheel: tyre radius. top: top speed in metres a second.
const STYLES = {
  saloon: { length: 4.6, width: 1.84, body: 0.52, cabin: [0.5, 2.3, -0.2], ride: 0.3, wheel: 0.33, top: 30 },
  taxi: { length: 4.7, width: 1.86, body: 0.54, cabin: [0.52, 2.5, -0.15], ride: 0.3, wheel: 0.33, top: 29 },
  sports: { length: 4.4, width: 1.92, body: 0.46, cabin: [0.38, 1.7, -0.35], ride: 0.22, wheel: 0.34, top: 44 },
  muscle: { length: 4.9, width: 1.94, body: 0.5, cabin: [0.42, 1.9, -0.5], ride: 0.28, wheel: 0.36, top: 38 },
  convertible: { length: 4.8, width: 1.9, body: 0.46, cabin: [0.44, 2.2, -0.35], ride: 0.26, wheel: 0.34, top: 40, open: true }, // no roof: just a windscreen
  jeep: { length: 4.8, width: 1.98, body: 0.62, cabin: [0.66, 2.9, -0.45], ride: 0.46, wheel: 0.44, top: 26 },
};
// Where they are parked: [style, name, paint colour, x, z, heading]. (A heading of half a turn of pi faces along the road.)
const PARKED = [
  ['taxi', 'taxi', 0xf2c21e, 640, -11.6, Math.PI / 2],
  ['saloon', 'blue saloon', 0x2a5fb0, 735, 2.7, -Math.PI / 2],
  ['sports', 'sports car', 0xe0c020, 790, -11.7, Math.PI / 2],
  ['jeep', 'black 4x4', 0x17181a, 560, -11.6, Math.PI / 2],
  ['muscle', 'muscle car', 0xe0601e, 470, 2.7, -Math.PI / 2],
  ['saloon', 'white saloon', 0xeeeeea, 880, 2.7, -Math.PI / 2],
  ['sports', 'red sports car', 0xc41f1f, 520, 2.7, -Math.PI / 2],
  ['saloon', 'green saloon', 0x3f7a4a, 14, 2.1, Math.PI / 2],
  ['muscle', 'purple muscle car', 0x5a2f8a, -42, 2.1, -Math.PI / 2],
  ['convertible', 'red convertible', 0xd9281e, 700, 2.7, -Math.PI / 2],
  ['convertible', 'white convertible', 0xf4f2ea, 830, -11.7, Math.PI / 2],
  ['convertible', 'turquoise convertible', 0x1fb0a8, 250, 2.7, -Math.PI / 2],
];

let reflections = null;

// Somebody sitting in a car: all that shows through the windows is their head and shoulders.
const SKINS = [0xf0c8a0, 0xd9a878, 0xa8744a, 0x7a4f30, 0x5a3a24], HAIRS = [0x1a1410, 0x3a2414, 0x6a4a24, 0xc9a85a, 0x8a8a8a, 0x16181c], SHIRTS = [0xd9281e, 0x2f8fd0, 0xf2c230, 0x3fa85a, 0xf4f2ea, 0x8a4fd0, 0xff8a3a, 0x16181c, 0x3fe0d8];
function makeBust(look = {}) {
  const pick = (list) => list[Math.floor(Math.random() * list.length)], flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const bust = new THREE.Group(), skin = flat(look.skin ?? pick(SKINS));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), skin);
  head.scale.set(0.92, 1.1, 1);
  head.position.y = 0.3;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), flat(look.hair ?? pick(HAIRS)));
  hair.position.set(0, 0.315, -0.012);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.08, 8), skin);
  neck.position.y = 0.17;
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.2), flat(look.shirt ?? pick(SHIRTS)));
  shoulders.position.y = 0.05;
  bust.add(head, hair, neck, shoulders);
  if (look.hat) { // a hat with a brim (for him)
    const felt = flat(look.hat), crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.112, 0.1, 14), felt), brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.014, 16), felt);
    crown.position.y = 0.43; brim.position.y = 0.385;
    bust.add(crown, brim);
  }
  return bust;
}
// Put people in a car's front seats: a driver, and (with two) somebody beside them. looks: one for each, or nothing for anybody at all.
export function seatPeople(car, count = 1, looks = [], sitter = null) {
  clearPeople(car);
  if (!car.shape) return [];
  const { ride, body, cabinH, cabinZ } = car.shape, size = Math.min(1, cabinH / 0.5);
  if (sitter) { // real people: sat on the seats, so that from the chest up they show through the windows
    car.people = Array.from({ length: count }, (_, n) => {
      const person = sitter(n, looks[n]), tall = 0.9 + 0.1 * size;
      person.scale.setScalar(tall);
      const sunk = ride + body + cabinH - (looks[n]?.hat ? 0.32 : 0.16) - 1.6 * tall;
      // The driver's hands go on the wheel; a passenger's rest in the lap.
      person.userData.grip?.(n ? { x: 0.12, y: 1.02, z: 0.3 } : { x: 0.14, y: (ride + body + 0.07 - sunk) / tall, z: 0.4 / tall });
      person.position.set(n ? -0.4 : 0.4, sunk, cabinZ - 0.16); // (his head just under the roof; his legs are down inside the body of the car)
      car.group.add(person);
      return person;
    });
    return car.people;
  }
  car.people = Array.from({ length: count }, (_, n) => {
    const bust = makeBust(looks[n]);
    bust.scale.setScalar(size);
    bust.position.set(n ? -0.4 : 0.4, ride + body + 0.02, cabinZ + 0.06); // the driver sits on the side with the driver's door
    car.group.add(bust);
    return bust;
  });
  return car.people;
}
export function clearPeople(car) {
  for (const bust of car.people || []) car.group.remove(bust);
  car.people = [];
}
export function buildCar(renderer, style, colour) {
  if (!reflections) { // shiny paint needs surroundings to reflect: made once and shared by every car
    const pmrem = new THREE.PMREMGenerator(renderer);
    reflections = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  const s = STYLES[style];
  const shiny = (color, roughness, metalness, intensity = 0.7) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: reflections, envMapIntensity: intensity });
  const paint = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.34, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.07, envMap: reflections, envMapIntensity: 0.95 }), chrome = shiny(0xdfe2e4, 0.12, 1, 1.1), glass = Object.assign(shiny(0x1a262c, 0.05, 0.6, 1.2), { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }); // (lightly tinted: you can see who is inside)
  const black = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.95 }), alloy = shiny(0x34373c, 0.35, 0.85);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), tail = new THREE.MeshBasicMaterial({ color: 0xd0201a });

  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const part = (material, w, h, d, px, py, pz, round = 0.05) => {
    const geometry = round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(round, Math.min(w, h, d) * 0.45)) : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const L = s.length, W = s.width, half = L / 2;
  const deck = s.ride + s.body; // the top of the bonnet and boot
  const [cabinH, cabinL, cabinZ] = s.cabin;
  const axle = L * 0.31;        // how far each axle is from the middle

  // The body: one shell, drawn from the side and then shaped. The bonnet slopes down to a rounded nose and the
  // boot falls away a little; seen from above, the nose and tail are narrower than the middle; and the sides
  // lean in toward the top. Every edge is rounded.
  const boxy = style === 'jeep';
  const drop = s.body * (boxy ? 0.08 : 0.28), dropR = s.body * (boxy ? 0.04 : 0.14), taper = boxy ? 0.03 : 0.1, tumble = boxy ? 0.02 : 0.06;
  const zf = cabinZ + cabinL / 2, zr = cabinZ - cabinL / 2, lo = s.ride, noseZ = half - 0.18;
  const sideX = (y) => (W / 2) * (1 - tumble * THREE.MathUtils.clamp((y - lo) / s.body, 0, 1));           // how far out the side of the body is, at a height
  const bonnetY = (z) => deck - drop * THREE.MathUtils.clamp((z - zf - 0.1) / (noseZ - zf - 0.1), 0, 1);  // how high the bonnet is, at a place along it
  const slope = Math.atan2(drop, noseZ - zf - 0.1);
  {
    const outline = new THREE.Shape();
    outline.moveTo(-half + 0.15, lo); outline.lineTo(half - 0.15, lo);
    outline.quadraticCurveTo(half, lo, half, lo + 0.15);
    outline.lineTo(half, deck - drop - 0.1);
    outline.quadraticCurveTo(half, deck - drop, noseZ, deck - drop);
    outline.lineTo(zf + 0.1, deck); outline.lineTo(zr - 0.1, deck);
    outline.lineTo(-half + 0.18, deck - dropR);
    outline.quadraticCurveTo(-half, deck - dropR, -half, deck - dropR - 0.1);
    outline.lineTo(-half, lo + 0.15);
    outline.quadraticCurveTo(-half, lo, -half + 0.15, lo);
    const edge = 0.09;
    let shell = new THREE.ExtrudeGeometry(outline, { depth: W - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 4, curveSegments: 8 });
    shell.rotateY(-Math.PI / 2);
    shell.translate(W / 2 - edge, 0, 0);
    shell.deleteAttribute('normal'); shell.deleteAttribute('uv');
    shell = mergeVertices(shell, 1e-3);
    const p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.smoothstep(Math.abs(p.getZ(i)) / half, 0.5, 1);
      p.setX(i, p.getX(i) * (1 - taper * t * t) * (1 - tumble * THREE.MathUtils.clamp((p.getY(i) - lo) / s.body, 0, 1)));
    }
    shell.computeVertexNormals();
    const body = new THREE.Mesh(shell, paint);
    body.castShadow = true;
    group.add(body);
  }
  part(black, W - 0.16, 0.16, L - 0.5, 0, lo + 0.02, 0, 0.04);                                                    // the sill underneath
  // Wheel arches: a dark round well for each wheel, with the body flared out round it.
  const arch = s.wheel * 1.16;
  for (const wz of [axle, -axle]) for (const side of [-1, 1]) {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(arch, arch, 0.3, 22), black);
    well.rotation.z = Math.PI / 2;
    well.position.set(side * (W / 2 - 0.16), s.wheel, wz);
    const flare = new THREE.Mesh(new THREE.TorusGeometry(arch, 0.045, 8, 20, Math.PI), paint);
    flare.rotation.y = Math.PI / 2;
    flare.scale.z = 1.5;
    flare.position.set(side * (W / 2 - 0.045), s.wheel, wz);
    group.add(well, flare);
  }

  // The cabin: narrower than the body and narrower still at the roof, with a raked windscreen and rear window,
  // slim pillars that follow them, and side glass cut to the same shape.
  const rakeF = Math.min(cabinL * 0.3, cabinH * (boxy ? 0.3 : style === 'sports' ? 1.25 : 0.9)), rakeR = s.open ? 0 : Math.min(cabinL * 0.25, cabinH * (boxy ? 0.12 : 0.7));
  const lean = boxy ? 0.04 : 0.1, baseW = W - 0.24, roofW = baseW - lean * 2, inward = Math.atan2(lean, cabinH);
  const longF = Math.hypot(rakeF, cabinH), tiltF = Math.atan2(rakeF, cabinH), longR = Math.hypot(rakeR, cabinH), tiltR = Math.atan2(rakeR, cabinH);
  if (!s.open) part(paint, roofW, 0.07, cabinL - rakeF - rakeR + 0.1, 0, deck + cabinH - 0.035, cabinZ + (rakeR - rakeF) / 2, 0.035); // the roof (a convertible has none)
  if (s.open) { part(chrome, roofW, 0.04, 0.05, 0, deck + cabinH - 0.02, zf - rakeF, 0); part(black, W - 0.3, 0.14, 0.5, 0, deck + 0.05, zr + 0.2, 0.05); } // the top rail of its windscreen, and the folded hood behind the seats
  for (const side of [-1, 1]) {
    const front = part(paint, 0.07, longF, 0.07, side * (baseW / 2 - lean / 2 - 0.02), deck + cabinH / 2, zf - rakeF / 2, 0.02);
    front.rotation.set(-tiltF, 0, side * inward);
    if (!s.open) { const back = part(paint, 0.09, longR, 0.09, side * (baseW / 2 - lean / 2 - 0.02), deck + cabinH / 2, zr + rakeR / 2, 0.02); back.rotation.set(tiltR, 0, side * inward); }
  }
  const trim = new THREE.MeshStandardMaterial({ color: 0xb3a892, roughness: 0.9 }); // pale upholstery, so that whoever is inside shows up against it
  part(trim, W - 0.34, 0.04, cabinL - 0.1, 0, deck + 0.005, cabinZ, 0);                                          // the floor of the cabin
  part(black, W - 0.4, 0.07, 0.22, 0, deck + 0.035, cabinZ + cabinL / 2 - 0.2, 0.02);                             // the dashboard
  {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 20), black);
    wheel.position.set(0.4, deck + 0.07, cabinZ + 0.26);
    wheel.rotation.x = -0.45;                                                                                       // tilted back toward the driver
    group.add(wheel);
    const column = part(black, 0.035, 0.035, cabinL / 2 - 0.44, 0.4, deck + 0.035, cabinZ + 0.26 + (cabinL / 2 - 0.44) / 2, 0); // the column, back from the dashboard
    column.rotation.x = 0.06;
  }
  for (const side of [-1, 1]) part(trim, 0.46, Math.min(0.34, cabinH * 0.66), 0.1, side * 0.4, deck + Math.min(0.34, cabinH * 0.66) / 2, cabinZ - 0.36, 0.04); // the front seats' backs
  const noseH = Math.max(0.07, Math.min(0.13, s.body - drop - 0.27)), noseY = (lo + 0.15 + deck - drop - 0.1) / 2 + 0.01, tailH = Math.max(0.07, Math.min(0.12, s.body - dropR - 0.27)), tailY = (lo + 0.15 + deck - dropR - 0.1) / 2 + 0.03;
  const onBonnet = (material, w, h, d, x, z, round = 0.02) => { const piece = part(material, w, h, d, x, bonnetY(z) + h / 2 + 0.004, z, round); piece.rotation.x = slope; return piece; };
  const screen = part(glass, (baseW + roofW) / 2 - 0.1, longF - 0.03, 0.03, 0, deck + cabinH / 2, zf - rakeF / 2, 0.012);
  screen.rotation.x = -tiltF;
  const rear = part(glass, (baseW + roofW) / 2 - 0.1, longR - 0.03, 0.03, 0, deck + cabinH / 2, zr + rakeR / 2, 0.012);
  rear.rotation.x = tiltR;
  rear.visible = !s.open;
  const paneShape = new THREE.Shape([new THREE.Vector2(zf - 0.08, 0.03), new THREE.Vector2(zf - rakeF - 0.03, cabinH - 0.07), new THREE.Vector2(zr + rakeR + 0.03, cabinH - 0.07), new THREE.Vector2(zr + 0.08, 0.03)]);
  for (const side of [-1, 1]) {
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(paneShape).rotateY(-Math.PI / 2), glass);                // the side windows, in one piece each
    pane.position.set(side * (baseW / 2 - 0.01), deck, 0);
    pane.rotation.z = side * inward;
    pane.visible = !s.open;
    group.add(pane);
    const post = part(paint, 0.05, cabinH - 0.08, 0.07, side * (baseW / 2 - lean / 2), deck + cabinH / 2 - 0.02, cabinZ - 0.05, 0); // the pillar between the doors
    post.rotation.z = side * inward;
    post.visible = !s.open;
    part(paint, 0.1, 0.1, 0.18, side * (W / 2 + 0.05), deck + 0.1, cabinZ + cabinL / 2 - 0.15, 0.03);            // wing mirror
    part(chrome, 0.03, 0.03, 0.14, side * (sideX(deck - 0.12) + 0.004), deck - 0.12, cabinZ + 0.35, 0);            // door handles
    part(chrome, 0.03, 0.03, 0.14, side * (sideX(deck - 0.12) + 0.004), deck - 0.12, cabinZ - 0.55, 0);
    part(black, 0.012, s.body * 0.74, 0.012, side * (sideX(lo + s.body / 2) + 0.001), lo + s.body / 2 + 0.02, cabinZ - 0.05, 0).rotation.z = side * tumble * 1.6;      // the gap between the doors
    part(lamp, 0.36, noseH, 0.07, side * (W / 2 - 0.3) * (1 - taper), noseY, half - 0.015, 0.035);               // headlights
    part(tail, 0.4, tailH, 0.07, side * (W / 2 - 0.3) * (1 - taper), tailY, -half + 0.015, 0.035);              // tail lights
  }
  // Grille, bumpers, number plates and the exhaust.
  part(black, W * 0.34, noseH, 0.05, 0, noseY, half, 0.02);
  for (const end of [1, -1]) part(style === 'jeep' || style === 'muscle' ? chrome : black, (W + 0.02) * (1 - taper), 0.15, 0.22, 0, lo + 0.1, end * (half - 0.04), 0.07);
  part(new THREE.MeshBasicMaterial({ color: 0xf2f0e6 }), 0.34, 0.15, 0.02, 0, s.ride + 0.12, half + 0.09, 0);
  part(new THREE.MeshBasicMaterial({ color: 0xf2f0e6 }), 0.34, 0.15, 0.02, 0, s.ride + 0.12, -half - 0.09, 0);
  part(chrome, 0.08, 0.08, 0.3, W / 2 - 0.4, s.ride, -half + 0.1, 0.03);

  // What makes each kind different.
  if (style === 'taxi') {
    part(new THREE.MeshBasicMaterial({ color: 0xfff3a0 }), 0.5, 0.16, 0.2, 0, deck + cabinH + 0.04, cabinZ + 0.2, 0.04); // the light on the roof
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) part(i % 2 ? black : new THREE.MeshBasicMaterial({ color: 0xf2f0e6 }), 0.012, 0.09, 0.2, side * (sideX(lo + s.body * 0.62) + 0.003), lo + s.body * 0.62, -0.8 + i * 0.2, 0);
  } else if (style === 'sports') {
    part(black, W - 0.2, 0.04, 0.3, 0, deck + 0.2, -half + 0.2, 0.01);                                          // spoiler
    for (const side of [-1, 1]) part(black, 0.05, 0.2, 0.05, side * (W / 2 - 0.3), deck + 0.1, -half + 0.2, 0);
    onBonnet(black, 0.5, 0.04, 0.6, 0, half - 0.85);                                                            // air scoop
  } else if (style === 'muscle') {
    for (const side of [-0.26, 0.26]) { onBonnet(black, 0.24, 0.01, noseZ - zf - 0.14, side, (noseZ + zf + 0.1) / 2, 0); part(black, 0.24, 0.012, cabinL - rakeF - rakeR, side, deck + cabinH + 0.002, cabinZ + (rakeR - rakeF) / 2, 0); } // racing stripes, over the bonnet and the roof
    onBonnet(chrome, 0.5, 0.14, 0.5, 0, half - 0.95, 0.04);                                                     // the blower through the bonnet
  } else if (style === 'jeep') {
    for (const side of [-1, 1]) part(black, 0.05, 0.05, cabinL - 0.3, side * (W / 2 - 0.3), deck + cabinH + 0.02, cabinZ, 0); // roof rails
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(s.wheel, s.wheel, 0.26, 20), rubber);                 // the spare wheel on the back
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, deck + 0.05, -half - 0.14);
    group.add(spare);
    for (const side of [-0.4, 0.4]) part(black, 0.06, 0.5, 0.06, side, s.ride + 0.3, half + 0.12, 0.02);        // bull bar
    part(black, 0.9, 0.06, 0.06, 0, s.ride + 0.5, half + 0.12, 0.02);
  }

  // Wheels: the front pair turn to steer.
  const spinners = [], steerers = [];
  for (const [wx, wz, front] of [[1, axle, true], [-1, axle, true], [1, -axle, false], [-1, -axle, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx * (W / 2 - 0.12), s.wheel, wz);
    const wheel = new THREE.Group();
    // A tyre with a rounded shoulder; inside it a dished alloy wheel with five spokes, a bright rim and a centre cap.
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(s.wheel - 0.1, 0.1, 10, 28), rubber);
    tyre.rotation.y = Math.PI / 2;
    tyre.scale.z = 1.3;
    tyre.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(s.wheel - 0.085, s.wheel - 0.085, 0.2, 22), black);
    barrel.rotation.z = Math.PI / 2;
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(s.wheel - 0.1, s.wheel - 0.1, 0.02, 22), alloy);
    dish.rotation.z = Math.PI / 2;
    dish.position.x = wx * 0.07;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(s.wheel - 0.1, 0.014, 6, 26), chrome);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = wx * 0.115;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), chrome);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = wx * 0.12;
    wheel.add(tyre, barrel, dish, lip, cap);
    for (let spoke = 0; spoke < 5; spoke++) {
      const arm = new THREE.Group(), bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, s.wheel - 0.12), chrome);
      bar.position.set(wx * 0.1, 0, (s.wheel - 0.12) / 2);
      arm.rotation.x = spoke * Math.PI * 2 / 5;
      arm.add(bar);
      wheel.add(arm);
    }
    pivot.add(wheel);
    group.add(pivot);
    spinners.push(wheel);
    if (front) steerers.push(pivot);
  }
  return { group, spinners, steerers, speed: 0, steer: 0, engine: null, topSpeed: s.top, voice: style, size: { hw: W / 2, hl: L / 2, deck },
    shape: { width: W, ride: s.ride, body: s.body, cabinH, cabinL, cabinZ, open: !!s.open }, screen, glassPaint: glass, tailPaint: tail }; // (what the driver's door is cut to fit)
}

// Builds every parked car. Each can be driven exactly like the truck.
export function createCars(scene, renderer) {
  return PARKED.map(([style, name, colour, px, pz, square], i) => {
    // Nobody parks perfectly: each is a little crooked and a little too near or far from the kerb, and now and then
    // one has been left at a real angle, or half a length out of line.
    const rough = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
    const careless = i % 4 === 1, heading = square + rough(1) * 0.14 + (careless ? (rough(2) > 0 ? 0.3 : -0.3) : 0), x = px + rough(3) * 1.2, z = pz + rough(4) * 0.5 + (i % 5 === 3 ? (pz > -5 ? -0.5 : 0.5) : 0);
    const car = buildCar(renderer, style, colour);
    car.group.position.set(x, floorAt(new THREE.Vector3(x, 0, z)), z);
    car.group.rotation.y = heading;
    scene.add(car.group);
    return Object.assign(car, { heading, name, stolen: false });
  });
}
