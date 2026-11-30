import gsap from 'gsap';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { loadDetective, POSE } from './detective';
import { initChapters } from './chapters';
import { initEggs } from './eggs';
import { initGame } from './game';
import { initAmbience } from './ambience';
import { initRain } from './rain';
import { buildEvidence } from './evidence';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

let booted = false;
export function boot(): void {
  if (booted) return; booted = true;
  gsap.ticker.lagSmoothing(1500, 33); // keep UI animations on time on slow GPUs

const $ = (id) => document.getElementById(id);
const cv = $('cv');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
const S = new THREE.Scene(); S.background = new THREE.Color(0x05070d);
S.fog = new THREE.FogExp2(0x090d1a, 0.055);
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 80);

/* ---------------- loading ---------------- */
const manager = new THREE.LoadingManager();
manager.onProgress = (_u, a, b) => { $('lbar').style.width = (a / b * 100) + '%'; };
const texL = new THREE.TextureLoader(manager);
const A = '/case/assets/';
function tex(name, srgb?) {
  const t = texL.load(A + name); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = R.capabilities.getMaxAnisotropy(); return t;
}

/* ---------------- baked material ---------------- */
const lamp = { v: 0 };
const bakedUniforms = [];
function bakedMat(albedo, lmOn, lmOff, exposure = 1) {
  const u = {
    albedo: { value: albedo }, lmOn: { value: lmOn }, lmOff: { value: lmOff },
    k: { value: 0 }, exposure: { value: exposure },
    fogColor: { value: S.fog.color }, fogDensity: { value: (S.fog as THREE.FogExp2).density },
  };
  bakedUniforms.push(u);
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying float vFogDepth;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D albedo, lmOn, lmOff; uniform float k, exposure; uniform vec3 fogColor; uniform float fogDensity;
      varying vec2 vUv; varying float vFogDepth;
      vec3 dec(vec3 c){ return pow(c, vec3(2.2)) * 8.0; }
      void main(){
        vec3 a = texture2D(albedo, vUv).rgb;
        vec3 l = mix(dec(texture2D(lmOff, vUv).rgb), dec(texture2D(lmOn, vUv).rgb), k);
        vec3 c = a * l * exposure;
        float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        c = mix(c, fogColor, clamp(f, 0., 1.));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------------- world ---------------- */
const world: any = { neonMats: [], ready: false };
const gl = new GLTFLoader(manager);
// a dim office reflection map so enamel and chrome have something to reflect
const officeEnv = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#1a1410'); g.addColorStop(.5, '#3a2a1c'); g.addColorStop(.55, '#0f1a14'); g.addColorStop(1, '#070605'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const lampSpot = (cx, cy, r, col) => { const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 512, 256); };
  lampSpot(300, 70, 60, 'rgba(255,214,150,1)'); lampSpot(60, 110, 70, 'rgba(120,150,200,.55)'); lampSpot(420, 120, 40, 'rgba(255,90,140,.35)');
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R); const e = pm.fromEquirectangular(t).texture; pm.dispose(); return e;
})();
// live props (phone, radio, watch, papers) pick up faint reflections of the room
// the banker's lamp's brass (metal can't be baked as diffuse light, so it was coming out black)
{
  const brass = new THREE.MeshStandardMaterial({ color: 0xb48a46, metalness: 1, roughness: .34 });
  const add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, brass); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; S.add(m); return m; };
  add(new THREE.CylinderGeometry(.092, .112, .032, 48), .85, .84, -4.75);
  add(new THREE.CylinderGeometry(.0128, .0128, .32, 20), .85, 1.0, -4.75);
  add(new THREE.BoxGeometry(.362, .0132, .0132), .85, 1.16, -4.73);
}
S.environment = officeEnv; (S as any).environmentIntensity = .28;
const glm = new GLTFLoader(manager); glm.setMeshoptDecoder(MeshoptDecoder);
glm.load(A + 'props/typewriter.glb', (g) => {
  const tuned = new Set();
  g.scene.traverse((o: any) => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const m = o.material; if (tuned.has(m)) return; tuned.add(m);
    m.envMap = officeEnv; m.envMapIntensity = .5;
    // live lights here are tuned for the baked room; tone the metals and paper down so they don't bloom
    if (m.metalness > .5) { m.color.multiplyScalar(.3); m.roughness = Math.max(m.roughness, .3); }
    if (/paper/.test(m.name)) m.color.setScalar(.42);
    if (/letter/.test(m.name)) m.color.multiplyScalar(.5);
    if (m.clearcoat) { m.clearcoat = .18; m.clearcoatRoughness = .3; }
    if (/keytop/.test(m.name)) { m.roughness = .3; m.clearcoat = .1; }
  });
  S.add(g.scene); world.typewriter = g.scene;
});
gl.load(A + 'office.glb', (g) => {
  const T = {
    ext: [tex('ext_albedo.jpg', true), tex('ext_on.png'), tex('ext_on.png')],
    room: [tex('room_albedo.jpg', true), tex('room_on.png'), tex('room_off.png')],
    props: [tex('props_albedo.jpg', true), tex('props_on.png'), tex('props_off.png')],
  };
  g.scene.traverse((o: any) => {
    if (!o.isMesh) return;
    const key = Object.keys(T).find((k) => o.name.startsWith(k) || o.parent?.name?.startsWith(k));
    if (key) {
      o.material = bakedMat(T[key][0], T[key][1], T[key][2], key === 'ext' ? 1.3 : 1.35);
      if (key !== 'ext') {
        const sc = new THREE.Mesh(o.geometry, new THREE.ShadowMaterial({ opacity: .55, color: 0x05060c, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
        sc.position.copy(o.position); sc.quaternion.copy(o.quaternion); sc.scale.copy(o.scale); sc.receiveShadow = true;
        o.parent.add(sc);
      }
    } else {
      const m = o.material; m.emissiveIntensity = 6; m.toneMapped = true; world.neonMats.push(m);
    }
  });
  S.add(g.scene);
});

/* front door (live, so it can swing open) */
{
  const pivot = new THREE.Group(); pivot.position.set(-.6, 0, -.03); S.add(pivot); world.door = pivot;
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: .55 });
  const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.34, .06), wood); d.position.set(.6, 1.17, 0); pivot.add(d);
  for (const y of [.45, 1.0]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.9, .4, .02), wood); p.position.set(.6, y, .04); pivot.add(p); }
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#d9c39a'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 4000; i++) x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  x.fillStyle = '#17100a'; x.textAlign = 'center'; x.font = 'bold 58px "Courier New"'; x.fillText('L. PORWAL', 256, 220);
  x.font = '30px "Courier New"'; x.fillText('INVESTIGATIONS', 256, 280); x.fillRect(90, 310, 332, 3); x.font = '22px "Courier New"'; x.fillText('AI · ML · MLOPS', 256, 350);
  const gt = new THREE.CanvasTexture(c); gt.colorSpace = THREE.SRGBColorSpace;
  world.doorGlass = new THREE.MeshStandardMaterial({ map: gt, roughness: .2, emissive: 0xffa860, emissiveMap: gt, emissiveIntensity: .25, transparent: true, opacity: .93 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(.86, .74), world.doorGlass); g.position.set(.6, 1.68, .035); pivot.add(g);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: .25, metalness: 1 })); knob.position.set(1.07, 1.05, .06); pivot.add(knob);
  const doorLight = new THREE.PointLight(0xffb070, 3, 6, 1.5); doorLight.position.set(1.6, 3, 2.2); S.add(doorLight);
  const neonLight = new THREE.PointLight(0xff3d7f, 2.5, 5, 1.5); neonLight.position.set(0, 3, 1.2); S.add(neonLight);
}

