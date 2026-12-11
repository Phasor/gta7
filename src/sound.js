// Sound effects, all made in code (no sound files): short tones and bursts of
// filtered noise. Browsers only allow sound after the first click or key press,
// so nothing plays until then.
// (The gunshot, the slap and punch, and the engines are made in their own files.)
let ctx = null, master = null, noiseBuffer = null;
// Overall loudness. Filtered hiss loses most of its strength, so it needs a much bigger boost than pure notes.
const TONE_BOOST = 3, NOISE_BOOST = 9;

function wake() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 1;
      const limiter = ctx.createDynamicsCompressor(); // stops loud moments from distorting
      master.connect(limiter).connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); // one second of hiss
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null; // no sound available: the game carries on silently
  }
}
// ?soundtest: start the sound straight away and report how loud the output is, for checking it works.
if (new URLSearchParams(location.search).has('soundtest')) {
  wake();
  const meter = ctx.createAnalyser();
  master.connect(meter);
  const samples = new Float32Array(meter.fftSize);
  let peak = 0;
  setInterval(() => { meter.getFloatTimeDomainData(samples); for (const s of samples) peak = Math.max(peak, Math.abs(s)); }, 30);
  setInterval(() => { console.log(`SOUNDTEST state=${ctx.state} peak=${peak.toFixed(3)}`); peak = 0; }, 2000);
}
{ // ?play=parrot,dove plays those sounds over and over, for checking them
  const names = (new URLSearchParams(location.search).get('play') || '').split(',').filter(Boolean);
  let turn = 0;
  if (names.length) setInterval(() => { wake(); if (ctx?.state === 'running') { const name = names[turn++ % names.length]; console.log('PLAY ' + name + (SOUNDS[name] ? '' : ' (no such sound)')); sfx(name); } }, 2000);
}
window.addEventListener('pointerdown', wake);
window.addEventListener('keydown', wake);

// A note: starts at `freq`, optionally slides to `to`, and fades out over `length` seconds.
function tone(freq, length, { type = 'sine', volume = 0.2, to = null, delay = 0, attack = 0.005 } = {}) {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume * TONE_BOOST, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.03);
}

// A burst of hiss pushed through a filter: thumps, whooshes, crunches and splashes.
function noise(length, { filter = 'lowpass', freq = 1000, to = null, q = 0.7, volume = 0.2, delay = 0, attack = 0.004 } = {}) {
  const t = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.frequency.setValueAtTime(freq, t);
  if (to) shape.frequency.exponentialRampToValueAtTime(to, t + length);
  shape.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume * NOISE_BOOST, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(shape).connect(gain).connect(master);
  source.start(t, Math.random() * 0.9);
  source.stop(t + length + 0.03);
}

