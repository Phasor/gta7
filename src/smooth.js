// Nothing in the real world has perfectly sharp edges. Once everything has been built, this goes through the whole
// game and takes the hard corners off whatever is made of plain boxes and would not be a sharp box in real life:
// cars, furniture, counters, posts, machines, boats, signs' frames. The edges are rounded over and catch the light,
// the way a real edge does. Big flat things (walls, floors, roads, whole buildings) and very thin ones are left alone,
// so walls still meet cleanly. It costs nothing while playing: the same number of corners, a few more triangles.
import * as THREE from 'three';

const made = new Map();
function rounded(w, h, d, r) {
  const name = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (made.has(name)) return made.get(name);
  const shape = new THREE.BoxGeometry(w, h, d), spots = shape.attributes.position, ways = shape.attributes.normal, find = {};
  const mark = (v) => (v > 0 ? '+' : '-'), at = (i) => [spots.getX(i), spots.getY(i), spots.getZ(i)];
  for (let i = 0; i < spots.count; i++) {
    const way = [ways.getX(i), ways.getY(i), ways.getZ(i)], p = at(i), axis = way.findIndex((n) => Math.abs(n) > 0.5);
    for (let k = 0; k < 3; k++) if (k !== axis) p[k] -= Math.sign(p[k]) * r;   // each face is drawn in from its edges...
    spots.setXYZ(i, p[0], p[1], p[2]);
    find[axis + mark(p[0]) + mark(p[1]) + mark(p[2])] = i;
  }
  const corner = (axis, signs) => find[axis + mark(signs[0]) + mark(signs[1]) + mark(signs[2])], extra = [];
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const sa of [-1, 1]) for (const sb of [-1, 1]) { // ...and a strip is laid along every edge, between the two faces...
    const low = [0, 0, 0], high = [0, 0, 0];
    low[a] = high[a] = sa; low[b] = high[b] = sb; low[c] = -1; high[c] = 1;
    extra.push([corner(a, low), corner(a, high), corner(b, low)], [corner(a, high), corner(b, high), corner(b, low)]);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) extra.push([corner(0, [sx, sy, sz]), corner(1, [sx, sy, sz]), corner(2, [sx, sy, sz])]); // ...and a little triangle over every corner
  const index = Array.from(shape.index.array), u = new THREE.Vector3(), v = new THREE.Vector3(), p0 = new THREE.Vector3();
  for (const [i, j, k] of extra) {
    p0.fromArray(at(i)); u.fromArray(at(j)).sub(p0); v.fromArray(at(k)).sub(p0);
    if (u.cross(v).dot(p0) < 0) index.push(i, k, j); else index.push(i, j, k); // (facing outward)
  }
  shape.setIndex(index);
  shape.clearGroups();
  made.set(name, shape);
  return shape;
}

export function smoothBlocks(scene, leave = new Set()) {
  let count = 0;
  const kept = (part) => { for (let one = part; one; one = one.parent) if (leave.has(one)) return true; return false; }; /* cars and other vehicles keep the shape they were built with */
  scene.traverse((part) => {
    if (!part.isMesh || part.isSkinnedMesh || Array.isArray(part.material) || part.userData.sharp || part.geometry?.type !== 'BoxGeometry' || kept(part)) return;
    const { width, height, depth } = part.geometry.parameters, [thin, middle] = [width, height, depth].sort((x, y) => x - y);
    if (!(thin >= 0.06) || middle > 3) return;                                  // too thin to have an edge worth rounding, or a wall, floor or building
    part.geometry = rounded(width, height, depth, Math.min(thin * 0.24, 0.14));
    count++;
  });
  return count;
}
