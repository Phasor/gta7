import * as THREE from 'three';
import { createPlayer, updatePlayer, crouchDrop, knockDown, sitPlayer, SIT_DROP, HIP_HEIGHT } from './player.js';
import { PALETTE, createSky, createComposer, createEnvironment } from './look.js';
import { createGrass, updateGrass, daylight, clearings } from './grass.js';
import { addDirt } from './terrain.js';
import { createHouse, updateHouse, toggleFridge, nearFridge, swayPalms, nearPalm } from './house.js';
import { createIguanas, updateIguanas, findIguanaHit, killIguana, collectIguana } from './iguana.js';
import { createStore, updateStore } from './store.js';
import { createBeerShop, updateBeerShop } from './beershop.js';
import { createRoad } from './road.js';
import { createGasStation, updateGasStation } from './gasstation.js';
import { createNeighbourhood } from './neighbourhood.js';
import { createGunShop, updateGunShop } from './gunshop.js';
import { createCity, updateCity, WHEEL, REDS } from './city.js';
import { sfx, updateSound } from './sound.js';
import { createRadios, updateRadio, nextStation, stationName, radioState, nowPlaying } from './radio.js';
import { createSea, updateSea, shelterIslands, addJetSki, updateJetSkis, jetSkiNear, seaLanding, fishingBoatNear, castOff, leaveFishingBoat, updateFishingBoat, climbAboardSpot, onBoat } from './sea.js';
import { createTurfs, updateTurfs } from './gangs.js';
import { makeFish, rollCatch, createFishStall, SHOW_LENGTH } from './fishing.js';
import { createPoliceStation, updatePoliceStation, makePatrolCar } from './policestation.js';
import { createMiamiPD } from './miamipd.js';
import { createBoxingRing, FIGHTERS } from './boxing.js';
import { createGym, updateGym, stationNear, TRAINING } from './gym.js';
import { createLake, updateLake, boatNear, landingSpot, SEAT } from './lake.js';
import { createAlligators, updateAlligators } from './alligator.js';
import { createTruck, updateTruck, setEngine } from './truck.js';
import { createCars, buildCar, seatPeople, clearPeople } from './cars.js';
import { createCourt, updateCourt } from './basketball.js';
import { createSeaLife, updateSeaLife } from './sealife.js';
import { createBank, setVaultDoor, VAULT_PEOPLE, portrait } from './bank.js';
import { createDogs, updateDogs, findDogHit, dogNear, hurtDog, patDog } from './dogs.js';
import { createTraffic, updateTraffic, createIslandTraffic, updateIslandTraffic, stopAhead, ranRed } from './traffic.js';
import { createMap, updateMap, toggleMap } from './map.js';
import { createAirport, updateAirport, updatePlane, resetPlane, onJamaica } from './airport.js';
import { createCuba } from './cuba.js';
import { createBahamas, onBahamas } from './bahamas.js';
import { createPrison, updatePrison, PRISON_PLAN } from './prison.js';
import { createArcade, createArcadeGames } from './arcade.js';
import { createSkatePark, buildBoard } from './skate.js';
import { createArmyBase, FORT } from './army.js';
import { createLab } from './lab.js';
import { createClothesShop, OUTFITS, ACCESSORIES, dyeSuit, makeAccessory } from './clothes.js';
import { createBurgerBar } from './burger.js';
import { buildSolids, pushOutSolids, pushOutPerson, pushOutCar, showSolids, solids } from './solid.js';
import { planBatches, buildBatches, watchBatches, batchCount, makePlaces, updatePlaces, placesAwake, updateCells, cellsAwake } from './batch.js';
import { createFootball, updateFootball } from './football.js';
import { createTornado, updateTornado, wreck, updateWreck } from './tornado.js';
import { createMechanic, createBarber, HAIRCUTS, makeHair, makeHat, makeUshanka } from './brewst.js';
import { smoothBlocks } from './smooth.js';
import { rayToObstacle, ceilingAt, roomLimit, waterDepthAt, seaBedAt, terrainAt, floorAt, wind, sea as seaNow, swellAt, pushOut } from './world.js';
import { createGun, updateGun, fireGun, createDisplayGun, setWeapon, emitSmoke, emitBloodMist, emitSteam } from './gun.js';
import { createNpcs, updateNpcs, findNpcHit, hitNpc, provokeNpc, playStrike, findGrab, neckSpot, strangle, CHOKE_TIME, floorNpc, reviveNpc, speeches, speak, findListener, replyTo, armNpc, pickMugger, dismissNpc, debug as npcDebug, arrestNpc, scareNpc, stepOut, reactNpc, guardNpc, dodgeNpc, alarmNpcs, noiseAt, bloodyFace, stabMark, woundNpc } from './npc.js';

const MAP_SIZE = 2800;    // playable area, metres along each side (big enough to reach the city)
const GROUND_SIZE = 3200; // the grass carries on past the edge so the horizon looks endless

// --- Renderer ---------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: false }); // the composer smooths edges instead
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // (this kind lets the edge of a shadow be blurred: see sun.shadow.radius)
document.body.appendChild(renderer.domElement);

// --- Scene ------------------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(PALETTE.skyHorizon, 260, 1500); // distance fades into the horizon haze, but the city skyline still shows

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
scene.add(camera); // so that things held up in front of the camera (a fish he has caught) are drawn

// --- Light ------------------------------------------------------------------
const skyLight = new THREE.HemisphereLight(PALETTE.shade, PALETTE.bounce, 1.7);
scene.add(skyLight);

// The sun's shadow area is small and follows the player, so shadows stay sharp.
const SUN_OFFSET = new THREE.Vector3(-26, 38, 30); // afternoon sun behind the starting view, long shadows
const sun = new THREE.DirectionalLight(PALETTE.sunLight, 3.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 3.2; // soft-edged shadows, as they are on a hazy day by the sea
sun.shadow.camera.left = -42; // (shadows now reach half as far again from where he stands)
sun.shadow.camera.right = 42;
sun.shadow.camera.top = 42;
sun.shadow.camera.bottom = -42;
sun.shadow.camera.far = 175;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.035;
scene.add(sun, sun.target);

const sky = createSky(SUN_OFFSET);
scene.add(sky);

// --- Grass ground -----------------------------------------------------------
// The texture is painted in code so the game needs no downloaded assets.
function makeGrassTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, size, size);

  // Thousands of short strokes in mixed greens read as blades of grass.
  const blades = PALETTE.grassBlades;
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.strokeStyle = blades[(Math.random() * blades.length) | 0];
    ctx.globalAlpha = 0.5 + Math.random() * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 4);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(GROUND_SIZE / 6, GROUND_SIZE / 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
  addDirt(new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 }))
);
ground.rotation.x = -Math.PI / 2;
// The ground stops at the water's edge (x = 962): beyond that is the sea, with its own sandy bottom far below.
ground.scale.x = (GROUND_SIZE / 2 + 962) / GROUND_SIZE;
ground.position.x = (962 - GROUND_SIZE / 2) / 2;
ground.receiveShadow = true;
scene.add(ground);

const grass = createGrass(SUN_OFFSET, scene.fog);
scene.add(grass);

// The player's house, just ahead of where the game starts.
const house = createHouse(scene, 3, -24);
const usePrompt = document.getElementById('prompt');

// The corner shop, next door to the house.
const store = createStore(scene, 24, -24);

// The street running past both, with the game starting on its far pavement.
createRoad(scene, -9, 24, -15.2);

// The petrol station, further along the street past the shop.
const gasStation = createGasStation(scene, 54, -19);

// Ten more houses along the street, all different.
createNeighbourhood(scene);

// Miami: ten buildings about half a minute's drive along the road.
const city = createCity(scene, 640);

// Cold Ones, the beer shop at the top of Brew St, the new street that crosses the main one.
const beerShop = createBeerShop(scene, 624, 41);

// The sea and its beach, past the far end of the city.
const seaParts = createSea(scene, 962, scene.fog, SUN_OFFSET);
// Fish, sharks, jellyfish and turtles in it, and rocks, coral and seaweed on the bottom.
const seaLife = createSeaLife(scene, 962);
// The sea is a mirror: the sky and the lights have to be marked as things it shows (the player is marked once he has loaded).
for (const part of [sky, skyLight, sun]) part.layers.enable(1);

// The two gangs' corners: the Vipers on Palm Ave and the Sharks in Miami.
createTurfs(scene);

// The gun shop, across the road from the petrol station.
const gunShop = createGunShop(scene, 54, 11, 0);

// The police station, at the far end of the street past the gym.
const policeStation = createPoliceStation(scene, 112, -23, -9);

// Miami's own police station, two storeys, at the bottom end of Brew St. The cells are upstairs.
const miamiPD = createMiamiPD(scene, 624, -68.2, -55);

// Gator Bank, in the gap between Hotel Tropic and Coral Sands on the far side of the main road.
const gatorBank = createBank(scene, 777.5, 12);

// Dogs: friendly ones about the streets, and guard dogs by the things they guard.
const dogs = createDogs(scene);

// --- Money and shopping ---------------------------------------------------------
// The money is called Gator Bucks (G$). He starts with some, earns wages from the
// cash machine in Sunny's Mart, and spends it at Big Al's. Progress is remembered.
const WEAPONS = {
  pistol: { name: 'Handgun', price: 400, blurb: 'Three shots to drop someone' },
  shotgun: { name: 'Pump shotgun', price: 900, blurb: 'One shot, but only up close' },
  rifle: { name: 'Hunting rifle', price: 1200, blurb: 'One shot at any distance, slow to fire' },
};
const saved = (() => { try { return JSON.parse(localStorage.getItem('gta7-save')) || {}; } catch { return {}; } })();
let money = saved.money ?? 1500;   // the cash in his pocket: he loses it if he dies
let jmoney = saved.jmoney ?? 0; // Jamaican dollars in his pocket, for spending on the island
let bank = saved.bank ?? 0;       // what he has paid in at a cash machine: that is safe
let bankGift = false;             // a one-off G$ 1,000 paid into the bank (once per browser, and never again)
try { if (!localStorage.getItem('gta7-gift-1000')) { localStorage.setItem('gta7-gift-1000', '1'); bank += 1000; bankGift = true; localStorage.setItem('gta7-save', JSON.stringify({ ...saved, bank })); } } catch { /* no storage */ }
const owned = new Set(saved.owned || []);
if (new URLSearchParams(location.search).has('gun')) owned.add('pistol'); // test views start armed
owned.add('camo'); // his own special rifle: nobody sells it and nobody else has one. Press 7 to carry it.
const persist = () => { try { localStorage.setItem('gta7-save', JSON.stringify({ money, bank, jmoney, owned: [...owned], weapon: gun.kind, bag, stats, clock: hourNow, day, arrests, compDay, job, hair: hairKey, wear: wardrobe, friends, ill, runs: runsDone, training })); } catch { /* no storage */ } };

const overlay = (css) => { const el = document.createElement('div'); el.style.cssText = `position:fixed;pointer-events:none;font-family:system-ui,sans-serif;${css}`; document.body.appendChild(el); return el; };
const moneyEl = overlay('right:18px;top:14px;font-weight:bold;font-size:24px;color:#d8f0c0;background:rgba(30,45,25,0.7);padding:6px 14px;border-radius:8px');
const toastEl = overlay('display:none;left:50%;top:14%;transform:translateX(-50%);font-size:18px;color:#f3e9d2;background:rgba(40,30,20,0.85);padding:10px 18px;border-radius:8px;max-width:80%;text-align:center');
const shopEl = overlay('display:none;left:50%;top:50%;transform:translate(-50%,-50%);font-size:17px;color:#f3e9d2;background:rgba(28,34,22,0.94);padding:18px 26px;border-radius:12px;border:2px solid #f3e6c0;min-width:420px');
const showMoney = () => (moneyEl.innerHTML = `G$ ${money.toLocaleString('en-US')}<span style="font-size:14px;font-weight:normal;opacity:0.85"> &nbsp;cash &nbsp;·&nbsp; bank G$ ${bank.toLocaleString('en-US')}${jmoney ? ` &nbsp;·&nbsp; J$ ${Math.round(jmoney).toLocaleString('en-US')}` : ''}</span>`);
showMoney();
let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.style.display = 'none'), 4000);
}

let shopOpen = false;
function drawShop() {
  const rows = Object.entries(WEAPONS).map(([kind, item], i) =>
    `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)">
       <b style="width:26px">${i + 1}</b><span style="flex:1"><b>${item.name}</b><br><small>${item.blurb}</small></span>
       <b>${owned.has(kind) ? 'OWNED' : gun.equipped ? 'FREE' : `G$ ${item.price.toLocaleString('en-US')}`}</b></div>`).join('');
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Big Al's Guns</div>
    <div style="margin-bottom:10px">"What'll it be?" &nbsp;·&nbsp; You have <b>G$ ${money.toLocaleString('en-US')}</b></div>${rows}
    <div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)">
       <b style="width:26px">4</b><span style="flex:1"><b>Sell iguanas</b><br><small>G$ ${IGUANA_PRICE} each. You are carrying ${bag.iguanas}</small></span>
       <b>${bag.iguanas ? `+ G$ ${bag.iguanas * IGUANA_PRICE}` : ''}</b></div>
    <div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)">
       <b style="width:26px">5</b><span style="flex:1"><b>Combat knife</b><br><small>Press K to draw it, left mouse to stab. Quiet, and two stabs will do it</small></span>
       <b>${bag.knife ? 'OWNED' : gun.equipped ? 'FREE' : `G$ ${KNIFE_PRICE}`}</b></div>
    <div style="margin-top:12px;opacity:0.8">Press 1, 2, 3 or 5 to buy &nbsp;·&nbsp; 4 to sell &nbsp;·&nbsp; E to leave</div>`;
}
const KNIFE_PRICE = 150;
function buyKnife() {
  if (bag.knife) return toast('You already own a knife. Press K to draw it.');
  const free = gun.equipped;
  if (!free && money < KNIFE_PRICE) return sfx('error'), toast(`Not enough Gator Bucks: the knife costs G$ ${KNIFE_PRICE}.`);
  if (!free) money -= KNIFE_PRICE;
  else { sfx('megaphone'); policeKnow(2); setTimeout(() => toast('Big Al hits the alarm. The police are on their way!'), 1200); }
  bag.knife = 1;
  sfx('buy');
  toast(free ? 'Big Al slides the knife across the counter for nothing. Press K to draw it.' : `You pay Big Al G$ ${KNIFE_PRICE} for the knife. Press K to draw it.`);
  showMoney(); showBag(); persist(); drawShop();
}
function setShop(open) {
  shopOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) drawShop();
}
function buy(kind) {
  const item = WEAPONS[kind];
  if (owned.has(kind)) {
    toast(`You already own the ${item.name.toLowerCase()}. Press ${Object.keys(WEAPONS).indexOf(kind) + 1} any time to carry it.`);
  } else if (!gun.equipped && money < item.price) {
    sfx('error');
    toast(`Not enough Gator Bucks: the ${item.name.toLowerCase()} costs G$ ${item.price.toLocaleString('en-US')}.`);
    return;
  } else {
    sfx('buy');
    if (!gun.equipped) money -= item.price;
    owned.add(kind);
    toast(gun.equipped ? `Big Al looks at your gun, puts his hands up, and slides the ${item.name.toLowerCase()} across for nothing.`
      : `You pay Big Al G$ ${item.price.toLocaleString('en-US')} and he hands you the ${item.name.toLowerCase()}.`);
  }
  setWeapon(gun, kind);
  gun.equipped = true;
  showMoney();
  persist();
  drawShop();
}

// --- Sunny's Mart: lighters, cigarettes, beer and snacks ---
const MART = [
  { key: 'lighter', name: 'Lighter', price: 3, amount: 1, limit: 1, blurb: 'You need one to light a cigarette' },
  { key: 'cigarettes', name: 'Pack of cigarettes', price: 12, amount: 20, blurb: '20 in a pack. Press 4 to smoke one' },
  { key: 'beer', name: 'Bottle of beer', price: 4, amount: 1, blurb: 'Press 5 to drink one. Makes you wobbly' },
  { key: 'snacks', name: 'Bag of snacks', price: 2, amount: 1, blurb: 'Press 6 to eat one. Run faster for 30 seconds' },
];
// Cold Ones in Miami only sells beer, but it is cheaper there and comes by the pack and the crate.
const BEERS = [
  { key: 'beer', name: 'Bottle of beer', price: 3, amount: 1, blurb: 'Press 5 to drink one. Makes you wobbly' },
  { key: 'beer', name: 'Six-pack', price: 15, amount: 6, blurb: 'Six bottles' },
  { key: 'beer', name: 'Crate of beer', price: 50, amount: 24, blurb: '24 bottles. Enough for a party' },
];
// --- Miami State Prison ----------------------------------------------------------------------------------------
// Anybody arrested on the mainland is brought here. The day runs to bells, round and round: out in the yard, then
// the canteen bell and a meal, a spell in the day room, then lights out (everybody locked in their cells in the
// dark), and the wake-up bell. The seven inmates go where the bells send them, talk to each other, and have
// plenty to say to a new face without being asked. Each has his own temper.
const prison = createPrison(scene);
const INMATES = [
  ['Razor', 'hothead', 'tan', 1.45], ['Big Moe', 'tough', 'dark', 1.1], ['Smiley', 'friendly', undefined, 1.35], ['Mouse', 'timid', undefined, 1.5],
  ['Old Pete', 'grumpy', 'tan', 0.95], ['Preacher', 'calm', 'dark', 1.2], ['Knuckles', 'hothead', undefined, 1.3],
].map(([name, temper, skin, pace], i) => ({ x: prison.cells[i % 5].x + (i > 4 ? 0.9 : -0.4), z: prison.cells[i % 5].z + (i > 4 ? 0.6 : 0), y: 0.15, facing: Math.PI, prisoner: true, inmate: true, name, temper, skin, pace, bed: i % 5 }));
const PRISON_TALK = {
  hothead: ['What are you looking at, fresh meat?', 'That is MY spot. Move.', 'You and me. Yard. Any time.', 'Keep staring. See what happens.', 'I run this block. Remember it.'],
  tough: ['You lift? Did not think so.', 'First time inside? It shows.', 'Stay out of my way and we are fine.', 'The bar is over there, if you think you are strong.'],
  friendly: ['Hey, new guy! Welcome to the hotel!', 'Eat the stew fast. It is worse cold.', 'Stay clear of Razor, he bites.', 'When the bell goes, move. Grady hates waiting.', 'What are you in for? No, let me guess!'],
  timid: ['Please do not tell Razor I spoke to you.', 'Sorry. Sorry. Am I in your way?', 'I just keep my head down.', 'Is it true you fought the police?'],
  grumpy: ['In my day the stew had meat in it.', 'Bells, bells, bells. Forty years of bells.', 'You young ones never last.', 'That is my bench. It has always been my bench.'],
  calm: ['Peace, brother. The walls are only walls.', 'Breathe. The time passes either way.', 'Every man in here has a story. What is yours?', 'Lights out is the best part. Quiet.'],
};
const PRISON_CHAT = [['You owe me two cigarettes.', 'I owe you nothing.'], ['Stew again.', 'It is always stew.'], ['Did you hear the new one came in fighting?', 'They all do. Give it a week.'], ['My lawyer says three months.', 'Your lawyer said that last year.'], ['Spot me on the bar?', 'Spot yourself.']];
// The day, by the clock: [from this hour, what, its name]. A minute of real time is 0.4 of an hour on the game's clock,
// so the yard is one minute and the canteen two; every other minute of the day is spent behind a locked door.
const PRISON_DAY = [[0, 'night', 'LIGHTS OUT'], [6, 'locked', 'LOCKED UP'], [12, 'yard', 'YARD TIME'], [12.4, 'meal', 'CANTEEN'], [13.2, 'locked', 'LOCKED UP'], [21, 'night', 'LIGHTS OUT']];
const prisonDark = overlay('inset:0;background:#02030a;opacity:0;transition:opacity 1.2s');
const prisonEl = overlay('display:none;left:50%;top:132px;transform:translateX(-50%);font-weight:bold;font-size:15px;color:#e8e6de;background:rgba(34,38,43,0.88);padding:5px 14px;border-radius:8px;text-align:center');
let prisonClock = 0, prisonPhase = '', prisonTalk = 4, ateAt = -99, liftedAt = -99, shoveTime = 0, giftGiven = false;
const inPrison = (p) => p.x > PRISON_PLAN.west && p.x < PRISON_PLAN.east && p.z < PRISON_PLAN.north && p.z > PRISON_PLAN.yardSouth;
// The way from one spot to another, through the doorways rather than the walls.
function prisonPath(from, to) {
  const P = PRISON_PLAN, out = (p) => (p.z < P.south ? [[P.yardDoor, P.south - 1.5], [P.yardDoor, P.south + 1.6]] : p.z > P.bars && p.x < P.canteenWest ? [[p.x < 604.3 + 21.5 ? 606.45 + Math.floor((p.x - 604.3) / 4.3) * 4.3 : p.x, P.bars - 1.2]] : p.x > P.canteenWest ? [[P.canteenWest + 1.5, P.hall], [P.canteenWest - 1.5, P.hall]] : []);
  return [...out(from), ...out(to).reverse(), [to.x, to.z]];
}
function sendInmate(one, x, z, sit = null) {
  one.spot.sits = false;
  one.seat = sit;
  one.path = prisonPath(one.group.position, { x, z });
  one.runTo = new THREE.Vector3(one.path[0][0], 0, one.path[0][1]);
}
function prisonBell(phase) {
  const inmates = INMATES.map((spot) => (npcs.cashiers || []).find((one) => one.spot === spot)).filter(Boolean), P = PRISON_PLAN, here = player.group.position, inside = jailed > 0 && lockUp === prison;
  if (inside || inPrison(here)) sfx('bell');
  inmates.forEach((one, i) => {
    if (phase === 'yard') { const lifting = one.spot.temper === 'tough'; sendInmate(one, lifting ? prison.weights.x - 1.2 - (i % 2) : P.west + 4 + ((i * 7.3) % 30), lifting ? prison.weights.z + (i % 2 ? 1 : -0.4) : P.south - 4 - ((i * 5.1) % 17)); }
    else if (phase === 'meal') { const seat = prison.seats[(i * 3) % prison.seats.length]; sendInmate(one, seat.x, seat.z, seat); }
    else sendInmate(one, one.spot.x, one.spot.z);
  });
  if (!inside) return;
  if (phase === 'night' || phase === 'locked') { // he is put in his own cell, and the doors slide shut
    toast(phase === 'night' ? 'The bell rings: LIGHTS OUT. The lights go off. Nothing to do but wait for morning.' : hourNow < 9 ? 'The WAKE-UP bell. The lights come on. The doors stay shut.' : 'The bell rings: back to the cells. The doors slide shut until tomorrow.');
    if (!inPrison(here) || here.z < PRISON_PLAN.bars || Math.abs(here.x - prison.cell.x) > 2.1) setTimeout(() => { if (jailed > 0 && lockUp === prison && (prisonPhase === 'night' || prisonPhase === 'locked')) { here.copy(prison.cell); cam.yaw = Math.PI; } }, 1800);
  } else if (phase === 'yard') toast('The yard bell. The cell doors slide open: one minute outside.');
  else toast('The canteen bell. Two minutes. Stew is being served: press E at the counter.');
}
function prisonUse() { // E, inside: eat at the counter, or lift the bar in the yard
  if (near(prison.counter.x, prison.counter.z, 2.2)) {
    if (prisonPhase !== 'meal') return toast('Cook: "Kitchen is shut. Come back when the canteen bell goes."'), true;
    if (gameTime - ateAt < 40) return toast('Cook: "One bowl each. Move along."'), true;
    ateAt = gameTime;
    health = Math.min(100, health + 25);
    sfx('eat'); showHealth();
    return toast('A bowl of grey stew and a slice of bread. It is hot, at least. +25 health.'), true;
  }
  if (near(prison.weights.x, prison.weights.z, 2.2)) {
    if (prisonPhase !== 'yard') return false;
    if (gameTime - liftedAt < 18) return toast('Your arms are shaking. Give it a minute before the next set.'), true;
    liftedAt = gameTime;
    if (stats.strength >= MAX_STAT) return toast('You press the bar ten times without breaking a sweat. You cannot get any stronger.'), true;
    stats.strength++;
    sfx('levelup'); showStats(); persist();
    const moe = (npcs.cashiers || []).find((one) => one.spot?.name === 'Big Moe');
    if (moe && Math.hypot(moe.group.position.x - player.group.position.x, moe.group.position.z - player.group.position.z) < 7) speak(moe, any(['Not bad. For a beginner.', 'Huh. Again.', 'My grandmother lifts more. But not bad.']), 3.5);
    return toast(`You lie back on the bench and press the bar ten times. Strength ${stats.strength}/${MAX_STAT}: your punches hit harder.`), true;
  }
  return false;
}
function updatePrisonLife(dt) {
  if (!npcs.cashiers?.length) return;
  const here = player.group.position, inside = jailed > 0 && lockUp === prison, about = inside || Math.hypot(here.x - 624, here.z + 110) < 140;
  if (!about) { prisonEl.style.display = 'none'; prisonDark.style.opacity = 0; return; }
  // The bells.
  prisonClock += dt;
  const hour = testView.has('prisonhour') ? Number(testView.get('prisonhour')) : hourNow, at = PRISON_DAY.findLastIndex(([from]) => hour >= from), now = PRISON_DAY[at], until = at + 1 < PRISON_DAY.length ? PRISON_DAY[at + 1][0] : 30;
  const left = Math.ceil((until - hour) / 24 * DAY_SECONDS);
  if (now[1] !== prisonPhase) { prisonPhase = now[1]; prisonBell(prisonPhase); }
  const night = prisonPhase === 'night', shut = night || prisonPhase === 'locked';
  updatePrison(prison, dt, shut, night);
  prisonDark.style.opacity = night && inside && here.z > PRISON_PLAN.south ? 0.62 : 0;
  prisonEl.style.display = inside ? 'block' : 'none';
  if (inside) prisonEl.textContent = `${now[2]} · next bell in ${left >= 120 ? Math.round(left / 60) + ' min' : left + 's'}${near(prison.weights.x, prison.weights.z, 2.2) && !night ? ' · E: lift weights' : near(prison.counter.x, prison.counter.z, 2.2) ? ' · E: eat' : ''}`;
  // The inmates: along their paths, then settling where they were sent.
  const inmates = npcs.cashiers.filter((one) => one.spot?.inmate);
  for (const one of inmates) {
    if (!one.path) { one.path = []; one.runTo = one.group.position.clone(); }
    if (one.path.length && Math.hypot(one.runTo.x - one.group.position.x, one.runTo.z - one.group.position.z) < 0.4) {
      one.path.shift();
      if (one.path.length) one.runTo.set(one.path[0][0], 0, one.path[0][1]);
      else if (one.seat) { one.group.rotation.y = one.seat.facing; one.spot.sits = true; }
      else one.group.rotation.y = Math.random() * 6.28;
    }
    // In the yard they do not stand still for long.
    if (prisonPhase === 'yard' && !one.path.length && one.spot.temper !== 'tough' && Math.random() < dt / 9) { one.path = [[PRISON_PLAN.west + 3 + Math.random() * 33, PRISON_PLAN.south - 3 - Math.random() * 19]]; one.runTo.set(one.path[0][0], 0, one.path[0][1]); }
  }
  if (!inside) return;
  // They talk: to him, unasked, when he is near; and to each other.
  if ((prisonTalk -= dt) <= 0 && !night) {
    prisonTalk = 4.5 + Math.random() * 4;
    const close = inmates.filter((one) => !one.running && Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 6.5);
    if (close.length && Math.random() < 0.7) {
      const who = close[Math.floor(Math.random() * close.length)];
      if (!who.spot.sits) who.group.rotation.y = Math.atan2(here.x - who.group.position.x, here.z - who.group.position.z);
      speak(who, any(PRISON_TALK[who.spot.temper]), 3.6);
      if (who.spot.temper === 'friendly' && !giftGiven && Math.random() < 0.4) { giftGiven = true; bag.cigarettes += 2; showBag(); setTimeout(() => toast('Smiley slips you two cigarettes. "Welcome present. Do not tell Grady."'), 1500); }
    } else {
      const pair = inmates.filter((one) => !one.running), a = pair[Math.floor(Math.random() * pair.length)], b = a && pair.find((one) => one !== a && Math.hypot(one.group.position.x - a.group.position.x, one.group.position.z - a.group.position.z) < 6);
      if (a && b) { const [first, second] = any(PRISON_CHAT); speak(a, first, 3); setTimeout(() => speak(b, second, 3), 1700); }
    }
  }
  if (night && Math.random() < dt / 7) { const who = any(inmates); speak(who, any(['Zzz...', 'Keep it down!', 'Somebody is snoring again.', 'Lights out means SHUT UP.', '...is it morning yet?']), 3); }
  // A hothead does not like being crowded: stand in his face and he swings.
  const angry = inmates.find((one) => one.spot.temper === 'hothead' && !one.running && Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 1.25);
  shoveTime = angry && !night ? shoveTime + dt : 0;
  if (shoveTime > 2.6) {
    shoveTime = -3;
    angry.group.rotation.y = Math.atan2(here.x - angry.group.position.x, here.z - angry.group.position.z);
    speak(angry, any(['I TOLD you to move!', 'Too close, fresh meat!', 'Back off!']), 2.5);
    playStrike('punch');
    hurtPlayer(7);
    toast(`${angry.spot.name} swings at you. Keep your distance from that one.`);
  }
}

// People doing things about town: some sitting on the benches outside the buildings (a few of them on their
// phones), and some standing on the pavement, looking at a phone or waiting with a bag of shopping.
const IDLE_NAMES = ['Nadia', 'Felix', 'Rosalind', 'Omar', 'Priya', 'Hector', 'Simone', 'Leon', 'Camila', 'Reggie', 'Ines', 'Dwayne', 'Mei', 'Curtis', 'Paloma', 'Stan', 'Zoe', 'Abel'];
const idlers = [
  ...city.benches.filter((_, i) => i % 3 === 1).slice(0, 10).map((bench, i) => ({ x: bench.x + (i % 2 ? 0.45 : -0.45), z: bench.z, facing: bench.facing, sits: true, phone: i % 3 === 0, woman: i % 2 === 0, skin: i % 4 === 1 ? 'dark' : i % 4 === 3 ? 'tan' : undefined, dye: [40, 150, 300, 200, 90][i % 5], name: IDLE_NAMES[i] })),
  ...[[690, -10.4, 0], [742, 1.5, Math.PI], [588, -10.4, 0], [836, 1.5, Math.PI], [455, 1.5, Math.PI], [330, -10.4, 0], [220, 1.5, Math.PI], [876, -10.4, 0]].map(([x, z, facing], i) => (
    { x, z, facing, phone: i % 2 === 0, bag: i % 2 ? [0xf2e6c0, 0xd9281e, 0x2f8fd0, 0x3fa85a][(i >> 1) % 4] : undefined, woman: i % 3 !== 0, skin: i % 3 === 1 ? 'dark' : undefined, dye: [300, 90, 200, 40][i % 4], name: IDLE_NAMES[10 + i] })),
];
// Mirage, the nightclub: where its bar, its people and its music are.
const MIRAGE = {
  x: 806, z: -22.5,
  till: { x: 795.9, z: -22.5 },                                                          // the customer's side of the bar
  barman: { x: 793.75, z: -22.5, facing: Math.PI / 2, special: true, name: 'Dex the barman', dye: 'baron', say: 'Press E. Beer, rum or a martini?' },
  people: [
    { x: 803.6, z: -26.6, facing: 0.4, name: 'Tasha', woman: true, dancer: true },
    { x: 805.3, z: -24.8, facing: 2.6, name: 'Rico', dancer: true, skin: 'tan' },
    { x: 807.0, z: -27.2, facing: -0.6, name: 'Jade', woman: true, dancer: true, skin: 'dark' },
    { x: 808.6, z: -25.2, facing: 3.6, name: 'Marlon', dancer: true, skin: 'dark' },
    { x: 805.9, z: -28.6, facing: 0, name: 'Coco', woman: true, dancer: true, skin: 'tan' },
    { x: 804.2, z: -22.6, facing: 1.6, name: 'Vince', dancer: true },
    { x: 795.7, z: -25.6, facing: -Math.PI / 2, name: 'Lola', woman: true, drinker: true },
    { x: 795.7, z: -19.4, facing: -Math.PI / 2 - 0.3, name: 'Big Ron', drinker: true, skin: 'dark' },
  ],
};
const TILLS = { mart: { title: "Sunny's Mart", greeting: 'Anything else?', items: MART }, beer: { title: 'Cold Ones Beer Shop', greeting: 'What are you drinking?', items: BEERS } };
let till = TILLS.mart; // the shop whose counter he is at
const bag = Object.assign({ lighter: 0, cigarettes: 0, beer: 0, boom: 0, snacks: 0, spray: 0, crate: 0 }, saved.bag);
const bagEl = overlay('right:18px;top:58px;font-size:15px;color:#f3e9d2;background:rgba(40,30,20,0.65);padding:5px 12px;border-radius:8px');
function showBag() {
  const parts = [];
  if (bag.crate) parts.push('CRATE OF CIGARETTES (for Benny)');
  if (bag.knife) parts.push('Knife');
  if (bag.spray) parts.push(`Bug spray ×${bag.spray}`);
  if (bag.lighter) parts.push('Lighter');
  if (bag.cigarettes) parts.push(`${bag.cigarettes} cigarette${bag.cigarettes > 1 ? 's' : ''}`);
  if (bag.beer) parts.push(`${bag.beer} beer${bag.beer > 1 ? 's' : ''}`);
  if (bag.boom) parts.push(`${bag.boom} Boom`);
  if (bag.snacks) parts.push(`${bag.snacks} snack${bag.snacks > 1 ? 's' : ''}`);
  if (bag.fish?.length) parts.push(`${bag.fish.length} fish`);
  if (bag.iguanas) parts.push(`${bag.iguanas} iguana${bag.iguanas > 1 ? 's' : ''}`);
  bagEl.textContent = parts.join(' · ');
  bagEl.style.display = parts.length ? 'block' : 'none';
}
showBag();

let martOpen = false;
function drawMart() {
  const cost = (price) => (till.jm ? jd(price) : `G$ ${price}`);
  const rows = till.items.map((item, i) =>
    `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)">
       <b style="width:26px">${i + 1}</b><span style="flex:1"><b>${item.name}</b><br><small>${item.blurb}</small></span>
       <b>${item.limit && bag[item.key] >= item.limit ? 'GOT ONE' : gun.equipped ? 'FREE' : cost(item.price)}</b></div>`).join('');
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">${till.title}</div>
    <div style="margin-bottom:10px">"${till.greeting}" &nbsp;·&nbsp; You have <b>${till.jm ? jd(jmoney) : gs(money)}</b></div>${rows}
    <div style="margin-top:12px;opacity:0.8">Press 1 to ${till.items.length} to buy &nbsp;·&nbsp; E to leave${till.jm ? '<br><small>Jamaican dollars only. The cash machine on Main Street changes money.</small>' : ''}</div>`;
}
function setMart(open) {
  martOpen = !!open;
  if (open) till = TILLS[open] || till;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) drawMart();
}
function buyMart(index) {
  const item = till.items[index];
  if (!item) return;
  if (item.limit && bag[item.key] >= item.limit) return toast(`You already have a ${item.name.toLowerCase()}.`);
  const free = gun.equipped; // with a gun in your hand, everything is on the house
  const cost = till.jm ? jd(item.price) : `G$ ${item.price}`;
  if (!free && (till.jm ? jmoney : money) < item.price) return sfx('error'), toast(till.jm ? `That is ${cost}, and you have ${jd(jmoney)}. The cash machine on Main Street changes Gator Bucks.` : `Not enough Gator Bucks: that costs ${cost}.`);
  sfx('buy');
  if (!free) { if (till.jm) jmoney -= item.price; else money -= item.price; }
  if (item.use) item.use(); else bag[item.key] += item.amount;
  if (!item.use) toast(free ? `"Take it! It's free, just don't shoot!" The cashier hands you the ${item.name.toLowerCase()}, and presses the alarm under the counter.` : `You pay ${cost} and the cashier hands you the ${item.name.toLowerCase()}.`);
  if (free) { // robbing a shop at gunpoint: the alarm goes, and the police are called
    sfx('megaphone');
    if (item.use) setTimeout(() => toast('The cashier has pressed the alarm. The police are on their way!'), 1200);
    policeKnow(2);
  }
  showMoney(); showBag(); persist(); drawMart();
}

// Using what he bought.
let smoking = 0, tipsy = 0, energy = 0;
let smokeDrag = false; // true while the cigarette is at his mouth
const puffSpot = new THREE.Vector3();
// The cigarette in his left hand: white paper, a tan filter and a glowing end.
const cigarette = new THREE.Group();
for (const [colour, length, at, glow] of [[0xf4f1e8, 0.05, 0, false], [0xc98a4a, 0.02, -0.035, false], [0xff5a1e, 0.006, 0.028, true]]) {
  const piece = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, length * 1.3, 8),
    glow ? new THREE.MeshBasicMaterial({ color: colour }) : new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9 }));
  piece.rotation.x = Math.PI / 2;
  piece.position.z = at;
  cigarette.add(piece);
}
cigarette.visible = false;
scene.add(cigarette);
// The knife in his right hand: a steel blade with a point, a cross-guard and a black grip. It points along +Z.
let knifeOut = false;
const knife = new THREE.Group();
{
  const steel = new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.2, metalness: 0.9 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.8 });
  const part = (geometry, material, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.z = z; mesh.castShadow = true; knife.add(mesh); return mesh; };
  part(new THREE.BoxGeometry(0.026, 0.034, 0.12), grip, 0);
  part(new THREE.BoxGeometry(0.06, 0.02, 0.014), steel, 0.066);            // cross-guard
  part(new THREE.BoxGeometry(0.004, 0.032, 0.15), steel, 0.148);           // blade
  const tip = part(new THREE.ConeGeometry(0.016, 0.05, 4), steel, 0.247);  // the point
  tip.rotation.x = Math.PI / 2;
  tip.scale.x = 0.14;
}
knife.visible = false;
scene.add(knife);
const knifeFrom = new THREE.Vector3(), knifeAlong = new THREE.Vector3(), BLADE_AXIS = new THREE.Vector3(0, 0, 1);
function toggleKnife() {
  if (!bag.knife) return toast("You don't own a knife. Big Al's Guns sells one.");
  knifeOut = !knifeOut;
  if (knifeOut) gun.equipped = false;
  sfx('click');
}
// Each frame: the knife sits in his right fist, pointing the way his forearm points.
function updateKnife() {
  if (testView.has('knife')) { bag.knife = 1; knifeOut = true; }
  if (gun.equipped) knifeOut = false;
  knife.visible = knifeOut && !!player.bones && !driving && !boating && player.group.visible;
  if (!knife.visible) return;
  player.bones.foreArmR.getWorldPosition(knifeFrom);
  player.bones.handR.getWorldPosition(knife.position);
  knifeAlong.copy(knife.position).sub(knifeFrom).normalize();
  knife.position.addScaledVector(knifeAlong, 0.09);
  knife.quaternion.setFromUnitVectors(BLADE_AXIS, knifeAlong);
}
function smoke() {
  if (!bag.cigarettes) return toast('You have no cigarettes. Sunny\'s Mart sells them.');
  if (!bag.lighter) return toast('You have cigarettes but nothing to light them with. Buy a lighter.');
  bag.cigarettes--;
  sfx('lighter');
  smoking = 12; // three drags
  toast('You light a cigarette. *cough*' + unhealthy());
  showBag(); persist();
}
function drink() {
  if (!bag.beer) return toast('You have no beer. Sunny\'s Mart sells it.');
  if (drinking > 0) return; // still on the last one
  bag.beer--;
  showBag(); persist();
  if (driving || boating || !player.bones) return swallow(); // no room for the full performance
  smoking = 0;
  drinking = DRINK_TIME;
  capOn = true;
  boomInHand = false;
  bottleLabel.material = beerLabel;
}
// A bottle of Boom: drunk just like a beer, cap and all, but it is half as strong again.
let boomInHand = false;
function drinkBoom() {
  if (!bag.boom) return toast('You have no Boom. Junior\'s cold drinks stall and Miss Lou\'s Grocery in Kingston sell it, two Jamaican dollars a bottle.');
  if (drinking > 0) return; // still on the last one
  bag.boom--;
  showBag(); persist();
  boomInHand = true;
  if (driving || boating || !player.bones) return swallow();
  smoking = 0;
  drinking = DRINK_TIME;
  capOn = true;
  bottleLabel.material = boomLabel;
}
// One or two beers do nothing. The third (and any after it) makes him drunk. He sobers up by one beer a minute.
let beersInHim = 0, soberTimer = 0;
function swallow() {
  sfx('drink');
  if (character === 'comrade') { // the Comrade does not get drunk: it only does him good
    boomInHand = false;
    health = Math.min(100, health + 12); showHealth();
    ruSay(RU_DRINK);
    return toast('It goes down like water. You feel better, and not the least bit drunk (+12 health).');
  }
  if (boomInHand) { // a Boom: two of them and he is drunk
    boomInHand = false;
    beersInHim += 1.5;
    soberTimer = 60;
    if (beersInHim >= 3) { tipsy = Math.min(90, tipsy + 30); toast('BOOM. That one did it: you are drunk, and everything is going wobbly.'); }
    else toast('You knock back a Boom. Sweet, and stronger than it tastes. One more and you will be drunk.');
    return;
  }
  beersInHim++;
  soberTimer = 60;
  if (beersInHim >= 3) {
    tipsy = Math.min(90, tipsy + 30);
    toast(beersInHim === 3 ? 'That is your third beer. Now you are drunk: everything goes wobbly.' : 'Another beer. You are getting drunker.');
  } else {
    toast(`You drink a beer. You feel fine (${beersInHim} of 3 before you are drunk).`);
  }
}
// Drinking a beer: he lifts the bottle to his mouth, bites the cap, yanks it off with
// a jerk of his head and spits it out, then tips the bottle up and drinks.
const DRINK_TIME = 4.6, CAP_OFF = 1.15, GULP = 2.5;
let drinking = 0, drinkLift = 0, drinkTilt = 0, capOn = true, capLife = 0;
const ease = (from, to, t) => { const u = Math.min(1, Math.max(0, (t - from) / (to - from))); return u * u * (3 - 2 * u); }; // a soft start and a soft stop
const capSpeed = new THREE.Vector3(), lipSpot = new THREE.Vector3();
// Its label: plain cream for a beer, and for a Boom a yellow one with BOOM across it in red (twice, so it shows from any side).
const beerLabel = new THREE.MeshStandardMaterial({ color: 0xf2e6c0, roughness: 0.8 });
const boomLabel = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ink = canvas.getContext('2d');
  ink.fillStyle = '#ffd21a'; ink.fillRect(0, 0, 256, 64);
  ink.fillStyle = '#d9141e'; ink.fillRect(0, 0, 256, 7); ink.fillRect(0, 57, 256, 7);
  ink.font = '900 40px Arial Black, Impact, sans-serif'; ink.textAlign = 'center'; ink.textBaseline = 'middle';
  for (const x of [64, 192]) { ink.fillStyle = '#16181c'; ink.fillText('BOOM', x + 2, 34); ink.fillStyle = '#d9141e'; ink.fillText('BOOM', x, 32); }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: picture, roughness: 0.6 });
})();
let bottleLabel = null;
const beerBottle = new THREE.Group();
beerBottle.rotation.order = 'YXZ';
{
  const glass = new THREE.MeshStandardMaterial({ color: 0x5a3414, roughness: 0.2 });
  const piece = (top, bottom, height, y, material = glass) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12), material);
    mesh.position.y = y;
    beerBottle.add(mesh);
    return mesh;
  };
  piece(0.03, 0.03, 0.13, 0);                                                              // the hand holds it round the middle
  piece(0.012, 0.03, 0.05, 0.09);
  piece(0.012, 0.012, 0.06, 0.145);
  bottleLabel = piece(0.0305, 0.0305, 0.06, 0, beerLabel); // label
}
const capMaterial = new THREE.MeshStandardMaterial({ color: 0xd9a83a, roughness: 0.3, metalness: 0.7 });
const bottleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12), capMaterial);
bottleCap.position.y = 0.18;
beerBottle.add(bottleCap);
beerBottle.visible = false;
beerBottle.scale.setScalar(0.85);
const flyingCap = new THREE.Mesh(bottleCap.geometry, capMaterial);
flyingCap.visible = false;
scene.add(beerBottle, flyingCap);
function updateDrinking(dt) {
  if (testView.has('drink')) drinking = DRINK_TIME - Number(testView.get('drink'));
  if (testView.has('boom')) bottleLabel.material = boomLabel; // ?drink=3&boom: it is a bottle of Boom // ?drink=seconds holds him part-way through
  if (capLife > 0) { // the cap he spat out, tumbling to the ground
    capLife -= dt;
    capSpeed.y -= 9.8 * dt;
    flyingCap.position.addScaledVector(capSpeed, dt);
    flyingCap.rotation.x += dt * 14;
    const ground = player.group.position.y + 0.01;
    if (flyingCap.position.y < ground) { flyingCap.position.y = ground; capSpeed.set(0, 0, 0); flyingCap.rotation.x = 0; }
    flyingCap.visible = capLife > 0;
  }
  if (beersInHim > 0 && (soberTimer -= dt) <= 0) { beersInHim = Math.max(0, beersInHim - 1); soberTimer = 60; } // sobering up
  if (drinking <= 0 || !player.bones) { drinkLift = 0; drinkTilt = 0; beerBottle.visible = false; return; }
  const before = DRINK_TIME - drinking;
  drinking -= dt;
  const now = DRINK_TIME - drinking, facing = player.group.rotation.y;
  const forward = (distance) => puffSpot.set(Math.sin(facing) * distance, 0, Math.cos(facing) * distance);
  // His hand glides up to his mouth, dips a little as the cap comes away, glides back up to drink, then down.
  drinkLift = ease(0, 0.75, now) - 0.4 * ease(1.25, 1.75, now) + 0.4 * ease(1.85, 2.35, now) - ease(3.85, DRINK_TIME, now);
  drinkTilt = ease(2.25, 2.85, now) * (1 - ease(3.45, 3.95, now));
  if (before < CAP_OFF && now >= CAP_OFF) { // the cap comes off in his teeth
    sfx('cap');
    player.slap = 0.32; // the tug of his head
    capLife = 2.5;
    player.bones.head.getWorldPosition(flyingCap.position);
    flyingCap.position.add(forward(0.16));
    flyingCap.position.y += 0.05;
    capSpeed.set(Math.cos(facing) * 1.6 + Math.sin(facing) * 0.9, 1.4, -Math.sin(facing) * 1.6 + Math.cos(facing) * 0.9);
  }
  if (before < GULP && now >= GULP) swallow();
  capOn = now < CAP_OFF;
  bottleCap.visible = capOn;
  beerBottle.visible = !driving && !boating;
  player.bones.handL.getWorldPosition(beerBottle.position);
  beerBottle.position.add(forward(0.06));
  beerBottle.position.y += 0.02 * player.smokeLift;
  const pitch = player.smokeLift * (1.15 + 0.75 * drinkTilt);
  beerBottle.rotation.set(-pitch, facing, 0);
  // Whenever the bottle is up at his face, its top is put right between his lips (which rise as his head tips back).
  const atMouth = ease(0.55, 0.95, player.smokeLift);
  if (atMouth > 0) {
    const back = 0.45 * drinkTilt, lipY = 0.035 * Math.cos(back) + 0.105 * Math.sin(back), lipZ = 0.105 * Math.cos(back) - 0.035 * Math.sin(back);
    player.bones.head.getWorldPosition(lipSpot);
    lipSpot.y += lipY;
    lipSpot.add(forward(lipZ - 0.012));
    const neck = (capOn ? 0.19 : 0.172) * beerBottle.scale.y; // from the middle of the bottle to its top
    lipSpot.y -= Math.cos(pitch) * neck;
    lipSpot.add(forward(Math.sin(pitch) * neck));
    beerBottle.position.lerp(lipSpot, atMouth);
  }
  if (drinking <= 0) beerBottle.visible = false;
}
function eat() {
  if (!bag.snacks) return toast('You have no snacks. Sunny\'s Mart sells them.');
  bag.snacks--;
  sfx('eat');
  energy = 30;
  player.boost = 1.35;
  toast('You eat the snacks. You feel quick on your feet!' + unhealthy());
  showBag(); persist();
}
// In front of the cashier in Sunny's Mart, or the one in the beer shop: says which.
const atMartCounter = () => (near(22.7, -22.2, 1.7) ? 'mart' : near(burgerBar.counter.x, burgerBar.counter.z, 1.8) && player.group.position.y < 2 ? 'snappy' : near(MIRAGE.till.x, MIRAGE.till.z, 1.7) && player.group.position.y < 2 ? 'mirage' : near(beerShop.userData.counter.x, beerShop.userData.counter.z, 1.6) ? 'beer' : islandTill());

// --- The gym and training -----------------------------------------------------------
// Iron Gator Gym is on the near side of the road, just past the petrol station.
// Each piece of equipment raises one stat (up to 10), and the stats change the game:
//   Boxing: punches are faster.  Strength: punches hit harder.  Toughness: he gets up sooner.
const gym = createGym(scene, 73, -20, -9);
const MAX_STAT = 10, WORKOUT_TIME = 5;
const stats = Object.assign({ boxing: 0, strength: 0, toughness: 0 }, saved.stats);
const statsEl = overlay('right:18px;top:92px;font-size:14px;color:#ffd9b0;background:rgba(40,30,20,0.65);padding:5px 12px;border-radius:8px');
function showStats() {
  statsEl.textContent = `Boxing ${stats.boxing} · Strength ${stats.strength} · Toughness ${stats.toughness}`;
  statsEl.style.display = stats.boxing + stats.strength + stats.toughness ? 'block' : 'none';
}
showStats();
const gymPrompt = (station) => {
  const t = TRAINING[station.kind], level = stats[t.stat];
  return level >= MAX_STAT ? `${t.title} is at its maximum (${MAX_STAT}/${MAX_STAT})`
    : `Press E to train on ${t.thing} · ${t.title} ${level}/${MAX_STAT}: ${t.effect}`;
};
let workout = null; // { station, time } while he is training
function startWorkout(station) {
  if (stats[TRAINING[station.kind].stat] >= MAX_STAT) return toast(gymPrompt(station));
  workout = { station, time: 0 };
  gun.equipped = false;
}
function finishWorkout() {
  const { station } = workout, t = TRAINING[station.kind];
  sfx('levelup');
  stats[t.stat]++;
  toast(`${t.title} is now ${stats[t.stat]}/${MAX_STAT}: ${t.effect}.`);
  showStats();
  persist();
  // Put the equipment back and stand him beside it.
  if (station.kind === 'bench') station.barbell.position.copy(station.barbell.userData.rest).sub(gym.group.position);
  if (station.kind === 'weights') for (const dumbbell of station.dumbbells) { dumbbell.position.copy(dumbbell.userData.rest).sub(gym.group.position); dumbbell.rotation.set(0, 0, 0); }
  player.group.position.set(station.spot.x, 0, station.spot.z);
  workout = null;
}
// --- Other ways to make money ----------------------------------------------------------
// 1. Iguanas: shoot or punch one, walk over it to pick it up, and sell it to Big Al.
// 2. People you knock out or kill drop whatever cash they had: G$ 0, 1, 5 or 10.
const IGUANA_PRICE = 40;
bag.iguanas ??= 0;
function sellIguanas() {
  if (!bag.iguanas) return toast('You have no iguanas to sell. Shoot or punch some, then walk over them to pick them up.');
  const earned = bag.iguanas * IGUANA_PRICE;
  toast(`Big Al buys your ${bag.iguanas} iguana${bag.iguanas > 1 ? 's' : ''} for G$ ${earned}.`);
  sfx('coin');
  money += earned;
  bag.iguanas = 0;
  showMoney(); showBag(); persist(); drawShop();
}
const drops = []; // bundles of cash lying on the ground
const billMaterial = new THREE.MeshStandardMaterial({ color: 0x4f9a55, roughness: 0.8 });
const bandMaterial = new THREE.MeshStandardMaterial({ color: 0xeee6c8, roughness: 0.8 });
function dropCash(at, fixed) {
  const amount = fixed ?? [0, 1, 5, 10][Math.floor(Math.random() * 4)];
  if (!amount) return toast('They had no money on them.');
  const mesh = new THREE.Group();
  mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04 + amount * 0.006, 0.16), billMaterial));
  mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045 + amount * 0.006, 0.165), bandMaterial));
  mesh.position.set(at.x, at.y + 0.35, at.z);
  scene.add(mesh);
  drops.push({ mesh, amount, life: 90, height: at.y + 0.35 });
}
function updateDrops(dt, time) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i];
    drop.life -= dt;
    drop.mesh.rotation.y += dt * 2;                               // it spins and bobs so you can spot it
    drop.mesh.position.y = drop.height + Math.sin(time * 3 + i) * 0.06;
    const taken = !driving && !boating && near(drop.mesh.position.x, drop.mesh.position.z, 1.2);
    if (taken) {
      sfx('coin');
      money += drop.amount;
      showMoney(); persist();
      toast(`You pick up G$ ${drop.amount}.`);
    }
    if (taken || drop.life <= 0) {
      scene.remove(drop.mesh);
      drops.splice(i, 1);
    }
  }
}
// --- Day and night ---------------------------------------------------------------------
// A full day takes an hour of real time. The sun rises at 6:00 and sets at 18:00; at night the
// moon gives a little blue light, the stars come out, and signs and lamps stand out.
const DAY_SECONDS = 3600; // one hour of real time
let hourNow = saved.clock ?? 8;  // the hour, 0 to 24
let day = saved.day ?? 1;
const sunOffset = SUN_OFFSET.clone(); // where the sun (or moon) is, relative to the player
const clockEl = overlay('left:18px;top:14px;font-weight:bold;font-size:20px;color:#f3e9d2;background:rgba(40,30,20,0.65);padding:6px 14px;border-radius:8px');
const fadeEl = overlay('inset:0;background:#000;opacity:0;transition:opacity 1s');
const isNight = () => hourNow >= 18 || hourNow < 6; // dark: from sunset to sunrise
const SKY = {
  top: [new THREE.Color(0x04060e), new THREE.Color(PALETTE.skyTop)],
  mid: [new THREE.Color(0x0a1124), new THREE.Color(PALETTE.skyMid)],
  horizon: [new THREE.Color(0x141c33), new THREE.Color(PALETTE.skyHorizon)],
  glow: [new THREE.Color(0xcfd8ff), new THREE.Color(PALETTE.sunGlow)],
  light: [new THREE.Color(0x8fa8d8), new THREE.Color(PALETTE.sunLight)],
  dusk: new THREE.Color(0xf29a58), duskLight: new THREE.Color(0xff7a52), noon: new THREE.Color(0xfff2dc),
  shade: [new THREE.Color(0x7388c0), new THREE.Color(PALETTE.shade)], shadeDusk: new THREE.Color(0xe494b4),   // the light from the sky: deep blue at night, rosy at sunset
  bounce: [new THREE.Color(0x4a4a52), new THREE.Color(PALETTE.bounce)],                                        // ...and the light off the ground
};
function updateDaylight(dt) {
  if (testView.has('hour')) hourNow = Number(testView.get('hour')); // ?hour=22 fixes the time
  else hourNow += dt * 24 / DAY_SECONDS;
  if (hourNow >= 24) { hourNow -= 24; day++; }
  const angle = (hourNow - 6) / 12 * Math.PI, height = Math.sin(angle);   // the sun's arc across the sky
  const bright = THREE.MathUtils.smoothstep(height, -0.12, 0.3);        // 0 at night, 1 in full day
  const dusk = bright * (1 - THREE.MathUtils.smoothstep(height, 0.15, 0.6)); // sunrise and sunset
  // The sun by day; the moon, on the opposite arc, by night.
  const up = height > -0.12 ? Math.max(height, 0.08) : Math.max(-height, 0.3);
  const across = height > -0.12 ? Math.cos(angle) : -Math.cos(angle);
  sunOffset.set(-across * 45, up * 48, 26);

  const u = sky.material.uniforms;
  u.top.value.lerpColors(SKY.top[0], SKY.top[1], bright);
  u.mid.value.lerpColors(SKY.mid[0], SKY.mid[1], bright).lerp(SKY.dusk, dusk * 0.35);
  u.horizon.value.lerpColors(SKY.horizon[0], SKY.horizon[1], bright).lerp(SKY.dusk, dusk * 0.8);
  u.glow.value.lerpColors(SKY.glow[0], SKY.glow[1], bright);
  u.sunDir.value.copy(sunOffset).normalize();
  u.night.value = 1 - bright;
  // Twilight: the sky glows for a while before sunrise and after sunset. And every day has its own amount of cloud.
  u.dusk.value = THREE.MathUtils.smoothstep(height, -0.28, 0.02) * (1 - THREE.MathUtils.smoothstep(height, 0.15, 0.6));
  u.sunTrue.value.set(-Math.cos(angle) * 45, height * 48, 26).normalize();
  u.moon.value = height > -0.12 ? 0 : 1;
  const todays = weatherOf(day), wantCover = (todays === 'sunny' ? 0.12 : 0.5) + 0.4 * (Math.abs(Math.sin(day * 91.3 + 4.1) * 7919) % 1);
  u.cover.value += (wantCover - u.cover.value) * Math.min(1, dt * 0.05 + (u.cover.value === 0.3 ? 1 : 0));
  u.overcast.value = storm;
  seaParts.water.material.uniforms.sunDir.value.copy(u.sunDir.value); // (the sparkle on the sea follows the sun, or the moon)
  scene.fog.color.copy(u.horizon.value);
  // The sun's light: nearly white at noon, golden in the afternoon, deep orange as it sets; the moon's is blue.
  sun.color.lerpColors(SKY.light[0], SKY.light[1], bright).lerp(SKY.noon, THREE.MathUtils.smoothstep(height, 0.6, 1) * 0.6).lerp(SKY.duskLight, dusk * 0.85);
  sun.intensity = (0.3 + 2.7 * bright) * (1 - 0.45 * storm) * (1 - 0.2 * dusk);
  const twilight = u.dusk.value * (1 - bright);                        // the sun is down but the sky is still glowing: its light still fills the streets
  skyLight.intensity = (0.28 + 1.42 * bright) * 0.8 + 0.6 * twilight; // (a little less than before: the sky's own picture now lights everything as well, see below)
  skyLight.color.lerpColors(SKY.shade[0], SKY.shade[1], bright).lerp(SKY.shadeDusk, dusk * 0.6);
  skyLight.groundColor.lerpColors(SKY.bounce[0], SKY.bounce[1], bright);
  daylight.value = 0.14 + 0.86 * bright;
  // The sky lights and is mirrored in everything, and its picture is redrawn as the day goes round.
  setEnvironment(Math.round(hourNow * 2) + ':' + Math.round(storm * 4), u.top.value, u.mid.value, u.horizon.value, skyLight.groundColor, u.sunDir.value, bright);
  scene.environmentIntensity = (0.1 + 0.4 * bright + 0.25 * twilight) * (1 - 0.4 * storm);
  bloom.strength = 0.06 + 0.4 * (1 - bright); bloom.threshold = 1.7 - 0.85 * (1 - bright); // (by day almost nothing glows; at night lamps, neon and lit windows do)                                 // lights glow more against the dark
  // Eyes adjust: out of the sun and into a room, or as night comes on, the picture brightens a little, slowly.
  const wantExposure = ceilingAt(player.group.position) < Infinity ? 1.2 : 0.95 + 0.25 * (1 - bright);
  renderer.toneMappingExposure += (wantExposure - renderer.toneMappingExposure) * Math.min(1, dt * 1.1);

  const minutes = Math.floor((hourNow % 1) * 60);
  clockEl.textContent = `Day ${day} · ${String(Math.floor(hourNow)).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// Sleeping: at night, the bed in his house skips straight to 7 in the morning.
const atBed = () => (near(9.2, -27.3, 2.1) && player.group.position.x > 7.1 && player.group.position.z < -24.1) // the old house on Palm Ave
  || (player.group.position.y > city.home.top - 1 && near(city.home.bed.x, city.home.bed.z, 1.9))            // or the penthouse
  || near(airport.home.bed.x, airport.home.bed.z, 2.0);                                                       // or his hut on Jamaica
let sleeping = false;
function trySleep() {
  if (sleeping) return;
  if (!isNight()) return toast('You are not tired yet. You can sleep once it gets dark, at 6 in the evening.');
  sfx('sleep');
  sleeping = true;
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    if (hourNow >= 18) day++;
    hourNow = 7;
    fadeEl.style.opacity = 0;
    sleeping = false;
    persist();
    toast(`You slept until 7:00. Good morning: it is day ${day}.`);
  }, 1300);
}

// Unhealthy habits undo gym work: each one knocks a point off his best stat.
function unhealthy() {
  const best = Object.keys(stats).sort((a, b) => stats[b] - stats[a])[0];
  if (!stats[best]) return '';
  stats[best]--;
  showStats();
  return ` That was unhealthy: your ${best[0].toUpperCase() + best.slice(1)} drops to ${stats[best]}/${MAX_STAT}.`;
}
// --- Crime and punishment -----------------------------------------------------------------
// Hurting or killing someone is a crime. The police then chase him until they catch
// him or lose him. Caught, he pays a fine and spends a while locked in a holding cell.
const WANTED_TIME = 45, FINE = 100;
// Each arrest means longer inside: 1 minute the first time, then 2, 3, 4, and 5 minutes from the fifth arrest on.
let arrests = saved.arrests ?? 0;
const jailMinutes = () => Math.min(5, arrests);
let wanted = 0;  // seconds until the police give up, or 0 if he is not wanted
let stars = 0;   // how badly: one to six
let jailed = 0;  // seconds left in the cell
let arresting = false;
const wantedEl = overlay('display:none;left:18px;top:54px;font-weight:bold;font-size:18px;color:#fff3e0;background:rgba(160,25,15,0.85);padding:5px 14px;border-radius:8px');
// He is taken to whichever station is nearer: Palm Ave's, or Miami's (where the cells are upstairs).
let lockUp = policeStation.userData;
const nearestStation = () => (player.group.position.x > 2300 && player.group.position.z < -500 ? cuba.police : player.group.position.x > 2300 ? airport.police : prison); // Cuba, Kingston, or (anywhere on the mainland) Miami State Prison
// level: how serious it is. An ordinary crime is one star, killing somebody two, killing an officer or cracking the vault three.
// Every further crime while he is already wanted adds a star, up to six. At six, every officer shoots on sight.
let lastCrimeAt = -99;
// Bad people: gang members, muggers, anybody the police already want, and anybody who is attacking him.
// Hurting or killing one of them is not a crime: it is self-defence, or doing the police a favour.
function isBad(who) {
  return !!who && !who.officer && (!!who.gang || !!who.armed || !!who.stabber || !!who.duo || // (the two outside Snappy's start it themselves: nobody minds what happens to them)
     who.state === 'mug' || who.state === 'chase' || who.state === 'strike' || reports.some((one) => one.npc === who && one.kind === 'wanted'));
}
// Who saw it: anybody ordinary within thirty metres who was looking that way, with nothing solid in between (or, for
// a gunshot, anybody near enough to hear it). The people themselves work that out: see alarmNpcs.
const CALL_TIME = 8;
let call911 = null; // { caller, time, level, x, z, retry, said }
const callEl = overlay('display:none;left:18px;top:54px;font-weight:bold;font-size:16px;color:#fff3e0;background:rgba(150,95,10,0.9);padding:5px 14px;border-radius:8px');
const canRing = (one) => !one.away && (one.state === 'idle' || one.state === 'walk' || one.state === 'flee') && npcs.grip?.victim !== one;
// A crime. If the police are after him already, or an officer is near enough to see, they know at once. Otherwise it
// depends on who saw it: nobody, and nothing happens; somebody, and they get their phone out.
function commitCrime(level = 1, loud = false) {
  if (jailed > 0 || arresting) return;
  const here = player.group.position;
  const saw = alarmNpcs(npcs, here.x, here.y, here.z, level, loud).filter(canRing); // (heads turn, whether or not anybody rings)
  if (wanted > 0) return policeKnow(level);
  if ((npcs.officers || []).some((cop) => cop.state !== 'dead' && Math.abs(cop.group.position.y - here.y) < 4 && Math.hypot(cop.group.position.x - here.x, cop.group.position.z - here.z) < 45)) return policeKnow(level);
  if (call911) { call911.level = Math.max(call911.level, level); for (const one of saw) if (!call911.saw.includes(one)) call911.saw.push(one); if (!call911.caller) call911.retry = Math.min(call911.retry, 0.6); return; } // (one is ringing them already; this just makes it worse)
  if (!saw.length) { if (gameTime - (commitCrime.toldAt ?? -99) > 8) { commitCrime.toldAt = gameTime; toast('Nobody saw that.'); } return; }
  call911 = { caller: saw[Math.min(saw.length - 1, Math.floor(Math.random() * 2))], time: 0, level, x: here.x, z: here.z, y: here.y, retry: 0, said: 0, saw, tried: [] };
  call911.tried.push(call911.caller);
  call911.caller.hungUp = false;
  sfx('error');
  toast(`${call911.caller.name || 'Somebody'} saw that, and is ringing the police! Stop them before the call goes through.`);
}
function updateWitness(dt) {
  callEl.style.display = call911 && wanted <= 0 ? 'block' : 'none';
  if (!call911) return;
  if (wanted > 0 || jailed > 0 || arresting || downed) { call911 = null; return; }
  const who = call911.caller;
  if (!who) { // the call was cut off: does anybody else who saw it pick up a phone?
    callEl.textContent = '📞 Call cut off…';
    if ((call911.retry -= dt) > 0) return;
    const next = call911.saw.find((one) => canRing(one) && !call911.tried.includes(one));
    if (!next) { call911 = null; return toast('Nobody else saw it. Nobody rings the police.'); }
    Object.assign(call911, { caller: next, time: 0, said: 0 });
    call911.tried.push(next);
    next.hungUp = false;
    return toast(`${next.name || 'Somebody else'} saw it too, and is ringing the police now!`);
  }
  if (who.away || who.state === 'dead' || who.hungUp || who.state === 'chase' || who.state === 'strike' || npcs.grip?.victim === who) { // stopped: knocked down, throttled, scared off or sent running
    call911.caller = null;
    call911.retry = 2.2;
    return toast('You stopped the call.');
  }
  who.calling = 0.3;
  who.approach = 0;
  call911.time += dt;
  if (call911.said === 0) { call911.said = 1; speak(who, 'Hello, police? I just saw a crime!', 3); }
  else if (call911.said === 1 && call911.time > 3) { call911.said = 2; speak(who, 'Yes! He is right here. Hurry!', 3); }
  callEl.textContent = `📞 ${who.name || 'A witness'} is ringing the police… ${Math.max(0, CALL_TIME - call911.time).toFixed(0)}`;
  if (call911.time >= CALL_TIME) { const level = call911.level; call911 = null; policeKnow(level); }
}
// The police know: by a call, an alarm, a camera, or their own eyes.
function policeKnow(level = 1) {
  if (jailed > 0 || arresting) return;
  call911 = null;
  if (wanted <= 0) toast('That is a crime! The police are coming for you.');
  const more = wanted > 0 && gameTime - lastCrimeAt > 2 ? 1 : 0;
  lastCrimeAt = gameTime;
  const before = stars;
  stars = Math.min(6, Math.max(stars + more, level));
  if (stars === 6 && before < 6) { sfx('error'); toast('SIX STARS. Every officer in the city has orders to shoot you on sight.'); }
  wanted = WANTED_TIME + stars * 15; // the more stars, the longer they keep looking
}
// When the police have him in sight they call through the megaphone for him to stop. If he
// stands still with empty hands they walk up and arrest him. If he runs, drives off or has a
// weapon out, that is resisting arrest: they warn him once more, and then they shoot.
let resist = 0, policeWarned = false, resisting = false, copShot = 0, lastStood = null;
function updatePoliceFire(dt) {
  const here = player.group.position;
  const moved = lastStood ? Math.hypot(here.x - lastStood.x, here.z - lastStood.z) / Math.max(dt, 1e-4) : 0;
  lastStood = { x: here.x, z: here.z };
  if (downed) { wanted = 0; stars = 0; }
  if (wanted <= 0 || jailed > 0 || arresting || downed) { resist = 0; policeWarned = resisting = false; return; }
  let cop = null, range = 42;
  for (const one of npcs.officers || []) {
    const distance = Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z);
    if (one.state !== 'dead' && distance < range && Math.abs(one.group.position.y - here.y) < 3) { range = distance; cop = one; }
  }
  if (!cop) { resist = Math.max(0, resist - dt); return; }
  if (!policeWarned) {
    policeWarned = true;
    sfx('megaphone');
    speak(cop, 'POLICE! STOP RIGHT THERE! HANDS WHERE I CAN SEE THEM!', 5);
    toast('Police megaphone: "STOP! Stand still with your hands empty and you will not be hurt."');
  }
  const defiant = moved > 0.8 || gun.equipped || knifeOut || driving || !!boating;
  resist = defiant ? resist + dt : Math.max(0, resist - dt * 2);
  const patience = stars >= 6 ? 0.3 : stars >= 3 ? 1.5 : 4; // at three stars and up they do not wait long; at six they do not wait at all
  if (resist <= 0) resisting = false;
  if (resist < patience) return;
  if (!resisting) {
    resisting = true;
    stars = Math.max(stars, 2);
    copShot = 1.4;
    sfx('megaphone');
    speak(cop, 'YOU ARE RESISTING ARREST! STOP OR WE SHOOT!', 5);
    toast('Police megaphone: "YOU ARE RESISTING ARREST! STOP OR WE WILL SHOOT!"');
  }
  copShot -= dt;
  if (copShot > 0) return;
  copShot = Math.max(stars >= 6 ? 0.22 : 0.35, 1.1 - stars * 0.15); // more stars, faster fire
  sfx('shot');
  puffSpot.set(cop.group.position.x, cop.group.position.y + 1.4, cop.group.position.z);
  emitSmoke(gun, puffSpot, 0.5);
  const aimed = THREE.MathUtils.clamp(0.8 - range / 55, 0.12, 0.7) * (driving || boating ? 0.45 : 1) * (moved > 5 ? 0.7 : 1);
  if (Math.random() < aimed) { if (health - 9 <= 0) deathCause = 'The police shot you for resisting arrest.'; hurtPlayer(7 + stars * 2); }
}
function arrest() {
  if (arresting || jailed > 0) return;
  arresting = true;
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    if (driving) { // hauled out of the truck
      driving = false;
      setEngine(truck, false);
      truck.speed = 0;
      player.group.visible = true;
    }
    gun.equipped = false;
    const fine = Math.min(money, FINE);
    money -= fine;
    showMoney();
    const days = stars >= 4 ? 2 : 1; // an ordinary offence is a day inside; a serious one (four stars or more) is two
    wanted = 0;
    stars = 0;
    arrests++;
    sfx('cell');
    jailed = days * DAY_SECONDS;
    arresting = false;
    lockUp = nearestStation();
    player.group.position.copy(lockUp.cell);
    player.group.rotation.y = 0;
    cam.yaw = Math.PI;
    fadeEl.style.opacity = 0;
    persist();
    toast(`Arrested! You are fined G$ ${fine} and sentenced to ${days === 1 ? 'one day' : 'two days'} in the cells (${days} hour${days > 1 ? 's' : ''} of real time), or G$ ${BAIL} bail. This is arrest number ${arrests}.`);
  }, 1100);
}
// Bail: pay to walk out of the cells straight away.
const BAIL = 150;
function payBail() {
  // Bail comes out of whatever he has: cash first, then the bank, then Jamaican dollars. With
  // nothing at all, the sergeant lets him go anyway rather than feed him.
  let how;
  if (money >= BAIL) { money -= BAIL; how = `You pay G$ ${BAIL} bail and walk free.`; }
  else if (bank >= BAIL) { bank -= BAIL; how = `G$ ${BAIL} bail is taken from your bank account, and you walk free.`; }
  else if (jmoney >= BAIL * 150) { jmoney -= BAIL * 150; how = `You pay bail in Jamaican dollars (J$ ${(BAIL * 150).toLocaleString('en-US')}) and walk free.`; }
  else how = 'You turn out your empty pockets. The sergeant sighs. "Go on, get out. I am not feeding you." You walk free.';
  showMoney();
  sfx('buy');
  jailed = 0;
  player.group.position.copy(lockUp.release);
  cam.yaw = 0;
  persist();
  toast(how);
}
function updatePolice(dt) {
  if (testView.has('crime') && gameTime > 3 && !updatePolice.crimed) { updatePolice.crimed = true; commitCrime(Number(testView.get('crime')) || 1, testView.has('loud')); console.log('TEST crime: ' + (call911 ? 'caller ' + call911.caller.name + ', saw ' + call911.saw.length : 'nobody saw') + ', noticed ' + npcs.filter((one) => one.notice).length); } // ?crime: a crime where he stands
  if (testView.has('wanted') && wanted <= 0 && jailed <= 0 && !arresting && !updatePolice.done) { updatePolice.done = true; policeKnow(Number(testView.get('wanted')) || 1); } // ?wanted starts a chase
  if (testView.has('jail') && !updatePolice.done) { updatePolice.done = true; jailed = 999; lockUp = testView.get('jail') === 'kingston' ? airport.police : testView.get('jail') === 'miami' ? miamiPD.userData : testView.get('jail') === 'palm' ? policeStation.userData : prison; player.group.position.copy(lockUp.cell); }
  if (wanted > 0) {
    // The search only winds down while no officer is close.
    const close = (npcs.officers || []).some((cop) => cop.state !== 'dead' && near(cop.group.position.x, cop.group.position.z, 25));
    if (!close) wanted -= dt;
    if (wanted <= 0) { wanted = 0; stars = 0; toast('The police have lost you.'); }
  }
  if (jailed > 0) {
    jailed -= dt;
    if (jailed <= 0) {
      jailed = 0;
      player.group.position.copy(lockUp.release);
      cam.yaw = 0;
      toast('You are released. Stay out of trouble.');
    }
  }
  wantedEl.style.display = wanted > 0 || jailed > 0 ? 'block' : 'none';
  wantedEl.innerHTML = jailed > 0 ? `IN THE CELLS · released in ${Math.floor(Math.ceil(jailed) / 60)}:${String(Math.ceil(jailed) % 60).padStart(2, '0')}  ·  press E to pay G$ ${BAIL} bail` : `<span style="color:#ffd75a;letter-spacing:2px">${'★'.repeat(stars)}</span><span style="opacity:0.35;letter-spacing:2px">${'★'.repeat(6 - stars)}</span> &nbsp;${resisting ? 'RESISTING ARREST' : 'WANTED'}`;
}
// --- Health -------------------------------------------------------------------------------
// Getting shot costs health. It comes back slowly if he stays out of trouble. At zero
// he passes out and wakes up back on Palm Ave with a doctor's bill.
let health = 100, lastHurtAt = -99, downed = false;
let deathCause = ''; // what to say killed him, when it wasn't a bullet
const healthEl = overlay('left:18px;top:94px');
function showHealth() {
  healthEl.innerHTML = `<div style="width:170px;height:14px;background:rgba(0,0,0,0.55);border-radius:7px;overflow:hidden;border:1px solid rgba(255,255,255,0.35)">
    <div style="width:${health}%;height:100%;background:${health > 35 ? '#5fc46a' : '#e0452f'}"></div></div>`;
}
showHealth();
function hurtPlayer(amount) {
  if (downed || jailed > 0 || arresting) return;
  health = Math.max(0, health - amount);
  lastHurtAt = gameTime;
  hurt = 1;
  bleed();
  showHealth();
  if (amount > 3 && health > 0) ruSay(RU_HURT, 0.5);
  if (health > 0) return;
  downed = true;
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    if (driving) { driving = false; setEngine(truck, false); truck.speed = 0; player.group.visible = true; }
    if (boating) { setEngine(boating, false); boating.speed = 0; boating = null; }
    const bill = money; // everything in his pockets is gone. What is in the bank is safe.
    money = 0;
    jmoney = 0;
    Object.assign(ill, { food: 0, dengue: 0, leg: false, arm: false }); // (whoever picked him up patched him up)
    showIll();
    showMoney();
    health = 100;
    showHealth();
    downed = false;
    // He comes round at whichever home is nearer: outside his hut if he was on or near Jamaica, outside Aqua Tower otherwise.
    player.group.position.copy(player.group.position.x > 2200 ? airport.home.door : city.home.street);
    fadeEl.style.opacity = 0;
    persist();
    toast((deathCause ? deathCause + ' ' : '') + (bill ? `You died and lost the G$ ${bill.toLocaleString('en-US')} you were carrying. ${bank ? `Your G$ ${bank.toLocaleString('en-US')} in the bank is safe.` : 'Next time, put your money in a cash machine first.'}` : 'You died, but you had no cash on you to lose.'));
    deathCause = '';
  }, 1300);
}
function healOverTime(dt) {
  if (health >= 100 || downed || gameTime - lastHurtAt < 6 || ill.food > 0 || ill.dengue > 0) return; // (no getting better by himself while he is ill)
  health = Math.min(100, health + 4 * dt);
  showHealth();
}
// --- Blood ----------------------------------------------------------------------------------
// Kept restrained and realistic. A bullet leaves a dark, wet stain soaking into his
// clothes at the wound, a brief fine mist at the moment of impact, and a few small
// stains on the ground. Nothing sprays and nothing covers the screen.

// A blood stain painted in code: an uneven dark clot, thinner and redder toward its
// ragged edge, with a few specks thrown off it and (on clothes) a run dripping down.
function bloodStain(withRun) {
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const blob = (x, y, r, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const lobes = 5 + Math.floor(Math.random() * 3), tilt = Math.random() * 6;
  const reach = (angle) => 20 + 9 * Math.sin(angle * lobes + tilt) + 5 * Math.sin(angle * 2 + tilt * 2); // the ragged outline
  for (let i = 0; i < 260; i++) {                    // thin outer soak
    const angle = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * reach(angle);
    blob(64 + Math.cos(angle) * r, 58 + Math.sin(angle) * r, 3 + Math.random() * 5, 'rgba(92,9,7,0.2)');
  }
  for (let i = 0; i < 120; i++) {                    // thick dark middle
    const angle = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * reach(angle) * 0.55;
    blob(64 + Math.cos(angle) * r, 58 + Math.sin(angle) * r, 2.5 + Math.random() * 4, 'rgba(30,3,3,0.3)');
  }
  for (let i = 0; i < 7; i++) {                      // specks thrown off it
    const angle = Math.random() * Math.PI * 2, r = 34 + Math.random() * 18;
    blob(64 + Math.cos(angle) * r, 58 + Math.sin(angle) * r, 0.8 + Math.random() * 1.8, 'rgba(70,6,5,0.85)');
  }
  if (withRun) {                                     // a run or two trickling down
    for (let run = 0; run < 1 + Math.floor(Math.random() * 2); run++) {
      const x = 56 + Math.random() * 16, length = 22 + Math.random() * 32, width = 2 + Math.random() * 1.6;
      ctx.fillStyle = 'rgba(52,5,4,0.85)';
      ctx.fillRect(x - width / 2, 62, width, length);
      blob(x, 62 + length, width * 0.85, 'rgba(40,4,3,0.9)');
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Low roughness makes it catch the light like something wet.
  return new THREE.MeshStandardMaterial({ map: texture, transparent: true, depthWrite: false, roughness: 0.22, polygonOffset: true, polygonOffsetFactor: -4 });
}
const clothStains = [bloodStain(true), bloodStain(true), bloodStain(true)];
const groundStains = [bloodStain(false), bloodStain(false), bloodStain(false)];
const stainShape = new THREE.PlaneGeometry(1, 1);

// Stains on his clothes, at the wounds. They stay until he has healed.
const wounds = [];
function addWound() {
  const chest = player.bones?.spine2;
  if (!chest || wounds.length >= 5) return;
  const wound = new THREE.Mesh(stainShape, clothStains[wounds.length % clothStains.length]);
  const size = 0.1 + Math.random() * 0.05;
  wound.scale.set(size, size * 1.15, 1);
  wound.position.set((Math.random() - 0.5) * 0.2, -0.04 + Math.random() * 0.18, 0.138 + wounds.length * 0.0015);
  chest.add(wound);
  wounds.push(wound);
}
function clearWounds() {
  for (const wound of wounds) wound.parent?.remove(wound);
  wounds.length = 0;
}

// Small stains on the ground. Each dries darker and fades away after a while.
const spots = Array.from({ length: 18 }, (_, i) => {
  const spot = new THREE.Mesh(stainShape, groundStains[i % groundStains.length].clone());
  spot.rotation.x = -Math.PI / 2;
  spot.visible = false;
  spot.renderOrder = 2;
  spot.userData.life = 0;
  scene.add(spot);
  return spot;
});
let nextSpot = 0, dripTimer = 0;
function stainGround(x, y, z, size) {
  const spot = spots[nextSpot++ % spots.length];
  spot.position.set(x, y + 0.03, z);
  spot.rotation.z = Math.random() * Math.PI * 2;
  spot.scale.set(size, size, 1);
  spot.userData.life = 45;
  spot.visible = true;
}
const mistSpot = new THREE.Vector3();
// Somebody who has taken five blows or more bleeds properly: a spray, and a pool spreading on the ground.
let blowsOnMe = 0;
// Blood goes on dripping from somebody who has been properly hurt, wherever they go; and it pools under them when
// they are down. Teeth, knocked out, skitter away across the ground. And the thing from the cell takes a moment over it.
const bleeders = [], teeth = [];
let goreTick = 0, mauled = 0, maulTick = 0;
function spitTeeth(target, from) {
  const head = target.group.position, dx = head.x - from.x, dz = head.z - from.z, far = Math.hypot(dx, dz) || 1;
  for (let n = 0, many = 1 + (Math.random() < 0.4 ? 1 : 0); n < many; n++) {
    let tooth = teeth.find((one) => one.rest > 25);
    if (!tooth) { if (teeth.length >= 14) return; tooth = { mesh: new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.016, 0.009), new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.3 })), v: new THREE.Vector3(), rest: 0, floor: 0, spin: 0 }; scene.add(tooth.mesh); teeth.push(tooth); }
    const side = (Math.random() - 0.5) * 2.4;
    tooth.mesh.position.set(head.x, head.y + 1.55, head.z);
    tooth.mesh.visible = true;
    tooth.v.set((dx / far) * (1.6 + Math.random() * 1.8) - (dz / far) * side, 1.4 + Math.random() * 1.6, (dz / far) * (1.6 + Math.random() * 1.8) + (dx / far) * side);
    Object.assign(tooth, { rest: 0, floor: head.y + 0.008, spin: 20 + Math.random() * 20, bounced: 0 });
  }
}
function updateGore(dt) {
  for (const tooth of teeth) {
    if (!tooth.mesh.visible) continue;
    if (tooth.bounced < 3) {
      tooth.v.y -= 9.8 * dt;
      tooth.mesh.position.addScaledVector(tooth.v, dt);
      tooth.mesh.rotation.x += tooth.spin * dt; tooth.mesh.rotation.z += tooth.spin * 0.7 * dt;
      if (tooth.mesh.position.y <= tooth.floor) { tooth.mesh.position.y = tooth.floor; tooth.v.y *= -0.35; tooth.v.x *= 0.5; tooth.v.z *= 0.5; tooth.bounced++; }
    } else if ((tooth.rest += dt) > 30) tooth.mesh.visible = false;
  }
  if ((goreTick -= dt) <= 0) {
    goreTick = 0.9;
    for (let i = bleeders.length - 1; i >= 0; i--) {
      const one = bleeders[i], at = one.group.position;
      if (one.away || gameTime - (one.blowAt ?? -99) > 50) { one.pooled = 0; bleeders.splice(i, 1); continue; }
      if (Math.hypot(at.x - player.group.position.x, at.z - player.group.position.z) > 50) continue;
      if (one.state === 'dead') { one.pooled = (one.pooled || 0) + 1; if (one.pooled <= 7) stainGround(at.x + (Math.random() - 0.5) * 0.5, at.y, at.z + (Math.random() - 0.5) * 0.5, 0.2 + one.pooled * 0.07); } // it spreads under them
      else stainGround(at.x + (Math.random() - 0.5) * 0.3, at.y, at.z + (Math.random() - 0.5) * 0.3, 0.04 + Math.random() * 0.05);
    }
  }
  if (mauled > 0) { // it has him down
    const at = player.group.position;
    mauled -= dt;
    hurt = 1;
    if ((maulTick -= dt) <= 0) {
      maulTick = 0.2;
      emitBloodMist(gun, mistSpot.set(at.x, at.y + 0.5, at.z));
      stainGround(at.x + (Math.random() - 0.5) * 1.2, at.y, at.z + (Math.random() - 0.5) * 1.2, 0.2 + Math.random() * 0.35);
      playStrike(Math.random() < 0.5 ? 'punch' : 'heavy');
      cam.yaw += (Math.random() - 0.5) * 0.05;
    }
    if (mauled <= 0) { deathCause = 'You opened the cell. Specimen 7 had not been fed.'; hurtPlayer(9999); }
  }
}
function bloody(target) {
  target.blows = (gameTime - (target.blowAt ?? -99) > 60 ? 0 : target.blows || 0) + 1; // (a minute without being hit and the count starts again)
  target.blowAt = gameTime;
  const at = target.group.position;
  bloodyFace(target, target.blows);                                          // it shows on their face, a little more each time
  if (target.blows >= 2) stainGround(at.x + (Math.random() - 0.5) * 0.5, at.y, at.z + (Math.random() - 0.5) * 0.5, 0.05 + Math.min(0.12, target.blows * 0.015)); // and spots the pavement
  if (target.blows >= 3 && !bleeders.includes(target)) bleeders.push(target);
  if (target.blows < 5) return;
  emitBloodMist(gun, mistSpot.set(at.x, at.y + 1.3, at.z));
  for (let i = 0; i < 3; i++) stainGround(at.x + (Math.random() - 0.5) * 0.9, at.y, at.z + (Math.random() - 0.5) * 0.9, 0.22 + Math.random() * 0.3 + Math.min(0.3, (target.blows - 5) * 0.05));
}
function bleed() {
  const at = player.group.position;
  if (++blowsOnMe >= 5) { // he has taken five: now it really shows
    emitBloodMist(gun, mistSpot.set(at.x, at.y + 1.45, at.z));
    for (let i = 0; i < 3; i++) stainGround(at.x + (Math.random() - 0.5) * 0.9, at.y, at.z + (Math.random() - 0.5) * 0.9, 0.22 + Math.random() * 0.3);
  }
  addWound();
  emitBloodMist(gun, mistSpot.set(at.x, at.y + 1.25, at.z));
  for (let i = 0; i < 2; i++) stainGround(at.x + (Math.random() - 0.5) * 0.7, at.y, at.z + (Math.random() - 0.5) * 0.7, 0.12 + Math.random() * 0.16);
}
function updateBlood(dt) {
  for (const spot of spots) {
    if (!spot.visible) continue;
    spot.userData.life -= dt;
    spot.material.opacity = Math.min(1, spot.userData.life / 8);
    if (spot.userData.life <= 0) spot.visible = false;
  }
  // Badly hurt: the odd drip marks where he has been. Fully healed: the stains are gone.
  dripTimer -= dt;
  if (health < 45 && !downed && dripTimer <= 0 && wounds.length && !driving && !boating) {
    dripTimer = 0.9;
    const at = player.group.position;
    stainGround(at.x + (Math.random() - 0.5) * 0.25, at.y, at.z + (Math.random() - 0.5) * 0.25, 0.05 + Math.random() * 0.05);
  }
  if (health >= 100 && wounds.length) clearWounds();
  if (health >= 100) blowsOnMe = 0;
}
// --- Fishing ------------------------------------------------------------------------------
// Cast from the stern of the fishing boat while she is tied up, or from the wheel when
// she is stopped out at sea (the further out, the bigger the fish). E casts; when the
// float dips, E again hooks it. The catch goes in the hold and sells at the beach stall.
const HOLD = 20; // how many fish he can carry
bag.fish ??= [];
createFishStall(scene, 927, 67);
const fishingLine = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
  new THREE.LineBasicMaterial({ color: 0xe9e6dc, transparent: true, opacity: 0.8 })
);
fishingLine.frustumCulled = false;
const bobber = new THREE.Group(); // a red and white float
bobber.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0352b, roughness: 0.4 })));
const bobberTop = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.4 }));
bobber.add(bobberTop);
fishingLine.visible = bobber.visible = false;
scene.add(fishingLine, bobber);
const catchEl = overlay('display:none;left:50%;top:62%;transform:translateX(-50%);text-align:center;font-size:19px;color:#f3e9d2;background:rgba(18,34,46,0.88);padding:10px 24px;border-radius:10px;border:1px solid rgba(243,233,210,0.5)');
let fishingState = null; // { phase: 'wait' | 'bite' | 'show', timer }
let shownFish = null;
const rodTip = new THREE.Vector3(), floatSpot = new THREE.Vector3();
const atStern = () => {
  if (!seaParts.fishing.moored || player.group.position.y < 0.5) return false;
  const stern = onBoat(seaParts.fishing, 0, -5.9);
  return near(stern.x, stern.z, 1.8);
};
const fishingSpot = () => (boating ? !!boating.fishing && Math.abs(boating.speed) < 1.5 : !driving && atStern());
const atStall = () => !driving && !boating && near(929.6, 67, 2.4);
const holdValue = () => bag.fish.reduce((sum, fish) => sum + fish.price, 0);
function castLine() {
  if (bag.fish.length >= HOLD) return toast(`Your hold is full (${HOLD} fish). Sell them at the fish stall on the beach.`);
  fishingState = { phase: 'wait', timer: 3 + Math.random() * 6 };
  sfx('whoosh');
}
function landFish(forceSize, forceIndex) {
  const caught = rollCatch(seaParts.fishing.group.position.x - seaParts.shoreX, forceSize, forceIndex);
  const weight = caught.weight < 10 ? caught.weight.toFixed(1) : Math.round(caught.weight);
  bag.fish.push({ name: caught.spec.name, size: caught.size, weight: Number(weight), price: caught.price });
  showBag(); persist();
  sfx('levelup');
  // Hold it up in front of the camera to admire.
  shownFish = makeFish(caught.spec);
  shownFish.scale.setScalar(SHOW_LENGTH[caught.size]);
  shownFish.position.set(0, 0.05, -1.25);
  camera.add(shownFish);
  catchEl.innerHTML = `<b style="font-size:24px">${caught.spec.name}</b><br>${caught.size[0].toUpperCase() + caught.size.slice(1)} fish &nbsp;·&nbsp; ${weight} kg &nbsp;·&nbsp; worth <b>G$ ${caught.price}</b>`;
  catchEl.style.display = 'block';
  fishingState = { phase: 'show', timer: testView.has('fish') ? 9999 : 4.5 };
}
function reelIn() {
  if (fishingState.phase === 'show') return;
  if (fishingState.phase === 'wait') { fishingState = null; return toast('You reel in. Nothing on the hook yet.'); }
  landFish();
}
function sellFish() {
  if (!bag.fish.length) return toast('You have no fish to sell. Cast a line from the fishing boat at the end of the pier.');
  const total = holdValue(), count = bag.fish.length, best = bag.fish.reduce((a, b) => (b.price > a.price ? b : a));
  sfx('coin');
  money += total;
  bag.fish = [];
  showMoney(); showBag(); persist();
  toast(`The fishmonger buys your ${count} fish for G$ ${total.toLocaleString('en-US')}. Best of the lot: the ${best.name} (${best.weight} kg) at G$ ${best.price}.`);
}
function updateFishing(dt, time) {
  if (testView.has('fish') && !fishingState && player.bones) landFish(testView.get('fish'), Number(testView.get('n') || 0)); // ?fish=big&n=4 shows one fish
  fishingLine.visible = bobber.visible = !!fishingState && fishingState.phase !== 'show';
  if (!fishingState) return;
  fishingState.timer -= dt;
  if (fishingState.phase === 'show') {
    shownFish.rotation.y = Math.sin(time * 0.8) * 0.9; // turning slowly to show both sides
    shownFish.rotation.z = Math.sin(time * 1.7) * 0.05;
    if (fishingState.timer <= 0) {
      camera.remove(shownFish);
      shownFish = null;
      catchEl.style.display = 'none';
      fishingState = null;
    }
    return;
  }
  if (!(boating ? !!boating.fishing && Math.abs(boating.speed) < 3 : atStern())) { fishingState = null; return; } // wandered off or got under way
  // The line runs from the tip of a stern rod to the float bobbing behind the boat.
  const boat = seaParts.fishing.group, bite = fishingState.phase === 'bite';
  boat.localToWorld(rodTip.set(0.8, 3.6, -7.3));
  boat.localToWorld(floatSpot.set(0.8, 0, -12.5));
  floatSpot.y = 0.2 + (bite ? -0.13 + Math.sin(time * 34) * 0.05 : Math.sin(time * 2.2) * 0.03);
  bobber.position.copy(floatSpot);
  const points = fishingLine.geometry.attributes.position;
  points.setXYZ(0, rodTip.x, rodTip.y, rodTip.z);
  points.setXYZ(1, floatSpot.x, floatSpot.y, floatSpot.z);
  points.needsUpdate = true;
  if (!bite && fishingState.timer <= 0) {
    fishingState = { phase: 'bite', timer: 1.8 };
    sfx('splash');
  } else if (bite && fishingState.timer <= 0) {
    fishingState = null;
    toast('Too slow: it got away!');
  }
}
// --- The automatic fishing pole -------------------------------------------------------------
// The big boom on the fishing boat fishes by itself. T switches it on and off from
// anywhere aboard. It lowers its hook into the sea, and every so often winds a fish
// up out of the water and drops it in the hold, until the hold is full.
const pole = { on: false, phase: 'down', timer: 0, hookY: seaParts.fishing.rig.stowed, catch: null, fish: null };
const aboardBoat = () => (boating ? !!boating.fishing : !driving && seaParts.fishing.moored && player.group.position.y > 0.5
  && player.group.position.x > seaParts.boatBox.minX && player.group.position.x < seaParts.boatBox.maxX
  && player.group.position.z > seaParts.boatBox.minZ && player.group.position.z < seaParts.boatBox.maxZ);
function toggleAutoPole() {
  if (!aboardBoat()) return;
  if (!pole.on && bag.fish.length >= HOLD) return toast(`Your hold is full (${HOLD} fish). Sell them at the fish stall on the beach first.`);
  pole.on = !pole.on;
  sfx('click');
  if (pole.on) { pole.phase = 'down'; pole.timer = 4 + Math.random() * 4; }
  toast(pole.on ? 'Automatic fishing pole ON. It will keep landing fish until the hold is full.' : 'Automatic fishing pole OFF.');
}
function dropPoleFish() {
  if (pole.fish) pole.fish.parent?.remove(pole.fish);
  pole.fish = pole.catch = null;
}
function updateAutoPole(dt) {
  if (testView.has('pole') && !pole.on && player.bones) { pole.on = true; pole.phase = 'down'; pole.timer = 1; } // ?pole switches it on
  const rig = seaParts.fishing.rig;
  let wantY = rig.stowed, windSpeed = 3;
  if (!pole.on) {
    if (pole.fish) dropPoleFish();
  } else if (pole.phase === 'down') {         // hook in the water, waiting
    wantY = -0.7;
    if (pole.hookY < -0.5) pole.timer -= dt;
    if (pole.timer <= 0) {
      const caught = rollCatch(seaParts.fishing.group.position.x - seaParts.shoreX);
      pole.catch = caught;
      pole.fish = makeFish(caught.spec);
      const length = SHOW_LENGTH[caught.size] * 1.25;
      pole.fish.scale.setScalar(length);
      pole.fish.rotation.z = Math.PI / 2;      // hanging by its mouth, tail down
      pole.fish.position.y = -0.2 - length / 2;
      rig.hook.add(pole.fish);
      pole.phase = 'haul';
      sfx('splash');
    }
  } else if (pole.phase === 'haul') {          // winding the fish up out of the water
    wantY = 3.0;
    windSpeed = 2.0;
    if (pole.hookY >= 2.95) {
      const caught = pole.catch, weight = caught.weight < 10 ? caught.weight.toFixed(1) : Math.round(caught.weight);
      bag.fish.push({ name: caught.spec.name, size: caught.size, weight: Number(weight), price: caught.price });
      showBag(); persist();
      sfx('coin');
      toast(`The automatic pole lands a ${caught.spec.name}: ${caught.size}, ${weight} kg, worth G$ ${caught.price}. (${bag.fish.length}/${HOLD} in the hold)`);
      pole.phase = 'hold';
      pole.timer = 1.6;
    }
  } else {                                     // showing the fish off for a moment, then back down
    wantY = 3.0;
    pole.timer -= dt;
    if (pole.fish) pole.fish.rotation.y += dt * 1.5;
    if (pole.timer <= 0) {
      dropPoleFish();
      if (bag.fish.length >= HOLD) { pole.on = false; toast('The hold is full. The automatic pole switches itself off.'); }
      pole.phase = 'down';
      pole.timer = 5 + Math.random() * 6;
    }
  }
  const move = THREE.MathUtils.clamp(wantY - pole.hookY, -windSpeed * dt, windSpeed * dt);
  pole.hookY += move;
  rig.hook.position.y = pole.hookY;
  rig.cable.scale.y = Math.max(0.05, rig.tip.y - pole.hookY);
}
// --- Home ------------------------------------------------------------------------------------
// He lives in Miami now: the penthouse on top of Aqua Tower. The lift in the lobby
// goes up to it. The game starts there, and that is where he sleeps.
const home = city.home;
const liftAt = () => {
  const p = player.group.position;
  if (driving || boating) return null;
  if (p.y < 3 && near(home.lobbyLift.x, home.lobbyLift.z, 1.7)) return 'up';
  if (p.y > home.top - 1 && near(home.homeLift.x, home.homeLift.z, 1.7)) return 'down';
  return null;
};
function rideLift() {
  const way = liftAt();
  if (!way) return;
  sfx('door');
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    player.group.position.copy(way === 'up' ? home.homeLift : home.lobbyLift);
    player.group.rotation.y = home.facing;
    cam.yaw = home.facing + Math.PI;
    fadeEl.style.opacity = 0;
    toast(way === 'up' ? 'Penthouse. Welcome home.' : 'Lobby.');
  }, 900);
}
// --- Lucky Palm Casino -------------------------------------------------------------------------
// The slot machines and the roulette table take Gator Bucks and pay out Gator Bucks.
const casino = city.casino;
const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣', '🐊'];
const SYMBOL_ODDS = [5, 5, 4, 3, 2, 1];        // out of 20: cherries come up most, the gator hardly ever
const TRIPLE = [4, 4, 10, 20, 50, 200];        // what three of a kind pays, times the bet
const SLOT_BETS = [10, 50, 100], STAKES = [10, 50, 100, 500];
const ROULETTE_BETS = [
  ['Red', (n) => REDS.has(n), 2], ['Black', (n) => n > 0 && !REDS.has(n), 2],
  ['Odd', (n) => n % 2 === 1, 2], ['Even', (n) => n > 0 && n % 2 === 0, 2],
  ['Low (1 to 18)', (n) => n >= 1 && n <= 18, 2], ['High (19 to 36)', (n) => n >= 19, 2],
  ['One number', (n) => n === luckyNumber, 36],
];
let casinoOpen = null;                          // 'slot' or 'roulette' while he is playing
let stake = 1, luckyNumber = 7, spin = null, casinoNote = '', casinoNet = 0, casinoTested = false;
let reelsShown = [4, 4, 4], lastNumber = 0, redraw = 0;
let compDay = saved.compDay ?? 0;
const rollReel = () => { let r = Math.random() * 20; for (let i = 0; i < 6; i++) { r -= SYMBOL_ODDS[i]; if (r < 0) return i; } return 0; };
const numberName = (n) => `${n} ${n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black'}`;
const gs = (amount) => `G$ ${amount.toLocaleString('en-US')}`;

function casinoSpot() {
  const p = player.group.position;
  if (driving || boating || p.y > 3) return null;
  if (casino.slots.some((slot) => near(slot.x, slot.z, 0.75))) return 'slot';
  if (near(casino.table.x, casino.table.z, 2.7)) return 'roulette';
  if (near(casino.cage.x, casino.cage.z, 2.0)) return 'cage';
  return null;
}
function drawCasino() {
  const line = 'display:flex;gap:14px;padding:5px 0;border-top:1px solid rgba(243,230,192,0.25)';
  const head = (title) => `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">${title}</div>
    <div style="margin-bottom:8px">You have <b>${gs(money)}</b></div>`;
  const note = `<div style="min-height:24px;margin:8px 0;font-weight:bold;color:#ffe9a0">${casinoNote}</div>`;
  if (casinoOpen === 'slot') {
    shopEl.innerHTML = `${head('Lucky Palm Slots')}
      <div style="font-size:54px;text-align:center;background:#111;border:3px solid #d9a83a;border-radius:10px;padding:6px 0;letter-spacing:14px">${reelsShown.map((s) => SYMBOLS[s]).join('')}</div>${note}
      <div style="${line}"><span style="flex:1">🍒🍒🍒 or 🍋🍋🍋 pays 4× &nbsp;·&nbsp; 🔔🔔🔔 10× &nbsp;·&nbsp; ⭐⭐⭐ 20×<br>7️⃣7️⃣7️⃣ 50× &nbsp;·&nbsp; 🐊🐊🐊 JACKPOT 200×<br>Two cherries pays 2× &nbsp;·&nbsp; any other pair gives your bet back</span></div>
      <div style="margin-top:10px;opacity:0.85">Press 1 to bet G$ 10 &nbsp;·&nbsp; 2 for G$ 50 &nbsp;·&nbsp; 3 for G$ 100 &nbsp;·&nbsp; E to leave</div>`;
  } else if (casinoOpen === 'roulette') {
    const rows = ROULETTE_BETS.map(([name, , pays], i) => `<div style="${line}"><b style="width:26px">${i + 1}</b>
      <span style="flex:1">${i === 6 ? `Number <b>${luckyNumber}</b> only <small>(0 and − change the number)</small>` : name}</span><b>pays ${pays}×</b></div>`).join('');
    const showing = spin?.kind === 'roulette' ? 'The wheel is spinning…' : casinoNote;
    shopEl.innerHTML = `${head('Roulette')}
      <div style="margin-bottom:6px">Your stake: <b>${gs(STAKES[stake])}</b> <small>(9 raises it, 8 lowers it)</small></div>${rows}
      <div style="min-height:24px;margin:8px 0;font-weight:bold;color:#ffe9a0">${showing}</div>
      <div style="opacity:0.85">Press 1 to 7 to place your bet and spin &nbsp;·&nbsp; E to leave</div>`;
  }
}
function setCasino(game) {
  casinoOpen = game;
  shopEl.style.display = game ? 'block' : 'none';
  if (game) { casinoNote = game === 'roulette' ? '"Place your bets, please."' : ''; drawCasino(); }
}
function playSlot(index) {
  const bet = SLOT_BETS[index];
  if (spin) return;
  if (money < bet) { sfx('error'); casinoNote = 'Not enough Gator Bucks for that bet.'; return drawCasino(); }
  money -= bet;
  casinoNet -= bet;
  sfx('click');
  spin = { kind: 'slot', time: 0, length: 1.8, bet, reels: [rollReel(), rollReel(), rollReel()] };
  casinoNote = '';
  showMoney();
}
function playRoulette(index) {
  const bet = STAKES[stake];
  if (spin) return;
  if (money < bet) { sfx('error'); casinoNote = 'Not enough Gator Bucks for that stake.'; return drawCasino(); }
  money -= bet;
  casinoNet -= bet;
  sfx('click');
  spin = { kind: 'roulette', time: 0, length: 5, bet, choice: index, number: Math.floor(Math.random() * 37) };
  showMoney();
  drawCasino();
}
function payOut(win, text) {
  if (win) { money += win; casinoNet += win; sfx(win >= spin.bet * 10 ? 'levelup' : 'coin'); }
  casinoNote = text;
  if (!casinoOpen) toast(text); // he walked off before it finished
  spin = null;
  showMoney();
  persist();
  if (casinoOpen) drawCasino();
}
function casinoKey(code) {
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(code);
  if (casinoOpen === 'slot') { if (digit >= 0 && digit < 3) playSlot(digit); return; }
  if (spin) return;
  if (digit >= 0) return playRoulette(digit);
  if (code === 'Digit9') stake = Math.min(STAKES.length - 1, stake + 1);
  else if (code === 'Digit8') stake = Math.max(0, stake - 1);
  else if (code === 'Digit0') luckyNumber = (luckyNumber + 1) % 37;
  else if (code === 'Minus') luckyNumber = (luckyNumber + 36) % 37;
  else return;
  drawCasino();
}
// The cashier in the cage hands out one free chip a day and keeps count of how he is doing.
function visitCage() {
  const tally = casinoNet > 0 ? `You are up ${gs(casinoNet)} so far.` : casinoNet < 0 ? `You are down ${gs(-casinoNet)} so far.` : '';
  if (compDay !== day) {
    compDay = day;
    money += 25;
    sfx('coin');
    showMoney();
    persist();
    return toast(`"Welcome to the Lucky Palm." The cashier slides you a free G$ 25 chip. ${tally}`);
  }
  toast(`"You have had today's free chip. Come back tomorrow." ${tally}`);
}
// Each frame: the wheel turns, the ball runs round it, and the reels roll.
function updateCasino(dt) {
  const step = Math.PI * 2 / 37, { turning, orbit, ball } = casino.wheel;
  if (testView.has('casino') && !casinoTested && casinoSpot() === testView.get('casino')) { // ?casino=slot or roulette plays one go
    casinoTested = true;
    setCasino(testView.get('casino'));
    if (casinoOpen === 'slot') playSlot(0); else playRoulette(0);
  }
  let pace = 0.5, lead = 0, radius = 0.34;
  if (spin) {
    spin.time += dt;
    const done = Math.min(1, spin.time / spin.length);
    if (spin.kind === 'roulette') {
      pace = 0.5 + 5 * (1 - done);
      lead = 16 * (1 - done) ** 2;              // the ball runs the other way and slows into its pocket
      radius = 0.34 + 0.07 * (1 - done) ** 2;
      lastNumber = spin.number;
      if (done >= 1) {
        const [name, wins, pays] = ROULETTE_BETS[spin.choice], won = wins(spin.number);
        const bet = spin.choice === 6 ? `number ${luckyNumber}` : name.toLowerCase();
        payOut(won ? spin.bet * pays : 0, won ? `${numberName(spin.number)}! Your bet on ${bet} wins ${gs(spin.bet * pays)}.` : `${numberName(spin.number)}. Your bet on ${bet} loses.`);
      }
    } else {
      redraw -= dt;
      reelsShown = spin.reels.map((final, i) => (done >= (i + 1) / 3 ? final : Math.floor(Math.random() * 6))); // they stop one at a time
      if (done >= 1) {
        const [a, b, c] = spin.reels, cherries = spin.reels.filter((s) => s === 0).length;
        const times = a === b && b === c ? TRIPLE[a] : cherries === 2 ? 2 : a === b || b === c || a === c ? 1 : 0;
        payOut(spin.bet * times, a === b && b === c ? (a === 5 ? `JACKPOT! Three gators pay ${gs(spin.bet * times)}!` : `Three of a kind! You win ${gs(spin.bet * times)}.`)
          : times === 2 ? `Two cherries: you win ${gs(spin.bet * 2)}.` : times === 1 ? `A pair: you get your ${gs(spin.bet)} back.` : 'Nothing this time.');
      } else if (redraw <= 0 && casinoOpen === 'slot') { redraw = 0.07; drawCasino(); }
    }
  }
  turning.rotation.y += dt * pace;
  orbit.rotation.y = turning.rotation.y - (WHEEL.indexOf(lastNumber) + 0.5) * step - lead;
  ball.position.x = radius;
}
// --- Strangling ---------------------------------------------------------------------------------
// Hold G next to someone (shop staff too, across the counter) to take them by the throat.
// Keep holding and they go limp; let go early and they get their breath back.
let grip = null;           // { victim, time, spot } while his hands are on someone
let chokeWeight = 0, chokeLean = 0, gripSpent = false, grabbable = null;
const chokeAt = new THREE.Vector3();
function updateStrangle(dt, input) {
  const holding = (keys.has('KeyG') || testView.has('choke')) && player.downTime < 0 && jailed <= 0 && !arresting && !workout && !!player.bones;
  if (!keys.has('KeyG')) gripSpent = false;
  const here = player.group.position;
  grabbable = grip || gripSpent ? null : findGrab(npcs, here, player.group.rotation.y);
  if (!grip && holding && grabbable) {
    grip = { victim: grabbable, time: 0, spot: new THREE.Vector3() };
    gun.equipped = false;
    if (!isBad(grip.victim)) commitCrime();
  }
  if (grip) {
    const there = grip.victim.group.position;
    const facing = Math.atan2(there.x - here.x, there.z - here.z);
    if (!holding) { // let go: they stagger back, and they are not pleased
      if (!grip.victim.cashier) provokeNpc(grip.victim);
      grip = null;
    } else {
      grip.time = testView.has('choke') ? Number(testView.get('choke')) || 1 : grip.time + dt;
      grip.spot.set(here.x + Math.sin(facing) * 0.72, 0, here.z + Math.cos(facing) * 0.72);
      player.group.rotation.y = facing;
      Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: false, lockFacing: true });
      if (Math.floor(grip.time / 0.75) !== Math.floor((grip.time - dt) / 0.75) && grip.time < CHOKE_TIME * 0.8) sfx('choke');
      neckSpot(grip.victim, chokeAt);
      if (grip.time >= CHOKE_TIME) {
        const victim = grip.victim;
        if (strangle(victim, here)) dropCash(victim.group.position, victim.gang ? [10, 20, 50][Math.floor(Math.random() * 3)] : undefined);
        grip = null;
        gripSpent = true; // he has to let go of G before grabbing anyone else
      }
    }
  }
  chokeWeight += ((grip ? 1 : 0) - chokeWeight) * Math.min(1, 6 * dt); // his arms ease out and ease back
  if (grip) chokeLean = grip.victim.cashier ? 1 : 0;
  input.chokeLean = chokeLean;
  input.choke = chokeWeight;
  input.chokeAt = chokeAt;
}
// --- Miami Fight Club -----------------------------------------------------------------------------
// The open-air ring beside Mirage. Put a stake on yourself at the bookie's booth, pick a
// fighter, and win the bout to be paid out. It is all legal: no police for what happens in the ring.
const fightClub = createBoxingRing(scene);
let boxOpen = false, boxStake = 1, bout = null, boxNote = '';
const boxEl = overlay('display:none;left:50%;top:14px;transform:translateX(-50%);font-weight:bold;font-size:16px;color:#fff3e0;background:rgba(20,22,28,0.88);padding:8px 16px;border-radius:8px;min-width:320px;text-align:center');
const inRing = (npc) => !!bout && npc === bout.npc;
const atBookie = () => !bout && player.group.position.y < 2 && near(fightClub.counter.x, fightClub.counter.z, 1.6);
function drawBox() {
  const rows = FIGHTERS.map((fighter, i) => `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)">
    <b style="width:26px">${i + 1}</b><span style="flex:1"><b>${fighter.name}</b><br><small>${fighter.champion ? 'Unbeaten. Faster, stronger and far tougher than the rest' : ['An easy start', 'Hits harder than he looks', 'Quick and mean'][i]}</small></span>
    <b>pays ${fighter.odds}×</b></div>`).join('');
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Miami Fight Club</div>
    <div style="margin-bottom:6px">"Who do you want, and what are you putting on yourself?" &nbsp;·&nbsp; You have <b>${gs(money)}</b></div>
    <div style="margin-bottom:6px">Your stake: <b>${gs(STAKES[boxStake])}</b> <small>(9 raises it, 8 lowers it)</small></div>${rows}
    <div style="min-height:22px;margin:8px 0;font-weight:bold;color:#ffe9a0">${boxNote}</div>
    <div style="opacity:0.85">Press 1 to 4 to fight &nbsp;·&nbsp; E to leave<br><small>In the ring: left mouse punches · X kicks · Z throws him down · step back to dodge</small></div>`;
}
function setBox(open) {
  boxOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) { boxNote = ''; drawBox(); }
}
function boxKey(code) {
  const pick = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
  if (pick >= 0) return startBout(pick);
  if (code === 'Digit9') boxStake = Math.min(STAKES.length - 1, boxStake + 1);
  else if (code === 'Digit8') boxStake = Math.max(0, boxStake - 1);
  else return;
  drawBox();
}
function startBout(index) {
  const fighter = FIGHTERS[index], npc = npcs.find((one) => one.fighter === index), stake = STAKES[boxStake];
  if (bout) return;
  if (!npc || npc.state === 'dead') { boxNote = `${fighter.name} is not ready yet. Give him a moment.`; return drawBox(); }
  if (money < stake) { sfx('error'); boxNote = 'You do not have that much cash on you.'; return drawBox(); }
  money -= stake;
  showMoney();
  setBox(false);
  bout = { npc, fighter, stake, next: 2.2, over: 0, won: false, ending: false, ready: false };
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    player.group.position.copy(fightClub.red);
    player.group.rotation.y = Math.PI / 2;
    cam.yaw = Math.PI * 1.5;
    npc.group.position.copy(fightClub.blue);
    Object.assign(npc, { health: fighter.hp, quick: fighter.quick, inBout: true, state: 'idle', timer: 99 });
    health = 100;
    showHealth();
    bout.ready = true;
    fadeEl.style.opacity = 0;
    sfx('levelup');
    toast(`Ding ding! You against ${fighter.name}, ${gs(stake)} on yourself. Left mouse punches, X kicks, Z throws him down.`);
  }, 900);
}
// Some of what he throws at a good boxer is blocked.
function ringBlow(target, damage) {
  if (!inRing(target) || Math.random() >= bout.fighter.block) return damage;
  sfx('click');
  bout.blocked = 0.9;
  return damage * 0.25;
}
// The other boxer's glove lands on him.
function boxingHit(npc) {
  if (bout.over > 0) return;
  health = Math.max(0, health - bout.fighter.power);
  lastHurtAt = gameTime;
  hurt = 1;
  player.slap = 0.7;
  cam.yaw += 0.08;
  showHealth();
  if (health <= 10) {
    knockDown(player, npc.group.position);
    if (Math.random() < 0.3) breakBone('arm');
    bout.over = 3.4;
    toast(`You are knocked out! ${bout.fighter.name} wins, and the bookie keeps your ${gs(bout.stake)}.`);
  }
}
function endBout() {
  bout.ending = true;
  fadeEl.style.opacity = 1;
  setTimeout(() => {
    player.group.position.copy(fightClub.exit);
    cam.yaw = Math.PI;
    reviveNpc(bout.npc);
    bout.npc.inBout = false;
    bout.npc.quick = 1;
    health = Math.max(health, 50);
    showHealth();
    bout = null;
    fadeEl.style.opacity = 0;
    persist();
  }, 900);
}
let ringGloves = null;
function updateBoxing(dt) {
  if (testView.has('box') && !bout && !updateBoxing.tried && npcs.some((one) => one.fighter !== undefined)) { updateBoxing.tried = true; startBout(Number(testView.get('box')) || 0); } // ?box=3 starts a bout
  if (!ringGloves && player.bones) { // his own gloves, which he only wears in the ring
    const leather = new THREE.MeshStandardMaterial({ color: 0x2456c9, roughness: 0.45 });
    ringGloves = [player.bones.handL, player.bones.handR].map((hand) => {
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), leather);
      glove.scale.set(1, 1.3, 1.05);
      glove.position.set(0, 0.075, 0.01);
      hand.add(glove);
      return glove;
    });
  }
  if (testView.has('boxsim') && bout?.ready && !updateBoxing.sim) { // ?boxsim plays the whole bout out at once and reports how it went
    updateBoxing.sim = true;
    setTimeout(() => {
      let frames = 0;
      while (frames < 900 && bout && !bout.over) { step(1 / 30); frames++; }
      console.log(`TEST boxsim: ${frames} frames, ${bout?.won ? 'WON' : bout?.over ? 'LOST' : 'unfinished'}, his health ${Math.round(bout?.npc.health)}, mine ${Math.round(health)}, cash ${money}`);
    }, 0);
  }
  for (const glove of ringGloves || []) glove.visible = !!bout?.ready;
  boxEl.style.display = bout?.ready ? 'block' : 'none';
  if (!bout?.ready || bout.ending) return;
  const { npc, fighter } = bout;
  gun.equipped = false;
  knifeOut = false;
  bout.blocked = Math.max(0, (bout.blocked || 0) - dt);
  const left = Math.max(0, Math.round(npc.state === 'dead' && !npc.getUp ? 0 : npc.health));
  boxEl.innerHTML = `${fighter.name}${bout.blocked > 0 ? ' &nbsp;<span style="color:#ffd75a">BLOCKED!</span>' : ''}
    <div style="height:10px;margin-top:6px;background:rgba(255,255,255,0.18);border-radius:5px"><div style="height:10px;border-radius:5px;background:#e0352b;width:${(left / fighter.hp * 100).toFixed(0)}%"></div></div>`;
  if (bout.over > 0) {
    bout.over -= dt;
    if (bout.over <= 0) endBout();
    return;
  }
  if (npc.state === 'dead' && !npc.getUp) { // he is out cold: you win
    const prize = bout.stake * fighter.odds;
    money += prize;
    showMoney();
    sfx('levelup');
    bout.over = 3.4;
    bout.won = true;
    toast(fighter.champion ? `YOU BEAT THE CHAMPION! The whole place goes wild. The bookie pays you ${gs(prize)}.` : `Knockout! You beat ${fighter.name}. The bookie pays you ${gs(prize)}.`);
  } else if (npc.state === 'idle') { // he gathers himself, then comes at you again
    bout.next -= dt;
    if (bout.next <= 0) { provokeNpc(npc); bout.next = fighter.wait * (0.7 + Math.random() * 0.6); }
  }
}

// --- Kicking and throwing people down --------------------------------------------------------------
// X: a front kick that knocks them back. Z: grab someone close and throw them to the floor.
// Both work anywhere, but outside the ring they are crimes.
const KICK_TIME = 0.5, THROW_TIME = 0.75;
let kickTime = 0, kickLanded = false, throwTime = 0, thrown = false, throwTarget = null;
const canMelee = () => !driving && !boating && player.downTime < 0 && jailed <= 0 && !arresting && !grip && !workout && !!player.bones
  && !shopOpen && !martOpen && !casinoOpen && !atmOpen && !boxOpen && kickTime <= 0 && throwTime <= 0 && punchTime <= 0;
function meleeTarget(reach) {
  const at = player.group.position, facing = player.group.rotation.y;
  let target = null;
  for (const npc of targets()) {
    if (npc.state === 'dead') continue;
    const dx = npc.group.position.x - at.x, dz = npc.group.position.z - at.z, distance = Math.hypot(dx, dz);
    if (distance < reach && Math.abs(npc.group.position.y - at.y) < 1 && (dx * Math.sin(facing) + dz * Math.cos(facing)) / distance > 0.4) { reach = distance; target = npc; }
  }
  return target;
}
function startKick() {
  if (!canMelee()) return;
  kickTime = KICK_TIME;
  kickLanded = false;
  sfx('whoosh');
}
function startThrow() {
  if (!canMelee()) return;
  throwTarget = meleeTarget(1.5);
  if (!throwTarget) return toast('Nobody close enough to throw. Get right up to them.');
  throwTime = THROW_TIME;
  thrown = false;
  sfx('whoosh');
}
function landBlow(target, damage, shove, kick = false) {
  const here = player.group.position, facing = player.group.rotation.y;
  const knockedOut = hitNpc(target, here, ringBlow(target, damage * (1 + 0.15 * stats.strength)), kick ? 'fold' : 'back');
  playStrike(kick ? 'kick' : 'punch');
  bloody(target);
  if (kick && !testView.has('sim')) hitStop = 0.07;
  if (kick && !knockedOut) reactNpc(target, here, 'body', 1.15); // (they fold over it)
  if (!knockedOut && shove) { target.group.position.x += Math.sin(facing) * shove; target.group.position.z += Math.cos(facing) * shove; }
  if (knockedOut && !inRing(target)) dropCash(target.group.position, target.gang ? [10, 20, 50][Math.floor(Math.random() * 3)] : undefined);
  if (!isBad(target) && !inRing(target)) commitCrime();
}
function updateMelee(dt, input) {
  if (ill.leg && input.sprint && (input.x || input.z) && gameTime - (updateMelee.limpTold ?? -99) > 12) { updateMelee.limpTold = gameTime; toast('You cannot run: your leg is broken. See a doctor to have it set (P for the phone, then A calls an ambulance).'); }
  if (ill.leg) { input.sprint = false; input.jump = false; }                                              // a broken leg: no running, no jumping
  if (retch > 0) Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: true });            // doubled over, being sick
  if (seaTrouble || trim || raceHold || (boarding && !driving)) Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: false, lockFacing: true }); // in trouble in the sea: he can't swim on
  if (boarding?.pose) Object.assign(input, boarding.pose); // (reaching for the door, stepping in, ducking under the roof)
  if (testView.has('kick')) input.kick = 1; // ?kick holds the leg out, for checking the pose
  if (kickTime > 0) {
    kickTime -= dt;
    const t = 1 - kickTime / KICK_TIME;
    input.kick = t < 0.45 ? ease(0, 0.45, t) : 1 - ease(0.45, 1, t); // up and out, then back down
    Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: false, lockFacing: true });
    if (!kickLanded && t >= 0.42) {
      kickLanded = true;
      const target = meleeTarget(2.0), mutt = target ? null : dogNear(dogs, player.group.position, 1.7);
      const pane = target || mutt ? null : screenInReach();
      if (pane) { hitScreen(pane); playStrike('punch'); }
      if (target && dodgeNpc(target, player.group.position)) sfx('whoosh');   // (they stepped out of the way of it)
      else if (target) landBlow(target, 35 * FIST, 0.5, true);
      else if (mutt) { hurtDog(mutt, 30); playStrike('punch'); if (!mutt.breed.hostile) commitCrime(); } // a boot for a dog that is on him
    }
  }
  if (throwTime > 0) {
    throwTime -= dt;
    const t = 1 - throwTime / THROW_TIME, here = player.group.position, there = throwTarget.group.position;
    player.group.rotation.y = Math.atan2(there.x - here.x, there.z - here.z);
    Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: false, lockFacing: true });
    neckSpot(throwTarget, chokeAt); // his hands go to their collar, and follow them down
    input.choke = Math.sin(Math.PI * Math.min(1, t * 1.15));
    input.chokeAt = chokeAt;
    input.chokeLean = 0.6;
    if (!thrown && t >= 0.38) {
      thrown = true;
      const target = throwTarget;
      if (target.state === 'dead') return;
      if (inRing(target) && bout.fighter.champion && target.health > bout.fighter.hp * 0.5) {
        toast('Iron Vic shrugs you off. He is too strong to throw until you have worn him down.');
        provokeNpc(target);
      } else if (target.health <= 60) {
        landBlow(target, 9999, 0);
      } else {
        target.health -= 60;
        floorNpc(target, here, 2.2);
        playStrike('punch');
        sfx('land');
        if (target.gang) provokeNpc(target);
        else if (!inRing(target)) commitCrime();
      }
    }
  }
}
// --- Talking to people ------------------------------------------------------------------------------
// People say things as he passes. Press T facing someone to talk: type anything, press Enter,
// and they answer. What is said shows as a speech bubble over the speaker's head.
const lookWay = new THREE.Vector3(), bubbleSpot = new THREE.Vector3();
const bubbles = Array.from({ length: 6 }, () => overlay('display:none;transform:translate(-50%,-100%);font-size:14px;color:#1b1c1e;background:rgba(255,255,255,0.94);padding:5px 11px;border-radius:11px;max-width:250px;text-align:center;box-shadow:0 1px 5px rgba(0,0,0,0.45)'));
const chatBox = document.createElement('input');
chatBox.type = 'text';
chatBox.maxLength = 80;
chatBox.placeholder = 'Type what you want to say, then press Enter  (Esc to cancel)';
chatBox.style.cssText = 'display:none;position:fixed;left:50%;bottom:200px;transform:translateX(-50%);width:440px;max-width:80%;font:16px system-ui,sans-serif;padding:10px 13px;border-radius:9px;border:2px solid #f3e6c0;background:rgba(28,34,22,0.96);color:#f3e9d2;outline:none';
document.body.appendChild(chatBox);
let chatOpen = false, chatWith = null, talkable = null, me = null, phoneTalk = false;
function openChat(who) {
  if (who) ruSay(RU_HELLO, 0.7);
  chatOpen = true;
  chatWith = who;
  if (who) who.talkTime = 8;
  chatBox.placeholder = who ? 'Type what you want to say, then press Enter  (Esc to cancel)' : 'Nobody is close: type it and you will shout it out  (Enter to say it, Esc to cancel)';
  keys.clear();
  chatBox.value = '';
  chatBox.style.display = 'block';
  chatBox.focus();
}
function closeChat() {
  if (codeEntry) { codeEntry = false; chatBox.maxLength = 80; chatBox.placeholder = 'Type what you want to say, then press Enter  (Esc to cancel)'; }
  if (!chatWith && !codeEntry) chatBox.placeholder = 'Type what you want to say, then press Enter  (Esc to cancel)';
  phoneTalk = false;
  chatOpen = false;
  chatBox.style.display = 'none';
  chatBox.blur();
}
function sayIt() {
  if (phoneTalk) { const typed = chatBox.value.trim().slice(0, 80); closeChat(); return phoneSay(typed); } // he was typing to a friend on the phone
  if (codeEntry) { const typed = chatBox.value.trim().toUpperCase(); closeChat(); return tryCode(typed); } // it was the vault's keypad he was typing into
  const text = chatBox.value.trim().slice(0, 80);
  let who = chatWith;
  closeChat();
  if (!text) return;
  if (!who) { // nobody beside him: he says it out loud. A soldier hears a shout from a long way off; anybody else has to be fairly near.
    const here = player.group.position, far = (one) => Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z);
    const nearest = (list) => list.reduce((best, one) => (!best || far(one) < far(best) ? one : best), null);
    const guard = nearest((npcs.cashiers || []).filter((one) => one.spot?.rifle && one.dead <= 0 && far(one) < 70));
    const other = nearest([...npcs, ...(npcs.cashiers || [])].filter((one) => !one.away && one.state !== 'dead' && !(one.dead > 0) && Math.abs(one.group.position.y - here.y) < 3 && far(one) < 14));
    who = guard || other;
  }
  me ??= { group: player.group, self: true };
  speak(me, text, 4);
  if (!who) return; /* nobody heard */
  setTimeout(() => { // they take a moment, then answer
    if (who.state === 'dead' || who.dead > 0 || who.away) return;
    if (who.spot?.rifle) return armyAnswer(who, text);                       // a soldier: he wants the code
    if (who.spot?.labDesk) return labAnswer(who, text);                       // the sergeant in Medical Unit 9: he only wants one thing
    const answer = replyTo(who, text, friends);
    if (answer.friend) addFriend(who.name);
    speak(who, answer.text, 4.5);
    if (answer.gift) { money += answer.gift; showMoney(); sfx('coin'); persist(); }
    if (answer.angry) provokeNpc(who);
  }, 900);
}
chatBox.addEventListener('keydown', (e) => {
  e.stopPropagation(); // the game must not treat these letters as controls
  if (e.key === 'Enter') sayIt();
  else if (e.key === 'Escape') closeChat();
});
chatBox.addEventListener('keyup', (e) => e.stopPropagation());
function updateTalk(dt) {
  if (testView.has('banana') && !updateTalk.fruit && player.bones) { updateTalk.fruit = true; const b = scene.userData.bananas[Number(testView.get('kind')) || 0] || scene.userData.bananas[2], off = Number(testView.get('banana')) || 2.4; player.group.position.set(b.x + off, terrainAt(b.x + off, b.z + off), b.z + off); } // ?banana stands him by a banana plant
  if (testView.has('ambulance') && !updateTalk.aid && player.bones) { updateTalk.aid = true; rescue = { time: 0, came: false }; }                 // ?ambulance: one is on its way
  if (testView.has('report') && !updateTalk.told && player.bones && reportable()) { updateTalk.told = true; setPhone(true); callPolice(); if (call?.report) policeChoice(testView.get('report') === 'arrest' ? 'arrest' : 'wanted'); } // ?report=arrest
  if (testView.has('phonesay') && !updateTalk.rang) { // ?phonesay=hello: on the phone to a friend, saying that
    updateTalk.rang = true;
    if (!friends.length) friends.push('Marcus');
    setPhone(true);
    call = { name: friends[0], lines: [[friends[0], 'Hey! Good to hear from you.']] };
    for (const line of testView.get('phonesay').split('|')) phoneSay(line, true);
  }
  if (testView.has('say') && !updateTalk.said && talkable) { updateTalk.said = true; chatWith = talkable; chatBox.value = testView.get('say'); sayIt(); } // ?say=hello says it to whoever is in front of him
  if (testView.has('crowdsim') && !updateTalk.sim && npcs.length && player.bones) { // ?crowdsim runs a minute of street life at once and reports on it
    updateTalk.sim = true;
    setTimeout(() => {
      let worstStuck = 0, wallTime = 0;
      for (let frame = 0; frame < 1800; frame++) {
        step(1 / 30);
        for (const one of npcs) if (one.stream && !one.away) { worstStuck = Math.max(worstStuck, one.blocked || 0); if (one.stuck > 0.3) wallTime++; }
      }
      const crowd = npcs.filter((one) => one.stream), here = crowd.filter((one) => !one.away);
      console.log(`TEST crowdsim: ${crowd.length} people, ${here.length} near him, ${here.filter((one) => one.group.visible).length} drawn, ${crowd.length - here.length} waiting off the map; ` +
        `most turn-backs in a row ${worstStuck}, frames spent pushing at something ${wallTime}, nearest ${Math.min(...here.map((one) => Math.hypot(one.group.position.x - player.group.position.x, one.group.position.z - player.group.position.z))).toFixed(1)} m`);
    }, 0);
  }
  if (testView.has('sim') && !updateTalk.ran && npcs.cashiers?.length && player.bones) { // ?sim=600 runs that many frames at once, then reports where things stand
    updateTalk.ran = true;
    setTimeout(() => {
      for (let frame = 0; frame < Number(testView.get('sim')); frame++) step(1 / 30);
      const p = player.group.position;
      console.log(`TEST sim: cam y ${camera.position.y.toFixed(1)} at ${p.x.toFixed(0)},${p.y.toFixed(1)},${p.z.toFixed(0)} trip ${trip ? trip.time.toFixed(0) : 'no'} plane ${driving && truck.plane ? `speed ${truck.speed.toFixed(0)} alt ${truck.group.position.y.toFixed(0)}` : 'no'} liner ${airport.liner.phase} traffic ${traffic.filter((car) => car.active).length} dents ${truck.dents || 0} bites ${bites} swarm ${swarm.toFixed(0)} spray ${sprayed.toFixed(0)} prints ${prints.filter((one) => one.visible).length} (y ${prints[0].position.y.toFixed(3)} me ${player.group.position.y.toFixed(3)}) sand ${onSand(player.group.position.x, player.group.position.z)} ground ${player.onGround} cab ${cab ? cab.phase + " route " + (cab.route?.length ?? "-") + " " + Math.hypot(cabCar.group.position.x - player.group.position.x, cabCar.group.position.z - player.group.position.z).toFixed(0) + "m" : "none"} amb ${ambulance.visible ? Math.hypot(ambulance.position.x - player.group.position.x, ambulance.position.z - player.group.position.z).toFixed(0) + "m" : "no"} hoops ${court.score} held ${!!court.held} ball ${court.balls[0].mesh.position.x.toFixed(1)},${court.balls[0].mesh.position.y.toFixed(1)},${court.balls[0].mesh.position.z.toFixed(1)} crew ${pursuit.crew ? pursuit.crew.length : "none"} jailed ${jailed > 0} pursuit ${pursuit.on ? Math.hypot(pursuit.car.position.x - player.group.position.x, pursuit.car.position.z - player.group.position.z).toFixed(0) + "m" : "no"} boarding ${boarding ? boarding.time.toFixed(1) : "no"} driving ${driving} football ${football.score.join("-")} ball ${(football.ball.position.x - football.cx).toFixed(1)},${(football.ball.position.z - football.cz).toFixed(1)} reports ${reports.map((one) => one.kind + ":" + one.npc.state + ":" + one.time.toFixed(0)).join(",") || "none"} people ${npcs.filter((one) => !one.away).length} twister ${twister.strength.toFixed(2)} wrecked ${airport.cottages.filter((one) => one.wrecked).length} flood ${floodLevel.toFixed(2)} building ${building ? building.built.toFixed(2) : "no"} chats ${npcs.filter((one) => one.chat).length} jungle ${player.group.position.x > 2300 && terrainAt(player.group.position.x, player.group.position.z) > 1.3} sea rough ${seaNow.rough.toFixed(2)} swell ${swellAt(player.group.position.x, player.group.position.z).toFixed(2)} rip ${!!updateBeach.inRip} radio ${radioState()} boat ${boating ? `speed ${boating.speed.toFixed(0)}` : 'no'} mug ${mug ? mug.phase : "no"} laps ${training.laps} fit ${player.fit} race ${race ? `${race.phase} ${race.metres.toFixed(0)}m` : "no"} gold ${training.gold} J$${Math.round(jmoney)} storm ${storm.toFixed(2)} day ${day} ill ${JSON.stringify(ill)} slow ${player.slow} health ${Math.round(health)} stars ${stars} resisting ${resisting} cash ${money} downed ${downed} trouble ${!!seaTrouble} flag ${flagShown} | ${toastEl.textContent}`);
    }, 0);
  }
  if (chatOpen) { // while he is typing, nothing else happens, and they wait to hear it
    punchQueued = false;
    shotQueued = false;
    keys.clear();
    if (chatWith) chatWith.talkTime = 6;
  }
  talkable = !chatOpen && !driving && !boating && jailed <= 0 && player.bones ? findListener(npcs, player.group.position, player.group.rotation.y) : null;
  for (let i = speeches.length - 1; i >= 0; i--) { speeches[i].time -= dt; if (speeches[i].time <= 0) speeches.splice(i, 1); }
  bubbles.forEach((bubble, i) => {
    const speech = speeches[i], body = speech?.who.group;
    if (!speech || speech.who.away || !body.visible) return (bubble.style.display = 'none');
    bubbleSpot.set(body.position.x, body.position.y + 2.05, body.position.z);
    const distance = bubbleSpot.distanceTo(camera.position);
    bubbleSpot.project(camera);
    if (bubbleSpot.z > 1 || distance > 30 || Math.abs(bubbleSpot.x) > 1.15) return (bubble.style.display = 'none');
    bubble.style.display = 'block';
    bubble.style.left = `${(bubbleSpot.x * 0.5 + 0.5) * innerWidth}px`;
    bubble.style.top = `${(-bubbleSpot.y * 0.5 + 0.5) * innerHeight}px`;
    bubble.style.opacity = Math.min(1, speech.time * 2.5);
    bubble.style.background = speech.who.self ? 'rgba(255,240,170,0.96)' : 'rgba(255,255,255,0.94)';
    bubble.textContent = (speech.who.self ? 'You: ' : speech.who.name ? `${speech.who.name}: ` : '') + speech.text;
  });
}
// --- The beach: flags and the lifeguard -----------------------------------------------------------
// The flag on the lifeguard station changes every day. Green is safe. Under the others,
// swimming in the sea can go wrong: cramp (yellow), a huge wave (red), or something with teeth
// (purple). The lifeguard always comes for you. He is not very good: he gets to you in time about
// one time in twenty.
const FLAGS = {
  green: { colour: 0x2fae4a, name: 'Green flag', note: 'calm sea, tiny ripples, go and swim', risk: 0 },
  yellow: { colour: 0xf2c230, name: 'Yellow flag', note: 'medium waves, swim with caution', risk: 0.012, trouble: 'CRAMP! You are going under!', cause: 'You drowned with cramp before the lifeguard could reach you.' },
  red: { colour: 0xd9281e, name: 'Red flag', note: 'big waves and rip currents, stay out of the water', risk: 0.1, trouble: 'A HUGE WAVE DRAGS YOU UNDER!', cause: 'The waves took you before the lifeguard could reach you.' },
  purple: { colour: 0x7a3fc0, name: 'Purple flag', note: 'dangerous sea life, stay out of the water', risk: 0.08, trouble: 'SOMETHING HAS YOU BY THE LEG!', cause: 'Something in the water got you before the lifeguard could.' },
};
const FLAG_DAYS = ['green', 'yellow', 'green', 'red', 'green', 'yellow', 'green', 'purple', 'green', 'yellow', 'red', 'green', 'green'];
const RESCUE_CHANCE = 0.05;
const RIPS = [-140, -70, 150, 240]; // where along the beach the rip currents run on a red-flag day (the water's shader draws them at the same places)
const troubleEl = overlay('display:none;left:50%;top:22%;transform:translateX(-50%);font-weight:bold;font-size:28px;color:#fff3e0;background:rgba(150,25,15,0.85);padding:12px 24px;border-radius:10px;text-align:center');
let splashWait = 0, splashSide = false, jawWait = 0, sharkToldAt = -99;
let seaTrouble = null, swimTime = 0, flagShown = '', flagToldDay = 0, lifeguard = null;
function updateBeach(dt) {
  // The flag changes every three hours of the game's day, and is green more often than anything else.
  const key = storm > 0.3 ? 'red' : FLAGS[testView.get('flag')] ? testView.get('flag') : // (in a hurricane the red flag flies)
    FLAG_DAYS[(day * 8 + Math.floor(hourNow / 3)) % FLAG_DAYS.length], flag = FLAGS[key];
  if (flagShown !== key) { flagShown = key; seaParts.guard.flag.color.setHex(flag.colour); airport.beachFlag.color.setHex(flag.colour); }
  lifeguard ??= (npcs.cashiers || []).find((one) => one.spot?.lifeguard) || null;
  if (lifeguard) lifeguard.flagLine = `${flag.name} today: ${flag.note}.${flag.risk ? ' If you go in anyway, I will do my best. No promises.' : ''}`;
  const here = player.group.position;
  const atIsland = here.x > 2400;
  if (((here.x > seaParts.shoreX - 38 && here.x < seaParts.shoreX + 450) || (atIsland && here.z > -20 && here.x < 2800)) && flagToldDay !== key && !driving) { // arriving at the beach, or the flag being changed while he is there
    flagToldDay = key;
    toast(`${flag.name} on the beach now: ${flag.note}.`);
  }
  const inSea = !driving && !boating && !downed && jailed <= 0 && ((here.x > seaParts.shoreX && here.x < seaParts.shoreX + 450) || atIsland) && waterDepthAt(here) > 0.9; // off the mainland beach, or anywhere round Jamaica
  // The waves shove a swimmer toward the beach. On a red-flag day there are rip currents too: channels of
  // water rushing straight out to sea. Swimming against one is hopeless; swim sideways, along the beach, to get out.
  const outFromBeach = here.x - seaParts.shoreX, wet = !driving && !boating && !downed && jailed <= 0 && waterDepthAt(here) > 0.5 && !atIsland;
  if (wet && outFromBeach > 1 && outFromBeach < 60 && !(player.dive > 0.6)) here.x -= seaNow.rough * 0.45 * (1 + Math.sin(seaNow.time * 1.15 + here.x * 0.165)) * dt;
  const inRip = wet && seaNow.rough > 0.8 && outFromBeach > 3 && outFromBeach < 125 && RIPS.some((z) => Math.abs(here.z - z) < 6.5);
  if (inRip) {
    here.x += 3.0 * dt;
    if (!updateBeach.ripTold) { updateBeach.ripTold = true; sfx('splash'); toast('RIP CURRENT! It is dragging you out to sea. Do not fight it: swim sideways, along the beach, to get out of it.'); }
  } else if (updateBeach.ripTold && outFromBeach < 2) updateBeach.ripTold = false;
  updateBeach.inRip = inRip;
  if (!seaTrouble) {
    swimTime = inSea ? swimTime + dt : 0;
    if (inSea && flag.risk && (testView.has('drown') || (swimTime > 3 && Math.random() < flag.risk * dt))) { // it goes wrong
      seaTrouble = { time: 0, flag, island: atIsland };
      sfx(key === 'purple' ? 'growl' : 'splash');
      troubleEl.innerHTML = `${flag.trouble}<div style="font-size:17px;font-weight:normal;margin-top:4px">${atIsland ? 'There is no lifeguard on this beach. Fight for it!' : 'The lifeguard is coming…'}</div>`;
      troubleEl.style.display = 'block';
      if (lifeguard && !atIsland) speak(lifeguard, 'HOLD ON! I AM COMING!', 4);
    }
    if (lifeguard?.runTo && Math.hypot(lifeguard.group.position.x - lifeguard.home.x, lifeguard.group.position.z - lifeguard.home.z) < 0.9) { // back on his spot
      lifeguard.runTo = null;
      lifeguard.group.rotation.y = lifeguard.facing;
    }
    return;
  }
  // In trouble: he thrashes about while the lifeguard runs down the beach and swims out.
  seaTrouble.time += dt;
  hurt = Math.max(hurt, 0.35 + 0.25 * Math.sin(seaTrouble.time * 9));
  cam.yaw += Math.sin(seaTrouble.time * 11) * 0.5 * dt;
  if (Math.floor(seaTrouble.time / 0.9) !== Math.floor((seaTrouble.time - dt) / 0.9)) sfx('swim');
  if (seaTrouble.island) { // nobody is coming: after a few seconds he either fights his way clear, or he does not
    if (seaTrouble.time < 6) return;
    troubleEl.style.display = 'none';
    if (testView.get('rescue') === 'yes' || (testView.get('rescue') !== 'no' && Math.random() < 0.5)) {
      health = Math.max(15, health - 45);
      showHealth();
      toast('You kick and claw your way back to the surface, coughing. That was close. Mind the flag next time.');
    } else {
      deathCause = seaTrouble.flag.cause.replace(' before the lifeguard could reach you', '').replace(' before the lifeguard could', '');
      hurtPlayer(9999);
    }
    seaTrouble = null;
    swimTime = 0;
    return;
  }
  if (lifeguard && lifeguard.dead <= 0) lifeguard.runTo = here;
  const reached = lifeguard && lifeguard.dead <= 0 && Math.hypot(lifeguard.group.position.x - here.x, lifeguard.group.position.z - here.z) < 1.6;
  if (!reached && seaTrouble.time < 16) return;
  // He is there (or it has simply been too long). One time in twenty he is in time.
  const saved = reached && (testView.get('rescue') === 'yes' || (testView.get('rescue') !== 'no' && Math.random() < RESCUE_CHANCE));
  troubleEl.style.display = 'none';
  if (lifeguard) lifeguard.runTo = lifeguard.home;
  if (saved) {
    fadeEl.style.opacity = 1;
    const spot = seaParts.guard.ashore;
    setTimeout(() => {
      here.copy(spot);
      health = Math.max(25, Math.min(health, 40));
      showHealth();
      knockDown(player, lifeguard.group.position);
      fadeEl.style.opacity = 0;
      toast('The lifeguard hauls you out and pumps the water out of you. You are ALIVE. That almost never happens.');
      if (lifeguard) speak(lifeguard, 'Got one! I actually got one!', 5);
    }, 900);
  } else {
    deathCause = seaTrouble.flag.cause;
    if (lifeguard) speak(lifeguard, 'Ah. Not again.', 5);
    hurtPlayer(9999);
  }
  seaTrouble = null;
  swimTime = 0;
}
// --- Under the sea -------------------------------------------------------------------------------
// Out in deep water, hold C to dive and Space to come up. He can hold his breath for half a
// minute; when it runs out he swims up by himself. Below the surface everything turns blue-green
// and you can only see so far, the way it is under real water.
const BREATH = 30;
let breath = BREATH, wasUnder = false, mirrored = false;
const breathEl = overlay('display:none;left:18px;top:128px;width:172px;height:10px;background:rgba(0,0,0,0.45);border-radius:5px;overflow:hidden');
const breathBar = document.createElement('div');
breathBar.style.cssText = 'height:100%;background:#5fc8f0;border-radius:5px';
breathEl.appendChild(breathBar);
const underEl = overlay('inset:0;background:rgba(20,110,130,0.28);opacity:0;transition:opacity 0.25s');
const fogKeep = new THREE.Color();
// Down there, nothing further off than this can be seen, so nothing further off is drawn.
// A plain shell of water-colour round the camera stands in for the distance.
const murk = new THREE.Mesh(new THREE.SphereGeometry(70, 16, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
murk.renderOrder = -5;
murk.visible = false;
scene.add(murk);
function underwaterLook(dt) {
  if (!mirrored && player.bones) { mirrored = true; player.group.traverse((part) => part.layers.enable(1)); } // so the water shows his reflection
  // His breath: it runs down while his head is under, and comes back quickly at the surface.
  const headUnder = !driving && !boating && (player.dive || 0) > 0.55;
  breath = THREE.MathUtils.clamp(breath + (headUnder ? -dt : dt * 5), 0, BREATH);
  if (breath <= 0 && headUnder && !underwaterLook.told) { underwaterLook.told = true; toast('Out of breath! He heads for the surface.'); }
  if (!headUnder) underwaterLook.told = false;
  breathEl.style.display = breath < BREATH - 0.2 ? 'block' : 'none';
  breathBar.style.width = `${(breath / BREATH) * 100}%`;
  // The camera below the surface of the sea: thick blue-green water all round.
  // A hint, so he knows he can go under (and why not, when he can't).
  const swimmingNow = !driving && !boating && jailed <= 0 && waterDepthAt(player.group.position) > 0.95 && !seaTrouble;
  if (swimmingNow && usePrompt.style.display !== 'block') {
    const inSeaNow = player.group.position.x > seaParts.shoreX, deepEnough = seaBedAt(player.group.position) > 1.6;
    usePrompt.textContent = !inSeaNow ? 'The lake is too shallow and murky to dive in. Try the sea.'
      : !deepEnough ? 'Swim further out to dive: it is too shallow here'
      : headUnder ? 'Hold C to go deeper  ·  Space to come up' : 'Hold C to dive under the water';
    usePrompt.style.display = 'block';
  }
  const under = camera.position.y < 0.17 + swellAt(camera.position.x, camera.position.z) && camera.position.x > seaParts.shoreX;
  if (under) {
    if (!wasUnder) { fogKeep.copy(scene.fog.color); sfx('splash'); camera.far = 76; camera.updateProjectionMatrix(); }
    scene.fog.near = 0.5;
    scene.fog.far = 46;
    scene.fog.color.setRGB(0.07, 0.36, 0.42).multiplyScalar(0.25 + 0.75 * daylight.value);
    murk.material.color.copy(scene.fog.color);
    murk.position.copy(camera.position);
  } else if (wasUnder) {
    scene.fog.near = 260;
    scene.fog.far = 1500;
    scene.fog.color.copy(fogKeep);
    camera.far = 2000;
    camera.updateProjectionMatrix();
  }
  sky.visible = !under;
  murk.visible = under;
  underEl.style.opacity = under ? 1 : 0;
  wasUnder = under;
  if (!under) { scene.fog.near = 260 - 240 * storm; scene.fog.far = 1500 - 1330 * storm; } // in a hurricane you cannot see far through the rain
}
// --- The vault job --------------------------------------------------------------------------------
// A stranger outside Aqua Tower sends him to Lenny, beside the beer shop. Lenny hands over four
// photographs. Each is of somebody there is only one of, and each of them knows one character of
// the four-character code for the vault in Gator Bank. Type the code into the keypad by the vault
// door, and the money inside is his. It can be done again a few days later, with a new code.
const CODE_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789', VAULT_PRIZE = 25000;
// stage: 0 not started, 1 sent to Lenny, 2 has the photographs, 3 the vault is open, 4 emptied (until the day in `until`).
const job = Object.assign({ stage: 0, code: '', known: [false, false, false, false], until: 0 }, saved.job);
const holders = VAULT_PEOPLE.holders, pictures = holders.map(portrait);
let photosOpen = false, codeEntry = false, vaultSwing = job.stage >= 3 ? 1 : 0;
const jobEl = overlay('display:none;left:18px;top:150px;font-size:13px;color:#f3e9d2;background:rgba(28,34,22,0.82);padding:6px 8px;border-radius:8px');
function drawJob() {
  jobEl.style.display = job.stage === 2 || job.stage === 3 ? 'block' : 'none';
  jobEl.innerHTML = `<div style="font-weight:bold;margin-bottom:4px">${job.stage === 3 ? 'THE VAULT IS OPEN' : 'VAULT CODE'}</div><div style="display:flex;gap:5px">` +
    holders.map((person, i) => `<div style="text-align:center"><img src="${pictures[i]}" style="width:42px;display:block;border-radius:3px;opacity:${job.known[i] ? 1 : 0.55}">
      <b style="font-size:19px;color:${job.known[i] ? '#ffe27a' : '#f3e9d2'}">${job.known[i] ? job.code[i] : '?'}</b></div>`).join('') + '</div>';
}
drawJob();
function showPhotos(open = true) {
  photosOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (!open) return;
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Lenny's four photographs</div>
    <div style="margin-bottom:10px">Each of them knows one piece of the vault code. Find them and press E. There is only one of each.</div>
    <div style="display:flex;gap:12px">${holders.map((person, i) => `<div style="width:124px;text-align:center"><img src="${pictures[i]}" style="width:120px;border:2px solid #f3e6c0;border-radius:4px">
      <div style="margin-top:4px"><small>${['1st', '2nd', '3rd', '4th'][i]} piece · ${person.hint}</small></div><b style="color:#ffe27a">${job.known[i] ? `Told you: ${job.code[i]}` : ''}</b></div>`).join('')}</div>
    <div style="margin-top:12px;opacity:0.8">E to put them away. They stay in the corner of the screen.</div>`;
}
// Somebody in the job (or the keypad, or the cash) close enough to use.
function jobNear() {
  const here = player.group.position;
  if (driving || boating) return null;
  const by = (spot, reach) => Math.abs(here.y - (spot.y || 0)) < 1.6 && near(spot.x, spot.z, reach);
  if (by(VAULT_PEOPLE.stranger, 2.3)) return { who: VAULT_PEOPLE.stranger };
  if (by(VAULT_PEOPLE.lenny, 2.3)) return { who: VAULT_PEOPLE.lenny };
  const index = holders.findIndex((person) => by(person, 2.4));
  if (index >= 0) return { who: holders[index], index };
  if (by(gatorBank.userData.keypad, 1.3)) return { keypad: true };
  if (job.stage === 3 && by(gatorBank.userData.loot, 2.2)) return { loot: true };
  return null;
}
// One of them says something: a speech bubble over their head, and the words on screen as well.
function sayAs(spot, text) {
  const body = (npcs.cashiers || []).find((one) => one.spot === spot);
  if (body) speak(body, text, 7);
  toast(`${spot.name}: "${text}"`);
}
function jobUse(target) {
  if (target.keypad) {
    if (job.stage === 3) return toast('The vault is already open. Get in there.');
    if (job.stage === 4) return toast('The keypad is dead. The bank changed everything after the last robbery.');
    codeEntry = true;
    chatOpen = true;
    chatWith = null;
    keys.clear();
    chatBox.value = '';
    chatBox.maxLength = 4;
    chatBox.placeholder = 'Vault code: 4 letters or numbers, then Enter';
    chatBox.style.display = 'block';
    chatBox.focus();
    return;
  }
  if (target.loot) {
    money += VAULT_PRIZE;
    job.stage = 4;
    job.until = day + 3;
    sfx('levelup');
    policeKnow();
    showMoney(); drawJob(); persist();
    return toast(`You stuff your pockets: G$ ${VAULT_PRIZE.toLocaleString('en-US')} in cash! Now run, and get it into a cash machine before something happens to you.`);
  }
  const { who, index } = target;
  if (who === VAULT_PEOPLE.stranger) {
    if (job.stage === 0) { job.stage = 1; persist(); return sayAs(who, 'Psst. You. Want to be rich? Go and see Lenny. He stands beside the Cold Ones beer shop, top of Brew St. Tell him the stranger sent you.'); }
    return sayAs(who, job.stage === 4 ? 'Nice work. Lie low for a few days, then come and find me.' : job.stage === 1 ? 'I told you. Lenny. Beside the beer shop at the top of Brew St.' : 'You have the photographs. What are you standing here for?');
  }
  if (who === VAULT_PEOPLE.lenny) {
    if (job.stage === 0) return sayAs(who, 'Do I know you? No. Get lost.');
    if (job.stage === 3) return sayAs(who, 'It is OPEN? Then what are you doing here? Go!');
    if (job.stage === 4) return sayAs(who, 'Beautiful job. Give it a few days and we go again.');
    if (job.stage === 1) { // he hands over the photographs, and a new code is set
      job.stage = 2;
      job.code = Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
      job.known = [false, false, false, false];
      sfx('pickup');
      sayAs(who, 'The stranger sent you? Good. Four people each know one piece of the code for the vault in Gator Bank. Here are their pictures.');
    } else sayAs(who, 'Lost them already? Here. Look again.');
    drawJob(); persist();
    return showPhotos();
  }
  // One of the four in the photographs.
  if (job.stage !== 2) return sayAs(who, job.stage >= 3 ? 'Vault? What vault? I never said a word.' : ['The cards say you have money trouble.', 'What are you looking at?', 'Do not interrupt a man at the tables.', 'Shh. You will scare the fish.'][index]);
  const piece = job.code[index];
  job.known[index] = true;
  sfx('pickup');
  drawJob(); persist();
  sayAs(who, `${['The first', 'The second', 'The third', 'The fourth'][index]} one is ${/\d/.test(piece) ? 'the number' : 'the letter'} ${piece}. You did not hear it from me.`);
  if (job.known.every(Boolean)) setTimeout(() => toast(`You have the whole code: ${job.code}. Gator Bank is on the main road, between Hotel Tropic and Coral Sands. The keypad is by the vault door.`), 4200);
}
function tryCode(typed) {
  if (!typed) return;
  if (job.stage === 2 && typed === job.code) {
    job.stage = 3;
    sfx('levelup');
    sfx('cell');
    policeKnow(3);
    drawJob(); persist();
    return toast('ACCESS GRANTED. The great steel door swings open... and every alarm in the building goes off!');
  }
  sfx('error');
  toast(`ACCESS DENIED: ${typed}.${job.stage < 2 ? ' You have no idea what the code is. Somebody must know.' : ''}`);
}
function updateJob(dt) {
  if (job.stage === 4 && day >= job.until) { Object.assign(job, { stage: 0, code: '', known: [false, false, false, false] }); drawJob(); persist(); } // the bank has restocked
  const open = job.stage >= 3 ? 1 : 0;
  if (Math.abs(open - vaultSwing) > 0.001 || !updateJob.set) { // the door swings slowly: it weighs tons
    updateJob.set = true;
    vaultSwing += (open - vaultSwing) * Math.min(1, 1.6 * dt);
    setVaultDoor(gatorBank, vaultSwing);
  }
  if (photosOpen && !near(VAULT_PEOPLE.lenny.x, VAULT_PEOPLE.lenny.z, 6)) showPhotos(false);
  if (testView.has('job') && !updateJob.tested && player.bones) { // ?job=2 jumps to a stage (with the code ABCD), for checking it
    updateJob.tested = true;
    Object.assign(job, { stage: Number(testView.get('job')), code: 'AB12', known: [true, true, false, false], until: day + 3 });
    drawJob();
    if (testView.has('photos')) showPhotos();
    if (testView.has('code')) tryCode(testView.get('code'));
  }
  const target = photosOpen || chatOpen ? null : jobNear();
  if (target) {
    usePrompt.textContent = target.keypad ? 'Press E to use the vault keypad' : target.loot ? 'Press E to take the money' : `Press E to talk to ${target.who.name}`;
    usePrompt.style.display = 'block';
  }
}
// --- Traffic, dents and the garage --------------------------------------------------------------------
// Cars drive both ways along the main road. Hitting things in a car dents it, and every dent takes
// a little off its top speed; badly dented, the engine smokes. Fix-It Garage on Brew St knocks
// dents out at G$ 10 each.
const traffic = createTraffic(scene, renderer);
const garage = createMechanic(scene, 606, -44, Math.PI / 2);
const barberShop = createBarber(scene, 643, -44, -Math.PI / 2);
const DENT_PRICE = 10, MOST_DENTS = 12;
const crumple = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 1 }), scuff = new THREE.MeshStandardMaterial({ color: 0x5a5d60, roughness: 0.9, metalness: 0.4 });
const dentRay = new THREE.Raycaster(), dentFrom = new THREE.Vector3(), dentWay = new THREE.Vector3(), dentFace = new THREE.Vector3(0, 0, 1);
function addDent(vehicle) {
  if (Math.hypot(vehicle.group.position.x - player.group.position.x, vehicle.group.position.z - player.group.position.z) < 30) headsTurn();
  vehicle.dentAt = gameTime;
  sfx('boom'); sfx('crash');
  if (vehicle === truck && driving) hurt = Math.max(hurt, 0.35); // (the jolt of it)
  if ((vehicle.dents || 0) >= MOST_DENTS) return;
  vehicle.dents = (vehicle.dents || 0) + 1;
  vehicle.dentMeshes ??= [];
  const size = vehicle.size || (vehicle.own ? { hw: 1.0, hl: 2.75, deck: 1.25 } : { hw: 0.93, hl: 2.4, deck: 0.92 });
  // Most dents are on the end that hit; some are down the sides. Each is put exactly on the car's own bodywork:
  // a line is drawn in from outside the car until it meets the metal, and the dent is pressed in there, lying flat
  // on that panel whichever way it slopes.
  const end = vehicle.speed >= 0 ? 1 : -1, onSide = vehicle.dents % 3 === 0, flank = Math.random() < 0.5 ? -1 : 1;
  const dent = new THREE.Group();
  const scrape = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), scuff), hollow = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), crumple);
  scrape.scale.set(1.2 + Math.random() * 0.7, 0.7 + Math.random() * 0.5, 1);
  hollow.scale.set(0.22 + Math.random() * 0.12, 0.14 + Math.random() * 0.1, 0.02);
  hollow.position.z = 0.003;
  dent.add(scrape, hollow);
  for (let n = 0; n < 3; n++) { const scratch = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + Math.random() * 0.5, 0.018), scuff); scratch.position.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.4, 0.002); scratch.rotation.z = (Math.random() - 0.5) * 0.5; dent.add(scratch); } // scratches trailing off it
  dent.traverse((part) => { part.userData.dent = true; });
  const low = vehicle.shape ? vehicle.shape.ride + vehicle.shape.body * 0.3 : 0.55, high = vehicle.shape ? vehicle.shape.ride + vehicle.shape.body * 0.82 : Math.max(0.65, size.deck - 0.15), height = low + Math.random() * (high - low);
  vehicle.group.updateMatrixWorld(true);
  const start = onSide ? dentFrom.set(flank * 4, height, (Math.random() - 0.5) * size.hl * 1.4) : dentFrom.set((Math.random() - 0.5) * size.hw * 1.4, height, end * 6);
  const way = onSide ? dentWay.set(-flank, 0, 0) : dentWay.set(0, 0, -end);
  dentRay.set(vehicle.group.localToWorld(start.clone()), way.clone().transformDirection(vehicle.group.matrixWorld));
  dentRay.far = 8;
  const found = dentRay.intersectObject(vehicle.group, true).find((one) => one.face && !one.object.userData.dent && !one.object.isSkinnedMesh && !one.object.material.transparent && one.object.visible);
  if (found) {
    const out = found.face.normal.clone().transformDirection(found.object.matrixWorld).applyQuaternion(vehicle.group.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    dent.position.copy(vehicle.group.worldToLocal(found.point.clone())).addScaledVector(out, 0.012);
    dent.quaternion.setFromUnitVectors(dentFace, out);
    dent.rotateZ(Math.random() * 3);
  } else if (onSide) { dent.position.set(flank * (size.hw + 0.02), height, (Math.random() - 0.5) * size.hl * 1.4); dent.rotation.y = flank * Math.PI / 2; }
  else { dent.position.set((Math.random() - 0.5) * size.hw * 1.5, height, end * (size.hl + 0.03)); dent.rotation.y = end > 0 ? 0 : Math.PI; }
  vehicle.group.add(dent);
  vehicle.dentMeshes.push(dent);
  vehicle.baseTop ??= vehicle.topSpeed || 27;
  vehicle.topSpeed = vehicle.baseTop * (1 - Math.min(0.5, vehicle.dents * 0.05));
}
// A car stopped (or nearly) in the road right beside him: he pulls the driver out and it is his.
function jackTraffic() {
  const here = player.group.position;
  const index = traffic.findIndex((car) => car.active && car.speed < 3.5 && Math.hypot(car.group.position.x - here.x, car.group.position.z - here.z) < 3.4);
  if (index < 0) return;
  const [car] = traffic.splice(index, 1);
  traffic.add(); // another takes its place on the road
  Object.assign(car, { heading: car.group.rotation.y, speed: 0, steer: 0, stolen: false, traffic: false, name: car.name, seated: true });
  clearPeople(car); // (out they get)
  vehicles.push(car);
  toast(`You drag the driver out of the ${car.name}!`);
}
// On Jamaica: a car or a motorbike that has stopped beside him. He pulls the driver or rider off and it is his.
function jackIsland() {
  const here = player.group.position;
  const index = islandTraffic.findIndex((one) => one.speed < 3.5 && Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 3.2);
  if (index < 0) return;
  const [one] = islandTraffic.splice(index, 1);
  islandTraffic.add(one, here.x, here.z); // another takes its place, coming in from the far end of the road
  if (one.rider) { one.group.remove(one.rider); one.rider = null; }
  clearPeople(one);
  Object.assign(one, { speed: 0, steer: 0, steerers: one.steerers || [], stolen: false, name: one.bike ? 'motorbike' : 'car', topSpeed: one.bike ? 42 : one.topSpeed || 30, reach: one.bike ? 2.6 : 3.4 });
  one.group.rotation.set(0, one.heading, 0);
  vehicles.push(one);
  toast(one.bike ? 'You shove the rider off the motorbike!' : 'You drag the driver out of the car!');
}
// The car that could be mended right now: the one he is driving (or standing beside), outside the garage.
function mechanicJob() {
  if (boating || !near(garage.bay.x, garage.bay.z, 9)) return null;
  const car = driving ? truck : nearVehicle();
  return car && Math.hypot(car.group.position.x - garage.bay.x, car.group.position.z - garage.bay.z) < 10 ? car : null;
}
// The black market. At the garage, a quick swipe of the mouse to the left (or the left arrow key) turns the
// page to what Mick does on the quiet: he buys stolen cars, no questions asked. Swipe right to go back.
let blackMarket = false, swipe = 0, swipeAt = 0;
const marketEl = overlay('display:none;left:50%;top:50%;transform:translate(-50%,-50%);width:430px;max-width:86%;background:rgba(12,12,14,0.95);border:2px solid #d9141e;border-radius:12px;padding:16px 20px;color:#f3e9d2;font-size:15px;z-index:5');
function hotPrice(car) {
  if (car.plane || car.ferry || (!car.stolen && !car.own)) return 0; // (his own he can sell too: and it comes back)
  const worth = Math.round(((car.baseTop ?? car.topSpeed ?? 30) * 9 + (/sports|classic/.test(car.name) ? 160 : /police|patrol/.test(car.name) ? 220 : 0)) / 10) * 10;
  return Math.max(20, worth - (car.dents || 0) * 25);
}
function drawBlackMarket(car) {
  const price = hotPrice(car);
  marketEl.innerHTML = `<div style="font-size:21px;font-weight:bold;color:#ff3b30;letter-spacing:2px">BLACK MARKET</div>
    <div style="margin:6px 0 10px;opacity:0.85">Mick wipes his hands and lowers his voice. "I know a man who buys cars. No papers, no questions."</div>
    <div style="padding:9px 0;border-top:1px solid #3a2a2a;border-bottom:1px solid #3a2a2a">${car.plane ? '"An aeroplane? Do I look like an airport?"' : !car.stolen ? `This ${car.name} is not stolen. "Bring me something hot."`
      : `<b>${car.own ? "Your own" : "Stolen"} ${car.name}</b>${car.own ? `<div style="font-size:12.5px;opacity:0.75;margin-top:3px">"Yours? Fine. And if it should happen to turn up at your place again in a couple of minutes, I know nothing."</div>` : ""}<span style="float:right;color:#8fe08f;font-weight:bold">G$ ${price}</span><div style="font-size:12.5px;opacity:0.75;margin-top:3px">${car.dents ? `${car.dents} dent${car.dents > 1 ? 's' : ''}: G$ ${car.dents * 25} off. Bring them in clean for the best price.` : 'Not a mark on it: top price.'}</div>`}</div>
    <div style="margin-top:10px;opacity:0.8">${price ? 'Press E to sell it  ·  ' : ''}swipe right ▶ to go back</div>`;
}
function sellHotCar() {
  const car = mechanicJob(), price = car ? hotPrice(car) : 0;
  if (!price) return sfx('error');
  if (driving && truck === car) { // out he gets first
    driving = false; setEngine(car, false); car.speed = 0;
    player.group.position.set(car.group.position.x + Math.cos(car.heading) * 1.7, car.group.position.y, car.group.position.z - Math.sin(car.heading) * 1.7);
    player.group.visible = true;
  }
  money += price;
  sfx('coin'); sfx('wrench');
  showMoney(); persist();
  toast(`Mick counts out G$ ${price} and drives the ${car.name} round the back. "Never saw you. Never saw the car."${car.own ? " It will be back where you keep it in a couple of minutes." : ""}`);
  const back = car.start || (car.own ? { x: car.group.position.x, y: car.group.position.y, z: car.group.position.z, heading: car.heading ?? car.group.rotation.y } : null); // where it turns up again
  // The car is gone. If it had a place of its own (a parked car), another turns up there in a couple of minutes.
  for (const dent of car.dentMeshes || []) car.group.remove(dent);
  Object.assign(car, { dents: 0, dentMeshes: [], topSpeed: car.baseTop ?? car.topSpeed, stolen: false, speed: 0 });
  car.group.visible = false;
  car.group.position.y = -200;
  if (back) setTimeout(() => { car.group.position.set(back.x, back.y, back.z); car.group.rotation.y = car.heading = back.heading; car.group.visible = true; }, 120000);
  else { const at = vehicles.indexOf(car); if (at >= 0) vehicles.splice(at, 1); }
  if (truck === car) truck = homeTruck;
  blackMarket = false;
}
window.addEventListener('mousemove', (e) => { // a swipe: the mouse going a long way sideways in a short time
  if (!mechanicJob()) return;
  const now = performance.now();
  if (now - swipeAt > 260) swipe = 0;
  swipeAt = now;
  swipe += e.movementX || 0;
  if (swipe < -260 && !blackMarket) { blackMarket = true; swipe = 0; sfx('click'); }
  if (swipe > 260 && blackMarket) { blackMarket = false; swipe = 0; sfx('click'); }
});
window.addEventListener('keydown', (e) => { if (mechanicJob() && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { blackMarket = e.code === 'ArrowLeft'; sfx('click'); } });
function repairCar() {
  const car = mechanicJob(), dents = car.dents || 0, pane = car.glass ? 15 : 0, bill = dents * DENT_PRICE + pane;
  if (!dents && pane) { if (money < pane) return sfx('error'), toast(`Mick: "New windscreen, G$ ${pane}." You only have G$ ${money} on you.`); money -= pane; mendScreen(car); sfx('wrench'); sfx('buy'); showMoney(); persist(); return toast(`Mick fits a new windscreen for G$ ${pane}.`); }
  if (!dents) return toast('Mick looks it over. "Not a mark on it. Come back when you have hit something."');
  if (money < bill) return sfx('error'), toast(`Mick counts ${dents} dent${dents > 1 ? 's' : ''}: G$ ${bill}. You only have G$ ${money} on you.`);
  money -= bill;
  for (const dent of car.dentMeshes || []) car.group.remove(dent);
  Object.assign(car, { dents: 0, dentMeshes: [], topSpeed: car.baseTop ?? car.topSpeed });
  if (pane) mendScreen(car);
  sfx('wrench');
  sfx('buy');
  showMoney(); persist();
  toast(`Mick knocks out ${dents} dent${dents > 1 ? 's' : ''} for G$ ${bill}. Good as new.`);
}
let smokeTick = 0;
// Rubber left on the road: sliding sideways, or stamping on the brakes at speed, each back tyre draws a black line
// where it went, and smokes. (The last few hundred metres of it stay; older marks are worn away.)
const tyreMarks = { mesh: null, next: 0, last: null, puff: 0 }, MARKS = 600, markAt = new THREE.Object3D();
function layTyreMarks(dt) {
  const p = truck.group.position;
  const sliding = !truck.plane && !truck.board && !truck.scooter && (truck.skid > 0.2 || truck.locked) && Math.abs(truck.speed) > 3 && waterDepthAt(p) <= 0;
  if (!sliding) { tyreMarks.last = null; return; }
  if (!tyreMarks.mesh) {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MARKS);
    mesh.count = 0; mesh.frustumCulled = false; mesh.userData.everywhere = true; mesh.renderOrder = 2;
    scene.add(mesh);
    tyreMarks.mesh = mesh;
  }
  const fx = Math.sin(truck.heading), fz = Math.cos(truck.heading), hw = (truck.size?.hw ?? 0.9) * 0.82, back = (truck.size?.hl ?? 2.2) * 0.62;
  const now = (truck.bike ? [0] : [-1, 1]).map((side) => [p.x - fx * back + fz * side * hw, p.z - fz * back - fx * side * hw]);
  if ((tyreMarks.puff -= dt) <= 0 && (truck.skid > 0.3 || Math.abs(truck.speed) > 8)) { tyreMarks.puff = 0.07; const [x, z] = now[(Math.random() * now.length) | 0]; emitSmoke(gun, puffSpot.set(x, p.y + 0.15, z), 1.3); }
  if (!tyreMarks.last || tyreMarks.last.length !== now.length) { tyreMarks.last = now; return; }
  if (Math.hypot(now[0][0] - tyreMarks.last[0][0], now[0][1] - tyreMarks.last[0][1]) < 0.45) return;
  now.forEach(([x, z], i) => {
    const [ox, oz] = tyreMarks.last[i], long = Math.hypot(x - ox, z - oz);
    if (long > 4) return;
    markAt.position.set((x + ox) / 2, p.y + 0.03, (z + oz) / 2);
    markAt.rotation.set(0, Math.atan2(x - ox, z - oz), 0);
    markAt.scale.set(truck.bike ? 0.12 : 0.2, 1, long + 0.06);
    markAt.updateMatrix();
    tyreMarks.mesh.setMatrixAt(tyreMarks.next, markAt.matrix);
    tyreMarks.next = (tyreMarks.next + 1) % MARKS;
    tyreMarks.mesh.count = Math.min(MARKS, tyreMarks.mesh.count + 1);
  });
  tyreMarks.mesh.instanceMatrix.needsUpdate = true;
  tyreMarks.last = now;
}
// What can be heard close by: the three nearest cars on the move, and anyone standing or strolling within earshot.
function heardNear(here, dt) {
  const cars = [], talkers = [];
  for (const list of [traffic, islandTraffic]) for (const car of list) {
    if (car.active === false || !car.group.visible || car === truck) continue;
    const d = Math.hypot(car.group.position.x - here.x, car.group.position.z - here.z), closing = car.heardAt !== undefined ? (car.heardAt - d) / Math.max(dt, 1e-3) : 0;
    car.heardAt = d;
    if (d < 48) cars.push({ d, speed: Math.abs(car.speed || 0), closing });
  }
  cars.sort((a, b) => a.d - b.d);
  if (!driving && !boating) for (const one of npcs) {
    if ((one.state !== 'idle' && one.state !== 'walk') || !one.group.visible) continue;
    const d = Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z);
    if (d < 9 && Math.abs(one.group.position.y - here.y) < 2.5) talkers.push({ d, high: one.kind === 'woman' });
  }
  return { cars: cars.slice(0, 3), talkers };
}
function updateRoads(dt) {
  if (!npcs.view) return;
  if (player.group.position.x > -400 && player.group.position.z > -300) updateAirport(airport, dt);
  if (ticketOpen && !ticketDesk()) setTickets(false);
  if (testView.has('ticket') && !updateRoads.flew && player.bones && ticketDesk()) { updateRoads.flew = true; setTickets(true); if (testView.get('ticket') !== 'menu') ticketKey(`Digit${testView.get('ticket')}`); } // ?ticket=1 buys the first one
  if (testView.has('plane') && !updateRoads.flew && player.bones) { updateRoads.flew = true; truck = airport.planes[Number(testView.get('plane')) || 0]; driving = true; player.group.visible = false; truck.heading = Number(testView.get('head') ?? 0); if (testView.has('onrunway')) truck.group.position.set(260, 0.07, 175); } // ?plane=0 starts in one
  const here = player.group.position, onFoot = !driving && !boating;
  // What traffic has to stop for: him, every other car, and anybody walking in the road.
  const blockers = onFoot ? [{ x: here.x, z: here.z, r: 0.7 }] : [];
  for (const one of vehicles) blockers.push({ x: one.group.position.x, z: one.group.position.z, r: 2.3 });
  for (const one of npcs) if (!one.away && one.state !== 'dead' && one.group.position.z > -7.6 && one.group.position.z < -1.4) blockers.push({ x: one.group.position.x, z: one.group.position.z, r: 0.5 });
  updateTraffic(traffic, dt, npcs.view, blockers, (car) => { if (Math.hypot(car.group.position.x - here.x, car.group.position.z - here.z) < 45) { sfx('horn'); noiseAt(npcs, car.group.position.x, car.group.position.z, 16); } });
  for (const car of traffic) {
    if (!car.active) continue;
    const dx = here.x - car.group.position.x, dz = here.z - car.group.position.z;
    if (onFoot && here.y < 1.5 && Math.abs(dx) < car.size.hl + 0.4 && Math.abs(dz) < car.size.hw + 0.4) {
      // On foot he can't walk through one. If it was still moving when it reached him, he is run over.
      if (car.speed > 3.5 && dx * car.dir > 0 && player.downTime < 0 && !downed) {
        if (health - car.speed * 2.5 <= 0) deathCause = `You were run over by a ${car.name}.`;
        knockDown(player, car.group.position);
        if (car.speed > 6) breakBone('leg');
        hurtPlayer(Math.round(car.speed * 2.5));
        sfx('crash');
        car.stun = 3;
        car.speed = 0;
      }
      here.z = car.group.position.z + Math.sign(dz || 1) * (car.size.hw + 0.4);
    } else if (driving && Math.hypot(dx, dz) < 2.8) {
      // Driving into one: both stop dead, and his car takes a dent.
      const apart = Math.hypot(dx, dz) || 1;
      truck.group.position.x += dx / apart * (2.8 - apart);
      truck.group.position.z += dz / apart * (2.8 - apart);
      if (Math.abs(truck.speed) > 4 && gameTime - (truck.dentAt ?? -9) > 0.8) addDent(truck);
      truck.speed *= -0.25;
      car.stun = 3;
      car.speed = 0;
    }
  }
  if (driving) {
    if (truck.bump > 7 && gameTime - (truck.dentAt ?? -9) > 0.9) addDent(truck); // hit a wall, a lamp post, a parked car...
    else if (truck.bump > 2.5 && gameTime - (truck.thudAt ?? -9) > 0.6) { truck.thudAt = gameTime; sfx('thud'); } // a gentler knock: no damage, but you hear it
    layTyreMarks(dt);
    if ((truck.skid > 0.16 || (truck.locked && !truck.board && !truck.scooter)) && gameTime - (truck.skidAt ?? -9) > 0.28) { truck.skidAt = gameTime; sfx('skid'); } // tyres squealing in a slide
    if (testView.has('dents') && !updateRoads.dented) { updateRoads.dented = true; for (let i = 0; i < Number(testView.get('dents')); i++) addDent(truck); }
    smokeTick -= dt;
    if ((truck.dents || 0) >= 4 && smokeTick <= 0) { // badly knocked about: smoke from under the bonnet
      smokeTick = 0.22;
      const length = (truck.size?.hl ?? 2.5) * 0.7;
      emitSmoke(gun, puffSpot.set(truck.group.position.x + Math.sin(truck.heading) * length, truck.group.position.y + 1.15, truck.group.position.z + Math.cos(truck.heading) * length), 0.5 + truck.dents * 0.09);
    }
  }
  // Haircuts: put the saved one on once he has loaded, and carry on with a trim in progress.
  if (!hairReady && player.bones) {
    hairReady = true;
    if (testView.has('hair')) {
      hairKey = testView.get('hair');
      const head = player.bones.head, tip = player.group.getObjectByName('HeadTop_End'), size = head.getWorldScale(new THREE.Vector3());
      const at = head.getWorldPosition(new THREE.Vector3()), top = tip ? tip.getWorldPosition(new THREE.Vector3()) : at;
      const wear = player.group.getObjectByName('Wolf3D_Headwear'), skull = player.group.getObjectByName('Wolf3D_Head');
      skull?.geometry.computeBoundingBox();
      console.log(`TEST head: bone scale ${size.x.toFixed(3)} bone y ${at.y.toFixed(3)} top y ${top.y.toFixed(3)} tip local ${tip ? tip.position.toArray().map((n) => n.toFixed(3)) : 'none'} feet y ${player.group.position.y.toFixed(2)} headmesh box ${skull ? JSON.stringify(skull.geometry.boundingBox.min.toArray().map((n) => +n.toFixed(3))) + JSON.stringify(skull.geometry.boundingBox.max.toArray().map((n) => +n.toFixed(3))) : 'none'} wear ${!!wear}`);
    }
    if (hairKey !== 'own') applyHair(hairKey, !testView.has('nohat'));
  }
  if (trim) {
    trim.time += dt;
    here.set(barberShop.chair.x, here.y, barberShop.chair.z);
    player.group.rotation.y = barberShop.facing;
    if (Math.floor(trim.time / 0.32) !== Math.floor((trim.time - dt) / 0.32)) sfx('snip');
    if (trim.time > 4.5) {
      applyHair(trim.cut.key, true); // and the hat goes back on
      persist();
      toast({ Good: `Tony spins the chair round. "${trim.cut.name}. Sharp." Your hat goes back on.`, Okay: `"There. ${trim.cut.name}." It is... fine. Your hat goes back on.`, Bad: `Tony steps back and winces. "${trim.cut.name}. No refunds." You put your hat back on quickly.` }[trim.cut.grade]);
      trim = null;
    }
  }
}
function roadPrompts() {
  if (fillSpot()) { const at = fillSpot(); usePrompt.textContent = at === 'charge' ? `Scooter charging  ·  press 1 for a full charge, G$ ${CHARGE_PRICE}` : `Gator Gas  ·  1: quarter tank G$ 10  ·  2: half tank G$ 20  ·  3: full tank G$ 30`; usePrompt.style.display = 'block'; return; }
  if (trip?.ferry) { usePrompt.textContent = 'On the ferry to Miami. Enjoy the crossing.'; usePrompt.style.display = 'block'; return; }
  if (atCellLock() && !chatOpen) { usePrompt.textContent = 'Press E to open the cell'; usePrompt.style.display = 'block'; return; }
  if (atThreads() && !wearOpen && !chatOpen) { usePrompt.textContent = 'Press E to look at the clothes and accessories'; usePrompt.style.display = 'block'; return; }
  if (arcadeSpot() >= 0 && !arcadeGames.playing && !chatOpen) { usePrompt.textContent = `Press E to play ${arcadeHall.cabinets[arcadeSpot()].name}  ·  G$ ${ARCADE_PRICE}`; usePrompt.style.display = 'block'; return; }
  if (ferryDesk() && !chatOpen) { usePrompt.textContent = `Press E to take the ferry to Miami  ·  G$ ${FERRY_FARE}`; usePrompt.style.display = 'block'; return; }
  if (cab?.phase === 'riding') { usePrompt.textContent = cab.stopping ? 'The taxi is pulling over...' : `In a taxi to ${cab.stop.name}  ·  press F to get out here`; usePrompt.style.display = 'block'; return; }
  if (trip) { usePrompt.textContent = trip.tour ? 'Sightseeing over Miami. Sit back and look out of the window.' : `Flying to ${trip.to.name}. Sit back.`; usePrompt.style.display = 'block'; return; }
  if (atDoctor() && !chatOpen) { const fee = doctorBill(), doc = atDoctor(); usePrompt.textContent = fee ? `Press E to be treated by ${doc.name} (${doc.jm ? jd(fee * JM_RATE) : gs(fee)})` : `Press E for a check-up with ${doc.name}`; usePrompt.style.display = 'block'; return; }
  if (fxOpen && !islandAtm()) setFx(false);
  if (islandAtm() && !fxOpen) { usePrompt.textContent = 'Press E to use the cash machine (it changes money)'; usePrompt.style.display = 'block'; return; }
  if (atAltar() && !chatOpen) { usePrompt.textContent = 'Press E to kneel at the altar for a quiet moment'; usePrompt.style.display = 'block'; return; }
  if (atIrieBar() && !chatOpen) { usePrompt.textContent = `Press E to buy a round for everybody (${jd(ROUND_PRICE)})`; usePrompt.style.display = 'block'; return; }
  if (ticketDesk() && !ticketOpen && !chatOpen) { usePrompt.textContent = 'Press E to buy a plane ticket'; usePrompt.style.display = 'block'; return; }
  if (driving && truck.plane) { // how to fly, while he is doing it
    const fast = truck.speed >= truck.takeoff, up = truck.group.position.y > 1;
    usePrompt.textContent = up ? 'Shift climbs · C descends · A/D turn · S slows down (not too slow!) · land gently, then Space to brake' : fast ? 'Fast enough: hold Shift to take off' : 'Hold W for full throttle · A/D steer · Space brakes · F gets out when stopped';
    usePrompt.style.display = 'block';
    return;
  }
  if (shopOpen || martOpen || casinoOpen || atmOpen || boxOpen || barberOpen || chatOpen || trim) return;
  const car = mechanicJob();
  if (!car) blackMarket = false;
  marketEl.style.display = car && blackMarket ? 'block' : 'none';
  if (car && blackMarket) drawBlackMarket(car);
  else if (car) { usePrompt.textContent = (car.dents ? `Press E: Mick fixes ${car.dents} dent${car.dents > 1 ? 's' : ''}${car.glass ? ' and the windscreen' : ''} for G$ ${car.dents * DENT_PRICE + (car.glass ? 15 : 0)}` : car.glass ? 'Press E: Mick fits a new windscreen for G$ 15' : 'Fix-It Garage: no dents on this one') + '   ·   ◀ swipe the mouse left'; usePrompt.style.display = 'block'; }
  else if (atBarber()) { usePrompt.textContent = 'Press E for a haircut'; usePrompt.style.display = 'block'; }
  else if (!driving && !boating && traffic.some((one) => one.active && one.speed < 3.5 && near(one.group.position.x, one.group.position.z, 3.4))) { usePrompt.textContent = 'Press F to pull the driver out and take the car'; usePrompt.style.display = 'block'; }
}

const gameMap = createMap();
// Miami Airport, out on the grass behind the far-side towers, with two planes to fly.
const airport = createAirport(scene);
const islandTraffic = createIslandTraffic(scene, renderer, airport.islandRoad); // cars and motorbikes on Jamaica's road
// Cuba, north of Jamaica: another place the planes fly to.
const cuba = createCuba(scene, renderer);
airport.stations.push(cuba.station);
airport.tills.push(...cuba.tills);
// The Bahamas, south-east of Miami: four sandy cays on a shallow bank. Planes fly there too, and so can a jet ski.
const bahamas = createBahamas(scene);
airport.stations.push(bahamas.station);
airport.tills.push(...bahamas.tills);
city.casino.slots.push(...bahamas.slots);        // (the slot machines on the Lucky Gator work like the ones in town)
for (const ski of bahamas.skis) addJetSki(seaParts, ski.x, ski.z, ski.heading, ski.hull, ski.trim);
shelterIslands(seaParts); /* the lagoons round the islands, and the bank in the Bahamas, are sheltered from the big waves */

// --- Nothing can be walked through ------------------------------------------------------------------
// Once everything has been built, whatever is drawn and stands in the way is made solid (see solid.js). Each frame
// the player is then slid out of those things, out of other people, and out of cars.
let solidReady = false, weldAt = 0, weldPlan = 0, weldDone = false, weldTold = 0, moversKept = null;
function keepSolid() {
  if (!player.bones || boarding || trip || downed) return;
  const here = player.group.position;
  if (!solidReady) {
    solidReady = true;
    const movers = new Set([player.group, cabCar.group, ambulance, streetCar, pursuit.car, airport.shuttle.group, airport.ferry.group, ...vehicles.map((one) => one.group), ...traffic.map((one) => one.group), ...islandTraffic.map((one) => one.group)]);
    { // Surfaces seen at a slant (a road running away from you, a wall you are walking beside) stay sharp instead of smearing.
      const most = Math.min(8, renderer.capabilities.getMaxAnisotropy()), done = new Set();
      scene.traverse((part) => { for (const material of part.material ? [part.material].flat() : []) for (const name of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap']) { const picture = material[name]; if (picture && !done.has(picture) && picture.anisotropy < most) { picture.anisotropy = most; picture.needsUpdate = true; done.add(picture); } } });
    }
    const count = buildSolids(scene, movers);
    moversKept = movers;
    if (new URLSearchParams(location.search).get('smooth') !== 'off') { const smoothed = smoothBlocks(scene, movers); if (testView.has('smooth')) console.log(`TEST smooth: ${smoothed} blocks rounded`); } // (hard edges taken off: see smooth.js)
    findStreetLamps();
    if (testView.get('batch') !== 'off') { weldPlan = planBatches(scene, movers); weldAt = performance.now() + 4000; } // (welded a few seconds from now: see below)
    if (testView.has('solids')) { console.log(`TEST solids: ${count}`); if (testView.get('solids') === 'show') showSolids(scene); }
  }
  // Fewer pieces to draw (see batch.js): four seconds after everything is built, whatever has not moved is welded.
  if (weldAt && performance.now() > weldAt) { weldAt = 0; const welded = buildBatches(scene); if (testView.has('batch')) console.log(`TEST batch: ${weldPlan} looked at, ${welded} welded into ${batchCount()}; drawing ${renderer.info.render.calls} calls before`); weldDone = true; if (testView.get('places') !== 'off') { const put = makePlaces(scene, moversKept); if (testView.has('batch')) console.log(`TEST places: ${put} things gathered`); } }
  if (weldDone) { watchBatches(scene, here); if (testView.has('batch') && (weldTold = (weldTold || 0) + 1) === 90) console.log(`TEST batch: now ${batchCount()} welds, ${renderer.info.render.calls} draw calls, ${renderer.info.render.triangles} triangles`); }
  pushOutSolids(here, 0.35);
  if (jailed <= 0 || lockUp === prison) {
    const held = npcs.grip?.victim;
    for (const npc of npcs) if (npc.state !== 'dead' && npc !== held && !npc.floored && npc.group.visible) pushOutPerson(here, npc.group.position);
    for (const one of npcs.cashiers || []) if (one.dead <= 0 && one !== held && one.group.visible && !one.spot?.swimmer) pushOutPerson(here, one.group.position);
    for (const cop of npcs.officers || []) if (cop.state !== 'dead' && cop !== held && cop.group.visible) pushOutPerson(here, cop.group.position);
  }
  for (const car of vehicles) {
    if (car.plane || !car.group.visible) continue;
    const size = car.size || (car.scooter || car.bike ? { hw: 0.3, hl: 0.85 } : car.own ? { hw: 1.0, hl: 2.75 } : { hw: 0.93, hl: 2.4 });
    pushOutCar(here, car.group.position, car.group.rotation.y, size.hw, size.hl, 0.25);
  }
  for (const car of traffic) if (car.group.visible) pushOutCar(here, car.group.position, car.group.rotation.y, 0.93, 2.3, 0.25);
  for (const car of islandTraffic) if (car.group.visible) pushOutCar(here, car.group.position, car.group.rotation.y, car.bike ? 0.3 : 0.93, car.bike ? 0.9 : 2.3, 0.25);
}
// --- Threads: clothes and accessories -------------------------------------------------------------------
// The shop on Brew St, between the barber and the police station. An outfit dyes the suit he stands up in; an
// accessory is put on (and can be taken off again, and put back, for nothing once it is his). Both are remembered.
const clothesShop = createClothesShop(scene, 643.5, -50.9);
// Snappy's: the burger bar at the end of Brew St, past the arcade and Threads, beside the police car park. Press E at the counter to order.
const burgerBar = createBurgerBar(scene, 655, -67);
const wardrobe = Object.assign({ outfit: 'own', outfits: ['own'], owned: [], on: [] }, saved.wear);
// --- Who he is ---------------------------------------------------------------------------------------------
// Chosen on the way into the game, after the loading screen. The Gangster is the man as he came. The Comrade is
// the same man in a long grey-green coat, dark trousers, black boots and a fur hat with a red star.
const CHARACTERS = [
  { key: 'gangster', name: 'THE GANGSTER', blurb: 'Miami born. Sharp suit, sharper temper.' },
  { key: 'comrade', name: 'THE COMRADE', blurb: 'Fresh off the boat from Moscow. Fur hat, long coat, no smile.' },
  { key: 'heavy', name: 'THE HEAVYWEIGHT', blurb: 'Tall and built like a door. Nobody asks him twice.' },
];
const COMRADE_SUIT = { top: 0x5d6354, bottom: 0x33362f, shoes: 0x141414 }, HEAVY_SUIT = { top: 0x1b1c20, bottom: 0x1b1c20, shoes: 0xf4f0e6 };
let character = new URLSearchParams(location.search).get('as') || (() => { try { return localStorage.getItem('gta7-character'); } catch { return null; } })() || 'gangster';
let furHat = null, fedora = null, picking = false, earphones = true; // (earphones in from the start: rap in his ears wherever he walks. N changes it, or turns it off)
// The Comrade says a word or two of Russian when he hits somebody, is hurt, or starts talking to someone.
const RU_HIT = ['Davai!', 'Na!', 'Poluchi!', 'Ura!', 'Vot tak!'], RU_HURT = ['Blin!', 'Chyort!', 'Oy!', 'Nichevo...'], RU_HELLO = ['Privet.', 'Zdravstvuyte.', 'Da?', 'Tovarishch!'], RU_DRINK = ['Na zdorovye!', 'Khorosho.', 'Like water.', 'In Moscow, this is breakfast.'];
let ruSaidAt = -9;
function ruSay(lines, chance = 1) {
  if (character !== 'comrade' || Math.random() > chance || gameTime - ruSaidAt < 2.5 || !player.bones) return;
  ruSaidAt = gameTime;
  me ??= { group: player.group, self: true };
  speak(me, any(lines), 2.2);
}
// His bottle of vodka: one long pull puts him right back on his feet. It is full again every morning. (Press 9.)
let vodkaDay = (() => { try { return Number(localStorage.getItem('gta7-vodka-day') ?? -1); } catch { return -1; } })();
function drinkVodka() {
  if (character !== 'comrade' || downed || jailed > 0) return;
  if (vodkaDay === day) return sfx('error'), toast('Your vodka bottle is empty. It will be full again tomorrow.');
  vodkaDay = day;
  try { localStorage.setItem('gta7-vodka-day', String(day)); } catch {}
  health = 100; showHealth(); sfx('drink');
  ruSay(RU_DRINK);
  toast('A long pull of vodka. Full health. The bottle is empty until tomorrow.');
}
function updateCharacter() {
  if (!player.bones) return;
  if (character === 'comrade') {
    fedora ??= player.group.getObjectByName('Wolf3D_Headwear');
    if (fedora?.visible) fedora.visible = false;
    if (myHat?.visible) myHat.visible = false;
    if (!furHat) { furHat = makeUshanka(); player.bones.head.add(furHat); furHat.traverse((piece) => piece.layers.enable(1)); }
    furHat.visible = true;
    if (!updateCharacter.pale) {                                               // clean-shaven, and pale: he has not seen much sun
      updateCharacter.pale = true;
      player.group.traverse((part) => {
        if (!part.isMesh) return;
        if (/Beard/i.test(part.name)) part.visible = false;
        else if (/Wolf3D_(Head|Body)$/i.test(part.name)) { part.material = part.material.clone(); part.material.color.setRGB(1.3, 1.42, 1.52); }
      });
    }
  } else if (furHat) furHat.visible = false;
  if (character === 'heavy') {
    fedora ??= player.group.getObjectByName('Wolf3D_Headwear');
    if (fedora?.visible) fedora.visible = false;                              // bare-headed
    if (myHat?.visible) myHat.visible = false;
    if (!updateCharacter.built) {
      updateCharacter.built = true;
      const bone = (name) => player.group.getObjectByName(name);
      // Tall: the whole of him is a little bigger. Strong: a deeper chest and wider shoulders, a thick neck, heavy
      // arms and solid legs (thicker, not longer), with his head kept the size it was.
      let whole = player.bones.hips;
      while (whole.parent && whole.parent !== player.group) whole = whole.parent;
      whole.scale.multiplyScalar(1.07);
      bone('Spine2')?.scale.setScalar(1.12);
      bone('Neck')?.scale.set(1.14 / 1.12, 1 / 1.12, 1.14 / 1.12);
      bone('Head')?.scale.set(1 / 1.14, 1, 1 / 1.14);
      for (const name of ['LeftArm', 'RightArm']) bone(name)?.scale.set(1.13, 1, 1.13);
      for (const name of ['LeftUpLeg', 'RightUpLeg']) bone(name)?.scale.set(1.1, 1, 1.1);
      player.group.traverse((part) => {                                       // dark skin
        if (part.isMesh && /Wolf3D_(Head|Body)$/i.test(part.name)) { part.material = part.material.clone(); part.material.color.setRGB(0.22, 0.17, 0.16); }
      });
    }
  }
}
// The pictures on the two cards.
function drawPortrait(canvas, who) {
  const ink = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const oval = (x, y, rx, ry, colour) => { ink.fillStyle = colour; ink.beginPath(); ink.ellipse(x, y, rx, ry, 0, 0, 7); ink.fill(); };
  const shape = (colour, ...spots) => { ink.fillStyle = colour; ink.beginPath(); spots.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y))); ink.fill(); };
  if (who === 'comrade') {
    ink.fillStyle = '#c4161c'; ink.fillRect(0, 0, W, H);                                         // the red flag...
    for (let fold = 0; fold < 5; fold++) { const shade = ink.createLinearGradient(fold * 64 - 20, 0, fold * 64 + 44, 0); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.5, 'rgba(0,0,0,0.16)'); shade.addColorStop(1, 'rgba(0,0,0,0)'); ink.fillStyle = shade; ink.fillRect(0, 0, W, H); }
    ink.strokeStyle = ink.fillStyle = '#f7c81e'; ink.lineCap = 'round';                          // ...with the hammer and sickle in gold, and a star above them
    ink.lineWidth = 11; ink.beginPath(); ink.arc(72, 78, 36, -0.5 * Math.PI, 0.75 * Math.PI); ink.stroke();
    ink.lineWidth = 8; ink.beginPath(); ink.moveTo(46, 104); ink.lineTo(32, 118); ink.stroke();
    ink.lineWidth = 9; ink.beginPath(); ink.moveTo(104, 118); ink.lineTo(54, 60); ink.stroke();
    ink.save(); ink.translate(52, 58); ink.rotate(-0.72); ink.fillRect(-18, -8, 36, 15); ink.restore();
    ink.lineWidth = 3; ink.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; ink.lineTo(72 + Math.cos(a) * r, 22 + Math.sin(a) * r); } ink.closePath(); ink.stroke();
    shape('#565c4e', [52, H], [64, 232], [96, 206], [164, 206], [196, 232], [208, H]);          // the coat
    shape('#454a3f', [96, 206], [130, 262], [164, 206], [150, 200], [110, 200]);                 // its collar
    shape('#2a2d27', [126, 262], [134, 262], [136, H], [124, H]);
    for (const y of [284, 312]) for (const x of [112, 148]) oval(x, y, 4.5, 4.5, '#d9b24a');     // brass buttons
    shape('#e3b99a', [116, 180], [144, 180], [146, 212], [114, 212]);                            // neck
    oval(130, 150, 36, 44, '#e9c2a4');                                                           // face
    oval(130, 104, 46, 28, '#4a443c'); ink.fillStyle = '#4a443c'; ink.fillRect(84, 100, 92, 26); // the fur hat
    oval(86, 118, 9, 20, '#38332d'); oval(174, 118, 9, 20, '#38332d'); ink.fillStyle = '#38332d'; ink.fillRect(98, 110, 64, 18);
    ink.fillStyle = '#c8141e'; ink.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.4 : 8; ink.lineTo(130 + Math.cos(a) * r, 119 + Math.sin(a) * r); } ink.fill();
    ink.fillStyle = '#3a2c22'; ink.fillRect(108, 141, 17, 3.5); ink.fillRect(135, 141, 17, 3.5); // heavy brows
    oval(117, 151, 3.6, 2.8, '#2a3a4a'); oval(143, 151, 3.6, 2.8, '#2a3a4a');
    shape('#d3a788', [128, 156], [124, 172], [134, 172]);
    ink.strokeStyle = '#7a4a3c'; ink.lineWidth = 2.6; ink.beginPath(); ink.moveTo(118, 183); ink.lineTo(142, 183); ink.stroke();
  } else if (who === 'heavy') {
    ink.fillStyle = '#0e1424'; ink.fillRect(0, 0, W, H);                                         // a dark wall, and one light on him
    const lit = ink.createRadialGradient(130, 120, 10, 130, 150, 190); lit.addColorStop(0, 'rgba(255,214,120,0.5)'); lit.addColorStop(1, 'rgba(255,214,120,0)'); ink.fillStyle = lit; ink.fillRect(0, 0, W, H);
    shape('#17181c', [18, H], [30, 238], [84, 200], [176, 200], [230, 238], [242, H]);          // shoulders like a doorway
    shape('#24262c', [84, 200], [130, 226], [176, 200], [164, 196], [96, 196]);
    shape('#4a2f20', [106, 170], [154, 170], [160, 206], [130, 222], [100, 206]);                // a thick neck
    oval(130, 132, 36, 44, '#5a3a28');                                                           // his head, shaved close
    oval(130, 100, 33, 16, '#3a2418');
    oval(94, 136, 5, 10, '#4a2f20'); oval(166, 136, 5, 10, '#4a2f20');
    ink.fillStyle = '#1c120c'; ink.fillRect(110, 124, 16, 3.5); ink.fillRect(134, 124, 16, 3.5);
    oval(118, 134, 3.4, 2.6, '#120a06'); oval(142, 134, 3.4, 2.6, '#120a06');
    shape('#4a2f20', [128, 138], [123, 154], [137, 154]);
    ink.strokeStyle = '#2a1810'; ink.lineWidth = 9; ink.beginPath(); ink.arc(130, 150, 26, 0.12 * Math.PI, 0.88 * Math.PI); ink.stroke(); // a short beard
    ink.strokeStyle = '#3a1c14'; ink.lineWidth = 2.4; ink.beginPath(); ink.moveTo(119, 164); ink.lineTo(141, 164); ink.stroke();
  } else {
    const sky = ink.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a1a5a'); sky.addColorStop(0.5, '#e0562a'); sky.addColorStop(0.74, '#ffc23a'); sky.addColorStop(0.75, '#0f4a5a'); sky.addColorStop(1, '#082a3a');
    ink.fillStyle = sky; ink.fillRect(0, 0, W, H);                                               // a Miami sunset...
    oval(196, 240, 30, 30, '#ffe9a0');
    ink.strokeStyle = '#120a1e'; ink.lineWidth = 6; ink.beginPath(); ink.moveTo(34, H); ink.quadraticCurveTo(30, 180, 46, 96); ink.stroke(); // ...and a palm
    ink.lineWidth = 5; for (const [dx, dy] of [[-40, 6], [-30, -22], [0, -34], [32, -20], [40, 10]]) { ink.beginPath(); ink.moveTo(46, 96); ink.quadraticCurveTo(46 + dx * 0.5, 96 + dy - 12, 46 + dx, 96 + dy + 14); ink.stroke(); }
    shape('#c98f6a', [52, H], [64, 232], [96, 206], [164, 206], [196, 232], [208, H]);          // the tan suit
    shape('#f4f0e6', [108, 204], [152, 204], [140, 290], [120, 290]);                            // shirt
    shape('#5a2f7a', [112, 232], [148, 232], [144, H], [116, H]);                                // the waistcoat
    shape('#b07a58', [96, 206], [112, 204], [124, 280], [106, 250]); shape('#b07a58', [164, 206], [148, 204], [136, 280], [154, 250]); // lapels
    shape('#1c1d1f', [130, 208], [118, 200], [118, 216]); shape('#1c1d1f', [130, 208], [142, 200], [142, 216]); // bow tie
    oval(100, 246, 6, 6, '#c8141e');                                                             // the flower in his buttonhole
    shape('#b98a66', [116, 180], [144, 180], [146, 208], [114, 208]);
    oval(130, 152, 34, 42, '#c99a74');
    oval(130, 118, 60, 9, '#2c3024'); oval(130, 100, 36, 24, '#33382a'); ink.fillStyle = '#33382a'; ink.fillRect(95, 98, 70, 18); ink.fillStyle = '#17181a'; ink.fillRect(95, 108, 70, 8); // the hat
    ink.fillStyle = '#2a1c14'; ink.fillRect(110, 143, 15, 3); ink.fillRect(135, 143, 15, 3);
    oval(118, 152, 3.4, 2.6, '#1c1410'); oval(142, 152, 3.4, 2.6, '#1c1410');
    shape('#b08460', [128, 156], [124, 171], [134, 171]);
    ink.fillStyle = '#2a1c14'; ink.fillRect(116, 176, 28, 5);                                    // moustache
    ink.strokeStyle = '#6a3a2c'; ink.lineWidth = 2.4; ink.beginPath(); ink.arc(130, 180, 11, 0.25 * Math.PI, 0.75 * Math.PI); ink.stroke();
  }
}
function pickCharacter() {
  picking = true;
  document.exitPointerLock?.();
  const screen = document.createElement('div');
  screen.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;overflow:auto;background:radial-gradient(circle at 50% 40%,rgba(34,20,60,0.93),rgba(6,4,14,0.97));font:16px system-ui,sans-serif;color:#f3e9d2';
  screen.innerHTML = '<div style="font:italic 900 min(46px,6vw) Impact,\'Arial Black\',sans-serif;letter-spacing:0.04em;color:#ffd23a;text-shadow:0 3px 0 #0b0718">CHOOSE YOUR CHARACTER</div>';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:18px;flex-wrap:nowrap;justify-content:center';
  const done = (key) => {
    character = key;
    try { localStorage.setItem('gta7-character', key); } catch {}
    applyWardrobe();
    window.removeEventListener('keydown', keys, true);
    screen.remove();
    picking = false;
    sfx('buy');
    toast(key === 'comrade' ? 'Welcome to Miami, Comrade. 7: your old army rifle. 9: your vodka (full health, once a day). Drink never makes you drunk.' : key === 'heavy' ? 'Welcome to Miami, big man.' : 'Welcome back to Miami, boss.');
  };
  const keys = (e) => { e.stopPropagation(); e.preventDefault(); const one = CHARACTERS[['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)]; if (one) done(one.key); else if (e.code === 'Enter') done(character); };
  CHARACTERS.forEach((one, i) => {
    const card = document.createElement('div'), picture = document.createElement('canvas'), mine = one.key === character;
    picture.width = 260; picture.height = 340;
    picture.style.cssText = 'display:block;width:100%;height:auto;border-radius:8px';
    drawPortrait(picture, one.key);
    card.style.cssText = `cursor:pointer;width:min(200px,26vw);padding:10px;border-radius:14px;background:rgba(20,24,18,0.9);border:3px solid ${mine ? '#ffd23a' : 'rgba(243,230,192,0.35)'};text-align:center;transition:transform 0.12s`;
    card.onmouseenter = () => { card.style.transform = 'scale(1.04)'; }; card.onmouseleave = () => { card.style.transform = ''; };
    card.append(picture);
    card.insertAdjacentHTML('beforeend', `<div style="font:900 24px Impact,'Arial Black',sans-serif;letter-spacing:0.06em;margin-top:8px;font-size:20px">${one.name}</div><div style="opacity:0.85;margin:4px 0 8px;min-height:58px;font-size:14px">${one.blurb}</div><div style="font-weight:bold;color:#7ff0f0">Click, or press ${i + 1}${mine ? ' · last played' : ''}</div>`);
    card.onclick = (e) => { e.stopPropagation(); done(one.key); };
    row.append(card);
  });
  screen.append(row);
  for (const kind of ['mousedown', 'mouseup', 'click', 'wheel']) screen.addEventListener(kind, (e) => e.stopPropagation());
  window.addEventListener('keydown', keys, true);
  document.body.append(screen);
}
const worn = {}; // the accessories he has on: key -> the thing itself
let wearOpen = false, wearPage = 0, wearReady = false, wearNote = '';
const atThreads = () => !driving && !boating && !trip && jailed <= 0 && near(clothesShop.counter.x, clothesShop.counter.z, 1.7) && player.group.position.y < 2;
function applyWardrobe() {
  dyeSuit(player.group, wardrobe.outfit === 'own' && character === 'comrade' ? COMRADE_SUIT : wardrobe.outfit === 'own' && character === 'heavy' ? HEAVY_SUIT : OUTFITS.find((one) => one.key === wardrobe.outfit));
  for (const item of ACCESSORIES) {
    const want = wardrobe.on.includes(item.key);
    if (want && !worn[item.key]) {
      const made = makeAccessory(item.key), bone = made && player.group.getObjectByName(made.bone);
      if (!bone) continue;
      bone.add(made.thing);
      made.thing.traverse((piece) => piece.layers.enable(1)); // (so that it shows in reflections)
      worn[item.key] = made.thing;
    } else if (!want && worn[item.key]) { worn[item.key].parent?.remove(worn[item.key]); delete worn[item.key]; }
  }
}
function updateWardrobe() {
  if (!wearReady && player.bones) {
    wearReady = true;
    if (testView.has('wear')) { const [suit, ...extras] = testView.get('wear').split(','); wardrobe.outfit = suit || 'own'; wardrobe.on = extras; console.log('TEST wear meshes: ' + (() => { const names = []; player.group.traverse((part) => { if (part.isMesh) names.push(part.name); }); return names.join(' '); })()); }
    applyWardrobe();
  }
  if (wearOpen && !atThreads()) setWear(false);
}
function drawWear() {
  const clothes = wearPage === 0, list = clothes ? OUTFITS : ACCESSORIES;
  const rows = list.map((item, i) => {
    const mine = clothes ? wardrobe.outfits.includes(item.key) : wardrobe.owned.includes(item.key), on = clothes ? wardrobe.outfit === item.key : wardrobe.on.includes(item.key);
    return `<div style="display:flex;gap:12px;padding:5px 0;border-top:1px solid rgba(243,230,192,0.2)"><b style="width:22px">${i + 1}</b><span style="flex:1"><b>${item.name}</b> <small>· ${item.blurb}</small></span>
      <b>${on ? 'WEARING' : mine ? (clothes ? 'yours' : 'yours · off') : `G$ ${item.price}`}</b></div>`;
  }).join('');
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:2px">Threads</div>
    <div>"Let me look at you..." &nbsp;·&nbsp; You have <b>G$ ${money.toLocaleString('en-US')}</b></div>
    <div style="margin:8px 0 2px"><b style="color:${clothes ? '#ffe27a' : 'rgba(243,233,210,0.5)'}">◀ CLOTHES</b> &nbsp;·&nbsp; <b style="color:${clothes ? 'rgba(243,233,210,0.5)' : '#ffe27a'}">ACCESSORIES ▶</b></div>${rows}
    <div style="min-height:20px;margin-top:8px;font-weight:bold;color:#ffe9a0">${wearNote}</div>
    <div style="margin-top:4px;opacity:0.85">Press a number to buy and put on &nbsp;·&nbsp; ← → for ${clothes ? 'accessories' : 'clothes'} &nbsp;·&nbsp; E to leave<br><small>${clothes ? 'What you have bought is yours: change back any time for nothing.' : 'Press the number again to take something off.'}</small></div>`;
}
function setWear(open) {
  wearOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) { wearNote = ''; drawWear(); }
}
function wearKey(code) {
  if (code === 'ArrowRight' || code === 'ArrowLeft') { wearPage = 1 - wearPage; wearNote = ''; sfx('click'); return drawWear(); }
  const clothes = wearPage === 0, item = (clothes ? OUTFITS : ACCESSORIES)[['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(code)];
  if (!item) return;
  const mine = clothes ? wardrobe.outfits.includes(item.key) : wardrobe.owned.includes(item.key);
  if (!mine) {
    if (money < item.price) { sfx('error'); wearNote = `That is G$ ${item.price}, darling, and you have G$ ${money}.`; return drawWear(); }
    money -= item.price;
    showMoney();
    sfx('buy');
    (clothes ? wardrobe.outfits : wardrobe.owned).push(item.key);
  } else sfx('click');
  if (clothes) { wardrobe.outfit = item.key; wearNote = item.key === 'own' ? 'Back in your own suit.' : `The ${item.name.toLowerCase()}. It suits you.`; }
  else if (wardrobe.on.includes(item.key)) { wardrobe.on = wardrobe.on.filter((key) => key !== item.key); wearNote = `${item.name}: off.`; }
  else { // (only one pair of glasses at a time)
    if (item.key === 'shades' || item.key === 'movie') wardrobe.on = wardrobe.on.filter((key) => key !== 'shades' && key !== 'movie');
    wardrobe.on.push(item.key); wearNote = `${item.name}: on.`;
  }
  applyWardrobe();
  persist();
  drawWear();
}
// --- Gator Arcade -------------------------------------------------------------------------------------
// A small arcade on Brew St, next door to the barber. Three machines, G$ 1 a game. Press E at a machine.
const ARCADE_PRICE = 1;
const arcadeHall = createArcade(scene, 644, -36.7);
const arcadeGames = createArcadeGames((name) => sfx(name));
const arcadeSpot = () => (driving || boating || trip || jailed > 0 ? -1 : arcadeHall.cabinets.findIndex((one) => near(one.x, one.z, 1.0) && player.group.position.y < 2));
function playArcade() {
  const which = arcadeSpot();
  if (which < 0) return;
  if (money < ARCADE_PRICE) return sfx('error'), toast(`The machine wants G$ ${ARCADE_PRICE}, and your pockets are empty.`);
  money -= ARCADE_PRICE;
  showMoney(); persist();
  sfx('coin');
  arcadeGames.start(which);
}
// --- Red lights -------------------------------------------------------------------------------------
// The lights are for the player too. Drive through a red one and, if a police officer is near enough to see, it is a star.
const redWatch = { car: null, x: 0 };
function ranRedLight() {
  const seen = (npcs.officers || []).some((cop) => cop.state !== 'dead' && near(cop.group.position.x, cop.group.position.z, 70));
  sfx('horn');
  if (seen && jailed <= 0) { policeKnow(1); toast('You ran a red light, and a police officer saw you do it.'); }
  else toast('You ran a red light. No police about, this time.');
}
// --- The ferry --------------------------------------------------------------------------------------
// Captain Marlon's ferry, the Island Queen, sails from the jetty at Jamaica's western tip to the pier in Miami.
// It is slower than the plane, and cheaper.
const FERRY_FARE = 50;
let ferryBoat = null;
const theFerry = () => (ferryBoat ??= { group: airport.ferry.group, ferry: true, autopilot: true, own: true, camFar: 8, name: 'ferry', voice: 'jeep', speed: 0, heading: airport.ferry.heading, engine: null, spinners: [], steerers: [] });
const ferryDesk = () => !driving && !boating && !trip && Math.abs(player.group.position.x - airport.ferry.desk.x) < 3.4 && Math.abs(player.group.position.z - airport.ferry.desk.z) < 2.4 && player.group.position.y < 3;
function boardFerry() {
  if (storm > 0.1 || (stormDay() && hourNow > STORM_FROM - 0.5 && hourNow < STORM_TO)) return sfx('error'), toast('Captain Marlon: "No sailing till the hurricane pass."');
  if (money < FERRY_FARE) return sfx('error'), toast(`The ferry is G$ ${FERRY_FARE}. You only have G$ ${money} on you.`);
  money -= FERRY_FARE;
  showMoney();
  sfx('buy');
  gun.equipped = false;
  knifeOut = false;
  fadeEl.style.opacity = 1;
  afterFade(() => {
    const boat = theFerry(), from = airport.ferry.home.clone(), to = new THREE.Vector3(seaParts.pier.to + 24, 0, seaParts.pier.z - 13);
    trip = { ferry: true, from: { land: from }, to: { land: to, name: 'Miami' }, time: 0, length: Number(testView.get('ferrytime')) || 55, last: from.clone() };
    truck = boat;
    driving = true;
    setEngine(boat, true);
    sfx('horn');
    fadeEl.style.opacity = 0;
    toast('The Island Queen casts off for Miami. About a minute across.');
  });
}
function sailTrip(dt) {
  const boat = theFerry(), { from, to } = trip;
  trip.time += dt;
  const u = Math.min(1, trip.time / trip.length), e = u * u * (3 - 2 * u);
  tripSpot.lerpVectors(from.land, to.land, e);
  const dx = tripSpot.x - trip.last.x, dz = tripSpot.z - trip.last.z, flat = Math.hypot(dx, dz);
  if (flat > 0.001) {
    let turn = Math.atan2(dx, dz) - boat.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    boat.heading += turn * Math.min(1, 1.5 * dt);
  }
  boat.speed = flat / Math.max(dt, 1e-4);
  tripSpot.y = swellAt(tripSpot.x, tripSpot.z) * 0.3;                       // she rides the swell, rolling a little
  boat.group.position.copy(tripSpot);
  boat.group.rotation.set(Math.sin(gameTime * 0.9) * 0.012, boat.heading, Math.sin(gameTime * 0.6) * 0.02);
  trip.last.copy(tripSpot);
  if (u < 1 || trip.ending) return;
  trip.ending = true;                                                       // alongside: off he gets, onto the pier
  fadeEl.style.opacity = 1;
  afterFade(() => {
    driving = false;
    setEngine(boat, false);
    boat.speed = 0;
    boat.heading = airport.ferry.heading;                                   // (she goes back to Jamaica for the next sailing)
    boat.group.position.copy(airport.ferry.home);
    boat.group.rotation.set(0, boat.heading, 0);
    truck = homeTruck;
    player.group.visible = true;
    player.group.position.set(seaParts.pier.to - 5, 0.8, seaParts.pier.z);
    player.group.rotation.y = -Math.PI / 2;
    cam.yaw = Math.PI / 2;
    fadeEl.style.opacity = 0;
    toast('The Island Queen ties up at the pier. Welcome to Miami.');
    trip = null;
  });
}
// --- Plane tickets ---------------------------------------------------------------------------------
// The check-in desk at Miami Airport, and the ticket huts on Jamaica and at the Palm Ave airfield,
// sell seats on the yellow airliner. Buy one and it flies you there.
const FARES = { 'miami-key': 60, 'miami-palm': 20, 'key-palm': 70, 'miami-cuba': 70, 'key-cuba': 40, 'palm-cuba': 80, 'miami-bahamas': 45, 'key-bahamas': 50, 'palm-bahamas': 60, 'cuba-bahamas': 65 }, TOUR_FARE = 15;
const fare = (a, b) => FARES[`${a.key}-${b.key}`] ?? FARES[`${b.key}-${a.key}`];
let ticketOpen = false, trip = null;
const afterFade = (then) => (testView.has('ticket') || testView.has('ferry') ? then() : setTimeout(then, 900)); // (straight away when testing)
// Anywhere along the front of the check-in desks counts, and anywhere round a ticket hut (even behind it).
const ticketDesk = () => {
  if (driving || boating || trip) return null;
  const p = player.group.position;
  return airport.stations.find((one) => Math.abs(p.y - one.arrive.y) < 2 && (one.key === 'miami'
    ? p.x > one.desk.x - 6.5 && p.x < one.desk.x + 6.5 && p.z > one.desk.z - 1.5 && p.z < one.desk.z + 3.2
    : Math.abs(p.x - one.desk.x) < 3.2 && p.z > one.desk.z - 4.2 && p.z < one.desk.z + 2.2)) || null;
};
const ticketChoices = (from) => [...airport.stations.filter((one) => one !== from).map((to) => ({ to, price: fare(from, to), name: to.name })),
  ...(from.key === 'miami' ? [{ tour: true, to: from, price: TOUR_FARE, name: 'Sightseeing flight over Miami' }] : [])];
function setTickets(open) {
  ticketOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (!open) return;
  const from = ticketDesk(), blurbs = { bahamas: 'Tiny sandy cays in clear shallow water: a beach bar, huts, and a casino boat at the pier', cuba: 'Old pastel streets, classic cars, a domed capitol and the Sierra Maestra', key: 'The island, far out to sea. Beaches, jungle and the Blue Mountains', palm: 'The grass strip behind the houses on Palm Ave', miami: 'The big airport, by the towers' };
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Gator Air tickets</div>
    <div style="margin-bottom:10px">"Where to?" &nbsp;·&nbsp; You are at <b>${from.name}</b> &nbsp;·&nbsp; You have <b>G$ ${money.toLocaleString('en-US')}</b></div>` +
    ticketChoices(from).map((choice, i) => `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)"><b style="width:26px">${i + 1}</b>
      <span style="flex:1"><b>${choice.name}</b><br><small>${choice.tour ? 'A loop over the city and the beach, and back here' : blurbs[choice.to.key]}</small></span><b>G$ ${choice.price}</b></div>`).join('') +
    '<div style="margin-top:12px;opacity:0.8">Press a number to buy and board &nbsp;·&nbsp; E to leave</div>';
}
function ticketKey(code) {
  const from = ticketDesk(), choice = from && ticketChoices(from)[['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(code)];
  if (!choice) return;
  if (storm > 0.1 || (stormDay() && hourNow > STORM_FROM - 0.5 && hourNow < STORM_TO)) return sfx('error'), toast('All flights are cancelled until the hurricane has passed.');
  if (money < choice.price) return sfx('error'), toast(`That ticket is G$ ${choice.price}. You only have G$ ${money} on you.`);
  money -= choice.price;
  showMoney();
  sfx('buy');
  setTickets(false);
  gun.equipped = false;
  knifeOut = false;
  fadeEl.style.opacity = 1;
  afterFade(() => { // on board, doors closed
    const plane = airport.shuttle, tour = !!choice.tour;
    trip = { from, to: choice.to, tour, time: 0, length: tour ? 26 : Math.min(30, 13 + from.land.distanceTo(choice.to.land) / 85), last: from.land.clone() };
    plane.group.position.copy(from.land);
    plane.group.visible = true;
    truck = plane;
    driving = true;
    player.group.visible = false;
    setEngine(plane, true);
    fadeEl.style.opacity = 0;
    toast(tour ? 'Welcome aboard the Gator Air sightseeing flight.' : `Welcome aboard Gator Air to ${choice.to.name}.`);
  });
}
const tripSpot = new THREE.Vector3();
function flyTrip(dt) {
  if (trip.ferry) return sailTrip(dt);
  const plane = airport.shuttle, { from, to } = trip;
  trip.time += dt;
  const u = Math.min(1, trip.time / trip.length), e = u * u * (3 - 2 * u);
  if (trip.tour) tripSpot.set(from.land.x + 300 + 400 * Math.sin(Math.PI * 2 * e - 0.85) , 0, from.land.z - 190 * (1 - Math.cos(Math.PI * 2 * e)));   // a big loop out over the city and the beach
  else tripSpot.lerpVectors(from.land, to.land, e);
  if (trip.tour) tripSpot.x += (from.land.x - (from.land.x + 300 + 400 * Math.sin(-0.85))) * (1 - Math.sin(Math.PI * u));                               // (starting and ending on the runway)
  tripSpot.y = from.land.y + (to.land.y - from.land.y) * e + Math.sin(Math.PI * u) ** 0.75 * (trip.tour ? 95 : 120);
  const dx = tripSpot.x - trip.last.x, dz = tripSpot.z - trip.last.z, flat = Math.hypot(dx, dz);
  if (flat > 0.01) {
    let turn = Math.atan2(dx, dz) - plane.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    plane.heading += turn * Math.min(1, 5 * dt);
    plane.group.rotation.set(-Math.atan2(tripSpot.y - trip.last.y, flat) * 0.8, plane.heading, THREE.MathUtils.clamp(-turn * 6, -0.45, 0.45));
  }
  plane.speed = flat / Math.max(dt, 1e-4);
  plane.group.position.copy(tripSpot);
  trip.last.copy(tripSpot);
  if (u < 1 || trip.ending) return;
  trip.ending = true;                                        // down and stopped: off he gets
  fadeEl.style.opacity = 1;
  afterFade(() => {
    driving = false;
    setEngine(plane, false);
    plane.speed = 0;
    plane.group.visible = false;
    truck = homeTruck;
    player.group.visible = true;
    player.group.position.copy(to.arrive);
    player.group.rotation.y = to.facing;
    cam.yaw = to.facing + Math.PI;
    fadeEl.style.opacity = 0;
    toast(trip.tour ? 'Back on the ground at Miami Airport. Thank you for flying Gator Air.' : `Welcome to ${to.name}. ${to.key === 'miami' ? '' : 'The ticket hut sells flights back.'}`);
    if (!trip.tour) customsCheck(to);
    trip = null;
  });
}

// --- Jamaican dollars -----------------------------------------------------------------------------------
// On the island everything is priced in Jamaican dollars (J$). The cash machines there change
// Gator Bucks into them and back again: G$ 1 buys J$ 150.
const JM_RATE = 150;
const jd = (amount) => `J$ ${Math.round(amount).toLocaleString('en-US')}`;
function islandTill() { // which island counter he is standing at, if any
  return airport.tills.find((one) => Math.abs(player.group.position.y - 0.68) < 1.5 && near(one.x, one.z, 1.8))?.key || null;
}
const islandAtm = () => !driving && !boating && airport.islandAtms.some((one) => near(one.x, one.z, 1.4));
let fxOpen = false, fxNote = '';
function drawFx() {
  const row = (key, name, detail) => `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)"><b style="width:26px">${key}</b><span style="flex:1"><b>${name}</b></span><b>${detail}</b></div>`;
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Island Bank cash machine</div>
    <div style="margin-bottom:4px">You have <b>${gs(money)}</b> and <b>${jd(jmoney)}</b> in cash &nbsp;·&nbsp; In the bank: <b>${gs(bank)}</b></div>
    <div style="margin-bottom:10px;opacity:0.85"><small>Today's rate: G$ 1 = J$ ${JM_RATE}. Island shops and the bar only take Jamaican dollars.</small></div>
    ${row(1, 'Change G$ 10', jd(10 * JM_RATE))}${row(2, 'Change G$ 100', jd(100 * JM_RATE))}${row(3, 'Change all your G$ cash', jd(money * JM_RATE))}
    ${row(4, 'Change your J$ back to G$', gs(Math.floor(jmoney / JM_RATE)))}${row(5, 'Take G$ 100 out of your bank', '')}
    <div style="min-height:22px;margin:8px 0;font-weight:bold;color:#ffe9a0">${fxNote}</div>
    <div style="opacity:0.8">Press 1 to 5 &nbsp;·&nbsp; E to leave</div>`;
}
function setFx(open) {
  fxOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) { fxNote = ''; sfx('click'); drawFx(); }
}
function fxKey(code) {
  const choice = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(code);
  const change = (amount) => { // G$ into J$
    if (amount <= 0 || money < amount) { sfx('error'); fxNote = 'You do not have that much in Gator Bucks.'; return; }
    money -= amount;
    jmoney += amount * JM_RATE;
    sfx('coin');
    fxNote = `${gs(amount)} becomes ${jd(amount * JM_RATE)}.`;
  };
  if (choice === 0) change(10);
  else if (choice === 1) change(100);
  else if (choice === 2) change(money);
  else if (choice === 3) {
    const back = Math.floor(jmoney / JM_RATE);
    if (!back) { sfx('error'); fxNote = 'Not enough Jamaican dollars to make one Gator Buck.'; } else { jmoney -= back * JM_RATE; money += back; sfx('coin'); fxNote = `You get ${gs(back)} back.`; }
  } else if (choice === 4) {
    const out = Math.min(100, bank);
    if (!out) { sfx('error'); fxNote = 'Your bank account is empty.'; } else { bank -= out; money += out; sfx('coin'); fxNote = `Here is your ${gs(out)}.`; }
  } else return;
  showMoney(); persist(); drawFx();
}
// The island's counters: what each sells, in Jamaican dollars. Food and coffee are eaten on the spot.
const heal = (amount, words) => () => { health = Math.min(100, health + amount); showHealth(); sfx('eat'); toast(words); riskyFood(); };
Object.assign(TILLS, {
  grocery: { title: "Miss Lou's Grocery", greeting: 'Wah yuh need, darlin?', jm: true, items: [
    { key: 'beer', name: 'Island lager', price: 450, amount: 1, blurb: 'A cold bottle. Press 5 to drink it' },
    { key: 'snacks', name: 'Plantain chips', price: 300, amount: 1, blurb: 'Press 6 to eat them. Run faster for 30 seconds' },
    { name: 'Beef patty', price: 400, blurb: 'Hot from the oven. Eaten on the spot: +25 health', use: heal(25, 'A hot beef patty. That is better.') },
    { key: 'spray', name: 'Can of bug spray', price: 500, amount: 3, blurb: 'Three sprays in a can. Press B: no mosquitoes for two minutes' },
    { key: 'boom', name: 'Boom', price: 2, amount: 1, blurb: 'A bottle for your bag. Press 8 to drink one: TWO make you drunk' },
  ] },
  coffee: { title: 'Blue Mountain Coffee', greeting: 'Best coffee inna di world. Yuh want a cup?', jm: true, items: [
    { name: 'Cup of Blue Mountain coffee', price: 350, blurb: 'Drunk on the spot: run faster for a whole minute', use: () => { energy = 60; player.boost = 1.35; sfx('drink'); toast('Strong, sweet and black. You could run up the mountain.'); } },
    { name: 'Slice of rum cake', price: 300, blurb: 'Eaten on the spot: +15 health', use: heal(15, 'Rich, dark and sticky. Lovely.') },
    { name: 'Coconut water', price: 200, blurb: 'Straight from the nut: +10 health', use: heal(10, 'Cool and sweet.') },
  ] },
  jerk: { title: 'Jerk Chicken Shack', greeting: 'Hot, hotter or hottest?', jm: true, items: [
    { name: 'Jerk chicken', price: 900, blurb: 'Smoky and fiery. Eaten on the spot: +50 health', use: heal(50, 'Your mouth is on fire. You feel wonderful.') },
    { name: 'Festival dumplings', price: 300, blurb: 'Sweet fried dough: +15 health', use: heal(15, 'Sweet and crisp.') },
    { name: 'Rice and peas', price: 500, blurb: 'A proper plateful: +30 health', use: heal(30, 'Just like somebody\'s grandmother makes it.') },
  ] },
});
// Boom: a strong, sweet island drink at two Jamaican dollars a bottle. It goes in his bag; 8 drinks one. Two and he is drunk.
const boomDrink = { key: 'boom', name: 'Boom', price: 2, amount: 1, blurb: 'A bottle for your bag. Press 8 to drink one: TWO make you drunk' };
// The bar at Mirage. Beer goes in his bag; a rum or a martini is drunk there at the bar.
const barDrink = (strength, words) => () => {
  if (character === 'comrade') { sfx('drink'); health = Math.min(100, health + 12); showHealth(); ruSay(RU_DRINK); return toast(words + ' It does nothing to you but good (+12 health).'); }
  beersInHim += strength; soberTimer = 60; sfx('drink');
  if (beersInHim >= 3) { tipsy = Math.min(90, tipsy + 30); toast(words + ' That has done it: you are drunk.'); } else toast(words);
};
Object.assign(TILLS, { mirage: { title: 'Mirage · the bar', greeting: 'What can I get you?', items: [
  { key: 'beer', name: 'Beer', price: 3, amount: 1, blurb: 'A cold bottle for your bag. Press 5 to drink it' },
  { name: 'Rum', price: 5, blurb: 'Dark rum over ice, drunk at the bar. Strong: it counts as a beer and a half', use: barDrink(1.5, 'The rum goes down warm and sweet.') },
  { name: 'Martini', price: 6, blurb: 'Ice cold, with an olive, drunk at the bar. It counts as one beer', use: barDrink(1, 'Cold, sharp and very smooth.') },
] } });
// Snappy's. Everything is eaten at the counter and does him good, except the fries to go, which go in his bag.
Object.assign(TILLS, { snappy: { title: "Snappy's · burgers, fries, shakes", greeting: 'What can I get you?', items: [
  { name: 'Snap Burger', price: 8, blurb: 'Beef, cheese, pickle. Eaten here: +25 health', use: heal(25, 'Hot, greasy and exactly right.') },
  { name: 'Double Gator', price: 12, blurb: 'Two patties, everything on it. Eaten here: +40 health', use: heal(40, 'It takes both hands. Worth it.') },
  { name: 'Snappy Meal', price: 15, blurb: 'Burger, fries and a shake. Eaten here: +55 health', use: heal(55, 'The whole tray, gone. You could sleep for a week.') },
  { name: 'Gator Bites', price: 7, blurb: 'Six pieces of fried chicken. Eaten here: +20 health', use: heal(20, 'Crunchy. Tastes like chicken, because it is.') },
  { name: 'Fries', price: 4, blurb: 'Hot and salty. Eaten here: +10 health', use: heal(10, 'Gone in a minute.') },
  { key: 'snacks', name: 'Fries to go', price: 4, amount: 1, blurb: 'A bag for later. Press 6 to eat them: quick on your feet' },
  { name: 'Swamp Shake', price: 5, blurb: 'Lime, thick and very green. Drunk here: +12 health', use: heal(12, 'Brain freeze. Then bliss.') },
  { name: 'Cola', price: 3, blurb: 'Ice cold. Drunk here: +6 health', use: heal(6, 'Cold and fizzy.') },
  { name: 'Coffee', price: 2, blurb: 'Black, in a paper cup. Drunk here: +4 health', use: heal(4, 'It has been on the hotplate a while. It still works.') },
] } });
// The market stalls in Kingston. Everything else is eaten or drunk on the spot.
const boost = (seconds, words) => () => { energy = seconds; player.boost = 1.35; sfx('drink'); toast(words); };
Object.assign(TILLS, {
  stall0: { title: "Auntie Pearl's fruit", greeting: 'Sweet an ripe, darlin. Pick one.', jm: true, items: [
    { name: 'Julie mango', price: 150, blurb: 'Dripping with juice: +8 health', use: heal(8, 'Juice runs down your chin.') },
    { name: 'Hand of bananas', price: 100, blurb: '+6 health', use: heal(6, 'Small, sweet island bananas.') },
    { name: 'Pineapple', price: 300, blurb: 'She cuts it up for you: +15 health', use: heal(15, 'Sharp and sweet.') },
    { name: 'Soursop', price: 250, blurb: 'Creamy and strange: +12 health', use: heal(12, 'Like nothing you have tasted before.') },
  ] },
  stall1: { title: "Miss Icilda's ackee and saltfish", greeting: 'National dish, cook fresh dis mawnin.', jm: true, items: [
    { name: 'Ackee and saltfish', price: 700, blurb: "Jamaica's national dish: +40 health", use: heal(40, 'Soft yellow ackee, salty fish, onion and pepper. You see why they are proud of it.') },
    { name: 'Ackee and saltfish with fried dumpling', price: 900, blurb: 'The full breakfast: +55 health', use: heal(55, 'You mop the plate with the last dumpling.') },
    { name: 'Roast breadfruit', price: 250, blurb: 'A thick warm slice: +12 health', use: heal(12, 'Smoky outside, soft inside.') },
    { name: 'Callaloo', price: 200, blurb: 'Steamed greens: +10 health', use: heal(10, 'Good for you, and it tastes it.') },
  ] },
  stall2: { title: "Junior's cold drinks", greeting: 'Ice cold! Wah yuh a drink?', jm: true, items: [
    { name: 'Coconut water', price: 200, blurb: 'He lops the top off with a machete: +10 health', use: heal(10, 'Cool and sweet, straight from the nut.') },
    { name: 'Ginger beer', price: 250, blurb: 'Hot with ginger: run faster for 45 seconds', use: boost(45, 'It burns all the way down. You are wide awake.') },
    { name: 'Sorrel', price: 250, blurb: 'Deep red and spiced: +12 health', use: heal(12, 'Sweet, sharp and spicy.') },
    { name: 'Sky juice', price: 100, blurb: 'Shaved ice and syrup in a bag: +5 health', use: heal(5, 'Your teeth ache with the cold.') },
    boomDrink,
  ] },
  stall3: { title: "Captain Roy's fried fish", greeting: 'Caught dis mawnin. Fry it right now.', jm: true, items: [
    { name: 'Fried fish and bammy', price: 800, blurb: 'Crisp snapper with cassava bread: +45 health', use: heal(45, 'Crisp skin, sweet flesh, and vinegar that makes your eyes water.') },
    { name: 'Pepper shrimp', price: 500, blurb: 'Bright red and very hot: +25 health', use: heal(25, 'Your lips go numb.') },
    { name: 'Fish tea', price: 300, blurb: 'A cup of thin, peppery soup: +15 health', use: heal(15, 'It is soup. Nobody knows why it is called tea.') },
  ] },
  stall4: { title: "Sister Joy's sweets", greeting: 'Sumting sweet fi yuh?', jm: true, items: [
    { name: 'Gizzada', price: 200, blurb: 'A pinched tart of spiced coconut: +10 health', use: heal(10, 'Sticky and crunchy.') },
    { name: 'Coconut drops', price: 150, blurb: 'Chunks of coconut in ginger toffee: +8 health', use: heal(8, 'You will be picking that out of your teeth all day.') },
    { name: 'Tamarind balls', price: 150, blurb: 'Sweet, sour and peppery: run faster for 30 seconds', use: boost(30, 'Your whole face puckers. Then you want another.') },
    { name: 'Grater cake', price: 200, blurb: 'Pink and white coconut candy: +10 health', use: heal(10, 'Pure sugar.') },
  ] },
  stall5: { title: "Uncle Vin's patties and bun", greeting: 'Hot patty! Bun an cheese!', jm: true, items: [
    { name: 'Beef patty', price: 350, blurb: 'Flaky and fiery: +22 health', use: heal(22, 'You burn your mouth and do not care.') },
    { name: 'Patty in coco bread', price: 500, blurb: 'A patty inside a soft bun: +32 health', use: heal(32, 'Bread inside pastry. Genius.') },
    { name: 'Bun and cheese', price: 400, blurb: 'Spiced fruit bun with a slab of cheese: +25 health', use: heal(25, 'Sweet and salty at once.') },
  ] },
  rum: { title: 'Rum Shop', greeting: 'Sit down, tek a drink, slam a domino.', jm: true, items: [
    { key: 'beer', name: 'Rum punch', price: 600, amount: 1, blurb: 'Goes in your bag. Press 5 to drink it (it counts as a beer)' },
    { name: 'Ginger beer', price: 250, blurb: 'Run faster for 45 seconds', use: boost(45, 'Hot with ginger.') },
    { name: 'Peanut punch', price: 350, blurb: 'Thick and sweet: +18 health', use: heal(18, 'A meal in a cup.') },
    boomDrink,
  ] },
});
// Bar La Plaza, on Cuba. It takes ordinary Gator Bucks.
Object.assign(TILLS, { cubabar: { title: 'Bar La Plaza', greeting: '¿Qué quieres, amigo?', items: [
  { name: 'Café cubano', price: 3, blurb: 'Tiny, black and very sweet: run faster for a minute', use: boost(60, 'One sip and your heart is racing.') },
  { key: 'beer', name: 'Mojito', price: 6, amount: 1, blurb: 'Rum, lime and mint. Goes in your bag: press 5 to drink it (it counts as a beer)' },
  { name: 'Cuban sandwich', price: 8, blurb: 'Pork, ham, cheese and pickle, pressed hot: +40 health', use: heal(40, 'Hot, crisp and dripping. Perfect.') },
  { key: 'cigarettes', name: 'Box of cigars', price: 25, amount: 5, blurb: 'Five hand-rolled cigars. Press 4 to smoke one' },
] } });
// The Sandbar, on Gator Cay in the Bahamas.
Object.assign(TILLS, { sandbar: { title: 'The Sandbar', greeting: 'What can I get you, boss?', items: [
  { name: 'Coconut water', price: 3, blurb: 'Straight from the nut, with a straw: +15 health', use: heal(15, 'Cold and sweet. You feel better already.') },
  { key: 'beer', name: 'Rum punch', price: 6, amount: 1, blurb: 'Goes in your bag: press 5 to drink it (it counts as a beer)' },
  { name: 'Conch fritters', price: 7, blurb: 'A basket of them, hot from the fryer: +35 health', use: heal(35, 'Crisp outside, soft inside. You eat the lot.') },
  { name: 'Iced coffee', price: 4, blurb: 'Strong, with a lot of ice: run faster for a minute', use: boost(60, 'That woke you up.') },
] } });
// The shops in La Habana. Gator Bucks, like the bar.
const sip = (amount, words) => () => { health = Math.min(100, health + amount); showHealth(); sfx('drink'); toast(words); };
Object.assign(TILLS, {
  bodega: { title: 'Bodega La Esquina', greeting: '¿Qué necesitas, mi amor?', items: [
    { key: 'beer', name: 'Cerveza Cristal', price: 4, amount: 1, blurb: 'A cold Cuban beer. Press 5 to drink it' },
    { key: 'cigarettes', name: 'Pack of Populares cigarettes', price: 10, amount: 20, blurb: '20 in a pack. Press 4 to smoke one' },
    { key: 'spray', name: 'Can of bug spray', price: 4, amount: 3, blurb: 'Three sprays in a can. Press B: no mosquitoes for two minutes' },
    { name: 'Bottle of water', price: 2, blurb: 'Cold, from the fridge. Drunk on the spot: +10 health', use: sip(10, 'Cold water. Just what you needed in this heat.') },
  ] },
  cafeteria: { title: 'Cafetería El Sol', greeting: 'Siéntate. ¿Tienes hambre?', items: [
    { name: 'Ropa vieja with rice', price: 9, blurb: 'Shredded beef in tomato and peppers: +45 health', use: heal(45, 'Rich, slow-cooked and falling apart. Wonderful.') },
    { name: 'Congrí', price: 5, blurb: 'Rice and black beans: +25 health', use: heal(25, 'A proper plateful of rice and beans.') },
    { name: 'Guava pastelito', price: 3, blurb: 'Flaky pastry with guava jam: +12 health', use: heal(12, 'Sweet, sticky and still warm.') },
    { name: 'Mango batido', price: 3, blurb: 'A cold mango milkshake: run faster for 45 seconds', use: boost(45, 'Ice cold mango. You feel fresh again.') },
  ] },
  tabaco: { title: 'Casa del Tabaco y Ron', greeting: 'The best cigars in the world, señor.', items: [
    { key: 'cigarettes', name: 'Box of cigars', price: 25, amount: 5, blurb: 'Five hand-rolled cigars. Press 4 to smoke one' },
    { key: 'lighter', name: 'Lighter', price: 3, amount: 1, limit: 1, blurb: 'You need one to light up' },
    { key: 'beer', name: 'Bottle of Havana rum', price: 7, amount: 1, blurb: 'Goes in your bag: press 5 to drink it (it counts as a beer)' },
    { key: 'snacks', name: 'Mariquitas', price: 3, amount: 1, blurb: 'Plantain chips. Press 6 to eat them: run faster for 30 seconds' },
  ] },
});
// The chapel: a quiet moment at the altar puts him right, once a day.
let prayedDay = 0;
const atAltar = () => !driving && !boating && near(airport.altar.x, airport.altar.z, 2.0) && player.group.position.x > 3000;
function pray() {
  if (prayedDay === day) return toast('You have had your quiet moment today. Come back tomorrow.');
  prayedDay = day;
  health = 100;
  showHealth();
  sfx('sleep');
  toast('You kneel by the altar for a quiet moment. You get up feeling whole again. (Full health, once a day.)');
}

// --- Sickness and injury ----------------------------------------------------------------------------------
// Food poisoning: now and then, from food bought on the island. It passes by the next day.
// Dengue fever: mosquitoes bite on Jamaica, and one bite in sixty carries it. It does not pass by itself.
// Broken bones: a leg from being run over, an arm from being punched to the ground. They do not mend by themselves.
// A doctor cures all of them: Dr Rivera in Miami General Hospital, or Dr Campbell at the clinic in Kingston.
const ill = Object.assign({ food: 0, dengue: 0, leg: false, arm: false }, saved.ill);
const DENGUE_ODDS = 1 / 60;
let bites = 0, biteWait = 6, retch = 0, retchWait = 14, illDay = 0, illTested = false;
let swarm = 0, nextSwarm = 20, swarmFrom = null, sprayed = 0; // seconds a swarm has left with him; seconds until the next; and seconds of bug spray left
const sprayEl = overlay('display:none;right:18px;top:146px;font-size:13px;font-weight:bold;color:#e6f6e0;background:rgba(30,80,40,0.82);padding:4px 10px;border-radius:8px');
// B: a squirt of bug spray. No mosquitoes for two minutes.
function useSpray() {
  if (!(bag.spray > 0)) return toast("You have no bug spray. Miss Lou's Grocery in Kingston sells it.");
  if (sprayed > 60) return toast('You are still covered in the stuff.');
  bag.spray--;
  sprayed = 120;
  swarm = 0;
  sfx('spray');
  showBag(); persist();
  toast(`Psssht. You stink of citronella, and the mosquitoes want nothing to do with you for two minutes. (${bag.spray} spray${bag.spray === 1 ? '' : 's'} left.)`);
}
const illEl = overlay('display:none;right:18px;top:92px;font-size:14px;font-weight:bold;color:#fff3e0;background:rgba(120,30,20,0.82);padding:5px 12px;border-radius:8px;text-align:right');
const sickEl = overlay('inset:0;opacity:0;transition:opacity 0.6s');
const anythingWrong = () => ill.food > 0 || ill.dengue > 0 || ill.leg || ill.arm;
function showIll() {
  const list = [];
  if (ill.food > 0) list.push('Food poisoning');
  if (ill.dengue > 0) list.push('Dengue fever');
  if (ill.leg) list.push('Broken leg');
  if (ill.arm) list.push('Broken arm');
  illEl.style.display = list.length ? 'block' : 'none';
  illEl.innerHTML = list.join(' · ') + (list.length ? '<br><small style="font-weight:normal;opacity:0.85">See a doctor (Miami hospital or Kingston clinic)</small>' : '');
}
// Something he ate may have been off. It shows itself a little later.
function riskyFood() {
  if (ill.food > 0 || Math.random() >= 0.08) return;
  setTimeout(() => {
    ill.food = 240;
    showIll(); persist();
    toast('Your stomach turns over. Something you ate was off: you have food poisoning.');
  }, 14000);
}
function breakBone(which) {
  if (ill[which] || downed) return;
  ill[which] = true;
  sfx('crash');
  showIll(); persist();
  toast(which === 'leg' ? 'CRACK. Your leg is broken: you can only limp, and you cannot run or jump. See a doctor.' : 'CRACK. Your arm is broken: your punches are weak. See a doctor.');
}
// A cloud of mosquitoes that hangs round him on the island.
const midges = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24), 3)), new THREE.PointsMaterial({ color: 0x111111, size: 0.035 }));
midges.frustumCulled = false;
midges.visible = false;
scene.add(midges);
function mosquitoBite() {
  bites++;
  sfx('mosquito');
  hurt = Math.max(hurt, 0.12);
  if (bites % 6 === 1) toast(bites === 1 ? 'A mosquito bites you. A swarm has found you: run, go indoors, or use bug spray (B).' : `Slap. That is ${bites} mosquito bites.`);
  if (!ill.dengue && Math.random() < DENGUE_ODDS) {
    ill.dengue = 1;
    showIll(); persist();
    toast('You are shivering in the heat and every joint aches. That last mosquito gave you dengue fever. Only a doctor can help.');
  }
}
function updateIllness(dt) {
  if (testView.has('spray') && !illTested) { bag.spray = 3; useSpray(); }
  if (testView.has('ill') && !illTested) { illTested = true; for (const what of testView.get('ill').split(',')) ill[what] = what === 'food' ? 240 : what === 'dengue' ? 1 : true; showIll(); }
  if (testView.has('bites') && !updateIllness.bitten) { updateIllness.bitten = true; let caught = 0; for (let i = 0; i < Number(testView.get('bites')); i++) { ill.dengue = 0; mosquitoBite(); caught += ill.dengue; } console.log(`TEST bites: ${bites} bites gave dengue ${caught} times`); }
  const here = player.group.position, onFoot = !driving && !boating && !trip;
  // Mosquitoes: on Jamaica, out of doors. More of them after dark.
  // They do not follow him about all day. Every so often a swarm finds him, hangs round for a
  // quarter of a minute or so, biting, and then loses interest. Running shakes them off sooner,
  // going indoors or into the water loses them at once, and bug spray keeps them away altogether.
  const outside = onFoot && storm < 0.3 && here.x > 2500 && jailed <= 0 && !downed && ceilingAt(here) === Infinity && waterDepthAt(here) <= 0;
  const pace = swarmFrom ? Math.hypot(here.x - swarmFrom.x, here.z - swarmFrom.z) / Math.max(dt, 1e-4) : 0;
  swarmFrom = { x: here.x, z: here.z };
  sprayed = Math.max(0, sprayed - dt);
  sprayEl.style.display = sprayed > 0 ? 'block' : 'none';
  if (sprayed > 0) sprayEl.textContent = `Bug spray: ${Math.floor(sprayed / 60)}:${String(Math.floor(sprayed % 60)).padStart(2, '0')}`;
  if (!outside || sprayed > 0) swarm = 0;
  else if (swarm > 0) {
    swarm -= dt * (pace > 5 ? 3 : 1);
    if (swarm <= 0) nextSwarm = 25 + Math.random() * 45;
  } else {
    nextSwarm -= dt * (isNight() ? 2 : 1);
    if (nextSwarm <= 0) { swarm = 9 + Math.random() * 11; biteWait = 1.5 + Math.random() * 2; }
  }
  const bitten = swarm > 0;
  midges.visible = bitten;
  if (bitten) {
    const spots = midges.geometry.attributes.position;
    for (let i = 0; i < 8; i++) spots.setXYZ(i, here.x + Math.sin(gameTime * (2.1 + i * 0.37) + i) * 0.55, here.y + 1.5 + Math.sin(gameTime * (3.3 + i * 0.5) + i * 2) * 0.3, here.z + Math.cos(gameTime * (1.7 + i * 0.41) + i * 3) * 0.55);
    spots.needsUpdate = true;
    biteWait -= dt;
    if (biteWait <= 0) { biteWait = 3 + Math.random() * 4; mosquitoBite(); }
  }
  // A new day sees off food poisoning.
  if (illDay !== day) { if (illDay && ill.food > 0) { ill.food = 0; toast('You wake up with your stomach settled. The food poisoning has passed.'); showIll(); } illDay = day; }
  let slow = 1, tint = '';
  if (ill.food > 0) {
    ill.food -= dt;
    slow *= 0.75;
    if (health > 20) { health -= 0.5 * dt; showHealth(); }
    retchWait -= dt;
    if (retchWait <= 0 && onFoot) { retchWait = 12 + Math.random() * 10; retch = 1.4; sfx('retch'); }
    tint = 'rgba(70,110,30,0.2)';
    if (ill.food <= 0) { ill.food = 0; showIll(); persist(); toast('Your stomach finally settles. The food poisoning has passed.'); }
  }
  if (ill.dengue > 0) {
    slow *= 0.7;
    if (health > 30) { health -= 0.35 * dt; showHealth(); }
    cam.yaw += Math.sin(gameTime * 31) * 0.012 * dt * 60 * 0.12; // the shivers
    tint = `rgba(190,110,20,${(0.14 + 0.1 * Math.sin(gameTime * 1.3)).toFixed(3)})`;
  }
  if (ill.leg) slow *= 0.5;
  retch = Math.max(0, retch - dt);
  player.slow = slow;
  sickEl.style.background = tint || 'transparent';
  sickEl.style.opacity = tint ? 1 : 0;
}
// --- The doctors ---
const DOCTORS = [
  { x: 500, z: 12, name: 'Dr Rivera', place: 'Miami General Hospital' },
  { x: airport.doctor.x, z: airport.doctor.z, name: 'Dr Campbell', place: 'Kingston Clinic', jm: true },
];
const FEES = { food: 30, dengue: 120, leg: 80, arm: 80 }; // in Gator Bucks; the clinic charges the same in Jamaican dollars
const atDoctor = () => (driving || boating || trip ? null : DOCTORS.find((one) => near(one.x, one.z, 2.6) && Math.abs(player.group.position.y - (one.jm ? 0.68 : 0.15)) < 1.5) || null);
function doctorBill() {
  let bill = 0;
  if (ill.food > 0) bill += FEES.food;
  if (ill.dengue > 0) bill += FEES.dengue;
  if (ill.leg) bill += FEES.leg;
  if (ill.arm) bill += FEES.arm;
  if (!bill && health < 100) bill = 10; // just patching him up
  return bill;
}
function visitDoctor() {
  const doctor = atDoctor(), bill = doctorBill(), price = doctor.jm ? bill * JM_RATE : bill, cost = doctor.jm ? jd(price) : gs(price);
  if (!bill) return toast(`${doctor.name} looks you over. "Fit as a fiddle. Nothing wrong with you at all."`);
  if ((doctor.jm ? jmoney : money) < price) return sfx('error'), toast(`${doctor.name}: "That will be ${cost}." You do not have it${doctor.jm ? ' in Jamaican dollars. The cash machine on Main Street changes money' : ''}.`);
  if (doctor.jm) jmoney -= price; else money -= price;
  const done = [];
  if (ill.food > 0) done.push('medicine for your stomach');
  if (ill.dengue > 0) done.push('fluids and rest for the dengue');
  if (ill.leg) done.push('your leg set in plaster');
  if (ill.arm) done.push('your arm set in plaster');
  if (!done.length) done.push('a few stitches and a plaster');
  Object.assign(ill, { food: 0, dengue: 0, leg: false, arm: false });
  health = 100;
  fadeEl.style.opacity = 1;
  setTimeout(() => (fadeEl.style.opacity = 0), 900);
  sfx('levelup');
  showHealth(); showMoney(); showIll(); persist();
  toast(`${doctor.name} treats you: ${done.join(', ')}. That is ${cost}. You walk out good as new.`);
}

// --- The cigarette run -------------------------------------------------------------------------------------
// Mr Biggs, by the airstrip on Jamaica, hands over a crate of cigarettes. Benny, beside the Cold Ones
// beer shop in Miami, pays G$ 500 for it. In between is the border: the customs officer at Miami
// Airport searches some of the passengers who come off the plane. (The little airfield at Palm Ave
// has no customs at all, but it is a long way from Miami.)
const RUN_PAY = 500, SEARCH_ODDS = 0.4;
const BIGGS = { x: 2844, z: -112, facing: 0, name: 'Mr Biggs', skin: 'dark', wear: 'cap', special: true, dye: 'baron', say: 'Press E if yuh want fi mek some real money.' };
const BENNY = { x: 616.2, z: 40.5, facing: Math.PI, name: 'Benny', wear: 'cap', special: true, dye: 'spike', say: 'You got something for me? Press E.' };
const CUSTOMS = { x: 419.5, z: 101.2, facing: 0, name: 'Customs Officer Diaz', uniform: true, special: true, say: 'Anything to declare?' };
let runsDone = saved.runs ?? 0;
function runSpot() {
  if (driving || boating || trip) return null;
  if (near(BIGGS.x, BIGGS.z, 2.4) && player.group.position.x > 2500) return 'biggs';
  if (near(BENNY.x, BENNY.z, 2.4) && player.group.position.y < 2) return 'benny';
  return null;
}
function runUse() {
  if (runSpot() === 'biggs') {
    if (bag.crate) return sayAs(BIGGS, 'Yuh still have di crate! Benny, by di beer shop pon Brew Street inna Miami. Go!');
    bag.crate = 1;
    sfx('pickup');
    showBag(); persist();
    return sayAs(BIGGS, `Tek dis crate a cigarette to Benny inna Miami. Him stand by di beer shop pon Brew Street, an him pay ${gs(RUN_PAY)}. Mind di customs man a di airport: if him search yuh, it done. Di likkle airfield a Palm Ave nuh have no customs.`);
  }
  if (!bag.crate) return sayAs(BENNY, 'I buy cigarettes off the boat from Jamaica. Mr Biggs, by the airstrip over there, has them. Bring me a crate.');
  bag.crate = 0;
  money += RUN_PAY;
  runsDone++;
  sfx('coin');
  sfx('levelup');
  showMoney(); showBag(); persist();
  sayAs(BENNY, `Beautiful. No tax stamps on a single pack. Here is your ${gs(RUN_PAY)}. Come back with more.`);
}
// Coming off the plane at Miami Airport with the crate.
function customsCheck(to) {
  if (to.key !== 'miami' || !bag.crate) return;
  if ((Math.random() < SEARCH_ODDS || testView.has('unlucky')) && !testView.has('lucky')) {
    bag.crate = 0;
    showBag(); persist();
    policeKnow(2);
    sfx('megaphone');
    sayAs(CUSTOMS, 'Step this way, sir. What is in the crate? ...Smuggling. You are under arrest!');
    setTimeout(() => toast('Customs found the crate and took it. You are wanted: run for it, or stand still and be arrested.'), 4200);
  } else {
    setTimeout(() => toast('You walk past the customs officer with the crate under your arm, whistling. He waves you through. Benny is by the beer shop on Brew St (see the map).'), 600);
  }
}
// Coconuts: any palm tree will give him one.
let coconutAt = -99;
const coconutPalm = () => !driving && !boating && !trip && jailed <= 0 && (nearPalm(player.group.position, 2.3) || (player.group.position.x > 2500 && airport.junglePalms.some(([x, z]) => near(x, z, 2.3))));
function eatCoconut() {
  if (gameTime - coconutAt < 15) return toast('You are still full of the last coconut. Give it a moment.');
  coconutAt = gameTime;
  sfx('land');
  setTimeout(() => sfx('eat'), 700);
  health = Math.min(100, health + 12);
  showHealth();
  toast('You shake the palm and a coconut thumps down. You crack it on a stone, drink the water and eat the flesh. +12 health.');
}
function updateSmuggle() {
  // Jamaica's traffic stops for him, and for anybody else in the road.
  const onIsland = player.group.position.x > 2300;
  const inRoad = onIsland && !driving ? [{ x: player.group.position.x, z: player.group.position.z }] : [];
  if (onIsland) for (const one of npcs) if (!one.away && one.state !== 'dead') inRoad.push({ x: one.group.position.x, z: one.group.position.z });
  updateIslandTraffic(islandTraffic, Math.min(0.05, 1 / 30), inRoad, onIsland);
  islandTraffic.forEach((one, i) => {
    if (one.bike && !one.rider && npcs.makeRider) { // somebody to ride it, once the people have loaded
      one.rider = npcs.makeRider(i);
      one.rider.position.set(0, -0.17, -0.2);
      one.group.add(one.rider);
    }
    // Anything still moving when it reaches him knocks him flying.
    const hx = player.group.position.x - one.group.position.x, hz = player.group.position.z - one.group.position.z;
    if (onIsland && !driving && !boating && !downed && player.downTime < 0 && one.speed > 3.5 && Math.hypot(hx, hz) < (one.bike ? 1.15 : 1.9) && Math.abs(player.group.position.y - one.group.position.y) < 1.5) {
      const what = one.bike ? 'motorbike' : 'car', blow = Math.round(one.speed * (one.bike ? 2 : 2.6));
      if (health - blow <= 0) deathCause = `You were run over by a ${what}.`;
      knockDown(player, one.group.position);
      if (one.speed > 6) breakBone('leg');
      sfx('crash');
      toast(`A ${what} hits you!`);
      hurtPlayer(blow);
      one.stun = 2.5;
      one.speed = 0;
    }
  });
  if (testView.has('rob') && !updateSmuggle.robbed && player.bones && islandTraffic[1]?.rider) { updateSmuggle.robbed = true; const bike = islandTraffic[1]; bike.speed = 0; player.group.position.set(bike.group.position.x + 1.5, 0.7, bike.group.position.z); toggleDriving(); console.log(`TEST rob: driving ${driving} ${truck.name} bike ${!!truck.bike} wanted ${wanted > 0} on the road ${islandTraffic.length}, bikes ${islandTraffic.filter((v) => v.bike).length}`); } // ?rob takes a motorbike
  if (testView.has('hit') && !updateSmuggle.hit && player.bones && islandTraffic[1]?.rider && gameTime > 1) { updateSmuggle.hit = true; const bike = islandTraffic[1]; bike.speed = 12; player.group.position.set(bike.group.position.x + 0.3, 0.7, bike.group.position.z + 0.3); } // ?hit puts him under one
  const stopped = onIsland && !driving && !boating ? islandTraffic.find((one) => one.speed < 3.5 && near(one.group.position.x, one.group.position.z, 3.2)) : null;
  if (stopped && !chatOpen) { usePrompt.textContent = stopped.bike ? 'Press F to shove the rider off and take the motorbike' : 'Press F to pull the driver out and take the car'; usePrompt.style.display = 'block'; }
  if (coconutPalm() && !chatOpen && usePrompt.style.display !== 'block') { usePrompt.textContent = 'Press E to knock down a coconut and eat it'; usePrompt.style.display = 'block'; }
  if (testView.has('nut') && !updateSmuggle.nut && player.bones) { updateSmuggle.nut = true; const [px, pz] = airport.junglePalms[0]; player.group.position.set(px + 1.2, 2, pz); health = 50; console.log(`TEST nut: by a palm ${coconutPalm()}`); useKey(); console.log(`TEST nut: health ${health} | ${toastEl.textContent}`); } // ?nut stands him by a palm and eats one
  if (testView.has('crate') && !updateSmuggle.set) { updateSmuggle.set = true; bag.crate = 1; showBag(); }
  if (testView.has('use') && !updateSmuggle.used && player.bones && npcs.cashiers?.length) { updateSmuggle.used = true; useKey(); console.log(`TEST use: cash ${money} crate ${bag.crate} wanted ${wanted > 0} | ${toastEl.textContent}`); }
  if (bag.crate && (jailed > 0 || downed)) { // locked up, or dead: the crate is gone
    bag.crate = 0;
    showBag(); persist();
    setTimeout(() => toast('The crate of cigarettes is gone.'), 5000);
  }
  const spot = runSpot();
  if (spot && !chatOpen && usePrompt.style.display !== 'block') {
    usePrompt.textContent = spot === 'biggs' ? 'Press E to talk to Mr Biggs' : bag.crate ? `Press E to sell Benny the crate (${gs(RUN_PAY)})` : 'Press E to talk to Benny';
    usePrompt.style.display = 'block';
  }
}

// --- Hurricanes ---------------------------------------------------------------------------------------------
// On a hurricane day one comes through at 11 in the morning and blows for three minutes. His phone
// warns him the day before and again that morning. While it blows: driving rain, a dark sky, thunder
// and lightning, a wind that shoves him about, things flying through the air, a deadly sea, and no
// flights. Indoors he is safe.
const STORM_FROM = 11, STORM_TO = 11 + 180 / 3600 * 24, STORM_RAMP = 0.12; // (three minutes of real time: 1.2 hours on the game's clock)
let storm = 0, stormClock = 0, debrisWait = 8, thunderWait = 5, gustWait = 0, stormTold = '', stormTested = false;
// Each day has its own weather: sunny six days in ten, windy two, and a hurricane two.
const WEATHER = { sunny: ['☀', 'Sunny'], windy: ['💨', 'Windy'], hurricane: ['🌀', 'Hurricane'] };
const weatherOf = (d) => {
  if (d === day && WEATHER[testView.get('weather')]) return testView.get('weather'); // ?weather=windy
  if (d <= 1) return 'sunny';                                                        // (a gentle first day)
  const roll = Math.abs(Math.sin(d * 127.1 + 11.7) * 43758.5453) % 1;
  return roll < 0.6 ? 'sunny' : roll < 0.8 ? 'windy' : 'hurricane';
};
const stormDay = () => weatherOf(day) === 'hurricane';
let airClock = 0, gustGap = 6;
const stormEl = overlay('inset:0;background:rgba(34,42,54,1);opacity:0');
const flashEl = overlay('inset:0;background:#f4f8ff;opacity:0');
const stormBanner = overlay('display:none;left:50%;top:60px;transform:translateX(-50%);font-weight:bold;font-size:17px;color:#fff3e0;background:rgba(150,25,15,0.85);padding:6px 16px;border-radius:8px');
const DROPS = 1500, rainSpots = new Float32Array(DROPS * 6), rainSeed = Array.from({ length: DROPS }, () => [Math.random() * 44 - 22, Math.random() * 22, Math.random() * 44 - 22]);
const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rainSpots, 3)), new THREE.LineBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0.5, fog: false }));
rain.frustumCulled = false;
rain.visible = false;
scene.add(rain);
// What the phone says about the weather.
function weatherLine() {
  const box = (text, bad) => `<div style="margin-top:8px;padding:7px 8px;border-radius:10px;font-size:12.5px;${bad ? 'background:#7a1a12;color:#fff3e0;font-weight:bold' : 'background:#1b1f27;color:#cfe6f2'}">${text}</div>`;
  if (storm > 0.05) return box('⚠ HURRICANE NOW. Stay indoors. All flights cancelled.', true);
  if (stormDay() && hourNow < STORM_FROM) return box(`⚠ HURRICANE WARNING: it arrives TODAY at ${STORM_FROM}:00. Get indoors and stay there.`, true);
  // The forecast: today and the three days after it.
  const today = weatherOf(day), days = [0, 1, 2, 3].map((n) => { const [icon, name] = WEATHER[weatherOf(day + n)]; return `<div style="flex:1;text-align:center;${name === 'Hurricane' ? 'color:#ff9a8a;font-weight:bold' : ''}"><div style="font-size:10px;opacity:0.7">${n ? n === 1 ? 'Tomorrow' : 'Day ' + (day + n) : 'Today'}</div><div style="font-size:19px">${icon}</div><div style="font-size:10px">${name}</div></div>`; }).join('');
  const words = today === 'hurricane' ? 'The hurricane has passed. Calm again.' : today === 'windy' ? 'Windy today: a stiff breeze in the trees.' : 'Sunny today, hardly a breath of wind.';
  const warn = weatherOf(day + 1) === 'hurricane' ? box(`⚠ HURRICANE WARNING: one arrives TOMORROW at ${STORM_FROM}:00.`, true) : '';
  return warn + box(`<b>Weather forecast</b><div style="margin:3px 0 6px">${words}</div><div style="display:flex;gap:2px">${days}</div>`, false);
}
function updateStorm(dt) {
  if (testView.has('day') && !stormTested) { stormTested = true; day = Number(testView.get('day')); }
  // How hard it is blowing: it builds over half an hour of the game's day, and dies away the same.
  const rise = Math.min(1, Math.max(0, (hourNow - STORM_FROM) / STORM_RAMP)), fall = Math.min(1, Math.max(0, (STORM_TO - hourNow) / STORM_RAMP));
  const want = testView.has('storm') ? 1 : stormDay() ? Math.min(rise, fall) : 0;
  storm += (want - storm) * Math.min(1, 1.5 * dt);
  if (storm < 0.002) storm = 0;
  // The phone buzzes with a warning the day before, and again on the morning itself.
  const told = stormDay() && hourNow < STORM_FROM ? `${day}-today` : weatherOf(day + 1) === 'hurricane' ? `${day}-tomorrow` : '';
  if (told && told !== stormTold) {
    stormTold = told;
    sfx('error');
    toast(told.endsWith('today') ? `Your phone buzzes. HURRICANE WARNING: it hits at ${STORM_FROM}:00 today. Get indoors before then. (P for your phone.)` : `Your phone buzzes. HURRICANE WARNING: one arrives tomorrow at ${STORM_FROM}:00. (P for your phone.)`);
    if (phoneOpen) drawPhone();
  }
  npcs.stormy = storm > 0.4;
  // The air is never quite still: leaves stir on a sunny day, flutter on a windy one, and thrash in a hurricane.
  airClock += dt;
  const windy = weatherOf(day) === 'windy' && storm < 0.05;
  wind.breeze.value += ((storm > 0.05 ? 1 : windy ? 0.6 : 0.14) - wind.breeze.value) * Math.min(1, dt * 0.5);
  wind.clock.value = airClock;
  const blowing = Math.max(storm, windy ? 0.16 + 0.04 * Math.sin(airClock * 0.6) : 0); // (on a windy day the palms lean just a little)
  wind.strength.value = blowing;     // the palm trees bend with it
  wind.time.value = airClock;
  swayPalms(blowing, airClock, player.group.position);
  if (windy && ceilingAt(player.group.position) === Infinity && (gustGap -= dt) <= 0) { gustGap = 9 + Math.random() * 10; sfx('gust'); }
  stormEl.style.opacity = 0.5 * storm;
  flashEl.style.opacity = Math.max(0, Number(flashEl.style.opacity) - dt * 5);
  const here = player.group.position, indoors = ceilingAt(here) !== Infinity, under = camera.position.y < 0.17 + swellAt(camera.position.x, camera.position.z) && here.x > seaParts.shoreX;
  stormBanner.style.display = storm > 0.3 ? 'block' : 'none';
  stormBanner.textContent = indoors ? 'HURRICANE · you are safe indoors' : 'HURRICANE · GET INDOORS';
  rain.visible = storm > 0.02 && !indoors && !under;
  if (storm <= 0) return;
  stormClock += dt;
  if (rain.visible) { // sheets of rain, driven sideways, all round the camera
    rain.material.opacity = 0.55 * storm;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let i = 0; i < DROPS; i++) {
      const [sx, sy, sz] = rainSeed[i], y = ((sy - stormClock * 30) % 22 + 22) % 22, slant = (22 - y) * 0.45, n = i * 6;
      rainSpots[n] = cx + sx - slant; rainSpots[n + 1] = cy - 8 + y; rainSpots[n + 2] = cz + sz + slant * 0.5;
      rainSpots[n + 3] = rainSpots[n] + 0.45; rainSpots[n + 4] = rainSpots[n + 1] + 1.0; rainSpots[n + 5] = rainSpots[n + 2] - 0.22;
    }
    rain.geometry.attributes.position.needsUpdate = true;
  }
  gustWait -= dt;
  if (gustWait <= 0) { gustWait = 1.1; sfx('gust'); }
  thunderWait -= dt;
  if (thunderWait <= 0 && storm > 0.5) { thunderWait = 5 + Math.random() * 11; flashEl.style.opacity = indoors ? 0.25 : 0.7; setTimeout(() => sfx('thunder'), 500 + Math.random() * 900); }
  if (indoors || driving || trip || jailed > 0 || downed) return;
  // Out in it: the wind shoves him along, and now and then something flying hits him.
  const gust = storm * (0.55 + 0.45 * Math.sin(stormClock * 1.7) * Math.sin(stormClock * 0.6));
  if (!boating) { here.x -= 2.0 * gust * dt; here.z += 1.0 * gust * dt; }
  cam.yaw += Math.sin(stormClock * 7) * 0.06 * storm * dt;
  debrisWait -= dt * storm;
  if (debrisWait <= 0) {
    debrisWait = 7 + Math.random() * 9;
    if (Math.random() < 0.6) {
      const what = ['a sheet of roofing zinc', 'a flying branch', 'a coconut', 'somebody\'s garden chair', 'a road sign'][Math.floor(Math.random() * 5)];
      if (health <= 12) deathCause = `You were killed by ${what} in the hurricane.`;
      sfx('crash');
      toast(`WHACK. You are hit by ${what}. Get indoors!`);
      hurtPlayer(12);
    }
  }
}

// --- Footprints in the sand ----------------------------------------------------------------------------------
// Walking on a beach he leaves a trail: left, right, left, right, each print pressed into the sand the way he
// was going. They last about half a minute, getting fainter, and the sea washes them out sooner at its edge.
let loadedUp = false;
const printPicture = (() => { // a bare right foot pressed into the sand: heel, arch, the ball of the foot and five toes. It is the sand's own colour, only in shadow.
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 128;
  const ink = canvas.getContext('2d');
  const foot = (grow) => {
    const blob = (x, y, rx, ry, turn = 0) => { ink.beginPath(); ink.ellipse(x, y, rx + grow, ry + grow, turn, 0, 7); ink.fill(); };
    blob(33, 104, 12, 16);            // heel
    blob(37, 80, 9, 20, 0.12);        // the outer edge of the foot (the arch, on the inside, hardly touches)
    blob(31, 54, 17, 19, -0.15);      // the ball of the foot
    blob(16, 22, 7.5, 10, -0.1);      // big toe
    blob(30, 15, 5.5, 7.5); blob(41, 18, 5, 7); blob(50, 24, 4.5, 6); blob(56, 32, 4, 5); // and the other four, getting smaller
  };
  for (const [grow, alpha] of [[3, 0.06], [1.5, 0.1], [0, 0.16]]) { ink.fillStyle = `rgba(0, 0, 0, ${alpha})`; foot(grow); } // pure shadow, soft at the edge: it darkens the sand without changing its colour
  ink.globalCompositeOperation = 'source-atop';
  ink.fillStyle = 'rgba(0, 0, 0, 0.12)'; ink.fillRect(0, 0, 64, 128);                                                               // deepest in the middle of each press
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
})();
const prints = Array.from({ length: 70 }, () => {
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.27), new THREE.MeshBasicMaterial({ map: printPicture, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  print.rotation.order = 'YXZ';
  print.rotation.x = -Math.PI / 2;
  print.visible = false;
  print.renderOrder = 1;
  scene.add(print);
  return print;
});
let nextPrint = 0, strideLeft = 0, leftFoot = false, printFrom = null;
const onSand = (x, z) => (x > seaParts.shoreX - 39.5 && x < seaParts.shoreX + 3 && Math.abs(z) < 350) || (x > 2300 && onJamaica(x, z, 1.0) && !onJamaica(x, z, 0.93)) || onBahamas(x, z);
function updateFootprints(dt) {
  for (const print of prints) {
    if (!print.visible) continue;
    print.userData.life -= dt * (print.userData.wet ? 4 : 1);
    print.material.opacity = Math.min(0.9, print.userData.life / 12 * 0.9);
    if (print.userData.life <= 0) print.visible = false;
  }
  const here = player.group.position;
  const moved = printFrom ? Math.hypot(here.x - printFrom.x, here.z - printFrom.z) : 0, way = printFrom ? Math.atan2(here.x - printFrom.x, here.z - printFrom.z) : 0;
  printFrom = { x: here.x, z: here.z };
  if (driving || boating || !player.onGround || moved > 1 || moved < 0.001 || waterDepthAt(here) > 0.25 || ceilingAt(here) < Infinity || !onSand(here.x, here.z)) { strideLeft = 0.2; return; }
  if ((strideLeft -= moved) > 0) return;
  strideLeft = 0.62;
  leftFoot = !leftFoot;
  const print = prints[nextPrint++ % prints.length], side = leftFoot ? 0.1 : -0.1;
  print.position.set(here.x + Math.cos(way) * side, Math.max(here.y, floorAt(here)) + 0.035, here.z - Math.sin(way) * side);
  print.rotation.y = way + Math.PI + (leftFoot ? 0.14 : -0.14); // toes forward, turned out a little
  print.scale.x = leftFoot ? -1 : 1;                             // (the picture is a right foot: a left one is its mirror image)
  print.userData.life = 32;
  print.userData.wet = here.x > seaParts.shoreX - 1.5 && here.x < 2300; // right at the water's edge the next wave takes it
  print.visible = true;
}

// --- Basketball ---------------------------------------------------------------------------------------------
// A court at the end of the main street, by the beach. Walk into a ball to pick it up; left mouse throws it.
// Face a hoop from close in and it usually drops. Throw it at somebody and they go down, and get up angry;
// and if they were with friends, the friends have plenty to say about it.
const court = createCourt(scene, 910, 23);
clearings[44].set(902.5, 13.5, 917.5, 32.5);
const courtEl = overlay('display:none;left:50%;top:96px;transform:translateX(-50%);font-weight:bold;font-size:16px;color:#f3e9d2;background:rgba(150,70,20,0.88);padding:6px 16px;border-radius:8px;text-align:center');
let hoopShot = false;
const struckByBall = [];
const BALL_INSULTS = ['What is WRONG with you?!', 'Loser!', 'Idiot!', 'Watch it, clown!', 'You think that is funny?', 'Grow up!', 'Pick on somebody your own size!', 'What a jerk.', 'Are you five years old?', 'Go and play somewhere else, loser!'];
function updateHoops(dt) {
  const here = player.group.position, far = Math.hypot(here.x - court.cx, here.z - court.cz);
  courtEl.style.display = far < 24 || court.held ? 'block' : 'none';
  // Anybody who was knocked over by the ball comes for him the moment they are back on their feet.
  for (let i = struckByBall.length - 1; i >= 0; i--) {
    const who = struckByBall[i];
    if (who.away) { struckByBall.splice(i, 1); continue; }
    if (who.state !== 'dead') { provokeNpc(who); speak(who, any(['Right. You are getting it now!', 'You did that on purpose!', 'Come here, you!']), 3); struckByBall.splice(i, 1); }
  }
  if (far > 150 && !court.held) { hoopShot = false; return; }
  if (testView.has('hoops') && !updateHoops.set && player.bones) { updateHoops.set = true; court.held = court.balls[0]; }                   // ?hoops: he starts with a ball in his hands
  if (testView.has('hoops') && court.held && !updateHoops.shot && (updateHoops.wait = (updateHoops.wait || 0) + dt) > 0.6) { updateHoops.shot = true; hoopShot = true; } // ...and throws it
  const playing = !driving && !boating && !downed && jailed <= 0 && !trip && player.downTime < 0, people = [];
  for (const one of npcs) if (!one.away && one.state !== 'dead') people.push({ x: one.group.position.x, y: one.group.position.y, z: one.group.position.z, who: one });
  const moving = hoopFrom ? Math.hypot(here.x - hoopFrom.x, here.z - hoopFrom.z) > 0.6 * dt : false;
  hoopFrom = { x: here.x, z: here.z };
  const what = updateCourt(court, dt, { position: here, facing: player.group.rotation.y, moving, shoot: hoopShot, playing }, people);
  hoopShot = false;
  if (what?.bounce && far < 40) sfx('land');
  if (what?.thrown) sfx('whoosh');
  if (what?.picked) toast('You have the ball. Left mouse throws it: face a hoop from close in to score.');
  if (what?.score) { sfx('levelup'); toast(`SWISH! That is ${court.score} basket${court.score === 1 ? '' : 's'}.`); }
  if (what?.hit) {
    const who = what.hit;
    sfx('crash');
    if (who.officer) policeKnow(2);                                                  // (hitting a police officer with a basketball is still hitting a police officer)
    floorNpc(who, here, 2.2);
    if (!struckByBall.includes(who)) struckByBall.push(who);
    const friends = npcs.filter((one) => one !== who && !one.away && one.state !== 'dead' && !one.officer && Math.hypot(one.group.position.x - who.group.position.x, one.group.position.z - who.group.position.z) < 7).slice(0, 3);
    toast(`BONK. The ball flattens ${who.name || 'somebody'}.${friends.length ? ' Their friends are not impressed.' : ''}`);
    friends.forEach((friend, n) => setTimeout(() => { if (!friend.away && friend.state !== 'dead') { friend.talkTime = 4; speak(friend, BALL_INSULTS[Math.floor(Math.random() * BALL_INSULTS.length)], 3.5); } }, 500 + n * 900));
  }
  courtEl.innerHTML = `🏀 Baskets: ${court.score}<div style="font-size:12px;font-weight:normal;opacity:0.9">${court.held ? 'Left mouse throws · face a hoop from close in to score' : 'Walk into a ball to pick it up'}</div>`;
}
let hoopFrom = null;

// --- Windscreens ----------------------------------------------------------------------------------------------
// Any car's windscreen can be broken: by a bullet, a punch or a kick. The first blow cracks it right across;
// the second smashes it out, and the pieces fly. Somebody in the car has plenty to say. Mick fits a new one.
const crackedGlass = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ink = canvas.getContext('2d');
  ink.fillStyle = 'rgba(200,225,235,0.3)'; ink.fillRect(0, 0, 256, 128);
  ink.strokeStyle = 'rgba(255,255,255,0.95)';
  for (const [hx, hy] of [[90, 60], [180, 45]]) { // two stars of cracks, with rings round them
    for (let ray = 0; ray < 13; ray++) {
      let a = ray / 13 * 6.283 + Math.random() * 0.3, x = hx, y = hy;
      ink.lineWidth = 1.6; ink.beginPath(); ink.moveTo(x, y);
      for (let step = 0; step < 7; step++) { a += (Math.random() - 0.5) * 0.5; x += Math.cos(a) * 20; y += Math.sin(a) * 20; ink.lineTo(x, y); }
      ink.stroke();
    }
    ink.lineWidth = 1;
    for (const ring of [10, 22, 38]) { ink.beginPath(); for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.283, r = ring * (0.85 + Math.random() * 0.3); ink.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); } ink.stroke(); }
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: picture, transparent: true, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide });
})();
const shards = Array.from({ length: 36 }, () => { const bit = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.05), new THREE.MeshStandardMaterial({ color: 0xcfe6ee, roughness: 0.1, transparent: true, opacity: 0.75 })); bit.visible = false; bit.userData = { life: 0, speed: new THREE.Vector3() }; scene.add(bit); return bit; });
let nextShard = 0;
const screenSpot = new THREE.Vector3();
const allCars = () => [...vehicles, ...traffic, ...islandTraffic].filter((car) => car.screen && car.group.visible && car.glass !== 2);
const whereScreen = (car, out) => car.screen.getWorldPosition(out);
function hitScreen(car, byHim = true) {
  car.glass = (car.glass || 0) + 1;
  whereScreen(car, screenSpot);
  const near = Math.hypot(screenSpot.x - player.group.position.x, screenSpot.z - player.group.position.z) < 60;
  if (near && byHim) headsTurn(18);
  if (car.glass === 1) { car.screen.material = crackedGlass; if (near) sfx('glass'); }
  else { // out it goes
    car.glass = 2;
    car.screen.visible = false;
    if (near) { sfx('glass'); sfx('crash'); }
    for (let n = 0; n < 16; n++) {
      const bit = shards[nextShard++ % shards.length];
      bit.position.set(screenSpot.x + (Math.random() - 0.5) * 1.2, screenSpot.y + (Math.random() - 0.5) * 0.4, screenSpot.z + (Math.random() - 0.5) * 1.2);
      bit.userData.speed.set((Math.random() - 0.5) * 4, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 4);
      bit.userData.life = 1.6;
      bit.visible = true;
    }
  }
  if (!byHim) return;
  const occupied = car.people?.length && !car.mine;
  if (occupied) { // there is somebody in it
    toast(car.glass === 2 ? any(['"MY WINDSCREEN! ARE YOU CRAZY?!" The driver ducks as the glass comes in.', '"HEY! You are paying for that, you maniac!"']) : any(['"HEY! You cracked my windscreen!"', '"What is the matter with you? That is my car!"']));
    sfx('horn');
    if (car.traffic || car.cruise) car.stun = 0; // (he puts his foot down)
  } else toast(car.glass === 2 ? 'The windscreen smashes out and glass goes everywhere.' : 'The windscreen cracks right across. Once more and it will go.');
  if (!car.own && !car.mine) commitCrime();
}
function mendScreen(car) {
  car.glass = 0;
  car.screen.material = car.glassPaint;
  car.screen.visible = true;
}
function updateShards(dt) {
  for (const bit of shards) {
    if (!bit.visible) continue;
    const { speed } = bit.userData;
    speed.y -= 9.8 * dt;
    bit.position.addScaledVector(speed, dt);
    bit.rotation.x += dt * 9; bit.rotation.z += dt * 6;
    const ground = Math.max(0, terrainAt(bit.position.x, bit.position.z)) + 0.02;
    if (bit.position.y < ground) { bit.position.y = ground; speed.set(0, 0, 0); bit.rotation.x = 0; bit.rotation.z = 0; }
    if ((bit.userData.life -= dt) <= 0) bit.visible = false;
  }
}
// The car whose windscreen he could reach with a fist or a boot, if there is one.
function screenInReach() {
  const here = player.group.position, facing = player.group.rotation.y;
  for (const car of allCars()) {
    whereScreen(car, screenSpot);
    const dx = screenSpot.x - here.x, dz = screenSpot.z - here.z, far = Math.hypot(dx, dz);
    if (far < 2.3 && Math.abs(screenSpot.y - here.y - 1.1) < 1.2 && (far < 0.6 || (dx * Math.sin(facing) + dz * Math.cos(facing)) / far > 0.2)) return car;
  }
  return null;
}
// A shot: the car (if any) whose windscreen the bullet passes through, no further off than `reach`.
function screenShot(from, way, reach) {
  let best = null, nearest = reach;
  for (const car of allCars()) {
    if (car === truck && driving) continue;
    whereScreen(car, screenSpot);
    const along = (screenSpot.x - from.x) * way.x + (screenSpot.y - from.y) * way.y + (screenSpot.z - from.z) * way.z;
    if (along < 1 || along > nearest) continue;
    const off = Math.hypot(from.x + way.x * along - screenSpot.x, from.y + way.y * along - screenSpot.y, from.z + way.z * along - screenSpot.z);
    if (off < 0.7) { nearest = along; best = car; }
  }
  return best;
}

// --- People react ---------------------------------------------------------------------------------------------
// A gunshot sends everybody near running. A car coming at somebody makes them jump out of the way. And a
// crash, or glass going, turns heads up and down the street.
const DODGE = ['Watch it!', 'Hey! Slow down!', 'Are you blind?!', 'Whoa!', 'Maniac!'], GAWP = ['Whoa! Did you see that?', 'Somebody call the police!', 'What was that?!', 'Oh my God!', 'Is anybody hurt?'];
const PANIC = ['HE HAS A GUN!', 'RUN!', 'Get down!', 'Somebody help!', 'Call the police!'];
let dodgeTalk = 0;
const bystanders = (range, from = player.group.position) => npcs.filter((one) => !one.away && one.state !== 'dead' && !one.officer && !one.gang && one.fighter === undefined && Math.hypot(one.group.position.x - from.x, one.group.position.z - from.z) < range && Math.abs(one.group.position.y - from.y) < 3);
function shotsFired() {
  noiseAt(npcs, player.group.position.x, player.group.position.z, 70);     // heads turn a long way off
  bystanders(30).forEach((one, n) => {
    if (one.state === 'chase' || one.state === 'strike' || one.state === 'mug') return; // (anybody already fighting him carries on)
    if (one.temper === 'tough' || (one.temper === 'hothead' && Math.random() < 0.5)) { if (n < 3) speak(one, any(['Put that away, tough guy.', 'You do not scare me.', 'Somebody take that off him.']), 2.5); return; } // (not everybody runs)
    scareNpc(one, 5 + Math.random() * 4);
    if (n < 2 && Math.random() < 0.7) speak(one, any(PANIC), 2.5);
  });
}
function headsTurn(range = 24) { // something loud has happened where he is
  noiseAt(npcs, player.group.position.x, player.group.position.z, range + 20);
  bystanders(range).forEach((one, n) => {
    if (one.state !== 'idle' && one.state !== 'walk') return;
    one.state = 'idle'; one.timer = 3 + Math.random() * 2; one.talkTime = 3 + Math.random() * 2; // they stop, and look
    if (n < 2) setTimeout(() => { if (!one.away && one.state !== 'dead') speak(one, any(GAWP), 3); }, 300 + n * 700);
  });
}
function updateReactions(dt) {
  dodgeTalk -= dt;
  if (!driving || truck.plane || truck.ferry || Math.abs(truck.speed) < 4) return;
  const car = truck.group.position, way = truck.speed > 0 ? 1 : -1, fx = Math.sin(truck.heading) * way, fz = Math.cos(truck.heading) * way, reach = 5 + Math.abs(truck.speed) * 0.7;
  for (const one of npcs) {
    if (one.away || one.state === 'dead' || one.officer) continue;
    const at = one.group.position, dx = at.x - car.x, dz = at.z - car.z, ahead = dx * fx + dz * fz;
    if (ahead < 0.5 || ahead > reach || Math.abs(at.y - car.y) > 2) continue;
    const across = dx * fz - dz * fx;                            // how far to one side of the car's path they are
    if (Math.abs(across) > 2.1) continue;
    const side = across >= 0 ? 1 : -1, hop = 6.5 * dt;           // out of the way, to whichever side is nearer
    at.x += fz * side * hop; at.z += -fx * side * hop;
    one.group.rotation.y = Math.atan2(fz * side, -fx * side);
    if (dodgeTalk <= 0 && Math.random() < 0.5) { dodgeTalk = 2.5; speak(one, any(DODGE), 2.2); }
  }
}

// --- The ground ---------------------------------------------------------------------------------------------------
// Nothing is new for long. The road has cracks, darker patches where it has been dug up and mended, oil stains
// and manhole covers; grime gathers along the kerbs; the pavements are stained and spotted with old gum;
// Jamaica's red road is rutted and pot-holed; and along the beach the sand is dark and wet where the sea has
// been, with a line of weed left at the top of the tide.
{
  const paint = (w, h, draw) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d'), w, h); const picture = new THREE.CanvasTexture(canvas); picture.colorSpace = THREE.SRGBColorSpace; return picture; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lay = (picture, list, opacity = 1) => { // list: [x, y, z, width, length, turn]
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: picture, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list.length);
    const at = new THREE.Matrix4(), turn = new THREE.Quaternion(), where = new THREE.Vector3(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    list.forEach(([x, y, z, w, l, spin], i) => mesh.setMatrixAt(i, at.compose(where.set(x, y, z), turn.setFromAxisAngle(up, spin), size.set(w, 1, l))));
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    mesh.onBeforeRender = () => mesh.material.color.setScalar(0.25 + 0.75 * daylight.value); // (they darken at night with everything else)
    scene.add(mesh);
  };
  const crack = paint(128, 128, (ink) => { ink.strokeStyle = 'rgba(12,12,12,0.85)'; ink.lineCap = 'round'; for (let n = 0; n < 3; n++) { let x = rnd(20, 108), y = rnd(10, 30), a = rnd(1.1, 2.0); ink.lineWidth = rnd(1.2, 2.4); ink.beginPath(); ink.moveTo(x, y); for (let step = 0; step < 9; step++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * 11; y += Math.sin(a) * 11; ink.lineTo(x, y); if (step === 4) { ink.stroke(); ink.lineWidth *= 0.6; ink.beginPath(); ink.moveTo(x, y); } } ink.stroke(); } });
  const patch = paint(64, 64, (ink) => { ink.fillStyle = 'rgba(22,22,24,0.62)'; ink.fillRect(3, 3, 58, 58); ink.strokeStyle = 'rgba(10,10,10,0.8)'; ink.lineWidth = 2; ink.strokeRect(3, 3, 58, 58); for (let n = 0; n < 160; n++) { ink.fillStyle = `rgba(${n % 2 ? 70 : 0},${n % 2 ? 70 : 0},${n % 2 ? 70 : 0},0.2)`; ink.fillRect(rnd(4, 58), rnd(4, 58), 2, 2); } });
  const stain = paint(64, 64, (ink) => { for (let n = 0; n < 7; n++) { const x = rnd(18, 46), y = rnd(18, 46), r = rnd(7, 17), blot = ink.createRadialGradient(x, y, 0, x, y, r); blot.addColorStop(0, 'rgba(8,8,10,0.55)'); blot.addColorStop(1, 'rgba(8,8,10,0)'); ink.fillStyle = blot; ink.fillRect(0, 0, 64, 64); } });
  const cover = paint(64, 64, (ink) => { ink.fillStyle = '#34363a'; ink.beginPath(); ink.arc(32, 32, 30, 0, 7); ink.fill(); ink.strokeStyle = '#17181a'; ink.lineWidth = 3; ink.beginPath(); ink.arc(32, 32, 28, 0, 7); ink.stroke(); ink.lineWidth = 2; for (let n = -3; n <= 3; n++) { ink.beginPath(); ink.moveTo(12, 32 + n * 6); ink.lineTo(52, 32 + n * 6); ink.stroke(); } });
  const grime = paint(64, 16, (ink) => { const fade = ink.createLinearGradient(0, 0, 0, 16); fade.addColorStop(0, 'rgba(20,18,14,0.6)'); fade.addColorStop(1, 'rgba(20,18,14,0)'); ink.fillStyle = fade; ink.fillRect(0, 0, 64, 16); for (let n = 0; n < 40; n++) { ink.fillStyle = 'rgba(10,10,8,0.35)'; ink.fillRect(rnd(0, 64), rnd(0, 7), rnd(1, 4), rnd(1, 3)); } });
  const gum = paint(64, 64, (ink) => { for (let n = 0; n < 9; n++) { ink.fillStyle = `rgba(${n % 3 ? 40 : 225},${n % 3 ? 38 : 220},${n % 3 ? 34 : 210},${n % 3 ? 0.4 : 0.55})`; ink.beginPath(); ink.arc(rnd(6, 58), rnd(6, 58), rnd(1.5, 4), 0, 7); ink.fill(); } const x = rnd(20, 44), y = rnd(20, 44), blot = ink.createRadialGradient(x, y, 0, x, y, 20); blot.addColorStop(0, 'rgba(60,50,40,0.3)'); blot.addColorStop(1, 'rgba(60,50,40,0)'); ink.fillStyle = blot; ink.fillRect(0, 0, 64, 64); });
  const rut = paint(64, 64, (ink) => { const x = 32, y = 32, hole = ink.createRadialGradient(x, y, 2, x, y, 28); hole.addColorStop(0, 'rgba(70,24,10,0.75)'); hole.addColorStop(0.6, 'rgba(110,40,16,0.4)'); hole.addColorStop(1, 'rgba(110,40,16,0)'); ink.fillStyle = hole; ink.fillRect(0, 0, 64, 64); });
  const wet = paint(32, 64, (ink) => { const fade = ink.createLinearGradient(0, 0, 32, 0); fade.addColorStop(0, 'rgba(120,96,58,0)'); fade.addColorStop(0.55, 'rgba(120,96,58,0.42)'); fade.addColorStop(1, 'rgba(96,78,48,0.62)'); ink.fillStyle = fade; ink.fillRect(0, 0, 32, 64); });
  const weed = paint(32, 128, (ink) => { for (let n = 0; n < 60; n++) { ink.fillStyle = `rgba(${rnd(30, 70)},${rnd(50, 80)},${rnd(20, 40)},0.75)`; ink.fillRect(12 + Math.sin(n * 0.4) * 5 + rnd(-3, 3), rnd(0, 128), rnd(1, 4), rnd(1, 3)); } });
  const ROAD = 0.088, onRoad = () => [rnd(-300, 930), ROAD, rnd(-7.1, -1.9)];
  lay(crack, Array.from({ length: 150 }, () => [...onRoad(), rnd(1.6, 4.2), rnd(1.6, 4.2), rnd(0, 6.28)]));
  lay(patch, Array.from({ length: 70 }, () => [...onRoad(), rnd(1.4, 2.6), rnd(2, 6), Math.PI / 2]));
  lay(stain, Array.from({ length: 110 }, () => [...onRoad(), rnd(0.7, 2), rnd(0.7, 2), rnd(0, 6.28)]));
  lay(cover, Array.from({ length: 24 }, (_, n) => [-280 + n * 51, ROAD, n % 2 ? -3.1 : -5.9, 0.8, 0.8, rnd(0, 6.28)]));
  lay(grime, [[315, ROAD, -7.32, 1230, 0.45, 0], [315, ROAD, -1.68, 1230, 0.45, Math.PI]], 0.9);
  lay(gum, Array.from({ length: 260 }, () => { const far = Math.random() < 0.5; return [rnd(150, 900), 0.062, far ? rnd(0.6, 5) : rnd(-14, -9.6), rnd(0.8, 2.2), rnd(0.8, 2.2), rnd(0, 6.28)]; }));
  // Jamaica's road: ruts and pot-holes along every stretch of it.
  const island = airport.islandRoad, holes = [];
  for (let i = 0; i < island.length - 1; i++) { const [ax, az] = island[i], [bx, bz] = island[i + 1], long = Math.hypot(bx - ax, bz - az); for (let n = 0; n < long / 6; n++) { const t = Math.random(), off = rnd(-2.6, 2.6), sideways = Math.abs(bx - ax) > Math.abs(bz - az); holes.push([ax + (bx - ax) * t + (sideways ? 0 : off), 0.72, az + (bz - az) * t + (sideways ? off : 0), rnd(0.8, 2.4), rnd(0.8, 2.4), rnd(0, 6.28)]); } }
  lay(rut, holes);
  // The beach: wet sand at the water's edge, and a tide line of weed above it.
  const shore = seaParts.shoreX;
  {
    const fade = paint(64, 4, (ink) => { const run = ink.createLinearGradient(0, 0, 64, 0); run.addColorStop(0, '#000000'); run.addColorStop(0.45, '#8a8a8a'); run.addColorStop(1, '#ffffff'); ink.fillStyle = run; ink.fillRect(0, 0, 64, 4); });
    const wetSand = new THREE.Mesh(new THREE.PlaneGeometry(9, 700).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f5a38, alphaMap: fade, transparent: true, opacity: 0.9, roughness: 0.06, metalness: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    wetSand.position.set(shore - 3.6, 0.158, 0);
    wetSand.renderOrder = 1;
    scene.add(wetSand);
  }
  // Cuba: the old cobbles of La Habana are cracked, stained and patched, like any street that has seen sixty years of sun.
  const habana = () => [rnd(2603, 2737), 0.712, rnd(-921, -915)];
  lay(crack, Array.from({ length: 34 }, () => [...habana(), rnd(1.4, 3.4), rnd(1.4, 3.4), rnd(0, 6.28)]));
  lay(stain, Array.from({ length: 40 }, () => [...habana(), rnd(0.8, 2.2), rnd(0.8, 2.2), rnd(0, 6.28)]));
  lay(patch, Array.from({ length: 12 }, () => [...habana(), rnd(1.2, 2.2), rnd(1.6, 3.6), Math.PI / 2]));
  lay(stain, Array.from({ length: 16 }, () => [rnd(2748.6, 2753.4), 0.712, rnd(-915, -842), rnd(0.8, 2.2), rnd(0.8, 2.2), rnd(0, 6.28)]));
  lay(gum, Array.from({ length: 40 }, () => [rnd(2664, 2686), 0.714, rnd(-912, -896), rnd(0.8, 2), rnd(0.8, 2), rnd(0, 6.28)])); // and the plaza's paving
  lay(weed, Array.from({ length: 60 }, (_, n) => [shore - 5.6 + Math.sin(n * 1.7) * 0.5, 0.16, -345 + n * 11.6, 0.7, 11.8, 0]));
}

// --- Roads in the rain, and in the heat ---------------------------------------------------------------------
// Over every road lies a thin sheet that is usually invisible. After rain it is water: the road goes dark, shines,
// mirrors the sky, glints in the sun, and stands in puddles that the raindrops ring. It dries over a few minutes.
// On a hot, sunny afternoon it is heat instead: far down the road the tarmac turns to a shimmering silver
// mirage of sky, and nearer to it sparkles.
const roadSheen = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
  uniforms: { time: { value: 0 }, wet: { value: 0 }, heat: { value: 0 }, rain: { value: 0 }, daylight, skyTint: sky.material.uniforms.horizon, sunDir: sky.material.uniforms.sunDir },
  vertexShader: /* glsl */ `
    varying vec3 vWorld;
    void main() { vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; }`,
  fragmentShader: /* glsl */ `
    uniform float time, wet, heat, rain, daylight;
    uniform vec3 skyTint, sunDir;
    varying vec3 vWorld;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 toEye = cameraPosition - vWorld;
      float dist = length(toEye);
      vec3 v = toEye / dist;
      vec2 p = vWorld.xz;
      float graze = 1.0 - clamp(v.y, 0.0, 1.0);                      // 0 looking straight down, 1 along the road
      // Wet: a film everywhere, and puddles in the hollows.
      float puddle = smoothstep(0.5, 0.66, noise(p * 0.3) * 0.7 + noise(p * 1.1) * 0.3);
      float film = wet * (0.4 + 0.6 * puddle);
      // Raindrops ringing the puddles.
      vec2 cell = floor(p * 1.6), where = fract(p * 1.6) - 0.5;
      float age = fract(time * 1.3 + hash(cell) * 7.0), ring = smoothstep(0.035, 0.0, abs(length(where + (vec2(hash(cell + 3.0), hash(cell + 9.0)) - 0.5) * 0.5) - age * 0.42)) * (1.0 - age) * rain;
      vec3 n = normalize(vec3((noise(p * 2.6 + time * 0.5) - 0.5) * 0.12 * wet + ring * 0.4, 1.0, (noise(p * 2.6 - time * 0.4 + 9.0) - 0.5) * 0.12 * wet));
      float fresnel = pow(graze, 2.6);
      float glint = pow(max(dot(reflect(-sunDir, n), v), 0.0), 70.0);
      vec3 col = mix(vec3(0.012, 0.013, 0.017), skyTint * 0.62, 0.08 + 0.92 * fresnel) * daylight + vec3(1.0, 0.94, 0.82) * glint * 1.4 * daylight + ring * 0.1 * daylight;
      float alpha = film * (0.55 + 0.38 * fresnel) + ring * 0.14 * wet;
      // Hot: a mirage of sky lying on the road in the distance, wobbling; and sparks of light off the grit nearer to.
      float mirage = heat * smoothstep(0.9, 0.975, graze) * smoothstep(12.0, 40.0, dist);
      float wobble = 0.72 + 0.28 * sin(p.x * 0.5 + p.y * 0.9 + time * 4.0 + noise(p * 0.7 + time * 0.8) * 6.0);
      float hot = mirage * wobble * 0.9;
      float spark = heat * step(0.992, hash(floor(p * 24.0) + floor(time * 5.0))) * pow(max(dot(reflect(-sunDir, vec3(0.0, 1.0, 0.0)), v), 0.0), 5.0) * smoothstep(40.0, 6.0, dist);
      col = mix(col, skyTint * 1.12 * daylight, hot / (alpha + hot + 0.0001)) + vec3(1.0, 0.97, 0.9) * spark;
      gl_FragColor = vec4(col, clamp(max(alpha, hot) + spark * 0.8, 0.0, 0.94));
    }`,
});
{
  const sheet = (cx, cz, wide, long, y) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), roadSheen); mesh.position.set(cx, y, cz); mesh.renderOrder = 2; mesh.frustumCulled = false; scene.add(mesh); };
  sheet(315, -4.5, 1230, 6, 0.094);                                   // Palm Ave and Miami's main street
  sheet(624, -10.5, 6, 89, 0.096);                                    // Brew St
  const island = airport.islandRoad;
  for (let i = 0; i < island.length - 1; i++) { const [ax, az] = island[i], [bx, bz] = island[i + 1], flatways = Math.abs(bx - ax) > Math.abs(bz - az); sheet((ax + bx) / 2, (az + bz) / 2, flatways ? Math.abs(bx - ax) + 7 : 7, flatways ? 7 : Math.abs(bz - az) + 7, 0.73); } // Jamaica's road
  sheet(2670, -918, 138, 7, 0.722);                                   // La Habana's street
  sheet(2751, -889, 7, 62, 0.722);                                    // ...and the road to Cuba's airstrip
}
let roadWet = 0;
function updateRoadSheen(dt) {
  const raining = storm > 0.15;
  roadWet = THREE.MathUtils.clamp(roadWet + (raining ? dt / 10 : -dt / 170), 0, 1); // wet within ten seconds of the rain starting; nearly three minutes to dry
  const sunny = weatherOf(day) !== 'hurricane' && !raining && roadWet < 0.05;
  const hot = sunny ? THREE.MathUtils.smoothstep(hourNow, 10, 12.5) * (1 - THREE.MathUtils.smoothstep(hourNow, 15.5, 17.5)) * (weatherOf(day) === 'sunny' ? 1 : 0.5) : 0;
  const u = roadSheen.uniforms;
  u.time.value = gameTime;
  u.wet.value = testView.has('wet') ? Number(testView.get('wet')) || 1 : roadWet;
  u.rain.value = testView.has('wet') ? 1 : raining ? Math.min(1, storm * 1.5) : 0;
  u.heat.value = testView.has('heat') ? 1 : testView.has('wet') ? 0 : hot;
}

// --- Drains ---------------------------------------------------------------------------------------------------
// Iron grates set in the road along Miami's main street. Steam drifts up out of them: a thin thread by day,
// thick white clouds at night and after a storm.
const drains = [];
{
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.6, metalness: 0.6 }), slot = new THREE.MeshBasicMaterial({ color: 0x050506 });
  for (let x = 172, n = 0; x < 905; x += 47, n++) {
    const z = n % 2 ? -0.75 : -8.25, grate = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.6), iron);
    grate.add(frame);
    for (let bar = 0; bar < 6; bar++) { const gap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.032, 0.46), slot); gap.position.x = -0.375 + bar * 0.15; grate.add(gap); }
    grate.position.set(x, 0.088, z);
    scene.add(grate);
    drains.push({ x, z, wait: Math.random() });
  }
}
function updateDrains(dt) {
  const here = camera.position, strength = isNight() || storm > 0.1 ? 1 : 0.3;
  for (const drain of drains) {
    if (Math.abs(drain.x - here.x) > 55 || Math.abs(drain.z - here.z) > 60) continue;
    if ((drain.wait -= dt * strength) > 0) continue;
    drain.wait = 0.28 + Math.random() * 0.25;
    emitSteam(gun, puffSpot.set(drain.x + (Math.random() - 0.5) * 0.6, 0.15, drain.z + (Math.random() - 0.5) * 0.3));
  }
}

// --- Football -----------------------------------------------------------------------------------------------
// A tiny pitch on the grass inside the running track. Five islanders are always playing: a keeper in each
// goal, one Red and two Blues. Walk on and you are a Red: run into the ball to take it with you, and left
// mouse kicks it the way you are facing. First side to five goals wins, and they start again.
const football = createFootball(scene, airport.track.x + 16.5, airport.track.z, 0.7); // (clear of the winners' podium in the middle)
const footballEl = overlay('display:none;left:50%;top:96px;transform:translateX(-50%);font-weight:bold;font-size:16px;color:#f3e9d2;background:rgba(20,60,30,0.85);padding:6px 16px;border-radius:8px;text-align:center');
let kickQueued = false, kickFrom = null;
const byBall = () => !driving && !boating && Math.hypot(player.group.position.x - football.ball.position.x, player.group.position.z - football.ball.position.z) < 1.6;
function updateKickabout(dt) {
  const here = player.group.position, far = Math.hypot(here.x - football.cx, here.z - football.cz);
  footballEl.style.display = far < 26 && !race ? 'block' : 'none';
  const vx = kickFrom ? (here.x - kickFrom.x) / Math.max(dt, 0.001) : 0, vz = kickFrom ? (here.z - kickFrom.z) / Math.max(dt, 0.001) : 0;
  kickFrom = { x: here.x, z: here.z };
  if (far > 140 || storm > 0.4) { kickQueued = false; return; } // (nobody plays in a hurricane, and nobody is watching from far away)
  football.bodies ??= (() => { const found = football.spots.map((spot) => (npcs.cashiers || []).find((one) => one.spot === spot)); return found.every(Boolean) ? found : null; })();
  if (!football.bodies) return;
  if (testView.has('shot') && !updateKickabout.tried && player.bones && football.pause <= 0) { updateKickabout.tried = true; kickQueued = true; } // ?shot: he kicks it straight away
  const playing = !driving && !boating && !downed && jailed <= 0 && !race && !trip;
  const what = updateFootball(football, dt, football.bodies, { position: here, vx, vz, facing: player.group.rotation.y, shoot: kickQueued, playing });
  kickQueued = false;
  if (what?.kick && far < 40) sfx('land');
  if (what?.goal) {
    if (far < 60) sfx('levelup');
    if (far < 40) toast(what.won ? `FULL TIME! The ${what.won === 'red' ? 'Reds' : 'Blues'} win ${Math.max(...what.final)} – ${Math.min(...what.final)}. They shake hands and start again.` : `GOAL for the ${what.goal === 'red' ? 'Reds' : 'Blues'}!`);
  }
  footballEl.innerHTML = `⚽ Reds ${football.score[0]} – ${football.score[1]} Blues<div style="font-size:12px;font-weight:normal;opacity:0.9">You are a Red, shooting at the east goal (the yellow keeper). Run into the ball to take it · left mouse kicks</div>`;
}

// --- Police pursuit --------------------------------------------------------------------------------------------
// Once he is wanted, a patrol car comes after him: lights going, it turns up a little way off and drives straight
// at him, round buildings, and never into the water. It rams a car he is driving. If he is on foot and it
// catches up with him standing still, the officers in it arrest him.
const pursuit = { car: makePatrolCar('MIAMI POLICE  ·  UNIT 9', '9'), on: false, heading: 0, speed: 0, ram: 0, hold: 0, wait: 4, stuck: 0 };
{
  const lamp = (colour, x) => { const one = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: colour })); one.position.set(x, 1.62, 0); pursuit.car.add(one); return one; };
  pursuit.lamps = [lamp(0xff2a1a, -0.3), lamp(0x2a6aff, 0.3)];
  pursuit.car.visible = false;
  scene.add(pursuit.car);
}
function updatePursuit(dt) {
  // Officers who came by car go back to their posts once it is all over (or he is long gone).
  if (pursuit.crew) {
    const gone = wanted <= 0 || jailed > 0 || pursuit.crew.every(({ cop }) => Math.hypot(cop.group.position.x - player.group.position.x, cop.group.position.z - player.group.position.z) > 120);
    pursuit.calm = gone ? (pursuit.calm || 0) + dt : 0;
    if (pursuit.calm > 4) { for (const { cop, from } of pursuit.crew) if (cop.state !== 'dead') cop.group.position.copy(from); pursuit.crew = null; }
  }
  const here = driving ? truck.group.position : player.group.position, spot = pursuit.car.position;
  const hunted = wanted > 0 && jailed <= 0 && !arresting && !downed && !trip && !(driving && truck.plane) && !boating && waterDepthAt(here) < 0.3;
  if (!pursuit.on) {
    if (!hunted || (pursuit.wait -= dt) > 0 || pursuit.car.userData.leaving) return;
    // It comes from behind him, from somewhere on dry land a little way off.
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = (driving ? truck.heading : player.group.rotation.y) + Math.PI + (Math.random() - 0.5) * 1.6, far = 50 + Math.random() * 25;
      probe.set(here.x + Math.sin(angle) * far, 0, here.z + Math.cos(angle) * far);
      if (attempt < 4 && here.x > 150 && here.x < 915 && Math.abs(here.z + 4.5) < 70) probe.set(THREE.MathUtils.clamp(here.x + (Math.sin(angle) < 0 ? -1 : 1) * far, 150, 915), 0, -4.5 + (Math.random() - 0.5) * 4); // in Miami it comes down the main road, not through the buildings
      if (waterDepthAt(probe) > 0 || probe.x > 940 && probe.x < 2300) continue;
      pushOut(probe, 1.4);
      spot.copy(probe);
      Object.assign(pursuit, { on: true, heading: angle + Math.PI, speed: 8, hold: 0, stuck: 0 });
      stopArrival(pursuit.car);
      pursuit.car.visible = true;
      sfx('megaphone');
      return;
    }
    pursuit.wait = 2;
    return;
  }
  const dx = here.x - spot.x, dz = here.z - spot.z, far = Math.hypot(dx, dz) || 1;
  pursuit.lamps.forEach((lamp, i) => { lamp.visible = Math.floor(gameTime * 6) % 2 === i; });
  if (!hunted || far > 260) { // lost him, or he is in a cell: it goes away
    pursuit.speed = Math.max(0, pursuit.speed - 14 * dt);
    if (!hunted && (far > 30 || wanted <= 0)) { pursuit.on = false; driveOff(pursuit.car); pursuit.wait = 9; return; }
    if (far > 260) { pursuit.on = false; pursuit.car.visible = false; pursuit.wait = 3; return; }
  } else {
    let turn = Math.atan2(dx, dz) - pursuit.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    pursuit.heading += THREE.MathUtils.clamp(turn, -2.2 * dt, 2.2 * dt) * Math.min(1, 0.35 + Math.abs(pursuit.speed) / 8);
    const mine = driving ? Math.abs(truck.speed) : 0, want = far < 5 ? 0 : Math.min(36, mine + 7 + far * 0.25) * (Math.abs(turn) > 1 ? 0.45 : 1);
    pursuit.speed += THREE.MathUtils.clamp(want - pursuit.speed, -22 * dt, 11 * dt);
  }
  const wasX = spot.x, wasZ = spot.z;
  spot.x += Math.sin(pursuit.heading) * pursuit.speed * dt;
  spot.z += Math.cos(pursuit.heading) * pursuit.speed * dt;
  if (waterDepthAt(spot) > 0.05 || (spot.x > 955 && spot.x < 2300)) { spot.x = wasX; spot.z = wasZ; pursuit.speed = 0; } // (it stops at the water's edge)
  pushOut(spot, 1.3);                                                                                                  // ...and goes round buildings, not through them
  spot.y = Math.max(0, terrainAt(spot.x, spot.z)) + 0.02;
  pursuit.car.rotation.y = pursuit.heading;
  // Jammed against a wall and getting nowhere: it backs off and comes in from somewhere else.
  pursuit.stuck = hunted && far > 9 && Math.hypot(spot.x - wasX, spot.z - wasZ) < 1.2 * dt ? pursuit.stuck + dt : 0;
  if (pursuit.stuck > 3) { pursuit.on = false; pursuit.car.visible = false; pursuit.wait = 1.5; return; }
  pursuit.ram -= dt;
  if (!hunted) return;
  if (driving && far < 4.2 && pursuit.ram <= 0 && pursuit.speed > 4) { // it rams him
    pursuit.ram = 2.2;
    sfx('crash');
    addDent(truck);
    truck.speed *= 0.55;
    pursuit.speed *= 0.4;
    toast('The patrol car rams you!');
  }
  // The car has pulled up on him (he is on foot, or stopped): its doors fly open and two officers get out and come for him.
  if (!pursuit.crew && far < 11 && pursuit.speed < 2.5 && (!driving || Math.abs(truck.speed) < 2)) {
    const spare = (npcs.officers || []).filter((cop) => cop.state !== 'dead' && Math.hypot(cop.group.position.x - here.x, cop.group.position.z - here.z) > 22).slice(0, 2);
    pursuit.crew = spare.map((cop, i) => {
      const from = cop.group.position.clone(), side = i ? 1.75 : -1.75;
      cop.group.position.set(spot.x + Math.cos(pursuit.heading) * side, spot.y, spot.z - Math.sin(pursuit.heading) * side); // one out of each front door
      cop.group.rotation.y = Math.atan2(here.x - cop.group.position.x, here.z - cop.group.position.z);
      return { cop, from };
    });
    pursuit.calm = 0;
    sfx('land'); setTimeout(() => sfx('land'), 180);
    if (pursuit.crew.length) { speak(pursuit.crew[0].cop, any(['OUT OF THE CAR! POLICE!', 'POLICE! DO NOT MOVE!', 'ON THE GROUND! NOW!']), 3.5); toast('The patrol car pulls up and two officers jump out.'); }
  }
}
const probe = new THREE.Vector3();

// --- The tornado, the flood, and the builders ---------------------------------------------------------------
// In every hurricane a tornado comes down on Kingston and goes from house to house, tearing four or five of
// them to pieces, and the low ground of Jamaica floods ankle-deep. When the storm has passed the water drains
// away, and the two builders from the yard go round the wrecked houses and put each one back up.
const twister = createTornado(scene);
let twisterRun = null, floodLevel = 0, building = null, twisterHit = 0, roarWait = 0;
const buildersNow = () => airport.builders.map((spot) => (npcs.cashiers || []).find((one) => one.spot === spot)).filter(Boolean);
function sendBuilders(house) { // to stand at the front of a house, or (with nothing) back at their yard
  buildersNow().forEach((one, i) => {
    if (house) one.home.set(house.x + (i ? 1.6 : -1.6), 0.68, house.z + (house.d / 2 + 2.6) * (i ? 1 : -1));
    else one.home.set(one.spot.x, 0.68, one.spot.z);
    one.facing = house ? Math.atan2(house.x - one.home.x, house.z - one.home.z) : one.spot.facing;
    one.group.rotation.y = one.facing;
  });
}
function updateTwister(dt) {
  const here = player.group.position, onIsland = here.x > 2300 && here.z > -500;
  // It touches down once the hurricane is at full strength (or with ?twister, straight away).
  if ((storm > 0.85 || testView.has('twister')) && !twisterRun && twisterHit !== day) {
    twisterHit = day;
    const standing = airport.cottages.filter((house) => !house.wrecked).sort(() => Math.random() - 0.5).slice(0, 4 + Math.floor(Math.random() * 2)).sort((a, b) => a.x - b.x);
    if (standing.length) {
      twisterRun = { targets: standing, next: 0, leaving: false, wrecked: 0 };
      twister.at.set(standing[0].x - 70, 0.68, standing[0].z - 35);
      sfx('error');
      toast(onIsland ? 'TORNADO! A twister has come down on Kingston. Stay well away from it!' : 'Your phone buzzes. TORNADO WARNING: a twister has touched down in Kingston, Jamaica.');
      if (building) { building = null; sendBuilders(null); }
    }
  }
  if (twisterRun) {
    const goal = twisterRun.leaving ? null : twisterRun.targets[twisterRun.next];
    twister.strength = Math.min(1, twister.strength + (twisterRun.leaving && (storm < 0.3 && !testView.has('twister') || twisterRun.gone > 14) ? -dt * 0.4 : dt * 0.5));
    const gx = goal ? goal.x : twister.at.x + 40, gz = goal ? goal.z : twister.at.z - 25, far = Math.hypot(gx - twister.at.x, gz - twister.at.z) || 1, pace = 9 * dt;
    twister.at.x += (gx - twister.at.x) / far * pace + Math.sin(airClock * 1.3) * 2 * dt; // it wanders as it comes
    twister.at.z += (gz - twister.at.z) / far * pace + Math.cos(airClock * 0.9) * 2 * dt;
    twister.at.y = Math.max(0.68, terrainAt(twister.at.x, twister.at.z));
    if (goal && far < 3.5) {
      wreck(goal, 0.68);
      twisterRun.wrecked++;
      if (Math.hypot(here.x - goal.x, here.z - goal.z) < 160) sfx('crash');
      if (++twisterRun.next >= twisterRun.targets.length) { twisterRun.leaving = true; twisterRun.gone = 0; }
    }
    if (twisterRun.leaving) twisterRun.gone += dt;
    // Near it: a roar, and it drags him in. In it: it picks him up and throws him.
    const away = Math.hypot(here.x - twister.at.x, here.z - twister.at.z), safe = driving || trip || jailed > 0 || downed;
    if (away < 150 && (roarWait -= dt) <= 0) { roarWait = 0.5; sfx('gust'); }
    if (!safe && away < 30 && away > 0.5 && twister.strength > 0.5) {
      const pull = (1 - away / 30) * 5 * dt;
      here.x += (twister.at.x - here.x) / away * pull;
      here.z += (twister.at.z - here.z) / away * pull;
      cam.yaw += Math.sin(airClock * 9) * 0.2 * (1 - away / 30) * dt;
      if (away < 5 && (twisterRun.threw || 0) <= 0) {
        twisterRun.threw = 2.5;
        if (health <= 40) deathCause = 'The tornado picked you up and threw you across Kingston.';
        sfx('crash');
        toast('THE TORNADO HAS YOU! It flings you through the air.');
        here.x += (Math.random() - 0.5) * 30; here.z += (Math.random() - 0.5) * 30;
        hurtPlayer(40);
      }
    }
    twisterRun.threw = (twisterRun.threw || 0) - dt;
    if (twisterRun.leaving && twister.strength <= 0) {
      toast(`The tornado has gone. ${twisterRun.wrecked} house${twisterRun.wrecked === 1 ? '' : 's'} in Kingston ${twisterRun.wrecked === 1 ? 'is' : 'are'} in pieces. The builders will put them back up.`);
      twisterRun = null;
    }
  } else twister.strength = Math.max(0, twister.strength - dt);
  updateTornado(twister, airClock, dt);
  for (const house of airport.cottages) updateWreck(house, dt);

  // The flood: the water comes up over the low ground in the storm, and drains away slowly afterwards.
  floodLevel = THREE.MathUtils.clamp(floodLevel + (storm > 0.5 || testView.has('flood') ? dt / 35 : -dt / 80), 0, 1);
  airport.flood.visible = floodLevel > 0.01;
  airport.flood.position.y = 0.68 - 0.25 + 0.55 * floodLevel + Math.sin(airClock * 1.1) * 0.015; // ankle-deep at its height
  if (floodLevel > 0.5 && onIsland && !updateTwister.floodTold) { updateTwister.floodTold = true; toast('The streets of Jamaica are flooding. The water is up to your ankles.'); }
  if (floodLevel <= 0) updateTwister.floodTold = false;

  // The builders: once the storm is over they take the wrecked houses one at a time. About forty seconds each.
  if (storm < 0.05 && !twisterRun) {
    if (!building) {
      building = airport.cottages.find((house) => house.wrecked && house.fall >= 1) || null;
      if (building) { sendBuilders(building); if (onIsland) toast('The builders are out: Kingston is being put back together, house by house.'); }
    }
    if (building) {
      building.built = Math.min(1, building.built + dt / (testView.has('quickbuild') ? 4 : 40));
      if (Math.floor(building.built * 40) !== Math.floor((building.built - dt / 40) * 40) && Math.hypot(here.x - building.x, here.z - building.z) < 40) sfx('wrench'); // hammering
      if (building.built >= 1) {
        updateWreck(building, 0);
        building = null;
        if (!airport.cottages.some((house) => house.wrecked)) { sendBuilders(null); if (onIsland) toast('The last house is finished. Kingston is whole again.'); }
      }
    }
  }
}

// --- The running track, and the Olympics ---------------------------------------------------------------
// Every lap he runs round the track on Jamaica makes him one per cent faster, for good. When he is
// fast enough, Coach Miller enters him in the Olympic 200 metres against five others.
const oval = airport.track, LAP = 200, MOST_LAPS = 80;
const training = Object.assign({ laps: 0, gold: false }, saved.training);
let lapMetres = 0, lastSpot = null, race = null;
const trackEl = overlay('display:none;left:50%;top:60px;transform:translateX(-50%);font-weight:bold;font-size:16px;color:#16181c;background:rgba(254,209,0,0.92);padding:6px 16px;border-radius:8px;text-align:center');
// Where somebody is on the track: how many metres round from the start line, and how far out from the inside edge (null if not on it).
function trackSpot(x, z) {
  const lx = x - oval.x, lz = z - oval.z, R = oval.R, bend = Math.PI * R;
  let s, out;
  if (lx > 25) { out = Math.hypot(lx - 25, lz) - R; s = 50 + (Math.atan2(-lz, lx - 25) + Math.PI / 2) * R; }
  else if (lx < -25) { out = Math.hypot(lx + 25, lz) - R; s = 100 + bend + (Math.atan2(lz, -(lx + 25)) + Math.PI / 2) * R; }
  else if (lz > 0) { out = lz - R; s = lx + 25; }
  else { out = -lz - R; s = 50 + bend + (25 - lx); }
  return out > -1.2 && out < 6 * oval.lane + 1.2 ? { s: s % LAP, out } : null;
}
// The place on the track that is `s` metres round, in a given lane: [x, z].
function trackPoint(s, lane) {
  const R = oval.R, r = R + 0.6 + lane * oval.lane, bend = Math.PI * R;
  s = ((s % LAP) + LAP) % LAP;
  if (s < 50) return [oval.x - 25 + s, oval.z + r];
  if (s < 50 + bend) { const a = (s - 50) / R - Math.PI / 2; return [oval.x + 25 + Math.cos(a) * r, oval.z - Math.sin(a) * r]; }
  if (s < 100 + bend) return [oval.x + 25 - (s - 50 - bend), oval.z - r];
  const a = (s - 100 - bend) / R - Math.PI / 2;
  return [oval.x - 25 - Math.cos(a) * r, oval.z + Math.sin(a) * r];
}
const atCoach = () => !driving && !boating && !race && near(oval.coach.x, oval.coach.z, 2.6) && player.group.position.x > 2500;
function startRace() {
  const rivals = (npcs.cashiers || []).filter((one) => one.spot?.runner && !one.spot.footballer);
  if (rivals.length < 5) return;
  if (ill.leg) return toast('Coach Miller looks at your leg. "Yuh cyaan run wid a broken leg. See di doctor first."');
  gun.equipped = false;
  knifeOut = false;
  fadeEl.style.opacity = 1;
  (testView.has('race') ? (go) => go() : (go) => setTimeout(go, 900))(() => { // (straight away when testing)
    const [x, z] = trackPoint(0, 0);
    player.group.position.set(x, 0.72, z);
    player.group.rotation.y = Math.PI / 2;
    cam.yaw = -Math.PI / 2;
    race = { phase: 'ready', timer: 4, time: 0, metres: 0, last: 0, off: 0, rivals: rivals.map((body, i) => ({ body, lane: i + 1, metres: 0, speed: 0, top: body.spot.pace * (0.97 + Math.random() * 0.06), done: 0 })) };
    fadeEl.style.opacity = 0;
    toast('THE OLYMPIC 200 METRES. One lap. Hold Shift to sprint when the gun goes. Stay on the track!');
  });
}
function finishRace(place) {
  const names = ['GOLD', 'SILVER', 'BRONZE'], prize = [training.gold ? 30000 : 150000, 60000, 30000][place - 1] || 0;
  if (prize) { jmoney += prize; showMoney(); sfx('levelup'); }
  if (place === 1) training.gold = true;
  persist();
  toast(place === 1 ? `GOLD! You are the Olympic champion in ${race.time.toFixed(2)} seconds! The whole island goes wild. Prize: ${jd(prize)}.`
    : place <= 3 ? `${names[place - 1]}! You finish ${place === 2 ? 'second' : 'third'} in ${race.time.toFixed(2)} seconds. Prize: ${jd(prize)}. Run more laps and come back for the gold.`
    : place ? `You finish ${place}th of six in ${race.time.toFixed(2)} seconds. No medal. Every lap of training makes you 1% faster: keep running.`
    : 'DISQUALIFIED: you left the track.');
  for (const rival of race.rivals) { rival.body.running = false; rival.body.group.position.copy(rival.body.home); rival.body.group.rotation.y = 0; }
  race = null;
}
let raceHold = false;
function updateTrack(dt) {
  player.fit = 1 + 0.01 * Math.min(MOST_LAPS, training.laps); // what all that running has done for him
  const here = player.group.position, onIsland = here.x > 2500, spot = onIsland && !driving && !boating ? trackSpot(here.x, here.z) : null;
  if (testView.has('laps') && !updateTrack.set) { updateTrack.set = true; training.laps = Number(testView.get('laps')); }
  if (testView.has('race') && !updateTrack.raced && !race && player.bones && (npcs.cashiers || []).some((one) => one.spot?.runner)) { updateTrack.raced = true; startRace(); }
  if (testView.has('autorun') && player.bones && (!race || race.phase === 'run')) { // ?autorun carries him round the track at his sprinting speed
    updateTrack.ran = (updateTrack.ran || 0) + 6.5 * player.fit * dt;
    const [ax, az] = trackPoint(updateTrack.ran, 0);
    here.set(ax, 0.72, az);
  }
  const spotNow = onIsland && !driving && !boating ? trackSpot(here.x, here.z) : null;
  raceHold = false;
  if (race) {
    trackEl.style.display = 'block';
    if (race.phase === 'ready') { // on your marks...
      race.timer -= dt;
      raceHold = true;
      race.rivals.forEach((rival) => { const [x, z] = trackPoint(0, rival.lane); rival.body.group.position.set(x, 0.72, z); rival.body.group.rotation.y = Math.PI / 2; rival.body.running = false; });
      trackEl.textContent = race.timer > 3 ? 'ON YOUR MARKS' : race.timer > 0.6 ? `${Math.ceil(race.timer - 0.6)}` : 'SET...';
      if (race.timer <= 0) { race.phase = 'run'; sfx('shot'); race.last = 0; }
      return;
    }
    race.time += dt;
    // The others run their lanes.
    for (const rival of race.rivals) {
      if (rival.done) continue;
      rival.speed = Math.min(rival.top, rival.speed + 5 * dt);
      rival.metres += rival.speed * dt;
      const [x, z] = trackPoint(rival.metres, rival.lane), [nx, nz] = trackPoint(rival.metres + 1, rival.lane);
      rival.body.group.position.set(x, 0.72, z);
      rival.body.group.rotation.y = Math.atan2(nx - x, nz - z);
      rival.body.running = true;
      if (rival.metres >= LAP) { rival.done = race.time; rival.body.running = false; }
    }
    // And he runs his.
    if (spotNow) {
      let step = spotNow.s - race.last;
      if (step > LAP / 2) step -= LAP; else if (step < -LAP / 2) step += LAP;
      race.metres += step;
      race.last = spotNow.s;
      race.off = 0;
    } else if ((race.off += dt) > 2.5) return finishRace(0);
    const ahead = race.rivals.filter((rival) => rival.done || rival.metres > race.metres).length;
    trackEl.textContent = `OLYMPIC 200 m · ${Math.max(0, Math.round(LAP - race.metres))} m to go · you are ${['1st', '2nd', '3rd', '4th', '5th', '6th'][ahead]}`;
    if (race.metres >= LAP) finishRace(1 + race.rivals.filter((rival) => rival.done).length);
    else if (race.time > 90) finishRace(6);
    return;
  }
  // Training: every full lap round, in the right direction, is one per cent more speed.
  if (spotNow) {
    if (lastSpot !== null) {
      let step = spotNow.s - lastSpot;
      if (step > LAP / 2) step -= LAP; else if (step < -LAP / 2) step += LAP;
      lapMetres = Math.max(0, lapMetres + step);
    }
    lastSpot = spotNow.s;
    if (lapMetres >= LAP) {
      lapMetres -= LAP;
      if (training.laps < MOST_LAPS) {
        training.laps++;
        sfx('levelup');
        persist();
        toast(`Lap ${training.laps}! You are now ${training.laps}% faster than when you started.${training.laps === 15 ? ' Coach Miller is watching you.' : ''}`);
      } else toast('Another lap. You are as fast as a person can get.');
    }
  } else lastSpot = null;
  const nearTrack = onIsland && Math.hypot(here.x - oval.x, here.z - oval.z) < 60;
  trackEl.style.display = nearTrack ? 'block' : 'none';
  if (nearTrack) trackEl.textContent = `Laps run: ${training.laps} · speed +${Math.min(MOST_LAPS, training.laps)}%${spotNow ? ` · this lap ${Math.round(lapMetres)} of 200 m` : ''}${training.gold ? ' · OLYMPIC CHAMPION' : ''}`;
  if (atCoach() && !chatOpen) { usePrompt.textContent = 'Press E to enter the Olympic 200 metres'; usePrompt.style.display = 'block'; }
}

// --- Muggers -------------------------------------------------------------------------------------------------
// After dark, every so often, somebody in the street pulls a knife: "Your money or your life." Hand
// over everything in his pockets (E) and they run off. Refuse, run, or take too long, and they stab,
// and keep stabbing. He can fight back. Money in the bank is safe, which is what the bank is for.
let mug = null, mugWait = 50;
const mugEl = overlay('display:none;left:50%;top:26%;transform:translateX(-50%);font-weight:bold;font-size:22px;color:#fff3e0;background:rgba(120,20,15,0.9);padding:12px 22px;border-radius:10px;text-align:center');
function endMug(walkOff = true) {
  if (!mug) return;
  armNpc(mug.npc, false);
  mug.npc.mugger = false;
  if (walkOff) dismissNpc(mug.npc);
  mugEl.style.display = 'none';
  mug = null;
  mugWait = 70 + Math.random() * 80;
}
function payMugger() {
  if (testView.has('mug')) console.log(`TEST pay: cash ${money} J$ ${jmoney} at ${gameTime.toFixed(1)}`);
  const took = [];
  if (money > 0) took.push(gs(money));
  if (jmoney > 0) took.push(jd(jmoney));
  speak(mug.npc, took.length ? 'Smart. Now forget my face.' : 'Nothing?! You are not worth the trouble.', 4);
  toast(took.length ? `You hand over ${took.join(' and ')}. The mugger runs off into the dark.${bank ? ' Your money in the bank is safe.' : ' (Money in the bank cannot be taken.)'}` : 'You turn out your empty pockets. The mugger spits and walks away.');
  money = 0;
  jmoney = 0;
  sfx('error');
  showMoney(); persist();
  endMug();
}
function updateMug(dt) {
  const here = player.group.position, free = !driving && !boating && !trip && !race && jailed <= 0 && !downed && !arresting && ceilingAt(here) === Infinity && waterDepthAt(here) <= 0;
  if (!mug) {
    if (!free || !(isNight() || testView.has('mug')) || storm > 0.3) return;
    mugWait -= dt;
    if (mugWait > 0 && !(testView.has('mug') && !updateMug.tested)) return;
    const npc = pickMugger(npcs, here);
    if (!npc) { mugWait = 6; return; }
    updateMug.tested = true;
    mug = { npc, phase: 'come', timer: 0 };
    npc.state = 'mug';
    npc.mugger = true;
    npc.stabber = true; // (from now on, whatever happens to them is their own doing)
    armNpc(npc, true);
    return;
  }
  const npc = mug.npc, distance = Math.hypot(npc.group.position.x - here.x, npc.group.position.z - here.z);
  if (npc.state === 'dead' || npc.away) { if (npc.state === 'dead') toast('The mugger goes down. The knife skitters across the ground.'); return endMug(false); }
  if (!free && mug.phase !== 'attack') return endMug();          // he got indoors, or into a car: they slink off
  mug.timer += dt;
  if (mug.phase === 'come') {
    if (distance < 2.4) { mug.phase = 'demand'; mug.timer = 0; sfx('megaphone'); speak(npc, 'YOUR MONEY. ALL OF IT. NOW!', 6); }
    else if (mug.timer > 20) endMug();
  } else if (mug.phase === 'demand') {
    const left = Math.max(0, 7 - mug.timer);
    mugEl.style.display = 'block';
    mugEl.innerHTML = `"YOUR MONEY OR YOUR LIFE!"<div style="font-size:16px;font-weight:normal;margin-top:5px">Press <b>E</b> to hand over the cash on you · or fight · ${left.toFixed(0)} seconds</div>`;
    if (left <= 0 || distance > 5 || npc.state !== 'mug' || testView.get('mug') === 'refuse') { // too slow, or he ran, or he hit them
      mug.phase = 'attack';
      mug.timer = 0;
      mugEl.style.display = 'none';
      speak(npc, 'Wrong answer.', 3);
      if (npc.state === 'mug') provokeNpc(npc);
    } else if (testView.get('mug') === 'pay') payMugger();
  } else {
    // They come at him with the knife, again and again, until one of them is down or he gets clear away.
    if (npc.state === 'idle' || npc.state === 'walk') provokeNpc(npc);
    if (distance > 45 || mug.timer > 40) endMug();
  }
}

// --- The Irie Beach Bar on Jamaica: a round for everybody ------------------------------------------
const ROUND_PRICE = 1200; // Jamaican dollars
const atIrieBar = () => !driving && !boating && !trip && near(airport.barSpot.x, airport.barSpot.z, 2.6);
function buyRound() {
  if (jmoney < ROUND_PRICE) return sfx('error'), toast(`A round is ${jd(ROUND_PRICE)}, and you have ${jd(jmoney)}. Winston only takes Jamaican dollars: the cash machine by the airstrip changes money.`);
  if (drinking > 0) return;
  jmoney -= ROUND_PRICE;
  showMoney();
  sfx('buy');
  const cheers = ['Cheers, mon!', 'Respect, bredda!', 'Big up yuhself!', 'Nuff respect!'];
  (npcs.cashiers || []).filter((one) => one.spot?.drinker).forEach((one, i) => { // they raise their bottles and drink with him
    one.sip = 2.4;
    one.friendly = true;
    setTimeout(() => speak(one, cheers[i % cheers.length], 4), 300 + i * 500);
  });
  bag.beer++;
  drink(); // and so does he
  toast('Winston lines up cold island lagers. Everybody drinks with you. (They like you now: try asking one to be your friend.)');
}

// --- Radios on the beaches: one under an umbrella at Palm Beach, one on the Irie Beach Bar ---
createRadios(scene, [
  { x: seaParts.shoreX - 10.4, y: 0.15, z: 29.3, facing: 1.9, station: 0 },
  { x: MIRAGE.x, y: 0.15, z: MIRAGE.z, station: 4, club: true }, // the big speaker in Mirage
  { x: airport.barSpot.x + 0.9, y: floorAt(new THREE.Vector3(airport.barSpot.x, 0, airport.barSpot.z)) + 1.1, z: airport.barSpot.z - 1.6, facing: 0, station: 1 },
]);

// --- The phone, and friends ---------------------------------------------------------------------------
// Somebody is only a friend if you asked them (press T, and say something like "be my friend") and
// they said yes. Friends go in the phone. Press P to take it out, and a number to ring one.
const friends = (saved.friends || []).slice(0, 9);
let phoneOpen = false, phoneNote = '', call = null; // call: the friend on the line, and what has been said
const giftDay = {};
const phoneEl = overlay('display:none;right:26px;bottom:150px;width:250px;min-height:330px;box-sizing:border-box;background:#101216;border:3px solid #3a3f48;border-radius:26px;padding:16px 14px;color:#e6e8ea;font-size:14px;z-index:6;box-shadow:0 6px 20px rgba(0,0,0,0.6)');
function addFriend(name) {
  if (!name || friends.includes(name)) return;
  if (friends.length >= 9) return toast('Your phone is full: nine friends is plenty.');
  friends.push(name);
  sfx('levelup');
  persist();
  toast(`${name} is now your friend. Press P for your phone to call them.`);
}
function drawPhone() {
  const list = friends.length
    ? friends.map((name, i) => `<div style="display:flex;gap:10px;padding:6px 4px;border-top:1px solid #2a2e36"><b style="width:18px;color:#5fc8f0">${i + 1}</b><span style="flex:1">${name}</span><span style="opacity:0.6">call</span></div>`).join('')
    : '<div style="opacity:0.75;padding:10px 4px">No friends yet.<br><br>Face somebody, press <b>T</b> and ask: <i>"will you be my friend?"</i><br><br>They only go in here if they say yes.</div>';
  phoneEl.innerHTML = `<div style="text-align:center;font-size:11px;opacity:0.6">Day ${day} · ${String(Math.floor(hourNow)).padStart(2, '0')}:${String(Math.floor(hourNow % 1 * 60)).padStart(2, '0')} · Bank G$ ${bank.toLocaleString('en-US')}</div>
    ${weatherLine()}
    <div style="display:flex;gap:6px;margin-top:8px">
      <div style="flex:1;padding:6px 4px;border-radius:9px;background:#7a1a12;text-align:center;font-size:12px"><b style="font-size:14px">A</b> · Ambulance</div>
      <div style="flex:1;padding:6px 4px;border-radius:9px;background:#1c3f8a;text-align:center;font-size:12px"><b style="font-size:14px">C</b> · Police</div>
      <div style="flex:1;padding:6px 4px;border-radius:9px;background:#b58a12;text-align:center;font-size:12px"><b style="font-size:14px">Y</b> · Taxi</div>
      <div style="flex:1;padding:6px 4px;border-radius:9px;background:#1a7a4a;text-align:center;font-size:12px"><b style="font-size:14px">R</b> · Rent</div>
    </div>
    <div style="font-size:18px;font-weight:bold;margin:8px 0 6px">Friends</div>${list}
    <div style="min-height:70px;margin-top:10px;padding:8px;background:#1b1f27;border-radius:10px;color:#ffe9a0">${phoneNote}</div>
    <div style="margin-top:8px;font-size:11px;opacity:0.6;text-align:center">${call?.report ? '<b style="color:#8fe08f">1 wanted · 2 arrested</b> · H to hang up · ' : call ? '<b style="color:#8fe08f">T to talk back</b> · H to hang up · ' : friends.length ? 'Press a number to call · ' : ''}P to put it away</div>`;
}
function setPhone(open) {
  if (open && ((driving && truck.plane) || trip || jailed > 0 || chatOpen)) return;
  phoneOpen = open;
  phoneEl.style.display = open ? 'block' : 'none';
  call = null;
  taxiMenu = null;
  rentMenu = null;
  if (open) { phoneNote = ''; sfx('click'); drawPhone(); }
}
const PHONE_LINES = ['Hey! Good to hear from you.', 'I am at the beach. Come down some time.', 'Did you hear? Somebody cracked the vault at Gator Bank.', 'Stay away from the Sharks. Bad news.',
  'Iron Vic is still unbeaten at the Fight Club, you know.', 'The fishing off the pier is good today.', 'Check the flag before you swim. I mean it.', 'You should fly out to Jamaica some time.',
  'I am stuck at work. Call me later?', 'Lucky Palm took all my money again.', 'What are you up to? Nothing illegal, I hope.', 'Fix-It Garage did my car for ten bucks a dent. Bargain.'];
// What a friend says back down the phone.
const clean = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const heard = (text, words) => words.some((word) => new RegExp('(^|[^a-z])' + word).test(text));
const any = (list) => list[Math.floor(Math.random() * list.length)];
function friendReply(name, said) {
  const text = said.toLowerCase();
  if (heard(text, ['stupid', 'idiot', 'ugly', 'hate you', 'shut up', 'dumb', 'loser', 'moron', 'fool', 'clown'])) return { text: any(['Wow. Call me back when you are in a better mood.', 'That is how you talk to a friend? Bye.']), end: true };
  if (heard(text, ['bye', 'goodbye', 'see you', 'see ya', 'later', 'gotta go', 'got to go'])) return { text: any(['Later! Stay out of trouble.', 'Bye! Call any time.', 'See you around.']), end: true };
  if (heard(text, ['money', 'broke', 'lend', 'cash', 'loan', 'bucks', 'poor'])) {
    if (giftDay[name] === day) return { text: 'I already helped you out today! Try the cash machine, your wages might be in.' };
    giftDay[name] = day;
    return { text: 'Say no more. I am sending you G$ 20. Pay me back some day.', gift: 20 };
  }
  if (heard(text, ['hi', 'hello', 'hey', 'yo', 'sup', 'whats up', "what's up", 'wagwan'])) return { text: any(['Hey you! What is going on?', 'Yo! Good to hear your voice.', 'Hey! I was just thinking about you.']) };
  if (heard(text, ['how are you', 'how r u', 'you ok', 'you good', 'hows it going', "how's it going"])) return { text: any(['All good here. You?', 'Cannot complain. The sun is out.', 'Tired, but alive. And you?']) };
  if (heard(text, ['good', 'fine', 'great', 'ok', 'okay', 'not bad'])) return { text: any(['Glad to hear it.', 'Good, good.', 'That is what I like to hear.']) };
  if (heard(text, ['where are you', 'where r u', 'where you at'])) return { text: any(['At home, feet up.', 'Down at the beach.', 'At work. Do not tell the boss I am on the phone.']) };
  if (heard(text, ['what are you doing', 'what you doing', 'wyd', 'up to'])) return { text: any(['Nothing much. Watching the boats.', 'Cooking. Badly.', 'Just got back from a run.']) };
  if (heard(text, ['weather', 'storm', 'hurricane', 'rain', 'wind'])) return { text: storm > 0.2 ? 'It is wild out there! Stay indoors until it blows over.' : 'Check the top of your phone, it warns you before a hurricane comes.' };
  if (heard(text, ['jail', 'prison', 'police', 'cop', 'arrest', 'wanted'])) return { text: any(['Again?! Pay the bail and keep your head down.', 'Stay away from the police. They shoot if you run.']) };
  if (heard(text, ['job', 'work', 'earn'])) return { text: any(['Fish off the pier and sell the catch. Honest money.', 'Your wages come in at the cash machine. Go check.', 'They take bets at the Fight Club, if you can throw a punch.']) };
  if (heard(text, ['sick', 'ill', 'hurt', 'fever', 'doctor', 'bitten', 'bite'])) return { text: 'Get to a doctor! There is a clinic at the end of Main Street in Kingston.' };
  if (heard(text, ['jamaica', 'cuba', 'island', 'miami', 'fly', 'plane', 'boat'])) return { text: any(['Take a speed boat round Jamaica, it is the best way to see it.', 'Cuba has those lovely old cars. Go have a look.', 'Buy a ticket at the airport and just go.']) };
  if (heard(text, ['meet', 'come over', 'hang out', 'beer', 'drink', 'party'])) return { text: any(['I am in! First round is on you.', 'Not tonight, but soon. Promise.', 'Irie Beach Bar on Jamaica. Best spot there is.']) };
  if (heard(text, ['thank', 'thx', 'cheers'])) return { text: any(['Any time.', 'That is what friends are for.']) };
  if (heard(text, ['love you', 'miss you', 'best friend'])) return { text: any(['Aww. You too, you big softie.', 'Best friends. Always.']) };
  if (heard(text, ['sorry', 'my bad'])) return { text: 'Forget about it. We are good.' };
  if (heard(text, ['your name', 'who is this', 'who are you'])) return { text: 'It is ' + name + '! You called me, remember?' };
  if (heard(text, ['haha', 'lol', 'funny', 'joke'])) return { text: any(['Ha! You crack me up.', 'Hahaha. Stop it.']) };
  if (text.includes('?')) return { text: any(['Good question. No idea.', 'Hmm. I would have to think about that.', 'Why are you asking me? Ha.', 'Maybe. Who knows.']) };
  return { text: any(['Ha, yeah.', 'Tell me about it.', 'Really? Go on.', 'Mm-hm.', 'No way.', 'I hear you.']) };
}
function showCall() {
  phoneNote = `<div style="font-size:11px;color:#8fe08f;margin-bottom:4px">On the phone with ${call.name}</div>` + call.lines.slice(-4).map(([who, line]) => `<div style="margin:3px 0;${who ? '' : 'color:#bfe3ff;text-align:right'}"><b>${who || 'You'}:</b> ${clean(line)}</div>`).join('');
  drawPhone();
}
function hangUp(note) {
  call = null;
  phoneNote = note;
  if (phoneOpen) drawPhone();
}
function phoneSay(text, atOnce) {
  if (!text || !call || !phoneOpen) return;
  const line = call;
  line.lines.push([null, text]);
  showCall();
  const answer = () => { // they take a moment, then answer
    if (call !== line || !phoneOpen) return;
    if (line.emergency === 'ambulance') { // he has told them where he is
      line.lines.push(['Ambulance', `Got it: "${text}". Stay exactly where you are. An ambulance is on its way.`]);
      rescue = { time: 0, came: false };
      showCall();
      setTimeout(() => { if (call === line) hangUp('The ambulance is coming. Stay where you are.'); }, 2500);
      return;
    }
    const reply = friendReply(line.name, text);
    line.lines.push([line.name, reply.text]);
    if (reply.gift) { money += reply.gift; showMoney(); sfx('coin'); persist(); }
    showCall();
    if (reply.end) setTimeout(() => { if (call === line) hangUp(`${line.name} hung up.`); }, 2500);
  };
  if (atOnce) answer(); else setTimeout(answer, 1000);
}
function phoneKey(code) {
  if (call && code === 'KeyT') { // talk back: type it
    chatOpen = true; phoneTalk = true; chatWith = null;
    keys.clear();
    chatBox.value = '';
    chatBox.style.display = 'block';
    setTimeout(() => chatBox.focus(), 0); // (after this key press, so the T does not land in the box)
    return;
  }
  if (call && code === 'KeyH') { sfx('click'); return hangUp('Call ended.'); }
  if (call?.report) { if (code === 'Digit1' || code === 'Digit2') policeChoice(code === 'Digit1' ? 'wanted' : 'arrest'); return; }
  if (taxiMenu) { const pick = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(code); if (pick >= 0 && taxiMenu[pick]) orderTaxi(taxiMenu[pick]); else if (code === 'KeyH' || code === 'KeyY') { taxiMenu = null; phoneNote = ''; drawPhone(); } return; }
  if (rentMenu) { const pick = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'].indexOf(code); if (pick >= 0 && rentMenu === 'mine') { if (pick === 0) endRental(); } else if (pick >= 0 && rentMenu[pick]) rentIt(rentMenu[pick]); else if (code === 'KeyH' || code === 'KeyR') { rentMenu = null; phoneNote = ''; drawPhone(); } return; }
  if (!call && code === 'KeyR') return rentApp();
  if (!call && code === 'KeyY') return taxiApp();
  if (!call && code === 'KeyA') return callAmbulance();
  if (!call && code === 'KeyC') return callPolice();
  const name = friends[['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(code)];
  if (!name) return;
  call = null;
  sfx('megaphone');
  phoneNote = `Calling ${name}…`;
  drawPhone();
  setTimeout(() => {
    if (!phoneOpen || call) return;
    if (Math.random() < 0.12) { phoneNote = `${name} does not pick up.`; return drawPhone(); }
    call = { name, lines: [] }; // they picked up: now you can talk back
    if (giftDay[name] !== day && Math.random() < 0.3) { // a real friend helps out, once a day at most
      giftDay[name] = day;
      money += 20;
      showMoney(); persist();
      sfx('coin');
      call.lines.push([name, 'You sound broke. I am sending you G$ 20. Do not spend it all at the casino.']);
    } else call.lines.push([name, PHONE_LINES[Math.floor(Math.random() * PHONE_LINES.length)]]);
    showCall();
  }, 1500);
}

// --- Cars that arrive ------------------------------------------------------------------------------------------
// The ambulance, the patrol car and a taxi are never just there: each one comes down the road, slows, and pulls
// up where it is wanted; and afterwards it pulls away and drives off out of sight.
const arrivals = [];
// Where a car should pull up for somebody standing at `here`, and which way it will be facing.
function kerbSpot(here, facing, off = 4) {
  const inMiami = here.x > 150 && here.x < 915 && here.z > -9.5 && here.z < 0.5; // on the main street: it comes along the road
  const heading = inMiami ? Math.PI / 2 : facing, side = heading + Math.PI / 2;
  const at = new THREE.Vector3(here.x + Math.sin(side) * off, 0, here.z + Math.cos(side) * off);
  if (inMiami) at.set(here.x + 2.5, 0, THREE.MathUtils.clamp(here.z + (here.z > -4.5 ? -2.6 : 2.6), -6.8, -2.2));
  at.y = Math.max(0, floorAt(at)) + 0.03;
  return { at, heading };
}
function driveIn(group, to, heading, onArrive, from = 55) {
  for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].group === group) arrivals.splice(i, 1);
  group.position.set(to.x - Math.sin(heading) * from, to.y, to.z - Math.cos(heading) * from);
  group.rotation.y = heading;
  group.visible = true;
  group.userData.leaving = false;
  arrivals.push({ group, to: to.clone(), heading, left: from, onArrive, speed: 15 });
}
function stopArrival(group) {
  for (let i = arrivals.length - 1; i >= 0; i--) if (arrivals[i].group === group) arrivals.splice(i, 1);
  group.userData.leaving = false;
}
function driveOff(group, onGone) {
  if (!group.visible || group.userData.leaving) return;
  stopArrival(group);
  group.userData.leaving = true;
  const at = group.position, onStreet = at.x > 140 && at.x < 940 && at.z > -10 && at.z < 1;
  // On Miami's main street it goes off along the road, and always away from the beach end if it is near it.
  const heading = onStreet ? (at.x > 780 || Math.sin(group.rotation.y) < 0 ? -Math.PI / 2 : Math.PI / 2) : group.rotation.y;
  arrivals.push({ group, heading, left: -1, gone: 0, speed: 0, onGone });
}
function updateArrivals(dt) {
  for (let i = arrivals.length - 1; i >= 0; i--) {
    const one = arrivals[i], spot = one.group.position;
    if (one.left >= 0) { // coming: fast at first, braking over the last few metres
      one.speed = Math.min(15, Math.max(1.2, one.left * 1.6));
      const step = Math.min(one.left, one.speed * dt);
      one.left -= step;
      spot.x += Math.sin(one.heading) * step; spot.z += Math.cos(one.heading) * step;
      spot.y = Math.max(0, floorAt(spot)) + 0.03;
      if (one.left <= 0.01) { spot.copy(one.to); arrivals.splice(i, 1); one.onArrive?.(); }
    } else {             // going: pulls away, and is gone once it is well down the road
      one.speed = Math.min(16, one.speed + 7 * dt);
      one.gone += one.speed * dt;
      let turn = one.heading - one.group.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      one.group.rotation.y += THREE.MathUtils.clamp(turn, -1.8 * dt, 1.8 * dt);                     // (it swings round to the way it is going)
      const wasX = spot.x, wasZ = spot.z;
      spot.x += Math.sin(one.group.rotation.y) * one.speed * dt; spot.z += Math.cos(one.group.rotation.y) * one.speed * dt;
      if (waterDepthAt(spot) > 0 || (spot.x > 928 && spot.x < 2300)) { spot.x = wasX; spot.z = wasZ; one.heading += Math.PI; one.speed = 2; } // never onto the beach or into the sea: it turns round
      spot.y = Math.max(0, floorAt(spot)) + 0.03;
      // It is only taken away once it is a long way off, or well away and out of his sight: never while he is watching it.
      const away = Math.hypot(spot.x - camera.position.x, spot.z - camera.position.z), ahead = (spot.x - camera.position.x) * aimDir.x + (spot.z - camera.position.z) * aimDir.z;
      if (away > 190 || (away > 70 && ahead < 0) || one.gone > 700) { one.group.visible = false; one.group.userData.leaving = false; arrivals.splice(i, 1); one.onGone?.(); }
    }
  }
}

// --- The taxi app -----------------------------------------------------------------------------------------------
// Y on the phone. Pick where you want to go; a taxi drives up; walk to it and it takes you there for a fare.
const cabCar = buildCar(renderer, 'taxi', 0xf2c21e);
cabCar.group.visible = false;
scene.add(cabCar.group);
let taxiMenu = null, cab = null;
const TAXI_STOPS = [
  { land: 'main', name: 'Palm Ave (your old house)', x: 10, z: -8.6, car: [7, -6.3, Math.PI / 2] },
  { land: 'main', name: 'West end of Miami', x: 250, z: -8.6, car: [247, -6.3, Math.PI / 2] },
  { land: 'main', name: 'Miami Airport', x: 418, z: 80, car: [414.5, 78, 0] },
  { land: 'main', name: "Snappy's Burgers", x: 633, z: -59.5, car: [625.6, -52, Math.PI] },
  { land: 'main', name: 'Hospital', x: 504, z: 0.6, car: [507, -2.4, -Math.PI / 2] },
  { land: 'main', name: 'Lucky Palm Casino', x: 556, z: 0.6, car: [559, -2.4, -Math.PI / 2] },
  { land: 'main', name: 'Brew St (garage, barber, police)', x: 630, z: -8.6, car: [633, -6.3, Math.PI / 2] },
  { land: 'main', name: 'Mirage nightclub', x: 806, z: -8.6, car: [803, -6.3, Math.PI / 2] },
  { land: 'main', name: 'The beach', x: 915, z: -8.6, car: [912, -6.3, Math.PI / 2] },
  { land: 'jamaica', name: 'Kingston, Main Street', x: 3123, z: -53, car: [3120, -56, Math.PI / 2] },
  { land: 'jamaica', name: 'The airstrip houses', x: 2850, z: -90, car: [2847, -92.6, Math.PI / 2] },
  { land: 'jamaica', name: 'West end (beach bar and your hut)', x: 2708, z: -90, car: [2711, -92.6, -Math.PI / 2] },
  { land: 'cuba', name: 'La Habana, the plaza', x: 2676, z: -915.5, car: [2673, -918.5, Math.PI / 2] },
  { land: 'cuba', name: 'Cuba airstrip', x: 2753.5, z: -872, car: [2751, -875, 0] },
];
const landHere = () => (player.group.position.x < 1500 ? 'main' : player.group.position.z < -500 ? 'cuba' : player.group.position.z > 450 && player.group.position.x < 2450 ? 'bahamas' : 'jamaica');
const taxiFare = (stop) => 5 + Math.round(Math.hypot(stop.x - player.group.position.x, stop.z - player.group.position.z) / 40);
function taxiApp() {
  sfx('click');
  if (cab) { phoneNote = '<b>Taxi:</b> "Your cab is already on its way."'; return drawPhone(); }
  if (wanted > 0) { phoneNote = '<b>Taxi:</b> "Police are all over you, pal. Call back when they are not."'; return drawPhone(); }
  if (driving || boating || trip) { phoneNote = '<b>Taxi:</b> "You are already in something. Get out first."'; return drawPhone(); }
  if (landHere() === 'bahamas') { phoneNote = '<b>Taxi:</b> "The Bahamas? No roads out there, pal. Walk, swim or take a jet ski."'; return drawPhone(); }
  taxiMenu = TAXI_STOPS.filter((stop) => stop.land === landHere()); // (every stop, always in the same order with the same numbers)
  phoneNote = '<div style="font-size:11px;color:#ffd75a;margin-bottom:4px">GATOR CABS · where to?</div>' + taxiMenu.map((stop, i) => `<div style="display:flex;gap:8px;margin:2px 0"><b style="color:#5fc8f0">${i + 1}</b><span style="flex:1">${stop.name}</span><span>G$ ${taxiFare(stop)}</span></div>`).join('') + '<div style="font-size:11px;opacity:0.7;margin-top:4px">Press a number · H to cancel</div>';
  drawPhone();
}
function orderTaxi(stop) {
  const fare = taxiFare(stop);
  taxiMenu = null;
  if (money + bank < fare) { sfx('error'); phoneNote = `<b>Taxi:</b> "That is G$ ${fare}, and you have not got it."`; return drawPhone(); }
  const here = player.group.position, spot = kerbSpot(here, player.group.rotation.y, 3.4);
  if (npcs.makeSitter && !cabCar.people?.length) seatPeople(cabCar, 1, [], () => npcs.makeSitter(4));
  cab = { phase: 'coming', stop, fare, wait: 0 };
  driveIn(cabCar.group, spot.at, spot.heading, () => { if (cab) { cab.phase = 'waiting'; sfx('horn'); toast('Your taxi is here. Walk up to it and you will get in.'); } });
  phoneNote = `<b>Taxi:</b> "${stop.name}, G$ ${fare}. A cab is on its way: stay where you are."`;
  drawPhone();
}
// The roads a taxi keeps to: Miami's main street (with the lane up to the airport), Jamaica's road, and Cuba's.
const TAXI_ROADS = {
  main: [[-300, -4.5], [932, -4.5]],
  jamaica: [[3234, -55], [2940, -55], [2940, -92], [2702, -92]],
  cuba: [[2601, -918], [2751, -918], [2751, -838]],
};
// The way from where the cab is to a stop: out to the road, along it (round its corners), and in to the kerb.
function taxiRoute(from, stop) {
  const line = TAXI_ROADS[stop.land], along = (x, z) => { // the nearest place on the road: [how far along it, x, z]
    let best = null, run = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], long = Math.hypot(bx - ax, bz - az), t = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (long * long), 0, 1);
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, off = Math.hypot(px - x, pz - z);
      if (!best || off < best.off) best = { off, s: run + t * long, x: px, z: pz };
      run += long;
    }
    return best;
  };
  const [cx, cz] = stop.car, airport = stop.land === 'main' && cz > 20, fromAirport = stop.land === 'main' && from.z > 20;
  const a = along(fromAirport ? 416 : from.x, fromAirport ? -4.5 : from.z), b = along(airport ? 416 : cx, airport ? -4.5 : cz), route = [];
  const lane = stop.land === 'main' ? (b.s > a.s ? -1.9 : 1.9) : 0; // (on the main street it keeps to its own side of the road)
  if (fromAirport) route.push([416, from.z]);
  route.push([a.x, a.z + lane]);
  let run = 0;
  const corners = [];
  for (let i = 0; i < line.length - 1; i++) { run += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); if (i < line.length - 2) corners.push([run, line[i + 1]]); }
  for (const [s, corner] of b.s > a.s ? corners : corners.slice().reverse()) if (s > Math.min(a.s, b.s) && s < Math.max(a.s, b.s)) route.push([corner[0], corner[1]]);
  route.push([b.x, b.z + lane]);
  if (airport) route.push([416, cz - 6]);
  route.push([cx, cz]);
  return route;
}
function updateTaxi(dt) {
  if (testView.get('taxi') === 'menu' && !updateTaxi.tried && player.bones) { updateTaxi.tried = true; setPhone(true); taxiApp(); } // ?taxi=menu just shows the list
  if (testView.has('taxi') && !updateTaxi.tried && player.bones) { updateTaxi.tried = true; taxiMenu = TAXI_STOPS.filter((stop) => stop.land === landHere()); orderTaxi(taxiMenu[Number(testView.get('taxi')) || 0]); } // ?taxi=6 orders one
  if (!cab) return;
  const here = player.group.position, far = Math.hypot(here.x - cabCar.group.position.x, here.z - cabCar.group.position.z);
  if (cab.phase === 'waiting') {
    cab.wait += dt;
    if (far < (testView.has('taxi') ? 6 : 3.2) && !driving && !boating && !downed && jailed <= 0) { // in he gets, and off it goes
      cab.phase = 'riding';
      cab.route = taxiRoute(cabCar.group.position, cab.stop);
      cab.speed = 0;
      cab.whole = Math.max(1, Math.hypot(cab.stop.x - here.x, cab.stop.z - here.z)); // (how far the whole ride is, for working out the fare if he gets out early)
      player.group.visible = false;
      gun.equipped = false;
      sfx('door');
      if (npcs.makeSitter) seatPeople(cabCar, 2, [undefined, { hat: 0x1f2a1a }], (n) => npcs.makeSitter(n ? 0 : 4, n ? { passenger: true, hat: 0x1f2a1a } : {})); // he is seen in the passenger seat
      toast(`"${cab.stop.name}? Right you are." The meter starts running.`);
    } else if (cab.wait > 45 || wanted > 0) { toast('The taxi gives up waiting and drives off.'); cab.phase = 'leaving'; driveOff(cabCar.group, () => { cab = null; }); }
  }
  if (cab.phase === 'riding') {
    // Along the roads to where he asked for: it speeds up on the straights, slows for the corners, and pulls up at the kerb.
    const car = cabCar.group, spot = car.position, [tx, tz] = cab.route[0], dx = tx - spot.x, dz = tz - spot.z, left = Math.hypot(dx, dz), last = cab.route.length === 1;
    let turn = Math.atan2(dx, dz) - car.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    car.rotation.y += THREE.MathUtils.clamp(turn, -2.4 * dt, 2.4 * dt);
    let want = Math.min(testView.has('taxi') ? 60 : 19, Math.abs(turn) > 0.5 ? 5 : 19, last ? 2 + left * 1.5 : 8 + left);
    if (cab.stop.land === 'main' && Math.abs(Math.cos(car.rotation.y)) < 0.5 && !testView.has('taxi')) { // on the main street the cab stops at red lights, and behind whatever is in front of it
      const way = Math.sin(car.rotation.y) > 0 ? 1 : -1;
      let room = stopAhead(spot.x + way * 2.3, way, cab.speed);
      for (const other of traffic) if (other.active && other.dir === way) { const along = (other.group.position.x - spot.x) * way; if (along > 0 && along - 6 < room) room = Math.max(0, along - 6); }
      want = Math.min(want, room * 1.3);
    }
    if (testView.has('leavecab') && (cab.rode = (cab.rode || 0) + dt) > 4) cab.stopping = true; // ?leavecab gets out after four seconds, for checking
    if (cab.stopping) want = 0;                                 // he has asked to be let out: it brakes to a stop
    cab.speed += THREE.MathUtils.clamp(want - cab.speed, -16 * dt, 7 * dt);
    if (cab.stopping && cab.speed < 0.4) { // stopped: out he gets on the kerb side, paying for as far as he came
      const gone = 1 - Math.min(1, Math.hypot(cab.stop.x - spot.x, cab.stop.z - spot.z) / cab.whole), fare = Math.max(2, Math.round(cab.fare * gone));
      if (money >= fare) money -= fare; else { bank = Math.max(0, bank - (fare - money)); money = 0; }
      const side = car.rotation.y + Math.PI / 2;
      { // onto the pavement if there is one beside the cab; otherwise whichever side is dry land
        const sides = [-1, 1].map((way) => { here.set(spot.x + Math.sin(side) * 2.3 * way, 0, spot.z + Math.cos(side) * 2.3 * way); return { way, wet: waterDepthAt(here) > 0.3, high: floorAt(here) }; }).sort((a, b) => (a.wet - b.wet) || (b.high - a.high));
        here.set(spot.x + Math.sin(side) * 2.3 * sides[0].way, 0, spot.z + Math.cos(side) * 2.3 * sides[0].way);
      }
      here.y = floorAt(here);
      player.group.visible = true;
      if (npcs.makeSitter) seatPeople(cabCar, 1, [], () => npcs.makeSitter(4));
      sfx('door'); sfx('coin');
      showMoney(); persist();
      toast(`You get out early. "That is G$ ${fare}." The taxi drives off.`);
      cab.phase = 'leaving';
      setTimeout(() => driveOff(cabCar.group, () => { cab = null; }), 900);
      return;
    }
    const step = Math.min(left, cab.speed * dt);
    spot.x += Math.sin(car.rotation.y) * step; spot.z += Math.cos(car.rotation.y) * step;
    spot.y = Math.max(0, floorAt(spot)) + 0.03;
    for (const wheel of cabCar.spinners || []) wheel.rotation.x += step / 0.33;
    here.set(spot.x, spot.y, spot.z);                     // (the camera goes with the cab)
    player.group.rotation.y = car.rotation.y;
    player.group.visible = false;
    if (left < (last ? 0.4 : 3)) cab.route.shift();
    if (!cab.route.length) {
      {
        const there = cab;
        const { stop, fare } = there, [, , heading] = stop.car;
        if (money >= fare) money -= fare; else { bank -= fare - money; money = 0; }
        cabCar.group.rotation.y = heading;
        if (npcs.makeSitter) seatPeople(cabCar, 1, [], () => npcs.makeSitter(4));
        here.set(stop.x, 0, stop.z);
        here.y = floorAt(here);
        player.group.visible = true;
        fadeEl.style.opacity = 0;
        sfx('door'); sfx('coin');
        showMoney(); persist();
        toast(`${stop.name}. "That is G$ ${fare}. Mind how you go."`);
        cab.phase = 'leaving';
        setTimeout(() => driveOff(cabCar.group, () => { cab = null; }), 900);
      }
    }
  }
}

// --- Electric scooters ---------------------------------------------------------------------------------------
// Standing about on Miami's pavements, free for anybody to ride. F to step on; W goes, with a quiet whirr.
function buildScooter(colour) {
  const group = new THREE.Group(), flat = (color, roughness = 0.5, metalness = 0.3) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  group.rotation.order = 'YXZ';
  const add = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.16, 0.045, 0.62), flat(0x1b1c1e, 0.8, 0), 0, 0.13, -0.05);                  // the deck
  add(new THREE.BoxGeometry(0.14, 0.02, 0.5), flat(colour), 0, 0.163, -0.05);                              // its coloured grip
  const spinners = [0.42, -0.42].map((z) => { const wheel = add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), flat(0x111112, 0.9, 0), 0, 0.1, z); wheel.rotation.z = Math.PI / 2; return wheel; });
  const stem = add(new THREE.CylinderGeometry(0.02, 0.022, 1.0, 8), flat(0xcfd2d6, 0.3, 0.8), 0, 0.6, 0.36);
  stem.rotation.x = -0.16;
  add(new THREE.BoxGeometry(0.46, 0.03, 0.03), flat(0x1b1c1e, 0.7, 0), 0, 1.09, 0.28);                     // handlebar
  add(new THREE.BoxGeometry(0.08, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: 0x6fe8ff }), 0, 1.03, 0.3); // the little screen
  add(new THREE.BoxGeometry(0.05, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 0.82, 0.37); // headlight
  add(new THREE.BoxGeometry(0.1, 0.02, 0.2), flat(colour), 0, 0.2, -0.42);                                 // the mudguard over the back wheel
  return { group, spinners, steerers: [] };
}
const addScooters = () => [[668, -10.2, 0x3fe0d8], [751, 1.3, 0xff8a1e], [562, -10.2, 0x8a4fff], [884, 1.3, 0x3fe05a], [300, 1.3, 0xffd21a], [14, -3.2, 0x3fa8ff]].forEach(([x, z, colour]) => {
  const scooter = Object.assign(buildScooter(colour), { name: 'electric scooter', heading: Math.PI / 2, speed: 0, steer: 0, engine: null, topSpeed: 11, reach: 2.2, bike: true, scooter: true, own: true });
  scooter.group.position.set(x, 0.1, z);
  scooter.group.position.y = Math.max(0, floorAt(scooter.group.position));
  scooter.group.rotation.y = Math.PI / 2;
  scene.add(scooter.group);
  vehicles.push(scooter);
});
function updateScooters() {
  // He is seen standing on whichever one he is riding.
  for (const one of vehicles) {
    if (!one.scooter && !one.board) continue;
    const riding = driving && truck === one;
    if (riding && !one.rider && npcs.makeStander) { one.rider = npcs.makeStander(0x1f2a1a); one.rider.position.set(0, one.board ? 0.11 : 0.17, one.board ? 0 : -0.08); if (one.board) one.rider.rotation.y = 1.25; one.group.add(one.rider); } // (on a board he stands side-on)
    if (!riding && one.rider) { one.group.remove(one.rider); one.rider = null; }
    if (riding && one.rider) player.group.visible = false; // (it is the figure on the scooter that is seen, not him as well)
  }
}

// --- Fort Gator, the army air base ------------------------------------------------------------------------------
// South of the city, down its own road from the main road (it turns off between the buildings near the west end of
// Miami). Inside the wire: barracks, headquarters, hangars, a runway, and two fighter jets and a scout plane that can
// be flown (F, like any other plane). It is a restricted area: walk in and you are warned; stay, and the army calls
// the police.
const army = createArmyBase(scene, renderer);
// Medical Unit 9, in the south-west corner of the base. The sergeant at the counter wants a number (it is in the small
// print of one of his own posters). Say it to him (T) and he lets you through the gate and down the stairs; say a
// wrong one and he hits the alarm.
const lab = createLab(scene, 212, -350);
let labOpen = false, labAsked = false;
// The lock on the cell downstairs. E opens it. That is a mistake.
const atCellLock = () => !driving && !boating && jailed <= 0 && !downed && player.group.position.y < 1.5 && !lab.loose() && Math.hypot(player.group.position.x - lab.lock.x, player.group.position.z - lab.lock.z) < 1.3;
function openCell() {
  sfx('click'); sfx('error');
  toast('The lock clicks. The glass slides back. It was waiting for that.');
  lab.release(() => { mauled = 1.9; maulTick = 0; playStrike('heavy'); knockDown(player, lab.lock); });
}
function labAnswer(who, text) {
  const digits = text.replace(/\D/g, '');
  if (digits === lab.code) {
    if (!labOpen) { labOpen = true; lab.open(); sfx('click'); toast('The gate at the head of the stairs swings open.'); }
    return speak(who, 'Welcome, Doc.', 4.5);
  }
  if (!digits) return speak(who, any(['I did not ask who you are. Identify yourself.', 'That means nothing to me. Identify yourself.', 'I am waiting.']), 4);
  speak(who, 'That is not right. Security! Intruder in the medical unit!', 4.5);
  sfx('megaphone');
  policeKnow(2);
  toast('Wrong. He hits the alarm, and the police are called.');
}
// Armed soldiers stand at a checkpoint half-way down the road, and at the gate. Come toward them and they shout
// at you to stop. Carry on past the checkpoint, or get inside the wire any other way, and they open fire, and the
// police are called. So you can get in, and fly off in a fighter if you are quick; but not without a fight.
let armyAlert = 0, armyWarned = -99, armyShot = 0;
// The way in without a fight: the soldiers ask for the code. Tell one of them (T) the word, and he waves you through:
// nobody shoots, and nobody rings the police, for as long as you stay out of trouble.
let armyPass = false;
function armyAnswer(who, text) {
  if (!/banana/i.test(text)) return speak(who, any(['That is not the code. Turn round.', 'Wrong. Go back the way you came.', 'Never heard of it. What is the code?']), 4);
  if (wanted > 0) return speak(who, 'Not with the police on your tail. Get out of here.', 4);
  armyPass = true;
  armyAlert = 0;
  speak(who, 'Welcome, Doc.', 4.5);
  sfx('click');
  toast('"Khorosho." The soldiers stand down. You can walk into the Russian base.');
}
function updateArmy(dt) {
  const here = player.group.position;
  if (Math.abs(here.x - 330) > 500 || Math.abs(here.z + 340) > 500) { armyAlert = 0; return; }
  army.update(dt);
  lab.update(dt, here);
  { // the sergeant looks up when somebody comes to his counter
    const atDesk = Math.abs(here.y - lab.desk.y) < 0.8 && near(lab.desk.x, lab.desk.z, 2.6);
    if (atDesk && !labAsked && !labOpen) { const sergeant = (npcs.cashiers || []).find((one) => one.spot?.labDesk && one.dead <= 0); if (sergeant) speak(sergeant, 'Identify yourself.', 4); }
    labAsked = atDesk;
  }
  const guards = (npcs.cashiers || []).filter((one) => one.spot?.rifle && one.dead <= 0);
  for (const guard of guards) if (guard.flash) guard.flash.visible = guard.flashFor > 0 && (guard.flashFor -= dt) > 0;
  if (jailed > 0 || downed || trip) { armyAlert = 0; return; }
  if (armyPass) { if (wanted > 0) armyPass = false; else { armyAlert = 0; return; } }                  // waved through (until he gets into trouble)
  const wary = character === 'comrade' ? 12 : 0;                                                       // (they stop the Comrade sooner, and shoot sooner)
  const onRoad = Math.abs(here.x - FORT.gateX) < 34 && here.z < -112 + wary && here.z > FORT.north, inside = here.x > FORT.west && here.x < FORT.east && here.z > FORT.south && here.z < FORT.north && here.y < 40;
  const past = inside || (onRoad && here.z < army.checkpointZ - 3 + wary);
  // Coming down the road: the warning.
  if (onRoad && !past && armyAlert <= 0 && gameTime - armyWarned > 4.5 && guards.length) {
    if (gameTime - armyWarned > 20) sfx('megaphone');
    armyWarned = gameTime;
    const nearest = guards.reduce((best, one) => (Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < Math.hypot(best.group.position.x - here.x, best.group.position.z - here.z) ? one : best));
    speak(nearest, any(character === 'comrade' ? ['STOY! You, in the fur hat! Deserter? Not one step closer. What is the code?', 'STOY! We know your face, tovarishch. Code. Now.', 'That is far enough, Comrade! Code, or turn round!'] : ['STOY! Army checkpoint. What is the code?', 'STOY! Halt! What is the code?', 'Nyet! That is far enough! What is the code?', 'STOY! Stop right there! Code, or turn round!']), 4);
  }
  // Past the checkpoint, or inside the wire: they shoot, and it is a crime.
  if (past && guards.length) {
    if (armyAlert <= 0) { policeKnow(3); sfx('megaphone'); toast(inside ? 'You are inside the Russian air base. The soldiers open fire, and the police are called.' : 'You have run the army checkpoint. The soldiers open fire, and the police are called.'); }
    armyAlert = 14;
  }
  if (armyAlert <= 0) return;
  armyAlert -= dt;
  for (const guard of guards) { // every soldier who can see him turns to face him
    const dx = here.x - guard.group.position.x, dz = here.z - guard.group.position.z;
    if (Math.hypot(dx, dz) < 90) guard.group.rotation.y = Math.atan2(dx, dz);
  }
  if (lab.inside(here)) return;                                                                   // (nobody shoots into the medical unit)
  if ((armyShot -= dt) > 0) return;
  const inRange = guards.filter((one) => Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 75);
  if (!inRange.length) { armyShot = 0.5; return; }
  armyShot = 0.45 + Math.random() * 0.6;
  const shooter = any(inRange), far = Math.hypot(shooter.group.position.x - here.x, shooter.group.position.z - here.z);
  shooter.flashFor = 0.07;
  sfx('shot');
  const cover = driving ? (truck.plane ? 0.25 : 0.45) : 0.8;                                       // harder to hit in a car, harder still in a plane on the move
  if (Math.random() < Math.max(0.08, 1.05 - far / 70) * cover) { hurtPlayer(driving ? 5 : 9); if (Math.random() < 0.3) speak(shooter, any(['Intruder! Open fire!', 'Stop him!', 'He is heading for the hangars!', 'Do not let him reach the planes!']), 2.5); }
}
// --- The skate park ---------------------------------------------------------------------------------------------
// On the plaza by the basketball court. Boards lie about: F steps onto one. W pushes off, A and D carve, Space
// drags a foot to stop. The half pipe is a real slope: roll in and gravity carries you down and up the far wall,
// where you hang for a moment and come back; push at the bottom to climb higher.
const skatePark = createSkatePark(scene, 887, 26);
const addBoards = () => skatePark.boards.forEach(([x, z, colour], n) => {
  const board = Object.assign(buildBoard(colour), { name: 'skateboard', heading: n * 1.3, speed: 0, steer: 0, engine: null, topSpeed: 9.5, reach: 1.7, bike: true, board: true, own: true, size: { hw: 0.12, hl: 0.35 } });
  board.group.position.set(x, skatePark.ground, z);
  board.group.rotation.y = board.heading;
  scene.add(board.group);
  vehicles.push(board);
});
function rideSlope(board, dt) {
  const at = board.group.position, fx = Math.sin(board.heading), fz = Math.cos(board.heading);
  const ahead = skatePark.height(at.x + fx * 0.4, at.z + fz * 0.4), behind = skatePark.height(at.x - fx * 0.4, at.z - fz * 0.4), here = skatePark.height(at.x, at.z);
  if (here === -Infinity) { board.group.rotation.x = 0; return; }                                  // on the flat: nothing to do
  const rise = ((ahead === -Infinity ? here : ahead) - (behind === -Infinity ? here : behind)) / 0.8;
  board.speed -= 9.8 * rise / Math.hypot(1, rise) * 1.25 * dt;                                     // gravity, along the slope: it slows him going up and speeds him coming down
  board.speed += Math.sign(board.speed) * Math.min(Math.abs(board.speed), (1.2 + Math.abs(board.speed) * 0.2) * dt); // (wheels on smooth ply roll freer than tyres on a road)
  at.y = here;                                                                                     // the wheels stay on the wood
  board.group.rotation.x = -Math.atan(rise);
}
// --- Gas ---------------------------------------------------------------------------------------------------------
// Every car, 4x4, taxi and motorbike burns gas while it is being driven. A full tank is thirty minutes of real
// driving. Gator Gas on Palm Ave sells it at the pumps: drive up to one and press 1, 2 or 3. A quarter tank is
// G$ 10 and is good for fifteen minutes, a half is G$ 20 for twenty-five, and a full tank is G$ 30 for the thirty.
// Scooters are electric: they run for thirty minutes on a charge, and the blue pump at the end of the forecourt
// charges one for G$ 10. Run dry and it will not go until it is filled. (Planes, boats and skateboards are left out.)
const TANK = 30, LEVELS = [[15, 10, 'a quarter tank'], [25, 20, 'half a tank'], [30, 30, 'a full tank']], CHARGE_PRICE = 10;
const usesFuel = (one) => !!one && !one.plane && !one.board && !one.ferry;
const fuelOf = (one) => (one.fuel ??= one === homeTruck ? TANK : one.scooter ? 12 + Math.random() * 18 : 9 + Math.random() * 21); // (whatever was left in it by whoever parked it)
const runsDry = (one) => usesFuel(one) && fuelOf(one) <= 0;
const tankShare = (minutes) => (minutes <= 15 ? minutes / 15 * 0.25 : minutes <= 25 ? 0.25 + (minutes - 15) / 10 * 0.25 : 0.5 + (minutes - 25) / 5 * 0.5); // how full the gauge reads
function fuelGauge(one) {
  const share = tankShare(Math.max(0, fuelOf(one))), bars = Math.ceil(share * 8 - 0.001);
  return `${one.scooter ? '🔋' : '⛽'} ${'█'.repeat(bars)}${'░'.repeat(8 - bars)}${share <= 0 ? ' EMPTY' : share < 0.13 ? ' LOW' : ''}`;
}
function burnFuel(one, dt) {
  if (!driving || !usesFuel(one)) return;
  const had = fuelOf(one);
  if (had <= 0) { if (!one.toldDry) { one.toldDry = true; sfx('error'); toast(one.scooter ? 'The battery is flat. It needs charging at Gator Gas on Palm Ave.' : `The ${one.name} is out of gas. It will not go until it is filled at Gator Gas on Palm Ave.`); } return; }
  if (Math.abs(one.speed) > 0.6) one.fuel = Math.max(0, had - dt / 60);          // (only while it is actually moving)
  if (one.fuel < 3 && had >= 3) toast(one.scooter ? 'The battery is nearly flat.' : 'The gas is nearly gone. Gator Gas is on Palm Ave.');
}
// At a pump, in something that takes gas and standing still? Or at the charger, on (or beside) a scooter?
function fillSpot() {
  if (!driving || !usesFuel(truck) || Math.abs(truck.speed) > 1.5) return null;
  const at = truck.group.position, by = (spot, reach) => Math.hypot(at.x - spot.x, at.z - spot.z) < reach;
  if (truck.scooter) return by(gasStation.userData.charger, 3.2) ? 'charge' : null;
  return gasStation.userData.pumps.some((pump) => by(pump, 4.6)) ? 'gas' : null;
}
function fillUp(choice) {
  const at = fillSpot(), have = fuelOf(truck);
  if (at === 'charge') {
    if (choice !== 0) return;
    if (have > TANK - 1) return toast('The battery is full already.');
    if (money < CHARGE_PRICE) return sfx('error'), toast(`A charge is G$ ${CHARGE_PRICE}. You only have G$ ${money} on you.`);
    money -= CHARGE_PRICE; truck.fuel = TANK; truck.toldDry = false;
    sfx('buy'); showMoney(); persist();
    return toast(`You plug the scooter in. A full charge: thirty minutes of riding. G$ ${CHARGE_PRICE}.`);
  }
  const [minutes, price, name] = LEVELS[choice];
  if (have >= minutes - 0.2) return toast(`There is already more than ${name} in it.`);
  if (money < price) return sfx('error'), toast(`That is G$ ${price}. You only have G$ ${money} on you.`);
  money -= price; truck.fuel = minutes; truck.toldDry = false;
  sfx('buy'); showMoney(); persist();
  toast(`You fill up to ${name}: about ${minutes} minutes of driving. G$ ${price}.`);
}
window.addEventListener('keydown', (event) => { // 1, 2 and 3 at a pump buy gas (and do nothing else while he is there)
  const choice = ['Digit1', 'Digit2', 'Digit3'].indexOf(event.code);
  if (choice < 0 || !fillSpot() || chatOpen) return;
  event.stopImmediatePropagation();
  fillUp(choice);
}, true);
// --- Gator Go: hiring scooters and cars from the phone ---------------------------------------------------------
// R on the phone lists what there is to hire nearby (every scooter, and about half of the cars parked along the
// streets), how far off each is and which way. Pick one and it is yours: a green beam stands over it until you reach
// it. It is charged by the minute on the game's clock, from the moment you hire it until you end the hire on the
// phone: G$ 1 a minute for a scooter, about G$ 3 for the good cars. Bring it back dented and you pay what the garage
// would charge to knock the dents out.
let rental = null, rentMenu = null;
const rentRate = (one) => (one.scooter ? 1 : one.voice === 'sports' ? 4 : one.voice === 'muscle' || one.voice === 'convertible' ? 3 : 2);
const clockMinutes = () => day * 1440 + hourNow * 60;
const rentEl = overlay('display:none;left:18px;top:176px;font-size:13px;color:#eafff0;background:rgba(20,70,44,0.85);padding:5px 10px;border-radius:8px');
const rentBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x3fff8a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
rentBeam.visible = false;
rentBeam.userData.everywhere = true;
scene.add(rentBeam);
function markRentals() { // which vehicles can be hired: all the scooters, and every other parked car
  let n = 0;
  for (const one of vehicles) { if (one.scooter) one.rent = 1; else if (one.start && !one.own && !one.plane && !one.army && n++ % 2 === 0) one.rent = rentRate(one); }
}
function rentApp() {
  sfx('click');
  if (rental) {
    const dents = Math.max(0, (rental.car.dents || 0) - rental.dents);
    rentMenu = 'mine';
    phoneNote = `<div style="font-size:11px;color:#8fe0a8;margin-bottom:4px">GATOR GO · your hire</div><b>${rental.car.name}</b> · G$ ${rental.rate} a minute<br>So far: <b>G$ ${rental.paid}</b>${dents ? ` · ${dents} new dent${dents > 1 ? 's' : ''}: <b>G$ ${dents * DENT_PRICE}</b> to pay` : ''}<div style="margin-top:6px"><b style="color:#5fc8f0">1</b> End the hire here</div><div style="font-size:11px;opacity:0.7;margin-top:4px">H to go back</div>`;
    return drawPhone();
  }
  const here = player.group.position;
  rentMenu = vehicles.filter((one) => one.rent && one.group.visible && !one.stolen && Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 900 && (one.group.position.x > 1500) === (here.x > 1500))
    .sort((a, b) => Math.hypot(a.group.position.x - here.x, a.group.position.z - here.z) - Math.hypot(b.group.position.x - here.x, b.group.position.z - here.z)).slice(0, 7);
  const way = (one) => { const dx = one.group.position.x - here.x, dz = one.group.position.z - here.z, far = Math.hypot(dx, dz); return `${Math.round(far)} m ${far < 6 ? 'right here' : ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'][Math.round(Math.atan2(dz, dx) / (Math.PI / 4) + 8) % 8]}`; };
  phoneNote = '<div style="font-size:11px;color:#8fe0a8;margin-bottom:4px">GATOR GO · to hire near you</div>' + (rentMenu.length ? rentMenu.map((one, i) => `<div style="display:flex;gap:8px;margin:2px 0"><b style="color:#5fc8f0">${i + 1}</b><span style="flex:1">${one.scooter ? '🛴' : '🚗'} ${one.name}<br><small style="opacity:0.75">${way(one)}</small></span><span>G$ ${one.rent}/min</span></div>`).join('') : 'Nothing to hire near here.')
    + '<div style="font-size:11px;opacity:0.7;margin-top:4px">Press a number to hire · H to cancel<br>Dents are charged at garage prices.</div>';
  drawPhone();
}
function rentIt(one) {
  rentMenu = null;
  if (money + bank < one.rent * 3) { sfx('error'); phoneNote = '<b>Gator Go:</b> "Your card was declined."'; return drawPhone(); }
rental = { car: one, rate: one.rent, since: clockMinutes(), paid: 0, dents: one.dents || 0, coming: true };
  one.stolen = false;
  sfx('buy');
  // Somebody from Gator Go brings it to him: sat at the wheel of a car, or stood on a scooter. They pull up beside
  // him, get out, and walk off; and only then does the meter start.
  const spot = kerbSpot(player.group.position, player.group.rotation.y, 3.4);
  if (one.block) one.block.height = 0;                                          // (nothing is parked where it was any more)
  one.speed = 0;
  if (one.scooter) { if (npcs.makeStander && !one.courier) { one.courier = npcs.makeStander(); one.courier.position.set(0, 0.17, -0.08); one.group.add(one.courier); } }
  else if (npcs.makeSitter) seatPeople(one, 1, [], () => npcs.makeSitter(1 + Math.floor(Math.random() * 20)));
  driveIn(one.group, spot.at, spot.heading, () => {
    if (rental?.car !== one) return;
    rental.coming = false; rental.since = clockMinutes();
    one.heading = spot.heading; one.speed = 0;
    if (one.courier) { one.group.remove(one.courier); one.courier = null; }
    if (!one.scooter) { clearPeople(one); carDoor(one).userData.swing = 0.9; }
    const at = one.group.position, who = stepOut(npcs, at.x + Math.cos(spot.heading) * 1.7, at.z - Math.sin(spot.heading) * 1.7, spot.heading + Math.PI / 2);
    if (who) speak(who, one.scooter ? 'Your scooter. All charged.' : 'Here is your car. Mind the paint.', 3.5);
    sfx(one.scooter ? 'click' : 'door');
    toast(`Your ${one.name} is here. The driver gets out and leaves it with you. The meter starts now.`);
  });
  phoneNote = `<b>Gator Go:</b> "Somebody is bringing the ${one.name} to you now: stay where you are. It is G$ ${one.rent} a minute from when it arrives. End the hire on this app when you are done."`;
  drawPhone();
}
function endRental(reason) {
  if (!rental) return;
  if (driving && truck === rental.car && !reason) { sfx('error'); phoneNote = '<b>Gator Go:</b> "Stop and get out before you end the hire."'; return drawPhone(); }
  const dents = Math.max(0, (rental.car.dents || 0) - rental.dents), repair = dents * DENT_PRICE, name = rental.car.name;
  if (rental.coming) { const one = rental.car; stopArrival(one.group); one.heading = one.group.rotation.y; if (one.courier) { one.group.remove(one.courier); one.courier = null; } if (!one.scooter) clearPeople(one); } // (cancelled on the way: it is left where it has got to)
  if (repair) { if (money >= repair) money -= repair; else { bank = Math.max(0, bank - (repair - money)); money = 0; } }
  const total = rental.paid + repair;
  rental = null; rentMenu = null;
  rentBeam.visible = false;
  showMoney(); persist();
  sfx('coin');
  const said = reason || `Hire ended. The ${name} cost you G$ ${total}${repair ? `: G$ ${total - repair} for the time and G$ ${repair} for ${dents} dent${dents > 1 ? 's' : ''}` : ''}.`;
  phoneNote = `<b>Gator Go:</b> "${said}"`;
  if (phoneOpen) drawPhone(); else toast(said);
}
function updateRental() {
  rentEl.style.display = rental ? 'block' : 'none';
  if (!rental) return;
  if (rental.coming) { rental.since = clockMinutes(); rentEl.textContent = `HIRED · ${rental.car.name} · on its way to you`; rentBeam.visible = true; rentBeam.position.set(rental.car.group.position.x, rental.car.group.position.y + 30, rental.car.group.position.z); return; }
  // The meter: so much for every minute that has gone by on the clock, out of his pocket and then out of the bank.
  const owed = Math.floor(clockMinutes() - rental.since) * rental.rate, due = owed - rental.paid;
  if (due > 0) {
    if (money + bank < due) return endRental(`Your money has run out, so the hire of the ${rental.car.name} has ended. Leave it where it is.`);
    if (money >= due) money -= due; else { bank -= due - money; money = 0; }
    rental.paid = owed;
    showMoney();
  }
  const dents = Math.max(0, (rental.car.dents || 0) - rental.dents), inIt = driving && truck === rental.car;
  rentEl.textContent = `HIRED · ${rental.car.name} · G$ ${rental.rate}/min · G$ ${rental.paid} so far${dents ? ` · ${dents} dent${dents > 1 ? 's' : ''} G$ ${dents * DENT_PRICE}` : ''} · P then R to end`;
  rentBeam.visible = !inIt && Math.hypot(rental.car.group.position.x - player.group.position.x, rental.car.group.position.z - player.group.position.z) > 14; // a green beam stands over it when he has wandered off from it
  if (!inIt) rentBeam.position.set(rental.car.group.position.x, rental.car.group.position.y + 30, rental.car.group.position.z);
}
// --- Emergency calls ------------------------------------------------------------------------------------
// A for an ambulance: they ask where you are, you tell them (T, and type it), and a few seconds later one
// pulls up and takes you to the nearest doctor. C for the police, about whoever is nearest to you: they can
// be put on the wanted list (they run for it, and the police hunt them) or arrested on the spot.
let rescue = null;
const reports = [];
const ambulance = buildCar(renderer, 'jeep', 0xf4f4f0).group;
{
  const red = new THREE.MeshStandardMaterial({ color: 0xd9281e, roughness: 0.5 }), box = (material, w, h, d, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); ambulance.add(mesh); return mesh; };
  for (const side of [-1, 1]) { box(red, 0.03, 0.2, 3.4, side * 1.0, 0.95, 0); box(red, 0.03, 0.5, 0.16, side * 1.01, 1.3, -0.9); box(red, 0.03, 0.16, 0.5, side * 1.01, 1.3, -0.9); } // a stripe and a cross on each side
  ambulance.userData.lamps = [box(new THREE.MeshBasicMaterial({ color: 0xff2a1a }), 0.5, 0.16, 0.24, -0.35, 1.98, 0.2), box(new THREE.MeshBasicMaterial({ color: 0x2a6aff }), 0.5, 0.16, 0.24, 0.35, 1.98, 0.2)];
  ambulance.visible = false;
  scene.add(ambulance);
}
function callAmbulance() {
  if (wanted > 0) { sfx('error'); phoneNote = '<b>Ambulance:</b> "The police are after you. We are not coming near you until that is sorted out."'; return drawPhone(); }
  if (rescue) { phoneNote = '<b>Ambulance:</b> "We are already on our way. Stay where you are."'; return drawPhone(); }
  sfx('megaphone');
  call = { name: 'Ambulance', emergency: 'ambulance', lines: [['Ambulance', 'Ambulance service. Where are you? (Press T and tell us.)']] };
  showCall();
}
const reportable = () => {
  let best = null, nearest = 15;
  for (const one of npcs) {
    if (one.away || one.state === 'dead' || one.officer || one.fighter !== undefined) continue;
    const far = Math.hypot(one.group.position.x - player.group.position.x, one.group.position.z - player.group.position.z);
    if (far < nearest && Math.abs(one.group.position.y - player.group.position.y) < 2.5) { nearest = far; best = one; }
  }
  return best;
};
function callPolice() {
  sfx('megaphone');
  if (wanted > 0) { phoneNote = '<b>Police:</b> "Funny you should ring. We are looking for you. Stay right there."'; return drawPhone(); }
  const who = reportable();
  if (!who) { phoneNote = '<b>Police:</b> "Who are you reporting? There is nobody near you." (Stand within a few steps of them and call again.)'; return drawPhone(); }
  if (who.gang) { phoneNote = '<b>Police:</b> "The Sharks? We do not send one car into their streets. Sorry."'; return drawPhone(); }
  if (reports.some((one) => one.npc === who)) { phoneNote = '<b>Police:</b> "We are already dealing with that one."'; return drawPhone(); }
  call = { name: 'Police', report: who, lines: [['Police', `Police. You are reporting ${who.name || 'the person nearest to you'}. Press 1 to put them on the WANTED list, or 2 to have them ARRESTED.`]] };
  showCall();
}
function policeChoice(kind) {
  const line = call, who = line.report;
  line.lines.push([null, kind === 'wanted' ? 'Put them on the wanted list.' : 'Arrest them.'], ['Police', 'A unit is on its way. Keep out of the way.']);
  line.report = null;
  showCall();
  reports.push({ npc: who, kind, time: 0, name: who.name || 'the suspect', step: 0 });
  if (kind === 'arrest') parkPatrolCar(who);
  setTimeout(() => { if (call === line) hangUp('The police are on their way.'); }, 2500);
}
// Things going on in the street, whether he has anything to do with them or not: every so often somebody
// near him is arrested (a patrol car pulls up, lights going), or is chased off by the police, or has a row.
const streetCar = makePatrolCar('MIAMI POLICE  ·  UNIT 7', '7');
streetCar.visible = false;
scene.add(streetCar);
let sceneWait = 20;
function parkPatrolCar(who) {
  const at = who.group.position, side = who.group.rotation.y + Math.PI / 2;
  const spot = kerbSpot(at, who.group.rotation.y, 3.2);
  driveIn(streetCar, spot.at, spot.heading, () => sfx('megaphone'));
  streetCar.userData.for = who;
  streetCar.userData.gone = 0;
}
function updateStreetLife(dt) {
  if (streetCar.visible && !streetCar.userData.leaving && !reports.some((one) => one.npc === streetCar.userData.for)) { streetCar.userData.gone = (streetCar.userData.gone || 0) + dt; if (streetCar.userData.gone > 2.5) { streetCar.userData.gone = 0; driveOff(streetCar); } } // it drives off once they are in the back
  if ((sceneWait -= dt) > 0 && !(testView.has('scene') && !updateStreetLife.shown)) return;
  sceneWait = 30 + Math.random() * 40;
  if (storm > 0.3 || jailed > 0 || trip || wanted > 0 || downed || race) return;
  const here = player.group.position;
  const about = npcs.filter((one) => { if (one.away || one.state !== 'idle' && one.state !== 'walk' || one.officer || one.gang || one.fighter !== undefined || one.chat || one.talkTime > 0 || reports.some((r) => r.npc === one)) return false; const far = Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z); return far > 7 && far < 30 && Math.abs(one.group.position.y - here.y) < 2; });
  if (!about.length) return;
  updateStreetLife.shown = true;
  const who = about[Math.floor(Math.random() * about.length)], name = who.name || 'somebody', roll = testView.has('scene') ? { arrest: 0, chase: 0.6, row: 0.9 }[testView.get('scene')] ?? 0 : Math.random();
  if (roll < 0.5) { // an arrest
    reports.push({ npc: who, kind: 'arrest', time: 0, name, step: 0 });
    who.state = 'idle'; who.timer = 8; // (he has seen it coming, and stops)
    parkPatrolCar(who);
  } else if (roll < 0.8) { // a chase
    reports.push({ npc: who, kind: 'wanted', time: 1.4, name, step: 0 });
    sfx('megaphone');
    speak(who, any(['You will never take me!', 'Not today, officer!', 'Run!']), 3);
  } else { // a row: somebody has had their wallet lifted
    const other = about.find((one) => one !== who && Math.hypot(one.group.position.x - who.group.position.x, one.group.position.z - who.group.position.z) < 14);
    speak(who, any(['HEY! My wallet! Stop, thief!', 'That one! He took my bag!', 'Give that back!']), 4);
    who.state = 'idle'; who.timer = 4;
    if (other) { speak(other, any(['It was not me!', 'Wrong guy! Wrong guy!', 'Never touched it!']), 3); scareNpc(other, 10); }
  }
}
function updateEmergency(dt) {
  updateStreetLife(dt);
  // The ambulance: a few seconds after the call it is there, and then you are at the doctor's.
  if (rescue) {
    rescue.time += dt;
    for (const [i, lamp] of ambulance.userData.lamps.entries()) lamp.visible = Math.floor(rescue.time * 5) % 2 === i;
    if (!rescue.sent && rescue.time > (testView.has('ambulance') ? 0.3 : 1.5)) { // here it comes, lights going
      rescue.sent = true;
      const spot = kerbSpot(player.group.position, player.group.rotation.y);
      driveIn(ambulance, spot.at, spot.heading, () => { if (rescue) rescue.arrived = true; });
      sfx('megaphone');
    }
    if (!rescue.came && rescue.arrived) {
      rescue.came = true;
      if (driving || boating || trip || jailed > 0 || downed || wanted > 0) { rescue = null; driveOff(ambulance); toast('The ambulance could not get to you.'); return; }
      const here = player.group.position;
      sfx('megaphone'); setTimeout(() => sfx('megaphone'), 500);
      toast('The ambulance pulls up beside you. The crew help you into the back.');
      setTimeout(() => { fadeEl.style.opacity = 1; }, testView.has('ambulance') ? 99999 : 2200);
      setTimeout(() => {
        if (!rescue) return;
        const doctor = here.x > 2300 ? DOCTORS[1] : DOCTORS[0], fee = Math.min(25, money + bank);
        if (money >= fee) money -= fee; else { bank -= fee - money; money = 0; }
        here.set(doctor.x, doctor.jm ? 0.68 : 0.15, doctor.z);
        health = Math.max(health, 60);
        ambulance.visible = false;
        fadeEl.style.opacity = 0;
        rescue = null;
        showHealth(); showMoney(); persist();
        toast(`The ambulance takes you to ${doctor.place}${fee ? ` (${gs(fee)} for the ride)` : ', free of charge'}. ${doctor.name} is right here: press E to be treated.`);
      }, testView.has('ambulance') ? 99999 : 3400);
    }
  }
  // The police, dealing with whoever was reported.
  for (let i = reports.length - 1; i >= 0; i--) {
    const report = reports[i], who = report.npc;
    report.time += dt;
    if (who.away || who.state === 'dead') { reports.splice(i, 1); continue; }
    if (report.kind === 'arrest') {
      if (report.step === 0 && report.time > 4) {
        report.step = 1;
        sfx('megaphone');
        if (!streetCar.visible) parkPatrolCar(who);
        who.state = 'idle'; who.timer = 9; who.talkTime = 8;
        speak(who, any(['Me?! What did I do?', 'Officer, there is some mistake!', 'I want a lawyer!', 'Mi neva do nuttin!']), 3.5);
        toast(`POLICE! "${report.name}, you are under arrest. Hands where we can see them."`);
      } else if (report.step === 1 && report.time > 7.5) {
        arrestNpc(who);
        toast(`Two officers put ${report.name} in the back of a patrol car and drive off to the cells.`);
        reports.splice(i, 1);
      }
    } else {
      if (report.step === 0 && report.time > 1.5) {
        report.step = 1;
        scareNpc(who, 30);
        toast(`${report.name} is now WANTED. They have seen the patrol cars and are running for it.`);
      }
      if (report.step === 1 && Math.floor(report.time / 3) !== Math.floor((report.time - dt) / 3)) speak(who, '★ WANTED ★', 3.2);
      if (report.step === 1 && report.time > 14) {
        const caught = testView.get('caught') !== 'no' && (testView.get('caught') === 'yes' || Math.random() < 0.65);
        if (caught) sfx('megaphone');
        toast(caught ? `The police have caught ${report.name}. Off to the cells.` : `${report.name} has given the police the slip. They got away.`);
        arrestNpc(who);
        reports.splice(i, 1);
      }
    }
  }
}

// --- Sharp Cuts: haircuts ----------------------------------------------------------------------------
// His hat only comes off while his hair is being cut. A haircut replaces the long hair that came
// with the hat, so afterwards he wears the same sort of hat over the new cut.
let barberOpen = false, trim = null, hairKey = saved.hair || 'own', hairParts = null, myHat = null, hairReady = false;
const atBarber = () => !driving && !boating && near(barberShop.chair.x, barberShop.chair.z, 1.4);
function applyHair(key, hatOn) {
  const head = player.bones.head, old = player.group.getObjectByName('Wolf3D_Headwear');
  if (hairParts) head.remove(hairParts);
  if (myHat) head.remove(myHat);
  hairParts = myHat = null;
  hairKey = key;
  if (old) old.visible = key === 'own' && hatOn;
  if (key === 'own') return;
  hairParts = makeHair(key);
  myHat = makeHat();
  myHat.visible = hatOn;
  head.add(hairParts, myHat);
  for (const part of [hairParts, myHat]) part.traverse((piece) => piece.layers.enable(1)); // so they show in reflections
}
function drawBarber() {
  const rows = HAIRCUTS.map((cut, i) => `${i % 3 === 0 ? `<div style="margin-top:8px;font-weight:bold;color:#ffe27a">${cut.grade} cuts · G$ ${cut.price}</div>` : ''}
    <div style="display:flex;gap:12px;padding:4px 0;border-top:1px solid rgba(243,230,192,0.2)"><b style="width:22px">${i + 1}</b><span style="flex:1"><b>${cut.name}</b> <small>· ${cut.blurb}</small></span>
    <b>${hairKey === cut.key ? 'YOURS NOW' : ''}</b></div>`).join('');
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:2px">Sharp Cuts</div>
    <div>"What are we doing today?" &nbsp;·&nbsp; You have <b>G$ ${money.toLocaleString('en-US')}</b></div>${rows}
    <div style="margin-top:10px;opacity:0.85">Press 1 to 9 for a cut &nbsp;·&nbsp; E to leave<br><small>Your hat comes off for the trim and goes straight back on after.</small></div>`;
}
function setBarber(open) {
  barberOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) drawBarber();
}
function barberKey(code) {
  const cut = HAIRCUTS[['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(code)];
  if (!cut) return;
  if (money < cut.price) return sfx('error'), toast(`That one is G$ ${cut.price}. You only have G$ ${money} on you.`);
  money -= cut.price;
  showMoney();
  sfx('buy');
  setBarber(false);
  gun.equipped = false;
  knifeOut = false;
  trim = { time: 0, cut };
  applyHair(cut.key, false); // hat off while the scissors are out
  toast(`Your hat comes off. Tony gets to work on ${cut.name.toLowerCase().startsWith('the ') ? cut.name.toLowerCase() : `a ${cut.name.toLowerCase()}`}...`);
}
// Where he has to stand to use things.
const near = (px, pz, reach) => Math.hypot(player.group.position.x - px, player.group.position.z - pz) < reach;
const atCounter = () => near(54, 13.2, 3.2) && player.group.position.z > 6.3; // in front of Big Al
// Cash machines: the one in Sunny's Mart and three on the streets of Miami.
const ATMS = [{ x: 27.1, z: -21.25, reach: 1.5 }, ...city.atms.map((spot) => ({ ...spot, reach: 1.2 })), ...gatorBank.userData.atms.map((spot) => ({ ...spot, reach: 1.0 }))];
const atCashMachine = () => player.group.position.y < 3 && ATMS.some((atm) => near(atm.x, atm.z, atm.reach));
let atmOpen = false, atmNote = '';
function drawAtm() {
  const row = (key, name, detail) => `<div style="display:flex;gap:14px;padding:7px 0;border-top:1px solid rgba(243,230,192,0.25)"><b style="width:26px">${key}</b><span style="flex:1"><b>${name}</b></span><b>${detail}</b></div>`;
  const wait = Math.ceil(wagesAt + WAGE_WAIT - gameTime);
  shopEl.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">Gator Bank cash machine</div>
    <div style="margin-bottom:4px">Cash on you: <b>G$ ${money.toLocaleString('en-US')}</b> &nbsp;·&nbsp; In the bank: <b>G$ ${bank.toLocaleString('en-US')}</b></div>
    <div style="margin-bottom:10px;opacity:0.85"><small>If you die you lose the cash on you. Money in the bank is safe.</small></div>
    ${row(1, 'Pay in all your cash', `G$ ${money.toLocaleString('en-US')}`)}${row(2, 'Pay in G$ 100', '')}${row(3, 'Take out G$ 100', '')}
    ${row(4, 'Take out everything', `G$ ${bank.toLocaleString('en-US')}`)}${row(5, 'Collect your wages', wait > 0 ? `in ${wait} s` : `G$ ${WAGES}`)}
    <div style="min-height:22px;margin:8px 0;font-weight:bold;color:#ffe9a0">${atmNote}</div>
    <div style="opacity:0.8">Press 1 to 5 &nbsp;·&nbsp; E to leave</div>`;
}
function setAtm(open) {
  atmOpen = open;
  shopEl.style.display = open ? 'block' : 'none';
  if (open) { atmNote = ''; sfx('click'); drawAtm(); }
}
function atmKey(choice) {
  const move = (amount) => { // positive pays in, negative takes out
    if (amount === 0) { sfx('error'); atmNote = 'Nothing to move.'; return; }
    money -= amount;
    bank += amount;
    sfx('coin');
    atmNote = amount > 0 ? `Paid in G$ ${amount.toLocaleString('en-US')}.` : `Here is your G$ ${(-amount).toLocaleString('en-US')}.`;
  };
  if (choice === 0) move(money);
  else if (choice === 1) move(Math.min(100, money));
  else if (choice === 2) move(-Math.min(100, bank));
  else if (choice === 3) move(-bank);
  else if (choice === 4) {
    const wait = Math.ceil(wagesAt + WAGE_WAIT - gameTime);
    if (wait > 0) { sfx('error'); atmNote = `Your next wages arrive in ${wait} seconds.`; }
    else { wagesAt = gameTime; money += WAGES; sfx('coin'); atmNote = `Your wages: G$ ${WAGES} in cash.`; }
  } else return;
  showMoney();
  persist();
  drawAtm();
}
const WAGES = 250, WAGE_WAIT = 60;
let wagesAt = -WAGE_WAIT;
function useKey() {
  if (workout) return;
  if (jailed > 0 && lockUp === prison && prisonUse()) return; // the canteen counter, or the weights
  if (jailed > 0) return payBail();
  if (trim || trip) return;
  if (phoneOpen) return setPhone(false);
  if (race) return;
  if (mug?.phase === 'demand') return payMugger();
  if (atCoach()) return startRace();
  if (runSpot()) return runUse();
  if (atDoctor()) return visitDoctor();
  if (fxOpen) return setFx(false);
  if (islandAtm()) return setFx(true);
  if (atAltar()) return pray();
  if (atIrieBar()) return buyRound();
  if (wearOpen) return setWear(false);
  if (atThreads()) return setWear(true);
  if (arcadeSpot() >= 0) return playArcade();
  if (ferryDesk()) return boardFerry();
  if (ticketOpen) return setTickets(false);
  if (ticketDesk()) return setTickets(true);
  if (barberOpen) return setBarber(false);
  if (atBarber()) return setBarber(true);
  if (atCellLock()) return openCell();
  if (mechanicJob()) return blackMarket ? sellHotCar() : repairCar();
  if (boxOpen) return setBox(false);
  if (atBookie()) return setBox(true);
  if (photosOpen) return showPhotos(false);
  const jobSpot = jobNear();
  if (jobSpot) return jobUse(jobSpot);
  const pal = !driving && !boating ? dogNear(dogs, player.group.position, 1.9) : null;
  if (pal && !pal.breed.hostile && pal.state !== 'flee') { patDog(pal); return toast(`${pal.name} the ${pal.label} loves that. Good dog!`); }
  if (casinoOpen) return setCasino(null);
  const game = casinoSpot();
  if (game === 'cage') return visitCage();
  if (game) return setCasino(game);
  if (liftAt()) return rideLift();
  if (fishingState) return reelIn();
  if (fishingSpot()) return castLine();
  if (atStall()) return sellFish();
  const station = !driving && !boating ? stationNear(gym, player.group.position) : null;
  if (station) return startWorkout(station);
  if (atBed()) return trySleep();
  if (martOpen) return setMart(false);
  if (atMartCounter()) return setMart(atMartCounter());
  if (shopOpen) return setShop(false);
  if (atCounter()) return setShop(true);
  if (atmOpen) return setAtm(false);
  if (atCashMachine()) return setAtm(true);
  if (coconutPalm()) return eatCoconut();
  toggleFridge(house, player.group.position);
}

// The lake, at the left-hand end of the street, with boats to take out.
const lake = createLake(scene, -178, -98, 76, scene.fog, SUN_OFFSET, -9);
let boating = null; // the boat the player is in, if any
const alligators = createAlligators(scene);
let caught = 0; // seconds until he is pulled out after an alligator gets him
const notice = document.createElement('div');
notice.textContent = 'An alligator got you!';
notice.style.cssText = 'display:none;position:fixed;left:50%;top:22%;transform:translateX(-50%);font:bold 30px system-ui,sans-serif;color:#fff3e0;background:rgba(150,25,15,0.8);padding:12px 24px;border-radius:10px;pointer-events:none';
document.body.appendChild(notice);
if (new URLSearchParams(location.search).has('gator')) { // ?gator puts one on the road near the lake, to check how it looks
  alligators[0].state = 'show';
  alligators[0].group.position.set(-176.5, 0.05, -4.6); // on the road, where grass doesn't hide it
  alligators[0].group.rotation.y = alligators[0].heading = Number(new URLSearchParams(location.search).get('gator')) || 1.2;
  alligators[0].group.scale.setScalar(1);
}

// The pickup truck, parked on the pavement beside his building in Miami. F gets in and out.
const truckStart = (new URLSearchParams(location.search).get('truckat') || '677,-11.5,1.5708').split(',').map(Number); // ?truckat=x,z,heading
const homeTruck = Object.assign(createTruck(scene, renderer, truckStart[0], truckStart[1], truckStart[2]), { name: 'truck', own: true });
// Other people's cars, parked about the place. They drive like the truck, but taking one is theft.
const vehicles = [homeTruck, ...createCars(scene, renderer), ...airport.planes, ...cuba.cars, ...army.planes, ...army.jeeps];
for (const one of vehicles) one.start = { x: one.group.position.x, y: one.group.position.y, z: one.group.position.z, heading: one.heading ?? one.group.rotation.y }; // where each one lives
addScooters();
addBoards();
markRentals();
// The patrol cars outside both police stations can be taken too.
for (const station of [policeStation, miamiPD]) for (const { car, block } of station.userData.cars) {
  scene.attach(car); // lift it out of the station so it can drive away
  const heading = 2 * Math.atan2(car.quaternion.y, car.quaternion.w); // which way it points (it only ever turns about the upright)
  car.rotation.order = 'YXZ';
  car.rotation.set(0, heading, 0);
  vehicles.push({ group: car, spinners: [], steerers: [], heading, speed: 0, steer: 0, engine: null, topSpeed: 38, name: 'police car', block });
}
// Everyone who can be shot, stabbed, punched or kicked: ordinary people, gangs, boxers and the police.
let targetList = [];
const targets = () => {
  const count = npcs.length + (npcs.officers?.length || 0);
  if (targetList.length !== count) targetList = [...npcs, ...(npcs.officers || [])];
  return targetList;
};
let truck = homeTruck; // whichever of them he is driving, or drove last
const nearVehicle = () => {
  let best = null, nearest = 1;
  for (const one of vehicles) {
    const distance = Math.hypot(player.group.position.x - one.group.position.x, player.group.position.z - one.group.position.z);
    if (distance / (one.reach || 3.4) < nearest) { nearest = distance / (one.reach || 3.4); best = one; } // (planes are bigger, so can be reached from further off)
  }
  return best;
};
const speedo = document.getElementById('speed');
let driving = false;
// The driver's door. Every car is given one the first time it is needed: a panel in the car's own paint,
// hinged at its front edge, on the side he gets in and out.
let boarding = null;
function carDoor(car) {
  if (car.door) return car.door;
  // Its paint: the colour of the biggest panel on the car (which is its body).
  let paint = null, most = 0;
  car.group.traverse((part) => { if (!part.isMesh || part.material.transparent || !part.material.color) return; part.geometry.computeBoundingBox(); const b = part.geometry.boundingBox, size = (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z) * part.scale.x * part.scale.y * part.scale.z; if (size > most) { most = size; paint = part.material; } });
  paint ??= new THREE.MeshStandardMaterial({ color: 0x8f9396 });
  const hinge = new THREE.Group();
  const glassy = new THREE.MeshStandardMaterial({ color: 0x10161a, roughness: 0.1, metalness: 0.6 }), chrome = new THREE.MeshStandardMaterial({ color: 0xdfe2e4, roughness: 0.15, metalness: 1 });
  const piece = (material, w, h, d, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); hinge.add(mesh); return mesh; };
  if (car.shape) {
    // One of the ordinary cars: its measurements are known, so the door is cut exactly. It runs from the
    // front pillar back to the pillar in the middle, the full height of the body, with its own window above.
    const { width, ride, body, cabinH, cabinL, cabinZ } = car.shape, long = cabinL / 2 - 0.08, deck = ride + body;
    hinge.position.set(width / 2 + 0.014, 0, cabinZ + cabinL / 2 - 0.1);             // hinged at the front pillar, flush with the side
    piece(paint, 0.05, body * 0.84, long, 0, ride + body * 0.5, -long / 2);          // the door itself
    piece(glassy, 0.035, cabinH * 0.62, long * 0.9, -0.12, deck + cabinH / 2, -long / 2).visible = !car.shape.open;   // its window (set in, as the cabin is narrower than the body)
    if (!car.shape.open) {
      piece(paint, 0.05, cabinH * 0.72, 0.06, -0.12, deck + cabinH / 2 - 0.02, -long + 0.03); // the window frame's back edge
      piece(paint, 0.05, 0.05, long, -0.12, deck + cabinH * 0.84, -long / 2);          // ...and its top
    }
    hinge.userData.handle = piece(chrome, 0.03, 0.03, 0.14, 0.03, deck - 0.12, -long + 0.22);                // the handle
  } else {
    // Anything else (the pickup, a patrol car): measure it, and make a door to suit.
    const keep = [car.group.position.clone(), car.group.quaternion.clone()];
    car.group.position.set(0, 0, 0); car.group.quaternion.identity(); car.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car.group), tall = box.max.y - box.min.y, long = Math.min(1.15, (box.max.z - box.min.z) * 0.24);
    car.group.position.copy(keep[0]); car.group.quaternion.copy(keep[1]); car.group.updateMatrixWorld(true);
    const half = Math.min(box.max.x, -box.min.x) - 0.05, sill = box.min.y + tall * 0.22, waist = box.min.y + tall * 0.56, roof = box.min.y + tall * 0.9;
    hinge.position.set(half + 0.02, 0, (box.max.z + box.min.z) / 2 + (box.max.z - box.min.z) * 0.14);
    piece(paint, 0.05, waist - sill, long, 0, (waist + sill) / 2, -long / 2);
    piece(glassy, 0.035, (roof - waist) * 0.8, long * 0.88, -0.08, waist + (roof - waist) * 0.45, -long / 2);
    piece(paint, 0.05, 0.05, long, -0.08, waist + (roof - waist) * 0.88, -long / 2);
    hinge.userData.handle = piece(chrome, 0.03, 0.03, 0.14, 0.03, waist - 0.1, -long + 0.22);
  }
  hinge.visible = false; // (shut, it is simply part of the car's side)
  hinge.userData.swing = 0;
  car.group.add(hinge);
  car.door = hinge;
  return hinge;
}
const BOARD = { walk: 0.4, reach: 0.75, open: 1.35, shut: 2.2, done: 2.75 }; // when each part of getting in is over, in seconds
const boardSpots = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function updateBoarding(dt) {
  if (testView.has('smash') && !updateBoarding.smashed && player.bones && screenInReach()) { updateBoarding.smashed = true; for (let n = 0; n < (Number(testView.get('smash')) || 1); n++) hitScreen(screenInReach() || vehicles[1]); console.log('TEST glass ' + vehicles.map((one) => one.glass || 0).join('')); } // ?smash=2 breaks the nearest windscreen
  // He can be seen at the wheel of whatever car he is driving: hat and all.
  if (driving && truck.shape && !truck.mine && npcs.makeSitter) { truck.mine = true; seatPeople(truck, 1, [{ hat: 0x1f2a1a }], () => npcs.makeSitter(0, { hat: 0x1f2a1a })); }
  // The drivers and passengers in the traffic: real people, as soon as they have loaded.
  if (npcs.makeSitter) for (const car of [...traffic, ...islandTraffic]) {
    if (car.bike || !car.shape) continue;
    if (!car.seated) { car.seated = true; const two = Math.random() < 0.5, who = Math.floor(Math.random() * 30); seatPeople(car, two ? 2 : 1, [], (n) => npcs.makeSitter(who + n * 7, { passenger: n > 0 })); }
    if (car.traffic && !car.active && car.glass) mendScreen(car); // (it has driven off: the next time it comes by it is somebody else's car)
  }
  updateShards(dt);
  for (const car of vehicles) if (car.mine && !(driving && truck === car)) { car.mine = false; clearPeople(car); }
  if (testView.has('board') && !updateBoarding.tried && player.bones) { updateBoarding.tried = true; toggleDriving(); }           // ?board: he gets into the nearest car, door and all
  if (testView.has('market') && !updateBoarding.hot && player.bones && mechanicJob()) { updateBoarding.hot = true; mechanicJob().stolen = !mechanicJob().own; blackMarket = true; } // ?market: at the garage, the black market page
  for (const car of vehicles) { // any door that was flung open on the way out swings shut again
    if (!car.door || boarding?.car === car) continue;
    car.door.userData.swing = Math.max(0, car.door.userData.swing - dt);
    const s = car.door.userData.swing;
    car.door.visible = s > 0;
    car.door.rotation.y = -Math.sin(Math.min(1, s / 0.9) * Math.PI) * 1.15; // (outward)
    if (s > 0 && s - dt <= 0) sfx('land');
  }
  if (!boarding) return;
  const { car } = boarding, door = carDoor(car), there = car.group.position, here = player.group.position, B = BOARD;
  const before = boarding.time;
  boarding.time += dt;
  if (testView.has('boardhold')) boarding.time = Math.min(boarding.time, Number(testView.get('boardhold'))); // ?boardhold=1.2 stops him part-way in, to look at
  const t = boarding.time, rx = Math.cos(car.heading), rz = -Math.sin(car.heading), fx = Math.sin(car.heading), fz = Math.cos(car.heading); // the car's right, and its front
  const spot = (out, along, into) => into.set(there.x + rx * out + fx * along, there.y, there.z + rz * out + fz * along);
  const stand = spot(1.62, -0.72, boardSpots[0]), seat = spot(0.78, -0.3, boardSpots[1]);            // beside the door, clear of its swing; and half-way onto the seat
  const handle = (door.userData.handle || door).getWorldPosition(boardSpots[2]);
  door.visible = t > B.reach;
  door.rotation.y = -1.15 * (t < B.shut ? ease(B.reach + 0.3, B.open, t) : 1 - ease(B.shut, B.done, t));
  const pose = boarding.pose = { reach: null, step: 0, crouch: false };
  const faceCar = Math.atan2(handle.x - stand.x, handle.z - stand.z);
  const turnTo = (angle, amount) => { let turn = angle - player.group.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); player.group.rotation.y += turn * Math.min(1, amount); };
  if (t < B.walk) { // up to the door
    const u = ease(0, B.walk, t);
    here.x = boarding.from.x + (stand.x - boarding.from.x) * u; here.z = boarding.from.z + (stand.z - boarding.from.z) * u;
    turnTo(faceCar, 8 * dt);
  } else if (t < B.open + 0.15) { // his left hand goes out to the handle, takes it, and draws the door open
    here.x = stand.x; here.z = stand.z;
    turnTo(faceCar, 8 * dt);
    pose.reach = { at: handle, hand: 'L', amount: ease(B.walk, B.reach + 0.25, t) * (1 - ease(B.open - 0.05, B.open + 0.15, t)) };
    if (before < B.reach + 0.3 && t >= B.reach + 0.3) sfx('door');
  } else if (t < B.shut) { // round the door and in: left foot first, ducking under the roof
    const u = ease(B.open + 0.15, B.shut, t);
    here.x = stand.x + (seat.x - stand.x) * u; here.z = stand.z + (seat.z - stand.z) * u;
    turnTo(car.heading, 6 * dt);
    pose.step = Math.sin(Math.min(1, u * 1.25) * Math.PI) * 0.9 + 0.35 * u;
    pose.crouch = u > 0.35;
  } else if (t < B.done) { // half in the seat, he reaches back for the door and pulls it to
    here.x = seat.x; here.z = seat.z;
    turnTo(car.heading, 8 * dt);
    pose.crouch = true;
    pose.step = 0.35;
    pose.reach = { at: handle, hand: 'R', amount: Math.min(1, (t - B.shut) * 6) * (1 - ease(B.done - 0.12, B.done, t)) };
  } else { // shut: he is in, and the engine starts
    door.visible = false;
    door.rotation.y = 0;
    sfx('carDoor');
    truck = car;
    driving = true;
    setEngine(car, true);
    player.group.visible = false;
    boarding = null;
  }
}
function toggleDriving() {
  const here = player.group.position;
  if (cab?.phase === 'riding') { if (!cab.stopping) { cab.stopping = true; sfx('click'); toast('"Here? Right you are." The driver pulls over.'); } return; } // F: stop the cab, I am getting out
  if (trip) return; // a passenger stays in his seat
  if (!driving && !boating) jackTraffic();
  if (!driving && !boating) jackIsland();                   // a car stopped in the road can be taken off its driver
  if (!driving && !boating) truck = nearVehicle() || truck; // the one he is standing beside
  const there = truck.group.position;
  // Boats: F gets in when next to one, and out again at the jetty or the bank.
  if (boating) {
    if (Math.abs(boating.speed) > 4) return toast('Slow down first: press Space to cut the throttle, then F.'); // too fast to get out
    // Onto the jetty or the bank if one is close; otherwise over the side into the water.
    const spot = boating.fishing ? leaveFishingBoat(seaParts) : (boating.jetSki ? seaLanding(seaParts, boating) : landingSpot(lake, boating)) || new THREE.Vector3(
      boating.group.position.x + Math.cos(boating.heading) * 1.5, 0, boating.group.position.z - Math.sin(boating.heading) * 1.5);
    boating.throttle = 0;
    setEngine(boating, false);
    boating.speed = 0;
    boating = null;
    here.copy(spot);
    return;
  }
  const climb = !driving && waterDepthAt(here) > 0 ? climbAboardSpot(seaParts, here) : null; // swimming beside the fishing boat
  if (climb) { here.copy(climb); sfx('splash'); return; }
  const boat = !driving && player.downTime < 0 ? boatNear(lake, here) || jetSkiNear(seaParts, here) || fishingBoatNear(seaParts, here) : null;
  if (boat) {
    boating = boat;
    if (boat.fishing) castOff(seaParts);
    setEngine(boat, true);
    gun.equipped = false;
    return;
  }
  if (driving) {
    if (Math.abs(truck.speed) > 2) return; // too fast to jump out
    driving = false;
    setEngine(truck, false);
    truck.speed = 0;
    // Step out of the driver's door, on the left.
    here.set(there.x + Math.cos(truck.heading) * 1.7, there.y, there.z - Math.sin(truck.heading) * 1.7);
    player.group.rotation.y = truck.heading;
    player.group.visible = true;
    if (!truck.plane && !truck.bike) { carDoor(truck).userData.swing = 0.9; sfx('carDoor'); } // the door swings open as he gets out, and shut behind him
  } else if (boarding) {
    return; // already half-way in
  } else if (player.downTime < 0 && Math.hypot(here.x - there.x, here.z - there.z) < 3.4) {
    if (rental?.coming && rental.car === truck) return;                       // (it has not pulled up yet)
    if (truck.scooter && rental?.car !== truck) { sfx('error'); return toast(`This scooter is locked. Hire it on your phone: P, then R. It is G$ ${truck.rent} a minute.`); }
    gun.equipped = false;
    if (truck.block) truck.block.height = 0; // nothing is parked there any more
    // A car has a door: he goes to it, opens it, gets in, and pulls it shut. (Planes and motorbikes he just climbs onto.)
    if (truck.plane || truck.bike || testView.has('drive') || testView.has('steal') || testView.has('plane')) { driving = true; setEngine(truck, true); player.group.visible = false; }
    else boarding = { car: truck, time: 0, from: here.clone(), turned: player.group.rotation.y };
    if (!truck.own && !truck.stolen && rental?.car !== truck) { // somebody else's car (one he has hired is his to drive)
      truck.stolen = true;
      commitCrime();
      toast(`You steal the ${truck.name}! The police are on their way.`);
    }
  }
}

// Iguanas sunning themselves around the house: [x, z, facing, colour, size].
// Most are green; big males turn orange. (?calm stops them running off, for checking how they look.)
const iguanas = createIguanas(scene, [
  [2, -6, Math.PI / 2, 0x7fb246, 1.0],
  [-4.5, -12.5, 2.4, 0xe0863a, 1.0],
  [10.2, -13.2, -0.8, 0x8fbf4e, 0.8],
  [6, -31, 0.5, 0x94a15c, 0.9],
  [-9, -5, 3.6, 0x74ad48, 0.7],
  [14, -22, 1.2, 0xd9954a, 0.95],
], new URLSearchParams(location.search).has('calm'));
if (new URLSearchParams(location.search).has('fridge')) house.userData.fridgeOpen = true; // ?fridge starts with it open

// --- Player -----------------------------------------------------------------
const player = createPlayer();
scene.add(player.group);

const gun = createGun(scene, renderer);
// Start with the gun he was carrying last time, if he owns one.
setWeapon(gun, owned.size ? (saved.weapon && owned.has(saved.weapon) ? saved.weapon : [...owned][0]) : 'pistol');
const crosshair = document.getElementById('crosshair');
let aimHeld = false;   // right mouse button is down
let aimTimer = 0;      // keeps the arm up for a moment after a shot
let shotQueued = false;
let burstLeft = 0, burstWait = 0; // rounds still to come in a burst from the camo rifle
const toStaff = new THREE.Vector3();
let facingLocked = false; // V: he stops turning, so the camera can stay on his face
// Punches alternate: a quick left jab, then a hard right. Each has a duration (seconds) and a damage (out of 100).
// Keep clicking and they come in threes: the jab, the right behind it, and then a left hook swung round from the side.
// Each is drawn back a little first, driven out, held for a moment as he follows through, and brought back slower.
const PUNCHES = { left: { time: 0.25, damage: 20, sound: 'jab', stop: 0.045 }, right: { time: 0.38, damage: 50, sound: 'heavy', stop: 0.07 }, hook: { time: 0.4, damage: 40, sound: 'heavy', stop: 0.065 } };
const FIST = 0.4; // fists and boots do well under half what they did: a fight takes seven or eight good punches, not three
const COMBO = ['left', 'right', 'hook'], LANDS = 0.42;
const swingOf = (t) => (t < 0.16 ? -0.3 * ease(0, 0.16, t) : t < LANDS ? -0.3 + 1.3 * ((t - 0.16) / (LANDS - 0.16)) ** 2 : t < 0.56 ? 1 : 1 - ease(0.56, 1, t));
let hitStop = 0;         // everything holds still for an instant when a blow lands: it is what makes it feel heavy
// Dodging. H, once, at the instant the fist is coming: he ducks under it and it misses. The moment is short (a fifth of
// a second before it lands), and hammering the key does not work: after each press it does nothing for most of a second.
const DODGE_WINDOW = 0.2, DODGE_LOCK = 0.8;
let dodgeAt = -9, dodgeLock = -9;
function tryDodge() {
  if (driving || boating || player.downTime >= 0 || gameTime < dodgeLock) return;
  dodgeAt = gameTime;
  dodgeLock = gameTime + DODGE_LOCK;
}
const dodgedIt = () => { // (asked at the moment a blow would land on him)
  if (gameTime - dodgeAt < 0 || gameTime - dodgeAt > DODGE_WINDOW || driving || boating) return false;
  dodgeAt = gameTime - DODGE_WINDOW + 0.12;   // (he stays down a moment longer, under it)
  dodgeLock = gameTime + 0.3;                 // a clean one: he is ready again almost at once
  sfx('whoosh');
  toast('Dodged!');
  return true;
};
let punchAt = null, comboStep = 0;
let punchQueued = false, punchTime = 0, punchTotal = 1, punchLanded = false;
let punchHand = 'left', nextHand = 'left', lastPunchAt = -9;
let guardTime = 0, guardBlend = 0; // his fists stay up for a moment after a punch

// --- Input ------------------------------------------------------------------
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (chatOpen) return; // typing to somebody: the keys are words, not controls
  if (e.ctrlKey && document.pointerLockElement === canvas) e.preventDefault(); // (Ctrl is the kick: stop the browser treating Ctrl+S, Ctrl+D and so on as its own)
  keys.add(e.code);
  if (e.code === 'Space') e.preventDefault(); // stop the page scrolling
  if (!e.repeat) {
    const pick = { Digit1: 'pistol', Digit2: 'shotgun', Digit3: 'rifle' }[e.code];
    const martPick = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(e.code);
    if (fxOpen) fxKey(e.code);                                              // changing money on the island
    else if (phoneOpen) phoneKey(e.code);                                        // using the phone
    else if (wearOpen) wearKey(e.code);                                          // choosing what to wear
    else if (ticketOpen) ticketKey(e.code);                                      // choosing where to fly
    else if (barberOpen) barberKey(e.code);                                      // choosing a haircut
    else if (boxOpen) boxKey(e.code);                                            // at the bookie's booth
    else if (atmOpen) atmKey(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code));   // using a cash machine
    else if (casinoOpen) casinoKey(e.code);                                 // playing in the casino
    else if (martOpen) { if (martPick >= 0) buyMart(martPick); }                 // buying at Sunny's Mart
    else if (shopOpen && e.code === 'Digit4') sellIguanas();
    else if (!shopOpen && e.code === 'Digit4') smoke();
    else if (shopOpen && e.code === 'Digit5') buyKnife();
    else if (!shopOpen && e.code === 'Digit5') drink();
    else if (!shopOpen && e.code === 'Digit6') eat();
    else if (!shopOpen && e.code === 'KeyH' && !e.repeat) tryDodge();           // H: duck a punch
    else if (!shopOpen && e.code === 'Digit8') drinkBoom();
    else if (pick && shopOpen) buy(pick);                                       // buying at Big Al's counter
    else if (pick && owned.has(pick)) { setWeapon(gun, pick); gun.equipped = true; } // switching between guns he owns
    else if (e.code === 'Digit7' && character === 'comrade') { setWeapon(gun, 'rifle'); gun.equipped = true; toast('Your old army rifle. One shot at a time, and one is enough.'); }
    else if (e.code === 'Digit7') { setWeapon(gun, 'camo'); gun.equipped = true; toast('Your camo assault rifle. Ten rounds a burst, and nobody gets up again.'); }
    else if (!shopOpen && e.code === 'Digit9') drinkVodka();
    if (e.code === 'KeyK') toggleKnife(); // draw or put away the knife
    if (e.code === 'KeyM') toggleMap(gameMap);
    if (e.code === 'KeyP') setPhone(!phoneOpen);
    if (e.code === 'KeyB') useSpray();
    if (e.code === 'KeyN' && driving && !truck.plane) { sfx('click'); toast(`♪ ${nextStation()}`); } // the car radio
    else if (e.code === 'KeyN' && !driving && !e.repeat) { sfx('click'); const name = nextStation(true); earphones = !name.startsWith('Radio off'); toast(earphones ? `♪ Earphones in: ${name}  ·  N changes the station` : '♪ Earphones out.'); } // the same stations, in his ears, anywhere
    if (e.code === 'KeyX' || e.code === 'ControlLeft' || e.code === 'ControlRight') { if (byBall()) kickQueued = true; startKick(); } // X or Ctrl: a kick (at the football, if he is by it)
    if (e.code === 'KeyZ') startThrow();
    if (e.code === 'KeyQ') { // draw or put away the gun
      if (owned.size) gun.equipped = !gun.equipped;
      if (shopOpen) drawShop();
      if (martOpen) drawMart();
      else toast("You don't own a gun yet. Big Al's Guns is across the road from the petrol station.");
    }
  }
  if (e.code === 'KeyT' && !e.repeat) { // talk to whoever is in front of him; out on the fishing boat it works the automatic pole; with nobody near, he just says it out loud
    if (talkable) { e.preventDefault(); openChat(talkable); } else if (aboardBoat()) toggleAutoPole(); else if (jailed <= 0 && !downed && !shopOpen && !picking) { e.preventDefault(); openChat(null); }
  }
  if (e.code === 'KeyR' && !e.repeat) { // put the view back to normal
    cam.pitch = 0.18;
    cam.distance = 3.6;
    tipsy = 0;
    facingLocked = false;
    toast('View reset.');
  }
  if (e.code === 'KeyV' && !e.repeat) { // lock or unlock which way he faces
    facingLocked = !facingLocked;
    toast(facingLocked ? 'Facing locked: he keeps facing this way while you move and punch. Press V to unlock.' : 'Facing unlocked: he turns the way he moves again.');
  }
  if (e.code === 'KeyE' && !e.repeat) { useKey(); if (chatOpen) e.preventDefault(); } // talk to Big Al, collect wages, or open the fridge
  if (e.code === 'KeyF' && !e.repeat) toggleDriving(); // get in or out of the truck
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

// Third-person camera: sits behind the character, just over the right shoulder.
const cam = { yaw: 0, pitch: 0.18, distance: 3.6, shoulder: 0.55, height: 1.6 };
const MOUSE_SENSITIVITY = 0.0025;

// Test views: add ?front to the game's address to see the character from the
// front, ?crouch to hold him in a crouch, ?walk or ?run to move him sideways,
// and ?gun, ?aim and ?fire to draw, aim and keep firing the gun.
const testView = new URLSearchParams(location.search);
// The game starts at home, in the penthouse, looking out of the front windows.
// (He lives in a hut on Jamaica now. The penthouse in Miami is still his, and so is its bed.)
player.group.position.copy(airport.home.spawn);
player.group.rotation.y = airport.home.facing;
cam.yaw = airport.home.facing + Math.PI;
if (testView.has('at')) { // ?at=x,z starts the player somewhere else
  const [x, z, y = 0] = testView.get('at').split(',').map(Number); // (a third number is the height, for upstairs)
  player.group.position.set(x, y, z);
} else { // otherwise he starts exactly where he was standing when the page was last closed or reloaded
  try {
    const spot = JSON.parse(localStorage.getItem('gta7-place'));
    if (spot && [spot.x, spot.y, spot.z, spot.facing, spot.yaw].every(Number.isFinite)) { player.group.position.set(spot.x, spot.y, spot.z); player.group.rotation.y = spot.facing; cam.yaw = spot.yaw; }
  } catch { /* no saved place: he starts at home */ }
}
// Where he is, noted down once a second (and as the page closes), so that a reload puts him straight back there.
let placeWait = 0;
function notePlace(dt = 9) {
  if ((placeWait -= dt) > 0 || testView.has('at')) return;
  placeWait = 1;
  if (!player.bones || driving && truck.plane || trip || jailed > 0 || downed || sleeping) return; // (not in mid-air, in a cell, or mid-journey: he keeps the last good place)
  const at = driving ? truck.group.position : boating ? boating.group.position : player.group.position;
  try { localStorage.setItem('gta7-place', JSON.stringify({ x: +at.x.toFixed(2), y: +(driving || boating ? Math.max(0, floorAt(at)) : player.group.position.y).toFixed(2), z: +at.z.toFixed(2), facing: +player.group.rotation.y.toFixed(3), yaw: +cam.yaw.toFixed(3) })); } catch { /* no storage */ }
}
window.addEventListener('pagehide', () => notePlace());
if (testView.has('camh')) Object.assign(cam, { height: Number(testView.get('camh')), pitch: 0.02 }); // ?camh=1.7 puts the camera at head height
if (testView.has('face')) player.group.rotation.y = Number(testView.get('face')); // ?face=1.57 turns him
if (testView.has('yaw')) cam.yaw = Number(testView.get('yaw')); // ?yaw=1.5 turns the camera
if (testView.has('pitch')) setTimeout(() => { cam.pitch = Number(testView.get('pitch')); }, 0); // ?pitch=-0.3 tips it up at the sky
if (testView.has('dist')) Object.assign(cam, { distance: Number(testView.get('dist')), pitch: 0.3, height: 0.9 }); // ?dist=2 moves it in close and low
if (testView.has('front')) {
  player.group.rotation.y = 0;
  cam.yaw = Number(testView.get('yaw')) || 0;
  Object.assign(cam, { distance: Number(testView.get('front')) || 3, height: Number(testView.get('camh')) || 1.2, shoulder: 0, pitch: testView.has('camh') ? 0.02 : 0.15 });
}

// Click the game to capture the mouse; Esc releases it. Holding a mouse button
// and dragging also works, for browsers that don't allow mouse capture.
const canvas = renderer.domElement;
let dragging = false;
canvas.addEventListener('click', () => {
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
});
canvas.addEventListener('mousedown', (e) => {
  dragging = true;
  if (e.button === 0 && driving && truck.army && truck.flames && document.pointerLockElement === canvas) return fireRocket(); // in a fighter, left click looses a missile
  if (e.button === 2) aimHeld = true;
  // Left click shoots, but only once the mouse is captured (the first click captures it).
  if (e.button === 0 && gun.equipped && document.pointerLockElement === canvas) shotQueued = true;
  // With no gun out, left click throws a punch.
  if (e.button === 0 && !gun.equipped && document.pointerLockElement === canvas) { if (court.held) hoopShot = true; else if (byBall()) kickQueued = true; else punchQueued = true; } // (by the football, a click is a kick)
});
window.addEventListener('mouseup', (e) => {
  dragging = false;
  if (e.button === 2) aimHeld = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // right click aims; no menu
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas && !dragging) return;
  cam.yaw -= e.movementX * MOUSE_SENSITIVITY;
  cam.pitch += e.movementY * MOUSE_SENSITIVITY;
  cam.pitch = THREE.MathUtils.clamp(cam.pitch, -0.35, 1.2);
});
canvas.addEventListener('wheel', (e) => {
  cam.distance = THREE.MathUtils.clamp(cam.distance + e.deltaY * 0.004, 2, 10);
  e.preventDefault();
}, { passive: false });

const lookAt = new THREE.Vector3(), camToLook = new THREE.Vector3();
// --- Soft shadows on the ground -----------------------------------------------------------------------
// Under every person and every car there is a soft dark patch, the way there is in real light even when the sun
// is not casting a sharp shadow. It is what makes them look as if they are standing on the ground.
// --- Street lamps at night ---------------------------------------------------------------------------
// Every lamp out of doors comes on at dusk: a pool of warm light on the ground under it, a soft halo round the
// lamp itself, and (for the two or three nearest him) real light that falls on people, cars and walls.
const streetLamps = { spots: [], pools: null, halos: null, lights: [], tick: 0 };
function findStreetLamps() {
  const at = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((part) => {
    if (!part.isMesh || !part.material?.isMeshBasicMaterial || part.material.map || part.material.color.getHex() !== 0xfff3cf) return;
    part.getWorldPosition(at);
    if (ceilingAt(at) < Infinity) return;                                    // (a lamp indoors is somebody else's business)
    const ground = floorAt({ x: at.x, y: at.y - 2.5, z: at.z });
    if (at.y - ground < 2 || at.y - ground > 9) return;
    streetLamps.spots.push({ x: at.x, y: at.y, z: at.z, ground, head: part });
  });
  const spots = streetLamps.spots, canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ink = canvas.getContext('2d'), fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.18, 'rgba(255,255,255,0.72)'); fade.addColorStop(0.5, 'rgba(255,255,255,0.24)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  ink.fillStyle = fade; ink.fillRect(0, 0, 128, 128);
  const glow = new THREE.CanvasTexture(canvas);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: 0xffc080, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), Math.max(1, spots.length));
  const place = new THREE.Matrix4(), points = [];
  spots.forEach((spot, i) => { const wide = 2.6 * (spot.y - spot.ground) + 3; pools.setMatrixAt(i, place.makeScale(wide, 1, wide).setPosition(spot.x, spot.ground + 0.2, spot.z)); points.push(spot.x, spot.y - 0.1, spot.z); });
  pools.count = spots.length;
  pools.frustumCulled = false; pools.renderOrder = 2; pools.visible = false; pools.userData.everywhere = true;
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const halos = new THREE.Points(cloud, new THREE.PointsMaterial({ map: glow, color: 0xffc27a, size: 3.4, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halos.frustumCulled = false; halos.visible = false; halos.userData.everywhere = true;
  scene.add(pools, halos);
  streetLamps.pools = pools; streetLamps.halos = halos;
  for (let i = 0; i < 3; i++) { const light = new THREE.PointLight(0xffc88a, 0, 26, 1.7); light.userData.everywhere = true; scene.add(light); streetLamps.lights.push(light); }
  if (testView.has('lamps')) console.log(`TEST lamps: ${spots.length} found`);
}
function updateStreetLamps() {
  if (!streetLamps.pools) return;
  const night = 1 - (daylight.value - 0.14) / 0.86, on = THREE.MathUtils.smoothstep(night, 0.45, 0.8) * (1 - 0.6 * storm);
  streetLamps.pools.visible = streetLamps.halos.visible = on > 0.01;
  streetLamps.pools.material.opacity = 0.2 * on;
  streetLamps.halos.material.opacity = 0.75 * on;
  if (streetLamps.tick++ % 12 === 0) {                                        // the real light moves to whichever lamps are nearest him
    const here = player.group.position;
    for (const spot of streetLamps.spots) spot.far = Math.hypot(spot.x - here.x, spot.z - here.z) + Math.abs(spot.y - here.y - 5) * 2;
    streetLamps.near = [...streetLamps.spots].sort((a, b) => a.far - b.far).slice(0, 3);
  }
  streetLamps.lights.forEach((light, i) => {
    const spot = streetLamps.near?.[i];
    if (!spot || on <= 0.01) { light.intensity = 0; return; }
    const here = player.group.position, far = Math.hypot(spot.x - here.x, spot.z - here.z);
    light.position.set(spot.x, spot.y - 0.45, spot.z);
    light.intensity = 46 * on * (1 - THREE.MathUtils.smoothstep(far, 26, 44));  // (faded right out before it is handed on to another lamp)
  });
}
// --- Fighter jets: missiles -----------------------------------------------------------------------------
// Flying one of the fighters, left click fires a small missile from under a wing (left, then right). It flies
// straight ahead on a tail of flame and smoke and bursts on whatever it meets: the ground, a wall, the sea, somebody.
const rockets = [], bursts = [];
let rocketWait = 0, rocketSide = 1, rocketTold = null;
const rocketKit = { body: new THREE.MeshStandardMaterial({ color: 0xe8e6de, roughness: 0.5 }), tip: new THREE.MeshStandardMaterial({ color: 0xc0281e, roughness: 0.5 }), fire: new THREE.MeshBasicMaterial({ color: 0xffb040 }) };
function fireRocket() {
  if (!driving || !truck.army || !truck.flames || rocketWait > 0 || trip) return;
  rocketWait = 0.4;
  rocketSide = -rocketSide;
  const jet = truck.group, missile = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8).rotateX(Math.PI / 2), rocketKit.body), tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8).rotateX(Math.PI / 2), rocketKit.tip), fire = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.9, 8).rotateX(-Math.PI / 2), rocketKit.fire);
  tip.position.z = 0.8; fire.position.z = -1.05;
  for (let fin = 0; fin < 4; fin++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.24), rocketKit.body); blade.rotation.z = fin * Math.PI / 2; blade.position.z = -0.52; blade.position.x = Math.sin(fin * Math.PI / 2) * -0.1; blade.position.y = Math.cos(fin * Math.PI / 2) * 0.1; missile.add(blade); }
  missile.add(body, tip, fire);
  jet.updateMatrixWorld(true);
  missile.position.copy(jet.localToWorld(new THREE.Vector3(rocketSide * 2.6, 1.6, 1.2)));
  missile.quaternion.copy(jet.quaternion);
  missile.userData.everywhere = true;
  scene.add(missile);
  rockets.push({ mesh: missile, way: new THREE.Vector3(0, 0, 1).applyQuaternion(jet.quaternion).normalize(), speed: Math.max(40, truck.speed) + 120, life: 4, smoke: 0 });
  sfx('whoosh'); sfx('shot');
}
function burstAt(at, big = true) {
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: big ? 0xffc060 : 0xc8c8c8, transparent: true, opacity: big ? 0.95 : 0.4, depthWrite: false }));
  flash.position.copy(at);
  flash.userData.everywhere = true;
  scene.add(flash);
  bursts.push({ mesh: flash, age: 0, life: big ? 0.45 : 1.1, from: big ? 1.2 : 0.25, to: big ? 7 : 1.3, fade: big ? 0.95 : 0.4 });
  if (!big) return;
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0x2a2826, transparent: true, opacity: 0.7, depthWrite: false }));
  smoke.position.copy(at); smoke.userData.everywhere = true;
  scene.add(smoke);
  bursts.push({ mesh: smoke, age: 0, life: 2.6, from: 2, to: 9, fade: 0.7, rise: 2.2 });
  sfx('crash'); sfx('thunder');
  hitStop = Math.max(hitStop, 0.03);
  // Whoever is within seven metres is finished; so is he, if he is standing there.
  let killed = 0;
  const near = (one) => Math.hypot(one.group.position.x - at.x, one.group.position.z - at.z) < 7 && Math.abs(one.group.position.y - at.y) < 6;
  for (const one of [...npcs, ...(npcs.cashiers || []), ...(npcs.officers || [])]) if (!one.away && one.state !== 'dead' && !(one.dead > 0) && near(one)) { try { hitNpc(one, at, 9999, 'back'); killed++; } catch { /* (somebody who cannot be hurt) */ } }
  if (!driving && near(player)) hurtPlayer(70);
  noiseAt(npcs, at.x, at.z, 120);
  if (killed || (at.x < 1300 && at.y < 60)) policeKnow(killed ? 3 : 2);        // (far out at sea, nobody is there to mind)
}
function updateRockets(dt) {
  rocketWait -= dt;
  if (driving && truck.army && truck.flames) { if (rocketTold !== truck) { rocketTold = truck; toast('Fighter jet. Left click fires a missile.'); } } else rocketTold = null;
  for (let n = rockets.length - 1; n >= 0; n--) {
    const rocket = rockets[n], at = rocket.mesh.position, step = rocket.speed * dt;
    const wall = rayToObstacle(at, rocket.way, step);
    at.addScaledVector(rocket.way, Math.min(step, wall));
    rocket.life -= dt;
    rocket.smoke -= dt;
    if (rocket.smoke <= 0) { rocket.smoke = 0.03; burstAt(at, false); }                            // its trail
    const ground = Math.max(terrainAt(at.x, at.z), 0.1), person = [...npcs, ...(npcs.cashiers || [])].some((one) => !one.away && one.state !== 'dead' && Math.hypot(one.group.position.x - at.x, one.group.position.z - at.z) < 1.6 && at.y - one.group.position.y < 2.2 && at.y > one.group.position.y - 0.5);
    if (wall < step || at.y <= ground || rocket.life <= 0 || person) {
      at.y = Math.max(at.y, ground + 0.3);
      scene.remove(rocket.mesh);
      rockets.splice(n, 1);
      burstAt(at, true);
    }
  }
  for (let n = bursts.length - 1; n >= 0; n--) {
    const burst = bursts[n];
    burst.age += dt;
    const t = Math.min(1, burst.age / burst.life);
    burst.mesh.scale.setScalar(burst.from + (burst.to - burst.from) * (1 - (1 - t) * (1 - t)));
    burst.mesh.material.opacity = burst.fade * (1 - t);
    if (burst.rise) burst.mesh.position.y += burst.rise * dt;
    if (t >= 1) { scene.remove(burst.mesh); burst.mesh.geometry.dispose(); burst.mesh.material.dispose(); bursts.splice(n, 1); }
  }
}
const blobs = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ink = canvas.getContext('2d'), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(0,0,0,0.9)'); fade.addColorStop(0.45, 'rgba(0,0,0,0.5)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  ink.fillStyle = fade; ink.fillRect(0, 0, 64, 64);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 200);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.count = 0;
  scene.add(mesh);
  return mesh;
})();
const blobAt = new THREE.Matrix4(), blobSpot = new THREE.Vector3(), blobTurn = new THREE.Quaternion(), blobSize = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function updateBlobs() {
  const here = player.group.position;
  let used = 0;
  const lay = (x, y, z, wide, long, heading = 0) => {
    if (used >= 200 || Math.abs(x - here.x) > 70 || Math.abs(z - here.z) > 70) return;
    blobs.setMatrixAt(used++, blobAt.compose(blobSpot.set(x, y + 0.035, z), blobTurn.setFromAxisAngle(UP, heading), blobSize.set(wide, 1, long)));
  };
  if (player.group.visible && !driving && !boating && waterDepthAt(here) < 0.3) { const air = Math.max(0, here.y - floorAt(here)); lay(here.x, floorAt(here), here.z, 1 + air * 0.25, 1 + air * 0.25); } // (it spreads and stays on the ground when he jumps)
  for (const one of npcs) if (one.group.visible && !one.away) lay(one.group.position.x, one.group.position.y, one.group.position.z, one.state === 'dead' ? 1.5 : 0.95, one.state === 'dead' ? 1.5 : 0.95);
  for (const one of npcs.cashiers || []) if (one.group.visible && !one.spot?.swimmer) lay(one.group.position.x, one.group.position.y, one.group.position.z, 0.95, 0.95);
  for (const one of npcs.officers || []) if (one.group.visible) lay(one.group.position.x, one.group.position.y, one.group.position.z, 0.95, 0.95);
  const under = (car, hw, hl) => { if (car.group.visible && car.group.position.y > -5) lay(car.group.position.x, car.group.position.y, car.group.position.z, hw * 2 + 1.0, hl * 2 + 1.1, car.group.rotation.y); };
  for (const car of vehicles) if (!car.plane) under(car, car.size?.hw || (car.scooter || car.bike ? 0.25 : 0.95), car.size?.hl || (car.scooter || car.bike ? 0.8 : 2.5));
  for (const car of traffic) under(car, 0.93, 2.3);
  for (const car of islandTraffic) under(car, car.bike ? 0.25 : 0.93, car.bike ? 0.8 : 2.3);
  blobs.count = used;
  blobs.instanceMatrix.needsUpdate = true;
  blobs.material.opacity = 0.3 + 0.3 * daylight.value;
}
// --- A camera that somebody is holding --------------------------------------------------------------------
// It is never perfectly still. It drifts a little, as a camera in the hand does; it rises and falls with each step and
// more when running; it dips when he lands; in a car it trembles at speed, and jolts when the car hits something.
const hand = { at: 0, x: 0, z: 0, pace: 0, stride: 0, kick: 0 };
const seaProbe = new THREE.Vector3();
function holdCamera(p) {
  const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0.001, now - hand.at));
  hand.at = now;
  const moved = Math.hypot(p.x - hand.x, p.z - hand.z);
  hand.x = p.x; hand.z = p.z;
  hand.pace += ((moved < 3 ? moved / dt : 0) - hand.pace) * Math.min(1, 6 * dt);
  const onFoot = !driving && !boating && !trip, steady = 1 - 0.75 * (player.aim || 0); // (taking aim, he holds it still)
  let rise = 0, aside = 0, roll = 0, pitch = 0, yaw = 0;
  const drift = (onFoot ? 0.3 : 0.12) * steady;
  roll += (Math.sin(now * 0.83) + Math.sin(now * 1.31 + 1.7) * 0.6) * 0.0032 * drift;
  pitch += (Math.sin(now * 0.71 + 0.4) + Math.sin(now * 1.57) * 0.5) * 0.0028 * drift;
  yaw += (Math.sin(now * 0.53 + 2) + Math.sin(now * 1.13) * 0.5) * 0.0028 * drift;
  if (onFoot) {
    const walk = Math.min(1, hand.pace / 1.5), run = THREE.MathUtils.clamp((hand.pace - 2.5) / 3, 0, 1), sway = walk * (0.006 + 0.009 * run) * steady;
    if (player.onGround) hand.stride += hand.pace * dt * 4.2;
    rise += Math.sin(hand.stride * 2) * sway - (player.land || 0) * 0.06;
    aside += Math.sin(hand.stride) * sway * 0.4;
    roll += Math.sin(hand.stride) * 0.001 * walk * (1 + run) * steady;
  } else if (driving && !truck.plane && !truck.ferry) {
    const rattle = Math.min(1, Math.abs(truck.speed) / 30) ** 2;
    rise += (Math.sin(now * 31) + Math.sin(now * 47 + 1)) * 0.0015 * rattle;
    roll += Math.sin(now * 23) * 0.0005 * rattle;
    if ((truck.bump || 0) > 2.5) hand.kick = Math.max(hand.kick, Math.min(1, truck.bump / 14));
  }
  hand.kick = Math.max(0, hand.kick - dt * 3);
  if (hand.kick > 0) { const jolt = hand.kick * hand.kick; rise += Math.sin(now * 55) * 0.03 * jolt; roll += Math.sin(now * 43) * 0.012 * jolt; pitch += 0.02 * jolt; }
  camera.position.y += rise;
  camera.position.x += Math.cos(cam.yaw) * aside;
  camera.position.z -= Math.sin(cam.yaw) * aside;
  camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll);
}
// Speed pushes you back in your seat: the faster the car goes, and the harder it is pulling away, the further the
// camera drops behind it, and the wider it sees. It closes up again as the car slows.
const carPull = { amount: 0, speed: 0, at: 0 };
function pullBack() {
  const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0.001, now - carPull.at));
  carPull.at = now;
  const inCar = driving && !truck.plane && !truck.ferry, pace = inCar ? Math.abs(truck.speed) : 0;
  const gain = Math.max(0, (pace - carPull.speed) / dt);                       // how hard it is speeding up
  carPull.speed = pace;
  const want = inCar ? Math.min(1, pace / 34) ** 1.4 * 0.75 + Math.min(1, gain / 10) * 0.45 * Math.min(1, pace / 6) : 0;
  carPull.amount += (Math.min(1.1, want) - carPull.amount) * Math.min(1, (want > carPull.amount ? 2.2 : 1.4) * dt);
  const fov = 60 + 11 * carPull.amount;
  if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  return carPull.amount;
}
function updateCamera() {
  const p = player.group.position, pulled = pullBack();
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw); // camera right

  // Point the camera looks at: the character's upper back, nudged sideways.
  const height = boating ? (boating.fishing ? 3.4 : 1.9) : driving ? (truck.plane || truck.ferry ? 3.2 : 1.9) : cam.height - crouchDrop(player); // camera dips when crouching
  // Aiming pulls the camera in closer and further over the shoulder.
  const shoulder = driving || boating ? 0 : cam.shoulder + 0.2 * player.aim;
  const distance = boating ? cam.distance * (boating.fishing ? 4.4 : 1.7) : driving ? cam.distance * (truck.plane || truck.ferry ? truck.camFar || 5.2 : 2.1 * (1 + 0.32 * pulled)) : cam.distance * (1 - 0.4 * player.aim); // further back to fit the truck in
  lookAt.set(p.x + rx * shoulder, p.y + height, p.z + rz * shoulder);

  const flat = Math.cos(cam.pitch) * distance;
  camera.position.set(
    lookAt.x + Math.sin(cam.yaw) * flat,
    Math.max((player.dive || 0) > 0.4 ? 0.6 - seaBedAt(p) : 0.3, lookAt.y + Math.sin(cam.pitch) * distance), // never below ground (or, when he dives, below the sea bed)
    lookAt.z + Math.cos(cam.yaw) * flat
  );
  // Indoors, stay under the ceiling.
  camera.position.y = Math.max(camera.position.y, terrainAt(camera.position.x, camera.position.z) + 0.5); // (on a hillside, not inside it)
  camera.position.y = Math.min(camera.position.y, ceilingAt(p) - 0.25);
  // Don't let a wall come between the camera and the character: move in closer instead.
  camToLook.copy(camera.position).sub(lookAt);
  const wanted = camToLook.length();
  camToLook.divideScalar(wanted);
  const clear = Math.min(rayToObstacle(lookAt, camToLook, wanted), roomLimit(p, lookAt, camToLook, wanted));
  if (clear < wanted) camera.position.copy(lookAt).addScaledVector(camToLook, Math.max(0.25, clear - 0.2));
  camera.lookAt(lookAt);
  holdCamera(p);
  updateBlobs();
  updateStreetLamps();
  updateCharacter();
  if (testView.get('cells') !== 'off') { camera.updateMatrixWorld(); updateCells(camera); } // (whatever is out of view is put away: see batch.js)
}

// --- Picture: vintage film grade --------------------------------------------
const { composer, vintage, bloom } = createComposer(renderer, scene, camera);
const setEnvironment = createEnvironment(renderer, scene);

// --- Resize + loop ----------------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const aimDir = new THREE.Vector3(), aimPoint = new THREE.Vector3();
// ?npc stands one person right in front of the crosshair, for checking shooting works
// (a woman, or a man with ?npc&man).
const npcs = createNpcs(scene, MAP_SIZE / 2, testView.has('npc') ? new THREE.Vector3(0.75, 0, -5) : null, testView.has('man') ? 'man' : 'woman',
  [{ x: 20.65, z: -22.1, facing: Math.PI / 2 },   // the cashier behind the counter in Sunny's Mart
   { x: 51.0, z: -26.6, facing: Math.PI / 2 },     // the one in the Gator Gas kiosk
   gunShop.userData.cashier,
   policeStation.userData.officer,
   miamiPD.userData.officer, miamiPD.userData.guard, ...miamiPD.userData.prisoners, // Miami's desk officer, the cell guard, and the prisoners
   gatorBank.userData.teller, VAULT_PEOPLE.stranger, VAULT_PEOPLE.lenny, ...VAULT_PEOPLE.holders, // the bank teller, and the six people in the vault job
   { x: 500, z: 13.2, facing: Math.PI, name: 'Dr Rivera', special: true, dye: 'doctor', say: 'Press E and I will take a look at you.' }, // the doctor in Miami General Hospital
   ...airport.swimmers, ...[[990, -52, 'Brad'], [1002, -16, 'Kayla'], [984, 20, 'Marcus'], [1010, 44, 'Jess']].map(([x, z, name], i) => ({ x, z, facing: 0, name, woman: i % 2 === 1, swimmer: true })), // people swimming, off Jamaica and off Miami beach
   cuba.barman, ...cuba.people, ...bahamas.people,                                    // the barman on the plaza in Cuba
   ...airport.builders,                            // the two builders in Kingston
   airport.police.officer, ...airport.police.prisoners, // Kingston's desk sergeant and the four prisoners in its cells
   ...army.soldiers, lab.keeper,                               // the soldiers at Fort Gator
   clothesShop.keeper,                             // Coco, behind the counter at Threads
   burgerBar.keeper, ...burgerBar.diners,          // Marco at the counter in Snappy's, and two people eating
   prison.cook, prison.guard, ...INMATES,          // the prison's cook, a guard and seven inmates
   ...idlers,                                      // people sitting on benches, on their phones, waiting with shopping
   MIRAGE.barman, ...MIRAGE.people,                // the barman, the dancers and the drinkers in Mirage
   ...football.spots,                              // the five footballers on the pitch inside the track
   airport.track.coach, ...airport.track.runners,  // the coach and the five other sprinters at the track
   BIGGS, BENNY, CUSTOMS,                          // the cigarette run: the man with the crates, the buyer, and the customs officer
   ...airport.barPeople, ...airport.shopPeople,    // (and the shopkeepers, the jerk chef and the pastor)
   //                           // the barman and the regulars at the beach bar on Jamaica
   airport.clerk, ...airport.stations.filter((one) => one.seller).map((one) => one.seller), airport.ferry.seller, // the people who sell plane tickets, and the ferry captain
                                    // the check-in desk at the airport
   garage.mechanic, barberShop.barber,             // the mechanic and the barber on Brew St
   seaParts.guard.post,                            // the lifeguard on the beach
   fightClub.bookie,                               // the bookie at the Fight Club
   beerShop.userData.cashier,                      // the cashier in the beer shop
   city.casino.dealer,                             // the croupier at the roulette table
   city.casino.cashier],                           // and the cashier in the casino's cage
  [...policeStation.userData.posts, ...miamiPD.userData.posts, ...airport.police.posts, ...cuba.police.posts]);                // and the officer at the police station's front desk                       // and Big Al, behind the gun shop counter
if (testView.has('npcpace')) npcDebug.pace = Number(testView.get('npcpace')); // hold NPCs in walk (1) or run (2)
if (testView.has('greet')) npcDebug.greet = true; // everybody he comes near walks over to talk
if (testView.has('fidget')) npcDebug.fidget = testView.get('fidget'); // everybody does this one, over and over
let hitFlash = 0; // the crosshair turns red for a moment when a shot hits someone

// Being hit: his head snaps round, the view jolts and the screen edges flash red.
// A punch also knocks him flat on his back.
if (testView.has('stay')) player.freezeDown = Number(testView.get('stay')) || 1; // ?stay=2 freezes a knock-down 2 seconds in, to check the pose
let hurt = 0;
const hurtOverlay = document.getElementById('hurt');
function onStrike(kind, npc) {
  if (dodgedIt()) return;                     // H, at just the right moment: it goes over his head
  if (npc.mugger) { // a knife, not a fist
    if (driving || boating) return;
    if (health <= 38) deathCause = 'A mugger stabbed you to death for the money in your pockets.';
    bleed();
    sfx('whoosh');
    toast('The knife goes in. Fight back or run!');
    return hurtPlayer(38);
  }
  if (bout && npc === bout.npc) return boxingHit(npc); // in the ring it is only boxing
  if (driving || boating) return; // safe inside the truck or out on the water
  player.slap = 1;
  hurt = 1;
  if (!testView.has('sim')) hitStop = kind === 'punch' ? 0.07 : kind === 'jab' ? 0.025 : 0.04;
  cam.yaw += kind === 'punch' ? 0.2 : kind === 'jab' ? (Math.random() - 0.5) * 0.12 : 0.1; // (a flurry of jabs rattles the view about; it does not spin it round)
  if (kind === 'punch') { knockDown(player, npc.group.position); if (Math.random() < 0.12) breakBone('arm'); }
  if (testView.has('slap')) console.log(`TEST ${kind} landed`);
}
if (testView.has('gun')) gun.equipped = true;
if (testView.get('gun') === 'camo') setWeapon(gun, 'camo'); // ?gun=camo starts with the special rifle
if (testView.has('gunshow')) { // a big copy of the gun, side-on, for checking the model
  const display = createDisplayGun(renderer);
  display.scale.setScalar(5);
  display.position.set(0.1, 1.15, 1.2);
  display.rotation.y = Number(testView.get('gunshow')) || Math.PI / 2;
  scene.add(display);
}

const clock = new THREE.Clock();
let gameTime = 0;

// Move the whole game forward by `dt` seconds.
function step(dt) {
  gameTime += dt;
  updateTalk(dt);
  const time = gameTime;

  const input = {
    x: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + (testView.has('walk') || testView.has('run') ? 1 : 0),
    z: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || testView.has('run'),
    jump: keys.has('Space') || testView.has('jump'),
    crouch: keys.has('KeyC') || testView.has('crouch'),
    smoke: smokeDrag,
    surface: breath <= 0, // out of air: he has to come up
    lift: drinking > 0 ? drinkLift : undefined,
    tilt: drinkTilt,
    lockFacing: facingLocked,
  };

  if (gameTime - dodgeAt >= 0 && gameTime - dodgeAt < 0.3) input.crouch = true; // ducking a punch
  // Punching. The fist lands part-way through the swing, on whoever is right in front of him.
  if (testView.has('punch')) punchQueued = true;
  if (punchQueued && punchTime <= 0 && !driving && !boating && player.downTime < 0 && !shopOpen && !martOpen && !casinoOpen && !atmOpen && !boxOpen && kickTime <= 0 && throwTime <= 0) {
if (gameTime - lastPunchAt > 1.5) comboStep = 0; // a fresh flurry always opens with the jab
    nextHand = COMBO[comboStep % COMBO.length];
    comboStep++;
    punchHand = knifeOut ? 'right' : testView.get('punch') || nextHand; // the knife is in his right hand (?punch=right holds one hand, for checking the pose)
    punchTime = punchTotal = PUNCHES[punchHand].time * (1 - 0.05 * stats.boxing); // Boxing: faster punches
    punchLanded = false;
    // Whoever he is swinging at: the nearest person in front of where he is looking. He turns to them and closes the last step.
    punchAt = null;
    if (!workout) {
      let near = 2.5;
      for (const npc of targets()) {
        if (npc.state === 'dead') continue;
        const dx = npc.group.position.x - player.group.position.x, dz = npc.group.position.z - player.group.position.z, far = Math.hypot(dx, dz);
        if (far < near && far > 0.01 && Math.abs(npc.group.position.y - player.group.position.y) < 1 && (dx * aimDir.x + dz * aimDir.z) / far > 0.25) { near = far; punchAt = npc; }
      }
    }
    lastPunchAt = gameTime;
    guardTime = punchTotal + 1.1;
  }
  punchQueued = false;
  guardTime -= dt;
  guardBlend += ((guardTime > 0 ? 1 : 0) - guardBlend) * Math.min(1, 12 * dt);
  const fight = { guard: guardBlend, left: 0, right: 0 };
  if (guardBlend > 0.01) input.fight = fight;
  if (punchTime > 0) {
    punchTime -= dt;
    const t = Math.min(1, 1 - punchTime / punchTotal);
fight[punchHand] = testView.has('hold') ? 1 : swingOf(t); // back, out fast, held, and back slower
    input.punch = testView.has('hold') ? 0 : 1; // he turns to face where the camera looks
    if (punchAt && punchAt.state !== 'dead' && t < 0.6) { // (or to whoever he is hitting, stepping in to arm's length as he throws it)
      const here = player.group.position, dx = punchAt.group.position.x - here.x, dz = punchAt.group.position.z - here.z, far = Math.hypot(dx, dz);
      let turn = Math.atan2(dx, dz) - player.group.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      player.group.rotation.y += turn * Math.min(1, 16 * dt);
      input.lockFacing = true;
      if (t < LANDS && far > 1.05 && far < 3) { const stepIn = Math.min(far - 1.05, 5.5 * dt); here.x += dx / far * stepIn; here.z += dz / far * stepIn; }
    } else if (!punchAt && !workout && t > 0.16 && t < LANDS) { // nobody there: he still steps into it
      player.group.position.x += Math.sin(player.group.rotation.y) * 0.7 * dt; player.group.position.z += Math.cos(player.group.rotation.y) * 0.7 * dt;
    }
    if (!punchLanded && t > LANDS) {
      punchLanded = true;
      const at = player.group.position, facing = player.group.rotation.y, blow = PUNCHES[punchHand];
      let target = null, reach = punchHand === 'left' ? 1.95 : punchHand === 'right' ? 1.85 : 1.55; // (the jab is the long one; a hook is thrown in close)
      for (const npc of targets()) {
        if (npc.state === 'dead') continue;
        const dx = npc.group.position.x - at.x, dz = npc.group.position.z - at.z, distance = Math.hypot(dx, dz);
        if (distance < reach && (dx * Math.sin(facing) + dz * Math.cos(facing)) / distance > 0.4) { reach = distance; target = npc; }
      }
      // With nobody in reach, a punch can still flatten an iguana at his feet.
      const lizardInReach = target ? null : iguanas.find((i) => i.state !== 'dead' && i.state !== 'gone' && Math.hypot(i.group.position.x - at.x, i.group.position.z - at.z) < 1.3);
if (lizardInReach) { killIguana(lizardInReach); playStrike('punch'); }
      const pane = target || lizardInReach ? null : screenInReach();
      if (pane) { hitScreen(pane); playStrike('punch'); if (!knifeOut) hurtPlayer(2); } // (a bare fist on glass stings)
      if (!target && !lizardInReach && !pane) sfx('whoosh');                            // a miss: nothing but the air
      if (target && !knifeOut && dodgeNpc(target, at)) { target = null; sfx('whoosh'); } // they swayed out of the way: nothing but air
      const blocked = !!target && !knifeOut && guardNpc(target);                         // they got their arms up: most of it is lost
      if (target && !testView.has('sim')) hitStop = blocked ? 0.03 : blow.stop;
      if (target) {
        ruSay(RU_HIT, 0.45); const knockedOut = hitNpc(target, at, ringBlow(target, (knifeOut ? 75 : blow.damage * FIST) * (blocked ? 0.25 : 1) * (1 + 0.15 * stats.strength) * (ill.arm ? 0.4 : 1)), punchHand === 'hook' ? 'side' : 'back'); // Strength: harder punches (and stabs)
        if (!knockedOut && !blocked) reactNpc(target, at, punchHand === 'hook' ? 'side' : 'head', punchHand === 'left' ? 0.7 : 1.1);
        if (knifeOut) { // a stab draws blood
          stabMark(target, at);
          const wound = target.group.position;
          emitBloodMist(gun, mistSpot.set(wound.x, wound.y + 1.2, wound.z));
          stainGround(wound.x + (Math.random() - 0.5) * 0.5, wound.y, wound.z + (Math.random() - 0.5) * 0.5, 0.14 + Math.random() * 0.14);
        }
        playStrike(blocked ? 'block' : knifeOut ? 'punch' : blow.sound);
        if (!blocked) bloody(target);
        if (!blocked && !knifeOut && punchHand !== 'left' && (knockedOut || Math.random() < 0.28) && (target.teethOut = (target.teethOut || 0) + 1) <= 3) spitTeeth(target, at); // a heavy one loosens teeth
        if (knockedOut && !testView.has('sim')) { // the one that puts them down: everything stops for it, and then the body hits the ground
          hitStop = 0.16;
          cam.yaw += (Math.random() < 0.5 ? -1 : 1) * 0.03;
          playStrike('heavy');
          setTimeout(() => sfx('land'), 430);
        }
        if (knockedOut && !inRing(target)) dropCash(target.group.position, target.gang ? [10, 20, 50][Math.floor(Math.random() * 3)] : undefined);
        if (!isBad(target) && !inRing(target)) commitCrime(); // (a bout in the ring is legal)
        if (testView.has('npc')) console.log(knockedOut ? 'TEST punch knocked out' : 'TEST punch landed on npc');
      }
    }
  }

  player.lieScale = 1 - 0.09 * stats.toughness; // Toughness: less time on the floor after a knock-down

  // Training at the gym: he stays put at the equipment and works out for a few seconds.
  if (testView.has('train') && !workout && player.bones) { // ?train=bag, weights or bench starts a workout straight away
    workout = { station: gym.stations.find((s) => s.kind === testView.get('train')), time: 0 };
  }
  if (workout) {
    const { station } = workout, t = workout.time += dt;
    Object.assign(input, { x: 0, z: 0, sprint: false, jump: false, crouch: false, lockFacing: true });
    player.group.rotation.y = station.kind === 'bench' ? 0 : station.facing;
    if (station.kind === 'bag') {
      punchQueued = true;            // a steady stream of jabs and rights
      station.sway = 1;
    } else if (station.kind === 'weights') {
      input.fight = { guard: 0.5 - 0.5 * Math.cos(t * 4.2), left: 0, right: 0 };   // curls: fists up to the chin and down
    } else {
      input.lie = true;
      const press = 0.5 - 0.5 * Math.cos(t * 3.4);                                 // the bar goes down to his chest and back up
      input.fight = { guard: 1, left: press, right: press };
    }
    if (t >= WORKOUT_TIME && !testView.has('train')) finishWorkout();
  }

  // Where the crosshair points: the spot the camera is looking at, on the
  // ground if it's looking down, otherwise far off in the distance.
  camera.getWorldDirection(aimDir);
  let reach = 300, hitsGround = false;
  if (aimDir.y < -0.001 && -camera.position.y / aimDir.y < reach) {
    reach = -camera.position.y / aimDir.y;
    hitsGround = true;
  }
  // Bullets go straight through walls, windows and anything else that is built: only the ground stops them.
  const struck = findNpcHit(targets(), camera.position, aimDir, reach);
  if (struck) {
    reach = struck.distance;
    hitsGround = false;
  }
  const lizard = findIguanaHit(iguanas, camera.position, aimDir, reach); // an iguana in the way is hit first
  if (lizard) {
    reach = lizard.distance;
    hitsGround = false;
  }
  aimPoint.copy(camera.position).addScaledVector(aimDir, Math.max(reach, cam.distance + 2));

  // Shooting raises the arm first, then fires once it is up.
  aimTimer -= dt;
  if (shotQueued || testView.has('fire')) aimTimer = 0.9;
  input.aim = !driving && !boating && gun.equipped && (aimHeld || aimTimer > 0 || testView.has('aim'));
  input.aimPoint = aimPoint;
  input.kick = gun.kick;
  // The camo rifle fires ten rounds each time: the first here, and nine more close behind it.
  burstWait -= dt;
  const nextRound = burstLeft > 0 && burstWait <= 0 && gun.kind === 'camo' && gun.equipped;
  if (nextRound) { burstLeft--; burstWait = 0.07; gun.cooldown = 0; }
  if (gun.kind !== 'camo' || !gun.equipped) burstLeft = 0;
  if ((nextRound || ((shotQueued || testView.has('fire')) && burstLeft <= 0 && player.aim > 0.8)) && fireGun(gun, aimPoint, hitsGround)) {
    shotQueued = false;
    if (gun.kind === 'camo' && !nextRound) { burstLeft = 9; burstWait = 0.07; }
    shotsFired();
    { const pane = screenShot(camera.position, aimDir, Math.min(struck ? struck.distance : 300, gun.range || 120)); if (pane) hitScreen(pane); }
    // It also drops shop staff, guards and prisoners: whoever is nearest the line of fire.
    const staff = gun.kind === 'camo' && !(struck && struck.distance <= gun.range) ? (npcs.cashiers || []).find((one) => {
      if (one.dead > 0) return false;
      const along = toStaff.set(one.group.position.x, one.group.position.y + 1.1, one.group.position.z).sub(camera.position).dot(aimDir);
      return along > 0 && along < reach + 0.6 && toStaff.addScaledVector(aimDir, -along).length() < 0.55;
    }) : null;
    if (staff) { strangle(staff, player.group.position); hitFlash = 0.15; commitCrime(1, true); if (staff.spot?.rifle) { const mate = (npcs.cashiers || []).find((one) => one !== staff && one.spot?.rifle && one.dead <= 0 && Math.hypot(one.group.position.x - staff.group.position.x, one.group.position.z - staff.group.position.z) < 80); if (mate) speak(mate, any(['Man down! Man down!', 'Sniper! Get to cover!', 'We are taking fire!']), 3); } }
    const dogStruck = findDogHit(dogs, camera.position, aimDir, Math.min(reach, gun.range));
    if (dogStruck && (!struck || dogStruck.distance < struck.distance)) { // a dog was in the way
      hurtDog(dogStruck.dog, gun.damage);
      hitFlash = 0.15;
      if (!dogStruck.dog.breed.hostile) commitCrime(1, true); // shooting somebody's pet is a crime; a guard dog is self-defence
    } else if (lizard && lizard.distance <= gun.range) {
      killIguana(lizard.iguana);
      hitFlash = 0.15;
    } else if (struck && struck.distance <= gun.range) {
      const high = struck.height ?? 1.2, part = high > 1.48 ? 'head' : high < 0.82 ? 'leg' : Math.random() < 0.35 ? 'arm' : 'body'; // where it went in
      let killed = hitNpc(struck.npc, player.group.position, gun.damage * (part === 'head' ? 2.5 : part === 'leg' || part === 'arm' ? 0.8 : 1));
      { const spot = struck.npc.group.position; emitBloodMist(gun, mistSpot.set(spot.x, spot.y + high, spot.z)); stainGround(spot.x + (Math.random() - 0.5) * 0.6, spot.y, spot.z + (Math.random() - 0.5) * 0.6, 0.1 + Math.random() * 0.15); }
      if (!killed) woundNpc(struck.npc, part, player.group.position);
      if (!bleeders.includes(struck.npc)) { struck.npc.blowAt = gameTime; bleeders.push(struck.npc); }
      // ?npc=kill makes the first hit count twice, to check the fall without waiting for a second shot.
      if (testView.get('npc') === 'kill') killed = hitNpc(struck.npc, player.group.position) || killed;
      hitFlash = 0.15;
      if (killed) dropCash(struck.npc.group.position, struck.npc.gang ? [10, 20, 50][Math.floor(Math.random() * 3)] : undefined);
      if (!isBad(struck.npc)) (struck.npc.officer ? policeKnow : commitCrime)(killed ? (struck.npc.officer ? 3 : 2) : 1, true); // the police don't mind what happens to gang members, muggers or anybody attacking him
      if (testView.has('npc')) console.log(killed ? 'TEST npc killed' : 'TEST npc hit');
    }
  }
  hitFlash -= dt;
  crosshair.style.background = hitFlash > 0 ? '#e0452f' : '';
  hurt = Math.max(0, hurt - dt * 1.8);
  hurtOverlay.style.opacity = hurt * hurt;
  // ?slap makes the first NPC angry straight away, to check the slap without shooting.
  if (testView.has('slap') && npcs.length && !npcs[0].provoked) {
    npcs[0].provoked = true;
    provokeNpc(npcs[0]);
  }
  if (!gun.equipped || player.downTime >= 0) shotQueued = false; // no shooting while knocked down
  crosshair.style.display = gun.equipped && !driving && !boating ? 'block' : 'none';

  if (testView.has('drive') && !driving && player.bones) toggleDriving(); // ?drive starts at the wheel with the pedal down
  if (testView.has('rent') && !updateRental.tried && player.bones) { updateRental.tried = true; setPhone(true); rentApp(); if (testView.get('rent') !== 'menu') rentIt(rentMenu[Number(testView.get('rent')) || 0]); } // ?rent=0 hires the nearest thing
  if (testView.has('arcade') && !playArcade.tested && player.bones) { playArcade.tested = true; arcadeGames.start(Number(testView.get('arcade')) || 0); (testView.get('keys') || '').split(',').filter(Boolean).forEach((code, i) => setTimeout(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code })); window.dispatchEvent(new KeyboardEvent('keyup', { code })); }, 600 + i * 500)); } // ?arcade=1 starts the second machine's game
  if (testView.has('ferry') && !trip && !boardFerry.tested && player.bones) { boardFerry.tested = true; boardFerry(); } // ?ferry buys a ticket and sails
  if (testView.has('sail') && !boating && player.bones) { boating = lake.boats[0]; } // ?sail starts in a boat with the throttle open
  updateLake(lake, time, dt, boating, { throttle: testView.has('sail') ? 1 : input.z, steer: testView.has('sail') ? 0.25 : -input.x, cut: input.jump });
  updateJetSkis(seaParts, time, dt, boating, { throttle: testView.has('ski') ? 1 : input.z, steer: testView.has('ski') ? 0.12 : -input.x, brake: input.jump });
  updateFishingBoat(seaParts, time, dt, boating, { throttle: testView.has('trawl') ? 1 : input.z, steer: testView.has('trawl') ? 0.3 : -input.x, cut: input.jump });
  if (testView.has('anchor') && boating?.fishing && boating.group.position.x > seaParts.shoreX + 150) { // ?trawl&anchor: sail out, then leave the wheel
    boating.speed = 0;
    toggleDriving();
    step.anchored = true;
  }
  if (testView.has('trawl') && !boating && !step.anchored && player.bones) { boating = seaParts.fishing; castOff(seaParts); } // ?trawl starts at the fishing boat's wheel, under way
  if (testView.has('ski') && !boating && player.bones) boating = seaParts.skis[Number(testView.get('ski')) || 0]; // ?ski starts on a jet ski at full throttle (?ski=4 for a speed boat)
  if (boating) {
    // He stands in the boat, which carries him (and the camera) along.
    // He sits on the stern bench with a hand on the tiller.
    const at = boating.group.position;
    player.group.position.set(
      at.x + Math.sin(boating.heading) * (boating.seat ?? SEAT).back,
      at.y + (boating.seat ?? SEAT).height + 0.1 - (HIP_HEIGHT - SIT_DROP),
      at.z + Math.cos(boating.heading) * (boating.seat ?? SEAT).back
    );
    player.group.rotation.set(0, boating.heading, 0);
    sitPlayer(player, dt, !!boating.stand);
    if (Math.abs(boating.speed) > 1) {
      let turn = boating.heading + Math.PI - cam.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      cam.yaw += turn * Math.min(1, 2 * dt);
    }
  } else if (driving) {
    if (truck.autopilot) flyTrip(dt);
    else if (truck.plane) {
      // Flying: W and S work the throttle, A and D turn, Shift pulls the nose up, C pushes it down, Space brakes on the ground.
      const ended = updatePlane(truck, { throttle: testView.has('plane') ? 1 : input.z, steer: -input.x, up: input.sprint || testView.has('climb'), down: input.crouch, handbrake: input.jump }, dt, MAP_SIZE / 2);
      // Coming in to land: the first time on each approach, a word about what the beeping means; and a shout if he is dropping like a stone.
      if (truck.approach && !truck.toldApproach) { truck.toldApproach = true; toast('Coming in to land. BEEP · BEEP · BEEP: the lower you are, the faster it comes. Ease off the throttle and let her down gently.'); }
      if (!truck.approach && (truck.height > 60 || truck.height < 0.1)) truck.toldApproach = false;
      if (truck.approach === 'hard' && gameTime - (truck.toldHard ?? -9) > 3.5) { truck.toldHard = gameTime; toast('TOO FAST! PULL UP! (hold Shift)'); }
      if (ended && !downed) {
        const wreck = truck;
        sfx('crash');
        deathCause = ended === 'ditch' ? `You put the ${wreck.name} in the water.` : `You crashed the ${wreck.name}.`;
        hurtPlayer(9999);
        setTimeout(() => resetPlane(wreck), 1400); // a new one is wheeled out
      }
    } else updateTruck(truck, { throttle: runsDry(truck) ? 0 : testView.has('drive') ? 1 : input.z, steer: -input.x, handbrake: input.jump }, dt, MAP_SIZE / 2);
    burnFuel(truck, dt);
    if (driving && truck.board) rideSlope(truck, dt);
    if (driving) player.group.position.copy(truck.group.position); // the rest of the world follows the truck (unless a flight has just let him off)
    if (driving && truck.ferry) { // a ferry passenger stands out on the fore deck
      player.group.visible = true;
      player.group.position.x += Math.sin(truck.heading) * 8.5;
      player.group.position.z += Math.cos(truck.heading) * 8.5;
      player.group.position.y += 1.66;
      player.group.rotation.set(0, truck.heading, 0);
    }
    if (driving && !truck.plane && !truck.ferry) { // red lights are for him too
      const carX = truck.group.position.x;
      if (redWatch.car === truck && Math.abs(truck.speed) > 4 && ranRed(redWatch.x, carX, truck.group.position.z)) ranRedLight();
      redWatch.car = truck; redWatch.x = carX;
    }
    if (driving && truck.bike) { // on a motorbike he can be seen, sitting astride it
      player.group.visible = true;
      player.group.position.x -= Math.sin(truck.heading) * 0.22;
      player.group.position.z -= Math.cos(truck.heading) * 0.22;
      player.group.position.y += 0.8 - (HIP_HEIGHT - SIT_DROP);
      player.group.rotation.set(0, truck.heading, truck.group.rotation.z);
      sitPlayer(player, dt, false);
    }
    // The camera swings round to stay behind the truck.
    if (Math.abs(truck.speed) > 1.5) {
      let turn = truck.heading + Math.PI - cam.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      cam.yaw += turn * Math.min(1, 2.5 * dt);
    }
    // Anyone in the way gets run over.
    if ((Math.abs(truck.speed) > 3 || truck.bump > 3) && !(truck.plane && truck.group.position.y > 1.5)) {
      // ...and that goes for the people who stand in one place too: shopkeepers out on the pavement, people waiting
      // on benches or looking at their phones, soldiers, police officers at their posts.
      const way = Math.sign(truck.speed || 1) * 1.6, noseX = truck.group.position.x + Math.sin(truck.heading) * way, noseZ = truck.group.position.z + Math.cos(truck.heading) * way;
      for (const one of npcs.cashiers || []) {
        if (one.dead > 0 || one.spot?.swimmer || Math.abs(one.group.position.y - truck.group.position.y) > 1.5) continue;
        if (Math.hypot(one.group.position.x - noseX, one.group.position.z - noseZ) < 2.0) { one.dead = 120; one.fall = 0; sfx('thud'); commitCrime(); headsTurn(); }
      }
      for (const cop of npcs.officers || []) {
        if (cop.state === 'dead' || Math.hypot(cop.group.position.x - noseX, cop.group.position.z - noseZ) > 1.7) continue;
        for (let blow = 0; blow < 3; blow++) hitNpc(cop, truck.group.position);
        policeKnow(2);
      }
      for (const npc of npcs) {
        if (npc.state === 'dead') continue;
        const ahead = Math.sign(truck.speed) * 1.6;
        const dx = npc.group.position.x - (truck.group.position.x + Math.sin(truck.heading) * ahead);
        const dz = npc.group.position.z - (truck.group.position.z + Math.cos(truck.heading) * ahead);
        if (Math.hypot(dx, dz) < 1.5) {
          for (let blow = 0; blow < 3; blow++) hitNpc(npc, truck.group.position);
          commitCrime();
        }
      }
    }
  } else {
    updateStrangle(dt, input);
    updateMelee(dt, input);
    updatePlayer(player, input, cam.yaw, dt, MAP_SIZE / 2);
    if (player.hitWall) { player.hitWall = false; sfx('bump'); } // ran flat out into something solid
    if (player.fell > 15 && !downed) { // a long way down: it hurts, and from high enough it kills
      const harm = Math.round((player.fell - 15) * 5);
      sfx('land');
      hurtPlayer(harm);
      if (harm >= 8) toast(harm >= 40 ? 'You hit the ground very hard.' : 'You land badly. That hurt.');
    }
    player.fell = 0;
    keepSolid();
  }
  speedo.style.display = driving || boating ? 'block' : 'none';
  if (driving || boating) speedo.textContent = (driving && usesFuel(truck) ? fuelGauge(truck) + '  ·  ' : '') + `${Math.round(Math.abs((boating || truck).speed) * 2.237)} mph` + (driving && truck.plane ? ` · ${Math.round(truck.group.position.y * 3.28)} ft · throttle ${Math.round(truck.throttle * 100)}%` : '') + (driving && truck.dents ? ` · ${truck.dents} dent${truck.dents > 1 ? 's' : ''}` : '');
  updateHouse(house, player.group.position, dt);
  updateIguanas(iguanas, player.group.position, dt);
  // Walking over a dead iguana picks it up.
  if (!driving && !boating) {
    for (const iguana of iguanas) {
      if (iguana.state !== 'dead' || !near(iguana.group.position.x, iguana.group.position.z, 1.1)) continue;
      collectIguana(iguana);
      sfx('pickup');
      bag.iguanas++;
      showBag(); persist();
      toast(`You pick up the iguana. You are carrying ${bag.iguanas}. Big Al pays G$ ${IGUANA_PRICE} each.`);
    }
  }
  if (testView.has('earn') && !step.seeded && iguanas.length) { // ?earn kills an iguana and drops some cash, to check both
    step.seeded = true;
    killIguana(iguanas[0]);
    dropCash(new THREE.Vector3(0.5, 0, -2.5), 10);
  }
  updateDrops(dt, time);
  // Alligators hunt him while he is in the water. When one gets him it surfaces,
  // the screen flashes red, and a moment later he is hauled out by the jetty.
  const inWater = !boating && !driving && waterDepthAt(player.group.position) > 0.3;
  updateAlligators(alligators, player.group.position, dt, time, inWater && caught <= 0, () => {
    hurt = 1;
    sfx('growl');
    caught = 2.2;
    notice.style.display = 'block';
  });
  if (caught > 0) {
    caught -= dt;
    if (caught <= 0) {
      player.group.position.set(-178, 0, -12);
      setTimeout(() => (notice.style.display = 'none'), 2500);
    }
  }
  updateStore(store, player.group.position, dt);
  updateBeerShop(beerShop, player.group.position, dt);
  updateBeerShop(gatorBank, player.group.position, dt); // (the bank's doors slide the same way)
  updateGasStation(gasStation, player.group.position, dt);
  updateGunShop(gunShop, player.group.position, dt);
  updateCity(city, player.group.position, dt);
  if (testView.has('rough')) seaParts.roughNow = Number(testView.get('rough')); // ?rough=1 sets how big the waves are
  updateSea(seaParts, time, dt, camera.position, storm > 0.3 ? 'storm' : flagShown || 'green');
  const swimmer = !driving && !boating && !downed && jailed <= 0 && waterDepthAt(player.group.position) > 0.9 ? player.group.position : null;
  updateSeaLife(seaLife, time, dt, player.group.position, flagShown === 'purple', swimmer);
  // A shark that reaches him bites, and goes on biting.
  jawWait -= dt;
  if (swimmer) for (const shark of seaLife.sharks) {
    const jaws = shark.group.position;
    if (jawWait > 0 || Math.hypot(jaws.x - swimmer.x, jaws.z - swimmer.z) > 2.3 || Math.abs(jaws.y - swimmer.y - 0.6) > 2.2) continue;
    jawWait = 1.8;
    if (health <= 24) deathCause = 'A shark took you.';
    emitBloodMist(gun, mistSpot.set(swimmer.x, Math.max(swimmer.y + 1, 0.2), swimmer.z));
    sfx('growl');
    sfx('splash');
    toast(sharkToldAt + 20 < gameTime ? 'A SHARK HAS YOU! Get to the shallows!' : 'It bites again!');
    sharkToldAt = gameTime;
    hurtPlayer(24);
  }
  // Swimming on the surface, his hands throw up a little spray.
  if (player.swim > 0.6 && !(player.dive > 0.3) && !driving && !boating && player.bones) {
    splashWait -= dt;
    if (splashWait <= 0) {
      splashWait = 0.28;
      const hand = (splashSide = !splashSide) ? player.bones.handL : player.bones.handR;
      hand.getWorldPosition(puffSpot);
      if (puffSpot.y < 0.5) { puffSpot.y = 0.22; emitSmoke(gun, puffSpot, 0.45); }
    }
  }
  if (testView.has('shark')) { const fish = seaLife.sharks[0].group; fish.position.set(player.group.position.x + 0.4, player.group.position.y + 1.1, player.group.position.z + 3.6); fish.rotation.y = Number(testView.get('shark')) || 1.57; } // ?shark holds one in front of the camera
  updateTurfs(time);
  healOverTime(dt);
  if (testView.has('bleed') && player.bones && Math.floor(gameTime / 1.5) !== Math.floor((gameTime - dt) / 1.5)) hurtPlayer(8); // ?bleed: take a hit every so often, to check the blood
  updateBlood(dt);
  updateFishing(dt, time);
  updateAutoPole(dt);
  updatePoliceStation(policeStation, player.group.position, dt);
  updatePoliceStation(miamiPD, player.group.position, dt);
  updateGym(gym, player.group.position, dt, time);
  const besideCar = !driving ? nearVehicle() : null, byTruck = !!besideCar;
  const byFridge = !driving && !boating && nearFridge(house, player.group.position);
  const byBoat = !driving && !boating && !!(boatNear(lake, player.group.position) || jetSkiNear(seaParts, player.group.position) || fishingBoatNear(seaParts, player.group.position));
  if (boating && !boating.jetSki) speedo.textContent += ` · throttle ${Math.round((boating.throttle || 0) * 100)}%`;
  const canLand = boating && Math.abs(boating.speed) < 4;
  const byAl = !driving && !boating && atCounter(), byCash = !driving && !boating && atCashMachine();
  if (shopOpen && !byAl) setShop(false); // walking away ends the conversation
  if (atmOpen && !byCash) setAtm(false);
  if (testView.has('steal') && !driving && !updatePolice.stole && player.bones) { updatePolice.stole = true; toggleDriving(); console.log(`TEST steal: driving=${driving} ${truck.name} wanted=${wanted > 0}`); } // ?steal takes the nearest car
  if (testView.has('atm') && byCash && !atmOpen && !updatePolice.atmShown) { updatePolice.atmShown = true; setAtm(true); } // ?atm opens it straight away
  const byMart = !driving && !boating && atMartCounter();
  const byBed = !driving && !boating && atBed();
  const gymSpot = !driving && !boating && !workout ? stationNear(gym, player.group.position) : null;
  if (martOpen && !byMart) setMart(false);
  if (testView.has('mart') && byMart && !martOpen) setMart(byMart); // ?mart opens the Sunny's Mart menu straight away

  // Things he has used wear off.
  // Smoking: every four seconds he lifts the cigarette to his mouth for a drag,
  // then lowers it and breathes the smoke out. A thin wisp curls up from the tip.
  if (testView.has('smoke')) smoking = 10.9; // ?smoke holds him mid-drag, to check the pose
  updateKnife();
  cigarette.visible = smoking > 0 && !!player.bones && !driving && !boating;
  if (smoking > 0) {
    const wasDragging = smokeDrag;
    smoking -= dt;
    smokeDrag = smoking > 0 && smoking % 4 > 2.6;
    if (cigarette.visible) {
      const facing = player.group.rotation.y;
      // Between drags it is held in his fingers, down by his side. For a drag his hand brings it up and the
      // filter goes right between his lips, the lit end pointing out and a little down.
      player.bones.handL.getWorldPosition(cigarette.position);
      cigarette.position.x += Math.sin(facing) * 0.05;
      cigarette.position.z += Math.cos(facing) * 0.05;
      cigarette.position.y += 0.015;
      const atLips = ease(0.6, 0.97, player.smokeLift);
      if (atLips > 0) {
        player.bones.head.getWorldPosition(lipSpot);
        lipSpot.y += 0.036;                                                    // his mouth: a little above the base of his head, and in front of it
        lipSpot.x += Math.sin(facing) * 0.135; lipSpot.z += Math.cos(facing) * 0.135; // (the cigarette's middle: its filter end reaches back to his lips)
        lipSpot.y -= 0.008;
        cigarette.position.lerp(lipSpot, atLips);
      }
      cigarette.rotation.set(0.18 * atLips, facing, 0, 'YXZ');
      cigarette.children[2].scale.setScalar(smokeDrag && atLips > 0.9 ? 1.8 : 1); // the end glows brighter as he draws on it
      if (Math.floor(smoking * 3) !== Math.floor((smoking + dt) * 3)) { // the wisp from the lit end
        emitSmoke(gun, puffSpot.set(cigarette.position.x + Math.sin(facing) * 0.04, cigarette.position.y + 0.01, cigarette.position.z + Math.cos(facing) * 0.04), 0.35);
      }
      if (wasDragging && !smokeDrag) { // breathing out after the drag
        player.bones.head.getWorldPosition(puffSpot);
        puffSpot.set(puffSpot.x + Math.sin(facing) * 0.13, puffSpot.y + 0.035, puffSpot.z + Math.cos(facing) * 0.13); // out of his mouth
        for (let i = 0; i < 4; i++) emitSmoke(gun, puffSpot, 0.7 + i * 0.12);
      }
    }
  } else {
    smokeDrag = false;
  }
  updateDrinking(dt);
  tipsy = Math.max(0, tipsy - dt);
  if (tipsy > 0) cam.yaw += Math.sin(time * 0.7) * 0.12 * Math.min(1, tipsy / 5) * dt; // the world drifts about
  if (energy > 0) { energy -= dt; if (energy <= 0) player.boost = 1; }
  if (testView.has('shop') && byAl && !shopOpen) setShop(true); // ?shop opens Big Al's menu straight away
  usePrompt.textContent = canLand ? (boating.fishing ? 'Press F to leave the wheel' : 'Press F to get out') : byBoat ? (fishingBoatNear(seaParts, player.group.position) ? 'Press F to take the wheel' : jetSkiNear(seaParts, player.group.position) ? (jetSkiNear(seaParts, player.group.position).speedboat ? 'Press F to take the speed boat' : 'Press F to ride the jet ski') : 'Press F to take the boat out') : byTruck ? (besideCar.plane ? `Press F to fly the ${besideCar.name}` : besideCar.own ? 'Press F to drive your truck' : besideCar.stolen ? `Press F to drive the ${besideCar.name}` : `Press F to steal the ${besideCar.name}`)
    : byBed ? (isNight() ? 'Press E to sleep until morning' : 'You can sleep here once it gets dark (6 in the evening)') : gymSpot ? gymPrompt(gymSpot) : byAl ? 'Press E to buy from Big Al' : byMart ? 'Press E to buy from the cashier' : byCash ? 'Press E to use the cash machine' : 'Press E to open or close the fridge';
  usePrompt.style.display = ((byTruck && !boating) || byFridge || byBoat || canLand || byCash || byAl || byMart || gymSpot || byBed) && !shopOpen && !martOpen && !atmOpen ? 'block' : 'none';
  const fishPrompt = fishingState?.phase === 'bite' ? 'A BITE! Press E now!'
    : fishingState?.phase === 'wait' ? 'Waiting for a bite… (press E to reel in)'
    : fishingState ? ''
    : fishingSpot() ? `Press E to cast your line${boating ? ' · F to leave the wheel' : ''}`
    : atStall() ? (bag.fish.length ? `Press E to sell your ${bag.fish.length} fish for G$ ${holdValue().toLocaleString('en-US')}` : 'Fish stall: bring your catch here to sell it') : '';
  // Aboard the fishing boat, the prompt always says how to work the automatic pole.
  const poleHint = aboardBoat() ? `T: automatic fishing pole (now ${pole.on ? 'ON' : 'OFF'})` : '';
  const climbHint = !boating && !driving && waterDepthAt(player.group.position) > 0 && climbAboardSpot(seaParts, player.group.position) ? 'Press F to climb aboard the fishing boat' : '';
  const boatPrompt = [climbHint, fishPrompt, poleHint].filter(Boolean).join(' · ');
  if (boatPrompt) { usePrompt.textContent = boatPrompt; usePrompt.style.display = 'block'; }
  if (grabbable && !driving && !boating && !shopOpen && !martOpen && !casinoOpen) { usePrompt.textContent = usePrompt.style.display === 'block' ? usePrompt.textContent + '  ·  Hold G to strangle' : 'Hold G to strangle'; usePrompt.style.display = 'block'; }
  if (talkable && !shopOpen && !martOpen && !casinoOpen && !atmOpen && !boxOpen) { usePrompt.textContent = usePrompt.style.display === 'block' ? usePrompt.textContent + '  ·  Press T to talk' : 'Press T to talk'; usePrompt.style.display = 'block'; }
  const game = casinoSpot();
  if (casinoOpen && casinoOpen !== game) setCasino(null); // walking away from the machine or the table
  if (game && !casinoOpen) {
    usePrompt.textContent = game === 'slot' ? 'Press E to play the slot machine' : game === 'roulette' ? 'Press E to play roulette' : 'Press E to talk to the cashier';
    usePrompt.style.display = 'block';
  } else if (casinoOpen) usePrompt.style.display = 'none';
  updateCasino(dt);
  updateBeach(dt);
  updateJob(dt);
  roadPrompts();
  updateIllness(dt);
  updateSmuggle();
  notePlace(dt);
  updateWitness(dt);
  updateRockets(dt);
  updateGore(dt);
  updateRental();
  updateArmy(dt);
  updatePlaces(scene, player.group.position); // (the mainland, Jamaica and Cuba are each put away while he is far from them)
  if (testView.has('batch') && Math.floor(gameTime / 4) !== updatePlaces.told) { updatePlaces.told = Math.floor(gameTime / 4); console.log(`TEST places awake: ${placesAwake()} · welds ${batchCount()} · scene ${scene.children.length} · neighbourhoods in view ${cellsAwake()}`); }
  if (Math.abs(player.group.position.x - 887) < 160 && Math.abs(player.group.position.z - 26) < 160) skatePark.update(dt, npcs.makeStander);
  updateWardrobe();
  updatePrisonLife(dt);
  updateRoadSheen(dt);
  updateReactions(dt);
  updateArrivals(dt);
  updateTaxi(dt);
  updateScooters();
  updateHoops(dt);
  updateDrains(dt);
  updateFootprints(dt);
  updateBoarding(dt);
  updatePursuit(dt);
  updateStorm(dt);
  updateKickabout(dt);
  updateTwister(dt);
  updateEmergency(dt);
  updateTrack(dt);
  updateMug(dt);
  // The map: him, his truck, and whoever the vault job needs him to find next.
  if (testView.has('map') && !gameMap.open) toggleMap(gameMap);
  const marks = driving && truck === homeTruck ? [] : [{ x: homeTruck.group.position.x, z: homeTruck.group.position.z, colour: '#e0483a', name: 'Your truck' }];
  if (bag.crate) marks.push({ x: BENNY.x, z: BENNY.z, colour: '#ffe27a', name: 'Benny (take him the crate)' });
  if (job.stage === 0) marks.push({ ...VAULT_PEOPLE.stranger, colour: '#ffffff', name: 'A stranger' });
  if (job.stage === 1) marks.push({ ...VAULT_PEOPLE.lenny, colour: '#ffe27a', name: 'Lenny' });
  if (job.stage === 2) holders.forEach((person, i) => { if (!job.known[i]) marks.push({ ...person, colour: '#ffe27a', name: person.name }); });
  updateMap(gameMap, { x: player.group.position.x, z: player.group.position.z, heading: driving ? truck.heading : boating ? boating.heading : player.group.rotation.y, marks });
  if (testView.has('dog') && !updateJob.dogShown && player.bones) { // ?dog=0,9 stands those two dogs in front of the camera, for checking how they look
    updateJob.dogShown = true;
    player.group.visible = false;
    testView.get('dog').split(',').map(Number).forEach((index, n) => {
      const dog = dogs[index];
      dog.show = true;
      dog.pose = testView.get('dogpose') || '';
      dog.group.position.set(player.group.position.x - 1.05 + n * 1.15, 0, player.group.position.z + 1.0);
      dog.group.rotation.y = Number(testView.get('dogturn') ?? 2.2);
    });
  }
  // Dogs. A bite hurts; a friendly dog close by can be patted.
  updateDogs(dogs, dt, time, player.group.position, { driving: driving || !!boating, wanted: stars, onBite: (dog, damage) => {
    if (downed || jailed > 0 || arresting) return;
    if (health - damage <= 0) deathCause = `${dog.name} the ${dog.label} finished you off.`;
    hurtPlayer(damage);
  } });
  const pal = !driving && !boating && !chatOpen ? dogNear(dogs, player.group.position, 1.9) : null;
  if (pal && !pal.breed.hostile && pal.state !== 'flee' && usePrompt.style.display !== 'block') { usePrompt.textContent = `Press E to pat ${pal.name} the ${pal.label}`; usePrompt.style.display = 'block'; }
  if (boxOpen && !atBookie()) setBox(false);
  if (atBookie() && !boxOpen) { usePrompt.textContent = 'Press E to talk to the bookie'; usePrompt.style.display = 'block'; } else if (boxOpen) usePrompt.style.display = 'none';
  updateBoxing(dt);
  const lift = liftAt();
  if (lift) { usePrompt.textContent = lift === 'up' ? 'Press E to take the lift up to your penthouse' : 'Press E to take the lift down to the lobby'; usePrompt.style.display = 'block'; }
  updateGun(gun, player, dt);
  if (workout && player.bones) {
    const { station } = workout;
    if (station.kind !== 'bench') player.group.position.set(station.spot.x, player.group.position.y, station.spot.z);
    else player.group.position.copy(station.feet); // lying on the bench
    // The weights go wherever his hands are.
    player.group.updateWorldMatrix(true, true);
    if (station.kind === 'weights') {
      [player.bones.handL, player.bones.handR].forEach((hand, i) => {
        hand.getWorldPosition(station.dumbbells[i].position).sub(gym.group.position);
        station.dumbbells[i].rotation.y = player.group.rotation.y;
      });
    } else if (station.kind === 'bench') {
      const left = player.bones.handL.getWorldPosition(new THREE.Vector3()), right = player.bones.handR.getWorldPosition(new THREE.Vector3());
      station.barbell.position.copy(left).add(right).multiplyScalar(0.5).sub(gym.group.position);
    }
  }
  if (driving || boating) gun.mesh.visible = false;
  updatePolice(dt);
  updatePoliceFire(dt);
  updateRoads(dt);
  // Where he is and which way the camera looks, so that only people who could be seen are worked out and drawn.
  camera.getWorldDirection(lookWay);
  const flat = Math.hypot(lookWay.x, lookWay.z);
  npcs.view = { x: player.group.position.x, z: player.group.position.z, cx: camera.position.x, cz: camera.position.z,
    fx: flat > 0.25 ? lookWay.x / flat : 0, fz: flat > 0.25 ? lookWay.z / flat : 0 };
  npcs.threat = gun.equipped && !driving && !boating; // shop staff put their hands up
  npcs.grip = grip;
  updateNpcs(npcs, player.group.position, dt, onStrike, {
    wanted: wanted > 0 && !arresting,
    canCatch: !boating && (!driving || Math.abs(truck.speed) < 3), // a moving truck or a boat can't be stopped on foot
    onArrest: arrest,
  }, {
    canTarget: !downed && jailed <= 0 && !arresting,
    onShot: (npc, hit) => { if (hit) hurtPlayer(driving ? 6 : 12); },   // the truck's bodywork takes half of it
    onAlert: (npc) => toast(`The ${npc.crew.name} open fire! Get off their turf.`),
  });
  updateCamera();
  if (tipsy > 0) camera.rotateZ(Math.sin(time * 1.3) * 0.07 * Math.min(1, tipsy / 5)); // wobbly after a beer
  updateGrass(grass, player.group.position, time);

  sun.target.position.copy(player.group.position);
  sun.position.copy(player.group.position).add(sunOffset);

  sky.position.copy(camera.position); // the sky is always centred on the viewer
  sky.material.uniforms.time.value = time;
  updateDaylight(dt);
  const here = player.group.position;
  const inCar = driving && !truck.plane;
  if (inCar && !updateRadio.wasInCar) toast(`♪ ${stationName()}  ·  N changes the station`);
  updateRadio.wasInCar = inCar;
  updateRadio(dt, { inCar, position: here, earphones });
  { const song = (inCar || earphones) ? nowPlaying() : ''; if (song && song !== updateRadio.song) toast(`♪ Block FM: "${song}"`); updateRadio.song = song; } // a new song has come on
  if (testView.has('soundtest') && Math.floor(time / 3) !== updateRadio.said) { updateRadio.said = Math.floor(time / 3); console.log('RADIO ' + radioState()); } // ?soundtest reports what is playing
  updateSound(dt, {
    ...heardNear(here, dt),
    position: here,
    onFoot: !driving && !boating && player.downTime < 0 && jailed <= 0,
    onGround: player.onGround,
    swimming: (player.swim || 0) > 0.5,
    wading: inWater,
    city: here.x > 2300 ? 0.12 : here.x > 130 && here.x < 945 && Math.abs(here.z + 4) < 150 ? 1 : here.x < 945 ? 0.3 : 0.1, // how built-up it is here
    coast: boating || trip?.ferry || onSand(here.x, here.z) || (here.x > seaParts.shoreX && waterDepthAt(here) > 0) ? 1 : 0, // the sea is heard on the sand and in the water, and nowhere else
    crowd: Math.min(1, [...npcs].filter((one) => one.state !== 'dead' && one.group.visible && Math.hypot(one.group.position.x - here.x, one.group.position.z - here.z) < 14).length / 6),
    breeze: 0.15 + wind.strength.value,
    inCar: driving && !truck.bike && !truck.shape?.open,
    underwater: (player.dive || 0) > 0.5,
    indoors: ceilingAt(here) < Infinity,
    hardFloor: ceilingAt(here) < Infinity || (here.z > -9.2 && here.z < 0.2) || here.x > 600, // indoors, on the street, or in the city
    night: isNight(),
    jungle: here.x > 2300 && here.z > -500 && terrainAt(here.x, here.z) > 1.3, // up in Jamaica's wooded hills
    wanted: wanted > 0,
    doors: [house.userData.open, house.userData.garageOpen, house.userData.fridgeAmount, store.userData.open, gasStation.userData.open,
      gunShop.userData.open, gym.open, policeStation.userData.open, ...city.doors.map((door) => door.open), beerShop.userData.open, miamiPD.userData.open, gatorBank.userData.open],
  });
  vintage.uniforms.time.value = time;

}

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05); // cap so a paused tab can't cause a huge jump
  // ?ff=20 runs the game 20 times faster, for testing things that take a while.
  const repeats = Number(testView.get('ff')) || 1;
  if (hitStop > 0 && repeats === 1) hitStop -= dt;                 // a blow has just landed: the world holds its breath for a few hundredths of a second
  else for (let i = 0; i < repeats; i++) step(repeats > 1 ? 0.05 : dt);
  underwaterLook(dt);
  if (testView.has('closeup')) { // ?closeup=N: the camera right in the face of the Nth nearest passer-by, to check faces
    const pick = npcs.filter((one) => !one.away && one.stream && one.cb && one.state !== 'dead' && (!testView.get('kind') || one.kind === testView.get('kind'))).sort((p, q) => p.group.position.distanceTo(player.group.position) - q.group.position.distanceTo(player.group.position))[Number(testView.get('closeup')) || 0];
    if (pick) {
      const at = pick.cb.head.getWorldPosition(new THREE.Vector3()), turn = pick.group.rotation.y + (Number(testView.get('turn')) || 0.3), far = Number(testView.get('far')) || 0.42;
      at.y += 0.07;
      camera.position.set(at.x + Math.sin(turn) * far, at.y + 0.02, at.z + Math.cos(turn) * far);
      camera.lookAt(at);
      if (!pick.shown) { pick.shown = true; console.log('TEST closeup ' + pick.kind + ' ' + pick.name + ' eyes ' + (pick.face ? pick.face.eyes.map((eye) => eye.bone.position.toArray().map((n) => n.toFixed(4)).join(',')).join(' | ') : 'none')); }
    }
  }
  composer.render();
  if (!loadedUp && player.bones && !testView.has('loading')) { loadedUp = true; const veil = document.getElementById('loading'); if (veil) { veil.classList.add('done'); setTimeout(() => veil.remove(), 1200); } if (!location.search || testView.has('pick')) pickCharacter(); } // the first real picture is up: away with the loading screen
});