/* city backdrop beyond the office window */
{
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#05070e'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) {
    const w = 40 + Math.random() * 70, h = 160 + Math.random() * 300, bx = Math.random() * 1024;
    x.fillStyle = `rgb(${10 + Math.random() * 8},${12 + Math.random() * 8},${22 + Math.random() * 10})`; x.fillRect(bx, 512 - h, w, h);
    for (let yy = 512 - h + 10; yy < 500; yy += 14) for (let xx = bx + 6; xx < bx + w - 8; xx += 12) if (Math.random() < .28) {
      x.fillStyle = Math.random() < .8 ? `rgba(255,${170 + Math.random() * 60},90,${.5 + Math.random() * .5})` : 'rgba(150,190,255,.7)'; x.fillRect(xx, yy, 5, 7);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: t, fog: false, color: 0x8899bb }));
  m.position.set(-11, 2.2, -4.8); m.rotation.y = Math.PI / 2; S.add(m);
}

/* ---------------- live lights (character only) ---------------- */
const DZ = -4.6;
const hemi = new THREE.HemisphereLight(0x3a4870, 0x120c08, .35); S.add(hemi);
const lampL = new THREE.SpotLight(0xffa860, 0, 6, 1.0, .7, 1.4);
lampL.position.set(.85, 1.17, DZ - .1); lampL.target.position.set(0, 1.2, -5.25);
lampL.castShadow = true; lampL.shadow.mapSize.set(2048, 2048); lampL.shadow.bias = -.0005; lampL.shadow.normalBias = .02; lampL.shadow.radius = 6;
S.add(lampL, lampL.target);
const lampFill = new THREE.PointLight(0xff9a50, 0, 4, 1.8); lampFill.position.set(.3, 1.0, DZ + .2); S.add(lampFill);
// moonlight through blinds: gobo with slats + sliding raindrops
const gob = document.createElement('canvas'); gob.width = gob.height = 512; const gc = gob.getContext('2d');
const drops = Array.from({ length: 60 }, () => ({ x: Math.random() * 512, y: Math.random() * 512, r: 3 + Math.random() * 6, v: .2 + Math.random() * 1.4, st: Math.random() }));
const gobT = new THREE.CanvasTexture(gob); gobT.colorSpace = THREE.SRGBColorSpace;
function drawGobo() {
  gc.fillStyle = '#000'; gc.fillRect(0, 0, 512, 512);
  gc.fillStyle = '#fff'; for (let y = 0; y < 512; y += 30) gc.fillRect(0, y, 512, 17);
  for (const d of drops) {
    d.st -= .01; if (d.st < 0) { d.y += d.v; if (Math.random() < .01) d.st = Math.random() * 1.2; }
    if (d.y > 530) { d.y = -20; d.x = Math.random() * 512; }
    gc.fillStyle = 'rgba(0,0,0,.5)'; gc.beginPath(); gc.ellipse(d.x, d.y, d.r * .8, d.r, 0, 0, 7); gc.fill();
    if (d.v > .7) { gc.fillStyle = 'rgba(0,0,0,.25)'; gc.fillRect(d.x - d.r * .3, d.y - d.r * 6, d.r * .6, d.r * 5); }
  }
  gobT.needsUpdate = true;
}
const moon = new THREE.SpotLight(0x8aa6ff, 18, 14, .32, .2, 1.0);
moon.position.set(-7.5, 3.4, -4.6); moon.target.position.set(.5, 1.0, -5.2); moon.map = gobT;
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -.0004; moon.shadow.camera.near = 2;
S.add(moon, moon.target);