const SOUNDS = {
  step: () => { noise(0.1, { freq: 520 + Math.random() * 260, volume: 0.34 }); tone(95, 0.07, { to: 60, volume: 0.1 }); },                       // a footstep on a hard floor
  softStep: () => { noise(0.13, { filter: 'bandpass', freq: 1300 + Math.random() * 600, q: 0.5, volume: 0.2 }); noise(0.08, { freq: 260, volume: 0.12 }); }, // ...and on grass
  jump: () => noise(0.16, { filter: 'bandpass', freq: 500, to: 1500, volume: 0.1 }),
  land: () => { noise(0.14, { freq: 260, volume: 0.3 }); tone(90, 0.12, { to: 50, volume: 0.25 }); },
  whoosh: () => noise(0.14, { filter: 'bandpass', freq: 900, to: 2600, q: 1.2, volume: 0.13 }),     // a punch cutting the air
  door: () => noise(0.5, { filter: 'bandpass', freq: 700, to: 1700, q: 0.8, volume: 0.09, attack: 0.15 }), // a sliding door
  shot: () => { noise(0.22, { freq: 3800, to: 500, volume: 0.22 }); tone(150, 0.2, { to: 45, volume: 0.28 }); }, // someone else's gun
  click: () => tone(1500, 0.04, { type: 'square', volume: 0.06 }),
  coin: () => { tone(1320, 0.12, { volume: 0.16 }); tone(1980, 0.3, { volume: 0.16, delay: 0.08 }); },
  buy: () => {                                                                                       // an old cash register
    noise(0.05, { filter: 'highpass', freq: 3000, volume: 0.12 });
    tone(1760, 0.5, { volume: 0.14, delay: 0.06 });
    tone(2640, 0.5, { volume: 0.1, delay: 0.06 });
  },
  pickup: () => tone(520, 0.12, { to: 900, volume: 0.15 }),
  error: () => { tone(160, 0.16, { type: 'square', volume: 0.08 }); tone(120, 0.2, { type: 'square', volume: 0.08, delay: 0.14 }); },
  lighter: () => { tone(2600, 0.03, { type: 'square', volume: 0.07 }); noise(0.45, { filter: 'bandpass', freq: 2200, q: 0.4, volume: 0.05, delay: 0.05, attack: 0.05 }); },
  // Dogs: a big deep woof, a guard dog's harder bark, a little dog's yap, and a yelp of pain.
  woof: () => { for (const at of [0, 0.19]) { tone(300, 0.15, { type: 'sawtooth', to: 150, volume: 0.2, delay: at }); noise(0.13, { filter: 'bandpass', freq: 750, q: 1.2, volume: 0.13, delay: at }); } },
  bark: () => { tone(260, 0.13, { type: 'sawtooth', to: 120, volume: 0.26 }); noise(0.12, { filter: 'bandpass', freq: 1000, q: 1, volume: 0.2 }); },
  yap: () => { for (const at of [0, 0.14]) { tone(640, 0.09, { type: 'sawtooth', to: 380, volume: 0.15, delay: at }); noise(0.07, { filter: 'bandpass', freq: 1700, q: 1.5, volume: 0.08, delay: at }); } },
  yelp: () => { tone(900, 0.12, { to: 1500, volume: 0.16 }); tone(1500, 0.22, { to: 650, volume: 0.14, delay: 0.11 }); },
  gust: () => noise(1.6, { filter: 'bandpass', freq: 260, to: 620, q: 0.5, volume: 0.13, attack: 0.6 }),
  thunder: () => { noise(2.2, { freq: 160, to: 60, volume: 0.6, attack: 0.03 }); tone(55, 1.6, { type: 'sawtooth', to: 30, volume: 0.25, attack: 0.03 }); },
  spray: () => noise(0.7, { filter: 'highpass', freq: 4200, volume: 0.1, attack: 0.03 }),
  retch: () => { noise(0.5, { freq: 300, to: 120, volume: 0.3, attack: 0.08 }); tone(140, 0.45, { type: 'sawtooth', to: 70, volume: 0.12, attack: 0.08 }); },
  mosquito: () => { tone(640, 0.22, { type: 'sawtooth', to: 720, volume: 0.03, attack: 0.05 }); tone(1400, 0.03, { type: 'square', volume: 0.03, delay: 0.24 }); },
  boom: () => { tone(70, 0.5, { type: 'sine', to: 28, volume: 0.55 }); noise(0.55, { freq: 900, to: 90, volume: 0.5 }); noise(0.3, { filter: 'bandpass', freq: 2600, q: 1.5, volume: 0.22, delay: 0.02 }); for (let i = 0; i < 5; i++) tone(1800 + Math.random() * 2600, 0.07, { volume: 0.03, delay: 0.12 + i * 0.07 }); }, // a car hitting something hard: the thud, the crunch of metal, and bits tinkling down
  bump: () => { tone(85, 0.12, { to: 50, volume: 0.16 }); noise(0.1, { freq: 420, volume: 0.14 }); },                                             // running into a wall
  carDoor: () => { tone(130, 0.11, { to: 58, volume: 0.3 }); noise(0.07, { freq: 900, volume: 0.3 }); tone(1900, 0.03, { type: 'square', volume: 0.025, delay: 0.015 }); }, // a car door shutting: a solid clunk, and the latch
  thud: () => { tone(95, 0.16, { to: 50, volume: 0.3 }); noise(0.14, { freq: 500, volume: 0.25 }); },
  skid: () => noise(0.35, { filter: 'bandpass', freq: 1500 + Math.random() * 500, q: 7, volume: 0.07, attack: 0.04 }),
  bell: () => { for (let ring = 0; ring < 14; ring++) { tone(1900, 0.09, { type: 'square', volume: 0.05, delay: ring * 0.11 }); tone(2850, 0.09, { volume: 0.04, delay: ring * 0.11 }); } }, // the prison bell: a long, hard electric ring
  horn: () => { tone(415, 0.42, { type: 'square', volume: 0.07 }); tone(523, 0.42, { type: 'square', volume: 0.06 }); },
  crash: () => { noise(0.4, { freq: 1800, to: 200, volume: 0.4 }); tone(110, 0.3, { type: 'sawtooth', to: 45, volume: 0.3 }); noise(0.25, { filter: 'highpass', freq: 3500, volume: 0.12, delay: 0.05 }); },
  snip: () => { tone(3200, 0.03, { type: 'square', volume: 0.05 }); tone(2400, 0.03, { type: 'square', volume: 0.05, delay: 0.07 }); },
  wrench: () => { for (let i = 0; i < 5; i++) noise(0.05, { filter: 'bandpass', freq: 2600, q: 4, volume: 0.14, delay: i * 0.13 }); },
  megaphone: () => { for (const [at, pitch] of [[0, 620], [0.16, 830]]) tone(pitch, 0.14, { type: 'square', volume: 0.1, delay: at }); noise(0.5, { filter: 'bandpass', freq: 1500, q: 2.5, volume: 0.06, delay: 0.3 }); },
  choke: () => { noise(0.32, { filter: 'bandpass', freq: 420 + Math.random() * 200, q: 3, volume: 0.1, attack: 0.05 }); tone(150, 0.3, { type: 'sawtooth', to: 95, volume: 0.05, attack: 0.05 }); }, // a strangled gasp
  cap: () => { noise(0.05, { filter: 'highpass', freq: 2500, volume: 0.2 }); tone(700, 0.09, { to: 1800, volume: 0.12 }); tone(2400, 0.05, { type: 'square', volume: 0.04, delay: 0.45 }); }, // a bottle cap coming off, then landing
  drink: () => { for (let gulp = 0; gulp < 3; gulp++) tone(300, 0.11, { to: 150, volume: 0.16, delay: gulp * 0.24 }); },
  eat: () => { for (let bite = 0; bite < 4; bite++) noise(0.07, { filter: 'bandpass', freq: 2400 + Math.random() * 1200, q: 1.5, volume: 0.14, delay: bite * 0.17 }); },
  splash: () => { noise(0.5, { filter: 'bandpass', freq: 1800, to: 500, q: 0.6, volume: 0.22 }); noise(0.25, { freq: 300, volume: 0.15 }); },
  swim: () => noise(0.3, { filter: 'bandpass', freq: 1300, to: 600, q: 0.6, volume: 0.09, attack: 0.05 }),
  sleep: () => [660, 550, 440, 330].forEach((note, i) => tone(note, 0.7, { volume: 0.1, delay: i * 0.22, attack: 0.05 })),
  levelup: () => [523, 659, 784, 1047].forEach((note, i) => tone(note, 0.28, { type: 'triangle', volume: 0.16, delay: i * 0.09 })),
  cell: () => {                                                                                      // a barred door slamming shut
    noise(0.18, { freq: 900, volume: 0.35 });
    for (const pitch of [212, 389, 517, 761]) tone(pitch, 1.1, { type: 'triangle', volume: 0.07 });
  },
  growl: () => {                                                                                     // an alligator
    noise(0.9, { freq: 220, volume: 0.35, attack: 0.08 });
    tone(62, 0.9, { type: 'sawtooth', to: 40, volume: 0.22, attack: 0.08 });
    noise(0.5, { filter: 'bandpass', freq: 1500, to: 500, volume: 0.2 });                            // and the splash as it surfaces
  },
  bird: () => {
    const pitch = 2200 + Math.random() * 1600, notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i++) tone(pitch * (1 + Math.random() * 0.2), 0.09, { to: pitch * (0.8 + Math.random() * 0.5), volume: 0.025, delay: i * 0.13 });
  },
  // The jungle. By day: parrots, a songbird, doves and cicadas. By night: tree frogs and an owl.
  parrot: () => { const calls = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < calls; i++) tone(1500 + Math.random() * 300, 0.16, { type: 'sawtooth', to: 950, volume: 0.03, delay: i * 0.24 }); },
  songbird: () => {
    const scale = [1568, 1760, 1976, 2349, 2637, 3136], notes = 4 + Math.floor(Math.random() * 4);
    let at = 0;
    for (let i = 0; i < notes; i++) { const pitch = scale[Math.floor(Math.random() * scale.length)], long = Math.random() < 0.3 ? 0.22 : 0.1; tone(pitch, long, { to: pitch * (Math.random() < 0.5 ? 1.12 : 0.92), volume: 0.03, delay: at, attack: 0.02 }); at += long + 0.05; }
  },
  dove: () => { for (const [at, pitch, long] of [[0, 430, 0.22], [0.3, 520, 0.42], [0.82, 430, 0.26], [1.15, 430, 0.26]]) tone(pitch, long, { to: pitch * 0.93, volume: 0.05, delay: at, attack: 0.06 }); },
  cicada: () => { for (let i = 0; i < 14; i++) noise(0.05, { filter: 'bandpass', freq: 5200, q: 9, volume: 0.012 * Math.sin((i + 1) / 15 * Math.PI), delay: i * 0.06 }); },
  hummer: () => { tone(160, 0.7, { type: 'sawtooth', to: 190, volume: 0.012, attack: 0.2 }); for (let i = 0; i < 3; i++) tone(3800, 0.04, { to: 4400, volume: 0.015, delay: 0.15 + i * 0.12 }); }, // a hummingbird goes by
  frog: () => { const pitch = 1250 + Math.random() * 250; for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) { tone(pitch, 0.07, { volume: 0.03, delay: i * 0.5 }); tone(pitch * 1.6, 0.16, { to: pitch * 1.75, volume: 0.035, delay: i * 0.5 + 0.1, attack: 0.02 }); } }, // "ko-KEE"
  owl: () => { for (const [at, long] of [[0, 0.16], [0.26, 0.16], [0.52, 0.5]]) tone(340, long, { to: 310, volume: 0.06, delay: at, attack: 0.05 }); },
  glass: () => { noise(0.08, { filter: 'highpass', freq: 3000, volume: 0.3 }); for (let i = 0; i < 7; i++) tone(2600 + Math.random() * 3200, 0.06 + Math.random() * 0.08, { volume: 0.03, delay: 0.03 + i * 0.045 + Math.random() * 0.03 }); noise(0.5, { filter: 'highpass', freq: 5000, volume: 0.05, delay: 0.1 }); }, // a pane going, and the pieces tinkling down
  cricket: () => { for (let i = 0; i < 3; i++) tone(4300, 0.035, { volume: 0.012, delay: i * 0.055 }); },
};

