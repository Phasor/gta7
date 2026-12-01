// A basketball court: a painted slab with a hoop at each end and two balls. Walk into a ball to pick it up;
// he bounces it as he goes. Throwing it at a hoop from close in, facing it, usually goes in. Throw it at
// somebody instead and it knocks them flat.
import * as THREE from 'three';

const WIDE = 6.5, LONG = 8.5, RIM = 3.05, RIM_OUT = 0.6, BALL = 0.125;

export function createCourt(scene, cx, cz) {
  const mat = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const box = (material, w, h, d, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(cx + x, y, cz + z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  box(mat(0x2f7fa8, 0.9), WIDE * 2, 0.08, LONG * 2, 0, 0.04, 0).castShadow = false;                        // the court: blue, with an orange key at each end
  const white = new THREE.MeshBasicMaterial({ color: 0xf4f4ee });
  const line = (w, d, x, z) => { box(white, w, 0.01, d, x, 0.086, z).castShadow = false; };
  line(WIDE * 2, 0.08, 0, -LONG); line(WIDE * 2, 0.08, 0, LONG); line(0.08, LONG * 2, -WIDE, 0); line(0.08, LONG * 2, WIDE, 0); line(WIDE * 2, 0.08, 0, 0);
  const circle = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.78, 28), white);
  circle.rotation.x = -Math.PI / 2; circle.position.set(cx, 0.087, cz); scene.add(circle);
  const hoops = [];
  for (const end of [-1, 1]) {
    box(mat(0xe0702a, 0.9), 3.6, 0.012, 4.6, 0, 0.083, end * (LONG - 2.3)).castShadow = false;             // the key
    const boardZ = end * (LONG - 0.2), rimZ = end * (LONG - 0.2 - RIM_OUT);
    box(mat(0x3a3f48, 0.5, { metalness: 0.6 }), 0.16, 3.9, 0.16, 0, 1.95, end * (LONG + 0.7));             // the post, behind the line
    box(mat(0x3a3f48, 0.5, { metalness: 0.6 }), 0.12, 0.12, 1.0, 0, 3.75, end * (LONG + 0.25));            // its arm
    box(mat(0xf4f4f0, 0.3), 1.8, 1.05, 0.05, 0, 3.55, boardZ);                                             // the backboard
    box(new THREE.MeshBasicMaterial({ color: 0xd9281e }), 0.6, 0.45, 0.012, 0, 3.3, boardZ - end * 0.03);  // the red square on it
    box(mat(0xf4f4f0, 0.3), 0.5, 0.37, 0.016, 0, 3.3, boardZ - end * 0.034);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.018, 8, 22), mat(0xe8521e, 0.4, { metalness: 0.5 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(cx, RIM, cz + rimZ); scene.add(rim);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.14, 0.42, 12, 3, true), new THREE.MeshBasicMaterial({ color: 0xf4f4f0, wireframe: true }));
    net.position.set(cx, RIM - 0.22, cz + rimZ); scene.add(net);
    hoops.push({ x: cx, z: cz + rimZ, boardZ: cz + boardZ, end, net });
  }
  // The balls: orange, with black seams.
  const skin = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 64;
    const ink = canvas.getContext('2d');
    ink.fillStyle = '#e0702a'; ink.fillRect(0, 0, 128, 64);
    ink.strokeStyle = '#1a1208'; ink.lineWidth = 2.5;
    for (const x of [0, 32, 64, 96, 128]) { ink.beginPath(); ink.moveTo(x, 0); ink.lineTo(x, 64); ink.stroke(); }
    ink.beginPath(); ink.moveTo(0, 32); ink.lineTo(128, 32); ink.stroke();
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    return picture;
  })();
  const balls = [-1.5, 1.5].map((offset) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(BALL, 16, 12), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.7 }));
    mesh.castShadow = true;
    mesh.position.set(cx + offset, 0.08 + BALL, cz);
    scene.add(mesh);
    return { mesh, speed: new THREE.Vector3(), home: mesh.position.clone(), cool: 0, spin: 0 };
  });
  return { cx, cz, hoops, balls, held: null, score: 0, bounce: 0, floor: 0.08 };
}