/* ---------------- detective ---------------- */
const det = loadDetective(THREE, manager, A + 'detective.glb', POSE);
det.root.position.set(0, 0, -5.5); S.add(det.root);
const rim = new THREE.SpotLight(0x9fb6ff, 6, 6, .6, .8, 1.5); rim.position.set(-1.2, 2.6, -6.6); rim.target.position.set(0, 1.3, -5.4); S.add(rim, rim.target);

/* ---------------- rain ---------------- */
const RN = 3000, rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
function rainPos(i, y) {
  const outside = Math.random() < .8;
  const x = outside ? (Math.random() - .5) * 18 : -4.4 - Math.random() * 5;
  const z = outside ? Math.random() * 10 - .4 : -2.5 - Math.random() * 5;
  rp.set([x, y, z, x + .02, y + .3, z], i * 6);
}
for (let i = 0; i < RN; i++) { rainPos(i, Math.random() * 8); rv[i] = 7 + Math.random() * 4; }
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
S.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xa9bcff, transparent: true, opacity: .22 })));
const splashes = Array.from({ length: 50 }, () => {
  const m = new THREE.Mesh(new THREE.RingGeometry(.02, .045, 20), new THREE.MeshBasicMaterial({ color: 0xc0ceff, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; S.add(m); return { m, t: 1 };
});
// light cone under the street lamp
const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.8, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb36b, transparent: true, opacity: .012, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
cone.position.set(1.92, 1.9, 2.4); S.add(cone);
const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe0b0 })); lampGlow.position.set(1.92, 3.82, 2.4); S.add(lampGlow);
// warm bulb inside the banker's lamp
const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .16, 4, 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
bulb.rotation.z = Math.PI / 2; bulb.position.set(.85, 1.19, DZ - .1); S.add(bulb);
// dust in the moonbeam
const DN = 90, dp = new Float32Array(DN * 3);
for (let i = 0; i < DN; i++) dp.set([-3.8 + Math.random() * 4.2, .8 + Math.random() * 1.9, -5.8 + Math.random() * 2.1], i * 3);
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
S.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xb8c8ff, size: .006, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false })));

