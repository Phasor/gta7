// Gator Arcade, on Brew St next to the barber: a small room with three machines, a coin a go.
// The three games are this game's own: Gator Gobble (a maze chase), Bat & Ball, and Brew St Brawl (a one-on-one fight).
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior } from './world.js';
import { block, canvasTexture } from './house.js';
import { label } from './store.js';

const SLAB = 0.15;
export const ARCADE_GAMES = ['GATOR GOBBLE', 'BAT & BALL', 'BREW ST BRAWL'];

export function createArcade(scene, x, z) {
  // Laid out facing +Z, then turned to face Brew St (west).
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = -Math.PI / 2;
  scene.add(group);
  const place = (lx, lz) => [x - lz, z + lx];
  const solid = (lx, lz, w, d, height) => { const [wx, wz] = place(lx, lz); return addObstacle(wx - d / 2, wx + d / 2, wz - w / 2, wz + w / 2, height); };
  const plain = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const put = (material, w, h, d, px, y, pz) => block(group, material, w, h, d, px, SLAB + y, pz);
  const sign = (text, small, background, ink, w = 512, h = 128) => new THREE.MeshBasicMaterial({ map: label(text, small, background, ink, w, h) });
  const W = 6, D = 8, H = 3.1, fz = D / 2 - 0.1;
  const wall = plain(0x1b2440, 0.9), trim = plain(0xf2c21e, 0.5), dark = plain(0x14161c, 0.6);
  const carpet = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(128, (ctx, s) => { // dark carpet scattered with bright shapes
    ctx.fillStyle = '#141a2e'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = ['#f2c21e', '#2aa8ff', '#3fd07a', '#ff7a1e'][i % 4]; const px = Math.random() * s, py = Math.random() * s; if (i % 3) ctx.fillRect(px, py, 5, 5); else { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 7, py + 3); ctx.lineTo(px + 2, py + 8); ctx.fill(); } }
  }, 3, 4) });
  block(group, plain(0xb9b3a6, 1), W + 0.3, SLAB, D + 0.3, 0, SLAB / 2, 0);
  put(carpet, W - 0.4, 0.02, D - 0.4, 0, 0.01, 0).castShadow = false;
  put(wall, W, H, 0.2, 0, H / 2, -D / 2 + 0.1);
  put(wall, 0.2, H, D, -W / 2 + 0.1, H / 2, 0);
  put(wall, 0.2, H, D, W / 2 - 0.1, H / 2, 0);
  put(wall, 2.1, H, 0.2, -1.95, H / 2, fz); put(wall, 2.1, H, 0.2, 1.95, H / 2, fz);                  // the front, with the doorway left open in the middle
  put(wall, W, H - 2.4, 0.2, 0, 2.4 + (H - 2.4) / 2, fz);
  put(plain(0x10131c, 0.7), W + 0.4, 0.2, D + 0.4, 0, H + 0.1, 0);
  put(trim, W + 0.06, 0.12, 0.05, 0, H - 0.1, D / 2 + 0.02);
  put(sign('GATOR ARCADE', 'G$ 1 A GAME  ·  3 MACHINES', '#10131c', '#ffd23a', 1024, 224), 5.0, 1.1, 0.12, 0, H + 0.75, D / 2 - 0.1);
  put(sign('OPEN', 'COME IN', '#1a8a3a', '#ffffff', 256, 128), 0.8, 0.4, 0.03, 1.9, 1.6, fz + 0.12);
  for (const lx of [-1.95, 1.95]) put(new THREE.MeshBasicMaterial({ color: 0x2aa8ff }), 0.06, 2.2, 0.06, lx * 0.52, 1.2, fz + 0.12); // blue tubes either side of the door
  // The three machines along the back wall.
  const cabinets = ARCADE_GAMES.map((name, i) => {
    const lx = -1.85 + i * 1.85, lz = -D / 2 + 0.65, side = plain([0xc0281e, 0x1c5fd0, 0x2a9a4a][i], 0.5);
    put(dark, 0.8, 1.85, 0.75, lx, 0.925, lz);
    for (const edge of [-1, 1]) put(side, 0.04, 1.85, 0.8, lx + edge * 0.42, 0.925, lz + 0.02);
    put(sign(name, null, '#10131c', ['#ffd23a', '#7fd4ff', '#ff9a3a'][i], 512, 128), 0.78, 0.26, 0.04, lx, 1.68, lz + 0.39);       // its name, lit up along the top
    const screen = put(new THREE.MeshBasicMaterial({ map: screenArt(i) }), 0.66, 0.5, 0.03, lx, 1.25, lz + 0.36);
    screen.rotation.x = -0.22;
    const panel = put(plain(0x2a2d36, 0.5), 0.78, 0.06, 0.36, lx, 0.88, lz + 0.5);
    panel.rotation.x = 0.2;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), plain(0xc9ccd0, 0.3, { metalness: 0.8 })); stick.position.set(lx - 0.18, SLAB + 0.96, lz + 0.5); group.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), plain(0xc0281e, 0.4)); knob.position.set(lx - 0.18, SLAB + 1.02, lz + 0.5); group.add(knob);
    for (let b = 0; b < 3; b++) { const button = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), plain([0xf2c21e, 0x2aa8ff, 0x3fd07a][b], 0.4)); button.position.set(lx + 0.05 + b * 0.09, SLAB + 0.93, lz + 0.52); group.add(button); }
    put(plain(0x8a8f96, 0.4, { metalness: 0.6 }), 0.1, 0.14, 0.02, lx, 0.55, lz + 0.385);                                        // the coin slot
    solid(lx, lz + 0.1, 0.9, 1.0, 2.0);
    const [wx, wz] = place(lx, lz + 1.15);
    return { x: wx, z: wz, name };
  });
  put(plain(0x6b4a30, 0.6), 0.45, 0.45, 1.8, W / 2 - 0.5, 0.23, 1.6); solid(W / 2 - 0.5, 1.6, 0.45, 1.8, 0.6);                    // a bench to wait on
  for (const lz of [-1.6, 1.4]) put(new THREE.MeshBasicMaterial({ color: 0xbfd8ff }), 1.4, 0.04, 0.2, 0, H - 0.03, lz);
  const glow = new THREE.PointLight(0x9fc4ff, 16, 11, 1.5);
  glow.position.set(0, SLAB + H - 0.6, 0);
  group.add(glow);
  solid(0, -D / 2 + 0.1, W, 0.2, H + 1);
  solid(-W / 2 + 0.1, 0, 0.2, D, H + 1);
  solid(W / 2 - 0.1, 0, 0.2, D, H + 1);
  solid(-1.95, fz, 2.1, 0.2, H + 1);
  solid(1.95, fz, 2.1, 0.2, H + 1);
  addFloor(x - D / 2 - 0.15, x + D / 2 + 0.15, z - W / 2 - 0.15, z + W / 2 + 0.15, SLAB);
  addInterior(x - D / 2 + 0.3, x + D / 2 - 0.3, z - W / 2 + 0.3, z + W / 2 - 0.3, SLAB + H);
  return { cabinets, facing: Math.PI / 2 };
}
// What shows on a machine's screen while nobody is playing it.
function screenArt(game) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, 128, 96);
  if (game === 0) { ctx.fillStyle = '#1c3fb0'; for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 24, 20 + (i % 2) * 30, 14, 26); ctx.fillStyle = '#fff'; for (let i = 0; i < 12; i++) ctx.fillRect(8 + i * 10, 14, 2, 2); ctx.fillStyle = '#3fd07a'; ctx.fillRect(56, 70, 16, 8); ctx.fillStyle = '#e0452f'; ctx.fillRect(96, 68, 10, 8); }
  else if (game === 1) { ctx.fillStyle = '#fff'; ctx.fillRect(8, 30, 4, 22); ctx.fillRect(116, 44, 4, 22); ctx.fillRect(70, 40, 4, 4); for (let y = 2; y < 96; y += 10) ctx.fillRect(63, y, 2, 5); }
  else { ctx.fillStyle = '#2a2d36'; ctx.fillRect(0, 76, 128, 20); ctx.fillStyle = '#e8e6de'; ctx.fillRect(34, 40, 10, 36); ctx.fillStyle = '#ff7a1e'; ctx.fillRect(84, 40, 10, 36); ctx.fillStyle = '#3fd07a'; ctx.fillRect(6, 6, 50, 5); ctx.fillRect(72, 6, 50, 5); }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.magFilter = THREE.NearestFilter;
  return picture;
}

