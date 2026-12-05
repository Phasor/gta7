// Window glass and weathered paint for ordinary buildings: the houses of Palm Ave, the cottages and shops of
// Jamaica, the town houses of Cuba. By day a pane is glossy and mirrors the sky and the roofs opposite; here and
// there a curtain or a blind is drawn across it. At night some have a lit room behind them, and no two are alike.
import * as THREE from 'three';
import { daylight } from './grass.js';

let mirror = null;
function skyMirror() {
  if (mirror) return mirror;
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d'), sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#3f7fc4'); sky.addColorStop(0.42, '#9cc8ea'); sky.addColorStop(0.5, '#e9eef0'); sky.addColorStop(0.52, '#7f8a70'); sky.addColorStop(1, '#4a5a40');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(Math.random() * 256, 20 + Math.random() * 30, 12 + Math.random() * 22, 3 + Math.random() * 5, 0, 0, 7); ctx.fill(); }
  mirror = new THREE.CanvasTexture(canvas);
  mirror.mapping = THREE.EquirectangularReflectionMapping;
  mirror.colorSpace = THREE.SRGBColorSpace;
  return mirror;
}
const picture = (draw) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; draw(canvas.getContext('2d'), 128); const made = new THREE.CanvasTexture(canvas); made.colorSpace = THREE.SRGBColorSpace; return made; };
const kinds = [];
function make() {
  for (let n = 0; n < 10; n++) {
    const lit = n < 5, drawn = Math.random();
    const day = picture((ctx, s) => {
      const glass = ctx.createLinearGradient(0, 0, 0, s);
      glass.addColorStop(0, '#a9c9dc'); glass.addColorStop(0.5, '#5f7f90'); glass.addColorStop(1, '#22323c');
      ctx.fillStyle = glass; ctx.fillRect(0, 0, s, s);
      if (n % 3 === 0) { ctx.fillStyle = 'rgba(16,20,26,0.7)'; ctx.fillRect(0, 0, s, s); ctx.fillStyle = 'rgba(230,200,150,0.5)'; ctx.fillRect(30 + Math.random() * 50, 26, 18, 14); ctx.fillStyle = 'rgba(70,60,52,0.8)'; ctx.fillRect(Math.random() * 60, s - 34, 50, 34); } // looking in: a dim room
      else for (let x = 0; x < s; x += 10 + Math.random() * 22) { ctx.fillStyle = `rgba(36,50,44,${0.3 + Math.random() * 0.25})`; const tall = s * (0.18 + Math.random() * 0.28); ctx.fillRect(x, s - tall, 12 + Math.random() * 20, tall); }                 // roofs and trees opposite, mirrored
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; const lean = Math.random() * 70; ctx.beginPath(); ctx.moveTo(lean + 26, 0); ctx.lineTo(lean + 52, 0); ctx.lineTo(lean + 6, s); ctx.lineTo(lean - 20, s); ctx.fill();                                              // a slanting shine
      if (drawn < 0.3) { const drop = s * (0.3 + Math.random() * 0.4); ctx.fillStyle = 'rgba(238,232,216,0.85)'; ctx.fillRect(0, 0, s, drop); ctx.fillStyle = 'rgba(0,0,0,0.09)'; for (let y = 4; y < drop; y += 7) ctx.fillRect(0, y, s, 1.5); }   // a blind part-way down
      else if (drawn < 0.55) { ctx.fillStyle = ['rgba(232,220,196,0.85)', 'rgba(196,214,222,0.85)', 'rgba(226,190,170,0.85)'][n % 3]; const fold = s * (0.16 + Math.random() * 0.12); ctx.fillRect(0, 0, fold, s); ctx.fillRect(s - fold, 0, fold, s); ctx.fillStyle = 'rgba(0,0,0,0.1)'; for (let x = 3; x < fold; x += 6) { ctx.fillRect(x, 0, 1.5, s); ctx.fillRect(s - x, 0, 1.5, s); } } // curtains, pulled back
      const eave = ctx.createLinearGradient(0, 0, 0, s * 0.4); eave.addColorStop(0, 'rgba(0,0,0,0.45)'); eave.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eave; ctx.fillRect(0, 0, s, s * 0.4);                                                                                                                                          // the shadow of the wall above
    });
    const night = picture((ctx, s) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, s, s);
      if (!lit) return;
      if (n === 4) { ctx.fillStyle = 'rgba(40,70,120,0.6)'; ctx.fillRect(0, 0, s, s); const glow = ctx.createRadialGradient(40, 96, 0, 40, 96, 90); glow.addColorStop(0, 'rgba(150,200,255,0.95)'); glow.addColorStop(1, 'rgba(60,100,170,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, s, s); return; } // the television is on
      const tone = ['255,217,138', '255,233,184', '255,192,112', '255,238,214'][n % 4];
      ctx.fillStyle = `rgba(${tone},0.62)`; ctx.fillRect(0, 0, s, s);
      const lx = 30 + Math.random() * 70, ly = 24 + Math.random() * 30, lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, 100);
      lamp.addColorStop(0, 'rgba(255,250,235,1)'); lamp.addColorStop(0.25, `rgba(${tone},0.7)`); lamp.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = lamp; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(30,20,14,0.6)';
      if (n % 2) ctx.fillRect(Math.random() * 60, s - 30, 62, 30);                                                                                  // a sofa or a table, in silhouette
      if (n === 1) { ctx.beginPath(); ctx.arc(84, s - 64, 11, 0, 7); ctx.fill(); ctx.fillRect(70, s - 54, 28, 54); }                               // somebody at the window
      if (drawn < 0.3) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 2; y < s; y += 9) ctx.fillRect(0, y, s, 3); }                             // light through the slats of a blind
      else if (drawn < 0.55) { ctx.fillStyle = 'rgba(60,30,20,0.5)'; ctx.fillRect(0, 0, s * 0.2, s); ctx.fillRect(s * 0.8, 0, s * 0.2, s); }
    });
    kinds.push(new THREE.MeshStandardMaterial({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.12, metalness: 0.5, envMap: skyMirror(), envMapIntensity: 1 }));
  }
}
// A pane of glass for a window: one of ten, picked by chance, so that a row of windows is never a row of copies.
export function windowPane() {
  if (!kinds.length) make();
  return kinds[(Math.random() * kinds.length) | 0];
}
// Each frame: the rooms come on as it gets dark, and by night there is no bright sky left for the glass to mirror.
export function updatePanes() {
  const night = 1 - (daylight.value - 0.14) / 0.86;
  for (const kind of kinds) { kind.emissiveIntensity = 0.04 + 1.25 * Math.max(0, night - 0.25) / 0.75; kind.envMapIntensity = 0.12 + 0.9 * (1 - night); }
}
// Paint that has seen some weather: mottled where it went on thick and thin, faded in patches by the sun, streaked
// by the rain, chipped here and there. (Pale, so that it takes the colour of whatever wall it is put on.)
let paintMap = null;
export function weathered() {
  if (paintMap) return paintMap;
  const canvas = document.createElement('canvas'), s = 512;
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2efe9'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 46; i++) { const x = Math.random() * s, y = Math.random() * s, r = 40 + Math.random() * 120, blot = ctx.createRadialGradient(x, y, 0, x, y, r), tone = Math.random() < 0.5 ? '255,255,255' : '110,100,88'; blot.addColorStop(0, `rgba(${tone},0.15)`); blot.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = blot; ctx.fillRect(0, 0, s, s); }
  for (let i = 0; i < 18; i++) { ctx.fillStyle = `rgba(70,60,48,${0.04 + Math.random() * 0.07})`; ctx.fillRect(Math.random() * s, 0, 2 + Math.random() * 6, s * (0.3 + Math.random() * 0.7)); }  // rain streaks, from the top
  const damp = ctx.createLinearGradient(0, s * 0.82, 0, s); damp.addColorStop(0, 'rgba(60,54,44,0)'); damp.addColorStop(1, 'rgba(60,54,44,0.3)');
  ctx.fillStyle = damp; ctx.fillRect(0, s * 0.82, s, s * 0.18);                                                                                                                                          // dirt and damp along the bottom
  const eave = ctx.createLinearGradient(0, 0, 0, s * 0.08); eave.addColorStop(0, 'rgba(30,24,18,0.3)'); eave.addColorStop(1, 'rgba(30,24,18,0)');
  ctx.fillStyle = eave; ctx.fillRect(0, 0, s, s * 0.08);                                                                                                                                                 // the shadow under the roof
  for (let i = 0; i < 7000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.04)`; ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5); }
  for (let i = 0; i < 14; i++) { const x = Math.random() * s, y = Math.random() * s; ctx.fillStyle = 'rgba(120,112,100,0.5)'; ctx.beginPath(); ctx.ellipse(x, y, 1.5 + Math.random() * 3, 1 + Math.random() * 2.5, Math.random() * 3, 0, 7); ctx.fill(); } // chips
  paintMap = new THREE.CanvasTexture(canvas);
  paintMap.colorSpace = THREE.SRGBColorSpace;
  return paintMap;
}