/* ---------------- post ---------------- */
const comp = new EffectComposer(R);
comp.addPass(new RenderPass(S, cam));
// ambient occlusion: contact shadows where things meet the desk and each other
const gtao = new GTAOPass(S, cam, innerWidth, innerHeight);
gtao.updateGtaoMaterial({ radius: .18, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
gtao.blendIntensity = .85; comp.addPass(gtao);
// AO is the heaviest pass: skip it on phones/tablets and when asked (?lowfx)
gtao.enabled = !/lowfx/.test(location.search) && !matchMedia('(pointer: coarse)').matches;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .28, .4, 1.0); comp.addPass(bloom);
comp.addPass(new OutputPass());
function size() {
  const w = innerWidth, h = innerHeight; R.setSize(w, h, false); comp.setSize(w, h); gtao.setSize(w, h);
  cam.aspect = w / h; cam.fov = w / h < 1 ? 62 : 40; cam.updateProjectionMatrix();
}
size(); addEventListener('resize', size);
{ // film grain
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); const d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
}

/* ---------------- audio ---------------- */
let ac, master, rainG, muted = false;
function audio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || (window as any).webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = n; src.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    rainG = ac.createGain(); rainG.gain.value = .13; src.connect(hp).connect(lp).connect(rainG).connect(master); src.start();
  } catch (e) { /* no audio */ }
}
function tick(f = 1800, t = .05, v = .2, type = 'square') {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t); o.connect(g).connect(master); o.start(); o.stop(ac.currentTime + t);
}
function creak() {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(150, ac.currentTime); o.frequency.linearRampToValueAtTime(85, ac.currentTime + 1);
  f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 9;
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.07, ac.currentTime + .1); g.gain.linearRampToValueAtTime(0, ac.currentTime + 1.1);
  o.connect(f).connect(g).connect(master); o.start(); o.stop(ac.currentTime + 1.2);
}
function paper() {
  if (!ac) return; const n = ac.createBuffer(1, ac.sampleRate * .35, ac.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const s = ac.createBufferSource(); s.buffer = n; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3000; f.Q.value = .6;
  const g = ac.createGain(); g.gain.value = .25; s.connect(f).connect(g).connect(master); s.start();
}
function slide() { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, ac.currentTime); o.frequency.linearRampToValueAtTime(50, ac.currentTime + .6);
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + .7); o.connect(f).connect(g).connect(master); o.start(); o.stop(ac.currentTime + .75); }
function ring() { for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) setTimeout(() => tick(i % 2 ? 1180 : 1320, .045, .12, 'sine'), r * 700 + i * 45); }
function door() { creak(); setTimeout(() => thud(), 700); }
function step() { tick(110 + Math.random() * 30, .06, .18, 'triangle'); }
function thud() { tick(90, .25, .5, 'sine'); tick(140, .12, .25, 'triangle'); }

