// Drawing fewer separate pieces. The world is built out of tens of thousands of little boxes, and a graphics card
// is far slower at drawing ten thousand small things than one big one. So once everything is built, the things that
// never move and are made of the same stuff are welded together, a neighbourhood at a time, and drawn as one.
// Nothing looks any different. The originals stay where they are (just not drawn), and are watched: the moment the
// game moves, hides or repaints one of them, its weld is undone and the pieces are drawn separately again.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CELL = 40;          // the size of a neighbourhood, in metres
const plain = THREE.Object3D.prototype.onBeforeRender, plainAfter = THREE.Object3D.prototype.onAfterRender, plainCompile = THREE.Material.prototype.onBeforeCompile;
const shown = (thing) => { for (let one = thing; one; one = one.parent) if (!one.visible) return false; return true; };
const MAPS = ['map', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'normalMap', 'alphaMap', 'envMap', 'aoMap'];
// Two materials that would draw exactly alike count as the same stuff. (Only for ordinary lit paint: glowing and
// unlit things are often lamps and signs that the game goes on to change, so each of those is its own.)
function stuff(material) {
  if (material.onBeforeCompile !== plainCompile) return material.uuid;
  if (material.isMeshBasicMaterial) return ['basic', material.color.getHex(), material.map?.uuid ?? '', material.side, material.alphaTest, material.vertexColors, material.fog, material.toneMapped].join('|'); // (a lamp that later changes colour undoes its weld: see watchBatches)
  if (!material.isMeshStandardMaterial) return material.uuid;
  return [material.type, material.color.getHex(), material.roughness, material.metalness, material.emissive.getHex(), material.emissiveIntensity, material.bumpScale, material.side, material.alphaTest, material.flatShading,
    material.vertexColors, material.envMapIntensity, material.polygonOffset, material.polygonOffsetFactor, material.clearcoat ?? 0, material.clearcoatRoughness ?? 0, ...MAPS.map((name) => material[name]?.uuid ?? '')].join('|');
}
const stamp = (mesh) => ({ world: mesh.matrixWorld.elements.slice(), position: mesh.position.clone(), turn: mesh.quaternion.clone(), size: mesh.scale.clone(), material: mesh.material, colour: mesh.material.color?.getHex() ?? 0, geometry: mesh.geometry });
function same(mesh, was) {
  if (mesh.material !== was.material || mesh.geometry !== was.geometry || (mesh.material.color?.getHex() ?? 0) !== was.colour || !shown(mesh)) return false;
  if (!mesh.position.equals(was.position) || !mesh.quaternion.equals(was.turn) || !mesh.scale.equals(was.size)) return false;
  const now = mesh.matrixWorld.elements;
  for (let i = 0; i < 16; i++) if (Math.abs(now[i] - was.world[i]) > 1e-4) return false;
  return true;
}

