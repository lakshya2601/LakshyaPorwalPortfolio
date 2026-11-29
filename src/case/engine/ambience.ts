import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
// Life in the office that has nothing to do with the case: a radio, today's paper, the cold kulhad,
// the desk drawer, the wall calendar and licence, the wall clock, the lamp switch, power cuts,
// lightning, night sounds, a mosquito and Asha calling the office line.
export function initAmbience(ctx) {
  const { THREE, S, cam, gsap, ac, master, lamp, flickOn, moon, sfx } = ctx;
  const play = () => ctx.play();
  const A = '/case/assets/ambient/', AU = '/case/assets/audio/';
  const group = new THREE.Group(); group.visible = false; S.add(group);
  const picks = [];
  const tl = new THREE.TextureLoader();
  const tex = (f) => { const t = tl.load(A + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tag = (o, id) => { o.userData.id = id; picks.push(o); return o; };
  const hitbox = (id, size, pos) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(...pos); group.add(m); return tag(m, id); };

  /* ---------------- transistor radio (left end of the desk) ---------------- */
  const radio = new THREE.Group(); radio.position.set(-1.02, .826, -4.5); radio.rotation.y = .62; group.add(radio);
  const leather = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#3a1614'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,220,200'},${Math.random() * .08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  const body = new THREE.Mesh(new RoundedBoxGeometry(.25, .15, .075, 4, .018), std({ map: leather, roughness: .7 }));
  body.position.y = .075; body.castShadow = true; radio.add(body);
  const face = canvasTex(512, 300, (x, w, h) => {
    x.fillStyle = '#1b1612'; x.fillRect(0, 0, w, h);
    for (let yy = 20; yy < 200; yy += 12) for (let xx = 20; xx < 300; xx += 12) { x.fillStyle = '#060504'; x.beginPath(); x.arc(xx, yy, 3.4, 0, 7); x.fill(); }
    x.fillStyle = '#d9c9a0'; x.fillRect(320, 30, 170, 120); x.strokeStyle = '#8a7a58'; x.lineWidth = 3; x.strokeRect(320, 30, 170, 120);
    x.fillStyle = '#3a2e22'; x.font = 'bold 16px Courier New'; x.fillText('MW  540  700  1000  1400', 326, 62); x.fillText('SW  6   7   9   11  15', 326, 112);
    for (let i = 0; i < 16; i++) { x.fillRect(330 + i * 10, 70, 1.5, i % 4 ? 6 : 12); x.fillRect(330 + i * 10, 120, 1.5, i % 4 ? 6 : 12); }
    x.fillStyle = '#b3261e'; x.fillRect(402, 34, 3, 112);
    x.fillStyle = '#c9b48a'; x.font = 'bold 22px Georgia'; x.fillText('SANGEET', 336, 200); x.font = '14px Georgia'; x.fillText('3 BAND · TRANSISTOR', 336, 222);
    x.fillStyle = '#2a2018'; x.fillRect(0, 240, w, 60);
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(.23, .135), std({ map: face, roughness: .5, metalness: .1 }));
  front.position.set(0, .075, .0381); radio.add(front);
  for (const kx of [.07, .105]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.013, .014, .016, 20), std({ color: 0x2b2420, roughness: .35, metalness: .3 })); k.rotation.x = Math.PI / 2; k.position.set(kx, .03, .045); radio.add(k); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(.085, .006, 8, 24, Math.PI), std({ color: 0x2a1410, roughness: .8 })); strap.position.set(0, .15, 0); radio.add(strap);
  const radioLed = new THREE.PointLight(0xffb060, 0, .35, 2); radioLed.position.set(.06, .1, .08); radio.add(radioLed);
  tag(body, 'radio'); tag(front, 'radio');

  /* ---------------- today's paper, folded, under the kulhad ---------------- */
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.21, .285), std({ map: tex('newspaper.jpg'), roughness: .95, color: 0x8a8578 }));
  paper.rotation.set(-Math.PI / 2, 0, .42); paper.position.set(.5, .8285, -4.3); paper.receiveShadow = true; group.add(paper); tag(paper, 'paper');

  /* ---------------- kulhad (baked into the desk; give it a hit area) ---------------- */
  hitbox('kulhad', [.09, .1, .09], [.62, .88, -4.3]);
  /* ---------------- banker's lamp switch ---------------- */
  hitbox('lamp', [.3, .22, .22], [.85, 1.1, -4.75]);

  /* ---------------- back wall: calendar, licence, clipping, clock ---------------- */
  const wallM = (f) => new THREE.MeshBasicMaterial({ map: tex(f), color: 0x6d675e });
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(.3, .433), wallM('calendar.jpg')); cal.position.set(-.72, 1.78, -7.43); cal.rotation.z = .02; group.add(cal); tag(cal, 'calendar');
  const lic = new THREE.Mesh(new THREE.PlaneGeometry(.42, .3), wallM('licence.jpg')); lic.position.set(-1.6, 1.85, -7.437); group.add(lic); tag(lic, 'licence');
  const clipM = new THREE.Mesh(new THREE.PlaneGeometry(.19, .222), wallM('clipping.jpg')); clipM.position.set(-1.12, 1.82, -7.43); clipM.rotation.z = -.05; group.add(clipM); tag(clipM, 'clipping');
  const handM = new THREE.MeshBasicMaterial({ color: 0x1a1612 });
  const mkHand = (len, w) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), handM); m.position.y = len / 2 - .012; g.add(m); g.position.set(-1.6, 2.55, -7.425); group.add(g); return g; };
  const hH = mkHand(.09, .012), hM = mkHand(.135, .008), hS = mkHand(.145, .003); hS.children[0].material = new THREE.MeshBasicMaterial({ color: 0x9a2a20 });
  hitbox('clock', [.42, .42, .05], [-1.6, 2.55, -7.42]);

  /* ---------------- the desk drawer (centre drawer, slides out toward you) ---------------- */
  const drawer = new THREE.Group(); drawer.position.set(0, .655, -4.48); drawer.visible = false; group.add(drawer);
  const woodM = std({ color: 0x4a2c1a, roughness: .7 });
  const tray = new THREE.Group(); drawer.add(tray);
  const plank = (sz, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), woodM); m.position.set(...p); m.receiveShadow = true; tray.add(m); };
  plank([1.0, .012, .5], [0, 0, 0]); plank([1.0, .09, .015], [0, .045, .25]); plank([1.0, .09, .015], [0, .045, -.25]); plank([.015, .09, .5], [.5, .045, 0]); plank([.015, .09, .5], [-.5, .045, 0]);
  const torch = new THREE.Group(); torch.position.set(-.3, .03, .05); torch.rotation.y = .5; tray.add(torch);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .19, 20), std({ color: 0x151515, roughness: .4 })); c.rotation.z = Math.PI / 2; torch.add(c);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.028, .02, .05, 20), std({ color: 0xc8c8c8, metalness: 1, roughness: .25 })); h.rotation.z = Math.PI / 2; h.position.x = .115; torch.add(h); }
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .05, 14), std({ color: i ? 0xd4a017 : 0x222222, roughness: .4, metalness: .4 })); b.rotation.set(0, 0, Math.PI / 2); b.position.set(-.1 + i * .03, .008, .16 + i * .02); tray.add(b); }
  const cass = new THREE.Mesh(new THREE.BoxGeometry(.1, .012, .064), [0, 0, std({ map: tex('cassette.png'), roughness: .5 }), 0, 0, 0].map((m) => m || std({ color: 0x1a1a1c, roughness: .5 })));
  cass.position.set(.08, .012, -.05); cass.rotation.y = -.25; tray.add(cass);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .1, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: .85, roughness: .1, transparent: true, opacity: .35 })); jar.position.set(.3, .055, .1); tray.add(jar);
  for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .003, 16), std({ color: i % 3 ? 0xb8b8b0 : 0xc9a24a, metalness: 1, roughness: .35 })); c.position.set(.3 + (Math.random() - .5) * .04, .01 + i * .004, .1 + (Math.random() - .5) * .04); c.rotation.set(Math.random() * .4, 0, Math.random() * .4); tray.add(c); }
  const bisc = new THREE.Mesh(new THREE.BoxGeometry(.12, .025, .055), [0, 0, std({ map: tex('biscuits.png'), roughness: .6 }), 0, 0, 0].map((m) => m || std({ color: 0xe8b830, roughness: .6 })));
  bisc.position.set(-.05, .014, -.14); bisc.rotation.y = .3; tray.add(bisc);
  const drawerLight = new THREE.PointLight(0xffc890, 0, 1.1, 2); drawerLight.position.set(-.1, .42, .3); drawer.add(drawerLight);
  hitbox('drawer', [.8, .04, .13], [-.1, .8, -4.1]);
  let drawerOpen = false;
  const closeBtn = document.createElement('button'); closeBtn.className = 'amb-close'; closeBtn.textContent = 'CLOSE THE DRAWER'; document.body.appendChild(closeBtn);
  function toggleDrawer() {
    const g = play(); if (!g) return;
    drawerOpen = !drawerOpen; sfx.slide?.();
    if (drawerOpen) {
      drawer.visible = true; drawer.position.z = -4.48;
      gsap.to(drawer.position, { z: -3.74, duration: .7, ease: 'power2.out' }); gsap.to(drawerLight, { intensity: .22, duration: .5 });
      g.focus({ px: 0, py: 1.5, pz: -3.28, lx: 0, ly: .64, lz: -3.8 }); closeBtn.classList.add('on');
      g.say('YOU: Torch, spare cells, Papa\'s old cassette, coins for the chaiwala, half a packet of biscuits. Nothing that helps Rakesh.', 7000);
    } else {
      gsap.to(drawer.position, { z: -4.48, duration: .6, ease: 'power2.in', onComplete: () => { drawer.visible = false; } }); gsap.to(drawerLight, { intensity: 0, duration: .4 });
      g.focus(null); closeBtn.classList.remove('on');
    }
  }
  closeBtn.onclick = () => { if (drawerOpen) toggleDrawer(); };

  /* ---------------- audio helpers ---------------- */
  const noiseBuf = (sec) => { const a = ac(); const b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  function noise(sec, f, q, vol, env = (g, t) => { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + sec); }, type = 'lowpass') {
    const a = ac(); if (!a) return; const s = a.createBufferSource(); s.buffer = noiseBuf(sec + .1); const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = a.createGain(); env(g, a.currentTime); s.connect(fl).connect(g).connect(master()); s.start();
  }
  function tone(f, sec, vol, type = 'sine', f2?) {
    const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + sec);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + sec); o.connect(g).connect(master()); o.start(); o.stop(a.currentTime + sec + .05);
  }
  const bufs = {};
  async function clip(name) { const a = ac(); if (!a) return null; if (!bufs[name]) { const r = await fetch(AU + name + '.mp3'); bufs[name] = await a.decodeAudioData(await r.arrayBuffer()); } return bufs[name]; }
  function thunder(far) { noise(4, far ? 160 : 260, .7, .0001, (g, t) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(far ? .35 : .7, t + .12); g.gain.exponentialRampToValueAtTime(.12, t + 1.2); g.gain.exponentialRampToValueAtTime(.0001, t + 4); }); }
  function distantHorn() {
    const a = ac(); if (!a) return; const g = a.createGain(); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; g.connect(f).connect(master());
    const t = a.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .3); g.gain.setValueAtTime(.035, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 2.6);
    for (const fq of [277, 349]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(g); o.start(t); o.stop(t + 2.7); }
  }
  function dog() { for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) setTimeout(() => { tone(480, .16, .03, 'sawtooth', 260); noise(.12, 900, 1, .015, undefined, 'bandpass'); }, i * 330); }
  function drip() { if (!ac()) return; tone(1300 + Math.random() * 300, .25, .018, 'sine', 900); }
  function slap() { noise(.12, 2500, .6, .5, undefined, 'bandpass'); }

  /* ---------------- radio ---------------- */
  let radioSrc = null;
  async function toggleRadio() {
    const a = ac(); if (!a) return;
    if (radioSrc) { try { radioSrc.stop(); } catch { /* stopped */ } radioSrc = null; radioLed.intensity = 0; tone(180, .05, .1, 'square'); return; }
    tone(180, .05, .1, 'square'); noise(.6, 3000, .3, .08, undefined, 'bandpass'); radioLed.intensity = .25;
    const b = await clip('radio_news'); if (!b) return;
    const s = a.createBufferSource(); s.buffer = b; const g = a.createGain(); g.gain.value = .55; s.connect(g).connect(master()); s.start(a.currentTime + .5); radioSrc = s;
    s.onended = () => { if (radioSrc === s) { radioSrc = null; radioLed.intensity = 0; } };
    const caps = [[5.4, 'Radio Indore 101.4, the night news.'], [10.1, 'Rain in the city for the ninth day in a row. The Khan river is near the danger mark.'], [16.7, 'Waterlogging on A.B. Road near Palasia; traffic has been diverted.'], [22.4, 'Sarafa chaupati stayed shut for the third night running.']];
    caps.forEach(([t, c]) => setTimeout(() => { if (radioSrc === s) play()?.say(`RADIO: ${c}`, 4800); }, (t as number) * 1000));
  }

  /* ---------------- power cut ---------------- */
  let powerCutAt = 0, powerCutDone = false;
  function powerCut() {
    const g = play(); if (!g || powerCutDone) return; powerCutDone = true;
    const L = { v: lamp.v }; gsap.to(L, { v: 0, duration: .08, onUpdate: () => { lamp.v = L.v; } }); tone(90, .3, .2, 'sine', 40);
    setTimeout(() => { for (let i = 0; i < 3; i++) setTimeout(() => tone(2800, .09, .05, 'square'), i * 260); }, 1400);
    setTimeout(() => { flickOn(); g.say('YOU: Power cut. The inverter kicks in. Again.', 4500); g.noticed('powercut'); }, 2600);
  }

  /* ---------------- lightning ---------------- */
  const flash = document.createElement('div'); flash.id = 'amb-flash'; document.body.appendChild(flash);
  function lightning() {
    const near = Math.random() < .4; const base = moon.intensity;
    const strike = (d) => setTimeout(() => { flash.style.opacity = near ? '.28' : '.14'; moon.intensity = base * 6; setTimeout(() => { flash.style.opacity = '0'; moon.intensity = base; }, 70); }, d);
    strike(0); strike(160); if (near) strike(380);
    setTimeout(() => thunder(!near), (near ? 900 : 2600) + Math.random() * 900);
  }

  /* ---------------- mosquito ---------------- */
  const mos = document.createElement('div'); mos.id = 'amb-mosquito'; mos.innerHTML = '<svg viewBox="0 0 40 30" width="26" height="20"><g stroke="#111" stroke-width="1.2" fill="none"><path d="M20 15 L8 6 M20 15 L32 6" stroke="rgba(200,210,230,.55)" stroke-width="3"/><path d="M20 15 L10 26 M20 15 L30 26 M20 15 L6 18 M20 15 L34 18"/></g><ellipse cx="20" cy="15" rx="7" ry="2.4" fill="#151515"/><path d="M13 15 L4 13" stroke="#151515" stroke-width="1"/></svg>';
  document.body.appendChild(mos);
  let mosOn = false, mosT = 0, mosOsc = null, mosPan = null, mosGain = null, mosX = 0, mosY = 0;
  function spawnMosquito() {
    const a = ac(); if (mosOn) return; mosOn = true; mosT = 0; mos.classList.add('on'); mos.classList.remove('dead');
    if (a) {
      mosOsc = a.createOscillator(); mosOsc.type = 'sawtooth'; mosOsc.frequency.value = 560; const lfo = a.createOscillator(); lfo.frequency.value = 9; const lg = a.createGain(); lg.gain.value = 18; lfo.connect(lg).connect(mosOsc.frequency); lfo.start();
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 2; mosGain = a.createGain(); mosGain.gain.value = 0; mosPan = a.createStereoPanner ? a.createStereoPanner() : null;
      mosOsc.connect(bp).connect(mosGain); (mosPan ? mosGain.connect(mosPan).connect(master()) : mosGain.connect(master())); mosOsc.start(); mosOsc._lfo = lfo;
    }
  }
  function endMosquito(dead) {
    mosOn = false; mos.classList.toggle('dead', !!dead); setTimeout(() => mos.classList.remove('on'), dead ? 900 : 10);
    if (mosOsc) { const a = ac(); mosGain.gain.setTargetAtTime(0, a.currentTime, .1); const o = mosOsc; setTimeout(() => { try { o.stop(); o._lfo.stop(); } catch { /* stopped */ } }, 400); mosOsc = null; }
  }
  mos.onpointerdown = (e) => {
    e.stopPropagation(); slap(); const hit = Math.random() < .7;
    if (hit) { endMosquito(true); play()?.noticed('mosquito'); play()?.say('YOU: Got it. One less witness.', 3500); }
    else { play()?.say('YOU: Missed.', 2000); mosT = Math.max(mosT, 5); }
  };

  /* ---------------- Asha calls the office line ---------------- */
  const ASHA = [
    { at: 220, id: 'asha1', clip: 'asha_call_1', subs: [[.5, 'ASHA: “Hello? Main Asha… didi ke phone se. Kuch pata chala?” <span class="en">Hello? It\'s Asha… from my sister\'s phone. Anything?</span>'], [4.45, 'ASHA: “Theek hai… main phone ke paas hi baithi hoon.” <span class="en">Okay… I\'m sitting right by the phone.</span>']] },
    { at: 250, id: 'asha2', clip: 'asha_call_2', subs: [[.5, 'ASHA: “Maaf kijiye, baar baar phone kar rahi hoon…” <span class="en">Sorry, I keep calling…</span>'], [3.82, 'ASHA: “Bas unhe dhoondh lijiye. Please.” <span class="en">Just find him. Please.</span>']] },
  ];
  const rang = new Set(); let ringing = null, ringTimer = null;
  function ringOffice(c) {
    const g = play(); if (!g || rang.has(c.id)) return; rang.add(c.id); ringing = c; let n = 0;
    g.toast('The office phone is ringing.');
    const one = () => { if (ringing !== c) return; sfx.ring(); if (++n < 6) ringTimer = setTimeout(one, 2800); else { ringing = null; g.say('YOU: It stopped ringing.', 3000); } };
    one();
  }
  async function answer() {
    const c = ringing; if (!c) return false; ringing = null; clearTimeout(ringTimer);
    const g = play(); tone(300, .08, .1, 'square');
    const a = ac(); const b = await clip(c.clip).catch(() => null);
    if (a && b) { const s = a.createBufferSource(); s.buffer = b; const gg = a.createGain(); gg.gain.value = 1.1; s.connect(gg).connect(master()); s.start(); }
    c.subs.forEach(([t, h]) => setTimeout(() => { const [w, ...r] = (h as string).split(':'); g.sayRaw(w + ':', r.join(':').trim(), 4200); }, (t as number) * 1000));
    setTimeout(() => g.sayRaw('YOU:', c.id === 'asha1' ? '“Soon, Asha. Stay by the phone.”' : '“I\'m close. I\'ll call you myself.”', 4000), (c.id === 'asha1' ? 8.3 : 7.5) * 1000);
    g.noticed(c.id); return true;
  }

  /* ---------------- hover text + clicks ---------------- */
  const coldLine = () => ((play()?.mins || 0) < 225 ? 'Still a little warm.' : 'Cold. Third one tonight.');
  const defs = {
    radio: { k: 'ON THE DESK', t: 'Transistor radio', d: 'Papa\'s old three-band set. The tuning dial sticks on MW.', v: 'Click to switch it on or off.', click: toggleRadio },
    paper: { k: 'ON THE DESK', t: 'This morning\'s Indore Samachar', d: 'Nine days of rain. The kulhad left a ring on the front page.', v: 'Click to read.', click: () => play()?.showCard(A + 'newspaper.jpg', 'YOU: Nine days of rain. And somewhere in it, a man in a godown.') },
    kulhad: { k: 'ON THE DESK', t: 'Kulhad of chai', d: 'From the stall downstairs, hours ago.', v: 'Click to sip.', click: () => { noise(.5, 1200, .5, .06, undefined, 'bandpass'); play()?.say(`YOU: ${coldLine()}`, 3500); } },
    lamp: { k: 'ON THE DESK', t: 'Banker\'s lamp', d: 'Green glass shade, brass chain switch.', v: 'Click to pull the chain.', click: () => {
      tone(1500, .03, .1, 'square');
      if (lamp.v > .5) { const L = { v: lamp.v }; gsap.to(L, { v: .12, duration: .1, onUpdate: () => { lamp.v = L.v; } }); play()?.say('YOU: Darker. Not helping.', 3000); }
      else flickOn();
    } },
    drawer: { k: 'YOUR DESK', t: 'Centre drawer', d: 'Sticks in the monsoon. Always has.', v: 'Click to open.', click: toggleDrawer },
    calendar: { k: 'ON THE WALL', t: 'Kirana store calendar', d: 'Free from Shubh Laxmi Kirana Stores, Malharganj. Days crossed off up to yesterday. Rent is due on the 22nd.', v: 'Click to look closer.', click: () => play()?.showCard(A + 'calendar.jpg', 'YOU: Rent due tomorrow. Today, technically.') },
    licence: { k: 'ON THE WALL', t: 'Registration certificate', d: 'L. Porwal Investigations, Siyaganj. Framed crooked since 2019.', v: 'Click to look closer.', click: () => play()?.showCard(A + 'licence.jpg', 'YOU: Six years. Still crooked.') },
    clipping: { k: 'ON THE WALL', t: 'Old newspaper clipping', d: 'March 2025: the ration-card story. The first time Rakesh came to you.', v: 'Click to read.', click: () => play()?.showCard(A + 'clipping.jpg', 'YOU: "Follow the paper trail." He never let me forget I said that.') },
    clock: { k: 'ON THE WALL', t: 'Wall clock', d: 'Runs two minutes fast. Has for years.', v: 'Listen to it tick.', click: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(2400, .02, .05, 'square'), i * 500); } },
  };
  const LITTLE = ['radio', 'paper', 'kulhad', 'lamp', 'drawer', 'calendar', 'licence', 'clipping', 'clock', 'mosquito', 'asha1', 'asha2', 'powercut'];

  /* ---------------- timeline of the night ---------------- */
  let running = false, tAcc = 0, nextLightning = 0, nextHorn = 0, nextDog = 0, nextDrip = 0, nextTick = 0, nextMos = 0, startT = 0;
  function start() {
    running = true; group.visible = true; tAcc = 0; startT = 0; rang.clear(); powerCutDone = false; drawerOpen = false; drawer.visible = false; closeBtn.classList.remove('on');
    powerCutAt = 80 + Math.random() * 90; nextLightning = 14 + Math.random() * 10; nextHorn = 30 + Math.random() * 30; nextDog = 55 + Math.random() * 40; nextDrip = 2; nextTick = 1; nextMos = 40 + Math.random() * 30;
  }
  function stop() { running = false; group.visible = false; if (radioSrc) toggleRadio(); endMosquito(false); ringing = null; clearTimeout(ringTimer); closeBtn.classList.remove('on'); }
  function onClock(mins) {
    const sec = (performance.now() / 1000) % 60;
    hH.rotation.z = -((mins / 60) % 12) / 12 * Math.PI * 2; hM.rotation.z = -(mins % 60 + 2) / 60 * Math.PI * 2; void sec;
    for (const c of ASHA) if (mins >= c.at && !rang.has(c.id) && running) setTimeout(() => { const g = play(); if (g?.mode === 'desk') ringOffice(c); else rang.delete(c.id); }, 6000);
  }
  function update(dt) {
    if (!running) return;
    tAcc += dt; const g = play(); const calm = g && g.mode !== 'end' && g.mode !== 'act';
    hS.rotation.z = -Math.floor(performance.now() / 1000 % 60) / 60 * Math.PI * 2;
    if (tAcc > nextTick) { nextTick = tAcc + 1; tone(2600, .012, .008, 'square'); }
    if (tAcc > nextDrip) { nextDrip = tAcc + 1.6 + Math.random() * .8; drip(); }
    if (tAcc > nextLightning) { nextLightning = tAcc + 35 + Math.random() * 50; lightning(); }
    if (tAcc > nextHorn) { nextHorn = tAcc + 70 + Math.random() * 70; distantHorn(); }
    if (tAcc > nextDog) { nextDog = tAcc + 90 + Math.random() * 80; dog(); }
    if (calm && !powerCutDone && tAcc > powerCutAt && g.mode === 'desk') powerCut();
    if (calm && tAcc > nextMos && g.mode === 'desk') { nextMos = tAcc + 70 + Math.random() * 50; spawnMosquito(); }
    if (mosOn) {
      mosT += dt; const tt = mosT;
      mosX = innerWidth * (.15 + .7 * (.5 + .5 * Math.sin(tt * .7 + Math.sin(tt * 2.3) * .6))); mosY = innerHeight * (.2 + .5 * (.5 + .5 * Math.sin(tt * 1.1 + 1.3 + Math.cos(tt * 3.1) * .5)));
      mos.style.transform = `translate(${mosX}px,${mosY}px) rotate(${Math.sin(tt * 9) * 20}deg)`;
      if (mosGain) { const a = ac(); mosGain.gain.setTargetAtTime(.025 + .03 * Math.max(0, Math.sin(tt * 1.7)), a.currentTime, .05); if (mosPan) mosPan.pan.setTargetAtTime((mosX / innerWidth) * 2 - 1, a.currentTime, .05); }
      if (mosT > 11) endMosquito(false);
    }
  }
  return { start, stop, update, onClock, defs, picks: () => (group.visible ? picks : []), answer, get ringing() { return !!ringing; }, LITTLE, _force: { powerCut, lightning, spawnMosquito, ring: () => ringOffice(ASHA[0]) } };
}