/* ---------------- story ---------------- */
const START = { px: -.7, py: 1.55, pz: 9, lx: 0, ly: 1.95, lz: 0 };
const shot = { ...START };
let state = 'street', headDown = 1;
const BIO = 'AI/ML engineer, Indore.\n\nI build AI that survives production: LLMs, RAG, and the MLOps that keeps them honest.\n\nTwo years. Four firms. Every case closed.';
let typer, typing = false;
function typeIt() {
  clearInterval(typer); $('type').textContent = ''; let i = 0; typing = true;
  typer = setInterval(() => {
    $('type').textContent = BIO.slice(0, ++i);
    if (BIO[i - 1] && BIO[i - 1].trim() && i % 2) tick(2300 + Math.random() * 500, .018, .04);
    if (i >= BIO.length) { clearInterval(typer); typing = false; gsap.to('#stamp', { opacity: 1, scale: 1, duration: .25, ease: 'power4.in', onComplete: () => { thud(); setTimeout(() => chapters.start(), 700); } }); }
  }, 34);
}
function flickOn() {
  const L = { v: 0 };
  gsap.timeline({ onUpdate: () => { lamp.v = L.v; } })
    .to(L, { v: .7, duration: .04 }).to(L, { v: .05, duration: .07 }).to(L, { v: .9, duration: .05 })
    .to(L, { v: .25, duration: .1 }).to(L, { v: 1, duration: .35, ease: 'power2.out' });
  const H = { h: 1 }; gsap.to(H, { h: 0, duration: 1, delay: .9, ease: 'power2.out', onUpdate: () => { headDown = H.h; } });
}
let mode = 'tour';
function enter(md = 'tour') {
  mode = md;
  if (state !== 'street') return; if (md === 'play') det.root.visible = false; state = 'moving'; audio();
  gsap.to('#street', { opacity: 0, duration: .5, onComplete: () => { $('street').style.pointerEvents = 'none'; } });
  gsap.timeline()
    .to(shot, { px: 0, py: 1.5, pz: 2.4, lx: 0, ly: 1.4, lz: -2, duration: 2.6, ease: 'power2.inOut' })
    .add(creak, '-=.7')
    .to(world.door?.rotation || {}, { y: 1.7, duration: 1.4, ease: 'power2.inOut' }, '-=.8')
    .to(shot, { px: .1, py: 1.5, pz: -2.2, lx: 0, ly: 1.22, lz: -5.3, duration: 3, ease: 'power2.inOut' }, '-=.4')
    .to(S.fog, { density: .02, duration: 2.4 }, '<')
    .add(() => { state = 'office'; if (rainG) rainG.gain.linearRampToValueAtTime(.05, ac.currentTime + 1.5); })
    .add(() => { tick(700, .07, .35); flickOn(); }, '+=.6')
    .add(() => {
      gsap.to('#tools', { opacity: 1, duration: .8, delay: 1.2 });
      if (mode === 'play') { gsap.to(shot, { px: -.2, py: 1.6, pz: -3.5, lx: -.2, ly: .84, lz: -4.58, duration: 2.2, ease: 'power2.inOut', onComplete: () => { det.root.visible = false; play.start(); } }); return; }
      gsap.to('#note', { opacity: 1, y: 0, duration: .9, ease: 'power3.out' });
      gsap.to('#hint', { opacity: 1, duration: .8, delay: 1.2 });
      typeIt();
    }, '+=1.1');
}
$('enter').onclick = () => enter('tour');
$('play').onclick = () => { audio(); rain.showBriefing(() => enter('play')); };
$('replay').onclick = () => {
  play.stop(); chapters.reset(); gsap.killTweensOf(shot);
  clearInterval(typer); gsap.killTweensOf(shot); Object.assign(shot, START);
  lamp.v = 0; headDown = 1; (S.fog as THREE.FogExp2).density = .055; state = 'street';
  gsap.set('#note', { opacity: 0, y: 16 }); gsap.set('#stamp', { opacity: 0, scale: 2 }); gsap.set(['#hint', '#tools'], { opacity: 0 });
  $('street').style.pointerEvents = 'auto'; gsap.to('#street', { opacity: 1, duration: .6 });
};
$('mute').onclick = () => { muted = !muted; if (master) master.gain.value = muted ? 0 : 1; $('mute').textContent = muted ? 'SOUND OFF' : 'SOUND ON'; };
gsap.set('#note', { y: 16 });
const chapters = initChapters({ THREE, S, cam, shot, gsap, R, sfx: { tick, thud, paper, slide } });
const toTour = () => { play.stop(); det.root.visible = true; Object.assign(shot, { px: .1, py: 1.5, pz: -2.2, lx: 0, ly: 1.22, lz: -5.3 }); ev.show(false); chapters.start(); gsap.to('#note', { opacity: 1, y: 0, duration: .8 }); typeIt(); };
let play;
const eggs = initEggs({ THREE, S, cam, lamp, gsap, det, chapters, sfx: { tick, thud }, setHead: (h) => gsap.to({ h: headDown }, { h, duration: .8, onUpdate() { headDown = this.targets()[0].h; } }), getState: () => (play?.active ? 'game' : state), steam: (ms) => chapters.steam(ms) });
const ev = buildEvidence(THREE, S, manager);
function deskView() {
  state = 'office'; lamp.v = 1; (S.fog as THREE.FogExp2).density = .02; det.root.visible = false; $('street').style.display = 'none';
  Object.assign(shot, { px: -.32, py: 1.5, pz: -3.62, lx: -.3, ly: .82, lz: -4.62 });
}
const rain = initRain({ sfx: { tick, thud, paper }, ac: () => ac, snapshot: () => { comp.render(); return R.domElement.toDataURL('image/jpeg', .85); } });
const amb = initAmbience({ THREE, S, cam, manager, gsap, ac: () => ac, master: () => master, lamp, flickOn, moon, sfx: { tick, thud, paper, ring, slide }, play: () => play });
play = initGame({ THREE, S, cam, gsap, sfx: { tick, thud, paper }, ac: () => ac, master: () => master, ev, rain, lamp, toTour,
  ambient: amb.defs, extraPick: amb.picks, onClock: amb.onClock, little: amb.LITTLE, isRinging: () => amb.ringing, answer: amb.answer, onStart: amb.start, onStop: amb.stop,
  again: () => { play.start(); }, dawn: () => { gsap.to(S.fog.color, { r: .32, g: .26, b: .3, duration: 3 }); } });