let candidates = null;
const steady = new Set(); // things standing in the scene that are known to stay put
const batches = [];
export const batchCount = () => batches.length;
// First look: note everything that might be welded, and exactly how it stands.
export function planBatches(scene, skip) {
  scene.updateMatrixWorld(true);
  candidates = [];
  for (const top of scene.children) {
    if (skip.has(top) || !top.visible || top.userData.batch) continue;
    let alive = false;
    top.traverse((one) => { if (one.isSkinnedMesh || one.isBone) alive = true; });
    if (alive) continue; // a person
    top.traverse((mesh) => {
      if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || Array.isArray(mesh.material) || !mesh.geometry?.attributes.position || !shown(mesh)) return;
      const material = mesh.material;
      if (!material || material.transparent || material.depthWrite === false || material.isShaderMaterial || (material.onBeforeCompile !== plainCompile && !material.userData.weldable)) return; // glass, water, glows, anything with a moving surface
      if (mesh.onBeforeRender !== plain || mesh.onAfterRender !== plainAfter || mesh.geometry.morphAttributes.position || mesh.matrixWorld.determinant() < 0) return;
      if (mesh.geometry.attributes.position.count > 20000) return;           // (big things are already one piece)
      candidates.push({ mesh, was: stamp(mesh) });
    });
  }
  return candidates.length;
}
// Second look, a few seconds later: whatever has not stirred since is welded.
export function buildBatches(scene) {
  if (!candidates) return 0;
  scene.updateMatrixWorld(true);
  const groups = new Map();
  for (const one of candidates) {
    const { mesh, was } = one;
    if (!same(mesh, was)) continue;                                           // it moves: leave it be
    { let top = mesh; while (top.parent && top.parent !== scene) top = top.parent; steady.add(top); } // (and whatever it belongs to is known to be a fixture)
    const g = mesh.geometry, e = mesh.matrixWorld.elements;
    const shape = Object.keys(g.attributes).sort().map((name) => `${name}${g.attributes[name].itemSize}${g.attributes[name].normalized ? 'n' : ''}`).join(',') + (g.index ? 'i' : '');
    const key = [stuff(mesh.material), shape, mesh.castShadow, mesh.receiveShadow, mesh.layers.mask, mesh.renderOrder, Math.floor(e[12] / CELL), Math.floor(e[14] / CELL)].join('#');
    let group = groups.get(key);
    if (!group) groups.set(key, (group = []));
    group.push(one);
  }
  candidates = null;
  let welded = 0;
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    let merged = null;
    try {
      merged = mergeGeometries(group.map(({ mesh }) => { const copy = mesh.geometry.clone(); copy.applyMatrix4(mesh.matrixWorld); for (const name of Object.keys(copy.morphAttributes)) delete copy.morphAttributes[name]; return copy; }), false);
    } catch { merged = null; }
    if (!merged) continue;
    const first = group[0].mesh, weld = new THREE.Mesh(merged, first.material);
    weld.castShadow = first.castShadow; weld.receiveShadow = first.receiveShadow; weld.renderOrder = first.renderOrder;
    weld.layers.mask = first.layers.mask;
    weld.userData.batch = true;
    weld.matrixAutoUpdate = false;
    scene.add(weld);
    for (const one of group) { one.layers = one.mesh.layers.mask; one.mesh.layers.mask = 0; one.mesh.matrixAutoUpdate = false; } // still there; no longer drawn
    const centre = merged.boundingSphere ? merged.boundingSphere.center : (merged.computeBoundingSphere(), merged.boundingSphere.center);
    batches.push({ weld, parts: group, x: centre.x, z: centre.z, reach: merged.boundingSphere.radius, at: 0 });
    welded += group.length;
  }
  return welded;
}
function undo(scene, batch) {
  batch.weld.removeFromParent();
  batch.weld.geometry.dispose();
  for (const one of batch.parts) { one.mesh.layers.mask = one.layers; one.mesh.matrixAutoUpdate = true; }
  batches.splice(batches.indexOf(batch), 1);
}
// Every frame: look over the welds near the player (all of each, so that a door there opens on time) and a few of
// the ones further off, and undo any in which something has changed.
let turn = 0;
export function watchBatches(scene, here) {
  let budget = 2500;
  for (let i = batches.length - 1; i >= 0 && budget > 0; i--) {
    const batch = batches[i], near = Math.hypot(batch.x - here.x, batch.z - here.z) < batch.reach + 30;
    if (batch.weld.parent?.userData.asleep) continue;                         // (its whole part of the world is put away: nothing there is changing)
    if (!near && (i + turn) % 24) continue;
    budget -= batch.parts.length;
    if (batch.parts.some(({ mesh, was }) => !same(mesh, was))) undo(scene, batch);
  }
  turn++;
}

