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
    let slip = 0; // how far off the middle of its bat the machine is aiming, this shot
    const serve = (toward) => { Object.assign(ball, { x: SW / 2, y: SH / 2, vx: 0, vy: 0 }); wait = 0.8; ball.next = [toward * 390, (Math.random() - 0.5) * 320]; };
    serve(Math.random() < 0.5 ? -1 : 1);
    return {
      over: '',
      update(dt) {
        me.y = Math.max(BAT / 2 + 40, Math.min(SH - BAT / 2 - 8, me.y + ((held('ArrowDown', 'KeyS') ? 1 : 0) - (held('ArrowUp', 'KeyW') ? 1 : 0)) * 380 * dt));
        // The machine works out where the ball is going to arrive (off the walls and all) and gets there early. It is
        // quick, and only beaten by a fast ball sent to the far corner.
        let aim = SH / 2;
        if (ball.vx > 0) {
          const top = 46, bottom = SH - 14, span = bottom - top;
          let lands = ball.y + ball.vy * (SW - 30 - ball.x) / ball.vx - top;
          lands = ((lands % (2 * span)) + 2 * span) % (2 * span);
          aim = top + (lands > span ? 2 * span - lands : lands) + slip;
        }
        it.y = Math.max(BAT / 2 + 40, Math.min(SH - BAT / 2 - 8, it.y + Math.max(-1, Math.min(1, (aim - it.y) / 8)) * 345 * dt));
        if (wait > 0) { wait -= dt; if (wait <= 0) [ball.vx, ball.vy] = ball.next; return; }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.y < 46 || ball.y > SH - 14) { ball.vy = -ball.vy; ball.y = Math.max(46, Math.min(SH - 14, ball.y)); sfx('click'); }
        for (const [bat, x, way] of [[me, 30, 1], [it, SW - 30, -1]]) {
          if (ball.vx * way < 0 && Math.abs(ball.x - x) < 10 && Math.abs(ball.y - bat.y) < BAT / 2 + 6) {
            ball.vx = way * Math.min(900, Math.abs(ball.vx) * 1.09 + 16);                                    // faster off every bat
            ball.vy = (ball.y - bat.y) / (BAT / 2) * 400;                                                    // and the edge of the bat sends it off at an angle
            ball.x = x + way * 10; sfx('click');
            slip = (Math.random() - 0.5) * 56;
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

  // ---- Brew St Brawl: one round, one against one. Four fighters, each with a special move, a strength and a weakness. ----
  function brawl() {
    const FLOOR = 396;
    const FIGHTERS = [
      { name: 'SPARK', colour: '#f2c21e', belt: '#1c5fd0', hp: 95, pace: 1.12, reach: 0.88, jump: 1, wide: 24, special: 'shock', move: 'STORM SKIN',
        power: 'Crackles with electricity: shocks anyone close, over and over', weak: 'Short arms, and he cannot move while he sparks' },
      { name: 'DRIFTER', colour: '#3a6ea8', belt: '#c0281e', hp: 100, pace: 1, reach: 1, jump: 1, wide: 26, special: 'blast', move: 'PALM BLAST',
        power: 'Throws a ball of force right across the street', weak: 'Wide open for a moment after every blast' },
      { name: 'COIL', colour: '#7a4fd0', belt: '#e8e6de', hp: 84, pace: 0.84, reach: 1.28, jump: 1.1, wide: 20, special: 'stretch', move: 'LONG ARM',
        power: 'Stretchy arms and legs: hits from further off than anyone', weak: 'Slow on his feet, and easy to hurt' },
      { name: 'BIG TUNA', colour: '#2a9a8a', belt: '#14161c', hp: 128, pace: 0.74, reach: 1, jump: 0.62, wide: 40, special: 'slaps', move: 'HUNDRED HANDS',
        power: 'A blur of slaps, five hits in a row. Takes a lot of punishment', weak: 'Slow, and he barely leaves the ground when he jumps' },
    ];
    const MOVES = {
      punch: { time: 0.26, hits: [0.1], reach: 74, hurt: 7 }, kick: { time: 0.46, hits: [0.2], reach: 96, hurt: 12 },
      shock: { time: 0.95, hits: [0.15, 0.35, 0.55, 0.75], reach: 86, hurt: 6, around: true, rooted: true, rest: 0.3 },
      blast: { time: 0.5, hits: [], throwAt: 0.2, rest: 0.5, rooted: true },
      stretch: { time: 0.55, hits: [0.26], reach: 235, hurt: 11, rest: 0.25 },
      slaps: { time: 0.9, hits: [0.14, 0.29, 0.44, 0.59, 0.74], reach: 84, hurt: 4.2, rest: 0.25 },
    };
    const make = (x, facing) => ({ x, y: 0, vy: 0, facing, hp: 100, act: '', t: 0, cool: 0, stun: 0, guard: false, done: 0, wait: 0, kind: FIGHTERS[0] });
    const me = make(190, 1), foe = make(450, -1), balls = [];
    const choose = (who, kind) => { who.kind = kind; who.hp = who.full = kind.hp; };
    choose(me, FIGHTERS[1]); choose(foe, FIGHTERS[0]);
    let clock = 60, intro = 1.3, think = 0, mode = null, stage = 'mode'; // stage: choosing how to play, then who to be, then the fight
    const LEVELS = {
      Digit1: { name: 'EASY', think: [0.34, 0.3], hit: 0.34, block: 0.12, pace: 0.6, hurt: 0.7 },
      Digit2: { name: 'MEDIUM', think: [0.16, 0.2], hit: 0.55, block: 0.45, pace: 0.8, hurt: 1 },
      Digit3: { name: 'HARD', think: [0.07, 0.11], hit: 0.78, block: 0.8, pace: 1, hurt: 1.25 },
      Digit4: { name: 'TWO PLAYERS', two: true, hurt: 1 },
    };
    const begin = (who, move) => {
      if (move === 'special') { if (who.wait > 0) return; move = who.kind.special; }
      if (who.act || who.cool > 0 || who.stun > 0) return;
      if (MOVES[move].rest !== undefined) who.wait = 1.3;                    // a special cannot be used again straight away
      who.act = move; who.t = 0; who.done = 0; who.guard = false;
    };
    const strike = (who, other, hurt, push = 22) => {
      const blocked = other.guard;
      other.hp = Math.max(0, other.hp - hurt * (who === foe ? mode.hurt : 1) * (blocked ? 0.2 : 1));
      if (!blocked) other.stun = 0.22;
      other.x += (other.x > who.x ? 1 : -1) * (blocked ? 8 : push);
      sfx(blocked ? 'click' : 'punch');
    };
    const run = (who, other, dt, walk, jump, guard) => {
      who.cool -= dt; who.stun -= dt; who.wait -= dt;
      who.facing = other.x > who.x ? 1 : -1;
      const move = MOVES[who.act];
      who.guard = guard && !who.act && who.stun <= 0 && who.y === 0;
      if (who.stun <= 0 && !who.guard && !move?.rooted) who.x += walk * (who.act ? 60 : 210) * who.kind.pace * dt;
      who.x = Math.max(40, Math.min(SW - 40, who.x));
      if (jump && who.y === 0 && who.stun <= 0 && !who.act) who.vy = 560 * who.kind.jump;
      who.y = Math.max(0, who.y + who.vy * dt); who.vy = who.y > 0 ? who.vy - 1500 * dt : 0;
      if (!move) return;
      who.t += dt;
      if (who.stun > 0 && move.rest !== undefined) { who.act = ''; return; }  // knocked out of a special
      while (who.done < move.hits.length && who.t >= move.hits[who.done]) {
        who.done++;
        const reach = move.reach * (move.around ? 1 : who.kind.reach), gap = other.x - who.x;
        if (Math.abs(gap) < reach && Math.abs(other.y - who.y) < 74 && (move.around || gap * who.facing > 0)) strike(who, other, move.hurt, move.around ? 30 : 22);
      }
      if (move.throwAt && !who.thrown && who.t >= move.throwAt) { who.thrown = true; balls.push({ x: who.x + who.facing * 34, y: 96, vx: who.facing * 430, from: who, to: other }); sfx('click'); }
      if (who.t >= move.time) { who.act = ''; who.thrown = false; who.cool = move.rest ?? 0.12; }
    };
    const figure = (who, x = who.x, base = FLOOR - who.y, scale = 1) => {
      const f = who.facing, kind = who.kind, hit = who.stun > 0, move = MOVES[who.act], swing = move ? Math.sin(Math.min(1, who.t / move.time) * Math.PI) : 0, now = performance.now();
      if (scale === 1) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, FLOOR + 4, 30 - who.y * 0.05, 7, 0, 0, 7); ctx.fill(); }
      ctx.save(); ctx.translate(x, base); ctx.scale(scale, scale); if (hit) ctx.rotate(-f * 0.18);
      ctx.strokeStyle = kind.colour; ctx.lineCap = 'round'; ctx.lineWidth = kind.wide * 0.5;
      const limb = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
      const kicking = who.act === 'kick', step = who.y === 0 && scale === 1 ? Math.sin(x * 0.09) * 8 : who.y > 0 ? 12 : 6, far = kind.reach;
      limb(-f * 4, -62, -f * 14 - step, 0);                                                              // back leg
      if (kicking) limb(f * 4, -62, f * (20 + swing * 62 * far), -62 + (1 - swing) * 50); else limb(f * 4, -62, f * 14 + step, who.y > 0 ? -14 : 0); // front leg, or the kick
      ctx.lineWidth = kind.wide; limb(0, -70, 0, -112);                                                  // body
      ctx.strokeStyle = kind.belt; ctx.lineWidth = 7; limb(-kind.wide / 2, -72, kind.wide / 2, -72);
      ctx.strokeStyle = kind.colour; ctx.lineWidth = kind.wide * 0.42;
      if (who.guard) { limb(f * 2, -108, f * 20, -122); limb(f * 6, -100, f * 24, -110); }               // arms up
      else if (who.act === 'slaps') for (let hand = 0; hand < 4; hand++) limb(f * 6, -108, f * (40 + ((now / 28 + hand * 9) % 36)), -124 + hand * 13); // a blur of hands
      else if (who.act === 'shock') { limb(-f * 6, -108, -f * 26, -128); limb(f * 6, -108, f * 26, -128); }                                              // arms flung wide
      else if (who.act === 'blast') { limb(f * 6, -108, f * (24 + swing * 22), -100); limb(f * 2, -104, f * (22 + swing * 22), -92); }                   // both palms out
      else { limb(-f * 6, -108, f * 10, -90); if (who.act === 'punch' || who.act === 'stretch') limb(f * 6, -108, f * (22 + swing * (who.act === 'stretch' ? 205 : 54 * far)), -108); else limb(f * 6, -108, f * 22, -96); }
      ctx.fillStyle = '#e0a878'; ctx.beginPath(); ctx.arc(f * 3, -130, 14, 0, 7); ctx.fill();
      ctx.fillStyle = kind.belt;
      if (kind.special === 'shock') { for (let spike = -2; spike <= 2; spike++) { ctx.beginPath(); ctx.moveTo(f * 3 + spike * 6 - 4, -140); ctx.lineTo(f * 3 + spike * 7, -156 - Math.abs(spike % 2) * 5); ctx.lineTo(f * 3 + spike * 6 + 4, -140); ctx.fill(); } } // hair standing on end
      else if (kind.special === 'blast') { ctx.fillRect(f * 3 - 15, -146, 30, 9); ctx.fillRect(f * 3 + (f > 0 ? 8 : -22), -139, 14, 4); }                                                                                                                              // a cap
      else if (kind.special === 'stretch') ctx.fillRect(f * 3 - 14, -138, 28, 4);                                                                                                                                                                                      // a thin band round a bald head
      else { ctx.beginPath(); ctx.arc(f * 3, -130, 14.5, Math.PI, 0); ctx.fill(); ctx.fillRect(f * 3 - 14.5, -131, 29, 5); }                                                                                                                                           // a wrestler's mask
      ctx.fillStyle = '#000'; ctx.fillRect(f * 3 + f * 5 - 2, -130, 4, 4);
      if (who.act === 'shock') { // lightning jumping off him
        ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2.5;
        for (let bolt = 0; bolt < 7; bolt++) { const turn = Math.random() * 6.28; let bx = Math.cos(turn) * 22, by = -92 + Math.sin(turn) * 40; ctx.beginPath(); ctx.moveTo(bx, by); for (let kink = 0; kink < 3; kink++) { bx += Math.cos(turn) * 16 + (Math.random() - 0.5) * 18; by += Math.sin(turn) * 16 + (Math.random() - 0.5) * 18; ctx.lineTo(bx, by); } ctx.stroke(); }
      }
      ctx.restore();
    };
    const keysFor = (two) => (two ? 'J/L move · I jump · K block · O punch · P kick · U ' : 'A/D move · W jump · S block · F punch · G kick · H ');
    return {
      over: '',
      press(code) {
        const pick = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
        if (stage === 'mode') { if (LEVELS[code]) { mode = LEVELS[code]; stage = 'pick1'; } return; }
        if (stage === 'pick1') { if (pick >= 0) { choose(me, FIGHTERS[pick]); if (mode.two) stage = 'pick2'; else { choose(foe, FIGHTERS[(pick + 1 + ((Math.random() * 3) | 0)) % 4]); stage = 'fight'; } } return; }
        if (stage === 'pick2') { if (pick >= 0) { choose(foe, FIGHTERS[pick]); stage = 'fight'; } return; }
        if (intro > 0) return;
        if (code === 'KeyF' || (!mode.two && (code === 'KeyJ' || code === 'Space'))) begin(me, 'punch');
        if (code === 'KeyG' || (!mode.two && code === 'KeyK')) begin(me, 'kick');
        if (code === 'KeyH') begin(me, 'special');
        if (mode.two && code === 'KeyO') begin(foe, 'punch');
        if (mode.two && code === 'KeyP') begin(foe, 'kick');
        if (mode.two && code === 'KeyU') begin(foe, 'special');
      },
      update(dt) {
        if (stage !== 'fight') return;
        if (intro > 0) { intro -= dt; return; }
        clock -= dt;
        run(me, foe, dt, (held('ArrowRight', 'KeyD') ? 1 : 0) - (held('ArrowLeft', 'KeyA') ? 1 : 0), held('ArrowUp', 'KeyW'), held('ArrowDown', 'KeyS'));
        const gap = Math.abs(foe.x - me.x), toward = me.x > foe.x ? 1 : -1;
        think -= dt;
        if (mode.two) run(foe, me, dt, (held('KeyL') ? 1 : 0) - (held('KeyJ') ? 1 : 0), held('KeyI'), held('KeyK')); // the second player: I, J, K and L
        else {
          // The machine's fighter: closes in, hits when near enough, uses its special now and then, and sometimes gets its guard up in time.
          if (think <= 0) {
            think = mode.think[0] + Math.random() * mode.think[1];
            const ranged = foe.kind.special === 'blast' || foe.kind.special === 'stretch', near = 100 * foe.kind.reach;
            foe.plan = gap > near ? 'close' : Math.random() < mode.hit ? 'hit' : Math.random() < 0.5 ? 'back' : 'wait';
            foe.blocks = (me.act || balls.some((ball) => ball.to === foe)) && Math.random() < mode.block;
            if (ranged && gap > 110 && gap < 260 && Math.random() < mode.hit * 0.5) begin(foe, 'special');
            else if (foe.plan === 'hit') begin(foe, !ranged && Math.random() < 0.3 ? 'special' : gap > 78 || Math.random() < 0.35 ? 'kick' : 'punch');
          }
          run(foe, me, dt, foe.plan === 'close' ? toward * mode.pace : foe.plan === 'back' ? -toward * 0.7 : 0, false, !!foe.blocks);
        }
        for (let i = balls.length - 1; i >= 0; i--) { // a palm blast on its way
          const ball = balls[i];
          ball.x += ball.vx * dt;
          const struck = Math.abs(ball.x - ball.to.x) < 26 && ball.to.y < 60;
          if (struck) strike(ball.from, ball.to, 13, 26);
          if (struck || ball.x < -20 || ball.x > SW + 20) balls.splice(i, 1);
        }
        if (Math.abs(foe.x - me.x) < 44 && Math.abs(foe.y - me.y) < 60) { const push = (44 - Math.abs(foe.x - me.x)) / 2 * (me.x < foe.x ? 1 : -1); me.x -= push; foe.x += push; } // they cannot stand inside each other
        if (me.hp <= 0 || foe.hp <= 0 || clock <= 0) { const mine = me.hp / me.full, theirs = foe.hp / foe.full; this.over = mine > theirs ? (mode.two ? 'PLAYER 1 WINS!' : 'YOU WIN!') : mine < theirs ? (mode.two ? 'PLAYER 2 WINS!' : `${foe.kind.name} WINS`) : 'DRAW'; }
      },
      draw() {
        const sky = ctx.createLinearGradient(0, 0, 0, FLOOR); sky.addColorStop(0, '#1a1440'); sky.addColorStop(1, '#e0703a');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, SW, SH);
        ctx.fillStyle = '#14101e'; for (const [x, w, h] of [[0, 90, 190], [100, 70, 250], [180, 110, 160], [300, 80, 280], [390, 120, 200], [520, 60, 240], [590, 60, 170]]) { ctx.fillRect(x, FLOOR - h, w, h); ctx.fillStyle = '#ffd98a'; for (let wy = FLOOR - h + 14; wy < FLOOR - 30; wy += 26) for (let wx = x + 10; wx < x + w - 12; wx += 22) if ((wx * 7 + wy * 3) % 5 < 2) ctx.fillRect(wx, wy, 8, 12); ctx.fillStyle = '#14101e'; }
        ctx.fillStyle = '#2a2d36'; ctx.fillRect(0, FLOOR, SW, SH - FLOOR); ctx.fillStyle = '#f2c21e'; for (let x = 20; x < SW; x += 90) ctx.fillRect(x, FLOOR + 40, 46, 5);
        if (stage === 'mode') {
          ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(110, 110, SW - 220, 250);
          text('BREW ST BRAWL', SW / 2, 152, 30, '#ff9a3a');
          [['1', 'EASY'], ['2', 'MEDIUM'], ['3', 'HARD'], ['4', 'TWO PLAYERS']].forEach(([key, name], i) => { text(key, SW / 2 - 110, 200 + i * 36, 24, '#ffd23a'); text(name, SW / 2 - 70, 200 + i * 36, 22, '#fff', 'left'); });
          text('press a number', SW / 2, 345, 14, 'rgba(255,255,255,0.7)');
          return;
        }
        if (stage !== 'fight') { // choosing a fighter: who they are, what they can do, and what is wrong with them
          const second = stage === 'pick2';
          ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.fillRect(0, 0, SW, SH);
          text(mode.two ? `PLAYER ${second ? 2 : 1}: CHOOSE YOUR FIGHTER` : 'CHOOSE YOUR FIGHTER', SW / 2, 34, 24, '#ff9a3a');
          FIGHTERS.forEach((kind, i) => {
            const top = 52 + i * 92;
            ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(14, top, SW - 28, 84);
            figure({ kind, facing: 1, y: 0, x: 0, act: '', t: 0, stun: 0, guard: false }, 62, top + 80, 0.5);
            text(String(i + 1), 112, top + 30, 28, '#ffd23a', 'left');
            text(kind.name, 140, top + 28, 22, kind.colour, 'left');
            text(`special: ${kind.move}  (press ${second ? 'U' : 'H'})`, 300, top + 27, 13, '#9fe8ff', 'left');
            text(`POWER  ${kind.power}`, 112, top + 50, 12, '#b8f0c8', 'left');
            text(`WEAK   ${kind.weak}`, 112, top + 70, 12, '#ffb0a0', 'left');
          });
          text(`${keysFor(second)}special`, SW / 2, SH - 34, 13);
          text('press 1, 2, 3 or 4', SW / 2, SH - 14, 13, 'rgba(255,255,255,0.7)');
          return;
        }
        figure(foe); figure(me);
        for (const ball of balls) { const glow = ctx.createRadialGradient(ball.x, FLOOR - ball.y, 2, ball.x, FLOOR - ball.y, 20); glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.4, '#7fd4ff'); glow.addColorStop(1, 'rgba(60,140,255,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ball.x, FLOOR - ball.y, 20, 0, 7); ctx.fill(); }
        for (const [who, x, name, align] of [[me, 20, mode.two ? `P1 ${me.kind.name}` : `YOU · ${me.kind.name}`, 'left'], [foe, SW - 260, mode.two ? `P2 ${foe.kind.name}` : `${foe.kind.name} · ${mode.name}`, 'right']]) {
          const part = who.hp / who.full * 240;
          ctx.fillStyle = '#14161c'; ctx.fillRect(x - 3, 17, 246, 22); ctx.fillStyle = '#7a1f1a'; ctx.fillRect(x, 20, 240, 16);
          ctx.fillStyle = who.hp / who.full > 0.3 ? '#3fd07a' : '#ffb01a'; ctx.fillRect(align === 'left' ? x : x + 240 - part, 20, part, 16);
          text(name, align === 'left' ? x : x + 240, 58, 15, '#fff', align);
          text(who.wait > 0 ? 'special charging' : `${who.kind.move} ready`, align === 'left' ? x : x + 240, 74, 11, who.wait > 0 ? 'rgba(255,255,255,0.45)' : '#9fe8ff', align);
        }
        text(String(Math.max(0, Math.ceil(clock))), SW / 2, 40, 30, '#ffd23a');
        // The caption: each player's buttons, and what their special does.
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, SH - 62, SW, 48);
        text(`${mode.two ? 'P1  ' : ''}${keysFor(false)}${me.kind.move}`, SW / 2, SH - 46, 12);
        if (mode.two) text(`P2  ${keysFor(true)}${foe.kind.move}`, SW / 2, SH - 32, 12);
        else text(`${me.kind.power}. Weak: ${me.kind.weak.toLowerCase()}`.slice(0, 88), SW / 2, SH - 32, 11, '#b8f0c8');
        if (intro > 0) text('FIGHT!', SW / 2, 220, 56, '#ffd23a');
      },
    };
  }
  return arcade;
}
