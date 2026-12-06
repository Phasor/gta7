// Miami: the downtown at the end of the road. Ten buildings,
// all different: pastel art-deco hotels with neon signs and fins, white condo
// blocks with balconies, and glass towers. Their windows glow at night.
//
// Every building has a ground-floor lobby you can walk into through sliding
// glass doors: hotel and office receptions with lifts and seating, a bank with
// tellers and a vault, and a nightclub with a bar and a lit dance floor. The
// floors above are a shell.
import * as THREE from 'three';
import { addObstacle, addFloor, addInterior, wind } from './world.js';
import { clearings, daylight } from './grass.js';
import { block, canvasTexture, speckle, makeMaterials, addPalm } from './house.js';
import { label } from './store.js';
import { pavingMaterial, kerbMaterial, tileAlong } from './road.js';
import { updatePanes } from './panes.js';

const FLOOR = 3.3;       // height of one storey
const LOBBY = 4.6;       // height of the ground floor
const BAY = 3;           // width of one window bay
const BASE = 0.15;       // the lobby floor is a small step up from the pavement
const NEAR_EDGE = -9, FAR_EDGE = 0; // the outer edges of the street's pavements
const css = (hex) => `#${new THREE.Color(hex).getHexString()}`;

// What the glass reflects: a picture of the sky all round, with a line of buildings along the horizon.
let mirror = null;
function skyMirror() {
  if (mirror) return mirror;
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d'), sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#3f7fc4'); sky.addColorStop(0.42, '#9cc8ea'); sky.addColorStop(0.5, '#e9eef0'); sky.addColorStop(0.52, '#8a8f8c'); sky.addColorStop(1, '#4a4d4c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(Math.random() * 512, 40 + Math.random() * 60, 20 + Math.random() * 40, 5 + Math.random() * 8, 0, 0, 7); ctx.fill(); } // clouds
  for (let x = 0; x < 512; x += 6 + Math.random() * 14) { const tall = 6 + Math.random() * 34, wide = 6 + Math.random() * 12; ctx.fillStyle = ['#7d8790', '#a39a8c', '#6c7f8c', '#b8a898'][(Math.random() * 4) | 0]; ctx.fillRect(x, 130 - tall, wide, tall); } // the buildings across the street
  mirror = new THREE.CanvasTexture(canvas);
  mirror.mapping = THREE.EquirectangularReflectionMapping;
  mirror.colorSpace = THREE.SRGBColorSpace;
  return mirror;
}
const skins = []; // every facade's material, so the windows can come on at night

// A facade: an 8 x 8 grid of windows, plus a matching picture of the rooms that are lit at night.
const skinsMade = new Map();
function facade(style, wallHex, glassCss) {
  const alike = `${style}|${wallHex}|${glassCss}`;
  if (skinsMade.has(alike)) return skinsMade.get(alike);
  const cell = 64, size = cell * 8, FINE = 2; // (the paint is drawn at twice the detail of everything else)
  const windows = [];
  const map = canvasTexture(size * FINE, (ctx) => {
    ctx.scale(FINE, FINE);
    ctx.fillStyle = css(wallHex);
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 9000, 0.03);
    // Paint is never one even colour: it is mottled where it went on thick and thin, faded in patches by the sun,
    // darker where the damp gets in, patched where it was touched up, and crazed with hairline cracks.
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * size, y = Math.random() * size, r = 40 + Math.random() * 110, blot = ctx.createRadialGradient(x, y, 0, x, y, r), light = Math.random() < 0.5;
      blot.addColorStop(0, `rgba(${light ? '255,250,235' : '50,42,34'},${0.05 + Math.random() * 0.07})`);
      blot.addColorStop(1, `rgba(${light ? '255,250,235' : '50,42,34'},0)`);
      ctx.fillStyle = blot;
      ctx.fillRect(0, 0, size, size);
    }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgba(255,252,240,${0.05 + Math.random() * 0.06})`; ctx.fillRect(Math.random() * size, Math.random() * size, 30 + Math.random() * 90, 20 + Math.random() * 70); } // sun-faded patches
    for (let i = 0; i < 14; i++) { // rain streaks and weathering
      ctx.fillStyle = `rgba(60,50,40,${0.03 + Math.random() * 0.05})`;
      ctx.fillRect(Math.random() * size, 0, 2 + Math.random() * 5, size);
    }
    if (style !== 'glass') {
      for (let i = 0; i < 5; i++) { // squares touched up later with a tin of not quite the same colour
        const x = Math.random() * size, y = Math.random() * size, w = 18 + Math.random() * 46, h = 14 + Math.random() * 34;
        ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,250' : '90,80,70'},0.07)`; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(60,50,40,0.06)'; ctx.lineWidth = 0.6; ctx.strokeRect(x, y, w, h);
      }
      for (let i = 0; i < 60; i++) { // brush and roller marks
        ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.025)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 20 + Math.random() * 60);
      }
      ctx.strokeStyle = 'rgba(40,34,28,0.22)'; ctx.lineWidth = 0.6;
      for (let i = 0; i < 9; i++) { let x = Math.random() * size, y = Math.random() * size, a = Math.random() * 6.28; ctx.beginPath(); ctx.moveTo(x, y); for (let step = 0; step < 6; step++) { a += (Math.random() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; ctx.lineTo(x, y); } ctx.stroke(); }
      for (let i = 0; i < 12; i++) { const x = Math.random() * size, y = Math.random() * size; ctx.fillStyle = 'rgba(120,112,100,0.5)'; ctx.beginPath(); ctx.ellipse(x, y, 1 + Math.random() * 2.5, 0.8 + Math.random() * 2, Math.random() * 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - 2, y + 1.5, 4, 0.8); } // chips where the paint has flaked off
    }
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const x = col * cell, y = row * cell;
      if (style === 'glass') {
        // Curtain wall: glass from edge to edge, a darker band at each floor, thin metal frames.
        const sky = ctx.createLinearGradient(0, y, 0, y + cell);
        sky.addColorStop(0, 'rgba(255,255,255,0.32)');
        sky.addColorStop(0.5, 'rgba(255,255,255,0.05)');
        sky.addColorStop(1, 'rgba(0,0,0,0.25)');
        ctx.fillStyle = glassCss;
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = sky;
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.14})`;
        ctx.fillRect(x, y, cell, cell);
        if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(235,235,225,0.35)'; ctx.fillRect(x + 2, y, cell - 2, 6 + Math.random() * 22); }               // a blind part-way down
        ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y, cell - 2, cell - 14); ctx.clip();                                                             // the sky's shine, slanting across the pane
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); const lean = Math.random() * 30; ctx.moveTo(x + 8 + lean, y); ctx.lineTo(x + 22 + lean, y); ctx.lineTo(x + 2 + lean, y + cell); ctx.lineTo(x - 12 + lean, y + cell); ctx.fill(); ctx.restore();
        ctx.fillStyle = 'rgba(15,25,35,0.6)';
        ctx.fillRect(x, y + cell - 13, cell, 13);
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x, y, cell, 2.5);                                                                             // the shadow under each floor band
        ctx.fillStyle = 'rgba(210,220,225,0.8)';
        ctx.fillRect(x, y, 2, cell);
        ctx.fillRect(x, y + cell - 14, cell, 1.5);
        windows.push([x + 2, y, cell - 2, cell - 14]);
        continue;
      }
      const wide = style === 'condo';
      const wx = x + (wide ? 7 : 17), wy = y + 12, ww = wide ? 50 : 30, wh = wide ? 40 : 38;
      const course = ctx.createLinearGradient(0, y, 0, y + 9);                 // the shadow of the floor line above, soft on the paint
      course.addColorStop(0, 'rgba(30,24,18,0.26)'); course.addColorStop(1, 'rgba(30,24,18,0)');
      ctx.fillStyle = course; ctx.fillRect(x, y, cell, 9);
      const drip = ctx.createLinearGradient(0, wy + wh, 0, y + cell);          // the stain that runs down from every sill
      drip.addColorStop(0, 'rgba(45,38,30,0.24)'); drip.addColorStop(1, 'rgba(45,38,30,0)');
      ctx.fillStyle = drip;
      ctx.fillRect(wx + 1, wy + wh + 4, 4, y + cell - wy - wh - 4); ctx.fillRect(wx + ww - 5, wy + wh + 4, 4, y + cell - wy - wh - 4);
      ctx.save();                                     // the soft shade that gathers round an opening, deepest beneath it
      ctx.shadowColor = 'rgba(20,14,8,0.5)'; ctx.shadowBlur = 9; ctx.shadowOffsetX = -2 * FINE; ctx.shadowOffsetY = 4 * FINE;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';             // the opening in the wall: dark all round, where the wall's thickness shows
      ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';        // ...its bottom ledge and one side catch the light
      ctx.fillRect(wx - 5, wy + wh + 1, ww + 10, 4); ctx.fillRect(wx + ww + 1, wy - 5, 4, wh + 10);
      const under = ctx.createLinearGradient(0, wy + wh + 5, 0, wy + wh + 13); // shadow thrown under the sill, fading down the wall
      under.addColorStop(0, 'rgba(0,0,0,0.42)'); under.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = under; ctx.fillRect(wx - 6, wy + wh + 5, ww + 10, 8);
      ctx.fillStyle = '#f2efe6';                      // frame
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      // The glass: by day it shows the sky above and the dark shapes of the buildings opposite below, and here and
      // there you can see past the shine into the room.
      const pane = ctx.createLinearGradient(0, wy, 0, wy + wh);
      pane.addColorStop(0, '#a9c9dc'); pane.addColorStop(0.5, '#6f8b98'); pane.addColorStop(1, glassCss);
      ctx.fillStyle = pane;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
      if (Math.random() < 0.3) {                      // looking in: a dim room, a lampshade, the back of a chair
        ctx.fillStyle = 'rgba(18,22,28,0.72)'; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(230,200,150,0.5)'; ctx.fillRect(wx + 4 + Math.random() * (ww - 12), wy + 6, 5, 4);
        ctx.fillStyle = 'rgba(70,60,52,0.8)'; ctx.fillRect(wx + Math.random() * (ww - 14), wy + wh - 9, 12, 9);
      } else {                                        // the skyline across the street, mirrored
        for (let bx = wx; bx < wx + ww; bx += 4 + Math.random() * 7) { ctx.fillStyle = `rgba(40,52,64,${0.3 + Math.random() * 0.25})`; const tall = wh * (0.2 + Math.random() * 0.3); ctx.fillRect(bx, wy + wh - tall, 4 + Math.random() * 6, tall); }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';       // a slanting shine
      const lean = Math.random() * ww * 0.6; ctx.beginPath(); ctx.moveTo(wx + lean + 6, wy); ctx.lineTo(wx + lean + 13, wy); ctx.lineTo(wx + lean - 3, wy + wh); ctx.lineTo(wx + lean - 10, wy + wh); ctx.fill();
      ctx.restore();
      if (Math.random() < 0.55) {                     // blinds or curtains, drawn part-way
        const drop = wh * (0.25 + Math.random() * 0.55);
        ctx.fillStyle = ['rgba(240,235,220,0.8)', 'rgba(215,200,170,0.75)', 'rgba(190,205,215,0.75)'][(Math.random() * 3) | 0];
        ctx.fillRect(wx, wy, ww, drop);
        ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let slat = wy + 2; slat < wy + drop; slat += 2.5) ctx.fillRect(wx, slat, ww, 0.6);
      }
      const eave = ctx.createLinearGradient(0, wy, 0, wy + wh * 0.45);           // the shadow of the wall above falls across the top of the glass
      eave.addColorStop(0, 'rgba(0,0,0,0.5)'); eave.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eave; ctx.fillRect(wx, wy, ww, wh * 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(wx, wy, 3, wh);            // ...and of its side
      ctx.fillStyle = '#f2efe6';                      // glazing bars
      ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      if (!wide) ctx.fillRect(wx, wy + wh / 2 - 1, ww, 2);
      windows.push([wx, wy, ww, wh]);
    }
  }, 1, 1);
  // The rooms behind the glass, as they look lit up at night. Fewer than half are lit, and no two are alike.
  const lit = canvasTexture(size * FINE, (ctx) => {
    ctx.scale(FINE, FINE);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    for (const [wx, wy, ww, wh] of windows) {
      if (Math.random() > 0.42) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
      const strength = 0.55 + Math.random() * 0.45;
      if (style === 'glass') {                        // an office: cold strip lights along the ceiling, desks and screens below
        ctx.fillStyle = `rgba(${Math.random() < 0.7 ? '205,225,240' : '255,226,170'},${strength * 0.75})`; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = `rgba(255,255,255,${strength})`; for (let lx = wx + 4; lx < wx + ww - 8; lx += 16) ctx.fillRect(lx, wy + 4, 10, 2);
        ctx.fillStyle = 'rgba(20,24,30,0.75)'; for (let dx = wx + 3; dx < wx + ww - 8; dx += 14) { ctx.fillRect(dx, wy + wh - 12, 10, 12); if (Math.random() < 0.5) ctx.fillRect(dx + 3, wy + wh - 22, 4, 10); }
        ctx.fillStyle = 'rgba(120,190,255,0.9)'; for (let dx = wx + 5; dx < wx + ww - 8; dx += 14) if (Math.random() < 0.5) ctx.fillRect(dx, wy + wh - 17, 5, 4);
      } else if (Math.random() < 0.14) {              // somebody watching television in the dark
        ctx.fillStyle = 'rgba(40,70,120,0.55)'; ctx.fillRect(wx, wy, ww, wh);
        const glow = ctx.createRadialGradient(wx + ww * 0.3, wy + wh * 0.75, 0, wx + ww * 0.3, wy + wh * 0.75, ww * 0.7);
        glow.addColorStop(0, 'rgba(150,200,255,0.95)'); glow.addColorStop(1, 'rgba(60,100,170,0)');
        ctx.fillStyle = glow; ctx.fillRect(wx, wy, ww, wh);
      } else {                                        // a room: a lamp, and the light falling away from it
        const tone = ['255,217,138', '255,233,184', '255,192,112', '255,238,214', '214,232,255'][(Math.random() * 5) | 0];
        ctx.fillStyle = `rgba(${tone},${strength * 0.6})`; ctx.fillRect(wx, wy, ww, wh);
        const lx = wx + ww * (0.2 + Math.random() * 0.6), ly = wy + wh * (0.15 + Math.random() * 0.3), lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, ww * 0.8);
        lamp.addColorStop(0, `rgba(255,250,235,${strength})`); lamp.addColorStop(0.25, `rgba(${tone},${strength * 0.7})`); lamp.addColorStop(1, `rgba(${tone},0)`);
        ctx.fillStyle = lamp; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(30,20,14,0.6)';         // what is in it, in silhouette
        if (Math.random() < 0.5) ctx.fillRect(wx + Math.random() * (ww - 16), wy + wh - 8, 16, 8);                                                       // a sofa or a table
        if (Math.random() < 0.3) { const px = wx + 5 + Math.random() * (ww - 10); ctx.beginPath(); ctx.arc(px, wy + wh - 17, 3, 0, 7); ctx.fill(); ctx.fillRect(px - 4, wy + wh - 14, 8, 14); } // somebody standing at the window
        if (Math.random() < 0.35) { ctx.fillRect(wx + 4 + Math.random() * (ww - 14), wy + 8, 7, 5); }                                                    // a picture on the far wall
        const drawn = Math.random();
        if (drawn < 0.35) { ctx.fillStyle = 'rgba(60,30,20,0.45)'; const fold = ww * (0.12 + Math.random() * 0.14); ctx.fillRect(wx, wy, fold, wh); ctx.fillRect(wx + ww - fold, wy, fold, wh); } // curtains pulled back
        else if (drawn < 0.55) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let slat = wy + 1; slat < wy + wh; slat += 3) ctx.fillRect(wx, slat, ww, 1); }                                          // blinds, with the light coming through the slats
      }
      ctx.restore();
      ctx.fillStyle = '#000';                         // the glazing bars stay dark against the light
      if (style !== 'glass') { ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh); if (ww < 40) ctx.fillRect(wx, wy + wh / 2 - 1, ww, 2); }
    }
  }, 1, 1);
  map.anisotropy = 8;
  lit.anisotropy = 4;
  const relief = canvasTexture(size, (ctx) => { // how far each part stands out: white is proud of the wall, black is set back
    ctx.fillStyle = style === 'glass' ? '#777' : '#b4b4b4';
    ctx.fillRect(0, 0, size, size);
    if (style !== 'glass') for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},0.07)`; ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2); } // the grain of the render
    for (const [wx, wy, ww, wh] of windows) {
      if (style === 'glass') { ctx.fillStyle = '#fff'; ctx.fillRect(wx - 2, wy, 3, cell); ctx.fillRect(wx - 2, wy + wh, cell, 14); ctx.fillStyle = '#555'; ctx.fillRect(wx + 1, wy, ww - 1, wh); continue; }
      ctx.fillStyle = '#fff'; ctx.fillRect(wx - 5, wy + wh + 1, ww + 10, 5);  // the sill
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 4); // the opening
      ctx.fillStyle = '#6a6a6a'; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4); // the frame, a little way in
      ctx.fillStyle = '#1c1c1c'; ctx.fillRect(wx, wy, ww, wh);                 // the glass, furthest back
    }
  }, 1, 1);
  // Where it shines: paint is dull and glass is smooth and mirror-like. (Green: how rough. Blue: how much like a mirror.)
  const shine = canvasTexture(size, (ctx) => {
    ctx.fillStyle = style === 'glass' ? 'rgb(0,110,90)' : 'rgb(0,225,0)';
    ctx.fillRect(0, 0, size, size);
    if (style !== 'glass') for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(0,${Math.random() < 0.5 ? 255 : 150},0,0.2)`; ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3); } // (paint is glossier in some places than others)
    ctx.fillStyle = style === 'glass' ? 'rgb(0,22,170)' : 'rgb(0,26,150)';
    for (const [wx, wy, ww, wh] of windows) ctx.fillRect(wx, wy, ww, wh);
  }, 1, 1);
  shine.colorSpace = THREE.NoColorSpace;
  const skin = new THREE.MeshStandardMaterial({
    bumpMap: relief, bumpScale: style === 'glass' ? 1.2 : 2.6,
    map, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 0.1,
    roughness: 1, metalness: 1, roughnessMap: shine, metalnessMap: shine,
    envMap: skyMirror(), envMapIntensity: 1,
  });
  {
    const rect = style === 'glass' ? [2 / 64, 0, 62 / 64, 50 / 64] : style === 'condo' ? [7 / 64, 12 / 64, 50 / 64, 40 / 64] : [17 / 64, 12 / 64, 30 / 64, 38 / 64]; // where the glass is in each square: x, y from the top, width, height
    const rooms = roomsFor(style, rect), frame = new THREE.Vector4(rect[0], 1 - rect[1] - rect[3], rect[0] + rect[2], 1 - rect[1]);
    skin.onBeforeCompile = (shader) => {
      shader.uniforms.roomsMap = { value: rooms };
      shader.uniforms.winRect = { value: frame };
      shader.uniforms.roomsDay = roomsDay;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D roomsMap;\nuniform vec4 winRect;\nuniform float roomsDay;\nvec3 roomLook = vec3(0.0);\nfloat roomSeen = 0.0;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec2 square = vMapUv * 8.0, corner = floor(square), inSquare = square - corner;
          if (inSquare.x > winRect.x && inSquare.x < winRect.z && inSquare.y > winRect.y && inSquare.y < winRect.w) {
            // Which way are we looking, measured along the wall and up it?
            vec3 q0 = dFdx(vViewPosition), q1 = dFdy(vViewPosition), wallOut = normalize(vNormal);
            vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv);
            vec3 q1perp = cross(q1, wallOut), q0perp = cross(wallOut, q0);
            vec3 along = q1perp * s0.x + q0perp * s1.x, upward = q1perp * s0.y + q0perp * s1.y;
            float most = max(dot(along, along), dot(upward, upward)), scale = most == 0.0 ? 0.0 : inversesqrt(most);
            vec3 toEye = normalize(vViewPosition);
            vec2 slide = vec2(dot(toEye, along * scale), dot(toEye, upward * scale)) / max(0.2, dot(toEye, wallOut));
            // The room goes back from the glass. Follow the line of sight in until it meets the far wall, a side wall, the ceiling or the floor.
            float deep = 0.95;
            float toSide = slide.x > 0.0 ? (inSquare.x - winRect.x) / max(slide.x, 0.0001) : (winRect.z - inSquare.x) / max(-slide.x, 0.0001);
            float toTop = slide.y > 0.0 ? (inSquare.y - winRect.y) / max(slide.y, 0.0001) : (winRect.w - inSquare.y) / max(-slide.y, 0.0001);
            float reach = min(deep, min(toSide, toTop));
            vec2 met = clamp(inSquare - slide * reach, winRect.xy + 0.004, winRect.zw - 0.004);
            vec3 room = texture2D(roomsMap, (corner + met) / 8.0).rgb;
            if (reach < deep) room *= toSide < toTop ? 0.72 : (slide.y > 0.0 ? 0.5 : 0.9);       // a side wall; or the floor (dark), or the ceiling (pale)
            roomLook = room * mix(1.0, 0.62, reach / deep);                                      // dimmer the further in
            roomSeen = 1.0;
            diffuseColor.rgb = mix(diffuseColor.rgb, roomLook * 0.6, 0.4 * roomsDay);             // by day: a glimpse in, past the shine on the glass
          }
        }`)
        .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
          vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv);
          if (roomSeen > 0.5) { // at night, a lit window shows its room, lit; an unlit one is dark
            vec2 base = floor(vMapUv * 8.0), span = winRect.zw - winRect.xy;
            vec3 lamp = max(texture2D(emissiveMap, (base + winRect.xy + span * vec2(0.3, 0.3)) / 8.0).rgb, max(texture2D(emissiveMap, (base + winRect.xy + span * vec2(0.71, 0.33)) / 8.0).rgb, texture2D(emissiveMap, (base + winRect.xy + span * vec2(0.32, 0.72)) / 8.0).rgb));
            float on = step(0.1, max(lamp.r, max(lamp.g, lamp.b)));
            emissiveColor.rgb = roomLook * 1.5 * on * (lamp / max(0.001, max(lamp.r, max(lamp.g, lamp.b))));
          }
          totalEmissiveRadiance *= emissiveColor.rgb;
        #endif`);
    };
    skin.customProgramCacheKey = () => 'rooms-behind-glass';
  }
  skins.push(skin);
  skinsMade.set(alike, skin);
  return skin;
}

