// A kick-about: a tiny football pitch with two goals, a ball, and five players who are always at it.
// There is a keeper in each goal; one Red and two Blues play out. Walk on and you are the second Red.
import * as THREE from 'three';

const LONG = 12, WIDE = 6.5, MOUTH = 1.8, BAR = 2;   // half the pitch's length and width, half the width of a goal, the height of its bar
const RUN = 4.3, KEEPER_RUN = 3.3, BALL = 0.22;

export function createFootball(scene, cx, cz, y) {
  const paint = new THREE.MeshBasicMaterial({ color: 0xf4f4ee }), post = new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.4 });
  const flat = (w, d, x, z) => { const line = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), paint); line.position.set(cx + x, y + 0.012, cz + z); scene.add(line); };
  flat(LONG * 2, 0.1, 0, -WIDE); flat(LONG * 2, 0.1, 0, WIDE); flat(0.1, WIDE * 2, -LONG, 0); flat(0.1, WIDE * 2, LONG, 0); flat(0.1, WIDE * 2, 0, 0); // touchlines, goal lines, halfway
  const circle = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.0, 28), paint);
  circle.rotation.x = -Math.PI / 2;
  circle.position.set(cx, y + 0.014, cz);
  scene.add(circle);
  for (const end of [-1, 1]) { flat(0.1, MOUTH * 2 + 3, end * (LONG - 3), 0); flat(3, 0.1, end * (LONG - 1.5), -MOUTH - 1.5); flat(3, 0.1, end * (LONG - 1.5), MOUTH + 1.5); } // the goal areas
  // The goals: two posts and a bar, and a net behind.
  const netPicture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ink = canvas.getContext('2d');
    ink.strokeStyle = 'rgba(255,255,255,0.9)'; ink.lineWidth = 2;
    for (let i = 0; i <= 64; i += 8) { ink.beginPath(); ink.moveTo(i, 0); ink.lineTo(i, 64); ink.moveTo(0, i); ink.lineTo(64, i); ink.stroke(); }
    const picture = new THREE.CanvasTexture(canvas);
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    picture.repeat.set(4, 2);
    return picture;
  })();
  const net = new THREE.MeshBasicMaterial({ map: netPicture, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) { const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, BAR, 8), post); upright.position.set(cx + end * LONG, y + BAR / 2, cz + side * MOUTH); upright.castShadow = true; scene.add(upright); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, MOUTH * 2 + 0.1, 8), post);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(cx + end * LONG, y + BAR, cz);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(MOUTH * 2, BAR), net);
    back.rotation.y = Math.PI / 2;
    back.position.set(cx + end * (LONG + 1.1), y + BAR / 2, cz);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(1.1, MOUTH * 2), net);
    top.rotation.x = -Math.PI / 2;
    top.position.set(cx + end * (LONG + 0.55), y + BAR, cz);
    scene.add(bar, back, top);
    for (const side of [-1, 1]) { const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.1, BAR), net); wing.position.set(cx + end * (LONG + 0.55), y + BAR / 2, cz + side * MOUTH); scene.add(wing); }
  }
  // The ball: white with black patches.
  const skin = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 64;
    const ink = canvas.getContext('2d');
    ink.fillStyle = '#f6f6f2'; ink.fillRect(0, 0, 128, 64);
    ink.fillStyle = '#16181c';
    for (const [px, py] of [[16, 14], [48, 34], [80, 14], [112, 34], [16, 52], [80, 52], [48, 2], [112, 2]]) { ink.beginPath(); for (let k = 0; k < 5; k++) ink.lineTo(px + Math.cos(k * 1.2566 - 1.57) * 9, py + Math.sin(k * 1.2566 - 1.57) * 8); ink.fill(); }
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    return picture;
  })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 16, 12), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.5 }));
  ball.castShadow = true;
  ball.position.set(cx, y + BALL, cz);
  scene.add(ball);
  // The five players. Reds shoot at the east goal, Blues at the west.
  const man = (x, z, name, dye, team, keeper, skin) => ({ x: cx + x, z: cz + z, facing: team === 'red' ? Math.PI / 2 : -Math.PI / 2, name, dye, team, keeper, skin, runner: true, footballer: true });
  const spots = [
    man(-LONG + 0.6, 0, 'Bigga the keeper', 'spike', 'red', true, 'dark'),
    man(LONG - 0.6, 0, 'Stretch the keeper', 'joe', 'blue', true, 'tan'),
    man(-3, 1.5, 'Ricardo', 'lifeguard', 'red', false, 'dark'),
    man(3, -2, 'Shaggy', 'doctor', 'blue', false, 'dark'),
    man(5, 2.5, 'Little Dre', 'doctor', 'blue', false, 'tan'),
  ];
  return { cx, cz, y, ball, spots, speed: new THREE.Vector3(), score: [0, 0], pause: 1, wait: spots.map(() => 0), meWait: 0, idle: 0 };
}