// For the radio: the sound output, once it is running.
export const audioOut = () => (ctx && ctx.state === 'running' ? { ctx, master } : null);

// Play a sound effect by name.
export function sfx(name) {
  if (!ctx || ctx.state !== 'running') return;
  try { SOUNDS[name]?.(); } catch { /* never let a sound break the game */ }
}

// --- Sounds that follow what is going on ---------------------------------------------

let last = null, travelled = 0, swum = 0, wasOnGround = true, wasWading = false;
let doorsBefore = [], birdTimer = 2, cricketTimer = 0, siren = false, jungleTimer = 1, sirenTimer = 0, talkTimer = 2, passers = null;

// A police siren: wee-ooo, wee-ooo. Loud when they first come after him; faint when it is streets away.
function wail(count, volume) {
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + 0.05, WAIL = 1.5;
  osc.type = 'triangle';
  for (let n = 0; n < count; n++) {
    osc.frequency.setValueAtTime(600, t + n * WAIL);
    osc.frequency.linearRampToValueAtTime(1020, t + n * WAIL + 0.45);   // wee
    osc.frequency.linearRampToValueAtTime(560, t + n * WAIL + WAIL);    // ooo
  }
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.3);
  gain.gain.setValueAtTime(volume, t + count * WAIL - 0.4);
  gain.gain.linearRampToValueAtTime(0.0001, t + count * WAIL);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + count * WAIL + 0.05);
}
// Somebody talking close by: not words you can make out, just the rise and fall of a voice (deeper for a man).
function mumble(high, volume) {
  const t = ctx.currentTime + 0.02, voice = ctx.createOscillator(), mouth = ctx.createBiquadFilter(), gain = ctx.createGain();
  const pitch = (high ? 195 : 108) * (0.85 + Math.random() * 0.35), words = 3 + ((Math.random() * 5) | 0);
  voice.type = 'sawtooth'; mouth.type = 'bandpass'; mouth.Q.value = 2.2;
  let at = t;
  for (let i = 0; i < words; i++) {
    const long = 0.09 + Math.random() * 0.13;
    voice.frequency.setValueAtTime(pitch * (0.9 + Math.random() * 0.3), at);
    voice.frequency.linearRampToValueAtTime(pitch * (0.85 + Math.random() * 0.25), at + long);
    mouth.frequency.setValueAtTime(380 + Math.random() * 900, at);
    mouth.frequency.linearRampToValueAtTime(380 + Math.random() * 900, at + long);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume * TONE_BOOST, at + 0.03);
    gain.gain.linearRampToValueAtTime(0.0001, at + long);
    at += long + (Math.random() < 0.25 ? 0.16 : 0.03);
  }
  voice.connect(mouth).connect(gain).connect(master);
  voice.start(t);
  voice.stop(at + 0.05);
}
// Other people's cars: each one near him is heard, its engine rising as it comes and falling away as it goes
// past, with the hiss of its tyres on the road. (The three nearest: more than that is just the city's rumble.)
function passing(state) {
  if (!passers) passers = [0, 1, 2].map(() => {
    const osc = ctx.createOscillator(), muffle = ctx.createBiquadFilter(), level = ctx.createGain(), hiss = ctx.createBufferSource(), band = ctx.createBiquadFilter(), tyres = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 60; muffle.type = 'lowpass'; muffle.frequency.value = 380; level.gain.value = 0;
    osc.connect(muffle).connect(level).connect(master); osc.start();
    hiss.buffer = noiseBuffer; hiss.loop = true; band.type = 'bandpass'; band.frequency.value = 1100; band.Q.value = 0.6; tyres.gain.value = 0;
    hiss.connect(band).connect(tyres).connect(master); hiss.start();
    return { osc, level, tyres };
  });
  const t = ctx.currentTime, damp = state.underwater ? 0 : state.indoors ? 0.25 : state.inCar ? 0.45 : 1;
  passers.forEach((one, i) => {
    const car = state.cars?.[i], close = car ? Math.max(0, 1 - car.d / 48) ** 2 : 0;
    if (car) one.osc.frequency.setTargetAtTime((58 + car.speed * 5) * (1 + Math.max(-25, Math.min(25, car.closing)) * 0.006), t, 0.12);
    one.level.gain.setTargetAtTime(close * 0.1 * damp, t, 0.15);
    one.tyres.gain.setTargetAtTime(close * Math.min(1, (car?.speed || 0) / 12) * 0.05 * damp, t, 0.15);
  });
}

