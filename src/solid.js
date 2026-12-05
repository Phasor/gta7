// Making the world solid. The walls of buildings have always been solid; this finds everything else that is drawn
// and stands in the way (benches, bins, lamp posts, signs, tables, shelves, beds, plants, fences...) and makes the
// player walk round it instead of through it. It also keeps him out of other people and out of cars.
import * as THREE from 'three';
import { obstacles, floorAt, waterDepthAt, sea } from './world.js';

export const solids = []; // { minX, maxX, minZ, maxZ, bottom, top, mesh, at }
const box = new THREE.Box3(), corner = new THREE.Vector3(), spot = new THREE.Vector3(), basis = new THREE.Matrix4(), part = new THREE.Matrix4();
const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
const STEP = 0.4, TALL = 1.75; // he steps over anything lower than this; anything starting above his head he walks under

function consider(mesh, world, instanced) {
  if (mesh.userData.noSolid) return;                                         // (a ramp: something to go up, not to bump into)
  const shape = mesh.geometry;
  if (!shape.boundingBox) shape.computeBoundingBox();
  box.copy(shape.boundingBox).applyMatrix4(world);
  const w = box.max.x - box.min.x, d = box.max.z - box.min.z, tall = box.max.y - box.min.y;
  if (!(tall >= 0.3) || (w < 0.1 && d < 0.1) || (w > 30 && d > 30) || w * d > 900 || box.max.y < 0.3) return; // flat on the ground, a wire, or the ground itself
  // Which way up is it? Leaning things (ramps, sloping roofs, fallen things) are left alone; so is anything big
  // that has been turned at an angle, because the upright box round it would be far bigger than it is.
  world.extractBasis(ax, ay, az);
  const squareOn = (v) => { const len = v.length() || 1; return Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) / len > 0.995; };
  if (!squareOn(ay)) return;
  if ((!squareOn(ax) || !squareOn(az)) && w * d > 16 && shape.type !== 'CylinderGeometry' && shape.type !== 'ConeGeometry' && shape.type !== 'SphereGeometry') return;
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  // Out on the water (boats, the piles under a jetty): not this file's business.
  spot.set(cx, 0, cz);
  if (sea.active && cx > sea.x && waterDepthAt(spot) > 0.3) return;
  // Something he can stand on (a floor, a deck, a step) is not in his way.
  for (const [sx, sz] of [[cx, cz], [box.min.x + w * 0.2, box.min.z + d * 0.2], [box.max.x - w * 0.2, box.max.z - d * 0.2], [box.min.x + w * 0.2, box.max.z - d * 0.2], [box.max.x - w * 0.2, box.min.z + d * 0.2]]) {
    spot.set(sx, box.max.y + 0.05, sz);
    if (floorAt(spot) >= box.max.y - 0.12) return;
  }
  // Already solid (it is inside a wall, or is one)?
  for (const o of obstacles) if (cx > o.minX - 0.15 && cx < o.maxX + 0.15 && cz > o.minZ - 0.15 && cz < o.maxZ + 0.15 && o.height > box.min.y + 0.2 && o.base < box.max.y) return;
  solids.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z, bottom: box.min.y, top: box.max.y, mesh: instanced ? null : mesh, at: instanced ? null : new THREE.Vector3().setFromMatrixPosition(world) });
}
const shown = (thing) => { for (let one = thing; one; one = one.parent) if (!one.visible) return false; return true; };

// Go through everything in the scene, once, and note what is solid. skip: things that move (cars, people).
export function buildSolids(scene, skip) {
  scene.updateMatrixWorld(true);
  for (const top of scene.children) {
    if (skip.has(top) || !top.visible) continue;
    let alive = false;
    top.traverse((one) => { if (one.isSkinnedMesh || one.isBone) alive = true; });
    if (alive) continue;                                                     // a person
    top.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.geometry || !shown(mesh)) return;
      const paint = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!paint || paint.depthWrite === false || (paint.transparent && paint.opacity < 0.3) || paint.isShaderMaterial) return; // water, glows, marks on the ground
      if (mesh.isInstancedMesh) {
        if (mesh.count > 600) return;                                         // (blades of grass, window sills)
        for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, part); consider(mesh, basis.multiplyMatrices(mesh.matrixWorld, part), true); }
      } else consider(mesh, mesh.matrixWorld, false);
    });
  }
  return solids.length;
}

// Slide somebody standing at `position` out of anything solid.
export function pushOutSolids(position, radius) {
  for (let i = solids.length - 1; i >= 0; i--) {
    const o = solids[i];
    if (position.x <= o.minX - radius || position.x >= o.maxX + radius || position.z <= o.minZ - radius || position.z >= o.maxZ + radius) continue;
    if (o.top <= position.y + STEP || o.bottom >= position.y + TALL) continue; // he steps over it, or walks under it
    if (o.mesh && (!shown(o.mesh) || o.mesh.getWorldPosition(corner).distanceToSquared(o.at) > 0.01)) { solids.splice(i, 1); continue; } // it has moved, or gone: it is not there any more
    const left = position.x - (o.minX - radius), right = (o.maxX + radius) - position.x, back = position.z - (o.minZ - radius), front = (o.maxZ + radius) - position.z;
    const nearest = Math.min(left, right, back, front);
    if (nearest === left) position.x = o.minX - radius;
    else if (nearest === right) position.x = o.maxX + radius;
    else if (nearest === back) position.z = o.minZ - radius;
    else position.z = o.maxZ + radius;
  }
}
// ...out of a person standing at `other`...
export function pushOutPerson(position, other, apart = 0.55) {
  if (Math.abs(other.y - position.y) > 1.2) return;
  const dx = position.x - other.x, dz = position.z - other.z, gap = Math.hypot(dx, dz);
  if (gap >= apart) return;
  if (gap < 1e-4) { position.x += apart; return; }
  position.x = other.x + dx / gap * apart;
  position.z = other.z + dz / gap * apart;
}
// ...and out of a car: a box of this half-width and half-length, turned to the car's heading.
export function pushOutCar(position, car, heading, halfWide, halfLong, radius = 0.3) {
  if (Math.abs(car.y - position.y) > 1.5) return;
  const dx = position.x - car.x, dz = position.z - car.z;
  if (Math.abs(dx) > halfLong + 1 && Math.abs(dz) > halfLong + 1) return;
  const sin = Math.sin(heading), cos = Math.cos(heading);
  let along = dx * sin + dz * cos, across = dx * cos - dz * sin;
  const overLong = halfLong + radius - Math.abs(along), overWide = halfWide + radius - Math.abs(across);
  if (overLong <= 0 || overWide <= 0) return;
  if (overWide < overLong) across = Math.sign(across || 1) * (halfWide + radius);
  else along = Math.sign(along || 1) * (halfLong + radius);
  position.x = car.x + along * sin + across * cos;
  position.z = car.z + along * cos - across * sin;
}

// For checking: draw a red box round everything that has been made solid.
export function showSolids(scene) {
  for (const o of solids) scene.add(new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(o.minX, o.bottom, o.minZ), new THREE.Vector3(o.maxX, o.top, o.maxZ)), 0xff2020));
}