const reach = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
function kickOff(game, bodies) {
  game.ball.position.set(game.cx, game.y + BALL, game.cz);
  game.speed.set(0, 0, 0);
  bodies.forEach((body, i) => { body.group.position.set(game.spots[i].x, game.y, game.spots[i].z); body.group.rotation.y = game.spots[i].facing; body.running = false; });
}
// One frame of the game. bodies: the five players, in the order of game.spots. me: where the player is and how
// he is moving ({ position, vx, vz, facing, shoot, playing }). Returns what just happened, if anything:
// { goal: 'red' | 'blue' }, { kick: true } or { won: 'red' | 'blue' }.
export function updateFootball(game, dt, bodies, me) {
  const { ball, speed, cx, cz, y } = game;
  let happened = null;
  if (game.pause > 0) { // after a goal: everybody back to their places
    game.pause -= dt;
    if (game.pause <= 0) kickOff(game, bodies);
    else { bodies.forEach((body) => { body.running = false; }); return null; }
  }
  // The ball: it rolls, slows, drops, bounces off the edges of the pitch, and goes in the goals.
  speed.y -= 9.8 * dt;
  ball.position.addScaledVector(speed, dt);
  if (ball.position.y < y + BALL) { ball.position.y = y + BALL; speed.y = speed.y < -1.5 ? -speed.y * 0.5 : 0; }
  const drag = Math.exp(-(ball.position.y > y + BALL + 0.02 ? 0.25 : 1.0) * dt);
  speed.x *= drag; speed.z *= drag;
  ball.rotation.z -= speed.x * dt / BALL; ball.rotation.x += speed.z * dt / BALL;
  const bx = ball.position.x - cx, bz = ball.position.z - cz;
  if (Math.abs(bz) > WIDE) { ball.position.z = cz + Math.sign(bz) * WIDE; speed.z *= -0.7; }
  if (Math.abs(bx) > LONG) {
    if (Math.abs(bz) < MOUTH - 0.1 && ball.position.y < y + BAR) { // in!
      const scorer = bx > 0 ? 'red' : 'blue';
      game.score[bx > 0 ? 0 : 1]++;
      game.pause = 2.6;
      speed.multiplyScalar(0.15);
      happened = { goal: scorer };
      if (Math.max(...game.score) >= 5) { happened.won = scorer; happened.final = game.score.slice(); game.score = [0, 0]; }
      return happened;
    }
    ball.position.x = cx + Math.sign(bx) * LONG; speed.x *= -0.7;
  }
  const low = ball.position.y < y + 0.7;
  const strike = (toX, toZ, power, loft = 1.2) => { const far = reach(toX, toZ, ball.position.x, ball.position.z) || 1; speed.set((toX - ball.position.x) / far * power, loft, (toZ - ball.position.z) / far * power); happened = { kick: true }; };

  // The player: running into the ball pushes it along in front of him; a kick sends it where he is facing.
  game.meWait -= dt;
  const mine = me.playing && Math.abs(me.position.x - cx) < LONG + 3 && Math.abs(me.position.z - cz) < WIDE + 3;
  if (mine && low) {
    const far = reach(me.position.x, me.position.z, ball.position.x, ball.position.z), pace = Math.hypot(me.vx, me.vz);
    if (me.shoot && far < 1.5) { strike(ball.position.x + Math.sin(me.facing) * 10, ball.position.z + Math.cos(me.facing) * 10, 15, 2.6); game.meWait = 0.4; }
    else if (far < 0.6 && pace > 0.6 && game.meWait <= 0) { speed.x = me.vx * 1.25 + me.vx / pace * 1.2; speed.z = me.vz * 1.25 + me.vz / pace * 1.2; }
  }

  // The players. On each side whoever is nearest goes for the ball; the other finds space. Keepers guard their lines.
  const near = { red: Infinity, blue: Infinity };
  bodies.forEach((body, i) => { const spot = game.spots[i]; if (!spot.keeper) near[spot.team] = Math.min(near[spot.team], reach(body.group.position.x, body.group.position.z, ball.position.x, ball.position.z)); });
  const meFar = mine ? reach(me.position.x, me.position.z, ball.position.x, ball.position.z) : Infinity;
  bodies.forEach((body, i) => {
    const spot = game.spots[i], place = body.group.position, attack = spot.team === 'red' ? 1 : -1, far = reach(place.x, place.z, ball.position.x, ball.position.z);
    game.wait[i] -= dt;
    let toX, toZ, pace = RUN;
    if (spot.keeper) {
      toX = cx - attack * (LONG - 0.6);
      toZ = cz + THREE.MathUtils.clamp(ball.position.z - cz, -MOUTH + 0.3, MOUTH - 0.3);
      pace = KEEPER_RUN;
      if (far < 1.0 && low && game.wait[i] <= 0) { strike(cx + attack * 2, cz + (Math.random() - 0.5) * 9, 11, 3); game.wait[i] = 0.9; } // a save, and a clearance
    } else {
      const chasing = far <= near[spot.team] + 0.01 && !(spot.team === 'red' && meFar < far - 0.5); // (a Red leaves it to the player if he is nearer)
      if (chasing) { toX = ball.position.x - attack * 0.25; toZ = ball.position.z; }
      else if (spot.team === 'red') { toX = THREE.MathUtils.clamp(ball.position.x + 4, cx - LONG + 2, cx + LONG - 2.5); toZ = cz + (ball.position.z > cz ? -2.5 : 2.5); }
      else { toX = THREE.MathUtils.clamp(ball.position.x + 4.5 - (i % 2) * 1.5, cx - LONG + 2, cx + LONG - 2); toZ = cz + (ball.position.z - cz) * 0.5 + (i % 2 ? 1.5 : -1.5); }
      if (far < 0.65 && low && game.wait[i] <= 0) { // on the ball: shoot if the goal is near, otherwise knock it on up the pitch
        const goalX = cx + attack * LONG, close = Math.abs(goalX - place.x) < 9;
        strike(goalX, cz + (Math.random() - 0.5) * (close ? MOUTH * 2.6 : 8), close ? 11 + Math.random() * 3 : 7 + Math.random() * 2, close ? 1.5 : 0.8);
        game.wait[i] = 0.7;
      }
    }
    const dx = toX - place.x, dz = toZ - place.z, left = Math.hypot(dx, dz);
    if (left > 0.15) {
      const stride = Math.min(left, pace * dt);
      place.x += dx / left * stride; place.z += dz / left * stride;
      body.group.rotation.y = Math.atan2(dx, dz);
      body.running = left > 0.5;
    } else { body.running = false; body.group.rotation.y = Math.atan2(ball.position.x - place.x, ball.position.z - place.z); }
    place.y = y;
  });
  // If the ball has died somewhere nobody is getting to, it goes back to the middle.
  game.idle = speed.lengthSq() < 0.05 && Math.min(near.red, near.blue, meFar) > 6 ? game.idle + dt : 0;
  if (game.idle > 5) { game.idle = 0; game.pause = 0.01; }
  return happened;
}
export const pitchSize = { LONG, WIDE };