// A box whose sides are covered in windows, one bay wide and one storey high each.
function storeys(w, floors, d) {
  const geometry = new THREE.BoxGeometry(w, floors * FLOOR, d);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4); // 0,1: the +x and -x sides; 2,3: top and bottom; 4,5: front and back
    if (face === 2 || face === 3) uv.setXY(i, 0.002, 0.002); // roofs are plain wall
    else uv.setXY(i, uv.getX(i) * ((face < 2 ? d : w) / BAY) / 8, uv.getY(i) * floors / 8);
  }
  return geometry;
}

// Letters stacked down a strip, for neon signs on fins.
function verticalSign(text, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64 * text.length;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#16121c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...text].forEach((letter, i) => ctx.fillText(letter, 32, 34 + i * 64));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture });
}

// Indoor surfaces glow a little by themselves, so lobbies look lit without needing lamps.
const glowing = (color, strength = 0.35, roughness = 0.6, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness, ...extra });

// --- The lobby inside each building ---------------------------------------------------
// Measurements are from the middle of the building with its front toward +Z.
// The numbers round a roulette wheel, in the order they really go, and which of them are red.
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function wheelFace() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d'), step = Math.PI * 2 / 37;
  ctx.fillStyle = '#6a4a22';
  ctx.fillRect(0, 0, 512, 512);
  WHEEL.forEach((number, i) => {
    ctx.fillStyle = number === 0 ? '#1f8a45' : REDS.has(number) ? '#c9261e' : '#141414';
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 250, i * step, (i + 1) * step);
    ctx.fill();
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate((i + 0.5) * step);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(228, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(String(number), 0, 0);
    ctx.restore();
  });
  ctx.strokeStyle = '#d9a83a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 37; i++) { ctx.beginPath(); ctx.moveTo(256 + Math.cos(i * step) * 150, 256 + Math.sin(i * step) * 150); ctx.lineTo(256 + Math.cos(i * step) * 250, 256 + Math.sin(i * step) * 250); ctx.stroke(); }
  ctx.fillStyle = '#7a5526';
  ctx.beginPath(); ctx.arc(256, 256, 150, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(256, 256, 150, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function furnishLobby(tower, spec, solid) {
  const { w, d, kind } = spec;
  const inW = w - 0.7, inD = d - 0.7;
  const accent = glowing(spec.accent, 0.3), dark = glowing(0x2a2622, 0.15, 0.5), steel = glowing(0xb9bcbe, 0.2, 0.3, { metalness: 0.6 });
  const gold = glowing(0xc9a24a, 0.3, 0.3, { metalness: 0.7 }), cream = glowing(0xf2ecdf, 0.4), leaf = glowing(0x4f7a35, 0.25, 1);
  const fabric = glowing(new THREE.Color(spec.accent).lerp(new THREE.Color(0x30303a), 0.45), 0.25, 1);
  const neon = new THREE.MeshBasicMaterial({ color: spec.neon });
  const put = (material, bw, bh, bd, px, y, pz) => block(tower, material, bw, bh, bd, px, BASE + y, pz); // y: centre height above the lobby floor
  const thing = (material, bw, bh, bd, px, pz) => { solid(px, pz, bw, bd, BASE + bh); return put(material, bw, bh, bd, px, bh / 2, pz); };
  const round = (material, radius, height, px, y, pz) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 18), material);
    mesh.position.set(px, BASE + y, pz);
    tower.add(mesh);
    return mesh;
  };

  // Polished floor in two tones, glowing walls with a coloured band, and a lit ceiling.
  const tiles = canvasTexture(128, (ctx, s) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#f1ebdd' : css(new THREE.Color(spec.accent).lerp(new THREE.Color(0xf1ebdd), 0.55));
      ctx.fillRect(i * 64, j * 64, 64, 64);
    }
    speckle(ctx, s, 900, 0.04);
    ctx.strokeStyle = 'rgba(90,80,60,0.35)';
    ctx.strokeRect(0, 0, 64, 64); ctx.strokeRect(64, 64, 64, 64);
  }, inW / 3, inD / 3);
  put(new THREE.MeshStandardMaterial({ map: tiles, emissiveMap: tiles, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.25 }), inW, 0.04, inD, 0, 0, 0).castShadow = false;
  const wallTone = glowing(new THREE.Color(spec.wall).lerp(new THREE.Color(0xffffff), 0.55), 0.4, 0.9);
  put(wallTone, inW, LOBBY - BASE, 0.06, 0, (LOBBY - BASE) / 2, -d / 2 + 0.36);
  put(wallTone, 0.06, LOBBY - BASE, inD, -w / 2 + 0.36, (LOBBY - BASE) / 2, 0);
  put(wallTone, 0.06, LOBBY - BASE, inD, w / 2 - 0.36, (LOBBY - BASE) / 2, 0);
  put(accent, inW, 0.9, 0.08, 0, 0.45, -d / 2 + 0.38);
  put(accent, 0.08, 0.9, inD, -w / 2 + 0.38, 0.45, 0);
  put(accent, 0.08, 0.9, inD, w / 2 - 0.38, 0.45, 0);
  put(cream, inW, 0.06, inD, 0, LOBBY - BASE - 0.12, 0).castShadow = false;
  const lightPanel = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
  for (let px = -inW / 2 + 2.5; px < inW / 2 - 1; px += 5) for (let pz = -inD / 2 + 2.5; pz < inD / 2 - 1; pz += 5) put(lightPanel, 1.3, 0.03, 1.3, px, LOBBY - BASE - 0.16, pz);

  // Four columns holding up the tower above.
  for (const [cx, cz] of [[-w / 4, -d / 5], [w / 4, -d / 5], [-w / 4, d / 5], [w / 4, d / 5]]) {
    if (kind === 'club' && cz < 0) continue; // the club keeps its dance floor clear
    round(kind === 'bank' ? cream : gold, 0.34, LOBBY - BASE, cx, (LOBBY - BASE) / 2, cz);
    round(dark, 0.42, 0.25, cx, 0.125, cz);
    solid(cx, cz, 0.7, 0.7, LOBBY);
  }
  // Big potted plants just inside the doors.
  for (const side of [-1, 1]) {
    round(glowing(0xb8643c, 0.2, 0.9), 0.36, 0.7, side * 3.0, 0.35, d / 2 - 1.4);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), leaf);
    bush.position.set(side * 3.0, BASE + 1.45, d / 2 - 1.4);
    bush.scale.y = 1.4;
    tower.add(bush);
    solid(side * 3.0, d / 2 - 1.4, 0.7, 0.7, 2.2);
  }
  const back = -d / 2 + 0.4; // the inside face of the back wall

  if (kind === 'club') {
    // Nightclub: a mirror ball, a DJ booth, a great stack of speakers, and a long bar with stools and bottles.
    const colours = [0x3f7fff, 0x3fe0ff, 0xffe14f, 0x7a4fff, 0x3fff9a, 0xff6a3f]; // (no pink)
    thing(dark, 1.7, 3.4, 1.1, w / 2 - 2.2, back + 0.95);                         // the big speaker: taller than a man
    for (const [cy, r] of [[0.75, 0.62], [1.95, 0.5], [2.9, 0.26]]) { round(steel, r, 0.06, w / 2 - 2.2, cy, back + 1.52).rotation.x = Math.PI / 2; round(dark, r * 0.78, 0.07, w / 2 - 2.2, cy, back + 1.53).rotation.x = Math.PI / 2; }
    put(neon, 1.7, 0.05, 0.04, w / 2 - 2.2, 3.42, back + 1.5);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15, flatShading: true, emissive: 0x888888 }));
    ball.position.set(0, LOBBY - 1.0, -d / 5);
    tower.add(ball);
    put(steel, 0.03, 0.5, 0.03, 0, LOBBY - BASE - 0.4, -d / 5);
    thing(dark, 3.2, 1.1, 0.9, 0, back + 0.9);                                   // DJ booth
    put(neon, 3.2, 0.06, 0.04, 0, 0.8, back + 1.37);
    for (const side of [-1, 1]) { thing(dark, 0.9, 1.9, 0.8, side * 2.6, back + 0.8); round(steel, 0.3, 0.05, side * 2.6, 1.3, back + 1.21).rotation.x = Math.PI / 2; }
    const barX = -w / 2 + 1.5, barLength = d * 0.55;
    thing(dark, 0.9, 1.1, barLength, barX, 0);
    put(accent, 1.0, 0.06, barLength + 0.1, barX, 1.13, 0);
    put(neon, 0.04, 0.06, barLength, barX + 0.47, 0.25, 0);
    for (let s = -barLength / 2 + 0.6; s < barLength / 2; s += 1.1) { round(steel, 0.05, 0.75, barX + 1.0, 0.375, s); round(fabric, 0.2, 0.08, barX + 1.0, 0.78, s); }
    for (let level = 0; level < 3; level++) {
      put(steel, 0.25, 0.03, barLength, -w / 2 + 0.52, 1.5 + level * 0.45, 0);
      for (let b = -barLength / 2 + 0.2; b < barLength / 2; b += 0.28) put(glowing(colours[Math.floor(Math.abs(b * 7 + level)) % 6], 0.5, 0.2), 0.09, 0.3, 0.09, -w / 2 + 0.52, 1.67 + level * 0.45, b);
    }
    for (const side of [-1, 1]) put(neon, 0.05, LOBBY - BASE - 0.4, 0.05, side * (w / 2 - 0.42), (LOBBY - BASE) / 2, back + 0.1);
    return;
  }

  if (kind === 'casino') {
    // Casino: rows of slot machines, gaming tables, and a cashier's cage at the back.
    const lights = [0xffd23a, 0xff5a30, 0x3fe0ff];
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const sx = -w / 2 + 2.6 + i * 1.15, sz = -d / 5 + row * 3.2;
      thing(dark, 0.85, 1.7, 0.7, sx, sz);
      put(new THREE.MeshBasicMaterial({ color: lights[(i + row) % 3] }), 0.62, 0.5, 0.03, sx, 1.25, sz + 0.37);  // lit screen
      put(gold, 0.87, 0.12, 0.72, sx, 1.76, sz);
      put(steel, 0.6, 0.06, 0.2, sx, 0.85, sz + 0.42);                                                           // coin tray
      round(steel, 0.025, 0.45, sx + 0.47, 1.05, sz + 0.2);                                                      // lever
      round(new THREE.MeshBasicMaterial({ color: 0xe0352b }), 0.05, 0.06, sx + 0.47, 1.3, sz + 0.2);
    }
    const felt = glowing(0x1f6a45, 0.35, 1);
    for (const [tx, tz, wheel] of [[w / 5, -d / 6, true], [w / 5 + 4.2, -d / 6, false], [w / 5 + 2.1, d / 6, false]]) {
      round(dark, 0.3, 0.8, tx, 0.4, tz);
      round(dark, 1.25, 0.1, tx, 0.85, tz);
      round(felt, 1.15, 0.04, tx, 0.92, tz);
      solid(tx, tz, 2.3, 2.3, 1.0);
      if (wheel) {                                                                                  // the roulette wheel, which really turns
        round(gold, 0.47, 0.1, tx, 0.98, tz);
        const turning = new THREE.Group();
        turning.position.set(tx, BASE + 1.036, tz);
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.43, 74), new THREE.MeshBasicMaterial({ map: wheelFace() }));
        face.rotation.x = -Math.PI / 2;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 0.09, 12), gold);
        hub.position.y = 0.045;
        turning.add(face, hub);
        const orbit = new THREE.Group();                                                            // carries the ball round
        orbit.position.copy(turning.position);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        ball.position.set(0.34, 0.024, 0);
        orbit.add(ball);
        tower.add(turning, orbit);
        spec.wheel = { turning, orbit, ball };
      }
      else for (let c = 0; c < 5; c++) put(cream, 0.09, 0.012, 0.13, tx - 0.5 + c * 0.25, 0.95, tz + 0.3); // cards dealt
      for (let s = 0; s < 4; s++) round(fabric, 0.2, 0.5, tx + Math.cos(s * 1.57 + 0.8) * 1.7, 0.25, tz + Math.sin(s * 1.57 + 0.8) * 1.7);
    }
    thing(dark, 5.4, 1.15, 0.9, 0, back + 1.6);                                                                  // cashier's cage
    put(gold, 5.5, 0.05, 1.0, 0, 1.18, back + 1.6);
    for (let bar = -2.6; bar <= 2.61; bar += 0.26) put(gold, 0.035, 1.3, 0.035, bar, 1.85, back + 1.95);
    put(gold, 5.4, 0.06, 0.06, 0, 2.5, back + 1.95);
    put(new THREE.MeshBasicMaterial({ map: label('CASHIER', 'CHIPS · PAYOUTS', '#16121c', css(spec.neon), 256, 128) }), 1.8, 0.7, 0.04, 0, 0.6, back + 2.07);
    put(new THREE.MeshBasicMaterial({ map: label(spec.name, 'GOOD LUCK', '#16121c', css(spec.neon), 1024, 256) }), 6, 1.5, 0.06, 0, 3.0, back + 0.05);
    for (const side of [-1, 1]) put(neon, 0.05, LOBBY - BASE - 0.4, 0.05, side * (w / 2 - 0.42), (LOBBY - BASE) / 2, back + 0.1);
    return;
  }

  if (kind === 'bank') {
    // Bank: a long teller counter behind glass, rope barriers for the queue, cash machines, and the vault.
    const counter = w * 0.5;
    thing(dark, counter, 1.15, 0.9, -w / 8, back + 1.6);
    put(gold, counter + 0.1, 0.05, 1.0, -w / 8, 1.18, back + 1.6);
    put(new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false }), counter, 1.2, 0.05, -w / 8, 1.8, back + 1.85);
    for (let t = 0; t < 4; t++) {
      const tx = -w / 8 - counter / 2 + (t + 0.5) * counter / 4;
      put(new THREE.MeshBasicMaterial({ map: label(`TELLER ${t + 1}`, null, '#1c2f52', '#f2f0e6', 256, 64) }), 1.2, 0.3, 0.04, tx, 2.65, back + 1.85);
      put(dark, 0.4, 0.3, 0.05, tx, 1.36, back + 1.3);
    }
    for (let q = 0; q < 4; q++) {                                                // queue barriers
      for (const side of [-1.2, 1.2]) { round(gold, 0.04, 1.0, -w / 8 + side, 0.5, back + 3.2 + q * 1.4); solid(-w / 8 + side, back + 3.2 + q * 1.4, 0.2, 0.2, 1.1); }
      if (q < 3) for (const side of [-1.2, 1.2]) put(glowing(0x8a1f1a, 0.3), 0.05, 0.05, 1.4, -w / 8 + side, 0.9, back + 3.9 + q * 1.4);
    }
    const vaultX = w / 2 - 3.2;                                                  // the vault door, on the back wall
    const vault = round(steel, 1.5, 0.3, vaultX, 1.75, back + 0.2);
    vault.rotation.x = Math.PI / 2;
    round(dark, 1.62, 0.2, vaultX, 1.75, back + 0.12).rotation.x = Math.PI / 2;
    for (let spoke = 0; spoke < 3; spoke++) put(gold, 1.3, 0.07, 0.07, vaultX, 1.75, back + 0.4).rotation.z = spoke * Math.PI / 3;
    round(gold, 0.16, 0.12, vaultX, 1.75, back + 0.42).rotation.x = Math.PI / 2;
    put(new THREE.MeshBasicMaterial({ map: label('VAULT', 'STAFF ONLY', '#1c2f52', '#ffd23a', 256, 128) }), 1.6, 0.6, 0.04, vaultX, 3.75, back + 0.06);
    for (let a = 0; a < 2; a++) {                                                // cash machines
      thing(dark, 0.5, 1.6, 0.8, -w / 2 + 0.7, d / 6 + a * 1.2);
      put(new THREE.MeshBasicMaterial({ color: 0x3fa0e0 }), 0.02, 0.3, 0.4, -w / 2 + 0.96, 1.25, d / 6 + a * 1.2);
    }
    return;
  }

  // Hotels, offices and condos: a reception desk under the building's name, lifts, and a seating area.
  thing(dark, 5.2, 1.1, 0.95, 0, back + 2.0);
  put(accent, 5.4, 0.06, 1.1, 0, 1.13, back + 2.0);
  put(neon, 5.2, 0.05, 0.04, 0, 0.2, back + 2.5);
  put(dark, 0.5, 0.36, 0.05, -1.2, 1.36, back + 1.8);
  round(gold, 0.07, 0.06, 1.4, 1.19, back + 2.2);                                // the bell
  put(new THREE.MeshBasicMaterial({ map: label(spec.name, kind === 'hospital' ? 'ADMISSIONS · EMERGENCY' : kind === 'hotel' ? 'RECEPTION' : kind === 'condo' ? 'RESIDENTS & GUESTS' : 'RECEPTION · ALL VISITORS SIGN IN', '#16121c', css(spec.neon), 1024, 256) }), 5.2, 1.3, 0.06, 0, 3.0, back + 0.05);
  // Two lifts in the back wall.
  for (const lx of [w / 2 - 3.2, w / 2 - 5.6]) {
    put(steel, 1.9, 2.5, 0.06, lx, 1.25, back + 0.04);
    put(dark, 0.03, 2.5, 0.07, lx, 1.25, back + 0.06);                           // the gap between the doors
    put(gold, 2.1, 0.1, 0.1, lx, 2.56, back + 0.05);
    put(new THREE.MeshBasicMaterial({ color: 0xff9a30 }), 0.14, 0.14, 0.03, lx + 1.15, 1.3, back + 0.06); // call button
    put(new THREE.MeshBasicMaterial({ map: label(lx > w / 2 - 4 ? 'L' : '7', null, '#111', '#ff5a30', 64, 64) }), 0.3, 0.3, 0.03, lx, 2.85, back + 0.06);
  }
  put(new THREE.MeshBasicMaterial({ map: label('LIFTS', null, '#16121c', '#f2f0e6', 256, 64) }), 1.4, 0.35, 0.04, w / 2 - 4.4, 3.4, back + 0.06);
  // Sofas round a low table on a rug.
  const sx = -w / 4 - 0.5, sz = d / 5 + 0.2;
  put(glowing(new THREE.Color(spec.accent).lerp(new THREE.Color(0x7a2f3a), 0.5), 0.25, 1), 4.4, 0.02, 3.4, sx, 0.03, sz - 2.6).castShadow = false;
  for (const turn of [-1, 1]) {
    thing(fabric, 2.4, 0.48, 0.95, sx, sz - 2.6 + turn * 1.35);
    put(fabric, 2.4, 0.5, 0.25, sx, 0.73, sz - 2.6 + turn * 1.72);
  }
  thing(dark, 1.3, 0.4, 0.7, sx, sz - 2.6);
  put(gold, 1.4, 0.04, 0.8, sx, 0.42, sz - 2.6);

  if (kind === 'hotel') {       // a brass luggage trolley with suitcases
    const tx = w / 4 + 1.5, tz = d / 5 - 2.5;
    solid(tx, tz, 1.3, 0.7, 1.9);
    put(dark, 1.3, 0.08, 0.7, tx, 0.25, tz);
    for (const side of [-0.6, 0.6]) round(gold, 0.03, 1.6, tx + side, 1.05, tz);
    put(gold, 1.26, 0.05, 0.05, tx, 1.85, tz);
    put(glowing(0x7a4a2a, 0.2), 0.7, 0.45, 0.45, tx - 0.2, 0.52, tz);
    put(glowing(0x2f5a6a, 0.2), 0.5, 0.35, 0.4, tx + 0.3, 0.47, tz);
  } else if (kind === 'condo') { // a wall of letterboxes
    for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) put(steel, 0.04, 0.3, 0.42, w / 2 - 0.42, 1.0 + row * 0.34, -1.6 + col * 0.46);
    put(new THREE.MeshBasicMaterial({ map: label('MAIL', null, '#16121c', '#f2f0e6', 128, 64) }), 0.04, 0.3, 0.8, w / 2 - 0.42, 2.6, 0);
  } else if (kind === 'hospital') { // rows of waiting-room chairs, a red cross, and a trolley bed
    for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
      const cx = w / 4 - 2 + i * 0.75, cz = d / 5 - 1.5 + row * 1.6;
      thing(glowing(0x3f7fb5, 0.3, 0.8), 0.6, 0.45, 0.55, cx, cz);
      put(glowing(0x3f7fb5, 0.3, 0.8), 0.6, 0.5, 0.08, cx, 0.7, cz - 0.24);
    }
    const red = new THREE.MeshBasicMaterial({ color: 0xe0352b });
    put(red, 1.4, 0.45, 0.05, -w / 4, 3.1, back + 0.06);
    put(red, 0.45, 1.4, 0.05, -w / 4, 3.1, back + 0.06);
    thing(steel, 0.8, 0.75, 2.0, -w / 2 + 1.6, back + 3.2);      // trolley bed
    put(cream, 0.76, 0.12, 1.9, -w / 2 + 1.6, 0.82, back + 3.2);
    put(cream, 0.5, 0.1, 0.4, -w / 2 + 1.6, 0.92, back + 2.5);
  } else {                       // office: security gates before the lifts, and a directory of companies
    for (let g = 0; g < 3; g++) thing(steel, 0.25, 1.0, 1.3, w / 2 - 6.8 + g * 2.2, back + 3.4);
    put(new THREE.MeshBasicMaterial({ map: label('DIRECTORY', 'FLOORS 2 TO 30', '#16121c', css(spec.neon), 256, 128) }), 0.04, 1.2, 2.0, -w / 2 + 0.42, 2.2, back + 3);
  }
}

