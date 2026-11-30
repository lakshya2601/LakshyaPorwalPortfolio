// The evidence on the desk: Indore map with markings, Rakesh's papers, the soaked card, ticket, receipt,
// press ID, fake jeeravan packet, his stopped wristwatch, Asha's phone and the office rotary phone.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export function buildEvidence(THREE, S, manager) {
  const P = '/case/assets/props/';
  const group = new THREE.Group(); group.visible = false; S.add(group);
  const tl = new THREE.TextureLoader(manager);
  const tex = (n) => { const t = tl.load(P + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const TOP = .832;
  const items: any = {};
  // paper with a gentle curl; w,h in metres; lies flat on the desk
  function sheet(id, file, w, h, x, z, rot, lift = 0, curl = .006, opts: any = {}) {
    const g = new THREE.PlaneGeometry(w, h, 24, 24); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w, v = p.getY(i) / h;
      p.setZ(i, Math.sin((u + .5) * Math.PI) * curl * .3 + Math.pow(Math.abs(v), 3) * curl + Math.sin(u * 7 + v * 5) * curl * .15);
    }
    g.computeVertexNormals();
    // paper never reaches pure white under a lamp; keep it a touch grey so the ink stays readable
    const m = new THREE.MeshStandardMaterial({ map: tex(file), color: 0xd9d3c7, roughness: opts.rough ?? .96, metalness: 0, side: THREE.FrontSide });
    const mesh = new THREE.Mesh(g, m); mesh.rotation.set(-Math.PI / 2, 0, rot); mesh.position.set(x, TOP + lift, z);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.id = id; group.add(mesh); items[id] = mesh;
    // the sheet's thickness: a slightly larger, darker underside that shows as a thin edge
    const edge = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6d675c, roughness: 1 }));
    edge.scale.set(1.012, 1.012, 1); edge.position.z = -.0009; edge.castShadow = true; edge.receiveShadow = true; edge.userData.id = id; mesh.add(edge);
    return mesh;
  }
  sheet('map', 'map.jpg', .62, .44, -.5, -4.76, .06, 0, .004);
  // a desk that has been worked at: old carbons and typed drafts under the live papers, nothing squared up
  function filler(w, h, x, z, rot, lift, tint, lines) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g2 = c.getContext('2d');
    g2.fillStyle = tint; g2.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 2600; i++) { g2.fillStyle = `rgba(80,60,30,${Math.random() * .05})`; g2.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2); }
    g2.fillStyle = lines; let y = 26;
    while (y < c.height - 20) { const n = 30 + Math.random() * 190; if (Math.random() > .12) g2.fillRect(22, y, Math.min(n, c.width - 44), 2.2); y += 9 + (Math.random() > .85 ? 10 : 0); }
    const gr = g2.createRadialGradient(c.width * .7, c.height * .3, 4, c.width * .7, c.height * .3, c.width * .9); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,60,20,.18)'); g2.fillStyle = gr; g2.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(w, h, 12, 12); const pp = geo.attributes.position;
    for (let i = 0; i < pp.count; i++) { const u = pp.getX(i) / w, v = pp.getY(i) / h; pp.setZ(i, Math.pow(Math.abs(v), 3) * .004 + Math.sin(u * 6) * .0006); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, color: 0xcfc8ba, roughness: .97 }));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, TOP + lift, z); m.castShadow = true; m.receiveShadow = true; group.add(m);
    const e = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6d675c, roughness: 1 })); e.scale.set(1.012, 1.012, 1); e.position.z = -.0009; m.add(e);
  }
  filler(.21, .297, -.31, -4.6, -.34, .0025, '#e8dfc9', 'rgba(60,70,120,.35)');   // blue carbon of an older story
  filler(.21, .297, -.23, -4.57, .05, .0045, '#efe8d6', 'rgba(30,30,30,.45)');      // typed draft, page 2
  filler(.15, .21, .04, -4.33, .36, .0015, '#e9dcbf', 'rgba(40,40,40,.3)');        // under the notebook
  sheet('story', 'story.jpg', .21, .297, -.26, -4.53, -.15, .0072, .008);
  sheet('notebook', 'notebook.jpg', .15, .21, -.03, -4.29, .14, .003, .004);
  sheet('bizcard', 'bizcard.jpg', .09, .052, -.41, -4.42, -.38, .0015, .002, { rough: .75 });   // half under the story
  sheet('ticket', 'ticket.jpg', .045, .096, -.66, -4.51, .38, .0035, .003);                     // on the map's edge
  sheet('receipt', 'receipt.jpg', .06, .126, -.36, -4.2, .31, .003, .009);
  sheet('pressid', 'pressid.jpg', .086, .055, -.74, -4.62, -.24, .003, .0005, { rough: .25 }); // lying on the map
  // the Food Safety lab report Rakesh had ordered (folded, on top of his notebook)
  sheet('lab', 'lab_report.jpg', .14, .198, .05, -4.165, -.28, .007, .006);
  // jeeravan packet: a soft pillow
  const pk = new THREE.BoxGeometry(.1, .145, .016, 8, 8, 2); const pp = pk.attributes.position;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / .05, y = pp.getY(i) / .0725, z = pp.getZ(i); pp.setZ(i, z * (1 - .55 * (x * x) ) * (1 - .4 * y * y)); }
  pk.computeVertexNormals();
  const pkm = [new THREE.MeshStandardMaterial({ color: 0x8a1a12, roughness: .35 })]; const front = new THREE.MeshStandardMaterial({ map: tex('packet.jpg'), roughness: .3, metalness: .05 });
  const packet = new THREE.Mesh(pk, [pkm[0], pkm[0], pkm[0], pkm[0], front, pkm[0]]); packet.rotation.set(-Math.PI / 2, 0, .35); packet.position.set(-.13, TOP + .008, -4.17);
  packet.castShadow = true; packet.userData.id = 'packet'; group.add(packet); items.packet = packet;
  // 3D models
  const gl = new GLTFLoader(manager); gl.setMeshoptDecoder(MeshoptDecoder);
  const model = (id, file, x, z, ry, s = 1, y = TOP) => gl.load(P + file, (g) => {
    const o = g.scene; o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s);
    o.traverse((c: any) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.userData.id = id; if (c.material.map) c.material.map.anisotropy = 8; if (id === 'phone') {
          const n = c.material.name;
          if (n === 'bakelite') { c.material.roughness = .48; c.material.metalness = 0; }
          if (n === 'chrome') { c.material.roughness = .55; c.material.color.multiplyScalar(.6); }
          if (n === 'card' || n === 'ivory') c.material.color.multiplyScalar(.72);
        }
      if (id === 'watch') { const m = c.material; m.roughness = Math.max(m.roughness, .38); if (m.metalness > .5) m.color.multiplyScalar(.45); if (m.transparent) m.opacity = Math.min(m.opacity, .2); else if (m.metalness < .5) m.color.multiplyScalar(.55); m.emissiveIntensity = 0; } } });
    group.add(o); items[id] = o;
  });
  model('phone', 'rotary_phone.glb', -.98, -4.92, .35, 1.15, .823);
  model('watch', 'watch.glb', .19, -4.2, .8, 1, .826);
  model('asha', 'asha_phone.glb', -.5, -4.19, .35, 1, .826);
  // warm light from the banker's lamp onto the papers (live, with soft shadows)
  const deskLight = new THREE.SpotLight(0xffb066, 0, 3.4, 1.05, 1, 1.7);
  deskLight.position.set(.78, 1.16, -4.72); deskLight.target.position.set(-.25, .82, -4.5);
  deskLight.castShadow = true; deskLight.shadow.mapSize.set(2048, 2048); deskLight.shadow.bias = -.0002; deskLight.shadow.normalBias = .006; deskLight.shadow.radius = 4; deskLight.shadow.camera.near = .1;
  S.add(deskLight, deskLight.target);
  const cool = new THREE.PointLight(0x8aa6ff, 0, 3, 1.5); cool.position.set(-1.6, 1.6, -4.4); S.add(cool);
  return {
    group, items,
    show(v) { group.visible = v; },
    update(lampV) { deskLight.intensity = group.visible ? lampV * 5.4 : 0; cool.intensity = group.visible ? .3 : 0; },
  };
}
