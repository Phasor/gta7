// The radio: music made in code, one note at a time (there are no music files).
// It plays in cars (press N to change station) and from the radios on the beaches,
// which get louder as you walk up to them.
import * as THREE from 'three';
import { audioOut } from './sound.js';

const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12);
const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }; // the same "random" tune every time round
const third = (chord) => (chord[1] === 'm' ? 3 : 4);

let out = null, bus = null, hiss = null;
function plug() {
  out = audioOut();
  if (!out || bus) return !!out;
  const { ctx, master } = out;
  bus = { input: ctx.createGain(), high: ctx.createBiquadFilter(), low: ctx.createBiquadFilter(), gain: ctx.createGain() };
  bus.high.type = 'highpass';
  bus.low.type = 'lowpass';
  bus.gain.gain.value = 0;
  bus.input.connect(bus.high).connect(bus.low).connect(bus.gain).connect(master);
  hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return true;
}

// One note of an instrument.
function note(t, midi, length, volume, type = 'triangle', cutoff = 0, attack = 0.008) {
  const { ctx } = out, osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = pitch(midi);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + attack);
  gain.gain.setTargetAtTime(0, t + Math.max(attack, length * 0.55), length * 0.22);
  if (cutoff) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    osc.connect(filter).connect(gain);
  } else osc.connect(gain);
  gain.connect(bus.input);
  osc.start(t);
  osc.stop(t + length * 1.8 + 0.05);
}
const chordOf = (t, chord, octave, length, volume, type, cutoff, attack) => { for (const step of [0, third(chord), 7]) note(t, chord[0] + octave + step, length, volume, type, cutoff, attack); };
// Drums.
function burst(t, length, volume, kind, frequency) {
  const { ctx } = out, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = hiss;
  filter.type = kind;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
  source.connect(filter).connect(gain).connect(bus.input);
  source.start(t);
  source.stop(t + length + 0.02);
}
function thump(t, from, to, length, volume) { // a kick drum, a conga, a wood block: a tone that drops
  const { ctx } = out, osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
  osc.connect(gain).connect(bus.input);
  osc.start(t);
  osc.stop(t + length + 0.02);
}
const kick = (t, volume = 0.5) => thump(t, 130, 44, 0.22, volume);
const snare = (t, volume = 0.16, length = 0.13) => { burst(t, length, volume, 'bandpass', 1900); thump(t, 220, 150, 0.07, volume * 0.6); };
const hat = (t, volume = 0.05) => burst(t, 0.035, volume, 'highpass', 7500);

// A rap beat, built from a recipe: which steps the kick lands on, the bass line, and a two-bar tune.
const N = null;
const rapSong = (o) => ({ title: o.title, bpm: o.bpm, swing: o.swing, chords: o.chords,
  play(t, s, bar, chord, next, len) {
    if (bar % 28 === 0 && s < 8) { if (s % 4 === 0) kick(t, 0.5); hat(t, 0.04); return; }      // each song comes in on the drums alone
    if (o.kicks.includes(s) || (o.kickAlt?.includes(s) && bar % 2)) kick(t, 0.62);
    if (s === 4 || s === 12) { snare(t, 0.22, 0.16); burst(t + 0.01, 0.07, 0.07, 'bandpass', 2400); }
    if (s === 15 && bar % 4 === 3) snare(t, 0.1, 0.07);                                       // a little roll into the next round
    if (o.trap) { hat(t, s % 2 ? 0.022 : 0.045); if ((s === 7 || s === 15) && chance(bar % 4, s) > 0.4) { hat(t + len / 3, 0.03); hat(t + 2 * len / 3, 0.03); } } // fast, rattling hats
    else hat(t, s % 4 === 2 ? 0.06 : s % 2 ? 0.018 : 0.04);
    const bass = o.bass[s];
    if (bass !== undefined) note(t, chord[0] - 24 + bass, len * 3, 0.5, 'sine', 0, 0.012);    // a sub bass you feel more than hear
    const drop = bar % 28 >= 12 && bar % 28 < 16;                                             // half way through, the tune drops out and leaves the drums and bass
    const line = (bar % 2 ? o.b : o.a)[s];
    if (line !== null && !drop) { note(t, chord[0] + o.high + line, len * o.hold, o.loud, o.lead, o.cut, o.attack); if (o.double) note(t, chord[0] + o.high + 12 + line, len * o.hold * 0.8, o.loud * 0.35, o.lead, o.cut); }
    if (s === 0 && o.pad) chordOf(t, chord, 0, len * 14, 0.028, o.pad, 600, 0.2);             // low strings under it
    if (o.stab?.includes(s) && !drop) chordOf(t, chord, 12, len * 1.2, 0.04, 'sawtooth', 1800, 0.01); // brass or organ stabs
    if (o.scratch && bar % 4 === 3 && (s === 6 || s === 13)) burst(t, 0.12, 0.05, 'bandpass', 900); // a record scratch
  } });