// A billboard: a great painted board on two steel legs, lit so that it shows at night. turn: which way it faces
// (0: toward lower z; half a turn of pi: the other way). ad: [headline, small line, [sky colours], ink].
function billboard(scene, kit, x, z, turn, [headline, small, [top, bottom], ink], tall = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 448;
  const paint = canvas.getContext('2d'), wash = paint.createLinearGradient(0, 0, 0, 448);
  wash.addColorStop(0, top); wash.addColorStop(1, bottom);
  paint.fillStyle = wash; paint.fillRect(0, 0, 1024, 448);
  paint.globalAlpha = 0.16; paint.fillStyle = '#ffffff';
  paint.beginPath(); paint.arc(860, 120, 190, 0, 7); paint.fill();                                 // a big pale sun in the corner
  for (let ray = 0; ray < 6; ray++) paint.fillRect(0, 300 + ray * 26, 1024, 9 - ray);              // and bands low down, like light on water
  paint.globalAlpha = 1;
  paint.textAlign = 'center'; paint.textBaseline = 'middle';
  let size = 190;
  do { size -= 6; paint.font = `italic 900 ${size}px Impact, 'Arial Black', sans-serif`; } while (paint.measureText(headline).width > 900);
  paint.fillStyle = 'rgba(0,0,0,0.35)'; paint.fillText(headline, 518, 196);
  paint.fillStyle = ink; paint.fillText(headline, 512, 188);
  paint.font = 'bold 44px system-ui, sans-serif'; paint.fillStyle = ink; paint.globalAlpha = 0.92;
  paint.fillText(small, 512, 352);
  paint.globalAlpha = 1; paint.lineWidth = 14; paint.strokeStyle = '#f4f2ea'; paint.strokeRect(7, 7, 1010, 434);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  const holder = new THREE.Group(), high = tall ? 9.5 : 7.5;
  holder.position.set(x, 0, z);
  holder.rotation.y = turn;
  const face = new THREE.MeshStandardMaterial({ map: picture, emissive: 0xffffff, emissiveMap: picture, emissiveIntensity: 0.45, roughness: 0.8 });
  block(holder, [kit.metal, kit.metal, kit.metal, kit.metal, kit.metal, face], 9.6, 4.2, 0.3, 0, high, 0);   // (the picture is on the face that looks out from the board)
  for (const side of [-1, 1]) block(holder, kit.metal, 0.34, high - 2.1, 0.34, side * 3.4, (high - 2.1) / 2, 0.05);
  block(holder, kit.metal, 9.8, 0.14, 0.9, 0, high - 2.2, -0.3);                                   // the walkway along the bottom
  for (const lampX of [-3, 0, 3]) block(holder, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.5, 0.1, 0.22, lampX, high - 2.1, -0.7); // and the lamps that light it
  scene.add(holder);
  const dx = Math.abs(Math.cos(turn)) * 3.4, dzz = Math.abs(Math.sin(turn)) * 3.4;
  for (const side of [-1, 1]) addObstacle(x + side * dx - 0.25, x + side * dx + 0.25, z + side * dzz - 0.25, z + side * dzz + 0.25, high);
}
// Spray paint: things people have written on walls, in fat sprayed letters with an outline and a few runs of paint.
const SPRAYED = ['VIVA MIAMI', 'SHARKS WUZ HERE', 'GATORS 4 EVER', 'STAY WILD', 'TOO HOT', 'NO RULES', 'DREAM BIG', 'SUN SEA TROUBLE', 'BEACH BUMS', 'FREE THE PELICAN', 'LUCKY 7', 'MIAMI NEVER SLEEPS'];
const SPRAY_INKS = ['#ff2fa8', '#22e0e8', '#ffe01a', '#ff6a1a', '#8a4fff', '#3fe05a', '#ffffff'];
let sprayed = 0, aged = 0;
// A bill-poster's hoarding: layers of old posters, pasted one over another, peeling at the corners and half torn away.
function posters() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d'), INK = ['#c8281e', '#1f5fa8', '#f2c21e', '#2a9a4a', '#16181c', '#e8742c', '#7a4fd0'];
  for (let n = 0; n < 9; n++) {
    const w = 90 + Math.random() * 70, h = 120 + Math.random() * 90, x = Math.random() * (512 - w), y = Math.random() * (256 - h * 0.8);
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate((Math.random() - 0.5) * 0.12);
    ctx.fillStyle = n % 3 ? '#efe8d6' : INK[(Math.random() * INK.length) | 0]; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = INK[(Math.random() * INK.length) | 0]; ctx.fillRect(-w / 2 + 8, -h / 2 + 10, w - 16, 22 + Math.random() * 26);
    ctx.fillStyle = 'rgba(20,20,24,0.7)'; for (let line = 0; line < 5; line++) ctx.fillRect(-w / 2 + 10, -h / 2 + 62 + line * 13, (w - 20) * (0.5 + Math.random() * 0.5), 5);
    ctx.globalCompositeOperation = 'destination-out';                                    // torn: a ragged bite out of a corner or an edge
    for (let rip = 0; rip < 2; rip++) { ctx.beginPath(); const rx = (Math.random() < 0.5 ? -1 : 1) * w / 2, ry = (Math.random() - 0.5) * h; ctx.moveTo(rx, ry); for (let k = 0; k < 7; k++) ctx.lineTo(rx + (Math.random() - 0.5) * 60, ry + (Math.random() - 0.5) * 70); ctx.fill(); }
    ctx.restore();
  }
  for (let i = 0; i < 2500; i++) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(60,50,40,0.12)'; ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2); }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: picture, transparent: true, alphaTest: 0.4, roughness: 0.95 });
}
function sprayPaint(words) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 192;
  const ink = canvas.getContext('2d'), colour = SPRAY_INKS[sprayed % SPRAY_INKS.length], edge = SPRAY_INKS[(sprayed + 3) % SPRAY_INKS.length];
  ink.translate(256, 92); ink.rotate((sprayed % 3 - 1) * 0.05);
  ink.textAlign = 'center'; ink.textBaseline = 'middle'; ink.lineJoin = 'round';
  let size = 96;
  do { size -= 4; ink.font = `italic 900 ${size}px Impact, 'Arial Black', sans-serif`; } while (ink.measureText(words).width > 470);
  ink.shadowColor = colour; ink.shadowBlur = 14;                                  // the soft haze of paint round the letters
  ink.lineWidth = size * 0.16; ink.strokeStyle = edge === colour ? '#16181c' : edge; ink.strokeText(words, 0, 0);
  ink.shadowBlur = 0;
  ink.lineWidth = size * 0.05; ink.strokeStyle = '#16181c'; ink.strokeText(words, 0, 0);
  ink.fillStyle = colour; ink.fillText(words, 0, 0);
  ink.fillStyle = colour; ink.globalAlpha = 0.85;                                 // runs, where it went on too thick
  for (let run = 0; run < 5; run++) { const x = (Math.random() - 0.5) * 380; ink.fillRect(x, size * 0.3, 3 + Math.random() * 3, 14 + Math.random() * 40); }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: picture, transparent: true, roughness: 1, depthWrite: false });
}
const benchSpots = [];
// Uneven paint for plain walls: nearly white, mottled and streaked, so that any colour laid over it looks hand-painted.
let stuccoMap = null;
// --- Signs of life on the balconies ---------------------------------------------------------------------
// Each flat's balcony gets whatever the people in it have put out: a line of washing, pot plants, a planter on the
// rail, a table and chairs. No two are alike. The washing is cloth, not board: pegged along its top edge, it
// hangs, and it stirs in the breeze and flaps when the wind gets up.
const CLOTH_SIZES = [[0.6, 0.62], [0.42, 0.9], [0.55, 0.75], [0.52, 0.95]]; // a shirt, trousers, a towel, a dress
const CLOTH_COLOURS = [0xffffff, 0xf4efe2, 0xffffff, 0x3a6ea8, 0x7fb4e0, 0xc0281e, 0xf2c21e, 0x2a9a6a, 0x5a5f66, 0xff8a3a, 0x1c2f52, 0xd9d2b8];
const LEAF_GREENS = [0x2f7a34, 0x3f8f3a, 0x4fa040, 0x2a6a3a, 0x6aa84a];
const POT_COLOURS = [0xb5653a, 0xa85a34, 0xe8e6de, 0x5a5f66, 0x2a5a8a];
let clothKit = null;
function clothMaterials() {
  if (clothKit) return clothKit;
  const shapes = [
    (ink) => { ink.beginPath(); ink.moveTo(20, 4); ink.lineTo(26, 4); ink.quadraticCurveTo(32, 12, 38, 4); ink.lineTo(44, 4); ink.lineTo(62, 18); ink.lineTo(54, 30); ink.lineTo(47, 24); ink.lineTo(47, 62); ink.lineTo(17, 62); ink.lineTo(17, 24); ink.lineTo(10, 30); ink.lineTo(2, 18); ink.fill(); },   // a shirt
    (ink) => { ink.fillRect(13, 2, 38, 9); ink.beginPath(); ink.moveTo(13, 10); ink.lineTo(51, 10); ink.lineTo(50, 62); ink.lineTo(35, 62); ink.lineTo(32, 22); ink.lineTo(29, 62); ink.lineTo(14, 62); ink.fill(); },                                                                                            // trousers
    (ink) => { ink.fillRect(5, 2, 54, 60); ink.fillStyle = 'rgba(0,0,0,0.22)'; ink.fillRect(5, 46, 54, 3); ink.fillRect(5, 52, 54, 3); },                                                                                                                                                                         // a towel, with two stripes
    (ink) => { ink.beginPath(); ink.moveTo(23, 2); ink.lineTo(27, 2); ink.lineTo(28, 12); ink.lineTo(36, 12); ink.lineTo(37, 2); ink.lineTo(41, 2); ink.lineTo(42, 22); ink.lineTo(58, 62); ink.lineTo(6, 62); ink.lineTo(22, 22); ink.fill(); },                                                                 // a dress
  ];
  clothKit = shapes.map((draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ink = canvas.getContext('2d');
    ink.fillStyle = '#fff';
    draw(ink);
    ink.globalCompositeOperation = 'source-atop';                                                    // folds and creases, only where there is cloth
    for (let fold = 0; fold < 7; fold++) { const x = Math.random() * 64, shade = ink.createLinearGradient(x, 0, x + 7, 0); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.5, 'rgba(0,0,0,0.16)'); shade.addColorStop(1, 'rgba(0,0,0,0)'); ink.fillStyle = shade; ink.fillRect(x, 0, 7, 64); }
    ink.fillStyle = 'rgba(90,60,30,0.9)'; ink.fillRect(18, 0, 3, 6); ink.fillRect(43, 0, 3, 6);    // two pegs
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshStandardMaterial({ map: picture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.windStrength = wind.strength;
      shader.uniforms.windClock = wind.clock;
      shader.vertexShader = 'uniform float windStrength;\nuniform float windClock;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float hang = 1.0 - uv.y;                                                 // nothing at the pegs, most at the hem
        float phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y * 0.9;     // every piece moves in its own time
        float gust = 0.07 + 0.55 * windStrength;
        transformed.z += (sin(windClock * 1.9 + phase + position.x * 3.0) * 0.6 + sin(windClock * 3.1 + phase * 1.3 + position.x * 7.0) * 0.25 + 0.6 * windStrength) * hang * hang * gust;
        transformed.x += cos(windClock * 1.3 + phase) * hang * 0.03;
        transformed.y += abs(transformed.z) * 0.25 * hang;`);                    // (as it swings out, the hem lifts)
    };
    material.customProgramCacheKey = () => 'washing';
    return material;
  });
  return clothKit;
}
function furnish(life, x0, x1, fy, railZ) {
  const floorY = fy + 0.08, wide = x1 - x0, rnd = Math.random, any = (list) => list[(rnd() * list.length) | 0];
  if (rnd() < 0.45) { // a washing line across the balcony, and what is pegged out on it
    const ly = fy + 1.85, lz = railZ - 0.38, from = x0 + 0.3, to = x1 - 0.3;
    life.boxes.push([(from + to) / 2, ly + 0.012, lz, to - from, 0.014, 0.014, 0xd8d8d0]);
    let at = from + 0.2 + rnd() * 0.4;
    while (at < to - 0.5) {
      const kind = (rnd() * 4) | 0, w = CLOTH_SIZES[kind][0] * (0.85 + rnd() * 0.3), h = CLOTH_SIZES[kind][1] * (0.85 + rnd() * 0.3);
      if (at + w > to - 0.1) break;
      if (rnd() < 0.82) life.cloth[kind].push([at + w / 2, ly, lz, w, h, any(CLOTH_COLOURS)]);
      at += w + 0.05 + rnd() * 0.4;
    }
  }
  const plants = rnd() < 0.65 ? 1 + ((rnd() * 3) | 0) : 0;
  for (let i = 0; i < plants; i++) {
    const px = x0 + 0.3 + rnd() * (wide - 0.6), pz = railZ - 0.22 - rnd() * 0.95, r = 0.13 + rnd() * 0.09, tall = 0.24 + rnd() * 0.14, top = floorY + tall, green = any(LEAF_GREENS), kind = rnd();
    life.pots.push([px, floorY + tall / 2, pz, r, tall, any(POT_COLOURS)]);
    if (kind < 0.35) for (let leaf = 0; leaf < 4; leaf++) life.blobs.push([px + (rnd() - 0.5) * 0.22, top + 0.12 + rnd() * 0.2, pz + (rnd() - 0.5) * 0.22, 0.16 + rnd() * 0.1, 0.14 + rnd() * 0.1, 0.16 + rnd() * 0.1, any(LEAF_GREENS)]); // a bushy one
    else if (kind < 0.7) { life.boxes.push([px, top + 0.4, pz, 0.03, 0.8, 0.03, 0x5a4630]); for (let leaf = 0; leaf < 5; leaf++) life.blobs.push([px + (rnd() - 0.5) * 0.3, top + 0.5 + leaf * 0.14, pz + (rnd() - 0.5) * 0.3, 0.2 - leaf * 0.02, 0.11, 0.2 - leaf * 0.02, green]); }                 // a tall one, up past the rail
    else { for (let leaf = 0; leaf < 5; leaf++) life.blobs.push([px + (rnd() - 0.5) * 0.4, top + 0.02 + rnd() * 0.12, pz + (rnd() - 0.5) * 0.4, 0.13, 0.09, 0.13, green]); for (let bloom = 0; bloom < 4; bloom++) life.blobs.push([px + (rnd() - 0.5) * 0.4, top + 0.16 + rnd() * 0.08, pz + (rnd() - 0.5) * 0.4, 0.045, 0.045, 0.045, any([0xe0352b, 0xf2c21e, 0xffffff, 0xff8a1e])]); } // a low one in flower
  }
  if (rnd() < 0.3) { // a planter hung along the inside of the rail
    const long = 0.9 + rnd() * 1.2, px = x0 + 0.4 + long / 2 + rnd() * Math.max(0, wide - long - 0.8), bloom = any([0xe0352b, 0xf2c21e, 0xffffff, 0xff8a1e]);
    life.boxes.push([px, fy + 1.0, railZ - 0.15, long, 0.16, 0.2, any([0x7a5a40, 0xe8e6de, 0x3a3f44])]);
    for (let bx = px - long / 2 + 0.1; bx < px + long / 2; bx += 0.17) { life.blobs.push([bx, fy + 1.13 + rnd() * 0.05, railZ - 0.15 + (rnd() - 0.5) * 0.08, 0.11, 0.09 + rnd() * 0.06, 0.11, any(LEAF_GREENS)]); if (rnd() < 0.6) life.blobs.push([bx + (rnd() - 0.5) * 0.1, fy + 1.24, railZ - 0.13, 0.04, 0.04, 0.04, bloom]); }
  }
  if (rnd() < 0.3) { // a small table and a chair or two
    const tx = x0 + 0.9 + rnd() * Math.max(0.1, wide - 1.8), tz = railZ - 0.75, paint = any([0xf2f0e8, 0x2a9a8a, 0x3a3f44, 0xc9a85a]);
    life.boxes.push([tx, floorY + 0.7, tz, 0.6, 0.04, 0.6, paint], [tx, floorY + 0.35, tz, 0.06, 0.7, 0.06, paint]);
    for (const side of rnd() < 0.5 ? [-1] : [-1, 1]) life.boxes.push([tx + side * 0.62, floorY + 0.44, tz, 0.4, 0.04, 0.4, paint], [tx + side * 0.8, floorY + 0.68, tz, 0.04, 0.5, 0.4, paint], [tx + side * 0.62, floorY + 0.22, tz, 0.34, 0.42, 0.04, paint]);
  }
}
function finishLife(tower, life) {
  const at = new THREE.Matrix4(), tint = new THREE.Color(), spin = new THREE.Quaternion(), where = new THREE.Vector3(), size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const many = (geometry, material, list, lay) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((one, n) => { lay(one); mesh.setMatrixAt(n, at.compose(where, spin, size)); mesh.setColorAt(n, tint.set(one[one.length - 1])); });
    mesh.frustumCulled = false;
    tower.add(mesh);
  };
  const still = (one) => { where.set(one[0], one[1], one[2]); spin.identity(); size.set(one[3], one[4], one[5]); };
  many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), life.boxes, still);
  many(new THREE.CylinderGeometry(1, 0.78, 1, 10), new THREE.MeshStandardMaterial({ roughness: 0.9 }), life.pots, (one) => { where.set(one[0], one[1], one[2]); spin.identity(); size.set(one[3], one[4], one[3]); });
  many(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), life.blobs, (one) => { where.set(one[0], one[1], one[2]); spin.setFromAxisAngle(UP, one[0] * 7); size.set(one[3], one[4], one[5]); });
  const sheet = new THREE.PlaneGeometry(1, 1, 4, 7).translate(0, -0.5, 0);                           // pegged along its top edge, hanging down from there
  life.cloth.forEach((list, kind) => many(sheet, clothMaterials()[kind], list, (one) => { where.set(one[0], one[1], one[2]); spin.identity(); size.set(one[3], one[4], 1); }));
}
// Paint, as it really is on a wall that has stood in the sun and the rain: it went on thicker in some places than
// others, it has faded in patches, the rain has run down it from every ledge, damp has got into the bottom, it has
// crazed and chipped, and somebody has been over parts of it with a tin of not quite the same colour. You can see the
// grain of the plaster under it, and it is glossier where it is newer.
let paintKit = null;
function paintLook() {
  if (paintKit) return paintKit;
  const S = 512, draw = (painter, data) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = S; painter(canvas.getContext('2d')); const made = new THREE.CanvasTexture(canvas); if (!data) made.colorSpace = THREE.SRGBColorSpace; return made; };
  const patches = Array.from({ length: 6 }, () => [Math.random() * S, Math.random() * S, 40 + Math.random() * 110, 30 + Math.random() * 80]);
  const map = draw((ctx) => {
    ctx.fillStyle = '#f3f0ea'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 50; i++) { const x = Math.random() * S, y = Math.random() * S, r = 30 + Math.random() * 120, blot = ctx.createRadialGradient(x, y, 0, x, y, r), tone = Math.random() < 0.5 ? '255,255,255' : '112,102,90'; blot.addColorStop(0, `rgba(${tone},0.15)`); blot.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = blot; ctx.fillRect(0, 0, S, S); }
    for (const [x, y, w, h] of patches) { ctx.fillStyle = 'rgba(255,253,246,0.2)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(70,60,50,0.07)'; ctx.strokeRect(x, y, w, h); }  // touched up
    for (let i = 0; i < 20; i++) { const x = Math.random() * S, run = ctx.createLinearGradient(0, 0, 0, S * (0.3 + Math.random() * 0.7)); run.addColorStop(0, 'rgba(60,52,42,0.16)'); run.addColorStop(1, 'rgba(60,52,42,0)'); ctx.fillStyle = run; ctx.fillRect(x, 0, 2 + Math.random() * 6, S); } // rain, running down from the top
    const damp = ctx.createLinearGradient(0, S * 0.86, 0, S); damp.addColorStop(0, 'rgba(56,50,42,0)'); damp.addColorStop(1, 'rgba(56,50,42,0.26)'); ctx.fillStyle = damp; ctx.fillRect(0, S * 0.86, S, S * 0.14);
    for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.03)`; ctx.fillRect(Math.random() * S, Math.random() * S, 1.5 + Math.random() * 2, 30 + Math.random() * 90); }       // the strokes of the roller
    ctx.strokeStyle = 'rgba(46,40,34,0.3)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 9; i++) { let x = Math.random() * S, y = Math.random() * S, a = Math.random() * 6.28; ctx.beginPath(); ctx.moveTo(x, y); for (let step = 0; step < 8; step++) { a += (Math.random() - 0.5) * 1.3; x += Math.cos(a) * 11; y += Math.sin(a) * 11; ctx.lineTo(x, y); } ctx.stroke(); } // hairline cracks
    for (let i = 0; i < 16; i++) { const x = Math.random() * S, y = Math.random() * S; ctx.fillStyle = 'rgba(128,120,108,0.6)'; ctx.beginPath(); ctx.ellipse(x, y, 1.5 + Math.random() * 3.5, 1 + Math.random() * 2.5, Math.random() * 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 3, y + 2, 6, 1); } // chips, down to the plaster
    for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.035)`; ctx.fillRect(Math.random() * S, Math.random() * S, 1.5, 1.5); }
  });
  const bumpMap = draw((ctx) => { ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S); for (let i = 0; i < 26000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.12)`; ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2); } }, true);
  const roughnessMap = draw((ctx) => { ctx.fillStyle = 'rgb(0,236,0)'; ctx.fillRect(0, 0, S, S); for (const [x, y, w, h] of patches) { ctx.fillStyle = 'rgb(0,170,0)'; ctx.fillRect(x, y, w, h); } for (let i = 0; i < 30; i++) { const x = Math.random() * S, y = Math.random() * S, r = 30 + Math.random() * 90, blot = ctx.createRadialGradient(x, y, 0, x, y, r); blot.addColorStop(0, 'rgba(0,150,0,0.35)'); blot.addColorStop(1, 'rgba(0,150,0,0)'); ctx.fillStyle = blot; ctx.fillRect(0, 0, S, S); } }, true);
  return (paintKit = { map, bumpMap, bumpScale: 0.9, roughnessMap });
}
// --- Rooms, seen through the glass --------------------------------------------------------------------------------
// Behind every window there is a room, and it has depth: as you walk past, the far wall slides behind the frame the
// way a real room does, and you see a little of the side wall, the ceiling or the floor. One picture holds the far
// wall of sixty-four different rooms (a lamp, a sofa or a bed, a picture, a shelf, a door; for the glass towers,
// desks and screens under strip lights); the depth is worked out for every dot of every window.
const roomSets = new Map(), roomsDay = { value: 1 };
function roomsFor(style, rect) {
  if (roomSets.has(style)) return roomSets.get(style);
  const S = 1024, cell = S / 8, canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d'), [rx, ry, rw, rh] = rect.map((part) => part * cell), pick = (list) => list[(Math.random() * list.length) | 0];
  ctx.fillStyle = '#2a2622'; ctx.fillRect(0, 0, S, S);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * cell + rx, y = row * cell + ry;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, rw, rh); ctx.clip();
    if (style === 'glass') { // an office floor
      ctx.fillStyle = pick(['#c8ccd0', '#d6d2c8', '#bcc6cc']); ctx.fillRect(x, y, rw, rh);
      ctx.fillStyle = '#f4f6f8'; for (let lx = x + 8; lx < x + rw - 20; lx += 34) ctx.fillRect(lx, y + 6, 22, 5);                                              // strip lights in the ceiling
      ctx.fillStyle = '#6a6f76'; ctx.fillRect(x, y + rh * 0.62, rw, rh * 0.05);                                                                               // the tops of the partitions
      for (let dx = x + 6; dx < x + rw - 20; dx += 30) { ctx.fillStyle = '#3a3f46'; ctx.fillRect(dx, y + rh * 0.67, 24, rh * 0.33); ctx.fillStyle = pick(['#7fc0ff', '#bfe0ff', '#2a2f36']); ctx.fillRect(dx + 5, y + rh * 0.5, 13, 10); }
      if (Math.random() < 0.4) { ctx.fillStyle = '#3f7a44'; ctx.beginPath(); ctx.arc(x + rw - 14, y + rh * 0.56, 9, 0, 7); ctx.fill(); }
    } else { // somebody's room
      ctx.fillStyle = pick(['#d9c9a8', '#c9d4d0', '#e0d0c0', '#cfc6dc', '#d8d4c4', '#c4cfbc', '#e4c8a8']); ctx.fillRect(x, y, rw, rh);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x, y, rw, 5);                                                                                     // the edge of the ceiling
      ctx.fillStyle = 'rgba(60,40,24,0.7)'; ctx.fillRect(x, y + rh - 6, rw, 6);                                                                               // the skirting board
      if (Math.random() < 0.7) { ctx.fillStyle = '#5a4630'; ctx.fillRect(x + rw * (0.1 + Math.random() * 0.5), y + rh * 0.18, 20, 15); ctx.fillStyle = pick(['#7fa8c8', '#c8a060', '#8ab890']); ctx.fillRect(x + rw * 0.1 + 2, y + rh * 0.18 + 2, 4, 4); } // a picture
      const what = Math.random();
      if (what < 0.4) { ctx.fillStyle = pick(['#7a4a3a', '#3a5a7a', '#5a6a4a', '#8a7a5a']); ctx.fillRect(x + rw * 0.12, y + rh * 0.62, rw * 0.6, rh * 0.38); ctx.fillRect(x + rw * 0.08, y + rh * 0.5, rw * 0.1, rh * 0.5); }     // a sofa
      else if (what < 0.7) { ctx.fillStyle = '#e8e2d6'; ctx.fillRect(x + rw * 0.2, y + rh * 0.66, rw * 0.7, rh * 0.34); ctx.fillStyle = '#6a4a30'; ctx.fillRect(x + rw * 0.2, y + rh * 0.46, rw * 0.08, rh * 0.54); }             // a bed
      else { ctx.fillStyle = '#6a4a30'; ctx.fillRect(x + rw * 0.5, y + rh * 0.2, rw * 0.36, rh * 0.8); ctx.fillStyle = 'rgba(0,0,0,0.3)'; for (let shelf = 1; shelf < 4; shelf++) ctx.fillRect(x + rw * 0.5, y + rh * (0.2 + shelf * 0.2), rw * 0.36, 2); } // shelves
      ctx.fillStyle = '#4a3624'; ctx.fillRect(x + rw * 0.84, y + rh * 0.3, rw * 0.14, rh * 0.7);                                                              // a door, standing ajar
      const lx = x + rw * (0.2 + Math.random() * 0.5), ly = y + rh * 0.42, lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, 26); lamp.addColorStop(0, 'rgba(255,246,220,0.95)'); lamp.addColorStop(1, 'rgba(255,246,220,0)'); ctx.fillStyle = lamp; ctx.fillRect(x, y, rw, rh); // a lamp
    }
    ctx.restore();
  }
  const rooms = new THREE.CanvasTexture(canvas);
  rooms.colorSpace = THREE.SRGBColorSpace;
  rooms.wrapS = rooms.wrapT = THREE.RepeatWrapping;
  roomSets.set(style, rooms);
  return rooms;
}
function stucco() {
  stuccoMap ??= canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = '#f4f2ee'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 30; i++) { const x = Math.random() * size, y = Math.random() * size, r = 25 + Math.random() * 70, blot = ctx.createRadialGradient(x, y, 0, x, y, r), tone = Math.random() < 0.5 ? '255,255,255' : '120,110,100'; blot.addColorStop(0, `rgba(${tone},0.16)`); blot.addColorStop(1, `rgba(${tone},0)`); ctx.fillStyle = blot; ctx.fillRect(0, 0, size, size); }
    speckle(ctx, size, 3000, 0.05);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(70,60,50,${0.04 + Math.random() * 0.06})`; ctx.fillRect(Math.random() * size, 0, 2 + Math.random() * 4, size); }
  }, 1, 1);
  return stuccoMap;
}
// Where a building is put. Every building is worked out as if it stood on the main road. One with a `frame` is then
// turned a quarter turn and moved, so that it stands somewhere else and faces another way (the sea front): everything
// drawn goes into a turned holder, and everything solid, every floor and every doorway is turned to match.
let FRAME = null;
const turned = (minX, maxX, minZ, maxZ) => (FRAME ? [FRAME.tx - maxZ, FRAME.tx - minZ, FRAME.tz + minX, FRAME.tz + maxX] : [minX, maxX, minZ, maxZ]);
const ob = (minX, maxX, minZ, maxZ, height, base) => addObstacle(...turned(minX, maxX, minZ, maxZ), height, base);
const fl = (minX, maxX, minZ, maxZ, height) => addFloor(...turned(minX, maxX, minZ, maxZ), height);
const inn = (minX, maxX, minZ, maxZ, ceiling, floor) => addInterior(...turned(minX, maxX, minZ, maxZ), ceiling, floor);
const toMap = (spot) => (FRAME ? spot.set(FRAME.tx - spot.z, spot.y, FRAME.tz + spot.x) : spot);
function build(world, kit, spec, doors) {
  FRAME = spec.frame || null;
  let site = world;
  if (FRAME) { site = new THREE.Group(); site.rotation.y = -Math.PI / 2; site.position.set(FRAME.tx, 0, FRAME.tz); world.add(site); }
  try { return raise(site, kit, spec, doors); } finally { FRAME = null; }
}
function raise(scene, kit, spec, doors) {
  const far = spec.side === 'far', sign = far ? -1 : 1;
  const { x, w, d } = spec;
  const z = far ? FAR_EDGE + 5 + d / 2 : NEAR_EDGE - 5 - d / 2;
  const tower = new THREE.Group();
  tower.position.set(x, 0, z);
  tower.rotation.y = far ? Math.PI : 0; // built facing +Z, then turned to face the street

  const plain = (color, roughness = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const wall = plain(spec.wall, 0.88, paintLook()), accent = plain(spec.accent, 0.7), grey = plain(0x8f9396, 0.6);
  const shadeTone = new THREE.Color(spec.wall).multiplyScalar(0.72), lightTone = new THREE.Color(spec.wall).lerp(new THREE.Color(0xffffff), 0.35);
  const course = plain(lightTone, 0.85, paintLook()), footing = plain(shadeTone, 0.9, paintLook()), frameWhite = plain(0xf2efe6, 0.7);
  const neon = new THREE.MeshBasicMaterial({ color: spec.neon });
  const clear = new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.2, depthWrite: false });
  const skin = facade(spec.style, spec.wall, spec.glass);
  const add = (mesh, px, y, pz) => { mesh.position.set(px, y, pz); mesh.castShadow = true; tower.add(mesh); return mesh; };
  // Solid things are given in the building's own measurements and turned into map positions here.
  const solid = (lx, lz, bw, bd, height) => ob(x + sign * lx - bw / 2, x + sign * lx + bw / 2, z + sign * lz - bd / 2, z + sign * lz + bd / 2, height);

  // --- Ground floor: a real room behind a glass front, with sliding doors in the middle ---
  block(tower, plain(0xb9b3a6, 1), w + 0.2, BASE, d + 0.2, 0, BASE / 2, 0);
  block(tower, wall, w, LOBBY, 0.3, 0, LOBBY / 2, -d / 2 + 0.15);
  block(tower, wall, 0.3, LOBBY, d, -w / 2 + 0.15, LOBBY / 2, 0);
  block(tower, wall, 0.3, LOBBY, d, w / 2 - 0.15, LOBBY / 2, 0);
  if (spec.kind !== 'hospital' && spec.kind !== 'bank' && sprayed < SPRAYED.length) { // somebody has been at the side wall with a spray can
    const side = sprayed % 2 ? 1 : -1, tag = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.95), sprayPaint(SPRAYED[sprayed]));
    tag.position.set(side * (w / 2 + 0.03), 1.75, (sprayed % 3 - 1) * 2.5);
    tag.rotation.y = side * Math.PI / 2;
    tag.renderOrder = 1;
    tower.add(tag);
    sprayed++;
  }
  const frontZ = d / 2 - 0.15, glassHeight = LOBBY - 1.2, sideWidth = w / 2 - 1.7;
  for (const side of [-1, 1]) {
    const cx = side * (1.7 + sideWidth / 2);
    block(tower, clear, sideWidth, glassHeight, 0.06, cx, BASE + glassHeight / 2, frontZ);
    block(tower, accent, sideWidth, 0.25, 0.3, cx, BASE + 0.12, frontZ);                      // kick plate
    for (let px = 1.7; px <= w / 2 + 0.01; px += sideWidth / Math.max(1, Math.round(sideWidth / 3.2))) {
      block(tower, accent, 0.22, LOBBY, 0.34, side * Math.min(px, w / 2 - 0.11), LOBBY / 2, frontZ);     // pillars between the panes
    }
    solid(cx, frontZ, sideWidth, 0.3, LOBBY + 2);
  }
  block(tower, wall, w, 1.2, 0.3, 0, LOBBY - 0.6, frontZ);                                    // the wall above the glass
  solid(0, -d / 2 + 0.15, w, 0.3, LOBBY + 2);
  solid(-w / 2 + 0.15, 0, 0.3, d, LOBBY + 2);
  solid(w / 2 - 0.15, 0, 0.3, d, LOBBY + 2);
  const leaves = [-1, 1].map((side) => {
    const leaf = new THREE.Group();
    leaf.position.set(side * 0.85, 0, frontZ);
    block(leaf, clear, 1.7, glassHeight, 0.04, 0, BASE + glassHeight / 2, 0);
    for (const [bw, bh, px, y] of [[1.7, 0.08, 0, glassHeight - 0.04], [1.7, 0.1, 0, 0.05], [0.07, glassHeight, -0.815, glassHeight / 2], [0.07, glassHeight, 0.815, glassHeight / 2]]) block(leaf, grey, bw, bh, 0.06, px, BASE + y, 0);
    tower.add(leaf);
    return { leaf, side };
  });
  doors.push({ leaves, spot: toMap(new THREE.Vector3(x, 0, z + sign * frontZ)), open: 0 });
  fl(x - w / 2 - 0.1, x + w / 2 + 0.1, z - d / 2 - 0.1, z + d / 2 + 0.1, BASE);
  inn(x - w / 2 + 0.3, x + w / 2 - 0.3, z - d / 2 + 0.3, z + d / 2 - 0.3, LOBBY - 0.15);
  furnishLobby(tower, spec, solid);

  // The way in is set back: a deep fin either side of the doors, so that you walk in between them and under the canopy.
  for (const side of [-1, 1]) { block(tower, accent, 0.36, LOBBY - 1.15, 2.6, side * 2.05, BASE + (LOBBY - 1.15) / 2, d / 2 + 1.3); solid(side * 2.05, d / 2 + 1.3, 0.36, 2.6, LOBBY); }
  // Canopy over the entrance, with the name and a line of neon.
  block(tower, accent, w * 0.5, 0.3, 3.2, 0, LOBBY - 1.0, d / 2 + 1.6);
  block(tower, neon, w * 0.5 + 0.1, 0.08, 0.08, 0, LOBBY - 0.82, d / 2 + 3.2);
  block(tower, new THREE.MeshBasicMaterial({ map: label(spec.name, null, '#16121c', css(spec.neon), 512, 96) }),
    Math.min(w * 0.6, 12), Math.min(w * 0.6, 12) * 0.19, 0.12, 0, LOBBY - 0.35, d / 2 + 0.1);
  block(tower, accent, w + 0.5, 0.3, d + 0.5, 0, LOBBY + 0.02, 0);

  // --- The storeys above, in one or more tiers that step in as they go up ---
  let y = LOBBY, tw = w, td = d;
  for (const tier of spec.tiers) {
    tw = w - tier.inset * 2; td = d - tier.inset * 2;
    const h = tier.floors * FLOOR;
    add(new THREE.Mesh(storeys(tw, tier.floors, td), skin), 0, y + h / 2, 0).receiveShadow = true;
    if (y === LOBBY) { // --- No building is a plain box ---
      if (spec.style === 'glass') {
        // A glass tower stands on a broader base that overhangs the pavement, and its front corners are rounded off in steel.
        const podium = add(new THREE.Mesh(storeys(tw + 3, 2, td + 3), skin), 0, y + FLOOR, 0); podium.receiveShadow = true;
        block(tower, grey, tw + 3.3, 0.26, td + 3.3, 0, y + 2 * FLOOR + 0.13, 0);
        block(tower, grey, tw + 3.3, 0.2, td + 3.3, 0, y + 0.1, 0);
        for (const side of [-1, 1]) { const round = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, h - 2 * FLOOR, 18), grey), side * tw / 2, y + FLOOR + h / 2, td / 2); round.receiveShadow = true; }
      } else {
        // The front corners are rounded: a full-height drum at each, banded at every floor.
        for (const side of [-1, 1]) {
          const drum = add(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, h, 22), wall), side * (tw / 2 - 0.45), y + h / 2, td / 2 - 0.45); drum.receiveShadow = true;
          for (let floor = 1; floor <= tier.floors; floor++) add(new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.14, 22), spec.ledges ? accent : course), side * (tw / 2 - 0.45), y + floor * FLOOR - 0.02, td / 2 - 0.45);
        }
        if (spec.balconies) for (const side of [-1, 1]) { // a block of flats: a stack of bay windows standing out from each side wall
          const bay = add(new THREE.Mesh(storeys(1.1, tier.floors, BAY * 2), skin), side * (tw / 2 + 0.55), y + h / 2, -td / 6); bay.receiveShadow = true;
          block(tower, accent, 1.5, 0.22, BAY * 2 + 0.4, side * (tw / 2 + 0.6), y + h + 0.11, -td / 6);
          block(tower, footing, 1.3, 0.5, BAY * 2 + 0.2, side * (tw / 2 + 0.55), y - 0.1, -td / 6);
        } else if (!spec.fin) { // a hotel without a fin gets a tall pylon up the middle of its front, stepping in toward the top and standing above the roof
          for (const [pw, extra, out] of [[2.6, 1.0, 0.5], [1.9, 2.0, 0.62], [1.2, 3.0, 0.74]]) block(tower, accent, pw, h + extra, 0.5, 0, y + (h + extra) / 2, td / 2 + out);
        }
      }
    }
    if (spec.style !== 'glass') { // corner piers and, on deco buildings, raised stripes up the front
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) block(tower, wall, 0.5, h, 0.5, cx * (tw / 2 - 0.1), y + h / 2, cz * (td / 2 - 0.1));
      if (spec.ledges) for (const px of [-tw / 4 - 0.5, -tw / 4, -tw / 4 + 0.5, tw / 4 - 0.5, tw / 4, tw / 4 + 0.5]) block(tower, accent, 0.16, h, 0.12, px, y + h / 2, td / 2 + 0.23);
    } else {                      // steel fins up the corners of glass towers
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) block(tower, grey, 0.3, h, 0.3, cx * tw / 2, y + h / 2, cz * td / 2);
    }
    {
      // Every window gets a sill that stands out from the wall and a hood over it (on the glass towers, a fin
      // between each pair of panes instead): hundreds of small pieces, drawn in one go.
      const glassy = spec.style === 'glass', wide = spec.style === 'condo', pieces = [], reveals = [];
      const winW = (wide ? 50 : 30) / 64 * BAY, sillUp = (64 - (wide ? 52 : 50)) / 64 * FLOOR, headUp = (64 - 12) / 64 * FLOOR;
      for (const [face, long, deep] of [[0, tw, td / 2], [1, tw, td / 2], [2, td, tw / 2], [3, td, tw / 2]]) {
        const bays = Math.floor(long / BAY + 0.001);
        for (let bay = 0; bay < (glassy ? bays + 1 : bays); bay++) {
          const run = -long / 2 + (glassy ? bay : bay + 0.5) * BAY, flip = face === 1 || face === 2 ? -1 : 1;
          const px = face < 2 ? run * flip : (face === 2 ? 1 : -1) * deep, pz = face < 2 ? (face === 0 ? 1 : -1) * deep : run * flip;
          if (glassy) { pieces.push([px, y + h / 2, pz, face < 2 ? 0.07 : 0.22, h, face < 2 ? 0.22 : 0.07]); continue; }
          for (let floor = 0; floor < tier.floors; floor++) {
            const out = 0.22, sx = face < 2 ? 0 : (face === 2 ? out : -out), sz = face < 2 ? (face === 0 ? out : -out) : 0;
            pieces.push([px + sx, y + floor * FLOOR + sillUp - 0.04, pz + sz, face < 2 ? winW + 0.3 : 0.2, 0.08, face < 2 ? 0.2 : winW + 0.3]);        // sill
            pieces.push([px + sx * 0.7, y + floor * FLOOR + headUp + 0.05, pz + sz * 0.7, face < 2 ? winW + 0.2 : 0.14, 0.07, face < 2 ? 0.14 : winW + 0.2]); // hood
          }
        }
      }
      if (!glassy) {
        // The wall has thickness. Between the windows, and above and below them, it stands a hand's breadth proud of
        // the glass, so that every window sits back in an opening of its own, with a real shadow in it.
        const PROUD = 0.17, gap = winW + 0.14;
        for (const [face, long, deep] of [[0, tw, td / 2], [1, tw, td / 2], [2, td, tw / 2], [3, td, tw / 2]]) {
          const bays = Math.floor(long / BAY + 0.001), flip = face === 1 || face === 2 ? -1 : 1, out = (face === 0 || face === 2 ? 1 : -1) * (deep + PROUD / 2);
          const lay = (run, wide2, mid, tall) => reveals.push(face < 2 ? [run * flip, mid, out, wide2, tall, PROUD] : [out, mid, run * flip, PROUD, tall, wide2]);
          for (let edge = 0; edge <= bays; edge++) lay(-long / 2 + edge * BAY, BAY - gap, y + h / 2, h);                                   // the piers between the windows
          const spare = long - bays * BAY;
          if (spare > 0.05) lay(-long / 2 + bays * BAY + spare / 2, spare, y + h / 2, h);
          for (let level = 0; level <= tier.floors; level++) {                                                                               // the wall under each sill and over each head
            const low = level === 0 ? y : y + (level - 1) * FLOOR + headUp + 0.1, high = level === tier.floors ? y + h : y + level * FLOOR + sillUp - 0.1;
            if (high - low > 0.05) lay(0, long + PROUD * 2, (low + high) / 2, high - low);
          }
        }
        const thick = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wall, reveals.length), at2 = new THREE.Matrix4();
        reveals.forEach(([px, py, pz, sx, sy, sz], n) => thick.setMatrixAt(n, at2.makeScale(sx, sy, sz).setPosition(px, py, pz)));
        thick.frustumCulled = false; thick.castShadow = true; thick.receiveShadow = true;
        tower.add(thick);
      }
      if (pieces.length) {
        const trim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glassy ? grey : frameWhite, pieces.length), at = new THREE.Matrix4();
        pieces.forEach(([px, py, pz, sx, sy, sz], n) => trim.setMatrixAt(n, at.makeScale(sx, sy, sz).setPosition(px, py, pz)));
        trim.frustumCulled = false;
        tower.add(trim);
      }
      if (!glassy && y === LOBBY) block(tower, footing, tw + 0.6, 0.7, td + 0.6, 0, y + 0.35, 0);                 // a darker footing course round the bottom
      if (!glassy && !spec.ledges) for (let floor = 1; floor < tier.floors; floor++) block(tower, course, tw + 0.52, 0.12, td + 0.52, 0, y + floor * FLOOR - 0.02, 0); // a raised course at every floor
      if (glassy) for (let floor = 4; floor < tier.floors; floor += 4) block(tower, grey, tw + 0.16, 0.2, td + 0.16, 0, y + floor * FLOOR, 0); // a steel band every fourth floor
    }
    for (let floor = 1; floor <= tier.floors; floor++) {
      const fy = y + floor * FLOOR;
      if (spec.ledges) block(tower, accent, tw + 0.9, 0.16, td + 0.9, 0, fy - 0.08, 0);        // art-deco "eyebrows"
      if (spec.balconies && floor < tier.floors) {
        block(tower, wall, tw * 0.84, 0.16, 1.5, 0, fy, td / 2 + 0.75);
        block(tower, plain(spec.balconies, 0.1, { transparent: true, opacity: 0.45 }), tw * 0.84, 1.0, 0.06, 0, fy + 0.58, td / 2 + 1.47);
        block(tower, grey, tw * 0.84, 0.05, 0.08, 0, fy + 1.1, td / 2 + 1.47);                   // handrail
        const flat = tw * 0.84 / Math.round(tw * 0.84 / BAY / 2);
        for (let px = -tw * 0.42; px <= tw * 0.42 + 0.01; px += flat) block(tower, wall, 0.12, FLOOR - 0.2, 1.4, px, fy + FLOOR / 2, td / 2 + 0.75); // dividers between flats
        for (let px = -tw * 0.42; px < tw * 0.42 - 0.5; px += flat) furnish(tower.userData.life ??= { boxes: [], pots: [], blobs: [], cloth: [[], [], [], []] }, px + 0.1, px + flat - 0.1, fy, td / 2 + 1.47); // ...and what the people living there have put out
      }
    }
    y += h;
    block(tower, accent, tw + 1.0, 0.16, td + 1.0, 0, y - 0.08, 0);  // a cornice, stepping out under...
    block(tower, accent, tw + 0.7, 0.14, td + 0.7, 0, y - 0.23, 0);
    block(tower, accent, tw + 0.5, 0.5, td + 0.5, 0, y + 0.25, 0); // ...the parapet round the top of the tier
  }
  if (tower.userData.life) finishLife(tower, tower.userData.life);
  // --- Signs of age and use: no street is all new, all let and all finished ---
  {
    const turn = aged++, front = d / 2, firstFloors = spec.tiers[0].floors, plain2 = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    if (turn % 2 === 0 && spec.kind !== 'bank' && spec.kind !== 'hospital') { // old posters pasted along a side wall, at street level
      const side = turn % 4 ? 1 : -1, bills = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), posters());
      bills.position.set(side * (w / 2 + 0.035), 2.0, -d / 5);
      bills.rotation.y = side * Math.PI / 2;
      bills.renderOrder = 1;
      tower.add(bills);
    }
    if (turn % 5 === 2) { // somewhere to let: an agent's board fixed to the front
      const board = block(tower, new THREE.MeshBasicMaterial({ map: label(spec.kind === 'office' ? 'OFFICES TO LET' : 'FOR RENT', 'GATOR ESTATES · CALL 555-0142', '#c0281e', '#ffffff', 512, 192) }), 3.4, 1.3, 0.08, w / 2 - 3.0, LOBBY + FLOOR * 1.5, front + 0.3);
      board.castShadow = false;
      for (const end of [-1.5, 1.5]) block(tower, plain2(0x3a3f44, 0.5), 0.06, 0.06, 0.34, w / 2 - 3.0 + end, LOBBY + FLOOR * 1.5 + 0.5, front + 0.17);
    }
    if (turn % 4 === 3 && spec.style !== 'glass') { // an empty flat or two: the windows boarded over with plywood
      const ply = plain2(0xb08a5a, 0.9, { map: canvasTexture(64, (ctx, s) => { ctx.fillStyle = '#c8a070'; ctx.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { ctx.strokeStyle = 'rgba(90,60,30,0.25)'; ctx.beginPath(); ctx.moveTo(0, Math.random() * s); ctx.bezierCurveTo(20, Math.random() * s, 44, Math.random() * s, s, Math.random() * s); ctx.stroke(); } ctx.fillStyle = 'rgba(40,30,20,0.6)'; for (const [nx, ny] of [[6, 6], [58, 6], [6, 58], [58, 58]]) ctx.fillRect(nx - 1, ny - 1, 3, 3); }, 1, 1) });
      const wideWin = spec.style === 'condo', winW = (wideWin ? 50 : 30) / 64 * BAY, winH = (wideWin ? 40 : 38) / 64 * FLOOR, bays = Math.floor(w / BAY + 0.001);
      for (const [bay, floor] of [[1, 1], [2, 1], [Math.max(1, bays - 2), Math.min(firstFloors - 1, 3)]]) {
        if (floor >= firstFloors || bay >= bays) continue;
        block(tower, ply, winW + 0.16, winH + 0.12, 0.05, -w / 2 + (bay + 0.5) * BAY, LOBBY + floor * FLOOR + (64 - 12) / 64 * FLOOR - winH / 2, front + 0.03);
      }
    }
    if (turn % 6 === 4 && !spec.balconies) { // builders are in: scaffolding up the front, four floors high, with planks to stand on and netting over it
      const pole = plain2(0x9aa0a4, 0.4, { metalness: 0.7 }), plank = plain2(0x9a7a4a, 0.9), net = new THREE.MeshStandardMaterial({ color: 0x3f8a5a, roughness: 1, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
      const high = LOBBY + Math.min(firstFloors, 4) * FLOOR, from = 4.5, to = w / 2 - 0.5;            // (one side of the doors only, so the way in is clear)
      for (let px = from; px <= to + 0.01; px += (to - from) / Math.max(1, Math.round((to - from) / 2.6))) for (const out of [0.5, 1.7]) { const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, high, 8), pole); upright.position.set(px, high / 2, front + out); upright.castShadow = true; tower.add(upright); }
      for (let level = 2.1; level < high; level += 2.1) {
        block(tower, plank, to - from + 0.4, 0.05, 1.1, (from + to) / 2, level, front + 1.1);
        for (const out of [0.5, 1.7]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, to - from + 0.2, 8), pole); rail.rotation.z = Math.PI / 2; rail.position.set((from + to) / 2, level + (out > 1 ? 1.0 : -0.06), front + out); tower.add(rail); }
      }
      for (let level = 0; level + 2.1 < high; level += 4.2) { const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(to - from, 4.2), 8), pole); brace.rotation.z = Math.atan2(to - from, 4.2); brace.position.set((from + to) / 2, level + 2.1, front + 1.72); tower.add(brace); }
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(to - from + 0.3, high - 2.4), net);
      sheet.position.set((from + to) / 2, 2.4 + (high - 2.4) / 2, front + 1.78);
      tower.add(sheet);
      block(tower, new THREE.MeshBasicMaterial({ map: label('GATOR BUILDERS', 'HARD HATS MUST BE WORN', '#f2c21e', '#16181c', 512, 128) }), 2.6, 0.65, 0.05, (from + to) / 2, 1.6, front + 1.8);
    }
  }
  const top = y + 0.5;

  // Rooftop plant: air-conditioning units, a stair housing, and a water tank or aerial.
  if (!spec.helipad) {
    const rx = tw / 2 - 2.6, rz = -td / 2 + 2.4;
    block(tower, grey, 2.2, 1.3, 1.6, rx, top + 0.65, rz);
    block(tower, plain(0x3a3d42), 1.9, 0.08, 1.3, rx, top + 1.34, rz);
    block(tower, grey, 1.5, 1.1, 1.5, rx - 2.6, top + 0.55, rz);
    block(tower, wall, 2.4, 2.4, 2.8, -tw / 2 + 2.2, top + 1.2, rz + 0.2);
    block(tower, plain(0x3a3d42), 0.9, 1.9, 0.06, -tw / 2 + 2.2, top + 0.95, rz + 1.62);
    if (spec.style === 'deco') {
      for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) block(tower, grey, 0.1, 1.6, 0.1, rx - 5.5 + lx, top + 0.8, rz + lz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 14), plain(0x8a6a4a, 0.9)), rx - 5.5, top + 2.4, rz);
      add(new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.6, 14), grey), rx - 5.5, top + 3.5, rz);
    } else if (!spec.spire) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 6, 6), grey), rx - 5, top + 3, rz);
    }
  }

  // The details that make each one different.
  if (spec.corner) { // a rounded corner tower with dark bands of window
    const round = add(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, top - LOBBY + 2, 24), wall), -w / 2 + 1.2, LOBBY + (top - LOBBY + 2) / 2, d / 2 - 1.2);
    round.receiveShadow = true;
    for (let fy = LOBBY + 1.2; fy < top; fy += FLOOR) add(new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 1.4, 24), plain(0x1c2a33, 0.1, { metalness: 0.6 })), -w / 2 + 1.2, fy + 0.6, d / 2 - 1.2);
    add(new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.3, 24), accent), -w / 2 + 1.2, top + 2.1, d / 2 - 1.2);
  }
  if (spec.fin) { // a tall fin up the front with the name in neon
    const finHeight = top - LOBBY + 6, signHeight = Math.min(finHeight - 2, spec.fin.length * 1.5);
    block(tower, accent, 1.5, finHeight, 2.8, 0, LOBBY + finHeight / 2, d / 2 + 0.9);
    block(tower, verticalSign(spec.fin, css(spec.neon)), 1.2, signHeight, 0.1, 0, LOBBY + finHeight - 1 - signHeight / 2, d / 2 + 2.32);
    for (const side of [-1, 1]) block(tower, neon, 0.08, finHeight - 0.4, 0.08, side * 0.78, LOBBY + finHeight / 2, d / 2 + 2.3);
  }
  if (spec.steps) { // a little ziggurat on the roof
    for (let i = 0; i < 3; i++) block(tower, i % 2 ? accent : wall, tw * (0.6 - i * 0.16), 1.3, td * (0.6 - i * 0.16), 0, top + 0.65 + i * 1.3, 0);
  }
  if (spec.roofSign) {
    block(tower, new THREE.MeshBasicMaterial({ map: label(spec.roofSign, null, '#16121c', css(spec.neon), 1024, 160) }), tw * 0.8, tw * 0.125, 0.3, 0, top + tw * 0.07 + 0.6, td / 2 - 0.6);
    for (const side of [-1, 1]) block(tower, plain(0x2a2a2e), 0.25, 1.2, 0.25, side * tw * 0.3, top + 0.4, td / 2 - 0.9);
  }
  if (spec.spire) {
    block(tower, accent, tw * 0.45, 3, td * 0.45, 0, top + 1.5, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.5, spec.spire, 8), plain(0xd9dde0, 0.3, { metalness: 0.8 })), 0, top + 3 + spec.spire / 2, 0);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })), 0, top + 3 + spec.spire, 0); // aircraft warning light
  }
  if (spec.crown) { // two tall blades framing the top
    for (const side of [-1, 1]) {
      block(tower, accent, 1.0, 9, td * 0.9, side * (tw / 2 - 0.5), top + 4.5, 0);
      block(tower, neon, 0.12, 9, 0.12, side * (tw / 2 - 0.5), top + 4.5, td * 0.45 + 0.06);
    }
    block(tower, neon, tw - 1, 0.14, 0.14, 0, top + 8.9, td * 0.45 + 0.06);
  }
  let home = null;
  if (spec.home) home = addPenthouse(tower, spec, x, z, sign, top, tw, td); // the player's own place
  else if (spec.penthouse) {
    block(tower, plain(0x1c2a33, 0.1, { metalness: 0.6 }), tw * 0.6, 3.2, td * 0.6, 0, top + 1.6, 0);
    block(tower, wall, tw * 0.7, 0.3, td * 0.7, 0, top + 3.35, 0);
  }
  if (spec.helipad) {
    const pad = add(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.3, 28), plain(0x3a3d42, 0.9)), 0, top + 0.6, 0);
    pad.receiveShadow = true;
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: label('H', null, '#3a3d42', '#f2f0e6', 128, 128) }));
    mark.rotation.x = -Math.PI / 2;
    add(mark, 0, top + 0.76, 0);
  }

  scene.add(tower);

  // Neon set into the ground: a line right round the building, a runway to the
  // doors, and a long strip beside the kerb.
  const glow = spec.glow, frontEdge = z + sign * d / 2;
  groundLight(scene, glow, w + 1.6, 0.14, x, frontEdge + sign * 0.8);
  groundLight(scene, glow, w + 1.6, 0.14, x, z - sign * (d / 2 + 0.8));
  for (const side of [-1, 1]) {
    groundLight(scene, glow, 0.14, d + 1.6, x + side * (w / 2 + 0.8), z);
    groundLight(scene, glow, 0.14, 3.9, x + side * 2.1, frontEdge + sign * 2.9);
  }
  groundLight(scene, glow, 50, 0.16, x, far ? -1.72 : -7.28, 0.055);

  // On the pavement outside: palm trees, a street lamp, a bench, a planter and a bin.
  const kerbZ = far ? FAR_EDGE + 2.4 : NEAR_EDGE - 2.4;
  for (const side of [-1, 1]) {
    const px = x + side * (w / 2 - 1.5), height = 7 + Math.random() * 2.5;
    addPalm(scene, kit, px, kerbZ, height, (Math.random() - 0.5) * 2);
    ob(px - 0.25, px + 0.25, kerbZ - 0.25, kerbZ + 0.25, height * 0.5);
  }
  const street = (material, bw, bh, bd, px, py, pz) => block(scene, material, bw, bh, bd, x + px, py, kerbZ + sign * pz);
  street(grey, 0.16, 5.5, 0.16, -w / 4, 2.75, -0.6);                                            // lamp post
  street(grey, 0.1, 0.1, 1.6, -w / 4, 5.45, -1.3);
  street(new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.34, 0.12, 0.6, -w / 4, 5.36, -1.9);
  ob(x - w / 4 - 0.15, x - w / 4 + 0.15, kerbZ - sign * 0.6 - 0.15, kerbZ - sign * 0.6 + 0.15, 5.6);
  street(plain(0x6b4a30, 0.7), 1.9, 0.08, 0.5, w / 5, 0.5, 0.4);                                // bench
  { const seat = toMap(new THREE.Vector3(x + w / 5, 0, kerbZ + sign * 0.36)); benchSpots.push({ x: seat.x, z: seat.z, facing: (far ? 0 : Math.PI) - (FRAME ? Math.PI / 2 : 0) }); }        // (somebody may be sitting on it)
  street(plain(0x6b4a30, 0.7), 1.9, 0.5, 0.06, w / 5, 0.8, 0.66);
  for (const side of [-0.8, 0.8]) street(grey, 0.08, 0.5, 0.45, w / 5 + side, 0.25, 0.4);
  ob(x + w / 5 - 1, x + w / 5 + 1, kerbZ + sign * 0.4 - 0.35, kerbZ + sign * 0.4 + 0.35, 0.9);
  street(plain(0xc9c1b0, 0.9), 2.4, 0.6, 0.9, w / 5 + 3.4, 0.3, 0.3);                           // planter
  street(kit.hedge, 2.2, 0.5, 0.7, w / 5 + 3.4, 0.82, 0.3);
  ob(x + w / 5 + 2.2, x + w / 5 + 4.6, kerbZ + sign * 0.3 - 0.45, kerbZ + sign * 0.3 + 0.45, 1.1);
  street(plain(0x2a2d30, 0.6), 0.5, 0.95, 0.5, -w / 4 + 1.2, 0.48, -0.5);                       // bin
  ob(x - w / 4 + 0.95, x - w / 4 + 1.45, kerbZ - sign * 0.5 - 0.25, kerbZ - sign * 0.5 + 0.25, 1);
  return home;
}

// A strip of neon set into the ground, with a soft pool of light round it.
function groundLight(scene, glow, w, d, x, z, y = 0.075) {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), glow.material);
  strip.position.set(x, y, z);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, d + 2.2), glow.halo);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(x, y - 0.012, z);
  pool.renderOrder = 1;
  scene.add(strip, pool);
}

// --- The player's penthouse -------------------------------------------------------------------
// A glass-walled flat on the roof of Aqua Tower, reached by the lift in the lobby:
// an open living room and kitchen, a bedroom, and a roof terrace with a plunge pool,
// all looking out over Miami and the sea. Returns the places the game needs to know.
function addPenthouse(tower, spec, x, z, sign, top, tw, td) {
  const W = 15.6, D = 11.4, H = 3.2; // the flat itself, in the middle of the roof
  const put = (material, bw, bh, bd, px, y, pz) => block(tower, material, bw, bh, bd, px, top + y, pz); // y: height above the roof
  const solid = (lx, lz, bw, bd, height) => ob(x + sign * lx - bw / 2, x + sign * lx + bw / 2, z + sign * lz - bd / 2, z + sign * lz + bd / 2, top + height, top - 0.6);
  const thing = (material, bw, bh, bd, px, pz) => { solid(px, pz, bw, bd, bh); return put(material, bw, bh, bd, px, bh / 2, pz); };
  const white = glowing(0xf4f1ea, 0.45, 0.9), dark = glowing(0x26282b, 0.2, 0.5), aqua = glowing(spec.accent, 0.35, 0.6);
  const steel = glowing(0xb9bcbe, 0.25, 0.3, { metalness: 0.6 }), sofa = glowing(0x3f6f78, 0.3, 1), linen = glowing(0xf2efe6, 0.45, 1);
  const timber = glowing(0x9a7448, 0.35, 0.6), leaf = glowing(0x4f7a35, 0.3, 1);
  const pane = new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false });
  const boards = canvasTexture(128, (ctx, s) => {
    for (let row = 0; row < 8; row++) {
      const shade = 170 + Math.random() * 30;
      ctx.fillStyle = `rgb(${shade},${shade * 0.78},${shade * 0.56})`;
      ctx.fillRect(0, row * 16, s, 16);
      ctx.fillStyle = 'rgba(60,40,20,0.45)';
      ctx.fillRect(0, row * 16, s, 1);
      ctx.fillRect((row * 53) % s, row * 16, 1, 16);
    }
  }, 6, 5);
  const floorWood = new THREE.MeshStandardMaterial({ map: boards, emissiveMap: boards, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.5 });

  // The whole roof is a terrace: decking, and a glass rail right round the edge.
  fl(x - tw / 2, x + tw / 2, z - td / 2, z + td / 2, top);
  put(glowing(0xb9b3a6, 0.3, 1), tw - 0.4, 0.04, td - 0.4, 0, 0.0, 0).castShadow = false;
  for (const [lx, lz, bw, bd] of [[0, td / 2 - 0.15, tw, 0.1], [0, -td / 2 + 0.15, tw, 0.1], [tw / 2 - 0.15, 0, 0.1, td], [-tw / 2 + 0.15, 0, 0.1, td]]) {
    put(pane, bw, 1.1, bd, lx, 0.55, lz);
    put(steel, bw + 0.04, 0.06, bd + 0.04, lx, 1.12, lz);
    solid(lx, lz, bw + 0.2, bd + 0.2, 1.5);
  }

  // The flat: wooden floor, a solid back wall, and glass on the other three sides.
  put(floorWood, W - 0.2, 0.06, D - 0.2, 0, 0.04, 0).castShadow = false;
  put(white, W, H, 0.2, 0, H / 2, -D / 2);                               // back wall
  solid(0, -D / 2, W, 0.3, H + 0.4);
  for (const side of [-1, 1]) {                                          // glass side walls
    put(pane, 0.08, H, D, side * W / 2, H / 2, 0);
    solid(side * W / 2, 0, 0.3, D, H + 0.4);
    for (let pz = -D / 2; pz <= D / 2 + 0.01; pz += D / 4) put(steel, 0.12, H, 0.12, side * W / 2, H / 2, pz);
  }
  for (const [cx, bw] of [[-(W / 2 + 1) / 2, W / 2 - 1], [(W / 2 + 1) / 2, W / 2 - 1]]) { // glass front, with a doorway out to the terrace
    put(pane, bw, H, 0.08, cx, H / 2, D / 2);
    solid(cx, D / 2, bw, 0.3, H + 0.4);
  }
  for (let px = -W / 2; px <= W / 2 + 0.01; px += W / 6) if (Math.abs(px) > 0.5) put(steel, 0.12, H, 0.12, px, H / 2, D / 2);
  for (const side of [-1, 1]) put(steel, 0.12, H, 0.12, side * 1.0, H / 2, D / 2);
  put(white, W + 1.4, 0.25, D + 1.4, 0, H + 0.12, 0);                    // roof, overhanging for shade
  put(white, W - 0.2, 0.04, D - 0.2, 0, H - 0.03, 0).castShadow = false; // ceiling
  for (const [lx, lz] of [[-4, -1], [1, 2], [5.5, 2.5], [-3, -4]]) put(new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), 0.5, 0.03, 0.5, lx, H - 0.06, lz);
  const lamp = new THREE.PointLight(0xfff0dc, 14, 16, 1.5);
  lamp.position.set(0, top + H - 0.6, 0);
  tower.add(lamp);
  inn(x - W / 2 + 0.25, x + W / 2 - 0.25, z - D / 2 + 0.25, z + D / 2 - 0.25, top + H, top);

  // The lift, in the back wall.
  const liftX = 5.9;
  put(steel, 1.7, 2.3, 0.06, liftX, 1.15, -D / 2 + 0.12);
  put(dark, 0.03, 2.3, 0.07, liftX, 1.15, -D / 2 + 0.14);
  put(aqua, 1.9, 0.1, 0.1, liftX, 2.36, -D / 2 + 0.13);
  put(new THREE.MeshBasicMaterial({ color: 0xff9a30 }), 0.12, 0.12, 0.03, liftX - 1.05, 1.25, -D / 2 + 0.12);
  put(new THREE.MeshBasicMaterial({ map: label('LIFT', 'TO LOBBY', '#16121c', '#f2f0e6', 128, 64) }), 0.8, 0.4, 0.03, liftX, 2.75, -D / 2 + 0.12);

  // Kitchen along the back wall: fridge, worktop with a hob and sink, and an island with stools.
  thing(steel, 0.9, 2.0, 0.75, -7.1, -5.1);
  thing(white, 4.6, 0.9, 0.65, -4.2, -5.2);
  put(dark, 4.7, 0.05, 0.7, -4.2, 0.925, -5.2);
  put(dark, 0.7, 0.02, 0.5, -5.2, 0.96, -5.2);
  put(steel, 0.6, 0.02, 0.4, -3.4, 0.96, -5.2);
  put(white, 4.6, 0.7, 0.35, -4.2, 2.0, -5.4);
  thing(white, 2.6, 0.92, 0.9, -4.2, -3.0);
  put(dark, 2.8, 0.05, 1.0, -4.2, 0.945, -3.0);
  for (const sx of [-5.0, -4.2, -3.4]) { put(steel, 0.05, 0.7, 0.05, sx, 0.35, -2.2); put(dark, 0.34, 0.06, 0.34, sx, 0.72, -2.2); }

  // Living room: a corner sofa facing the view, a rug and table, and a big TV.
  put(aqua, 4.6, 0.02, 3.2, -3.2, 0.08, 2.0).castShadow = false;
  thing(sofa, 3.4, 0.45, 1.0, -3.2, 0.3);
  put(sofa, 3.4, 0.5, 0.28, -3.2, 0.72, -0.08);
  thing(sofa, 1.0, 0.45, 2.2, -5.4, 1.4);
  put(sofa, 0.28, 0.5, 2.2, -5.78, 0.72, 1.4);
  for (const cx of [-4.3, -2.2]) put(linen, 0.5, 0.36, 0.16, cx, 0.66, 0.16);
  thing(timber, 1.5, 0.36, 0.8, -3.0, 2.2);
  put(pane, 1.6, 0.04, 0.9, -3.0, 0.4, 2.2);
  thing(dark, 2.4, 0.5, 0.45, -3.0, 4.6);
  put(dark, 2.0, 1.15, 0.06, -3.0, 1.2, 4.72);
  put(new THREE.MeshBasicMaterial({ color: 0x2f6f9a }), 1.9, 1.05, 0.02, -3.0, 1.2, 4.68);
  for (const [px, pz] of [[-7.1, 4.9], [0.9, 4.9]]) {                     // big plants
    thing(glowing(0xb8643c, 0.25, 0.9), 0.55, 0.6, 0.55, px, pz);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), leaf);
    bush.scale.y = 1.4;
    bush.position.set(px, top + 1.5, pz);
    tower.add(bush);
  }

  // Bedroom: behind a half wall on the right, with the bed looking out at the sea.
  put(white, 0.14, H, 5.0, 2.4, H / 2, 3.1);
  solid(2.4, 3.1, 0.2, 5.0, H + 0.4);
  thing(timber, 2.2, 0.32, 2.0, 6.5, 2.6);
  put(linen, 2.1, 0.22, 1.9, 6.5, 0.43, 2.6);
  put(aqua, 1.3, 0.06, 1.94, 6.05, 0.57, 2.6);
  for (const pz of [2.15, 3.05]) put(linen, 0.38, 0.12, 0.6, 7.2, 0.6, pz);
  put(timber, 0.1, 1.1, 2.1, 7.62, 0.55, 2.6);                             // headboard
  thing(timber, 0.45, 0.5, 0.45, 7.3, 4.2);
  put(new THREE.MeshBasicMaterial({ color: 0xfff1d0 }), 0.2, 0.26, 0.2, 7.3, 0.63, 4.2);
  thing(white, 0.6, 2.2, 2.2, 2.8, -1.6);                                  // wardrobe
  put(aqua, 1.4, 0.02, 2.4, 4.6, 0.08, 2.6).castShadow = false;            // bedside rug

  // Terrace: sun loungers, a plunge pool, and planters, out in front of the flat.
  for (const lx of [-9.5, -8.0]) {
    put(white, 0.7, 0.12, 2.0, lx, 0.32, 7.6);
    put(aqua, 0.64, 0.06, 1.3, lx, 0.4, 7.8);
    const back = put(white, 0.7, 0.1, 0.8, lx, 0.56, 6.55);
    back.rotation.x = -0.7;
    solid(lx, 7.6, 0.7, 2.0, 0.5);
  }
  put(white, 5.0, 0.5, 2.6, 6.0, 0.25, 7.6);                                // plunge pool
  put(new THREE.MeshBasicMaterial({ color: 0x3fc4e0 }), 4.5, 0.04, 2.1, 6.0, 0.5, 7.6);
  solid(6.0, 7.6, 5.0, 2.6, 0.8);
  for (const px of [-11.5, 11.5]) for (const pz of [-7.5, 7.8]) {
    put(white, 1.0, 0.6, 1.0, px, 0.3, pz);
    const palm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), leaf);
    palm.scale.y = 1.5;
    palm.position.set(px, top + 1.7, pz);
    tower.add(palm);
    solid(px, pz, 1.0, 1.0, 2.6);
  }

  const place = (lx, y, lz) => new THREE.Vector3(x + sign * lx, y, z + sign * lz);
  return {
    top,
    lobbyLift: place(spec.w / 2 - 3.2, BASE, -spec.d / 2 + 1.7),   // standing in front of the lift downstairs
    homeLift: place(liftX, top, -D / 2 + 1.3),                      // and upstairs
    bed: place(4.9, top, 2.6),                                      // standing beside the bed
    spawn: place(-1.0, top, 3.2),                                   // where the game starts: in the living room
    street: place(0, 0, spec.d / 2 + 3.5),                          // on the pavement outside the front doors
    facing: sign > 0 ? 0 : Math.PI,                                 // the way the flat's front windows face
  };
}

// A second street, Brew St, crossing the main one between two of the blocks. It runs along Z.
function crossStreet(scene, kit, x, northEnd, southEnd) {
  const KERB = 0.13;
  const plain = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const asphalt = new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#4a4a48';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 4000, 0.07);
    ctx.fillStyle = 'rgba(30,30,30,0.25)'; // darker strips where the tyres run
    ctx.fillRect(s * 0.18, 0, s * 0.1, s);
    ctx.fillRect(s * 0.72, 0, s * 0.1, s);
  }, 1, 8) });
  const slabs = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#c4beb0';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 800, 0.06);
    ctx.fillStyle = 'rgba(70,65,55,0.5)';
    ctx.fillRect(0, 0, s, 2);
  }, 1, 30) });
  const kerbStone = plain(0xd3cec2, 0.9), white = plain(0xeeeae0, 0.7), yellow = plain(0xe3b21e, 0.7);
  const flat = (material, w, h, d, px, y, pz) => { block(scene, material, w, h, d, px, y, pz).castShadow = false; };
  for (const [junction, end] of [[FAR_EDGE, northEnd], [NEAR_EDGE, southEnd]]) {
    const from = Math.min(junction, end), to = Math.max(junction, end), length = to - from, mid = (from + to) / 2;
    flat(asphalt, 6, 0.07, length, x, 0.035, mid);
    for (const side of [-1, 1]) {
      tileAlong(block(scene, pavingMaterial(true), 1.5, KERB, length, x + side * 3.75, KERB / 2, mid), 6, from, true).castShadow = false;                        // separate slabs
      const stones = block(scene, [kerbMaterial(), kerbMaterial(), kerbMaterial(true), kerbMaterial(true), kerbMaterial(), kerbMaterial()], 0.2, KERB + 0.035, length, x + side * 3.1, (KERB + 0.035) / 2, mid);
      stones.castShadow = false;
      { const uv = stones.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const faceOf = Math.floor(i / 4); if (faceOf < 2) uv.setX(i, uv.getX(i) * length / 3.6); else if (faceOf < 4) uv.setY(i, uv.getY(i) * length / 3.6); } } // a line of kerbstones
      flat(plain(0x57554f, 0.95), 0.3, 0.012, length, x + side * 2.85, 0.076, mid);                                                                               // the gutter
      flat(white, 0.11, 0.004, length, x + side * 2.65, 0.072, mid);
      addFloor(x + side * 3.75 - 0.75, x + side * 3.75 + 0.75, from, to, KERB);
    }
    for (let dash = from + 5; dash + 3 < to - 2; dash += 9) flat(yellow, 0.12, 0.004, 3, x, 0.072, dash + 1.5);
    flat(white, 5.2, 0.004, 0.4, x, 0.072, junction + Math.sign(end - junction) * 0.7); // stop line at the junction
  }
  // Street lamps, and the street's name at the corner.
  for (const lampZ of [14, 29, -24, -42]) {
    const lamp = new THREE.Group();
    lamp.position.set(x + 4.15, KERB, lampZ);
    block(lamp, kit.metal, 0.24, 0.3, 0.24, 0, 0.15, 0);
    block(lamp, kit.metal, 0.11, 6, 0.11, 0, 3, 0);
    block(lamp, kit.metal, 2.2, 0.08, 0.08, -1.05, 5.95, 0);
    block(lamp, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 0.5, 0.05, 0.22, -2.1, 5.86, 0);
    scene.add(lamp);
    addObstacle(x + 4.02, x + 4.28, lampZ - 0.13, lampZ + 0.13, 6);
  }
  // Big signs at the junction saying what is down each end of the street.
  for (const [boardX, boardZ, text, small, colour] of [[x + 4.7, NEAR_EDGE - 1.6, 'POLICE STATION', 'DOWN THIS STREET', '#12305a'], [x - 4.7, FAR_EDGE + 1.6, 'COLD ONES BEER', 'UP THIS STREET', '#16302e']]) {
    block(scene, kit.metal, 0.12, 3.6, 0.12, boardX, 1.8, boardZ);
    block(scene, new THREE.MeshBasicMaterial({ map: label(text, small, colour, '#fff6dc', 512, 192) }), 0.06, 0.95, 2.5, boardX, 3.3, boardZ);
    addObstacle(boardX - 0.12, boardX + 0.12, boardZ - 0.12, boardZ + 0.12, 3.8);
  }
  for (const [signX, signZ] of [[x + 4.1, FAR_EDGE + 0.6], [x - 4.1, NEAR_EDGE - 0.6]]) {
    block(scene, kit.metal, 0.07, 2.9, 0.07, signX, 1.58, signZ);
    block(scene, new THREE.MeshBasicMaterial({ map: label('BREW ST', null, '#1f6b3a', '#ffffff', 256, 64) }), 0.03, 0.22, 0.9, signX, 2.88, signZ);
    addObstacle(signX - 0.1, signX + 0.1, signZ - 0.1, signZ + 0.1, 3);
  }
}

// A cash machine standing on the pavement. facing: 0 if its screen faces +Z, Math.PI for -Z.
// Returns where to stand to use it.
export function addAtm(scene, x, z, facing, y = 0) {
  const atm = new THREE.Group();
  atm.position.set(x, y + 0.05, z);
  atm.rotation.y = facing;
  const plain = (color, roughness = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const body = plain(0x1c3f6e, 0.45, { metalness: 0.3 }), steel = plain(0xb9bcbe, 0.35, { metalness: 0.6 }), dark = plain(0x17181a, 0.6);
  block(atm, plain(0x8f9396, 0.9), 1.0, 0.1, 0.9, 0, 0.05, 0);                                             // concrete foot
  block(atm, body, 0.8, 1.75, 0.6, 0, 0.975, 0);
  block(atm, body, 0.9, 0.3, 0.7, 0, 2.0, 0);                                                              // the hood over the top
  block(atm, new THREE.MeshBasicMaterial({ map: label('ATM', 'GATOR BANK · 24 HOURS', '#1c3f6e', '#ffd75a', 256, 128) }), 0.86, 0.26, 0.02, 0, 2.0, 0.36);
  block(atm, dark, 0.56, 0.42, 0.03, 0, 1.45, 0.3);                                                        // screen surround
  block(atm, new THREE.MeshBasicMaterial({ color: 0x3fa0e0 }), 0.48, 0.34, 0.02, 0, 1.45, 0.315);          // the lit screen
  block(atm, new THREE.MeshBasicMaterial({ color: 0xeaf6ff }), 0.3, 0.03, 0.022, 0, 1.52, 0.317);
  block(atm, new THREE.MeshBasicMaterial({ color: 0xeaf6ff }), 0.2, 0.03, 0.022, -0.05, 1.42, 0.317);
  const shelf = block(atm, steel, 0.56, 0.04, 0.24, 0, 1.08, 0.38);                                        // keypad shelf
  shelf.rotation.x = 0.3;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) block(atm, dark, 0.045, 0.012, 0.035, -0.07 + col * 0.07, 1.115 - row * 0.014, 0.33 + row * 0.045).rotation.x = 0.3;
  block(atm, dark, 0.2, 0.025, 0.03, 0.18, 1.2, 0.305);                                                    // card slot
  block(atm, new THREE.MeshBasicMaterial({ color: 0x4fe07a }), 0.04, 0.02, 0.03, 0.31, 1.2, 0.305);
  block(atm, dark, 0.44, 0.05, 0.03, 0, 0.82, 0.305);                                                      // where the cash comes out
  scene.add(atm);
  addObstacle(x - 0.45, x + 0.45, z - 0.4, z + 0.4, y + 2.2);
  return { x: x + Math.sin(facing) * 0.95, z: z + Math.cos(facing) * 0.95 };
}

// Builds the city, starting at `startX` along the road.
export function createCity(scene, startX) {
  const kit = makeMaterials();
  const paving = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#c9c1b0';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 2500, 0.05);
    ctx.strokeStyle = 'rgba(90,80,65,0.45)';
    ctx.strokeRect(0, 0, s, s);
  }, 160, 14) });
  const length = 760, middle = startX - 500 + length / 2; // the city now runs from x = 140 to x = 900
  for (const z of [NEAR_EDGE - 23, FAR_EDGE + 23]) { // the plazas: laid in the same slabs as the pavement
    const plaza = block(scene, pavingMaterial(), length, 0.05, 46, middle, 0.025, z), uv = plaza.geometry.attributes.uv;
    plaza.castShadow = false;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length / 6, uv.getY(i) * 46 / 1.5);
  }
  clearings[41].set(middle - length / 2, NEAR_EDGE - 46.2, middle + length / 2, FAR_EDGE + 46.2);

  // The welcome sign as you drive in.
  for (const pz of [-12.2, -17.8]) { block(scene, kit.metal, 0.3, 5.2, 0.3, startX - 496, 2.6, pz); addObstacle(startX - 496.2, startX - 495.8, pz - 0.2, pz + 0.2, 5.5); }
  block(scene, new THREE.MeshBasicMaterial({ map: label('WELCOME TO MIAMI', 'THE SUNSHINE CAPITAL', '#f2659a', '#fff8e8', 1024, 256) }), 0.2, 2.2, 7.4, startX - 496, 4.3, -15);

  const X = (i) => startX + 10 + i * 52; // five plots down each side of the street
  const buildings = [
    // Far side of the street.
    { side: 'far', x: X(0), w: 30, d: 18, style: 'deco', kind: 'hotel', wall: 0xf4a6b8, accent: 0x8fe0cf, glass: '#2d4a55', neon: 0xff4f9a, name: 'THE FLAMINGO',
      tiers: [{ floors: 5, inset: 0 }], ledges: true, fin: 'FLAMINGO', steps: true },
    { side: 'far', x: X(1), w: 24, d: 24, style: 'glass', kind: 'office', wall: 0x1fb0a8, accent: 0xf4fbfb, glass: '#4fc8c0', neon: 0x5fe8ff, name: 'BAYFRONT ONE',
      tiers: [{ floors: 18, inset: 0 }, { floors: 8, inset: 3 }], spire: 14 },
    { side: 'far', x: X(2), w: 24, d: 17, style: 'deco', kind: 'hotel', wall: 0xf7dc7a, accent: 0x38b6c4, glass: '#2d4a55', neon: 0x38e0f0, name: 'HOTEL TROPIC',
      tiers: [{ floors: 5, inset: 0 }, { floors: 2, inset: 2.5 }], ledges: true, fin: 'TROPIC', steps: true },
    { side: 'far', x: X(3), w: 34, d: 17, style: 'condo', kind: 'condo', wall: 0xf7c9a8, accent: 0xf2f0ea, glass: '#3a5f6e', neon: 0xff8a5a, name: 'CORAL SANDS',
      tiers: [{ floors: 14, inset: 0 }], balconies: 0xff9a8a, penthouse: true, roofSign: 'CORAL SANDS' },
    { side: 'far', x: X(4), w: 28, d: 22, style: 'glass', kind: 'bank', wall: 0x1688c8, accent: 0xf4f6f6, glass: '#2f6fb0', neon: 0xffd23a, name: 'MIAMI BANK',
      tiers: [{ floors: 22, inset: 0 }], helipad: true, roofSign: 'MIAMI BANK' },
    // Ten more towers, on the way in from Palm Ave. Far side first.
    { side: 'far', x: X(-1), w: 28, d: 18, style: 'deco', kind: 'hotel', wall: 0xf7b89a, accent: 0xfff2d6, glass: '#2d4a55', neon: 0xff8a3a, name: 'THE PELICAN',
      tiers: [{ floors: 6, inset: 0 }], ledges: true, fin: 'PELICAN', steps: true },
    { side: 'far', x: X(-2), w: 30, d: 22, style: 'glass', kind: 'casino', wall: 0x1a1a22, accent: 0xd9a83a, glass: '#3a2f1c', neon: 0xffd23a, name: 'LUCKY PALM CASINO',
      tiers: [{ floors: 12, inset: 0 }, { floors: 6, inset: 3 }], crown: true, roofSign: 'LUCKY PALM' },
    { side: 'far', x: X(-3), w: 32, d: 20, style: 'condo', kind: 'hospital', wall: 0xf4f6f6, accent: 0xd9382b, glass: '#3a5f6e', neon: 0xff4a3a, name: 'MIAMI GENERAL HOSPITAL',
      tiers: [{ floors: 10, inset: 0 }], helipad: true, roofSign: 'MIAMI GENERAL' },
    { side: 'far', x: X(-4), w: 26, d: 18, style: 'condo', kind: 'condo', wall: 0xdfeef4, accent: 0x4a9ad0, glass: '#35596b', neon: 0x4ab8ff, name: 'SEABREEZE CONDOS',
      tiers: [{ floors: 20, inset: 0 }], balconies: 0x8fd0f0, penthouse: true },
    { side: 'far', x: X(-5), w: 26, d: 26, style: 'glass', kind: 'office', wall: 0x18a8b8, accent: 0xfff2d6, glass: '#5fc0d0', neon: 0xdfeaff, name: 'HORIZON TOWER',
      tiers: [{ floors: 26, inset: 0 }, { floors: 10, inset: 3 }, { floors: 5, inset: 6 }], spire: 18 },
    // ...and the near side.
    { side: 'near', x: X(-1), w: 28, d: 18, style: 'deco', kind: 'hotel', wall: 0xf2d6a0, accent: 0xe0734a, glass: '#2d4a55', neon: 0xff6a3a, name: 'CORAL REEF HOTEL',
      tiers: [{ floors: 5, inset: 0 }], ledges: true, corner: true, roofSign: 'CORAL REEF' },
    { side: 'near', x: X(-2), w: 26, d: 22, style: 'glass', kind: 'bank', wall: 0xff9a4a, accent: 0xfff2d6, glass: '#7a5a48', neon: 0xffc23a, name: 'SUNSHINE TRUST',
      tiers: [{ floors: 18, inset: 0 }], helipad: true, roofSign: 'SUNSHINE TRUST' },
    { side: 'near', x: X(-3), w: 26, d: 18, style: 'deco', kind: 'club', wall: 0x8a3fd0, accent: 0xffc23a, glass: '#2a1a4a', neon: 0xff8a1e, name: 'THE ELECTRIC',
      tiers: [{ floors: 5, inset: 0 }], ledges: true, fin: 'ELECTRIC', steps: true },
    { side: 'near', x: X(-4), w: 32, d: 22, style: 'condo', kind: 'condo', wall: 0xffc8a0, accent: 0x2fb3a8, glass: '#3f5560', neon: 0xffd9a0, name: 'MARINA HEIGHTS',
      tiers: [{ floors: 12, inset: 0 }, { floors: 6, inset: 4 }], balconies: 0xe0c9a0, steps: true },
    { side: 'near', x: X(-5), w: 24, d: 24, style: 'glass', kind: 'office', wall: 0xf0603a, accent: 0xffe0b0, glass: '#c98a5a', neon: 0xff9a4a, name: 'GATEWAY PLAZA',
      tiers: [{ floors: 24, inset: 0 }], crown: true },
    // Near side.
    { side: 'near', x: X(0), w: 30, d: 18, style: 'deco', kind: 'hotel', wall: 0xa8e6cf, accent: 0xf7e08a, glass: '#2d4a55', neon: 0xffe14f, name: 'OCEAN BREEZE HOTEL',
      tiers: [{ floors: 4, inset: 0 }], ledges: true, corner: true, roofSign: 'OCEAN BREEZE' },
    { side: 'near', x: X(1), w: 26, d: 19, style: 'condo', kind: 'condo', wall: 0xf6f4ee, accent: 0x49c5d6, glass: '#35596b', neon: 0x49e5ff, name: 'AQUA TOWER', home: true,
      tiers: [{ floors: 18, inset: 0 }], balconies: 0x7fe0f0, penthouse: true },
    { side: 'near', x: X(2), w: 22, d: 22, style: 'glass', kind: 'office', wall: 0xff8a4a, accent: 0xffe0c8, glass: '#c98a6a', neon: 0xff7ad0, name: 'SUNSET PLAZA',
      tiers: [{ floors: 20, inset: 0 }, { floors: 12, inset: 2.5 }], crown: true },
    { side: 'near', x: X(3), w: 26, d: 17, style: 'deco', kind: 'club', wall: 0x17141f, accent: 0xd9a83a, glass: '#1f2f5a', neon: 0x3fa8ff, name: 'MIRAGE',
      tiers: [{ floors: 6, inset: 0 }], ledges: true, fin: 'MIRAGE', corner: true },
    { side: 'near', x: X(4), w: 32, d: 22, style: 'condo', kind: 'hotel', wall: 0xfdfbf5, accent: 0x2fb3a8, glass: '#2f5560', neon: 0x3ff0d8, name: 'MIRAMAR SUITES',
      tiers: [{ floors: 4, inset: 0 }, { floors: 3, inset: 3 }, { floors: 3, inset: 6 }], ledges: true, steps: true, roofSign: 'MIRAMAR' },
    // The city grown westward: four more plots down each side, toward Palm Ave. Far side first.
    { side: 'far', x: X(-6), w: 28, d: 17, style: 'deco', kind: 'hotel', wall: 0x7fd6e0, accent: 0xfff2d6, glass: '#2d4a55', neon: 0x3fe0ff, name: 'THE STARLITE',
      tiers: [{ floors: 3, inset: 0 }], ledges: true, fin: 'STARLITE', steps: true },
    { side: 'far', x: X(-7), w: 30, d: 18, style: 'condo', kind: 'condo', wall: 0xffe08a, accent: 0xf4f6f6, glass: '#3a5f6e', neon: 0xffc23a, name: 'SUNRISE APARTMENTS',
      tiers: [{ floors: 8, inset: 0 }], balconies: 0xffc86a },
    { side: 'far', x: X(-8), w: 24, d: 20, style: 'glass', kind: 'office', wall: 0x2a9ad0, accent: 0xf4fbfb, glass: '#5fb8e0', neon: 0xdfeaff, name: 'PALM COURT',
      tiers: [{ floors: 10, inset: 0 }, { floors: 4, inset: 2.5 }], crown: true },
    { side: 'far', x: X(-9), w: 28, d: 17, style: 'deco', kind: 'hotel', wall: 0xf7c26a, accent: 0x1f9ab0, glass: '#2d4a55', neon: 0xff8a1e, name: 'THE MARLIN',
      tiers: [{ floors: 5, inset: 0 }], ledges: true, fin: 'MARLIN', steps: true },
    // ...and the near side.
    { side: 'near', x: X(-6), w: 26, d: 18, style: 'deco', kind: 'club', wall: 0xf2a23a, accent: 0x2a1a4a, glass: '#3a2218', neon: 0xffd23a, name: 'THE TIKI LOUNGE',
      tiers: [{ floors: 2, inset: 0 }], ledges: true, corner: true, roofSign: 'TIKI LOUNGE' },
    { side: 'near', x: X(-7), w: 24, d: 20, style: 'glass', kind: 'office', wall: 0xe0a82a, accent: 0x2a1a0a, glass: '#d9a85a', neon: 0xffd23a, name: 'GOLD COAST TOWER',
      tiers: [{ floors: 14, inset: 0 }], spire: 10 },
    { side: 'near', x: X(-8), w: 28, d: 17, style: 'deco', kind: 'hotel', wall: 0xffd0a0, accent: 0x8a4fd0, glass: '#2d4a55', neon: 0x8a4fff, name: 'THE AVALON',
      tiers: [{ floors: 3, inset: 0 }], ledges: true, fin: 'AVALON', steps: true },
    { side: 'near', x: X(-9), w: 30, d: 18, style: 'condo', kind: 'condo', wall: 0x9fe0d8, accent: 0xf4f6f6, glass: '#3a5f6e', neon: 0x3ff0d8, name: 'LAGOON SUITES',
      tiers: [{ floors: 6, inset: 0 }, { floors: 3, inset: 3 }], balconies: 0x6fd0c8 },
  ];
  // Billboards: in the gaps between the new buildings on both sides of the street, and one as you drive in.
  {
    const ADS = [
      ['SOLAR COLA', 'THE TASTE OF SUNSHINE', ['#ff8a1e', '#ffd23a'], '#7a1a0a'], ['GATOR FM 98.7', 'MIAMI NEVER TURNS IT OFF', ['#1a1a3a', '#3fa8ff'], '#ffe14f'],
      ['MIRAGE', 'OPEN ALL NIGHT · THE STRIP', ['#0e0c16', '#2a2a6a'], '#3fa8ff'], ['LUCKY PALM', 'CASINO · SLOTS · ROULETTE', ['#1a1a22', '#6a4a12'], '#ffd23a'],
      ['FIX-IT GARAGE', 'TEN BUCKS A DENT · BREW ST', ['#c41f1f', '#ff8a1e'], '#fff8e8'], ['FLY GATOR AIR', 'JAMAICA · CUBA · DAILY', ['#1f9ad0', '#9fe8ff'], '#fff8e8'],
      ['BOOM!', 'TWO AND YOU ARE DONE', ['#ffd21a', '#ff8a1e'], '#d9141e'], ['SUNBLOCK 50', 'DO NOT GET BURNED', ['#ffe08a', '#ff9a4a'], '#1a4a8a'],
      ['VISIT JAMAICA', 'BEACHES · MOUNTAINS · IRIE', ['#0a6a3a', '#ffd21a'], '#16181c'],
    ];
    [X(-6) + 26, X(-7) + 26, X(-8) + 26, X(-9) + 26].forEach((gx, n) => {
      billboard(scene, kit, gx, FAR_EDGE + 9, 0, ADS[n * 2]);                    // far side, facing the street
      billboard(scene, kit, gx, NEAR_EDGE - 9, Math.PI, ADS[n * 2 + 1]);         // near side, facing it too
    });
    billboard(scene, kit, startX - 506, FAR_EDGE + 15, Math.PI / 2, ADS[8], true); // and a tall one as you drive into the city
  }
  // Ground neon in six colours (no green, no pink), one per building.
  const pool = canvasTexture(64, (ctx, s) => { // soft-edged patch of light
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, s, s);
    ctx.filter = 'blur(9px)';
    ctx.fillStyle = '#fff';
    ctx.fillRect(16, 16, s - 32, s - 32);
  }, 1, 1);
  const glows = [0x2f9bff, 0xff8a1e, 0x8a4fff, 0xffd23a, 0xff3b30, 0xdfeaff].map((colour) => ({
    base: new THREE.Color(colour),
    material: new THREE.MeshBasicMaterial({ color: colour }),
    halo: new THREE.MeshBasicMaterial({ color: colour, alphaMap: pool, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
  }));
  crossStreet(scene, kit, startX - 16, 34, -55); // between the Pelican and the Flamingo; the beer shop is at its top end
  // --- The sea front ---
  // A row of hotels, apartment blocks and offices the whole length of the beach's line of palms, five to the north of
  // the main road and five to the south, all facing the sea. Each has a lobby to walk into, like the ones in town.
  // And one last building on the main road itself, on the corner where it meets the beach.
  const SEA = { tx: 921, tz: 0 }; // (a building at "x" here stands that far along the beach; its front is 5 m back from the sand)
  buildings.push(
    { side: 'near', x: 898, w: 22, d: 20, style: 'glass', kind: 'office', wall: 0x2a9ad0, accent: 0xf4fbfb, glass: '#5fb8e0', neon: 0xdfeaff, name: 'PIER POINT',
      tiers: [{ floors: 9, inset: 0 }, { floors: 3, inset: 2.5 }], crown: true },
    { side: 'far', frame: SEA, x: 78, w: 30, d: 18, style: 'deco', kind: 'hotel', wall: 0xa8e6cf, accent: 0xf7e08a, glass: '#2d4a55', neon: 0xffe14f, name: 'THE CORMORANT',
      tiers: [{ floors: 5, inset: 0 }, { floors: 2, inset: 2.5 }], ledges: true, steps: true, roofSign: 'CORMORANT' },
    { side: 'far', frame: SEA, x: 134, w: 28, d: 19, style: 'condo', kind: 'condo', wall: 0xf6f4ee, accent: 0x49c5d6, glass: '#35596b', neon: 0x49e5ff, name: 'SEAGLASS TOWER',
      tiers: [{ floors: 13, inset: 0 }], balconies: 0x7fe0f0, penthouse: true },
    { side: 'far', frame: SEA, x: 190, w: 26, d: 18, style: 'deco', kind: 'hotel', wall: 0xf7dc7a, accent: 0x38b6c4, glass: '#2d4a55', neon: 0x38e0f0, name: 'HOTEL ALBATROSS',
      tiers: [{ floors: 6, inset: 0 }], ledges: true, fin: 'ALBATROSS', corner: true },
    { side: 'far', frame: SEA, x: 246, w: 30, d: 18, style: 'condo', kind: 'condo', wall: 0xffe08a, accent: 0xf4f6f6, glass: '#3a5f6e', neon: 0xffc23a, name: 'DUNE HOUSE',
      tiers: [{ floors: 8, inset: 0 }, { floors: 4, inset: 3 }], balconies: 0xffc86a, steps: true },
    { side: 'far', frame: SEA, x: 302, w: 26, d: 22, style: 'glass', kind: 'office', wall: 0x1fb0a8, accent: 0xf4fbfb, glass: '#4fc8c0', neon: 0x5fe8ff, name: 'TIDEWATER ONE',
      tiers: [{ floors: 14, inset: 0 }, { floors: 5, inset: 3 }], spire: 10 },
    { side: 'far', frame: SEA, x: -84, w: 30, d: 18, style: 'deco', kind: 'hotel', wall: 0x7fd6e0, accent: 0xfff2d6, glass: '#2d4a55', neon: 0x3fe0ff, name: 'THE HERON',
      tiers: [{ floors: 4, inset: 0 }, { floors: 2, inset: 2.5 }], ledges: true, fin: 'HERON', steps: true },
    { side: 'far', frame: SEA, x: -140, w: 28, d: 19, style: 'condo', kind: 'condo', wall: 0xdfeef4, accent: 0x4a9ad0, glass: '#35596b', neon: 0x4ab8ff, name: 'LIDO SUITES',
      tiers: [{ floors: 14, inset: 0 }], balconies: 0x8fd0f0, penthouse: true },
    { side: 'far', frame: SEA, x: -196, w: 28, d: 18, style: 'deco', kind: 'hotel', wall: 0xf2d6a0, accent: 0xe0734a, glass: '#2d4a55', neon: 0xff6a3a, name: 'SANDBAR HOTEL',
      tiers: [{ floors: 5, inset: 0 }], ledges: true, corner: true, roofSign: 'SANDBAR' },
    { side: 'far', frame: SEA, x: -252, w: 30, d: 18, style: 'condo', kind: 'hotel', wall: 0xfdfbf5, accent: 0x2fb3a8, glass: '#2f5560', neon: 0x3ff0d8, name: 'SALT HOUSE',
      tiers: [{ floors: 4, inset: 0 }, { floors: 3, inset: 3 }, { floors: 3, inset: 6 }], ledges: true, steps: true, roofSign: 'SALT HOUSE' },
    { side: 'far', frame: SEA, x: -308, w: 24, d: 22, style: 'glass', kind: 'office', wall: 0x1688c8, accent: 0xf4f6f6, glass: '#2f6fb0', neon: 0xffd23a, name: 'COASTLINE ONE',
      tiers: [{ floors: 12, inset: 0 }], crown: true },
  );
  // A paved promenade under them, from the road to the far palms each way, and a little more paving at the corner.
  for (const [x0, x1, z0, z1, patch] of [[878, 922, 50, 334, 30], [878, 922, -340, -55, 31], [899, 912, -55, -9, 32]]) {
    const prom = block(scene, pavingMaterial(), x1 - x0, 0.05, z1 - z0, (x0 + x1) / 2, 0.025, (z0 + z1) / 2), uv = prom.geometry.attributes.uv;
    prom.castShadow = false;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 6, uv.getY(i) * (z1 - z0) / 1.5);
    clearings[patch].set(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2);
  }
  const doors = [];
  let home = null;
  buildings.forEach((spec, i) => {
    spec.glow = glows[(i + Math.floor(i / 5) * 2) % glows.length];
    home = build(scene, kit, spec, doors) || home;
  });
  // Where things are in the casino, as places on the map (it is on the far side, so it is turned round).
  const lucky = buildings.find((spec) => spec.kind === 'casino');
  const luckyZ = FAR_EDGE + 5 + lucky.d / 2, back = -lucky.d / 2 + 0.4;
  const spot = (lx, lz, extra = {}) => ({ x: lucky.x - lx, z: luckyZ - lz, ...extra });
  const slots = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) slots.push(spot(-lucky.w / 2 + 2.6 + i * 1.15, -lucky.d / 5 + row * 3.2 + 1.0));
  const casino = {
    slots,                                                               // where to stand to play each machine
    table: spot(lucky.w / 5, -lucky.d / 6),                              // the roulette table
    dealer: spot(lucky.w / 5, -lucky.d / 6 - 1.75, { facing: Math.PI }),
    cashier: spot(0, back + 0.75, { facing: Math.PI }),
    cage: spot(0, back + 3.0),                                           // in front of the cashier's cage
    wheel: lucky.wheel,
  };
  // Cash machines: outside Aqua Tower, at the corner of Brew St, and outside the casino.
  const atms = [addAtm(scene, startX + 46.5, NEAR_EDGE - 3.4, 0), addAtm(scene, startX - 8.5, NEAR_EDGE - 3.4, 0), addAtm(scene, startX - 76.5, FAR_EDGE + 3.4, Math.PI)];
  return { doors, glows, home, casino, atms, benches: benchSpots };
}

// Each frame: a building's glass doors slide apart when the player walks up.
export function updateCity(city, playerPosition, dt) {
  // The ground neon is dim by day and comes up to full strength at night.
  const night = 1 - (daylight.value - 0.14) / 0.86;
  updatePanes(); // (the windows of the houses and the island towns, too)
  // The rooms come on as it gets dark; and by night there is no bright sky left for the glass to mirror.
  roomsDay.value = 1 - night;
  for (const skin of skins) { skin.emissiveIntensity = 0.04 + 1.3 * Math.max(0, night - 0.25) / 0.75; skin.envMapIntensity = 0.12 + 0.9 * (1 - night); }
  for (const glow of city.glows) {
    glow.material.color.copy(glow.base).multiplyScalar(0.5 + 0.5 * night);
    glow.halo.opacity = 0.06 + 0.5 * night;
  }
  for (const door of city.doors) {
    const near = Math.abs(playerPosition.x - door.spot.x) < 3.2 && Math.abs(playerPosition.z - door.spot.z) < 3.2;
    door.open += ((near ? 1 : 0) - door.open) * Math.min(1, 6 * dt);
    for (const { leaf, side } of door.leaves) leaf.position.x = side * (0.85 + 1.6 * door.open);
  }
}