if (new URLSearchParams(location.search).get('preview') === 'rain') {
  const bar = document.createElement('div'); bar.id = 'rg-dev';
  bar.innerHTML = '<button data-a="b">BRIEFING</button><button data-a="d">DESK</button><button data-a="p">PHONE</button><button data-a="v">VAULT</button>';
  ev.show(true);
  document.body.appendChild(bar);
  bar.onclick = (e) => { const a = (e.target as HTMLElement).dataset.a; audio(); if (a === 'b') rain.showBriefing(() => enter('tour')); if (a === 'p') rain.openPhone(); if (a === 'd') deskView(); if (a === 'v') rain.openVault(); };
}
{ const d = new Date(); $('clock').textContent = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).toUpperCase(); }

let mx = 0, my = 0, smx = 0, smy = 0;
addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = -(e.clientY / innerHeight * 2 - 1); });

// warm-up: compile every shader and upload every texture (including the hidden office) before the loader lifts,
// so walking in never hitches or shows a half-textured room
async function warmUp() {
  const hidden = []; S.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { await R.compileAsync(S, cam); } catch (e) { R.compile(S, cam); }
  S.traverse((o: any) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) for (const k in m) { const t = m[k]; if (t && t.isTexture) R.initTexture(t); } });
  for (const o of hidden) o.visible = false;
}
manager.onLoad = async () => {
  if (world.ready) return;
  await warmUp();
  world.ready = true;
  gsap.to('#loader', { opacity: 0, duration: 1, delay: .3, onComplete: () => $('loader').remove() });
  gsap.to('#street', { opacity: 1, duration: 1.2, delay: 1 });
};