// Each station: how fast, how much swing, its four chords (one a bar), and what is played on each
// of the sixteen steps of a bar.  play(t, step, bar, chord, nextChord, stepLength)
const STATIONS = [
  { name: 'Gator FM', kind: 'Miami pop', bpm: 112, swing: 0, chords: [[48, 'M'], [45, 'm'], [41, 'M'], [43, 'M']],
    play(t, s, bar, chord, next, len) {
      if (s === 0 || s === 8 || (s === 10 && bar % 2)) kick(t);
      if (s === 4 || s === 12) snare(t);
      hat(t, s % 2 ? 0.02 : 0.05);
      const bass = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 7, 14: 12 }[s];
      if (bass !== undefined) note(t, chord[0] - 12 + bass, len * 1.6, 0.24, 'sawtooth', 520);
      if (s === 2 || s === 7 || s === 10) chordOf(t, chord, 12, len * 1.1, 0.03, 'square', 1900);
      if (s % 2 === 0 && chance(bar % 8, s) > 0.42) note(t, 72 + [0, 2, 4, 7, 9, 12, 7, 4][Math.floor(chance(s, bar % 8) * 8)], len * 2.2, 0.085, 'triangle');
    } },
  { name: 'Irie FM', kind: 'reggae', bpm: 76, swing: 0.18, chords: [[45, 'm'], [45, 'm'], [50, 'm'], [52, 'm']],
    play(t, s, bar, chord, next, len) {
      if (s === 8) { kick(t, 0.55); snare(t, 0.1, 0.06); }                                      // the one drop
      if (s % 2 === 0) hat(t, s % 4 === 0 ? 0.03 : 0.055);
      if (s === 15 && bar % 4 === 3) snare(t, 0.1, 0.08);
      if (s === 4 || s === 12) chordOf(t, chord, 24, len * 0.8, 0.05, 'square', 2300);       // the skank, on the off beats
      if (s === 6 || s === 14) chordOf(t, chord, 12, len * 0.6, 0.022, 'triangle');           // the organ bubbling under it
      const bass = { 0: 0, 2: 0, 5: 7, 10: 0, 11: 3, 14: 7 }[s];
      if (bass !== undefined) note(t, chord[0] - 12 + bass, len * 2.2, 0.36, 'triangle', 320);
      if ((s === 0 || s === 6 || s === 10) && chance(bar % 8, s + 3) > 0.5) note(t, 69 + [0, 3, 5, 7, 10, 12][Math.floor(chance(s, bar % 8 + 9) * 6)], len * 3.5, 0.07, 'sine', 0, 0.03);
    } },
  { name: 'Radio Habana', kind: 'Cuban son', bpm: 96, swing: 0, chords: [[45, 'm'], [50, 'm'], [52, 'M'], [45, 'm']],
    play(t, s, bar, chord, next, len) {
      if ([0, 3, 6, 10, 12].includes(s)) thump(t, 2500, 2300, 0.05, 0.07);                     // the clave
      if (s === 2 || s === 10) thump(t, 700, 520, 0.06, 0.09);                                 // congas: a slap, then two open notes
      if (s === 6 || s === 7 || s === 14 || s === 15) thump(t, s % 2 ? 250 : 300, 200, 0.16, 0.11);
      burst(t, 0.03, s % 2 ? 0.012 : 0.03, 'highpass', 6000);                                  // maracas
      if (s === 3) note(t, chord[0] - 12 + 7, len * 2.4, 0.3, 'triangle', 420);                // the bass never lands on the one
      if (s === 6) note(t, chord[0], len * 3, 0.3, 'triangle', 420);
      if (s === 11) note(t, chord[0] - 12 + 7, len * 2.4, 0.3, 'triangle', 420);
      if (s === 14) note(t, next[0] - 12, len * 3, 0.3, 'triangle', 420);                      // ...and gets to the next chord early
      const montuno = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14].indexOf(s);                           // the piano
      if (montuno >= 0) { const tone = [0, third(chord), 7, 12, 7, third(chord)][montuno % 6]; note(t, chord[0] + 24 + tone, len * 1.1, 0.05, 'triangle'); note(t, chord[0] + 36 + tone, len * 1.1, 0.03, 'triangle'); }
      if (bar % 4 >= 2 && s % 2 === 0 && chance(bar % 8, s + 1) > 0.5) note(t, 69 + [0, 2, 3, 5, 7, 8, 11, 12][Math.floor(chance(s + 5, bar % 8) * 8)], len * 2.4, 0.05, 'sawtooth', 1700, 0.02); // a trumpet
    } },
  { name: 'Night Drive', kind: 'synth', bpm: 100, swing: 0, chords: [[45, 'm'], [41, 'M'], [48, 'M'], [43, 'M']],
    play(t, s, bar, chord, next, len) {
      if (s % 4 === 0) kick(t, 0.5);
      if (s === 4 || s === 12) snare(t, 0.17, 0.22);
      if (s % 4 === 2) hat(t, 0.05);
      if (s % 2 === 0) note(t, chord[0] - 12, len * 1.5, 0.2, 'sawtooth', 700);
      if (s === 0) chordOf(t, chord, 12, len * 16, 0.03, 'sawtooth', 900, 0.25);              // a long soft pad
      note(t, chord[0] + 24 + [0, third(chord), 7, 12, 7, third(chord), 0, 7][s % 8], len * 0.9, 0.035, 'square', 2600);
      if (bar % 4 >= 2 && (s === 0 || s === 6 || s === 12) && chance(bar % 8, s) > 0.3) note(t, 81 + [0, 3, 5, 7, 10, 12][Math.floor(chance(s + 2, bar % 8) * 6)], len * 5, 0.06, 'sawtooth', 2200, 0.03);
    } },
  { name: 'Mirage', kind: 'club', bpm: 122, swing: 0, chords: [[45, 'm'], [45, 'm'], [41, 'M'], [43, 'M']],
    play(t, s, bar, chord, next, len) {
      if (s % 4 === 0) kick(t, 0.6);
      if (s === 4 || s === 12) { snare(t, 0.15, 0.1); burst(t + 0.012, 0.09, 0.09, 'bandpass', 2600); }   // a clap
      if (s % 4 === 2) hat(t, 0.07); else if (s % 2) hat(t, 0.02);
      const bass = { 0: 0, 3: 0, 6: 12, 7: 12, 10: 7, 11: 0, 14: 10 }[s];
      if (bass !== undefined) note(t, chord[0] - 12 + bass, len * 1.3, 0.3, 'sawtooth', 460);
      if (s === 2 || s === 5 || s === 10 || s === 13) chordOf(t, chord, 12, len * 0.9, 0.035, 'square', 2100);    // organ stabs, off the beat
      // The hook: the same eight notes every other pair of bars, and an answer to it in between.
      const hook = bar % 4 < 2 ? [0, null, 0, 3, null, 5, 3, null, 0, null, 0, 3, null, 7, 5, null] : [7, null, 7, 5, null, 3, null, 0, 3, null, 3, 5, null, 3, 0, null];
      if (hook[s] !== null) note(t, 69 + hook[s], len * 1.4, 0.075, 'square', 2600, 0.01);
      if (bar % 8 === 7 && s >= 8) burst(t, 0.05, 0.02 + (s - 8) * 0.012, 'highpass', 5000);                       // a rising hiss into the next round
    } },
  // Block FM: hard rap beats with nobody rapping over them, one song after another. Each is its own beat: its own
  // speed, key, drum pattern, bass line and tune. A song runs for 28 bars (a minute and a bit), then the next comes on.
  { name: 'Block FM', kind: 'hard rap beats', bars: 28, songs: [
    rapSong({ title: 'Crown Heavy', bpm: 90, swing: 0.14, chords: [[45, 'm'], [45, 'm'], [41, 'M'], [40, 'm']], kicks: [0, 7, 10], kickAlt: [14], bass: { 0: 0, 7: 0, 10: 0, 11: 12, 14: 7 },
      a: [0, N, N, 3, N, N, 7, N, 12, N, 10, N, 7, N, 3, N], b: [0, N, N, 3, N, N, 7, N, 8, N, 7, N, 3, N, N, N], lead: 'triangle', high: 12, hold: 2.6, loud: 0.085, cut: 1500, double: true, pad: 'sawtooth', scratch: true }),
    rapSong({ title: 'Cold Streets', bpm: 84, swing: 0.05, chords: [[42, 'm'], [42, 'm'], [38, 'M'], [40, 'M']], kicks: [0, 3, 10], kickAlt: [13], bass: { 0: 0, 3: 0, 10: 0, 13: 7 }, trap: true,
      a: [12, N, N, N, 10, N, 7, N, N, N, 3, N, 7, N, N, N], b: [12, N, N, N, 10, N, 7, N, N, N, 15, N, 12, N, 10, N], lead: 'sine', high: 24, hold: 4, loud: 0.08, cut: 0, attack: 0.004, pad: 'sawtooth' }),
    rapSong({ title: 'Throne Room', bpm: 96, swing: 0.1, chords: [[43, 'm'], [39, 'M'], [46, 'M'], [41, 'M']], kicks: [0, 6, 8, 11], bass: { 0: 0, 6: 0, 8: 12, 11: 0, 14: 7 }, stab: [0, 3, 6],
      a: [7, N, 7, N, 10, N, N, 12, N, N, 10, N, 7, N, N, N], b: [7, N, 7, N, 10, N, N, 12, N, N, 15, N, 14, N, 12, N], lead: 'sawtooth', high: 12, hold: 1.8, loud: 0.06, cut: 2200, attack: 0.02, scratch: true }),
    rapSong({ title: 'Midnight Ledger', bpm: 78, swing: 0.16, chords: [[40, 'm'], [40, 'm'], [45, 'm'], [47, 'M']], kicks: [0, 8, 11], kickAlt: [3], bass: { 0: 0, 8: 0, 11: 0, 14: 10 },
      a: [N, N, 12, N, N, N, 15, N, 14, N, N, N, 10, N, N, N], b: [N, N, 12, N, N, N, 15, N, 19, N, N, 17, N, N, 15, N], lead: 'sine', high: 24, hold: 5, loud: 0.07, cut: 0, attack: 0.03, pad: 'triangle' }),
    rapSong({ title: 'Bounce Back', bpm: 100, swing: 0.2, chords: [[48, 'm'], [44, 'M'], [46, 'M'], [43, 'm']], kicks: [0, 5, 8, 13], bass: { 0: 0, 3: 12, 5: 0, 8: 0, 11: 7, 13: 0 },
      a: [0, 3, N, 7, N, 3, 0, N, 0, 3, N, 7, N, 10, 7, N], b: [0, 3, N, 7, N, 3, 0, N, 12, N, 10, N, 7, N, 3, N], lead: 'square', high: 24, hold: 0.9, loud: 0.04, cut: 2600, scratch: true }),
    rapSong({ title: 'Sunday Organ', bpm: 88, swing: 0.22, chords: [[41, 'm'], [46, 'm'], [48, 'M'], [41, 'm']], kicks: [0, 7, 8], kickAlt: [15], bass: { 0: 0, 7: 7, 8: 0, 12: 3, 14: 5 }, stab: [2, 10],
      a: [0, N, 3, N, 7, N, N, 10, N, 7, N, 3, N, N, 0, N], b: [0, N, 3, N, 7, N, N, 10, N, 12, N, 10, N, 7, N, N], lead: 'square', high: 12, hold: 2.2, loud: 0.05, cut: 1300, attack: 0.015, double: true }),
    rapSong({ title: 'No Witnesses', bpm: 82, swing: 0.04, chords: [[44, 'm'], [44, 'm'], [43, 'M'], [39, 'M']], kicks: [0, 2, 10], kickAlt: [7, 13], bass: { 0: 0, 2: 0, 10: 0, 12: 12 }, trap: true,
      a: [0, N, N, 1, N, N, 0, N, N, N, 7, N, N, 8, N, N], b: [0, N, N, 1, N, N, 0, N, N, N, 12, N, 13, N, 12, N], lead: 'triangle', high: 24, hold: 3, loud: 0.09, cut: 1800, pad: 'sawtooth' }),
    rapSong({ title: 'Paper Route', bpm: 94, swing: 0.12, chords: [[45, 'm'], [48, 'M'], [43, 'M'], [40, 'm']], kicks: [0, 4, 7, 10], bass: { 0: 0, 4: 0, 7: 7, 10: 0, 13: 12 },
      a: [12, 10, N, 7, N, N, 3, N, 7, N, N, N, 3, N, 0, N], b: [12, 10, N, 7, N, N, 3, N, 7, N, 10, N, 12, N, 15, N], lead: 'triangle', high: 12, hold: 2, loud: 0.09, cut: 1900, double: true, stab: [8], scratch: true }),
  ] },
  // His own music: a song file of his own, kept on his own computer (public/mysongs/king.mp3). It is not part of the game.
  { name: 'My Songs', kind: 'your own music', file: 'mysongs/king.mp3', play() {} },
];
// The player for a song file.
let mine = null, mineMissing = false;
function ownSong(file, volume) {
  if (!mine && volume > 0) {
    mine = new Audio(import.meta.env.BASE_URL + file);
    mine.loop = true;
    mine.addEventListener('error', () => { mineMissing = true; });
  }
  if (!mine) return;
  mine.volume = Math.min(1, volume * 1.5);
  if (volume > 0 && mine.paused && !mineMissing) mine.play().catch(() => {});
  else if (volume <= 0 && !mine.paused) mine.pause();
}