// --- The games themselves: drawn on a screen laid over the picture, and played with the keyboard ---
const SW = 640, SH = 480;
export function createArcadeGames(sfx) {
  const frame = document.createElement('div');
  frame.style.cssText = 'display:none;position:fixed;inset:0;z-index:50;background:rgba(0,0,0,0.78);align-items:center;justify-content:center';
  const canvas = document.createElement('canvas');
  canvas.width = SW; canvas.height = SH;
  canvas.style.cssText = 'height:min(86vh,64.5vw);aspect-ratio:4/3;image-rendering:pixelated;border:10px solid #14161c;border-radius:14px;box-shadow:0 0 40px rgba(60,140,255,0.5);background:#000';
  frame.appendChild(canvas);
  document.body.appendChild(frame);
  const ctx = canvas.getContext('2d'), keys = new Set();
  const arcade = { playing: false, game: null, last: 0 };
  const held = (...codes) => codes.some((code) => keys.has(code));
  const text = (words, x, y, size = 18, colour = '#fff', align = 'center') => { ctx.fillStyle = colour; ctx.font = `bold ${size}px "Courier New", monospace`; ctx.textAlign = align; ctx.fillText(words, x, y); };
  const quit = () => { arcade.playing = false; arcade.game = null; frame.style.display = 'none'; keys.clear(); };
  const onKey = (down) => (event) => {
    if (!arcade.playing) return;
    event.stopImmediatePropagation(); event.preventDefault();      // (the world outside does not hear the keys while a game is on)
    if (down) { if (!keys.has(event.code)) arcade.game.press?.(event.code); keys.add(event.code); } else keys.delete(event.code);
    if (down && (event.code === 'Escape' || event.code === 'KeyQ' || (arcade.game.over && arcade.game.overFor > 1 && ['Enter', 'KeyE', 'Space'].includes(event.code)))) quit();
  };
  window.addEventListener('keydown', onKey(true), true);
  window.addEventListener('keyup', onKey(false), true);
  const tick = (now) => {
    if (!arcade.playing) return;
    const dt = Math.min(0.05, (now - arcade.last) / 1000 || 0.016);
    arcade.last = now;
    const game = arcade.game;
    if (game.over) game.overFor = (game.overFor || 0) + dt; else game.update(dt);
    game.draw();
    if (game.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 170, SW, 130);
      text(game.over, SW / 2, 225, 34, '#ffd23a');
      text('E or Enter: back to the arcade', SW / 2, 268, 16);
    }
    text('Q or Esc: walk away', SW - 8, SH - 8, 12, 'rgba(255,255,255,0.5)', 'right');
    requestAnimationFrame(tick);
  };
  arcade.start = (index) => {
    arcade.game = [gobble, batAndBall, brawl][index]();
    arcade.playing = true;
    arcade.last = performance.now();
    keys.clear();
    frame.style.display = 'flex';
    requestAnimationFrame(tick);
  };
  arcade.quit = quit;

  // ---- Gator Gobble: a hungry gator in a swamp maze eats every fish egg, while three crabs hunt it. A hot pepper turns the tables. ----
  function gobble() {
    const PLAN = ['#####################', '#o........#........o#', '#.##.####.#.####.##.#', '#...................#', '#.##.#.#######.#.##.#', '#....#....#....#....#', '####.####.#.####.####', '#.......     .......#',
      '####.#.#######.#.####', '#....#....#....#....#', '#.##.#.##.#.##.#.##.#', '#o.#.....   .....#.o#', '##.#.#.#######.#.#.##', '#....#.........#....#', '#####################'];
    const COLS = 21, ROWS = 15, T = 28, OX = (SW - COLS * T) / 2, OY = 44, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const open = (x, y) => PLAN[y]?.[x] !== undefined && PLAN[y][x] !== '#';
    let food, left, score = 0, lives = 3, level = 1, hot = 0, pause = 1.2;
    const gator = { x: 10, y: 11, dx: 0, dy: 0, t: 0, want: [0, 0], speed: 6.2 }, crabs = [];
    const lay = () => { food = PLAN.map((row) => [...row].map((c) => (c === '.' ? 1 : c === 'o' ? 2 : 0))); left = food.flat().filter(Boolean).length; };
    const places = () => {
      Object.assign(gator, { x: 10, y: 11, dx: 0, dy: 0, t: 0, want: [0, 0] });
      crabs.length = 0;
      for (const [x, colour, wander] of [[8, '#e0452f', 0.15], [10, '#ff8a1e', 0.4], [12, '#c23aa0', 0.7]]) crabs.push({ x, y: 7, dx: x < 10 ? -1 : 1, dy: 0, t: 0, colour: colour === '#c23aa0' ? '#d9a83a' : colour, wander, home: x, away: 0 });
      pause = 1.2; hot = 0;
    };
    lay(); places();
    const at = (one) => [one.x + one.dx * one.t, one.y + one.dy * one.t];
    const stepAlong = (one, pace, choose) => {
      if (!one.dx && !one.dy) { choose(); if (!one.dx && !one.dy) return; }
      one.t += pace;
      while (one.t >= 1) { one.t -= 1; one.x += one.dx; one.y += one.dy; choose(); if (!one.dx && !one.dy) { one.t = 0; break; } }
    };
    return {
      over: '',
      press(code) { const want = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowUp: [0, -1], KeyW: [0, -1] }[code]; if (want) gator.want = want; },
      update(dt) {
        if (pause > 0) { pause -= dt; return; }
        hot = Math.max(0, hot - dt);
        if (gator.want[0] === -gator.dx && gator.want[1] === -gator.dy && (gator.dx || gator.dy)) { gator.x += gator.dx; gator.y += gator.dy; gator.t = 1 - gator.t; gator.dx = -gator.dx; gator.dy = -gator.dy; } // turning straight back
        stepAlong(gator, gator.speed * dt, () => {
          const bite = food[gator.y][gator.x];
          if (bite) { food[gator.y][gator.x] = 0; left--; score += bite === 2 ? 50 : 10; if (bite === 2) { hot = 6; sfx('coin'); } }
          if (open(gator.x + gator.want[0], gator.y + gator.want[1]) && (gator.want[0] || gator.want[1])) [gator.dx, gator.dy] = gator.want;
          else if (!open(gator.x + gator.dx, gator.y + gator.dy)) gator.dx = gator.dy = 0;
        });
        const [gx, gy] = at(gator);
        for (const crab of crabs) {
          if (crab.away > 0) { crab.away -= dt; if (crab.away <= 0) Object.assign(crab, { x: crab.home, y: 7, dx: 0, dy: 0, t: 0 }); continue; }
          stepAlong(crab, (hot > 0 ? 3 : 4.3 + level * 0.3) * dt, () => {
            const ways = DIRS.filter(([dx, dy]) => open(crab.x + dx, crab.y + dy) && !(dx === -crab.dx && dy === -crab.dy));
            if (!ways.length) { crab.dx = -crab.dx; crab.dy = -crab.dy; return; }
            const far = ([dx, dy]) => Math.hypot(crab.x + dx - gx, crab.y + dy - gy);
            const pick = Math.random() < crab.wander ? ways[(Math.random() * ways.length) | 0] : ways.reduce((best, way) => ((hot > 0 ? far(way) > far(best) : far(way) < far(best)) ? way : best));
            [crab.dx, crab.dy] = pick;
          });
          const [cx, cy] = at(crab);
          if (Math.hypot(cx - gx, cy - gy) < 0.62) {
            if (hot > 0) { crab.away = 3; score += 200; sfx('coin'); }
            else { lives--; sfx('error'); if (lives <= 0) this.over = `GAME OVER  ${score}`; else places(); return; }
          }
        }
        if (left <= 0) { level++; score += 500; sfx('levelup'); lay(); places(); }
      },
      draw() {
        ctx.fillStyle = '#04120c'; ctx.fillRect(0, 0, SW, SH);
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const px = OX + x * T, py = OY + y * T;
          if (PLAN[y][x] === '#') { ctx.fillStyle = '#0f5a3a'; ctx.fillRect(px + 2, py + 2, T - 4, T - 4); ctx.fillStyle = '#1c8a58'; ctx.fillRect(px + 5, py + 5, T - 10, 3); } // banks of reeds
          else if (food[y][x] === 1) { ctx.fillStyle = '#f4ead0'; ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2, 2.6, 0, 7); ctx.fill(); }
          else if (food[y][x] === 2) { ctx.fillStyle = '#e0352f'; ctx.beginPath(); ctx.ellipse(px + T / 2, py + T / 2 + 1, 4.5, 7.5, 0.5, 0, 7); ctx.fill(); ctx.fillStyle = '#3fd07a'; ctx.fillRect(px + T / 2 + 2, py + T / 2 - 9, 2, 5); }
        }
        const [gx, gy] = at(gator), turn = Math.atan2(gator.dy || gator.want[1], gator.dx || gator.want[0] || 1), snap = Math.abs(Math.sin(performance.now() / 70)) * 0.35;
        ctx.save(); ctx.translate(OX + gx * T + T / 2, OY + gy * T + T / 2); ctx.rotate(turn);            // the gator, seen from above: a long snout that snaps, two eyes, a tail
        ctx.fillStyle = hot > 0 ? '#ffb01a' : '#3fd07a';
        ctx.fillRect(-12, -6, 12, 12); ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-17, Math.sin(performance.now() / 110) * 4); ctx.lineTo(-11, 4); ctx.fill();
        for (const jaw of [-1, 1]) { ctx.save(); ctx.rotate(jaw * snap); ctx.fillRect(0, jaw < 0 ? -6 : 1, 13, 5); ctx.restore(); }
        ctx.fillStyle = '#fff'; ctx.fillRect(-4, -8, 4, 4); ctx.fillRect(-4, 4, 4, 4); ctx.fillStyle = '#000'; ctx.fillRect(-2, -7, 2, 2); ctx.fillRect(-2, 5, 2, 2);
        ctx.restore();
        for (const crab of crabs) {
          if (crab.away > 0) continue;
          const [cx, cy] = at(crab), px = OX + cx * T + T / 2, py = OY + cy * T + T / 2, scared = hot > 0 && (hot > 1.5 || Math.floor(hot * 6) % 2);
          ctx.fillStyle = scared ? '#3a6ad8' : crab.colour;
          ctx.beginPath(); ctx.ellipse(px, py + 2, 10, 7, 0, 0, 7); ctx.fill();
          for (const side of [-1, 1]) { ctx.fillRect(px + side * 9 - 2, py - 9, 4, 8); ctx.beginPath(); ctx.arc(px + side * 9, py - 10, 4, 0, 7); ctx.fill(); for (let leg = 0; leg < 3; leg++) ctx.fillRect(px + side * (6 + leg * 2) - 1, py + 6, 2, 5 + (Math.floor(performance.now() / 120 + leg) % 2)); }
          ctx.fillStyle = '#fff'; ctx.fillRect(px - 5, py - 3, 3, 4); ctx.fillRect(px + 2, py - 3, 3, 4);
        }
        text('GATOR GOBBLE', 12, 28, 20, '#3fd07a', 'left');
        text(`SCORE ${score}`, SW / 2, 28, 18);
        text(`LEVEL ${level}   LIVES ${'♥'.repeat(Math.max(0, lives))}`, SW - 12, 28, 16, '#ffd23a', 'right');
        if (pause > 0) text('READY!', SW / 2, OY + 9.7 * T, 20, '#ffd23a');
      },
    };
  }

  // ---- Bat & Ball: you on the left, the machine on the right. First to seven. ----
  function batAndBall() {
    const me = { y: SH / 2, score: 0 }, it = { y: SH / 2, score: 0 }, ball = { x: SW / 2, y: SH / 2, vx: 0, vy: 0 }, BAT = 74;
    let wait = 1;
    const serve = (toward) => { Object.assign(ball, { x: SW / 2, y: SH / 2, vx: 0, vy: 0 }); wait = 1; ball.next = [toward * 300, (Math.random() - 0.5) * 260]; };
    serve(Math.random() < 0.5 ? -1 : 1);
    return {
      over: '',
      update(dt) {
        me.y = Math.max(BAT / 2 + 40, Math.min(SH - BAT / 2 - 8, me.y + ((held('ArrowDown', 'KeyS') ? 1 : 0) - (held('ArrowUp', 'KeyW') ? 1 : 0)) * 380 * dt));
        const aim = ball.vx > 0 ? ball.y + (ball.vy > 0 ? 14 : -14) : SH / 2;                               // the machine follows the ball, but cannot quite keep up with a fast one
        it.y = Math.max(BAT / 2 + 40, Math.min(SH - BAT / 2 - 8, it.y + Math.max(-1, Math.min(1, (aim - it.y) / 14)) * 250 * dt));
        if (wait > 0) { wait -= dt; if (wait <= 0) [ball.vx, ball.vy] = ball.next; return; }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.y < 46 || ball.y > SH - 14) { ball.vy = -ball.vy; ball.y = Math.max(46, Math.min(SH - 14, ball.y)); sfx('click'); }
        for (const [bat, x, way] of [[me, 30, 1], [it, SW - 30, -1]]) {
          if (ball.vx * way < 0 && Math.abs(ball.x - x) < 10 && Math.abs(ball.y - bat.y) < BAT / 2 + 6) {
            ball.vx = way * Math.min(760, Math.abs(ball.vx) * 1.07 + 12);                                    // faster off every bat
            ball.vy = (ball.y - bat.y) / (BAT / 2) * 330;                                                    // and the edge of the bat sends it off at an angle
            ball.x = x + way * 10; sfx('click');
          }
        }
        if (ball.x < -12 || ball.x > SW + 12) {
          const mine = ball.x > SW; (mine ? me : it).score++; sfx(mine ? 'coin' : 'error');
          if (me.score >= 7 || it.score >= 7) this.over = me.score > it.score ? 'YOU WIN!' : 'THE MACHINE WINS'; else serve(mine ? 1 : -1);
        }
      },
      draw() {
        ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, SW, SH);
        ctx.fillStyle = '#e8e6de'; ctx.fillRect(0, 36, SW, 4); ctx.fillRect(0, SH - 8, SW, 4);
        for (let y = 46; y < SH - 12; y += 22) ctx.fillRect(SW / 2 - 2, y, 4, 12);
        ctx.fillRect(22, me.y - BAT / 2, 10, BAT); ctx.fillRect(SW - 32, it.y - BAT / 2, 10, BAT);
        ctx.fillStyle = '#ffd23a'; ctx.fillRect(ball.x - 6, ball.y - 6, 12, 12);
        text(String(me.score), SW / 2 - 60, 110, 54, 'rgba(255,255,255,0.6)'); text(String(it.score), SW / 2 + 60, 110, 54, 'rgba(255,255,255,0.6)');
        text('BAT & BALL', 12, 26, 18, '#7fd4ff', 'left'); text('W / S or arrows  ·  first to 7', SW - 12, 26, 14, '#fff', 'right');
      },
    };
  }

  // ---- Brew St Brawl: one round against Razor. Punch, kick, jump and block. ----
  function brawl() {
    const FLOOR = 396, make = (x, facing, colour, belt) => ({ x, y: 0, vy: 0, facing, colour, belt, hp: 100, act: '', t: 0, cool: 0, stun: 0, guard: false, landed: false });
    const me = make(190, 1, '#e8e6de', '#1c5fd0'), foe = make(450, -1, '#ff7a1e', '#14161c');
    let clock = 60, intro = 1.3, think = 0;
    const MOVES = { punch: { time: 0.26, hit: 0.1, reach: 74, hurt: 7 }, kick: { time: 0.46, hit: 0.2, reach: 96, hurt: 12 } };
    const begin = (who, move) => { if (!who.act && who.cool <= 0 && who.stun <= 0) { who.act = move; who.t = 0; who.landed = false; who.guard = false; } };
    const run = (who, other, dt, walk, jump, guard) => {
      who.cool -= dt; who.stun -= dt;
      who.facing = other.x > who.x ? 1 : -1;
      who.guard = guard && !who.act && who.stun <= 0 && who.y === 0;
      if (who.stun <= 0 && !who.guard) who.x += walk * (who.act ? 60 : 210) * dt;
      who.x = Math.max(40, Math.min(SW - 40, who.x));
      if (jump && who.y === 0 && who.stun <= 0 && !who.act) who.vy = 560;
      who.y = Math.max(0, who.y + who.vy * dt); who.vy = who.y > 0 ? who.vy - 1500 * dt : 0;
      if (who.act) {
        const move = MOVES[who.act];
        who.t += dt;
        if (!who.landed && who.t >= move.hit) {
          who.landed = true;
          if (Math.abs(other.x - who.x) < move.reach && Math.abs(other.y - who.y) < 70 && (other.x - who.x) * who.facing > 0) {
            const blocked = other.guard;
            other.hp = Math.max(0, other.hp - move.hurt * (blocked ? 0.2 : 1));
            if (!blocked) other.stun = 0.22;
            other.x += who.facing * (blocked ? 8 : 22);
            sfx(blocked ? 'click' : 'punch');
          }
        }
        if (who.t >= move.time) { who.act = ''; who.cool = 0.12; }
      }
    };
    const figure = (who) => {
      const x = who.x, base = FLOOR - who.y, f = who.facing, hit = who.stun > 0, swing = who.act ? Math.sin(Math.min(1, who.t / MOVES[who.act].time) * Math.PI) : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, FLOOR + 4, 30 - who.y * 0.05, 7, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x, base); if (hit) ctx.rotate(-f * 0.18);
      ctx.strokeStyle = who.colour; ctx.lineCap = 'round'; ctx.lineWidth = 13;
      const limb = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
      const kicking = who.act === 'kick', punching = who.act === 'punch', step = who.y === 0 ? Math.sin(x * 0.09) * 8 : 12;
      limb(-f * 4, -62, -f * 14 - step, 0);                                                              // back leg
      if (kicking) limb(f * 4, -62, f * (20 + swing * 62), -62 + (1 - swing) * 50); else limb(f * 4, -62, f * 14 + step, who.y > 0 ? -14 : 0); // front leg, or the kick
      ctx.lineWidth = 26; limb(0, -70, 0, -112);                                                         // body
      ctx.strokeStyle = who.belt; ctx.lineWidth = 7; limb(-13, -72, 13, -72);
      ctx.strokeStyle = who.colour; ctx.lineWidth = 11;
      if (who.guard) { limb(f * 2, -108, f * 20, -122); limb(f * 6, -100, f * 24, -110); }               // arms up
      else { limb(-f * 6, -108, f * 10, -90); if (punching) limb(f * 6, -108, f * (22 + swing * 54), -108); else limb(f * 6, -108, f * 22, -96); }
      ctx.fillStyle = '#e0a878'; ctx.beginPath(); ctx.arc(f * 3, -130, 14, 0, 7); ctx.fill();
      ctx.fillStyle = who.belt; ctx.fillRect(f * 3 - 14, -140, 28, 6);                                   // headband
      ctx.fillStyle = '#000'; ctx.fillRect(f * 3 + f * 5 - 2, -132, 4, 4);
      ctx.restore();
    };
    return {
      over: '',
      press(code) { if (intro > 0) return; if (code === 'KeyJ' || code === 'Space') begin(me, 'punch'); if (code === 'KeyK' || code === 'KeyL') begin(me, 'kick'); },
      update(dt) {
        if (intro > 0) { intro -= dt; return; }
        clock -= dt;
        run(me, foe, dt, (held('ArrowRight', 'KeyD') ? 1 : 0) - (held('ArrowLeft', 'KeyA') ? 1 : 0), held('ArrowUp', 'KeyW'), held('ArrowDown', 'KeyS'));
        // Razor: closes in, hits when he is near enough, sometimes gets his guard up in time, and backs off when hurt.
        const gap = Math.abs(foe.x - me.x), toward = me.x > foe.x ? 1 : -1;
        think -= dt;
        if (think <= 0) { think = 0.16 + Math.random() * 0.2; foe.plan = gap > 100 ? 'close' : Math.random() < 0.55 ? 'hit' : Math.random() < 0.5 ? 'back' : 'wait'; foe.blocks = me.act && Math.random() < 0.45; if (foe.plan === 'hit') begin(foe, gap > 78 || Math.random() < 0.35 ? 'kick' : 'punch'); }
        run(foe, me, dt, foe.plan === 'close' ? toward * 0.8 : foe.plan === 'back' ? -toward * 0.7 : 0, false, foe.blocks && !!me.act);
        if (Math.abs(foe.x - me.x) < 44 && Math.abs(foe.y - me.y) < 60) { const push = (44 - Math.abs(foe.x - me.x)) / 2 * (me.x < foe.x ? 1 : -1); me.x -= push; foe.x += push; } // they cannot stand inside each other
        if (me.hp <= 0 || foe.hp <= 0 || clock <= 0) this.over = me.hp > foe.hp ? 'YOU WIN!' : me.hp < foe.hp ? 'RAZOR WINS' : 'DRAW';
      },
      draw() {
        const sky = ctx.createLinearGradient(0, 0, 0, FLOOR); sky.addColorStop(0, '#1a1440'); sky.addColorStop(1, '#e0703a');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, SW, SH);
        ctx.fillStyle = '#14101e'; for (const [x, w, h] of [[0, 90, 190], [100, 70, 250], [180, 110, 160], [300, 80, 280], [390, 120, 200], [520, 60, 240], [590, 60, 170]]) { ctx.fillRect(x, FLOOR - h, w, h); ctx.fillStyle = '#ffd98a'; for (let wy = FLOOR - h + 14; wy < FLOOR - 30; wy += 26) for (let wx = x + 10; wx < x + w - 12; wx += 22) if ((wx * 7 + wy * 3) % 5 < 2) ctx.fillRect(wx, wy, 8, 12); ctx.fillStyle = '#14101e'; }
        ctx.fillStyle = '#2a2d36'; ctx.fillRect(0, FLOOR, SW, SH - FLOOR); ctx.fillStyle = '#f2c21e'; for (let x = 20; x < SW; x += 90) ctx.fillRect(x, FLOOR + 40, 46, 5);
        figure(foe); figure(me);
        for (const [who, x, name, align] of [[me, 20, 'YOU', 'left'], [foe, SW - 260, 'RAZOR', 'right']]) {
          ctx.fillStyle = '#14161c'; ctx.fillRect(x - 3, 17, 246, 22); ctx.fillStyle = '#7a1f1a'; ctx.fillRect(x, 20, 240, 16);
          ctx.fillStyle = who.hp > 30 ? '#3fd07a' : '#ffb01a'; ctx.fillRect(align === 'left' ? x : x + 240 - who.hp * 2.4, 20, who.hp * 2.4, 16);
          text(name, align === 'left' ? x : x + 240, 58, 16, '#fff', align);
        }
        text(String(Math.max(0, Math.ceil(clock))), SW / 2, 40, 30, '#ffd23a');
        text('A/D move · W jump · S block · J punch · K kick', SW / 2, SH - 26, 14);
        if (intro > 0) text('FIGHT!', SW / 2, 220, 56, '#ffd23a');
      },
    };
  }
  return arcade;
}
