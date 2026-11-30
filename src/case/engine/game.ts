import { animate, stagger } from 'animejs';
// THE RAIN DOESN'T STOP: a first-person case at the detective's desk.
// One night in July. Nine steps in three acts; each step unlocks only the things it needs.
//
// The night, in order:
//   8:40 PM  Rakesh meets his source Pappu (a godown loader) at Chai Thikana, Geeta Bhawan
//   10:20    shows the draft to his editor Vinod, who says "hold it"
//   10:58    bus 21, Regal Square -> Sarwate
//   11:41    Vinod calls: "where exactly are you?"
//   11:44    live location to Asha: Chhoti Gwaltoli
//   11:47    taken; his watch breaks; location stops
//   ~1:30 AM Asha finds his bag and watch there
//   2:15     ransom call on Asha's phone
//   2:45     Asha brings everything to Porwal (his notebook: "if it gets bad, go to Porwal")
//   3:12     the game starts. The truck leaves Godown B at 5:00.
export function initGame(ctx) {
  const { THREE, S, cam, gsap, sfx, ac, master, ev, rain } = ctx;
  const el = (h: string): HTMLElement => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild as HTMLElement; };
  const P = '/case/assets/props/', AU = '/case/assets/audio/';
  const NUM = { godown: '1987142160', pappu: '9826231470', vinod: '9827041147' };

  /* ================= UI shell ================= */
  const ui = el(`<div id="gm">
    <div class="gm-obj"><div class="gm-h"><span class="gm-act-l">ACT I · WHERE IS HE?</span><span class="gm-clock">3:12 AM</span></div><ol></ol><div class="gm-sun">the truck leaves Godown B at 5:00</div><div class="gm-little"></div></div>
    <aside class="gm-info"><div class="gm-k"></div><h3></h3><p class="gm-d"></p><p class="gm-v"></p><div class="gm-tip">click to inspect</div></aside>
    <div class="gm-sub"></div>
    <div class="gm-toast"></div>
    <div class="gm-btns"><button class="gm-board">LOOK AT THE BOARD</button><button class="gm-map" disabled>MARK THE MAP</button></div>
    <button class="gm-new">START OVER</button>
    <div class="gm-inspect"><div class="gm-card"></div><div class="gm-ibtns"><button class="gm-flip">FLIP OVER</button><button class="gm-close">PUT IT DOWN</button></div></div>
    <div class="gm-rec"></div>
    <div class="gm-pin"></div>
    <div class="gm-actcard"></div>
    <div class="gm-end"></div>
    <div class="gm-guide"><i></i><span></span></div>
  </div>`);
  document.body.appendChild(ui);
  const q = (s) => ui.querySelector<HTMLElement>(s);
  const objList = q('.gm-obj ol'), info = q('.gm-info'), sub = q('.gm-sub'), toastEl = q('.gm-toast'), clockEl = q('.gm-clock'), actL = q('.gm-act-l');
  const inspect = q('.gm-inspect'), card = q('.gm-card'), rec = q('.gm-rec'), pinUI = q('.gm-pin'), endUI = q('.gm-end'), actCard = q('.gm-actcard');
  const btnBoard = q('.gm-board'), btnMap = ui.querySelector<HTMLButtonElement>('.gm-map');

  /* ================= the nine steps ================= */
  const ACTS = [null,
    { n: 'I', t: 'WHERE IS HE?', clock: 192, line: 'Asha left half an hour ago. Everything she found where Rakesh\'s phone went dead is on your desk, with her phone and the ransom call on it.' },
    { n: 'II', t: 'PROVE IT', clock: 222, line: 'You know the area. The police won\'t raid a godown on a hunch. Prove what\'s inside it, and find out which one.' },
    { n: 'III', t: 'WHO TALKED?', clock: 251, line: 'They knew exactly where Rakesh was at 11:47. Somebody told them. Find out who before you call it in.' },
  ];
  const STEPS = [
    { id: 'listen', act: 1, t: 'Listen to the ransom call on Asha\'s phone', unlock: ['asha'] },
    { id: 'search', act: 1, t: 'Go through his watch, bus ticket and draft story', unlock: ['watch', 'ticket', 'story'] },
    { id: 'godown', act: 1, t: 'Find the godown\'s number and call it', unlock: ['bizcard', 'notebook', 'phone'] },
    { id: 'lab', act: 2, t: 'Read the lab report, then check the packet', unlock: ['lab', 'packet'] },
    { id: 'pappu', act: 2, t: 'Call Pappu, Rakesh\'s source', unlock: ['receipt'] },
    { id: 'which', act: 2, t: 'Godown A or B? Be sure, then mark the map', unlock: ['map'] },
    { id: 'texts', act: 3, t: 'Read Rakesh\'s last messages on Asha\'s phone', unlock: [] },
    { id: 'vinod', act: 3, t: 'Call Vinod, his editor', unlock: ['pressid'] },
    { id: 'police', act: 3, t: 'Call the police (112). Or make Vinod talk first?', unlock: [] },
  ];
  let step = 0, mins = 192, wrong = 0, confronted = false, t0 = 0, mode = 'off', ended = false;
  const done = new Set<string>(), seen = new Set<string>(), heard = new Set<string>(), little = new Set<string>();
  const KEY = 'rain-doesnt-stop-v3';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ step, mins, wrong, confronted, done: [...done], seen: [...seen], heard: [...heard], little: [...little], pins: pinned.map((p) => p.key) })); } catch { /* storage blocked */ } };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const cur = () => STEPS[Math.min(step, STEPS.length - 1)];
  const act = () => cur().act;
  const AMBIENT = new Set<string>();
  const unlocked = (id) => STEPS.slice(0, step + 1).some((s) => s.unlock.includes(id)) || AMBIENT.has(id);
  const reached = (id) => STEPS.findIndex((s) => s.id === id) <= step;

  const fmt = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} AM`;
  function tick(add) { mins += add; clockEl.textContent = fmt(mins); animate(clockEl, { scale: [1.25, 1], duration: 500, ease: 'outBack' }); ctx.onClock?.(mins); }
  function renderObj() {
    const A = ACTS[act()]; actL.textContent = `ACT ${A.n} · ${A.t}`;
    const mine = STEPS.map((s, i) => ({ ...s, i })).filter((s) => s.act === act() && s.i <= step);
    objList.innerHTML = mine.map((s) => `<li class="${done.has(s.id) ? 'ok' : 'now'}">${s.t}</li>`).join('');
    btnMap.disabled = !unlocked('map');
    renderLittle();
  }
  function complete(id) {
    if (done.has(id) || cur().id !== id) return;
    done.add(id); sfx.tick(1200, .08, .12, 'triangle'); tick(7 + Math.round(Math.random() * 4));
    const li = objList.lastElementChild; if (li) { li.className = 'ok'; animate(li, { x: [0, 6, 0], duration: 500, ease: 'outElastic(1, .5)' }); }
    save();
    if (id === 'police') return;
    setTimeout(() => advance(), 2600);
  }
  function advance() {
    if (ended) return;
    const prevAct = act(); step++; save();
    if (act() !== prevAct) showActCard(act()); else { renderObj(); announce(); }
  }
  function announce() {
    const s = cur(); const li = objList.lastElementChild;
    if (li) animate(li, { opacity: [0, 1], x: [-10, 0], duration: 500 });
    toast(`New: ${s.t}`);
    s.unlock.filter((u) => u !== 'map').forEach((u) => ev.items[u] && glint(ev.items[u]));
  }
  function glint(o) { // a soft lift on the things that just became available
    const y = o.position.y; gsap.fromTo(o.position, { y: y + .012 }, { y, duration: .7, ease: 'bounce.out', delay: .2 });
  }
  function showActCard(n) {
    mode = 'act'; [inspect, rec, pinUI].forEach((x) => x.classList.remove('on')); stopClip?.(); recStop?.(); if (document.querySelector('#rg-phone.on')) rain.closePhone();
    mins = Math.max(mins, ACTS[n].clock); clockEl.textContent = fmt(mins); ctx.onClock?.(mins);
    const A = ACTS[n];
    actCard.innerHTML = `<div><small>ACT ${A.n}</small><h2>${A.t}</h2><p>${A.line}</p><span>${fmt(mins)}</span><button>CONTINUE</button></div>`;
    actCard.classList.add('on'); sfx.thud();
    animate(actCard.querySelectorAll('small, h2, p, span, button'), { opacity: [0, 1], y: [16, 0], delay: stagger(180), duration: 700, ease: 'outCubic' });
    actCard.querySelector('button').onclick = () => { actCard.classList.remove('on'); mode = 'desk'; renderObj(); announce(); };
  }
  function toast(t, ms = 3600) { toastEl.textContent = t; gsap.killTweensOf(toastEl); gsap.fromTo(toastEl, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .35 }); gsap.to(toastEl, { opacity: 0, delay: ms / 1000, duration: .6 }); }
  let subT; function say(who, text, ms = 5600) {
    sub.innerHTML = `<b>${who}</b> ${text}`; gsap.killTweensOf(sub); gsap.to(sub, { opacity: 1, duration: .3 }); clearTimeout(subT); subT = setTimeout(() => gsap.to(sub, { opacity: 0, duration: .5 }), ms);
  }
  const sayLine = (line, ms?) => { const [w, ...r] = line.split(':'); say(w + ':', r.join(':').trim(), ms); };

  /* ================= "little things": details that aren't part of the case ================= */
  const LITTLE_TOTAL = ctx.little?.length || 13;
  function renderLittle() { q('.gm-little').textContent = little.size ? `little things noticed: ${little.size} / ${LITTLE_TOTAL}` : ''; }
  function noticed(id) { if (little.has(id) || (ctx.little && !ctx.little.includes(id))) return; little.add(id); renderLittle(); animate(q('.gm-little'), { scale: [1.15, 1], duration: 400 }); save(); }

  /* ================= audio: voice clips ================= */
  const bufs = {};
  async function buf(name) {
    if (bufs[name]) return bufs[name]; const A = ac(); if (!A) return null;
    const r = await fetch(AU + name + '.mp3'); const b = await A.decodeAudioData(await r.arrayBuffer()); bufs[name] = b; return b;
  }
  let stopClip = null;
  async function playClip(name, subs, onEnd?, toPhone = true) {
    stopClip?.(); const A = ac(); const b = await buf(name).catch(() => null);
    const show = (h) => (toPhone ? rain.setSaid(h) : say('', h, 6500));
    if (!A || !b) { subs.forEach((s, i) => setTimeout(() => show(s[1]), i * 3500)); setTimeout(() => onEnd?.(), subs.length * 3500 + 500); return; }
    const src = A.createBufferSource(); src.buffer = b; const g = A.createGain(); g.gain.value = 1.1; src.connect(g).connect(master()); src.start();
    const timers = subs.map(([t, h]) => setTimeout(() => show(h), t * 1000));
    let alive = true; src.onended = () => { if (!alive) return; alive = false; stopClip = null; onEnd?.(); };
    stopClip = () => { if (!alive) return; alive = false; timers.forEach(clearTimeout); try { src.stop(); } catch { /* stopped */ } };
  }
  const H = (hi, en) => `“${hi}” <span class="en">${en}</span>`;

  /* ================= the evidence board ================= */
  const OZ = -7.5, BZ = OZ + .12;
  const board = new THREE.Group(); board.visible = false; S.add(board);
  const cardTex = (title, body, accent) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 360; const x = c.getContext('2d');
    x.fillStyle = '#efe5cd'; x.fillRect(0, 0, 512, 360); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(80,60,30,${Math.random() * .06})`; x.fillRect(Math.random() * 512, Math.random() * 360, 2, 2); }
    x.fillStyle = accent; x.fillRect(0, 0, 512, 12); x.fillStyle = '#1d1813';
    let fs = 40; do { x.font = `bold ${fs}px "Special Elite", "Courier New"`; fs -= 2; } while (x.measureText(title).width > 464 && fs > 20); x.fillText(title, 24, 84);
    x.font = '30px "Special Elite", "Courier New"'; x.fillStyle = '#2b241c';
    const words = body.split(' '); let line = '', y = 140; for (const w of words) { if (x.measureText(line + w).width > 460) { x.fillText(line, 24, y); line = ''; y += 42; } line += w + ' '; } x.fillText(line, 24, y);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const center = new THREE.Mesh(new THREE.PlaneGeometry(.4, .3), new THREE.MeshBasicMaterial({ map: cardTex('RAKESH MEHRA', 'Reporter, Indore Evening Post. Missing since 11:47 PM.', '#1d1813'), color: 0xc9c0ae }));
  center.position.set(1.6, 2.14, BZ + .003); board.add(center);
  const SLOTS = [[.62, 2.62], [2.58, 2.62], [1.1, 2.64], [2.1, 2.64], [.62, 2.12], [2.58, 2.12], [.62, 1.62], [2.58, 1.62], [1.1, 1.6], [2.1, 1.6], [1.6, 2.66], [1.6, 1.6], [1.1, 2.12], [2.1, 2.12]];
  const FINDINGS = {
    listen: ['NEAR INDORE JUNCTION', 'Ransom call: a train horn and the Platform 4 announcement.'],
    watch: ['TAKEN AT 11:47 PM', 'His watch broke at Chhoti Gwaltoli, his last location.'],
    ticket: ['HEADING FOR THE STATION', 'Bus 21, Regal Square to Sarwate, 10:58 PM.'],
    story: ['MOTIVE', 'Fake jeeravan packed at night in a godown by the railway line.'],
    godown: ['GODOWN = RANSOM CALL', 'Same horn, same announcement behind the man who answered.'],
    lab: ['LAB: UNSAFE', 'Batch SMU-B/14: 38% sawdust, banned dyes.'],
    packet: ['SAME BATCH', 'The packet from the shop is batch SMU-B/14 too.'],
    pappu: ['B = GODOWN B', 'Pappu: A is shut since June. Truck to Bhopal at 5.'],
    gen: ['A GENERATOR', 'Under the ransom call: a diesel genset. Only Godown B has one.'],
    which: ['GODOWN B', 'Behind Platform 4. He\'s in there.'],
    texts: ['VINOD CALLED 11:41', 'His editor asked exactly where he was. Six minutes later, gone.'],
    vinod: ['VINOD LIED', 'Said he hadn\'t spoken to Rakesh since the evening meeting.'],
  };
  const BLUE = new Set(['listen', 'godown', 'gen', 'which', 'texts', 'vinod', 'pappu']);
  const pinned = [];
  function pinFinding(key, quiet = false) {
    const f = FINDINGS[key]; if (!f || pinned.find((p) => p.key === key)) return;
    const [x, y] = SLOTS[pinned.length % SLOTS.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.36, .25), new THREE.MeshBasicMaterial({ map: cardTex(f[0], f[1], BLUE.has(key) ? '#1f4e79' : '#a3231d'), color: 0xc9c0ae }));
    m.position.set(x, y, BZ + .004 + pinned.length * .0015); m.rotation.z = (Math.random() - .5) * .1; board.add(m);
    board.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(1.6, 2.24, BZ + .03), new THREE.Vector3(x, y + .1, BZ + .03)]), new THREE.LineBasicMaterial({ color: 0xc0392b })));
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc0392b })); pin.position.set(x, y + .1, BZ + .032); board.add(pin);
    pinned.push({ key }); if (!quiet) { toast(`Pinned to the board: ${f[0]}`); save(); }
  }
  function clearBoard() { pinned.length = 0; while (board.children.length > 1) board.remove(board.children[1]); }

  /* ================= desk items ================= */
  const NAMES = { asha: 'Asha\'s phone', watch: 'Rakesh\'s watch', ticket: 'Bus ticket', story: 'Rakesh\'s draft story', bizcard: 'Business card', notebook: 'Rakesh\'s notebook', phone: 'Office phone', lab: 'Lab report', packet: 'Jeeravan packet', receipt: 'Chai Thikana receipt', map: 'Your map', pressid: 'Rakesh\'s press ID' };
  const ITEMS: Record<string, any> = {
    asha: { k: 'ASHA\'S PHONE', t: 'The ransom call', d: 'She left it with you in case they call again. The ransom call came at 2:15 AM and her phone records every call.', v: 'GUT: "Listen past the voice. Kidnappers forget the world behind them."', open: () => openAsha() },
    watch: { k: 'EVIDENCE', t: 'Rakesh\'s wristwatch', d: 'Asha found it on the road at Chhoti Gwaltoli, where his location stopped. The glass is cracked. It stopped at 11:47.', v: 'LOGIC: "11:47 PM. That\'s when they took him."', img: 'watch' },
    story: { k: 'RAKESH\'S DRAFT', t: '"Sawdust in your poha"', d: 'His unpublished story: fake jeeravan masala, packed at night in a godown by the railway line. He showed it to his editor at 10:20 PM.', v: 'LOGIC: "Motive. Somebody didn\'t want this printed."', img: 'story.jpg' },
    ticket: { k: 'BUS TICKET', t: 'Route 21', d: 'Regal Square, near his office on M.G. Road, to Sarwate Bus Stand, 10:58 PM. Sarwate is right by Indore Junction.', v: 'LOGIC: "Straight from the office to the station."', img: 'ticket.jpg' },
    notebook: { k: 'RAKESH\'S NOTEBOOK', t: 'His notes, 21 July', d: 'The godown line, "ext. 14 · 21". His source "P." at Geeta Bhawan. And in red: if it gets bad, go to Porwal. That\'s why Asha came to you.', v: 'GUT: "Two pairs of digits. Where else did I see a number with a hole in it?"', img: 'notebook.jpg' },
    bizcard: { k: 'BUSINESS CARD', t: 'Swad Masala Udyog', d: 'Soaked in the rain. The godown\'s 24-hour line is printed, but the middle is washed out: 1987 · ▢▢ · ▢▢ · 60.', v: 'LOGIC: "Four digits missing. His notebook had two pairs."', img: 'bizcard.jpg' },
    phone: { k: 'OFFICE PHONE', t: 'Rotary phone', d: 'Your office line. Rain or no rain, it works.', v: 'GUT: "Dial only what I can stand behind."', dial: true },
    lab: { k: 'LAB REPORT', t: 'State Food Testing Laboratory', d: 'Rakesh sent a shop packet for testing. Batch SMU-B/14: 38% wood sawdust, banned dyes (Metanil Yellow, Sudan Red). UNSAFE.', v: 'LOGIC: "He circled the B and wrote: what is B? Good question."', img: 'lab_report.jpg' },
    packet: { k: 'EVIDENCE', t: 'Fake jeeravan packet', d: 'Jeeravan is Indore\'s own spice mix (roasted cumin, fennel, black salt and more), sprinkled on poha. This one is misspelt "JEERAVN". Small print at the bottom: the batch code.', v: 'CHAI: "Real jeeravan you smell from the doorway. This is sawdust in a nice dress."', img: 'packet.jpg', zoom: true },
    receipt: { k: 'RECEIPT', t: 'Chai Thikana, Geeta Bhawan', d: '8:40 PM. Two cutting chai and a bun maska. He met his source here. Something is written on the back.', v: 'GUT: "Turn it over."', img: 'receipt.jpg', back: 'receipt_back.jpg' },
    map: { k: 'YOUR MAP', t: 'Indore city map', d: 'Your markings: Indore Junction circled, Godown A and B behind Platform 4, Bus 21 from Regal Square, the chai stall at Geeta Bhawan.', v: 'LOGIC: "When I know exactly where, I mark it."', mapPin: true },
    pressid: { k: 'PRESS ID', t: 'Rakesh Mehra, Indore Evening Post', d: 'Water-damaged. Something is written on the back.', v: 'GUT: "Turn it over."', img: 'pressid.jpg', back: 'pressid_back.jpg' },
  };
  const LOCKED = ['"Not yet. One thing at a time."', '"Later. First things first."', '"That can wait."'];

  /* ================= camera & picking ================= */
  const HOME = { px: -.2, py: 1.6, pz: -3.5, lx: -.2, ly: .84, lz: -4.58 };
  const BOARD = { px: 1.6, py: 2.12, pz: -4.75, lx: 1.6, ly: 2.12, lz: -7.5 };
  const view = { ...HOME }; let mx = 0, my = 0, sx = 0, sy = 0, hovered = null, lastAct = performance.now(), hinted = false;
  const visible = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const pickables = () => [ev.group, ...(ctx.extraPick?.() || [])];
  addEventListener('pointermove', (e) => {
    if (mode === 'off') return; mx = e.clientX / innerWidth * 2 - 1; my = -(e.clientY / innerHeight * 2 - 1);
    if (mode !== 'desk' || (e.target as HTMLElement).tagName !== 'CANVAS') { if (hovered) { hovered = null; showInfo(null); document.body.style.cursor = ''; } return; }
    const id = pick(e); if (id !== hovered) { hovered = id; showInfo(id); }
    document.body.style.cursor = id ? (ITEMS[id] && !unlocked(id) && !(id === 'phone' && ctx.isRinging?.()) ? 'not-allowed' : 'zoom-in') : '';
  });
  addEventListener('pointerdown', () => { lastAct = performance.now(); hinted = false; });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(pickables(), true).find((h) => visible(h.object)); if (!hit) return null;
    let o = hit.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id || null;
  }
  function showInfo(id) {
    if (!id) { gsap.to(info, { opacity: 0, x: 20, duration: .25, overwrite: true }); return; }
    let k, t, d, v, tip;
    if (id === 'phone' && ctx.isRinging?.()) { k = 'RINGING'; t = 'Office phone'; d = 'Someone is calling the office line.'; v = 'Click to answer.'; tip = ''; }
    else if (ITEMS[id] && !unlocked(id)) { k = 'LATER'; t = NAMES[id]; d = ''; v = LOCKED[id.length % LOCKED.length]; tip = ''; }
    else if (ITEMS[id]) { ({ k, t, d, v } = ITEMS[id]); tip = 'click to inspect'; }
    else if (ctx.ambient?.[id]) { ({ k, t, d, v } = ctx.ambient[id]); tip = ''; }
    else return;
    info.classList.toggle('locked', k === 'LATER');
    q('.gm-k').textContent = k; info.querySelector('h3').textContent = t; q('.gm-d').textContent = d; q('.gm-v').textContent = v; q('.gm-tip').textContent = tip;
    gsap.to(info, { opacity: 1, x: 0, duration: .3, overwrite: true }); sfx.tick(1500, .02, .04);
  }
  addEventListener('click', (e) => {
    if (mode !== 'desk' || (e.target as HTMLElement).tagName !== 'CANVAS') return;
    const id = pick(e); if (!id) return;
    if (id === 'phone' && ctx.isRinging?.()) { ctx.answer(); showInfo(null); return; }
    if (ctx.ambient?.[id]) { ctx.ambient[id].click?.(); noticed(id); showInfo(null); return; }
    if (!unlocked(id)) { sfx.tick(180, .05, .06, 'square'); return; }
    open(id);
  });

  /* ================= inspect ================= */
  let flipped = false, curItem = null;
  // close-ups are Cycles renders of each paper on a curled, creased sheet under the desk lamp (tools/blender/photo.py)
  const PHOTO = ['story', 'lab_report', 'notebook', 'ticket', 'receipt', 'receipt_back', 'bizcard', 'pressid', 'pressid_back', 'packet'];
  const ph = (img) => { const n = img.replace(/\.jpg$/, ''); return PHOTO.includes(n) ? P + 'photo/' + n + '.webp' : P + img; };
  function open(id) {
    const it = ITEMS[id]; if (!it || !unlocked(id)) return; curItem = id; showInfo(null);
    if (it.open) return it.open();
    if (it.dial) return openDial();
    if (it.mapPin) return openMap();
    mode = 'inspect'; flipped = false; sfx.paper?.();
    card.className = 'gm-card' + (id === 'watch' ? ' watch' : '') + (['story', 'notebook', 'lab'].includes(id) ? ' tall' : '');
    card.innerHTML = id === 'watch'
      ? `<div class="wt"><img src="${P}watch_dial.png" alt=""><i class="h" style="transform:rotate(${(11 + 47 / 60) * 30}deg)"></i><i class="m" style="transform:rotate(${47 * 6}deg)"></i><img class="cr" src="${P}watch_crack.png" alt=""></div>`
      : `<img src="${ph(it.img)}" alt="${it.t}">${it.zoom ? '<div class="gm-loupe"><img src="' + P + it.img + '" alt="Batch code, magnified"></div>' : ''}`;
    const fb = q('.gm-flip'); fb.style.display = it.back ? '' : 'none'; fb.textContent = 'FLIP OVER';
    inspect.classList.add('on'); gsap.fromTo(card, { y: 60, rotate: -6, opacity: 0, scale: .9 }, { y: 0, rotate: -1.5, opacity: 1, scale: 1, duration: .6, ease: 'power3.out' });
    sayLine(it.v, 6000);
    if (it.zoom) setTimeout(() => { sayLine('LOGIC: "Batch SMU-B/14. Same code as the lab report."', 6500); }, 2200);
    if (!seen.has(id)) { seen.add(id); onSeen(id); save(); }
  }
  function onSeen(id) {
    const s = cur().id;
    if (s === 'search' && ['watch', 'ticket', 'story'].includes(id)) { pinFinding(id); if (['watch', 'ticket', 'story'].every((x) => seen.has(x))) complete('search'); }
    if (s === 'lab' && (id === 'lab' || id === 'packet')) { setTimeout(() => pinFinding(id), 900); if (seen.has('lab') && seen.has('packet')) setTimeout(() => complete('lab'), 2400); }
  }
  q('.gm-flip').onclick = () => {
    const it = ITEMS[curItem]; flipped = !flipped; sfx.paper?.();
    gsap.to(card, { rotateY: 90, duration: .2, onComplete: () => { card.querySelector('img').src = ph(flipped ? it.back : it.img); gsap.fromTo(card, { rotateY: -90 }, { rotateY: 0, duration: .25 }); } });
    if (!flipped) return;
    if (curItem === 'receipt') { seen.add('receipt_back'); sayLine('LOGIC: "P. (godown), 98262 31470. Pappu\'s number, in Rakesh\'s hand."', 7000); save(); }
    if (curItem === 'pressid') { seen.add('pressid_back'); sayLine('LOGIC: "Vinod sir, mobile: 98270 41147. His editor."', 6500); save(); }
  };
  function showCard(src, line) {
    mode = 'inspect'; curItem = null; sfx.paper?.(); showInfo(null);
    card.className = 'gm-card tall'; card.innerHTML = `<img src="${src}" alt="">`; q('.gm-flip').style.display = 'none';
    inspect.classList.add('on'); gsap.fromTo(card, { y: 60, rotate: -6, opacity: 0, scale: .9 }, { y: 0, rotate: -1.5, opacity: 1, scale: 1, duration: .6, ease: 'power3.out' });
    if (line) sayLine(line, 6000);
  }
  function focus(v) {
    if (v) { mode = 'focus'; showInfo(null); gsap.to(view, { ...v, duration: 1.1, ease: 'power2.inOut' }); }
    else { gsap.to(view, { ...HOME, duration: 1.0, ease: 'power2.inOut', onComplete: () => { if (mode === 'focus') mode = 'desk'; } }); }
  }
  q('.gm-close').onclick = closeInspect;
  function closeInspect() { inspect.classList.remove('on'); mode = 'desk'; }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode === 'inspect') closeInspect(); });

  /* ================= Asha's phone: the recording + Rakesh's messages ================= */
  const RT = { len: 13.9, horn: [2.0, 4.4], announce: [6.4, 10.4], chai: [1.0, 2.6] };
  const RV = [
    [.6, H('Reporter hamaare paas hai.', 'We have the reporter.')],
    [3.6, H('Uske saare kaagaz lekar aana. Police nahi.', 'Bring all his papers. No police.')],
    [8.26, H('Subah hote hi phir phone karenge. Ek galti, aur…', 'We call again at sunrise. One mistake, and…')],
  ] as [number, string][];
  const BGNAMES = { horn: 'Train horn', announce: 'Platform 4 announcement', chai: 'Chai vendor', gen: 'Something underneath' };
  let recStop = null;
  function openAsha() {
    mode = 'inspect';
    const toneOn = reached('which'), msgOn = reached('texts');
    rec.innerHTML = `<div class="gm-phone">
      <div class="gp-tabs"><button data-t="rec">Recordings</button><button data-t="msg" class="${msgOn ? '' : 'lock'}">${msgOn ? '' : '🔒 '}Messages</button></div>
      <div class="gp-pane" data-p="rec">
        <div class="gp-card"><div class="gp-who"><b>Unknown number</b><span>Incoming · Today, 2:15 AM · 0:14</span></div>
        <div class="gp-wave">${Array.from({ length: 56 }, (_, i) => `<i style="height:${18 + Math.abs(Math.sin(i * .37)) * 60 + (i * 37 % 20)}%"></i>`).join('')}</div>
        <button class="gp-play">▶  PLAY</button></div>
        <div class="gp-mix ${toneOn ? 'three' : ''}"><div><label>VOICE</label><input type="range" min="0" max="100" value="90" class="mv"></div><div><label>BACKGROUND</label><input type="range" min="0" max="100" value="15" class="mb"></div>${toneOn ? '<div><label>TONE <small>low · high</small></label><input type="range" min="0" max="100" value="60" class="mt"></div>' : ''}</div>
        <div class="gp-cap"></div><div class="gp-heard"></div>
      </div>
      <div class="gp-pane" data-p="msg"><div class="gp-chat">
        <div class="gp-day">Rakesh ❤ · yesterday</div>
        <p class="in">Got it from P. at Geeta Bhawan. One last thing: I need to see the godown myself.<i>9:10 PM</i></p>
        <p class="in">Showed Vinod sir the draft. He says hold it for now. Strange.<i>10:31 PM</i></p>
        <p class="in">On bus 21 to Sarwate. Don't wait up.<i>10:58 PM</i></p>
        <p class="out">Be careful. Text me when you're done.<i>11:02 PM</i></p>
        <p class="in">Vinod sir just called. Wanted to know exactly where I am right now. He never calls this late.<i>11:41 PM</i></p>
        <p class="in loc">📍 Live location · Chhoti Gwaltoli<i>11:44 PM</i></p>
        <p class="sys">Live location stopped · 11:47 PM</p>
        <p class="out">Rakesh?? Pick up<i>12:10 AM</i></p>
      </div></div>
      <button class="gp-close">PUT THE PHONE BACK ON THE DESK</button></div>`;
    rec.classList.add('on'); gsap.fromTo(rec.firstElementChild, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .5 });
    const setTab = (t) => {
      if (t === 'msg' && !msgOn) { sayLine('GUT: "Her private messages. Not until I have a reason."', 4500); return; }
      rec.querySelectorAll<HTMLElement>('.gp-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
      rec.querySelectorAll<HTMLElement>('.gp-pane').forEach((p) => p.classList.toggle('on', p.dataset.p === t));
      if (t === 'msg') {
        animate(rec.querySelectorAll('.gp-chat > *'), { opacity: [0, 1], y: [8, 0], delay: stagger(120), duration: 400 });
        if (cur().id === 'texts') setTimeout(() => { sayLine('LOGIC: "11:41. Vinod sir, his editor, asked exactly where he was. Six minutes later he was gone."', 8000); pinFinding('texts'); complete('texts'); }, 2200);
      }
    };
    rec.querySelectorAll<HTMLElement>('.gp-tabs button').forEach((b) => (b.onclick = () => setTab(b.dataset.t)));
    setTab(cur().id === 'texts' ? 'msg' : 'rec');
    if (cur().id === 'listen') sayLine('GUT: "Turn the voice down. Turn the world up."', 6000);
    if (cur().id === 'which' && !heard.has('gen')) sayLine('GUT: "Pappu says B. Let me be sure. Turn the TONE right down: what hums under everything?"', 7500);
    rec.querySelector<HTMLElement>('.gp-play').onclick = playRecording;
    rec.querySelector<HTMLElement>('.gp-close').onclick = () => { recStop?.(); rec.classList.remove('on'); mode = 'desk'; };
    renderHeard();
  }
  function renderHeard() {
    const h = rec.querySelector<HTMLElement>('.gp-heard'); if (!h) return;
    const keys = reached('which') ? ['horn', 'announce', 'chai', 'gen'] : ['horn', 'announce', 'chai'];
    h.innerHTML = keys.map((k) => `<span class="${heard.has(k) ? 'on' : ''}">${heard.has(k) ? '✓ ' : '… '}${k === 'gen' && heard.has('gen') ? 'Diesel generator' : BGNAMES[k]}</span>`).join('');
  }
  async function playRecording() {
    if (recStop) return;
    const A = ac(); const cap = rec.querySelector<HTMLElement>('.gp-cap'); const bars = rec.querySelectorAll<HTMLElement>('.gp-wave i');
    const val = (c, d) => { const e = rec.querySelector<HTMLInputElement>(c); return e ? +e.value / 100 : d; };
    cap.innerHTML = '<em>loading…</em>';
    const [bv, bb, bg] = A ? await Promise.all([buf('ransom_voice'), buf('ransom_bg'), buf('ransom_gen')]) : [null, null, null];
    let nodes = null;
    if (A && bv) {
      const mk = (b) => { const s = A.createBufferSource(); s.buffer = b; const g = A.createGain(); return { s, g }; };
      const v = mk(bv), b = mk(bb), g = mk(bg); const lpf = A.createBiquadFilter(); lpf.type = 'lowpass';
      v.s.connect(v.g).connect(master()); b.s.connect(lpf).connect(b.g).connect(master()); g.s.connect(g.g).connect(master());
      const at = A.currentTime + .05; [v, b, g].forEach((n) => n.s.start(at)); nodes = { v, b, g, lpf };
    }
    cap.innerHTML = '';
    const start = performance.now(); const fired = new Set(); let genT = 0, last = start;
    let alive = true; recStop = () => { alive = false; recStop = null; if (nodes) [nodes.v, nodes.b, nodes.g].forEach((n) => { try { n.s.stop(); } catch { /* done */ } }); };
    const frame = () => {
      if (!alive) return;
      const now = performance.now(), t = (now - start) / 1000, dt = (now - last) / 1000; last = now; const p = Math.min(1, t / RT.len);
      bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < p));
      const V = val('.mv', .9), B = val('.mb', .15), T = val('.mt', .6);
      if (nodes) { nodes.v.g.gain.value = V * 1.1; nodes.b.g.gain.value = B * 1.25; nodes.lpf.frequency.value = 250 + T * T * 7000; nodes.g.g.gain.value = B * Math.max(0, (.4 - T) / .4) * 1.6; }
      const clearBg = B > .55 && V < .5;
      for (const [tt, h] of RV) if (t >= tt && !fired.has(tt)) { fired.add(tt); cap.innerHTML = V > .35 ? `<em>Voice:</em> ${h}` : '<em>(voice turned down)</em>'; }
      for (const k of ['horn', 'announce', 'chai']) {
        const [a, z] = RT[k];
        if (t >= a && t <= z && clearBg && T > .3 && !heard.has(k)) {
          heard.add(k); renderHeard(); sfx.tick(1400, .03, .06);
          cap.innerHTML = `<em>Behind the voice:</em> ${{ horn: 'a train horn, very close', announce: 'the station speaker: “Yatri kripya dhyan dein… platform number chaar…”', chai: 'a vendor calling “chai… garam chai…”' }[k]}`;
        }
      }
      if (reached('which') && clearBg && T < .3) { genT += dt; if (genT > 1.6 && !heard.has('gen')) { heard.add('gen'); renderHeard(); cap.innerHTML = '<em>Underneath everything:</em> a steady diesel thud. A generator, running right next to the phone.'; sfx.tick(900, .05, .08); } }
      if (t < RT.len) requestAnimationFrame(frame);
      else {
        recStop?.(); const pb = rec.querySelector<HTMLElement>('.gp-play'); if (pb) pb.textContent = '↺  PLAY AGAIN';
        if (cur().id === 'listen') {
          if (heard.has('horn') && heard.has('announce')) { pinFinding('listen'); sayLine('LOGIC: "A train horn and a Platform 4 announcement. They\'re holding him right by Indore Junction. But where exactly?"', 7500); complete('listen'); }
          else sayLine('GUT: "Too much voice. Pull VOICE down, push BACKGROUND up, then play it again."', 6000);
        }
        if (heard.has('gen') && !pinned.find((x) => x.key === 'gen')) { pinFinding('gen'); sayLine('LOGIC: "A generator. Godown A has been dead since June. It\'s B."', 7000); }
        save();
      }
    };
    requestAnimationFrame(frame);
  }

  /* ================= the office phone ================= */
  function openDial() {
    mode = 'inspect';
    const ROUTES = {};
    if (reached('godown')) { ROUTES[NUM.godown] = { who: 'godown', text: '<em>Someone picks up. You say nothing. You just listen.</em>' }; ROUTES['112'] = ROUTES['100'] = { who: 'police', text: '<em>Police control room, Indore.</em>' }; }
    if (reached('pappu')) ROUTES[NUM.pappu] = { who: 'pappu', text: '<em>It rings a long time. Then, a whisper.</em>' };
    if (reached('vinod')) ROUTES[NUM.vinod] = { who: 'vinod', text: '<em>First ring. He was awake.</em>' };
    rain.openPhone((who) => {
      if (who === 'godown') playClip('call_godown', [
        [.5, `<em>A guard:</em> ${H('Haan? Kaun bol raha hai? Raat ke teen baje phone karta hai?', 'Yes? Who is this? Calling at three in the morning?')}`],
        [3.2, '<em>Behind him:</em> the same train horn. The same Platform 4 announcement. A dog barking.'],
        [5.2, H('Bolta kyon nahi? …Rakho phone.', 'Why aren\'t you talking? …Hang up.')],
      ], () => { if (cur().id === 'godown') { pinFinding('godown'); sayLine('LOGIC: "Same horn. Same platform. They\'re keeping him at the godown behind Platform 4."', 7000); complete('godown'); } });
      else if (who === 'pappu') playClip('call_pappu', [
        [.5, `<em>Pappu, whispering:</em> ${H('Hello? Kaun? …Rakesh bhai ke liye? Dheere boliye saahab.', 'Hello? Who? …For Rakesh bhai? Speak softly, sir.')}`],
        [4.75, H('Packet pe jo B likha hai, woh godown B ka maal hai. A waala toh June se band pada hai.', 'The B on the packet means it\'s from Godown B. A has been shut since June.')],
        [11.0, H('Aaj seth ne bola saadhe chaar se pehle mat aana. Paanch baje Bhopal ka truck nikalta hai.', 'Tonight the boss said don\'t come before 4:30. The Bhopal truck leaves at 5.')],
        [17.97, H('Aur saahab… mera naam mat lena.', 'And sir… don\'t mention my name.')],
      ], () => { if (cur().id === 'pappu') { pinFinding('pappu'); sayLine('LOGIC: "B means Godown B. Before I mark it, one more check: that ransom call."', 7500); complete('pappu'); } });
      else if (who === 'vinod') {
        if (cur().id === 'police' || done.has('vinod')) {
          rain.setSaid('<em>You:</em> “You called him at 11:41, Vinod sir. You asked exactly where he was. Who did you tell?”');
          setTimeout(() => playClip('call_editor_confront', [[.5, `<em>Vinod:</em> ${H('K… kya? Maine toh bas bataya tha ki woh kahaan ja raha hai. Unhone kaha tha kisi ko kuch nahi hoga!', 'W-what? I only told them where he was going. They said nobody would get hurt!')}`]], () => {
            confronted = true; save(); sayLine('LOGIC: "There it is. Now call it in: 112."', 6000);
          }), 3200);
        } else playClip('call_editor', [[.5, `<em>Vinod:</em> ${H('Haan, Vinod bol raha hoon. Rakesh? Nahi, shaam ki meeting ke baad se usse koi baat nahi hui.', 'Yes, Vinod speaking. Rakesh? No, I haven\'t spoken to him since the evening meeting.')}`]], () => {
          if (cur().id === 'vinod') { pinFinding('vinod'); sayLine('GUT: "He\'s lying. He called Rakesh at 11:41. Call the police now, or ring him back and make him say it?"', 9000); complete('vinod'); }
        });
      } else if (who === 'police') {
        if (cur().id === 'police') {
          playClip(confronted ? 'call_police_editor' : 'call_police', [
            [.5, `<em>Inspector:</em> ${H('Haan, boliye. Platform chaar ke peeche waala godown? Theek hai, team nikal rahi hai.', 'Go ahead. The godown behind Platform 4? Right, the team is leaving now.')}`],
            ...(confronted ? [[6.4, H('Aur editor ka naam bhi note kar liya hai. Subah baat karenge usse.', 'And I\'ve noted the editor\'s name. We\'ll talk to him in the morning.')]] : []),
          ] as any, () => { complete('police'); setTimeout(() => { rain.closePhone(); ending(); }, 1200); });
        } else if (act() === 3) {
          rain.setSaid('<em>You put the receiver down before it connects.</em> Somebody told them where Rakesh was. Find out who first, or they\'ll hear about the raid before it happens.');
        } else playClip('call_police_early', [[.5, `<em>Control room:</em> ${H('Police control room, Indore. Ji, bataiye… kaunsa godown? Pakki jaankari ho toh dobara call kariye.', 'Police control room, Indore. Go ahead… which godown? Call back when you know for sure.')}`]], () => sayLine('LOGIC: "They won\'t move on a guess. Not yet."', 5000));
      }
    }, { routes: ROUTES, onHang: () => stopClip?.(), onClose: () => { stopClip?.(); if (mode === 'inspect') mode = 'desk'; } });
  }

  /* ================= marking the map ================= */
  const SPOTS = [
    { id: 'pl1', x: 49.8, y: 51.9, t: 'Platform 1 waiting room' },
    { id: 'sarwate', x: 46.3, y: 42.4, t: 'Sarwate Bus Stand' },
    { id: 'geeta', x: 79.6, y: 73.8, t: 'Chai Thikana, Geeta Bhawan' },
    { id: 'A', x: 53.8, y: 51.4, t: 'Godown A (cold store)' },
    { id: 'B', x: 57.3, y: 56.7, t: 'Godown B (genset room)' },
  ];
  function openMap() {
    if (!unlocked('map')) return;
    mode = 'inspect'; const pinnedB = done.has('which');
    pinUI.innerHTML = `<div class="gm-mapwrap"><img src="${P}map.jpg" alt="Indore map">${SPOTS.map((s) => `<button class="spot${pinnedB && s.id === 'B' ? ' pinned' : ''}" data-id="${s.id}" style="left:${s.x}%;top:${s.y}%"><i></i><span>${s.t}</span></button>`).join('')}</div>
      <div class="gm-maphint">${pinnedB ? 'Godown B. Pinned.' : 'Where exactly are they holding Rakesh? Push a pin into the map.'}</div><button class="gm-mapclose">PUT THE MAP DOWN</button>`;
    pinUI.classList.add('on'); gsap.fromTo(pinUI.firstElementChild, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5 });
    if (!pinnedB) pinUI.querySelectorAll<HTMLElement>('.spot').forEach((b) => (b.onclick = () => choose(b.dataset.id, b)));
    pinUI.querySelector<HTMLElement>('.gm-mapclose').onclick = () => { pinUI.classList.remove('on'); mode = 'desk'; };
  }
  function choose(id, btn) {
    sfx.thud();
    if (id === 'B') {
      if (!heard.has('gen')) { sayLine('LOGIC: "Pappu could be wrong, or scared into lying. I want one thing I heard myself. Asha\'s phone, TONE right down."', 7500); return; }
      btn.classList.add('pinned'); pinFinding('which'); pinUI.querySelector<HTMLElement>('.gm-maphint').textContent = 'Godown B. Pinned.';
      sayLine('LOGIC: "Godown B, behind Platform 4. The truck leaves at 5. Before I call it in…"', 7000); complete('which'); return;
    }
    btn.classList.add('pinned', 'wrong'); wrong++; save();
    sayLine('LOGIC: ' + ({
      pl1: '"A waiting room full of people? Nobody hides a man there."',
      sarwate: '"The bus brought him there. That\'s where he started, not where he is."',
      geeta: '"That\'s where he met Pappu, not his kidnappers. Wrong side of town."',
      A: '"Godown A has been shut since June. Pappu said so, and there was a generator running behind that ransom call."',
    }[id]), 7500);
  }

  /* ================= endings ================= */
  function ending() {
    if (ended) return; ended = true; mode = 'end';
    const secs = Math.round((performance.now() - t0) / 1000), mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
    const best = confronted;
    sayLine(best ? 'YOU: Rakesh is safe. And the man who sold him out is on the inspector\'s list.' : 'YOU: Rakesh is safe. Somebody still told them where he was.', 5000);
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setTimeout(() => {
      ctx.dawn?.();
      endUI.innerHTML = `<div class="gm-paper"><div class="np-mast">INDORE EVENING POST</div><div class="np-date">WEDNESDAY, 22 JULY 2026 · SPECIAL DAWN EDITION</div>
        <h1>${best ? 'OWN EDITOR TIPPED OFF FAKE JEERAVAN GANG' : 'FAKE JEERAVAN RACKET BUSTED NEAR INDORE JUNCTION'}</h1>
        <h2>${best ? 'Reporter Rakesh Mehra rescued from Godown B at 4:52 AM, minutes before the 5 AM truck. Night editor detained.' : 'Kidnapped reporter Rakesh Mehra rescued from Godown B behind Platform 4, minutes before the 5 AM truck.'}</h2>
        <p>${best ? 'Police raided the Swad Masala Udyog godown after a private detective matched the batch code on packets sold across the city to a state lab report. The paper\'s editor admitted telling the gang where Mr. Mehra would be. "My wife never gave up," Mr. Mehra said.' : 'Police seized thousands of fake packets of batch SMU-B/14 from the Swad Masala Udyog godown. Mr. Mehra was found unharmed. Police say they are still trying to find out who told the gang where he would be.'}</p>
        <div class="np-stamp">${best ? 'CASE CLOSED' : 'RESCUED'}</div>
        <div class="np-case"><b>${best ? 'BEST ENDING' : 'ENDING 1 OF 2'}</b> ${mm}:${ss} · ${pinned.length} findings · ${wrong ? wrong + ' wrong pin' + (wrong > 1 ? 's' : '') : 'no wrong pins'} · ${little.size}/${LITTLE_TOTAL} little things</div>
        ${best ? '' : '<div class="np-tease">One thread is still loose. Who told them where Rakesh was? Play again to find out.</div>'}
        <div class="np-btns"><button class="again">PLAY AGAIN</button><button class="tour">TAKE THE TOUR</button></div></div>`;
      endUI.classList.add('on'); gsap.fromTo(endUI.firstElementChild, { y: 80, rotate: -6, opacity: 0, scale: .9 }, { y: 0, rotate: -1, opacity: 1, scale: 1, duration: 1, ease: 'power3.out' });
      animate(endUI.querySelector('.np-stamp'), { scale: [3, 1], opacity: [0, .85], rotate: [-28, -12], duration: 380, delay: 1100, ease: 'inQuart', onComplete: () => sfx.thud() });
      animate(endUI.querySelectorAll('.gm-paper > h1, .gm-paper > h2, .gm-paper > p'), { opacity: [0, 1], y: [10, 0], delay: stagger(140, { start: 500 }), duration: 600, ease: 'outCubic' });
      endUI.querySelector<HTMLElement>('.again').onclick = () => { stop(); ctx.again(); };
      endUI.querySelector<HTMLElement>('.tour').onclick = () => { stop(); ctx.toTour(); };
    }, 3000);
  }

  /* ================= hints & the guide ring ================= */
  const HINTS = {
    listen: ['asha', 'Start with the ransom call', 'GUT: "Asha\'s phone. Play the call, and listen to what\'s behind the voice."'],
    search: [null, 'Take a look', 'GUT: "His watch, his ticket, his story. Let them talk."'],
    godown: ['phone', 'Try the number', 'LOGIC: "The card has 1987, two gaps and 60. The notebook has two pairs: 14 and 21."'],
    lab: [null, 'Read this', 'LOGIC: "A lab report in his bag. And the packet: what does the small print say?"'],
    pappu: ['receipt', 'Turn it over', 'GUT: "Rakesh met P. at the chai stall. The receipt might have more on it."'],
    which: ['asha', 'Listen once more', 'GUT: "Pappu says B. Prove it to yourself: ransom call, TONE all the way down."'],
    texts: ['asha', 'Read the messages', 'GUT: "What did Rakesh tell Asha before 11:47? Her messages."'],
    vinod: ['pressid', 'Turn it over', 'LOGIC: "Vinod. Where would Rakesh keep his editor\'s number?"'],
    police: ['phone', 'Call it in', 'LOGIC: "112. Or ring Vinod back first and make him admit it."'],
  };
  function nextTarget() {
    const c = cur().id; const h = HINTS[c]; if (!h || done.has(c)) return null;
    if (c === 'search') { const n = ['watch', 'ticket', 'story'].find((s) => !seen.has(s)); return n ? [n, h[1]] : null; }
    if (c === 'lab') { const n = ['lab', 'packet'].find((s) => !seen.has(s)); return n ? [n, n === 'packet' ? 'Check the small print' : h[1]] : null; }
    if (c === 'godown' && !(seen.has('bizcard') && seen.has('notebook'))) return [seen.has('bizcard') ? 'notebook' : 'bizcard', 'The number is in here'];
    if (c === 'pappu' && seen.has('receipt_back')) return ['phone', 'Call Pappu'];
    if (c === 'which' && heard.has('gen')) return ['map', 'Mark the map'];
    if (c === 'vinod' && seen.has('pressid_back')) return ['phone', 'Call Vinod'];
    return h[0] ? [h[0], h[1]] : null;
  }
  const guide = q('.gm-guide'); const gv = new THREE.Vector3();
  function updateGuide() {
    const idle = performance.now() - lastAct;
    if (mode === 'desk' && idle > 45000 && !hinted) { hinted = true; const h = HINTS[cur().id]; if (h && !done.has(cur().id)) sayLine(h[2], 8000); }
    if (mode !== 'desk' || idle < 7000) { guide.classList.remove('on'); return; }
    const nt = nextTarget(); if (!nt) { guide.classList.remove('on'); return; }
    const o = ev.items[nt[0]]; if (!o || !visible(o)) return;
    o.getWorldPosition(gv); gv.project(cam);
    guide.style.transform = `translate(${(gv.x * .5 + .5) * innerWidth}px,${(-gv.y * .5 + .5) * innerHeight}px)`;
    guide.querySelector('span').textContent = nt[1]; guide.classList.add('on');
  }

  /* ================= start / stop ================= */
  function reset() { step = 0; mins = 192; wrong = 0; confronted = false; ended = false; done.clear(); seen.clear(); heard.clear(); clearBoard(); }
  function start(fresh = false) {
    [endUI, inspect, rec, pinUI, actCard].forEach((n) => n.classList.remove('on')); ui.classList.remove('board'); btnBoard.textContent = 'LOOK AT THE BOARD';
    reset(); const sv = fresh ? null : load();
    mode = 'desk'; ui.classList.add('on'); ev.show(true); board.visible = true; ctx.onStart?.(); Object.assign(view, HOME); t0 = performance.now(); lastAct = t0;
    if (fresh) little.clear();
    if (sv && sv.step != null) {
      step = sv.step; mins = sv.mins; wrong = sv.wrong; confronted = sv.confronted;
      sv.done.forEach((d) => done.add(d)); sv.seen.forEach((d) => seen.add(d)); sv.heard.forEach((d) => heard.add(d)); (sv.little || []).forEach((d) => little.add(d));
      sv.pins.forEach((k) => pinFinding(k, true));
      clockEl.textContent = fmt(mins); renderObj(); ctx.onClock?.(mins);
      sayLine(`YOU: Back at the desk. ${fmt(mins)}. Act ${ACTS[act()].n}: ${ACTS[act()].t.toLowerCase()}`, 6000);
      return;
    }
    clockEl.textContent = fmt(mins); renderObj(); ctx.onClock?.(mins);
    sayLine('YOU: Asha left half an hour ago. Everything she found where Rakesh\'s phone went dead is on the desk, with her phone and the ransom call.', 8000);
    setTimeout(() => toast('Hover anything on the desk. Click to pick it up.'), 8500);
  }
  function stop() { ctx.onStop?.(); mode = 'off'; stopClip?.(); recStop?.(); ui.classList.remove('on'); [endUI, inspect, rec, pinUI, actCard].forEach((n) => n.classList.remove('on')); board.visible = false; document.body.style.cursor = ''; }
  q('.gm-new').onclick = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } start(true); };
  btnBoard.onclick = () => {
    if (mode === 'board') { mode = 'desk'; ui.classList.remove('board'); btnBoard.textContent = 'LOOK AT THE BOARD'; gsap.to(view, { ...HOME, duration: 1.4, ease: 'power2.inOut' }); return; }
    if (mode !== 'desk') return;
    mode = 'board'; ui.classList.add('board'); btnBoard.textContent = 'BACK TO THE DESK'; showInfo(null); gsap.to(view, { ...BOARD, duration: 1.6, ease: 'power2.inOut' });
  };
  btnMap.onclick = () => { if (mode === 'desk') openMap(); };

  return {
    start, stop, open, noticed, say: sayLine, sayRaw: say, toast, showCard, focus, get mode() { return mode; }, get mins() { return mins; }, get active() { return mode !== 'off'; },
    // test hooks
    _dbg: { done, seen, heard, little, get step() { return step; }, get stepId() { return cur().id; }, complete, openMap, openAsha },
    camera(dt = .016) {
      updateGuide();
      const k = mode === 'board' ? .25 : 1;
      const kk = 1 - Math.exp(-Math.min(dt, .1) * 3.2); sx += (mx - sx) * kk; sy += (my - sy) * kk;
      // near the screen edges you turn your head to look around the room
      const free = mode === 'desk' ? 1 : 0;
      const edge = (v, a) => Math.sign(v) * Math.max(0, Math.abs(v) - a) / (1 - a);
      const yaw = sx * .16 * k + edge(sx, .8) * 1.0 * free;
      const up = Math.max(0, edge(sy, .72)) * 1.35 * free, down = Math.min(0, edge(sy, .75)) * .45 * free;
      cam.position.set(view.px + sx * .05 * k, view.py + sy * .03 * k + up * .05, view.pz + up * .25);
      cam.lookAt(view.lx + yaw, view.ly + sy * .08 * k + up + down, view.lz - up * 1.2);
    },
  };
}