// --- The radios standing on the beaches ------------------------------------------------
const beachRadios = [];
export function createRadios(scene, spots) { // spots: [{ x, y, z, facing, station }]
  const body = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5 }), steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.3, metalness: 0.7 });
  const mesh = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.9 });
  for (const spot of spots) {
    if (spot.club) { beachRadios.push({ ...spot, group: new THREE.Group() }); continue; } // (the club's speakers are part of its building)
    const radio = new THREE.Group();
    const add = (geometry, material, x, y, z) => { const part = new THREE.Mesh(geometry, material); part.position.set(x, y, z); part.castShadow = true; radio.add(part); return part; };
    add(new THREE.BoxGeometry(0.62, 0.3, 0.17), body, 0, 0.15, 0);
    for (const side of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 20), steel, side * 0.19, 0.14, 0.085).rotation.x = Math.PI / 2;   // a speaker each side
      add(new THREE.CylinderGeometry(0.085, 0.085, 0.024, 20), mesh, side * 0.19, 0.14, 0.087).rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.02, 0.1, 0.02), steel, side * 0.24, 0.35, 0);                                             // the handle
    }
    add(new THREE.BoxGeometry(0.5, 0.02, 0.02), steel, 0, 0.4, 0);
    add(new THREE.BoxGeometry(0.14, 0.07, 0.01), steel, 0, 0.21, 0.087);                                                    // the tape door
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 6), steel, 0.27, 0.5, -0.05).rotation.z = -0.35;                     // the aerial
    radio.position.set(spot.x, spot.y, spot.z);
    radio.rotation.y = spot.facing || 0;
    scene.add(radio);
    beachRadios.push({ ...spot, group: radio });
  }
}

