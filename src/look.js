// The game's look: a sun-faded, vintage-film colour palette.
// Everything visual that sets the mood lives here so it's easy to tweak.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const PALETTE = {
  skyTop: 0x2c5d94,      // deep afternoon blue
  skyMid: 0x8fbcd6,      // soft powder blue
  skyHorizon: 0xecdcb8,  // warm cream haze
  sunGlow: 0xffd9a0,
  sunLight: 0xffdfae,    // golden sunlight
  shade: 0xb9cfe0,       // cool light from the sky
  bounce: 0x8c7a4e,      // warm light bounced off the ground
  grass: '#8b9a50',      // sun-dried olive (the ground under the blades)
  grassRoot: 0x5d7236,   // shaded base of each blade
  dirtDark: 0x5a4630,    // damp soil
  dirtLight: 0x92784f,   // dry, sun-baked dirt
  pebble: 0xb0a690,      // small pale stones
  grassLush: 0x6f8c3c,   // healthy green body of a blade
  grassTip: 0xa8b85e,    // sunlit blade tips
  grassDry: 0xc9b76a,    // straw-coloured dry blades
  grassBlades: ['#7a8c45', '#96a558', '#a3ae60', '#80934a', '#b5b068'],
  jacket: 0xc4573a,      // terracotta
  jeans: 0x4f7482,       // faded teal denim
  shoes: 0xefe6d0,       // cream
  tank: 0xe9dfc8,        // off-white vest
  boots: 0x5b3d26,       // worn brown leather
  belt: 0x2e2118,
  skin: 0xc98f65,
  hair: 0x2a1b12,
};