/* ---------------- loop ---------------- */
const clock = new THREE.Clock(); let si = 0;
const look = new THREE.Vector3();
function loop() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  smx += (mx - smx) * .05; smy += (my - smy) * .05;
  const pa = rg.attributes.position.array;
  for (let i = 0; i < RN; i++) {
    const k = i * 6, dy = rv[i] * dt; pa[k + 1] -= dy; pa[k + 4] -= dy;
    if (pa[k + 1] < .02) {
      if (pa[k + 2] > -.3 && Math.random() < .1) { const s = splashes[si++ % splashes.length]; s.m.position.set(pa[k], .17, pa[k + 2]); s.t = 0; }
      rainPos(i, 7 + Math.random());
    }
  }
  rg.attributes.position.needsUpdate = true;
  for (const s of splashes) { s.t = Math.min(1, s.t + dt * 2.6); s.m.scale.setScalar(.4 + s.t * 2.2); s.m.material.opacity = (1 - s.t) * .55; }
  const fl = Math.random() < .015 ? .12 : 1;
  for (const m of world.neonMats) m.emissiveIntensity = 6 * fl * (.94 + Math.sin(t * 40) * .06);
  drawGobo();
  const dpa = dg.attributes.position.array;
  for (let i = 0; i < DN; i++) { dpa[i * 3] += Math.sin(t * .3 + i) * .0005; dpa[i * 3 + 1] += Math.cos(t * .21 + i * 1.7) * .0004; }
  dg.attributes.position.needsUpdate = true;
  for (const u of bakedUniforms) { u.k.value = lamp.v; u.fogDensity.value = (S.fog as THREE.FogExp2).density; }
  if (world.doorGlass) world.doorGlass.emissiveIntensity = .25 + lamp.v * .6;
  lampL.intensity = lamp.v * 9; lampFill.intensity = lamp.v * 1.4;
  bulb.material.color.setRGB(lamp.v * 6, lamp.v * 3.6, lamp.v * 1.6);
  det.update(t, dt, {
    yaw: state === 'office' ? smx * .6 : 0,
    pitch: headDown * .9 + (state === 'office' ? -smy * .35 : 0),
    typing: typing ? 1 : 0,
  });
  const sway = state === 'office' ? 1 : 0;
  if (play.active) play.camera(dt); else {
  cam.position.set(shot.px + smx * .2 * sway, shot.py + smy * .08 * sway + Math.sin(t * .45) * .008, shot.pz);
  look.set(shot.lx + smx * .14, shot.ly, shot.lz); cam.lookAt(look); }
  chapters.update(t); eggs.update(); ev.update(lamp.v); amb.update(dt);
  $('grain').style.transform = `translate(${(Math.random() * 24) | 0}px,${(Math.random() * 24) | 0}px)`;
  comp.render(); requestAnimationFrame(loop);
}
loop();
(window as any).__case = { amb, rain, ev, deskView, shot, lamp, S, cam, det, POSE, chapters, play, enter, setState: (s) => { state = s; }, head: (h) => { headDown = h; } };

}