// --- Playing ------------------------------------------------------------------------------
const REACH = 45; // how far away a beach radio can be heard, in metres
let footStation = STATIONS.findIndex((one) => one.name === 'Block FM'); // what is in his earphones when he is out walking: rap, unless he changes it
let carStation = 0, playing = -1, step = 0, bar = 0, nextTime = 0;
// If he has put a song of his own in the folder, every car starts on it.
fetch(import.meta.env.BASE_URL + STATIONS[STATIONS.length - 1].file, { method: 'HEAD' }).then((reply) => { if (reply.ok && /audio|octet/.test(reply.headers.get('content-type') || '')) carStation = STATIONS.length - 1; else mineMissing = true; }).catch(() => { mineMissing = true; });
export const stationName = () => (carStation < 0 ? 'Radio off' : `${STATIONS[carStation].name} · ${STATIONS[carStation].file && mineMissing ? 'no song yet: put king.mp3 in the mysongs folder' : STATIONS[carStation].kind}`);
export function nextStation(onFoot = false) { // the car radio (or, out walking, his earphones): round the stations, then off
  if (onFoot) { footStation = footStation + 1 >= STATIONS.length ? -1 : footStation + 1; return footStation < 0 ? 'Radio off' : `${STATIONS[footStation].name} · ${STATIONS[footStation].kind}`; }
  carStation = carStation + 1 >= STATIONS.length ? -1 : carStation + 1;
  return stationName();
}
let songNow = '';
export const nowPlaying = () => (playing >= 0 && STATIONS[playing].songs ? songNow : ''); // the name of the song that is on, on a station that has songs
export const radioState = () => `${playing < 0 ? 'off' : STATIONS[playing].name} step ${bar}:${step}`;