// --- Sky: gradient dome with a soft sun and drifting clouds -----------------
export function createSky(sunDirection) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(PALETTE.skyTop) },
      mid: { value: new THREE.Color(PALETTE.skyMid) },
      horizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      glow: { value: new THREE.Color(PALETTE.sunGlow) },
      sunDir: { value: sunDirection.clone().normalize() },
      time: { value: 0 },
      night: { value: 0 }, // 0 in the day, 1 at night: dims the clouds and brings out the stars
      sunTrue: { value: sunDirection.clone().normalize() }, // where the sun really is (even below the horizon), for the sunset
      dusk: { value: 0 },     // 1 at sunrise and sunset
      moon: { value: 0 },     // 1 when the light in the sky is the moon
      cover: { value: 0.3 },  // how much cloud there is today
      overcast: { value: 0 }, // 1 in a hurricane
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, mid, horizon, glow, sunDir, sunTrue;
      uniform float time, night, dusk, moon, cover, overcast;
      varying vec3 vDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0), day = 1.0 - night;

        // Haze at the horizon rising into deep blue overhead.
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        col = mix(col, top, smoothstep(0.08, 0.9, h));

        // At sunset the whole sky takes fire: gold along the horizon, hot pink above it, deep violet overhead.
        vec3 fire = mix(vec3(1.0, 0.6, 0.2), vec3(0.98, 0.36, 0.52), smoothstep(0.0, 0.3, h));
        fire = mix(fire, vec3(0.24, 0.13, 0.44), smoothstep(0.22, 0.85, h));
        col = mix(col, fire, dusk * 0.82);
        // Sunrise and sunset: the sky burns orange low down on the sun's side, and blushes pink opposite it.
        vec3 flatWay = normalize(vec3(d.x, 0.0, d.z) + vec3(1e-5)), sunWay = normalize(vec3(sunTrue.x, 0.0, sunTrue.z) + vec3(1e-5));
        float toward = dot(flatWay, sunWay) * 0.5 + 0.5;
        col = mix(col, vec3(1.0, 0.46, 0.16), dusk * (1.0 - smoothstep(0.0, 0.45, h)) * toward * toward * 0.85);
        col = mix(col, vec3(1.0, 0.72, 0.3), dusk * (1.0 - smoothstep(0.0, 0.1, h)) * pow(toward, 6.0) * 0.6);
        col = mix(col, vec3(0.84, 0.5, 0.6), dusk * (1.0 - smoothstep(0.04, 0.32, h)) * pow(1.0 - toward, 2.0) * 0.4);

        // The sun: a sharp bright disc in a wide glow, redder and bigger-looking when it is low.
        float s = max(dot(d, sunDir), 0.0);
        vec3 sunTint = mix(glow, vec3(1.0, 0.55, 0.22), dusk * 0.8);
        vec3 sunLook = sunTint * (smoothstep(mix(0.99962, 0.9989, dusk), mix(0.99985, 0.9994, dusk), s) * 5.0 + pow(s, 900.0) * 1.2 + pow(s, 48.0) * (0.3 + 0.5 * dusk) + pow(s, 7.0) * 0.14);
        // The moon: a pale disc with grey seas on it, and a faint halo.
        vec3 side = normalize(cross(sunDir, vec3(0.0, 1.0, 0.001))), upWay = cross(side, sunDir);
        vec2 face = vec2(dot(d, side), dot(d, upWay)) / 0.036;
        float disc = smoothstep(1.0, 0.9, length(face)) * step(0.0, dot(d, sunDir));
        vec3 moonLook = mix(vec3(0.6, 0.62, 0.7), vec3(1.0, 0.99, 0.93), smoothstep(0.38, 0.62, fbm(face * 1.6 + 3.0))) * (1.0 - 0.25 * dot(face, face)) * disc * 1.15
                      + vec3(0.6, 0.68, 0.9) * (pow(s, 300.0) * 0.25 + pow(s, 24.0) * 0.07);
        col = mix(col, vec3(0.0), disc * moon);                     // (the moon hides the sky behind it)
        col += mix(sunLook, moonLook, moon);

        // Stars, twinkling, some brighter than others, and the faint band of the Milky Way.
        vec2 grid = d.xz / (d.y + 0.35) * 250.0;
        float seed = hash(floor(grid));
        float star = step(0.992, seed) * smoothstep(0.5, 0.05, length(fract(grid) - 0.5)) * (0.25 + fract(seed * 91.7)) * (0.7 + 0.3 * sin(time * 3.0 + seed * 600.0));
        float band = exp(-pow(dot(d, normalize(vec3(0.5, 0.3, -0.8))) * 4.0, 2.0)) * fbm(d.xz * 5.0 + d.y * 3.0);
        vec3 nightSky = (vec3(0.9, 0.93, 1.0) * star * 1.4 + vec3(0.09, 0.1, 0.15) * band) * night * night * smoothstep(0.02, 0.3, d.y);

        // Clouds, drifting. The side toward the sun is bright and the far side is in shade; at sunset they
        // turn gold and pink; at night they are dark shapes with a pale moonlit edge; in a storm they close over, grey.
        vec2 uv = d.xz / (d.y + 0.22) * 1.3 + vec2(time * 0.012, time * 0.004);
        float density = fbm(uv) + overcast * 0.35;
        float edge = mix(0.74, 0.4, clamp(cover + overcast, 0.0, 1.0));
        float c = smoothstep(edge, edge + 0.22, density);
        float lit = clamp((density - fbm(uv + normalize(sunDir.xz + vec2(1e-4)) * 0.09) - overcast * 0.35) * 3.5 + 0.55, 0.0, 1.0);
        vec3 bright = mix(vec3(1.0, 0.98, 0.94), vec3(1.0, 0.56, 0.4), dusk);
        vec3 shade = mix(vec3(0.6, 0.67, 0.78), vec3(0.52, 0.24, 0.5), dusk);                    // (clouds: flame on the sunny side, purple in the shade)
        vec3 cloud = mix(shade, bright, lit);
        cloud += sunTint * pow(s, 10.0) * 0.45 * (1.0 - moon);                    // a silver lining near the sun
        cloud = mix(cloud, vec3(0.33, 0.35, 0.39), overcast * 0.85);
        cloud = cloud * mix(0.06, 1.0, day) + vec3(0.2, 0.23, 0.32) * lit * night * 0.55;
        float fade = smoothstep(0.01, 0.28, d.y);
        col += nightSky * (1.0 - c);
        col = mix(col, cloud, c * fade * 0.96);
        // High, thin streaks of cirrus above them.
        float wisp = smoothstep(0.55, 0.9, fbm(vec2(uv.x * 0.35 + 11.0, uv.y * 1.6) + time * 0.003)) * 0.32 * fade * (1.0 - c) * (1.0 - overcast);
        col = mix(col, mix(vec3(1.0), bright, 0.6) * mix(0.1, 1.0, day), wisp);

        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), material);
  sky.frustumCulled = false;
  return sky;
}