// state: { position, onFoot, onGround, swimming, wading, indoors, night, wanted, doors: [how open each door is, 0 to 1] }
export function updateSound(dt, state) {
  if (!ctx || ctx.state !== 'running') return;
  const p = state.position;

  // Footsteps, jumping and landing, and splashing about in the lake.
  const moved = last ? Math.hypot(p.x - last.x, p.z - last.z) : 0;
  last = { x: p.x, z: p.z };
  if (state.onFoot && moved < 2) { // (a bigger jump than that is a teleport, not a step)
    if (state.swimming) {
      swum += moved;
      if (swum > 1.5) { swum = 0; sfx('swim'); }
    } else if (state.onGround) {
      travelled += moved;
      if (travelled > 0.85) { travelled = 0; if (state.wading) sfx('swim'); } // (no footsteps on dry land: only the splash of wading)
    }
    if (wasOnGround && !state.onGround) sfx('jump');
    if (!wasOnGround && state.onGround) sfx('land');
    if (state.wading && !wasWading) sfx('splash');
  }
  wasOnGround = state.onGround;
  wasWading = state.wading;

  // A whoosh whenever a door near him slides open or shut.
  state.doors.forEach((open, i) => {
    const before = doorsBefore[i] ?? open;
    if ((before < 0.5) !== (open < 0.5)) sfx('door');
  });
  doorsBefore = state.doors.slice();

  // Outdoors: birdsong by day and crickets at night.
  if (!state.indoors) {
    birdTimer -= dt;
    cricketTimer -= dt;
    if (!state.night && birdTimer <= 0) { birdTimer = 1.5 + Math.random() * 5; sfx('bird'); }
    if (state.night && cricketTimer <= 0) { cricketTimer = 0.45 + Math.random() * 0.25; sfx('cricket'); }
    // In the jungle there is always something calling.
    if (state.jungle && (jungleTimer -= dt) <= 0) {
      jungleTimer = 0.7 + Math.random() * 2.2;
      const calls = state.night ? ['frog', 'frog', 'frog', 'owl'] : ['songbird', 'songbird', 'parrot', 'dove', 'cicada', 'cicada', 'hummer', 'bird'];
      sfx(calls[Math.floor(Math.random() * calls.length)]);
    }
  }

  // The police siren: when they first come after him it wails twice (wee-ooo, wee-ooo) and then stops.
  // ...and for as long as they are after him, more of them can be heard coming, further off.
  if (state.wanted && !siren) { siren = true; sirenTimer = 7 + Math.random() * 4; wail(2, 0.15); }
  else if (state.wanted && (sirenTimer -= dt) <= 0) { sirenTimer = 8 + Math.random() * 6; wail(2, state.indoors ? 0.015 : 0.04); }
  else if (!state.wanted) siren = false;
  try {
    passing(state);
    // People near him talk among themselves as he goes by.
    if (state.talkers?.length && !state.underwater && (talkTimer -= dt) <= 0) {
      talkTimer = 1.6 + Math.random() * 3.6;
      const one = state.talkers[(Math.random() * state.talkers.length) | 0];
      mumble(one.high, 0.04 * Math.max(0.15, 1 - one.d / 9) * (state.inCar ? 0.4 : 1));
    }
  } catch { /* never let a sound break the game */ }
  try { ambience(dt, state); } catch { /* never let a sound break the game */ }
}