// state: { inCar, position }
export function updateRadio(dt, state) {
  if (!plug()) return;
  const { ctx } = out;
  let station = -1, volume = 0, high = 30, low = 9000;
  if (state.inCar) { station = carStation; volume = 0.5; }
  else if (state.earphones && footStation >= 0) { station = footStation; volume = 0.42; }       // his earphones, out walking
  else for (const radio of beachRadios) { // the nearest one in earshot: thin and tinny, out of a small speaker
    const far = Math.hypot(radio.x - state.position.x, radio.z - state.position.z);
    if (radio.club) { // a club: loud and full inside; from the street, just the thud of the bass through the walls
      const inside = far < 15 && Math.abs(state.position.y - radio.y) < 3, heard = inside ? 0.8 : far < 42 ? 0.4 * (1 - far / 42) : 0;
      if (heard > volume) { station = radio.station; volume = heard; high = 30; low = inside ? 9000 : 520; }
      continue;
    }
    const loud = far < REACH ? 0.55 * (1 - far / REACH) ** 2 : 0;
    if (loud > volume) { station = radio.station; volume = loud; high = 320; low = 3400; }
  }
  if (station < 0) volume = 0;
  const file = station >= 0 ? STATIONS[station].file : null;
  ownSong(file || STATIONS[STATIONS.length - 1].file, file ? volume : 0);                      // a song of his own plays by itself, in place of the band
  if (file) volume = 0;
  bus.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.12);
  bus.high.frequency.setTargetAtTime(high, ctx.currentTime, 0.1);
  bus.low.frequency.setTargetAtTime(low, ctx.currentTime, 0.1);
  for (const radio of beachRadios) radio.group.scale.y = 1 + (playing === radio.station && !state.inCar && !state.earphones && step % 4 === 0 ? 0.03 : 0); // it thumps with the beat
  if (station !== playing) { playing = station; step = 0; bar = station >= 0 && STATIONS[station].songs ? Math.floor(Math.random() * STATIONS[station].songs.length) * STATIONS[station].bars : 0; nextTime = ctx.currentTime + 0.08; } // (a station with songs comes on at the start of one of them)
  if (playing < 0) return;
  const band = STATIONS[playing], tune = band.songs ? band.songs[Math.floor(bar / band.bars) % band.songs.length] : band, length = 60 / tune.bpm / 4;
  songNow = band.songs ? tune.title : '';
  if (nextTime < ctx.currentTime - 0.3) nextTime = ctx.currentTime + 0.05; // (the game was paused: pick the beat up again)
  while (nextTime < ctx.currentTime + 0.25) {
    const chord = tune.chords[bar % tune.chords.length], next = tune.chords[(bar + 1) % tune.chords.length];
    try { tune.play(nextTime + (step % 2 ? tune.swing * length : 0), step, bar, chord, next, length); } catch { /* never let the music break the game */ }
    nextTime += length;
    if (++step >= 16) { step = 0; bar++; }
  }
}