// --- Places that are put away while he is somewhere else -----------------------------------------------------------
// The mainland, Jamaica and Cuba are each far out of sight of the others. Everything that belongs to a place (its
// buildings, its trees, the lamps in its shops) is gathered together, and while he is a long way off the whole lot is
// taken out of the picture: not drawn, not lit, not even looked at. It is put back, exactly as it was, well before he
// could see it again. (People, cars, the sea, the sky and anything that follows him about are left alone.)
const PLACES = [
  { name: 'mainland', holds: (box) => box.max.x < 1250, near: (p, awake) => p.x < (awake ? 2250 : 2150) && Math.hypot(p.x - 2090, p.z - 840) > (awake ? 330 : 390), generous: false },
  { name: 'jamaica', holds: (box) => box.min.x > 2450 && box.min.z > -400, near: (p, awake) => p.x > (awake ? 1400 : 1500) && Math.hypot(p.x - 2090, p.z - 840) > (awake ? 330 : 390), generous: true },
  { name: 'bahamas', holds: (box) => box.min.x > 1700 && box.max.x < 2400 && box.min.z > 500, near: (p, awake) => Math.hypot(p.x - 2090, p.z - 840) < (awake ? 1500 : 1400), generous: true },
  { name: 'cuba', holds: (box) => box.min.x > 2300 && box.max.z < -500, near: (p, awake) => Math.hypot(p.x - 2680, p.z + 930) < (awake ? 1400 : 1300), generous: true },
];
let places = null;
export function makePlaces(scene, skip) {
  const box = new THREE.Box3(), size = new THREE.Vector3();
  places = PLACES.map((place) => { const group = new THREE.Group(); group.name = place.name; scene.add(group); return { ...place, group, awake: true }; });
  let moved = 0;
  const boxes = new Map(); // how much room each thing takes up, for sorting them into neighbourhoods afterwards
  for (const top of [...scene.children]) {
    if (skip.has(top) || !top.visible || top.isCamera || places.some((place) => place.group === top) || top.userData.everywhere) continue;
    let alive = false;
    top.traverse((one) => { if (one.isSkinnedMesh || one.isBone) alive = true; });
    if (alive) continue;                                                       // a person
    const lamp = top.isPointLight || top.isSpotLight;
    if (lamp) box.setFromCenterAndSize(top.position, size.set(1, 1, 1)); else if (top.isLight) continue; else box.setFromObject(top);
    if (box.isEmpty()) continue;
    box.getSize(size);
    const biggest = Math.max(size.x, size.y, size.z);
    if (biggest > 1500 || (biggest < 0.6 && !top.userData.batch && !lamp)) continue; // the sea and the sky; and small loose things, which may be something he carries
    const place = places.find((one) => one.holds(box));
    if (!place) continue;
    const fixture = top.userData.batch || steady.has(top) || lamp;
    if (!fixture && !(place.generous && (top.isMesh || top.isGroup) && top.frustumCulled !== false && !top.material?.isShaderMaterial)) continue;
    place.group.add(top);
    if (!lamp) boxes.set(top, box.clone());
    moved++;
  }
  makeCells(boxes);
  return moved;
}
// --- Neighbourhoods that are put away while he is not looking at them ---------------------------------------------
// Each place is cut into squares, sixty metres a side, and everything standing in a square is gathered together.
// A square that is out of view (behind him, or off to the side beyond the edge of the picture) is taken out: not
// drawn, not shadowed, not even looked at. It is put back, the same frame, the moment the view swings toward it, with
// room to spare all round the edge of the picture, so it is never seen arriving. Squares close to him always stay,
// because things behind him can still throw a shadow into view.
// (The lamps inside buildings are kept out of this: a lamp coming and going would make the whole picture stutter.)
const SQUARE = 60, ALWAYS = 95, cells = []; // (ALWAYS: whatever is this near is kept even behind him, since its shadow may fall where he can see)
function makeCells(boxes) {
  const spot = new THREE.Vector3(), size = new THREE.Vector3();
  for (const place of places) {
    const lamps = [];
    for (const top of place.group.children) top.traverse((one) => { if (one !== top && (one.isPointLight || one.isSpotLight)) lamps.push(one); });
    for (const lamp of lamps) place.group.attach(lamp);                        // (a lamp keeps its spot, but now belongs to the place, not to its building)
    const squares = new Map();
    for (const top of [...place.group.children]) {
      const box = boxes.get(top);
      if (!box) continue;
      box.getSize(size);
      if (Math.max(size.x, size.z) > 150) continue;                            // roads, plazas, the ground itself: always there
      box.getCenter(spot);
      const key = Math.floor(spot.x / SQUARE) + ':' + Math.floor(spot.z / SQUARE);
      let cell = squares.get(key);
      if (!cell) { cell = { group: new THREE.Group(), place, box: new THREE.Box3(), awake: true, centre: new THREE.Vector3(), reach: 0 }; squares.set(key, cell); cells.push(cell); }
      cell.box.union(box);
      cell.group.add(top);
    }
    for (const cell of squares.values()) { cell.box.getCenter(cell.centre); cell.reach = cell.box.getSize(size).length() / 2; place.group.add(cell.group); }
  }
}
const eye = new THREE.Vector3(), gaze = new THREE.Vector3(), toward = new THREE.Vector3();
export function updateCells(camera) {
  if (!cells.length) return;
  camera.getWorldPosition(eye);
  camera.getWorldDirection(gaze);
  const up = Math.tan(camera.fov * Math.PI / 360), across = up * camera.aspect, edge = Math.atan(Math.hypot(up, across)) + 0.3; // the corner of the picture, and half a radian to spare
  for (const cell of cells) {
    if (!cell.place.awake) continue;
    const far = toward.subVectors(cell.centre, eye).length();
    const seen = far < ALWAYS + cell.reach || Math.acos(Math.max(-1, Math.min(1, toward.dot(gaze) / far))) < edge + Math.asin(Math.min(1, cell.reach / far));
    if (seen === cell.awake) continue;
    cell.awake = seen;
    cell.group.userData.asleep = !seen;
    if (seen) cell.place.group.add(cell.group); else cell.place.group.remove(cell.group);
  }
}
export const cellsAwake = () => `${cells.filter((cell) => cell.awake && cell.place.awake).length} of ${cells.length}`;
export function updatePlaces(scene, here) {
  if (!places) return;
  for (const place of places) {
    const near = place.near(here, place.awake);
    if (near === place.awake) continue;
    place.awake = near;
    place.group.userData.asleep = !near;
    if (near) scene.add(place.group); else scene.remove(place.group);
  }
}
export const placesAwake = () => (places ? places.filter((place) => place.awake).map((place) => `${place.name}:${place.group.children.length}`).join(' ') : '');
