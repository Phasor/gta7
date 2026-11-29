// The tornado that comes with a hurricane, the houses it wrecks, and putting them back up.
import * as THREE from 'three';

// The funnel: a stack of spinning, see-through rings, narrow at the ground and wide in the cloud,
// swaying as it goes, with a cloud of dust at its foot and wreckage flying round it.
const TALL = 70, RINGS = 18, BITS = 70;
export function createTornado(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const ink = canvas.getContext('2d');
  ink.fillStyle = '#6f6a62'; ink.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 90; i++) { // streaks of dust, drawn slanting so that it looks as if it is winding upward
    ink.strokeStyle = `rgba(${i % 2 ? 40 : 190},${i % 2 ? 38 : 180},${i % 2 ? 34 : 160},${0.15 + Math.random() * 0.3})`;
    ink.lineWidth = 1 + Math.random() * 3;
    const x = Math.random() * 128, y = Math.random() * 64;
    ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x + 30, y - 9); ink.stroke();
  }
  const streaks = new THREE.CanvasTexture(canvas);
  streaks.wrapS = streaks.wrapT = THREE.RepeatWrapping;
  streaks.repeat.set(3, 1);
  streaks.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.MeshBasicMaterial({ map: streaks, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: true });
  const group = new THREE.Group(), rings = [];
  const wide = (y) => 1.3 + (y / TALL) ** 1.7 * 17;
  for (let i = 0; i < RINGS; i++) {
    const low = i / RINGS * TALL, high = (i + 1) / RINGS * TALL;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(wide(high), wide(low), high - low + 0.3, 18, 1, true), wall);
    ring.position.y = (low + high) / 2;
    group.add(ring);
    rings.push(ring);
  }
  const dust = new THREE.Mesh(new THREE.SphereGeometry(5.5, 14, 8), new THREE.MeshBasicMaterial({ color: 0x8a7f6c, transparent: true, opacity: 0.45, depthWrite: false }));
  dust.scale.y = 0.35;
  dust.position.y = 1;
  group.add(dust);
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.9 }), BITS);
  bits.frustumCulled = false;
  group.add(bits);
  const seeds = Array.from({ length: BITS }, () => [Math.random() * 6.28, Math.random(), 0.2 + Math.random() * 0.7, Math.random() * 6.28]);
  group.visible = false;
  group.renderOrder = 4;
  scene.add(group);
  return { group, rings, bits, seeds, streaks, wall, dust, strength: 0, spin: 0, at: new THREE.Vector3() };
}
const place = new THREE.Matrix4(), turn = new THREE.Quaternion(), where = new THREE.Vector3(), size = new THREE.Vector3(), tilt = new THREE.Euler();
export function updateTornado(twister, time, dt) {
  twister.group.visible = twister.strength > 0.01;
  if (!twister.group.visible) return;
  twister.group.position.copy(twister.at);
  twister.spin += dt * 5;
  twister.streaks.offset.x -= dt * 1.6;
  twister.streaks.offset.y += dt * 0.35;
  twister.wall.opacity = 0.72 * twister.strength;
  twister.dust.material.opacity = 0.45 * twister.strength;
  twister.dust.rotation.y = twister.spin;
  twister.rings.forEach((ring, i) => { // the funnel snakes about, more the higher up it is
    const up = i / RINGS;
    ring.position.x = Math.sin(time * 0.9 + up * 3.2) * up * 9 + Math.sin(time * 2.3 + up * 9) * up * 1.5;
    ring.position.z = Math.cos(time * 0.7 + up * 2.6) * up * 7;
    ring.rotation.y = twister.spin * (1.4 - up * 0.7);
  });
  twister.seeds.forEach(([angle, up, big, roll], i) => { // boards, sheets of zinc and branches going round and up
    const y = ((up + time * 0.11 * (0.5 + big)) % 1) * TALL * 0.6, round = angle + twister.spin * (1.6 - y / TALL), out = 2 + (y / TALL) ** 1.7 * 17 + big * 3;
    place.compose(where.set(Math.cos(round) * out, y, Math.sin(round) * out), turn.setFromEuler(tilt.set(time * 3 + roll, round, time * 2 + roll)), size.set(big * 1.6, 0.06 + big * 0.1, big * 0.7).multiplyScalar(twister.strength));
    twister.bits.setMatrixAt(i, place);
  });
  twister.bits.instanceMatrix.needsUpdate = true;
}

// --- Houses that can be wrecked and rebuilt ---------------------------------------------
// A house is { x, z, w, d, meshes, walls }: every piece it is made of, and its solid walls.
// wreck() throws the pieces into a heap of rubble where it stood. Building it again puts them back, lowest first.
export function wreck(house, ground) {
  if (house.wrecked) return;
  house.wrecked = true;
  house.built = 0;
  house.fall = 0;
  house.parts ??= house.meshes.map((mesh) => ({ mesh, home: mesh.position.clone(), turned: mesh.quaternion.clone(), heap: new THREE.Vector3(), flung: new THREE.Quaternion() }));
  house.parts.sort((a, b) => a.home.y - b.home.y);
  for (const part of house.parts) {
    part.heap.set(house.x + (Math.random() - 0.5) * (house.w + 4), ground + 0.1 + Math.random() * 0.7, house.z + (Math.random() - 0.5) * (house.d + 4));
    part.flung.setFromEuler(tilt.set((Math.random() - 0.5) * 1.6, Math.random() * 6.28, (Math.random() - 0.5) * 1.6 + Math.PI / 2 * Math.round(Math.random())));
  }
  house.heights ??= house.walls.map((one) => one.height);
  house.walls.forEach((one) => { one.height = Math.min(one.height, ground + 0.45); }); // what is left of the walls: knee-high rubble
}
// Each frame: pieces of a house being torn apart fly up and round and come down in the heap;
// pieces of one being rebuilt go back where they belong, one after another. built: 0 (rubble) to 1 (finished).
export function updateWreck(house, dt) {
  if (!house.wrecked) return;
  house.fall = Math.min(1, house.fall + dt / 2.6);
  const n = house.parts.length;
  house.parts.forEach((part, i) => {
    const back = THREE.MathUtils.clamp(house.built * (n + 3) - i, 0, 1), down = house.fall;
    if (back > 0) { // being put back
      part.mesh.position.lerpVectors(part.heap, part.home, back * back * (3 - 2 * back));
      part.mesh.quaternion.slerpQuaternions(part.flung, part.turned, back);
    } else {        // torn off: up and round, then down onto the heap
      part.mesh.position.lerpVectors(part.home, part.heap, down);
      part.mesh.position.y += Math.sin(down * Math.PI) * (5 + (i % 7));
      part.mesh.position.x += Math.sin(down * 9 + i) * (1 - down) * 3;
      part.mesh.position.z += Math.cos(down * 9 + i) * (1 - down) * 3;
      part.mesh.quaternion.slerpQuaternions(part.turned, part.flung, down);
    }
  });
  if (house.built >= 1) { // finished: as good as new
    house.wrecked = false;
    for (const part of house.parts) { part.mesh.position.copy(part.home); part.mesh.quaternion.copy(part.turned); }
    house.walls.forEach((one, i) => { one.height = house.heights[i]; });
  }
}