const reach = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
// One frame. me: { position, facing, moving, shoot, playing }. people: everybody a ball might hit ([{ x, y, z, who }]).
// Returns what happened, if anything: { score: true }, { hit: who }, { picked: true }, { thrown: true } or { bounce: true }.
export function updateCourt(game, dt, me, people) {
  let happened = null;
  for (const ball of game.balls) {
    ball.cool -= dt;
    const at = ball.mesh.position, speed = ball.speed;
    if (game.held === ball) {
      if (!me.playing) { game.held = null; speed.set(0, 0, 0); continue; } // (he got into a car, or was knocked down: he drops it)
      // In his hands: out in front of him, and bounced off the ground as he moves.
      game.bounce += dt * (me.moving ? 9 : 0);
      const fx = Math.sin(me.facing), fz = Math.cos(me.facing), low = me.moving ? Math.abs(Math.cos(game.bounce)) : 1;
      at.set(me.position.x + fx * 0.36 + fz * 0.18, me.position.y + 0.14 + low * 0.92, me.position.z + fz * 0.36 - fx * 0.18);
      if (me.moving && Math.floor(game.bounce / Math.PI - 0.5) !== Math.floor((game.bounce - dt * 9) / Math.PI - 0.5)) happened = { bounce: true };
      if (me.shoot) { // the throw: at the hoop, if he is facing one from a sensible distance; otherwise just hard, the way he is facing
        game.held = null;
        ball.cool = 0.6;
        at.y = me.position.y + 1.95;
        const hoop = game.hoops.find((one) => { const far = reach(one.x, one.z, at.x, at.z); return far > 1 && far < 11 && ((one.x - at.x) * fx + (one.z - at.z) * fz) / far > 0.82; });
        if (hoop) {
          const far = reach(hoop.x, hoop.z, at.x, at.z), time = 0.6 + far * 0.075, wild = far * 0.035;
          const toX = hoop.x + (Math.random() - 0.5) * wild * 2, toZ = hoop.z + (Math.random() - 0.5) * wild * 2;  // (the further out, the more it can miss by)
          speed.set((toX - at.x) / time, (RIM + 0.12 - at.y + 4.9 * time * time) / time, (toZ - at.z) / time);
        } else speed.set(fx * 11, 3.6, fz * 11);
        happened = { thrown: true };
      }
      continue;
    }
    // Loose: it flies, drops, bounces and rolls.
    const before = at.y;
    speed.y -= 9.8 * dt;
    at.addScaledVector(speed, dt);
    ball.mesh.rotation.x += speed.z * dt / BALL; ball.mesh.rotation.z -= speed.x * dt / BALL;
    const ground = Math.abs(at.x - game.cx) < WIDE && Math.abs(at.z - game.cz) < LONG ? game.floor : 0;
    if (at.y < ground + BALL) {
      at.y = ground + BALL;
      if (speed.y < -1.2) { speed.y = -speed.y * 0.72; happened ??= { bounce: true }; } else speed.y = 0;
      const drag = Math.exp(-1.6 * dt);
      speed.x *= drag; speed.z *= drag;
    }
    for (const hoop of game.hoops) {
      // Off the backboard.
      if (Math.abs(at.x - hoop.x) < 0.95 && at.y > 2.95 && at.y < 4.15 && (at.z - hoop.boardZ) * hoop.end > -BALL && (at.z - hoop.boardZ) * hoop.end < 0.3 && speed.z * hoop.end > 0) {
        at.z = hoop.boardZ - hoop.end * BALL; speed.z *= -0.55; speed.x *= 0.8;
      }
      // Through the hoop (coming down), or off its rim.
      if (before >= RIM && at.y < RIM && speed.y < 0) {
        const off = reach(hoop.x, hoop.z, at.x, at.z);
        if (off < 0.19) { game.score++; speed.x *= 0.25; speed.z *= 0.25; hoop.swish = 0.5; happened = { score: true }; }
        else if (off < 0.36) { speed.y = Math.abs(speed.y) * 0.45; speed.x += (at.x - hoop.x) / off * 1.6; speed.z += (at.z - hoop.z) / off * 1.6; }
      }
    }
    // Hitting somebody: a hard throw puts them on the floor.
    const pace = speed.length();
    if (pace > 5.5 && ball.cool < 0.45) {
      for (const one of people) {
        if (reach(one.x, one.z, at.x, at.z) < 0.5 && at.y > one.y + 0.25 && at.y < one.y + 1.95) {
          speed.x *= -0.35; speed.z *= -0.35; speed.y = 2.5;
          ball.cool = 0.8;
          happened = { hit: one.who };
          break;
        }
      }
    }
    // Picking one up: walk into it with empty hands.
    if (!game.held && me.playing && ball.cool <= 0 && pace < 7 && at.y < me.position.y + 1.3 && reach(me.position.x, me.position.z, at.x, at.z) < 0.6) { game.held = ball; happened = { picked: true }; }
    // Lost (rolled miles away, or into the sea): it turns up back on the court.
    if (reach(at.x, at.z, game.cx, game.cz) > 70 || at.x > game.cx + 48) { at.copy(ball.home); speed.set(0, 0, 0); }
  }
  for (const hoop of game.hoops) { hoop.swish = Math.max(0, (hoop.swish || 0) - dt); hoop.net.scale.y = 1 + Math.sin(hoop.swish * 20) * hoop.swish * 0.5; } // the net jumps as the ball drops through
  return happened;
}
