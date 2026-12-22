/* =====================================================================
   LA MAISON DU RENDEZ-VOUS
   Dès que l'invitation de la case 24 est scellée, la maison se met en habit
   de fête : noir, trois coups, rideau, puis la lumière court jusqu'à la porte.
   Elle reste comme ça jusqu'au soir choisi, avec le compte à rebours écrit
   dans le ciel. Ensuite, la maison de Noël revient.
   Module chargé par index.html (bloc « La maison du rendez-vous »).
   ===================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function cree(X){
  const { scene, camera, renderer, house, ctrl, gsap, M, MOBILE, REDUCED } = X;
  const C = (h) => new THREE.Color(h), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, ss = THREE.MathUtils.smoothstep;
  let graine = 91; const al = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const U = { uT: X.skyU.uTime, uPR: { value: renderer.getPixelRatio() }, uK: { value: 0 } };
  const deco = new THREE.Group(); deco.visible = false; scene.add(deco);
  const met = (g, mat, p = deco, ombre = false) => { const m = new THREE.Mesh(g, mat); m.castShadow = ombre; m.receiveShadow = true; p.add(m); return m; };
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose();
  const OR = new THREE.MeshStandardMaterial({ color: 0xf0bd5a, metalness: 1, roughness: .24, envMap: env, envMapIntensity: 1.1, emissive: 0x4a2600, emissiveIntensity: .55 });

  /* ---------- Le tapis rouge ---------- */
  const TAPIS_Z = [1.0, 31], tapisTex = X.canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#a50f26'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++){ g.fillStyle = `rgba(${al() < .5 ? '255,120,120' : '50,0,8'},${al() * .16})`; g.fillRect(al() * w, al() * h, 1.4, 3); }
    g.strokeStyle = '#f4c668'; g.lineWidth = 9; for (const x of [15, w - 15]){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.lineWidth = 2.5; for (const x of [30, w - 30]){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.globalAlpha = .5; g.lineWidth = 2; for (let y = 0; y < h; y += 128){ g.save(); g.translate(w / 2, y + 64); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-34, -8, -20, -34, 0, -14); g.bezierCurveTo(20, -34, 34, -8, 0, 14); g.stroke(); g.restore(); }
  }); tapisTex.wrapT = THREE.RepeatWrapping; tapisTex.repeat.set(1, 3.4);
  { const L = TAPIS_Z[1] - TAPIS_Z[0], g = new THREE.PlaneGeometry(2.7, L, 14, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .15 + Math.sin(p.getZ(i) * 1.7 + p.getX(i)) * .012); g.computeVertexNormals();
    met(g, new THREE.MeshStandardMaterial({ map: tapisTex, roughness: .9, emissive: 0xffffff, emissiveMap: tapisTex, emissiveIntensity: .22, side: THREE.DoubleSide })).position.z = (TAPIS_Z[0] + TAPIS_Z[1]) / 2; }

  /* ---------- Potelets dorés et cordons de velours ---------- */
  const D0 = new THREE.Object3D(), NP = 7, PAS = 3.5, Z0 = 3.2, XP = 1.75;
  { const prof = [[0, 0], [.3, 0], [.3, .05], [.12, .11], [.05, .16], [.045, 1.05], [.09, 1.1], [.045, 1.14], [.04, 1.17], [.1, 1.24], [.12, 1.32], [.1, 1.4], [0, 1.45]].map(a => new THREE.Vector2(...a));
    const im = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 18), OR, NP * 2); im.castShadow = true; let n = 0;
    for (const s of [-1, 1]) for (let i = 0; i < NP; i++){ D0.position.set(s * XP, .05, Z0 + i * PAS); D0.updateMatrix(); im.setMatrixAt(n++, D0.matrix); } deco.add(im);
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return V(0, 1.12 - Math.sin(t * Math.PI) * .52, t * PAS); }));
    const cm = new THREE.InstancedMesh(new THREE.TubeGeometry(c, 22, .062, 8), new THREE.MeshStandardMaterial({ color: 0xb01030, roughness: .55, emissive: 0x5a0012, emissiveIntensity: .7 }), (NP - 1) * 2); cm.castShadow = true; n = 0;
    for (const s of [-1, 1]) for (let i = 0; i < NP - 1; i++){ D0.position.set(s * XP, .05, Z0 + i * PAS); D0.updateMatrix(); cm.setMatrixAt(n++, D0.matrix); } deco.add(cm); }

  /* ---------- Photophores : ils s'allument un par un quand la lumière passe ---------- */
  const bougies = []; for (const s of [-1, 1]) for (let i = 0; i < 13; i++) bougies.push([s * (2.55 + (i % 2) * .5), 27 - i * 2]);
  const verre = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .13, .36, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xffb35c, transparent: true, opacity: .4, roughness: .1, emissive: 0xff7a20, emissiveIntensity: .8, side: THREE.DoubleSide, depthWrite: false }), bougies.length);
  bougies.forEach(([x, z], i) => { D0.position.set(x, .22, z); D0.updateMatrix(); verre.setMatrixAt(i, D0.matrix); }); deco.add(verre);
  const point = (n, attrs, vert, frag, uni = {}, ordre = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (const [k, [t, a]] of Object.entries(attrs)) g.setAttribute(k, new THREE.BufferAttribute(a, t));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...uni }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uT, uPR, uK;\n' + vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = ordre; return m; };
  const uB = { uZ: { value: 99 } };   // la lumière est arrivée jusqu'à ce z
  { const n = bougies.length, p = new Float32Array(n * 3); bougies.forEach(([x, z], i) => p.set([x, .34, z], i * 3));
    const f = point(n, { aP: [3, p] }, `attribute vec3 aP; uniform float uZ; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(aP, 1.); float fl = .82 + .18 * sin(uT * 9. + aP.z * 5.) * sin(uT * 5.3 + aP.x * 7.); vA = smoothstep(uZ - .2, uZ + 1.4, aP.z) * fl; gl_PointSize = 1.55 * uPR * (430. / -mv.z) * .5; gl_Position = projectionMatrix * mv; }`,
      `varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q * vec2(1.25, .9)); float c = smoothstep(.11, .02, length(q * vec2(1.9, .85))); vec3 k = vec3(1., .46, .13) * pow(max(0., 1. - d * 2.), 2.4) * .75 + vec3(2.6, 1.9, 1.) * c; gl_FragColor = vec4(k * vA, 1.); }`, uB, 1001); f.geometry.boundingSphere = new THREE.Sphere(V(), 60); deco.add(f); }

  /* ---------- Pétales de rose : au sol et dans l'air ---------- */
  const petG = new THREE.CircleGeometry(.13, 7); petG.scale(1, 1.25, 1); { const p = petG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2) * 4 + (p.getY(i) ** 2) * 1.6); petG.computeVertexNormals(); }
  const petM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, side: THREE.DoubleSide, emissive: 0x5a0616, emissiveIntensity: .5 }), ROSES = [0xc4122f, 0xe2304c, 0xf27a8c, 0xffc9cc, 0x9c0a24].map(C);
  { const n = MOBILE ? 260 : 420, im = new THREE.InstancedMesh(petG, petM, n); for (let i = 0; i < n; i++){ const z = 1.4 + al() * 27, bord = al() < .62; D0.position.set(bord ? (al() < .5 ? -1 : 1) * (.85 + al() ** 1.6 * 2.4) : (al() - .5) * 2.4, .19 + al() * .02, z); D0.rotation.set(-Math.PI / 2 + (al() - .5) * .7, (al() - .5) * .7, al() * 6.28); D0.scale.setScalar(.6 + al() * .8); D0.updateMatrix(); im.setMatrixAt(i, D0.matrix); im.setColorAt(i, ROSES[al() * 5 | 0]); } im.receiveShadow = true; deco.add(im); }
  const NV = REDUCED ? 0 : MOBILE ? 46 : 90, vol = new THREE.InstancedMesh(petG, petM, Math.max(1, NV)), vd = Array.from({ length: NV }, () => ({ x: (al() - .5) * 40, y: al() * 24, z: al() * 24 - 1, v: .55 + al() * .7, a: al() * 6.28, r: .6 + al() * 1.6, s: .8 + al() * .9 }));
  vd.forEach((_, i) => vol.setColorAt(i, ROSES[al() * 4 | 0])); vol.frustumCulled = false; vol.visible = NV > 0; deco.add(vol);

  /* ---------- Le grand nœud de satin sur le toit ---------- */
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xc4102e, roughness: .34, metalness: .05, sheen: 1, sheenColor: C(0xff8a98), sheenRoughness: .35, envMap: env, envMapIntensity: .5, side: THREE.DoubleSide, emissive: 0x6a0014, emissiveIntensity: .32, vertexColors: true });
  const surf = (nu, nv, f) => { const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, c = new Float32Array(p.count * 3), o = V(), rouge = C(0xffffff), or = C(0xffffff).setRGB(1.5, 7.5, 1.6); for (let i = 0; i < p.count; i++){ const u = g.attributes.uv.getX(i), v = g.attributes.uv.getY(i); f(u, v * 2 - 1, o); p.setXYZ(i, o.x, o.y, o.z); const k = Math.abs(v * 2 - 1) > .86 ? or : rouge; c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const noeud = new THREE.Group(); noeud.position.set(0, 15.35, 1.25); deco.add(noeud);
  for (const s of [-1, 1]){
    met(surf(48, 22, (u, v, o) => { const k = (1 - Math.cos(u * 6.2832)) / 2, l = .32 + k * .95; o.set(s * (.15 + k * 2.75), v * l + k * .5 + Math.sin(u * 6.28) * .1, Math.sin(u * 6.2832) * (.62 + .2 * k) + Math.cos(v * 9) * .09 * (1 - k * .75)); }), satin, noeud, true);
    met(surf(40, 14, (u, v, o) => { const l = .3 + u * .42, pli = Math.sin(u * 7 + s) * .16 * u; const b = u > .97 ? Math.abs(v) * .38 : 0; o.set(s * (.1 + u * 4.3) - v * l * .55 * s, -.15 - u * 3.15 + v * l * .8 - b * .3 + pli, .12 + Math.sin(u * 9) * .13 + Math.cos(v * 7) * .05); }), satin, noeud, true);
  }
  { const k = met(new THREE.SphereGeometry(.52, 26, 18), satin, noeud, true); k.scale.set(1, .95, .85); k.position.z = .3; const c = new Float32Array(k.geometry.attributes.position.count * 3).fill(1); k.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }

  /* ---------- Lanternes volantes ---------- */
  { const n = MOBILE ? 34 : 62, prof = [[.0, 0], [.36, 0], [.42, .16], [.56, .62], [.6, 1.0], [.5, 1.3], [.26, 1.46], [0, 1.5]].map(a => new THREE.Vector2(...a)), b = new THREE.LatheGeometry(prof, 10), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.normal = b.attributes.normal;
    const a = new Float32Array(n * 4), q = new Float32Array(n * 2); for (let i = 0; i < n; i++){ const pres = i % 7 === 0, z = pres ? -8 - al() * 10 : -20 - al() ** .7 * 78, l = 18 + Math.abs(z) * .75; let x = (al() - .5) * 2 * l; if (pres) x = (al() < .5 ? -1 : 1) * (15 + al() * 9); else if (z > -52 && Math.abs(x) < 15) x += x < 0 ? -15 : 15; a.set([x, al() * 62, z, .38 + al() * .5], i * 4); q.set([al() * 6.28, 1 + al() * .65], i * 2); }
    g.setAttribute('aL', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(q, 2)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, vertexShader: `attribute vec4 aL; attribute vec2 aQ; uniform float uT, uK; varying float vH, vF, vN, vV; void main(){ float y = mod(aL.y + uT * aL.w, 62.); vec3 p = position * aQ.y; float c = sin(uT * .5 + aQ.x) * .12; p.xy = mat2(cos(c), -sin(c), sin(c), cos(c)) * p.xy; vH = position.y / 1.5; vF = .84 + .16 * sin(uT * 6. + aQ.x * 9.); vV = uK * smoothstep(0., 5., y) * smoothstep(62., 50., y);
        vec4 w = vec4(p + vec3(aL.x + sin(uT * .16 + aQ.x) * 1.6, y - 3., aL.z), 1.), mv = viewMatrix * w; vN = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vH, vF, vN, vV; void main(){ vec3 c = mix(vec3(2.5, 1.12, .3), vec3(.95, .2, .05), smoothstep(.0, .95, vH)); c *= .55 + .6 * vN; gl_FragColor = vec4(c * vF, vV); }` })); m.frustumCulled = false; deco.add(m); }

  /* ---------- Le ciel qui écrit : le compte à rebours en poussière d'or ---------- */
  const NC = REDUCED ? 1800 : MOBILE ? 2900 : 4600, cA = new Float32Array(NC * 3), cB = new Float32Array(NC * 3), cR = new Float32Array(NC * 2); for (let i = 0; i < NC; i++) cR.set([al(), al()], i * 2);
  const uC = { uM: { value: 1 }, uO: { value: 0 }, uTaille: { value: 1 } };
  const ciel = point(NC, { aA: [3, cA], aB: [3, cB], aR: [2, cR] }, `attribute vec3 aA, aB; attribute vec2 aR; uniform float uM, uTaille; varying float vA, vR;
    void main(){ float m = smoothstep(aR.x * .45, aR.x * .45 + .55, uM), v = sin(m * 3.14159); vec3 p = mix(aA, aB, m); float a = aR.y * 6.283 + uM * 3.; p += vec3(cos(a) * .55, sin(a * 1.3) * .32 + .12, sin(a) * .4) * v * (.35 + aR.x); p.xy += vec2(sin(uT * 1.1 + aR.x * 40.), cos(uT * .9 + aR.y * 40.)) * .0035;
      vec4 mv = modelViewMatrix * vec4(p, 1.); vR = aR.x; vA = (.62 + .38 * sin(uT * (1.5 + aR.y * 3.) + aR.x * 50.)) * (1. - .45 * v) + pow(max(0., sin(uT * .8 + aR.y * 80.)), 30.) * 1.4; gl_PointSize = uPR * (1.5 + aR.y * 1.5 + step(.965, aR.x) * 2.4) * uTaille; gl_Position = projectionMatrix * mv; }`,
    `uniform float uO; varying float vA, vR; void main(){ float d = length(gl_PointCoord - .5); vec3 c = vR < .12 ? vec3(1.25, .34, .30) : vR < .3 ? vec3(1.15, .95, .62) : vec3(1.2, .66, .18); gl_FragColor = vec4(c, smoothstep(.5, .08, d) * vA * uO * .62); }`, uC); ciel.renderOrder = 1; deco.add(ciel);
  const cv = document.createElement('canvas'); cv.width = 720; cv.height = 360; const cx = cv.getContext('2d', { willReadFrequently: true });
  const coeur = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * .1, x - r * 1.05, y - r * 1.35, x, y - r * .45); g.bezierCurveTo(x + r * 1.05, y - r * 1.35, x + r * 1.9, y - r * .1, x, y + r); };
  const ecrit = (g, t, y, fs, st = '700') => { g.font = `${st} ${fs}px "Cormorant Garamond", Georgia, serif`; const w = g.measureText(t).width; if (w > 690) g.font = `${st} ${fs * 690 / w}px "Cormorant Garamond", Georgia, serif`; g.fillText(t, 360, y); g.lineWidth = 2.5; g.strokeText(t, 360, y); };
  const DESSINS = {
    coeur: (g) => { coeur(g, 360, 188, 118); g.lineWidth = 15; g.stroke(); coeur(g, 360, 186, 62); g.fill(); },
    film: (g) => { g.lineWidth = 9; g.beginPath(); g.roundRect(238, 150, 244, 158, 12); g.stroke(); g.save(); g.translate(240, 146); g.rotate(-.2); g.strokeRect(0, -46, 246, 38); for (let i = 0; i < 5; i++){ g.beginPath(); g.moveTo(14 + i * 50, -8); g.lineTo(36 + i * 50, -46); g.lineTo(58 + i * 50, -46); g.lineTo(36 + i * 50, -8); g.fill(); } g.restore(); coeur(g, 360, 230, 34); g.fill(); },
    verres: (g) => { g.lineWidth = 9; for (const s of [-1, 1]){ g.save(); g.translate(360 + s * 74, 176); g.rotate(s * -.24); g.beginPath(); g.moveTo(-46, -112); g.quadraticCurveTo(-52, 14, 0, 18); g.quadraticCurveTo(52, 14, 46, -112); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-46, -50); g.quadraticCurveTo(-40, 10, 0, 12); g.quadraticCurveTo(40, 10, 46, -50); g.fill(); g.beginPath(); g.moveTo(0, 18); g.lineTo(0, 118); g.moveTo(-40, 120); g.lineTo(40, 120); g.stroke(); g.restore(); } coeur(g, 360, 40, 18); g.fill(); },
    surprise: (g) => { g.lineWidth = 9; g.strokeRect(254, 168, 212, 146); g.strokeRect(238, 122, 244, 46); g.fillRect(345, 122, 30, 192); for (const s of [-1, 1]){ g.beginPath(); g.ellipse(360 + s * 46, 92, 46, 25, s * -.35, 0, 7); g.stroke(); } },
  };
  function vise(fn){   // les points se répartissent sur la forme dessinée
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, 720, 360); cx.fillStyle = cx.strokeStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = cx.lineCap = 'round'; fn(cx); const d = cx.getImageData(0, 0, 720, 360).data, p = []; for (let y = 0; y < 360; y += 1) for (let x = 0; x < 720; x += 1) if (d[(y * 720 + x) * 4 + 3] > 120) p.push(x, y);
    const n = p.length / 2, o = new Float32Array(NC * 3); if (!n) return o; for (let i = 0; i < NC; i++){ const k = Math.min(n - 1, Math.floor((i + Math.random()) / NC * n)) * 2; o[i * 3] = (p[k] - 360 + Math.random() - .5) / 720 * 2; o[i * 3 + 1] = (180 - p[k + 1] + Math.random() - .5) / 720 * 2; o[i * 3 + 2] = (Math.random() - .5) * .02; }
    for (let i = NC - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; for (let k = 0; k < 3; k++){ const t = o[i * 3 + k]; o[i * 3 + k] = o[j * 3 + k]; o[j * 3 + k] = t; } } return o;
  }
  const place = { l: 20, x: 0, y: 26, z: -46 };
  function cadre(){   // la place libre dans le ciel, entre le toit et le haut de l'écran
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), a = camera.aspect, port = a < 1, p0 = Math.sin(.1 * (port ? 1 : .7)), dist = ctrl.home + ctrl.target.z - place.z, camY = ctrl.target.y + ctrl.home * p0, tan = Math.tan(Math.asin(p0));
    const haut = camY - dist * tan + dist * t * (port ? .70 : .95), bas = camY - (camY - 16.6) * (dist / (ctrl.home - 1)) + (port ? 2.5 : .3); const h = Math.max(6, haut - bas); place.l = Math.min(h, dist * t * a * (port ? .92 : .62)); place.y = (haut + bas) / 2; ciel.position.set(0, place.y, place.z); ciel.scale.setScalar(place.l); place.gros = Math.min(1.55, h / place.l); uC.uTaille.value = Math.max(.6, Math.min(1.15, place.l / (dist * t * a) * innerWidth / 2 / 170));
  }
  function montre(fn, dur = 3.2){ cA.set(cB); cB.set(vise(fn)); if (!fn.large) for (let i = 0; i < NC * 3; i++) cB[i] *= place.gros || 1; ciel.geometry.attributes.aA.needsUpdate = ciel.geometry.attributes.aB.needsUpdate = true; gsap.killTweensOf(uC.uM); uC.uM.value = 0; gsap.to(uC.uM, { value: 1, duration: REDUCED ? .01 : dur, ease: 'none' }); }
  function figures(){
    const i = X.info(), f = [];
    if (i.noel) f.push(g => { ecrit(g, 'Joyeux', 112, 150, 'italic 700'); ecrit(g, 'Noël', 252, 170); }, );
    if (i.libre) f.push(g => { ecrit(g, 'Quand', 112, 170); ecrit(g, 'tu veux', 248, 150, 'italic 700'); });
    else if (i.n === 0) f.push(g => { ecrit(g, 'C’est', 100, 120, 'italic 700'); ecrit(g, 'ce soir', 232, 210); });
    else if (i.n === 1) f.push(g => { ecrit(g, 'C’est', 100, 120, 'italic 700'); ecrit(g, 'demain', 232, 210); });
    else f.push(g => { ecrit(g, String(i.n), 142, 300); ecrit(g, 'dodos', 310, 92, 'italic 700'); });
    f.push(DESSINS.coeur); if (!i.libre) f.push(Object.assign(g => { ecrit(g, i.nom, 112, 150, 'italic 700'); ecrit(g, i.date, 250, 128); }, { large: true })); if (DESSINS[i.dessin]) f.push(DESSINS[i.dessin]); return f;
  }
  let prog = [], rang = 0, attend = 0; const suite = () => { if (!prog.length) prog = figures(); montre(prog[rang % prog.length]); rang++; attend = rang % prog.length === 1 ? 11 : 8; };

  /* ---------- Feux d'artifice dorés ---------- */
  const NB = 7, NE = MOBILE ? 110 : 170, fd = new Float32Array(NB * NE * 3), fb = new Float32Array(NB * NE * 2); for (let i = 0; i < NB * NE; i++){ const u = al() * 2 - 1, a = al() * 6.283, r = Math.sqrt(1 - u * u), k = .72 + al() * .32; fd.set([r * Math.cos(a) * k, u * k, r * Math.sin(a) * k], i * 3); fb.set([Math.floor(i / NE), al()], i * 2); }
  const uF = { uOr: { value: Array.from({ length: NB }, () => V(0, -999, 0)) }, uD: { value: new Array(NB).fill(-99) }, uCo: { value: Array.from({ length: NB }, () => V(1, 1, 1)) }, uTa: { value: new Array(NB).fill(8) }, uH: { value: 0 } }; let nf = 0, prochain = 9;
  const feux = point(NB * NE, { aD: [3, fd], aB: [2, fb] }, `attribute vec3 aD; attribute vec2 aB; uniform vec3 uOr[${NB}]; uniform vec3 uCo[${NB}]; uniform float uD[${NB}]; uniform float uTa[${NB}]; uniform float uH; varying vec3 vC; varying float vA;
    void main(){ int i = int(aB.x + .5); float t = uH - uD[i], e = 1. - exp(-t * 2.3); vec3 p = uOr[i] + aD * uTa[i] * e; p.y -= t * t * .62; vec4 mv = viewMatrix * vec4(p, 1.); vA = step(0., t) * smoothstep(2.9, .9, t) * (t > 1.2 ? .45 + .55 * step(.4, fract(aB.y * 13. + uH * 7.)) : 1.); vC = mix(vec3(1.6, 1.4, 1.1), uCo[i], smoothstep(0., .5, t)); gl_PointSize = uPR * (1.7 + aB.y * 1.2) * (1. - .35 * smoothstep(1., 2.9, t)); gl_Position = projectionMatrix * mv; }`,
    `varying vec3 vC; varying float vA; void main(){ if (vA < .01) discard; float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC, smoothstep(.5, .1, d) * vA); }`, uF); deco.add(feux);
  const TEINTES = [[1.5, .85, .24], [1.45, .3, .28], [1.3, 1.05, .62], [1.5, .55, .42]];
  function tire(p, taille = 7 + Math.random() * 4){ const i = nf++ % NB; uF.uOr.value[i].copy(p); uF.uD.value[i] = uF.uH.value; uF.uCo.value[i].fromArray(TEINTES[Math.random() * 4 | 0]); uF.uTa.value[i] = taille; }
  const auHasard = () => { const l = Math.min(26, ctrl.home * .9 * camera.aspect); return V((Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .65) * l, place.y + (Math.random() - .5) * 9, -40); };

  /* ---------- Rideau, voile noir et étincelle, collés à la caméra ---------- */
  const face = new THREE.Group(); face.visible = false; scene.add(face);
  const uR = { uNp: { value: 11 }, uO: { value: 0 }, uT: U.uT, uA: { value: 1 } }, plan = new THREE.PlaneGeometry(1, 1, 120, 24);
  const pans = [-1, 1].map(s => { const m = new THREE.Mesh(plan, new THREE.ShaderMaterial({ uniforms: { ...uR, uS: { value: s } }, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uO, uT, uS; varying vec2 vU; varying float vP; void main(){ vU = uv; float b = uS < 0. ? uv.x : 1. - uv.x; vec3 p = position; float larg = mix(1., .10, uO); float tire = pow(max(0., 1. - uv.y), 1.5) * uO * (1. - uO) * 1.3; float x = b * larg * (1. - tire * .25); p.x = uS < 0. ? -1. + x * 1.02 : 1. - x * 1.02; vP = b; p.y = uv.y * 2. - 1.; p.x += sin(uv.y * 5. + uT * 1.3) * .006 * (1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p.xy, 0., 1.); }`,
    fragmentShader: `uniform float uO, uT, uS, uA, uNp; varying vec2 vU; varying float vP; void main(){ float f = (vP + .018 * sin(vP * 17. + 1.)) * uNp * 6.283 + sin(vU.y * 3. + uT * .8) * .35; float r = clamp(.5 + .5 * sin(f + .5 * sin(f)), .0001, 1.); float l = pow(r, 1.5); vec3 c = mix(vec3(.055, .0, .008), vec3(.62, .02, .06), l); c += vec3(.55, .13, .1) * pow(r, 9.) * .55; c *= .45 + .75 * smoothstep(0., .55, vU.y) * (1. - .45 * smoothstep(.7, 1., vU.y)); c *= .55 + .6 * exp(-(vU.y - .42) * (vU.y - .42) * 2.9);
      float bord = smoothstep(.965, .972, vP) ; c = mix(c, vec3(.62, .33, .085) * (.4 + .8 * r), bord); float fr = smoothstep(.058, .052, vU.y); float fil = .5 + .5 * sin(vP * uNp * 40.); c = mix(c, vec3(.62, .32, .08) * (.3 + .8 * fil * (.45 + .55 * r)), fr * .95); c = mix(c, vec3(.75, .42, .12) * (.5 + .6 * r), smoothstep(.052, .055, vU.y) * smoothstep(.071, .068, vU.y)); gl_FragColor = vec4(c, uA); }` })); m.renderOrder = 1010; m.frustumCulled = false; face.add(m); return m; });
  const uV = { uN: { value: 0 }, uR: { value: 0 }, uC: { value: new THREE.Vector2(.5, .4) }, uAs: { value: 1 } };
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uV, transparent: true, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform float uN, uR, uAs; uniform vec2 uC; varying vec2 vU; void main(){ vec2 d = vU - uC; d.x *= uAs; float r = length(d), w = .22 + uR * .25, a = uR <= 0. ? 1. : smoothstep(uR - w, uR, r); float bord = uR <= 0. ? 0. : exp(-((r - uR + w * .5) / (w * .32)) * ((r - uR + w * .5) / (w * .32))) * smoothstep(2.4, .2, uR); gl_FragColor = vec4(vec3(1.3, .62, .18) * bord * .55, max(a * uN, bord * .3)); }` })); voile.renderOrder = 998; voile.frustumCulled = false; face.add(voile);
  const NT = 260, tP = new Float32Array(NT * 3).fill(-99), tV = new Float32Array(NT * 3), tL = new Float32Array(NT); const comG = new THREE.BufferGeometry(); comG.setAttribute('position', new THREE.BufferAttribute(tP, 3)); comG.setAttribute('aL', new THREE.BufferAttribute(tL, 1));
  const comete = new THREE.Points(comG, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aL; uniform float uPR; varying float vL; void main(){ vL = aL; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = uPR * min(11., 60. / max(2., -mv.z)) * (.35 + aL); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vL; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1.1, .36, .08), vec3(1.7, 1.2, .55), vL), smoothstep(.5, .05, d) * vL); }' })); comete.frustumCulled = false; comete.renderOrder = 1002; comete.visible = false; scene.add(comete);
  const tete = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(3.2, 2.3, 1.2), fog: false })); tete.renderOrder = 1003; tete.visible = false; scene.add(tete);
  const phare = new THREE.PointLight(0xffb460, 0, 16, 1.6); scene.add(phare); let it = 0;

  /* ---------- Deux lumières chaudes au pied des murs ---------- */
  const pied = [-1, 1].map(s => { const l = new THREE.PointLight(0xff9a4a, 0, 20, 1.7); l.position.set(s * 10.2, 1.3, 7.4); scene.add(l); return l; });

  /* ---------- Les couleurs de la maison : de Noël vers la fête ---------- */
  const PAL = [{ bg: '#b0152e', bg2: '#5e0716', ink: ['#fff3cc', '#f6cc76', '#c08a34'], line: '#f0be5e' }, { bg: '#3a0d1c', bg2: '#170409', ink: ['#fff3cc', '#f6cc76', '#c08a34'], line: '#e3ae52' }, { bg: '#f8ead0', bg2: '#e2c591', ink: ['#c21a34', '#981026', '#5e0716'], line: '#b0152e' }, { bg: '#d9a441', bg2: '#8f5c14', ink: ['#5e0716', '#4a0511', '#2c0208'], line: '#fff0c0' }];
  const teinte = (o, cle, b) => { const a = o[cle].clone(), c = C(0).set(b); return (k) => o[cle].copy(a).lerp(c, k); }, nb = (o, cle, b) => { const a = o[cle]; return (k) => { o[cle] = mix(a, b, k); }; };
  const HDR = (r, g, b) => new THREE.Color(r, g, b), L = X.lum;
  const rouges = X.wallMats.map(m => m.map.image === M.redWood.map.image);
  const T1 = [
    teinte(L.hemi, 'color', 0x8468a8), nb(L.hemi, 'intensity', .62), teinte(L.hemi, 'groundColor', 0x2a0e18), teinte(L.moon, 'color', 0xffcfae), nb(L.moon, 'intensity', .95), teinte(L.fill, 'color', 0xffa65a), nb(L.fill, 'intensity', .62), teinte(scene.fog, 'color', 0x240a14), nb(scene.fog, 'density', .0085),
    teinte(M.roof, 'color', 0x3a1420) ];
  { const a = X.C_TRIM.clone(), b = C(0xf2c062); T1.push(k => { X.C_TRIM.copy(a).lerp(b, k); M.trim.color.copy(X.C_TRIM); M.trim.metalness = .78 * k; M.trim.roughness = mix(.6, .3, k); if (!M.trim.envMap !== !(k > .5)){ M.trim.envMap = k > .5 ? env : null; M.trim.needsUpdate = true; } M.trim.envMapIntensity = 1; M.trim.emissive.setRGB(.05 * k, .025 * k, .004 * k); M.trim.emissiveIntensity = 1; }); }
  { const a = X.C_SNOWEM.clone(), b = C(0x4a1f22); T1.push(k => { X.C_SNOWEM.copy(a).lerp(b, k); M.snow.emissive.copy(X.C_SNOWEM); }); }
  T1.push(k => X.wallMats.forEach((m, i) => { m.color.setRGB(...(rouges[i] ? [1.15, .62, .66] : [1.75, .26, .85]).map(v => mix(1, v, k))); m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 0; }));
  T1.push(teinte(L.lune.material, 'color', HDR(1.15, .74, .40)), teinte(L.halo.material, 'color', HDR(.62, .27, .17)));
  { const p = L.lune.position.clone(), q = V(); T1.push(k => { const po = camera.aspect < 1; q.set(po ? 61 : 100, po ? 42 : 62, -260); L.lune.position.lerpVectors(p, q, k); L.halo.position.copy(L.lune.position); L.lune.scale.setScalar(mix(26, po ? 38 : 46, k)); L.halo.scale.setScalar(mix(150, 210, k)); }); }
  X.ornaments.forEach((o, i) => T1.push(teinte(o, 'base', [HDR(3.4, 2.2, .8), HDR(3.3, .5, .55), HDR(3, 2.6, 2)][i % 3])));
  X.bulbBase.forEach((o, i) => { o.c = o.c.clone(); T1.push(teinte(o, 'c', [HDR(3.5, 2.2, .8), HDR(3.5, 2.2, .8), HDR(3.4, .55, .6)][i % 3])); });
  X.lampBase.forEach((c, i) => { X.lampBase[i] = c.clone(); T1.push(teinte(X.lampBase, i, [HDR(3.4, 2.1, .8), HDR(3.3, .6, .6)][i % 2])); });
  X.cerfs.forEach(m => T1.push(teinte(m, 'color', HDR(1.9, .95, .28))));
  X.smoke.forEach(s => T1.push(teinte(s.material, 'color', 0x9a5a50)));
  let kk = 0;
  function habille(k){ kk = k; T1.forEach(f => f(k)); X.skyU.uSoir.value = k; U.uK.value = k; pied.forEach(l => { l.intensity = 17 * k; }); deco.visible = k > .01; X.cannes.visible = k < .5; X.vieuxNoeud.visible = k < .5; }
  function portes(oui){ X.repeint(oui ? PAL : null); X.panneau(); }

  /* ---------- Musique : une valse à la boîte à musique, dans la tonalité de la case 24 ---------- */
  const BOUCLE = [1, 1 + 65.4545351]; const S = { buf: {}, src: null, g: null };
  const charge = (n, u) => S.buf[n] ||= fetch(u).then(r => { if (!r.ok) throw Error(u); return r.arrayBuffer(); }).then(a => X.audio.ctx.decodeAudioData(a)).catch(() => { S.buf[n] = null; return null; });
  let mp3 = null; const precharge = () => { mp3 ||= fetch('musique/maison.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); };
  async function musique(fondu = 3){
    const a = X.audio; if (S.src || S.enCours || !a.ctx || a.ctx.state !== 'running') return; S.enCours = true; precharge();
    try { const b = await mp3; if (b){ S.morceau ||= await a.ctx.decodeAudioData(b.slice(0)); if (actif && !S.src){ S.g = a.ctx.createGain(); S.g.gain.value = 0; S.g.connect(a.master); S.src = a.ctx.createBufferSource(); S.src.buffer = S.morceau; S.src.loop = true; S.src.loopStart = BOUCLE[0]; S.src.loopEnd = BOUCLE[1]; S.src.connect(S.g); S.src.start(0, BOUCLE[0]); S.g.gain.linearRampToValueAtTime(1.25, a.ctx.currentTime + fondu); } } else { mp3 = null; a.soir = false; } } catch(e) { a.soir = false; }
    S.enCours = false;
  }
  function silence(){ const a = X.audio; if (S.src){ const s = S.src, t = a.ctx.currentTime; S.g.gain.cancelScheduledValues(t); S.g.gain.setTargetAtTime(0, t, .5); setTimeout(() => { try { s.stop(); } catch(e) {} }, 2500); S.src = null; } a.soir = false; }
  async function joue(n, v = 1){ const a = X.audio; if (!a.ctx || !a.on) return; const b = await charge(n, `musique/jour24/${n}.mp3`); if (!b) return; const s = a.ctx.createBufferSource(), g = a.ctx.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(a.ctx.destination); s.start(); }
  function coup(f = 1){ const a = X.audio; if (!a.ctx || !a.on) return; const c = a.ctx, t = c.currentTime + .01, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(58, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1 * f, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(a.sfx); o.start(t); o.stop(t + .6);
    const n = c.createBufferSource(), b = c.createBuffer(1, 2400, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 2400; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = b; const q = c.createBiquadFilter(), h = c.createGain(); q.type = 'lowpass'; q.frequency.value = 900; h.gain.value = .9 * f; n.connect(q); q.connect(h); h.connect(a.sfx); n.start(t); }

  /* ---------- État ---------- */
  let images = 0, lent = .017, pr = renderer.getPixelRatio(); const choc = { k: 0 }; let actif = false, spectacle = false, t0 = 0, veille = 0;
  function allume(){ actif = true; X.audio.soir = true; portes(true); X.computeHome(); ctrl.radius = ctrl.tRadius = ctrl.home; ctrl.pitch = ctrl.tPitch = camera.aspect < 1 ? .1 : .07; habille(1); cadre(); prog = figures(); rang = 0; precharge(); }
  function ouvreLeCiel(d = 0){ rang = 0; uC.uO.value = 0; gsap.to(uC.uO, { value: 1, duration: 2.5, delay: d }); attend = d; }
  function eteint(){ actif = false; silence(); habille(0); portes(false); X.computeHome(); ctrl.radius = ctrl.tRadius = ctrl.home; ctrl.pitch = ctrl.tPitch = .1; uC.uO.value = 0; }
  function maj(){ if (!actif) return; prog = figures(); X.panneau(); }
  const D = (s) => REDUCED ? s * .35 : s, att = (s) => new Promise(r => gsap.delayedCall(D(s), r)), va = (o, v) => new Promise(r => gsap.to(o, { ...v, duration: D(v.duration), onComplete: r }));

  /* ---------- La métamorphose ---------- */
  async function transforme(){
    if (spectacle) return; spectacle = true; phare.visible = true; const { look } = X, cam = camera.position; ctrl.enabled = false; precharge(); ['montee', 'eclat', 'sceau', 'final'].forEach(n => X.audio.ctx && charge(n, `musique/jour24/${n}.mp3`)); face.visible = true; uR.uO.value = 1; pans.forEach(p => { p.visible = false; }); uV.uN.value = 0; uV.uR.value = 0; X.texte('');
    const maison = X.homePos(V()); gsap.to(cam, { x: maison.x, y: maison.y, z: maison.z, duration: D(2.6), ease: 'power3.inOut' }); await va(look, { x: ctrl.target.x, y: ctrl.target.y, z: ctrl.target.z, duration: 2.6, ease: 'power3.inOut' });
    /* 1. le noir */
    X.audio.mute(true); X.texte('Attends, ne pars pas…'); X.coupure.k = 0; gsap.to(X.coupure, { k: 1, duration: D(2.6), ease: 'none' }); await va(uV.uN, { value: .955, duration: 3, ease: 'power1.in' }); await att(.5); X.texte('');
    /* 2. le rideau se ferme, on change tout derrière */
    pans.forEach(p => { p.visible = true; }); await va(uR.uO, { value: 0, duration: 2.3, ease: 'power2.inOut' }); await att(.15); allume(); if (!REDUCED) noeud.scale.setScalar(.01); X.coupure.k = 0; uB.uZ.value = 99; cam.set(0, 1.75, 30.5); look.set(0, 3.4, 0); uC.uO.value = 0; await att(.7);
    /* 3. les trois coups */
    for (let i = 0; i < 3; i++){ coup(1); navigator.vibrate?.(60); gsap.fromTo(choc, { k: .022 }, { k: 0, duration: .45, ease: 'power2.out' }); await att(i === 1 ? .95 : .85); }
    /* 4. lever : la lumière court sur le tapis jusqu'à la porte */
    joue('montee', .8); gsap.to(uR.uO, { value: 1.12, duration: D(3.1), ease: 'power2.inOut' }); await att(1.25); comete.visible = tete.visible = true; const p = { z: 25.5 }; tete.scale.setScalar(1.15);
    gsap.to(cam, { y: 2.5, z: 25, duration: D(3.3), ease: 'sine.inOut' }); gsap.to(uB.uZ, { value: 1.2, duration: D(2.7), ease: 'power1.in', delay: D(.15) }); gsap.to(phare, { intensity: 34, duration: 1.2 });
    await va(p, { z: 1.4, duration: 2.8, ease: 'power1.in', onUpdate(){ const u = (25.5 - p.z) / 24.1; tete.position.set(Math.sin(u * 9) * .75 * (1 - u), .75 + Math.sin(u * 14) * .28 + u * 1.2, p.z); phare.position.copy(tete.position); } }); pans.forEach(q => { q.visible = false; });
    /* 5. la porte s'ouvre d'un coup, la vague d'or part de là */
    joue('eclat', .95); navigator.vibrate?.([90, 40, 160]); X.ouvrePorte(); X.fireBurst(V(0, 2.4, 1), 2.6); tete.visible = false; gsap.to(phare, { intensity: 260, duration: .18, yoyo: true, repeat: 1, repeatDelay: .3, onComplete: () => gsap.to(phare, { intensity: 0, duration: 1.4 }) });
    const maison2 = X.homePos(V()); gsap.to(cam, { x: maison2.x, y: maison2.y, z: maison2.z, duration: D(5.4), ease: 'power2.inOut' }); gsap.to(look, { x: ctrl.target.x, y: ctrl.target.y, z: ctrl.target.z, duration: D(5), ease: 'power2.inOut' }); musique(4); X.audio.mute(!X.audio.on);
    if (!REDUCED) gsap.fromTo(noeud.scale, { x: .01, y: .01, z: .01 }, { x: 1, y: 1, z: 1, duration: 1.7, delay: 1.5, ease: 'elastic.out(1,.55)' });
    await va(uV.uR, { value: 2.6, duration: 3.8, ease: 'power2.in' }); uV.uN.value = 0; uV.uR.value = 0; for (let i = 0; i < 6; i++) gsap.delayedCall(i * .55, () => tire(auHasard())); ouvreLeCiel(.1);
    await att(1.6); face.visible = comete.visible = false; X.fermePorte(); images = 0; spectacle = false; X.fini();
  }

  /* ---------- Chaque image ---------- */
  const vm = V(), vq = new THREE.Vector3();
  function tick(dt, time){
    uF.uH.value += dt; if (face.visible){ const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); face.position.copy(camera.position); face.quaternion.copy(camera.quaternion); vm.set(0, 0, -1).applyQuaternion(camera.quaternion); face.position.add(vm); uR.uNp.value = camera.aspect < 1 ? 5.5 : 12; pans.forEach(p => { p.scale.set(t * camera.aspect * (1.02 + choc.k), t * (1.02 + choc.k), 1); }); vq.set(0, 2.6, .4).project(camera); uV.uC.value.set(vq.x * .5 + .5, vq.y * .5 + .5); uV.uAs.value = camera.aspect; }
    if (comete.visible){ for (let j = 0; j < (tete.visible ? 5 : 0); j++){ const i = it++ % NT; tP.set([tete.position.x + (Math.random() - .5) * .12, tete.position.y + (Math.random() - .5) * .12, tete.position.z], i * 3); tV.set([(Math.random() - .5) * .9, Math.random() * .9 - .2, Math.random() * 1.2], i * 3); tL[i] = 1; } for (let i = 0; i < NT; i++) if (tL[i] > 0){ tL[i] = Math.max(0, tL[i] - dt * .8); tV[i * 3 + 1] -= dt * .7; for (let k = 0; k < 3; k++) tP[i * 3 + k] += tV[i * 3 + k] * dt; } comG.attributes.position.needsUpdate = comG.attributes.aL.needsUpdate = true; }
    if (!actif) return; veille += dt; if (veille > 1){ veille = 0; if (X.audio.on) musique(); if (X.danse.idle && t0){ t0 = 0; habille(1); } if (!X.danse.idle) t0 = 1; }
    if (uC.uO.value > 0 || attend > 0){ attend -= dt; if (attend <= 0) suite(); }
    for (let i = 0; i < NV; i++){ const o = vd[i]; o.y -= o.v * dt; if (o.y < .15){ o.y = 24; o.x = (Math.random() - .5) * 40; } const a = time * o.r + o.a; D0.position.set(o.x + Math.sin(a * .7) * 1.1, o.y, o.z + Math.cos(a * .5) * .7); D0.rotation.set(a * 1.3, a, a * .6); D0.scale.setScalar(o.s); D0.updateMatrix(); vol.setMatrixAt(i, D0.matrix); } if (NV) vol.instanceMatrix.needsUpdate = true;
    noeud.rotation.z = Math.sin(time * .7) * .012; pied.forEach((l, i) => { l.intensity = kk * (17 + Math.sin(time * 2.1 + i * 2) * 1.5); });
    if (!spectacle && ++images > 60 && !document.hidden){ lent = lent * .97 + dt * .03; if (images > 200 && lent > .031 && pr > 1){ pr = Math.max(1, pr * .8); lent = .02; images = 60; U.uPR.value = X.snowU.uPR.value = pr; renderer.setPixelRatio(pr); X.composer.setPixelRatio(pr); } }   // téléphone un peu juste : on allège
    const inf = X.info(); prochain -= dt; if (!spectacle && prochain < 0 && !REDUCED){ prochain = inf.n === 0 ? 1.4 + Math.random() * 2.2 : 13 + Math.random() * 12; for (let i = 0; i < (inf.n === 0 ? 1 : 2); i++) gsap.delayedCall(i * .5, () => tire(auHasard())); }
  }
  const bouquet = (cxp, cyp) => { const v = V(cxp / innerWidth * 2 - 1, 1 - cyp / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize(); if (v.y < .02) return false; const p = camera.position.clone().addScaledVector(v, (-34 - camera.position.z) / v.z); tire(p, 7); return true; };
  return { get actif(){ return actif; }, leger(){ phare.visible = false; }, get spectacle(){ return spectacle; }, allume, ouvreLeCiel, eteint, maj, transforme, tick, bouquet, cadre: () => { if (actif) cadre(); }, silence, dbg: { uC, uV, uR, uB, montre, figures, habille, deco, noeud, place, S, tire } };
}