// --- The sound of the place itself ---------------------------------------------------
// Always there underneath everything else, and never the same from one street to the next: the low rumble of a
// city and the wash of its traffic, surf breaking on a beach, wind in the palms, the murmur of people close by,
// and the shimmer of insects out in the country at night. Indoors it all comes through the walls, muffled.
// Now and then something far off: a car horn, a dog, a gull.
let amb = null, farTimer = 5;
function ambience(dt, state) {
  if (!amb) {
    const out = ctx.createGain(), muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass'; muffle.frequency.value = 18000;
    out.gain.value = 0;
    out.connect(muffle).connect(master);
    const layer = (type, freq, q) => {
      const hiss = ctx.createBufferSource(), shape = ctx.createBiquadFilter(), level = ctx.createGain();
      hiss.buffer = noiseBuffer; hiss.loop = true; hiss.playbackRate.value = 0.7 + Math.random() * 0.5;   // (each at its own speed, so they never line up)
      shape.type = type; shape.frequency.value = freq; shape.Q.value = q;
      level.gain.value = 0;
      hiss.connect(shape).connect(level).connect(out);
      hiss.start();
      return level.gain;
    };
    amb = { out, muffle, rumble: layer('lowpass', 130, 0.7), traffic: layer('bandpass', 620, 0.4), surf: layer('lowpass', 950, 0.5), foam: layer('highpass', 3200, 0.5),
      wind: layer('bandpass', 1500, 0.5), crowd: layer('bandpass', 430, 1.1), insects: layer('bandpass', 5200, 7) };
  }
  const t = ctx.currentTime, set = (param, value, ease = 0.5) => param.setTargetAtTime(Math.max(0, value), t, ease);
  const outdoors = state.indoors ? 0 : 1, city = state.city || 0, coast = state.coast || 0, quiet = state.night ? 0.55 : 1;
  set(amb.out.gain, state.underwater ? 0.02 : state.indoors ? 0.14 : state.inCar ? 0.26 : 0.45); // (kept low: it should be noticed only if it stopped)
  set(amb.muffle.frequency, state.underwater ? 300 : state.indoors ? 700 : state.inCar ? 2600 : 18000);
  set(amb.rumble, city * 0.85 * quiet);
  set(amb.traffic, city * quiet * (0.075 + 0.03 * Math.sin(t * 0.23) + 0.02 * Math.sin(t * 0.61)));
  const wave = (0.5 + 0.5 * Math.sin(t * 0.75 + Math.sin(t * 0.21))) ** 2;                                // each wave swells, breaks and drains away
  set(amb.surf, coast * coast * (0.06 + 0.2 * wave), 0.25);
  set(amb.foam, coast * coast * 0.03 * wave ** 3, 0.25);
  set(amb.wind, (0.02 + 0.13 * Math.min(1, state.breeze || 0)) * (0.65 + 0.35 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1)));
  set(amb.crowd, (state.crowd || 0) * 0.17 * (0.8 + 0.2 * Math.sin(t * 2.3) * Math.sin(t * 0.9)), 0.3);
  set(amb.insects, state.night && city < 0.5 ? 0.03 * (0.7 + 0.3 * Math.sin(t * 19)) : 0);
  if ((farTimer -= dt) <= 0 && outdoors && !state.underwater) {
    farTimer = 6 + Math.random() * 13;
    const pick = Math.random();
    if (coast > 0.4 && !state.night && pick < 0.5) { for (let cry = 0; cry < 3; cry++) tone(1500 + Math.random() * 300, 0.22, { to: 950, volume: 0.012, delay: cry * 0.3, attack: 0.03 }); }       // gulls
    else if (city > 0.5 && pick < 0.6) { tone(392, 0.45, { type: 'square', volume: 0.005 }); tone(494, 0.45, { type: 'square', volume: 0.004 }); }                                              // a horn, streets away
    else if (city > 0.5 && pick > 0.84) wail(2, 0.009);                                                                                                                                    // a siren, a long way off
    else if (city > 0.2) { for (let bark = 0; bark < 2 + ((Math.random() * 2) | 0); bark++) noise(0.09, { filter: 'bandpass', freq: 650, q: 2, volume: 0.012, delay: bark * 0.28 }); }          // a dog somewhere
  }
}