// --- Vintage film grade, applied to the finished picture --------------------
const VintageShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(c, vec3(0.299, 0.587, 0.114));

      c = mix(vec3(luma), c, 1.22);                       // rich, saturated colour
      vec3 coolShadows = vec3(0.86, 1.00, 1.10);          // teal in the shadows
      vec3 warmHighlights = vec3(1.10, 1.02, 0.90);       // warm pink-gold in the highlights
      c *= mix(coolShadows, warmHighlights, smoothstep(0.0, 0.9, luma));
      c = c * 0.98 + 0.02;                                // clean, bright, only a touch of haze

      vec2 d = vUv - 0.5;
      c *= 1.0 - dot(d, d) * 0.6;                         // darkened corners
      c += (hash(vUv * 900.0 + fract(time) * 50.0) - 0.5) * 0.04; // film grain

      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function createComposer(renderer, scene, camera) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: 4, // smooth edges
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  // Glow: anything brighter than white (a lamp, a lit window, neon, the sun glinting off chrome) spills a little
  // light round itself, the way it does in a camera or an eye. Worked out at half size, so it costs little.
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.08, 0.45, 1.6); // (only what is far brighter than white glows: lamps and neon, not paintwork in the sun)
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const vintage = new ShaderPass(VintageShader);
  composer.addPass(vintage);
  return { composer, vintage, bloom };
}

// --- The light of the sky, on everything -------------------------------------------------------------------------
// Out of doors nothing is lit by the sun alone: the whole sky shines on it, and anything smooth shows the sky in its
// surface. This makes a picture of the sky all round (the colours it has at this time of day, the ground below, a
// bright patch where the sun is) and hands it to every material in the game to be lit by and to reflect. Paint, metal,
// glass, wet roads and water all pick it up, and it changes through the day.
export function createEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer), canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d'), picture = new THREE.CanvasTexture(canvas);
  picture.mapping = THREE.EquirectangularReflectionMapping;
  picture.colorSpace = THREE.SRGBColorSpace;
  let was = null, held = null;
  return (key, top, mid, horizon, ground, sunDir, bright) => {
    if (key === was) return;
    was = key;
    const W = 256, H = 128, sky = ctx.createLinearGradient(0, 0, 0, H), earth = new THREE.Color().copy(ground).multiplyScalar(0.55 + 0.25 * bright);
    sky.addColorStop(0, top.getStyle()); sky.addColorStop(0.36, mid.getStyle()); sky.addColorStop(0.5, horizon.getStyle());
    sky.addColorStop(0.52, earth.getStyle()); sky.addColorStop(1, earth.clone().multiplyScalar(0.6).getStyle());
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const sx = (Math.atan2(sunDir.z, sunDir.x) / (Math.PI * 2) + 0.5) * W, sy = (0.5 - Math.asin(Math.max(-1, Math.min(1, sunDir.y))) / Math.PI) * H;
    for (const shift of [-W, 0, W]) { const glow = ctx.createRadialGradient(sx + shift, sy, 0, sx + shift, sy, 46); glow.addColorStop(0, `rgba(255,250,235,${0.35 + 0.6 * bright})`); glow.addColorStop(0.2, `rgba(255,235,200,${0.3 * bright})`); glow.addColorStop(1, 'rgba(255,235,200,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H * 0.52); }
    picture.needsUpdate = true;
    const made = pmrem.fromEquirectangular(picture);
    scene.environment = made.texture;
    held?.dispose();
    held = made;
  };
}
