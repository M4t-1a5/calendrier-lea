/* =====================================================================
   CASE 24 — « Le ticket d'or » : un petit spectacle 3D.
   Rideau de velours → cadeau à ouvrir → ticket à gratter → les paillettes
   dessinent nous deux puis la maison → elle choisit son jour, sa soirée,
   et si elle reste dormir → le ticket est imprimé, scellé, et sa réponse part.
   Module chargé seulement à l'ouverture de la case (index.html → showInvitation).
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DISP = '"Cormorant Garamond", Georgia, serif';
export const dateDe = (iso) => { const [a, m, j] = iso.split('-').map(Number), d = new Date(a, m - 1, j); return { nom: JOURS[d.getDay()], n: j, mois: MOIS[m - 1], long: `${JOURS[d.getDay()]} ${j === 1 ? '1er' : j} ${MOIS[m - 1]}` }; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;

/* ---------------- Dessins (servent aux cartes ET aux paillettes), boîte 200 × 200 ---------------- */
const coeur = (x, cx, cy, s) => { x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .85, cy - s * 1.15, cx, cy - s * .35); x.bezierCurveTo(cx + s * .85, cy - s * 1.15, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); };
const DESSIN = {
  coeur(x){ x.beginPath(); coeur(x, 100, 100, 78); x.stroke(); x.save(); x.globalAlpha *= .5; x.beginPath(); coeur(x, 100, 100, 56); x.fill(); x.restore(); },
  maison(x){
    x.beginPath(); x.moveTo(14, 98); x.lineTo(100, 24); x.lineTo(186, 98); x.stroke();
    x.beginPath(); x.moveTo(36, 84); x.lineTo(36, 182); x.lineTo(164, 182); x.lineTo(164, 84); x.stroke();
    x.beginPath(); x.moveTo(136, 52); x.lineTo(136, 26); x.lineTo(154, 26); x.lineTo(154, 68); x.stroke();
    x.beginPath(); x.moveTo(84, 182); x.lineTo(84, 136); x.quadraticCurveTo(100, 118, 116, 136); x.lineTo(116, 182); x.stroke();
    for (const a of [50, 128]){ x.fillRect(a, 104, 22, 24); } x.beginPath(); coeur(x, 100, 82, 13); x.fill();
    x.beginPath(); x.moveTo(145, 18); x.bezierCurveTo(136, 8, 158, 4, 148, -8); x.stroke();
  },
  marmite(x){
    x.beginPath(); x.moveTo(38, 100); x.lineTo(44, 160); x.quadraticCurveTo(46, 176, 62, 176); x.lineTo(138, 176); x.quadraticCurveTo(154, 176, 156, 160); x.lineTo(162, 100); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(28, 100); x.lineTo(172, 100); x.stroke(); x.beginPath(); x.moveTo(40, 116); x.lineTo(20, 116); x.moveTo(160, 116); x.lineTo(180, 116); x.stroke();
    x.beginPath(); x.moveTo(52, 92); x.quadraticCurveTo(100, 62, 148, 92); x.stroke(); x.beginPath(); x.arc(100, 68, 7, 0, 7); x.fill();
    x.beginPath(); coeur(x, 100, 138, 20); x.fill(); for (const a of [70, 130]){ x.beginPath(); x.moveTo(a, 56); x.bezierCurveTo(a - 14, 42, a + 14, 34, a, 18); x.stroke(); }
  },
  film(x){
    x.beginPath(); x.roundRect(26, 84, 148, 94, 10); x.stroke(); x.save(); x.translate(28, 78); x.rotate(-.2); x.beginPath(); x.rect(0, -22, 150, 22); x.stroke();
    for (let i = 0; i < 4; i++){ x.beginPath(); x.moveTo(12 + i * 38, 0); x.lineTo(28 + i * 38, -22); x.lineTo(44 + i * 38, -22); x.lineTo(28 + i * 38, 0); x.fill(); } x.restore();
    x.beginPath(); coeur(x, 100, 130, 26); x.fill();
  },
  verres(x){
    for (const s of [-1, 1]){ x.save(); x.translate(100 + s * 42, 100); x.rotate(s * .2); x.beginPath(); x.moveTo(-24, -58); x.quadraticCurveTo(-26, 4, 0, 6); x.quadraticCurveTo(26, 4, 24, -58); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(-23, -28); x.quadraticCurveTo(-22, 1, 0, 2); x.quadraticCurveTo(22, 1, 23, -28); x.fill(); x.beginPath(); x.moveTo(0, 6); x.lineTo(0, 62); x.moveTo(-20, 64); x.lineTo(20, 64); x.stroke(); x.restore(); }
    for (const [a, b, c, d] of [[100, 30, 100, 8], [84, 34, 72, 14], [116, 34, 128, 14]]){ x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  },
  surprise(x){
    x.beginPath(); x.rect(36, 96, 128, 84); x.stroke(); x.beginPath(); x.rect(26, 70, 148, 26); x.stroke(); x.fillRect(91, 70, 18, 110);
    for (const s of [-1, 1]){ x.beginPath(); x.moveTo(100, 68); x.bezierCurveTo(100 + s * 14, 22, 100 + s * 66, 26, 100 + s * 52, 54); x.bezierCurveTo(100 + s * 44, 68, 100 + s * 20, 68, 100, 68); x.stroke(); }
  },
  lune(x){
    x.beginPath(); x.arc(92, 104, 72, .62, 5.05); x.bezierCurveTo(78, 62, 92, 150, 151, 146); x.closePath(); x.stroke(); x.save(); x.globalAlpha *= .45; x.fill(); x.restore();
    for (const [a, b, r] of [[142, 58, 15], [172, 96, 9], [128, 98, 7]]){ x.beginPath(); for (let i = 0; i < 10; i++){ const t = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); x.fill(); }
  },
  voiture(x){
    x.beginPath(); x.moveTo(14, 138); x.lineTo(18, 108); x.quadraticCurveTo(22, 100, 46, 96); x.lineTo(68, 66); x.quadraticCurveTo(74, 60, 84, 60); x.lineTo(126, 60); x.quadraticCurveTo(136, 60, 142, 68); x.lineTo(158, 96); x.quadraticCurveTo(184, 100, 186, 114); x.lineTo(186, 138); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(62, 94); x.lineTo(80, 72); x.lineTo(98, 72); x.lineTo(98, 94); x.closePath(); x.moveTo(106, 94); x.lineTo(106, 72); x.lineTo(126, 72); x.lineTo(142, 94); x.closePath(); x.fill();
    for (const a of [54, 146]){ x.beginPath(); x.arc(a, 140, 19, 0, 7); x.stroke(); x.beginPath(); x.arc(a, 140, 7, 0, 7); x.fill(); }
    x.beginPath(); coeur(x, 100, 30, 13); x.fill(); x.beginPath(); x.moveTo(190, 118); x.lineTo(200, 114); x.moveTo(190, 126); x.lineTo(200, 128); x.stroke();
  },
};

/* ---------------- Matières « imprimées » : la même mise en page dessinée en couleur et en relief métal ---------------- */
const ENCRES = {                // [couleur, rugosité, métal]
  or: ['#f2c268', .28, 1], orClair: ['#fff0c8', .3, .8], orFonce: ['#b67d2c', .42, 1], creme: ['#ecdcbc', .8, 0], bordeaux: ['#5c0f1f', .55, .1], nuit: ['#3a0913', .5, .15], rose: ['#c9545c', .5, .1],
};
function planche(w, h, dessin){
  const tex = (mode) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const e = (n) => mode ? `rgb(0,${Math.round(ENCRES[n][1] * 255)},${Math.round(ENCRES[n][2] * 255)})` : ENCRES[n][0];
    x.encre = (n) => { x.fillStyle = x.strokeStyle = e(n); }; x.couleur = !mode; dessin(x, w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!mode) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return { map: tex(0), orm: tex(1) };
}
function guilloche(x, cx, cy, R, n, k, lw){ x.lineWidth = lw; for (let j = 0; j < 3; j++){ x.beginPath(); for (let i = 0; i <= 1400; i++){ const t = i / 1400 * Math.PI * 2, r = R * (.72 + .28 * Math.cos(n * t + j * 2.09) * Math.cos(k * t)); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * r, cy + Math.sin(t) * r); } x.stroke(); } }
function texteAjuste(x, t, cx, y, max, style, taille){ let s = taille; x.textAlign = 'center'; do { x.font = `${style} ${s}px ${DISP}`; s -= 2; } while (x.measureText(t).width > max && s > 18); x.fillText(t, cx, y); return s; }
function chiffre(x, t, cx, cy, taille){ x.font = `700 ${taille}px ${DISP}`; x.textAlign = 'center'; const m = x.measureText(t); x.fillText(t, cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
function espace(x, t, cx, y, font, ls){ x.font = font; x.textAlign = 'left'; const L = [...t]; let w = L.reduce((a, c) => a + x.measureText(c).width + ls, -ls), p = cx - w / 2; for (const c of L){ x.fillText(c, p, y); p += x.measureText(c).width + ls; } }

export async function ouvre(o){
  const { gsap, el, REDUCED, MOBILE, TEST, cfg, lire, ecrire, envoyer, track, onFerme, qualite } = o;
  const q = (s) => el.querySelector(s), ui = { h: q('.f24-h'), p: q('.f24-p'), b: q('.f24-go'), b2: q('.f24-alt'), pre: q('.f24-pre'), sui: q('.f24-sui'), mot: q('.f24-mot'), etat: q('.f24-etat'), flash: q('.f24-flash'), bas: q('.f24-bas'), pas: q('.f24-pas') };
  const cv = q('canvas');
  await Promise.all([`700 60px ${DISP}`, `italic 700 60px ${DISP}`, `italic 600 60px ${DISP}`, '800 30px Inter'].map(f => document.fonts.load(f, 'Léa 24 é').catch(() => {})));

  /* ---------------- Son ---------------- */
  const S = { ctx: null, buf: {}, bed: null, on: true, boucle: null };
  const lits = { attente: new Audio(cfg.sons + 'attente.mp3'), theme: new Audio(cfg.sons + 'theme.mp3') };
  Object.values(lits).forEach(a => { a.loop = true; a.volume = 0; a.preload = 'auto'; });
  function sonDebloque(){
    try { S.ctx = S.ctx || o.audioCtx || new (window.AudioContext || window.webkitAudioContext)(); S.ctx.resume?.(); } catch(e) {}
    if (S.ctx && !S.charge){ S.charge = true; for (const n of ['montee', 'eclat', 'paillettes', 'gratte', 'sceau', 'final', 'tic']) fetch(cfg.sons + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((k, x) => S.ctx.decodeAudioData(b, k, x))).then(b => { S.buf[n] = b; }).catch(() => {}); }
    const t = lits.theme; t.muted = true; t.play().then(() => { if (S.bed !== t){ t.pause(); t.currentTime = 0; } t.muted = false; }).catch(() => { t.muted = false; });
  }
  function lit(nom, vol = .8, d = 1.6){
    const n = lits[nom] || null; if (S.bed && S.bed !== n){ const v = S.bed; gsap.to(v, { volume: 0, duration: d, onComplete: () => { if (S.bed !== v) v.pause(); } }); }
    S.bed = n; if (n){ n.play().catch(() => {}); gsap.killTweensOf(n); gsap.to(n, { volume: vol, duration: d }); }
  }
  function joue(n, v = 1, boucle = false, rate = 1){
    const b = S.buf[n]; if (!b || !S.ctx) return null; const s = S.ctx.createBufferSource(), g = S.ctx.createGain(); s.buffer = b; s.loop = boucle; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(S.ctx.destination); s.start(); return { s, g, stop(d = .08){ try { g.gain.setTargetAtTime(0, S.ctx.currentTime, d); s.stop(S.ctx.currentTime + d * 6); } catch(e) {} } };
  }

  /* ---------------- Rendu ---------------- */
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !MOBILE, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, qualite || (MOBILE ? 1.8 : 2));
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#0c0207'); sc.fog = new THREE.Fog('#0c0207', 16, 34);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 80); const vise = new THREE.Vector3(0, 0, 0), dolly = { z: 0, y: 0, x: 0 };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: MOBILE ? 2 : 4 });
  const comp = new EffectComposer(R, rt), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .62, .7, .86);
  // un pixel invalide (NaN ou infini) serait étalé par le halo en un gros bloc noir : on le neutralise avant
  const propre = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vU; bool ko(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; } float ok(float x){ return ko(x) ? 0. : clamp(x, 0., 40.); } void main(){ vec4 c = texture2D(tDiffuse, vU); gl_FragColor = vec4(ok(c.r), ok(c.g), ok(c.b), 1.); }' }));
  comp.addPass(new RenderPass(sc, cam)); comp.addPass(propre); comp.addPass(bloom); comp.addPass(new OutputPass());
  // reflets : un petit studio photo de panneaux lumineux
  { const st = new THREE.Scene(); st.background = new THREE.Color('#12060a'); const pan = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    pan('#fff0d0', 9, 5, 2, 0, 7, 3); pan('#ffd9a0', 7, 1.2, 8, -7, 1, 3); pan('#ffe9cf', 6, 1, 8, 7, 1, 2); pan('#ff6f61', 3, 6, 1.4, 0, -6, 4); pan('#fff', 5, 3, .6, 3, 3, 7); pan('#ffc27a', 4, .6, 5, -3, 0, 8); pan('#7a1830', 1.6, 14, 8, 0, 0, -9);
    { const k = document.createElement('canvas'); k.width = 8; k.height = 128; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); [['0', '#fff3da'], ['.3', '#c9a77c'], ['.5', '#8d6f52'], ['.72', '#5f4636'], ['1', '#a98864']].forEach(([a, c]) => g.addColorStop(+a, c)); x.fillStyle = g; x.fillRect(0, 0, 8, 128); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 15), new THREE.MeshBasicMaterial({ map: t, side: 2, color: new THREE.Color(1.75, 1.6, 1.4) })); m.position.set(0, 0, 9.5); m.lookAt(0, 0, 0); st.add(m); }
    const pm = new THREE.PMREMGenerator(R); sc.environment = pm.fromScene(st, .025).texture; pm.dispose(); }
  const spot = new THREE.SpotLight('#ffe2b4', 420, 40, .42, .7, 1.7); spot.position.set(0, 11, 9); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0004; spot.shadow.radius = 5; sc.add(spot, spot.target); spot.target.position.set(0, -1.5, 0);
  sc.add(new THREE.HemisphereLight('#ffd9b8', '#2a0610', .35)); const feu = new THREE.PointLight('#ffbf66', 0, 14, 1.8); feu.position.set(0, -.4, .4); sc.add(feu);

  const vue = { w: 1, h: 1, W: 5, H: 9, port: true, z: 14, sol: -3 };   // dimensions visibles au plan z = 0
  /* ---------------- Décor : scène, faisceaux, rideau ---------------- */
  const sol = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshPhysicalMaterial({ color: '#2b0911', roughness: .34, metalness: .25, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: .5 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sc.add(sol);
  const faisceaux = new THREE.Group(); sc.add(faisceaux);
  const fMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uI: { value: .0 }, uC: { value: new THREE.Color('#ffd08a') } },
    vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float uI; uniform vec3 uC; varying vec2 vU; varying vec3 vN, vV; void main(){ float y = clamp(vU.y, 0., 1.); float r = pow(clamp(abs(dot(vN, vV)), 0., 1.), 2.2); float a = r * pow(y, 1.6) * smoothstep(1., .9, vU.y); gl_FragColor = vec4(uC * a * uI, 1.); }' });
  for (const [x, r] of [[-5, .34], [0, 0], [5, -.34]]){ const c = new THREE.Mesh(new THREE.ConeGeometry(2.5, 18, 48, 1, true), fMat); c.position.set(x * .9, 3.4, -4.5); c.rotation.z = r; c.userData.r = r; faisceaux.add(c); }
  const uR = { uT: { value: 0 }, uO: { value: 0 }, uW: { value: 6 }, uH: { value: 14 }, uL: { value: 1 } };
  const velours = (s) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uR, uS: { value: s } },
    vertexShader: `uniform float uT, uO, uW, uH, uS; varying vec3 vP, vN; varying vec2 vU;
      void main(){ float f = uv.x, o = clamp(uO + (uv.y - .55) * .5 * sin(3.1416 * uO), 0., 1.); float k = mix(1., .13, o); float x = (1. - (1. - f) * k) * uW; float am = mix(.2, .34, o), ph = f * 46.;
        float bas = 1. - uv.y; float z = am * sin(ph) + am * .4 * sin(ph * .43 + 2.) + .09 * bas * sin(uT * .8 + f * 7.) + .5 * bas * sin(3.1416 * o) * sin(f * 9. + uO * 7.);
        float dz = (am * 46. * cos(ph) + am * .4 * 19.8 * cos(ph * .43 + 2.)) / (uW * k); vN = normalize(vec3(-dz * uS, .05, 1.)); vec3 p = vec3(uS * x, (uv.y - .5) * uH + .1 * abs(sin(ph * .5)) * bas, z); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uL; varying vec3 vP, vN; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      void main(){ vec3 N = normalize(vN); if (!gl_FrontFacing) N.x = N.x; vec3 V = normalize(cameraPosition - vP), L = normalize(vec3(0., 7., 11.) - vP); float d = max(dot(N, L), 0.), rim = pow(clamp(1. - dot(N, V), 0., 1.), 2.4);
        float s = exp(-dot(vP.xy * vec2(.75, .5), vP.xy * vec2(.75, .5)) * .055); vec3 c = vec3(.42, .008, .035) * (d * d * 1.25 + .05) + vec3(.95, .10, .14) * rim * .30; c *= .9 + .2 * h(floor(gl_FragCoord.xy * .7));
        float or = (1. - smoothstep(.040, .046, vU.y)) + step(vU.x, .006); vec3 g = vec3(1., .62, .2) * (d * 1.1 + .1) * (.75 + .5 * abs(sin(vU.x * 900.))); c = mix(c, g, clamp(or, 0., 1.)); gl_FragColor = vec4(c * (.16 + 1.5 * s) * uL, 1.); }` });
  const rideau = new THREE.Group(); for (const s of [-1, 1]){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 260, 24), velours(s)); m.frustumCulled = false; rideau.add(m); } rideau.position.z = 2.6; sc.add(rideau);

  /* ---------------- Le cadeau ---------------- */
  const OR = new THREE.MeshPhysicalMaterial({ color: '#f0bd62', metalness: 1, roughness: .24, clearcoat: .4, side: THREE.DoubleSide }), SATIN = new THREE.MeshPhysicalMaterial({ color: '#f3bd5c', metalness: .8, roughness: .3, emissive: '#5a3508', emissiveIntensity: .55, side: THREE.DoubleSide });
  const motif = planche(512, 512, (x, w, h) => { x.fillStyle = x.couleur ? '#8e0f22' : 'rgb(0,95,20)'; x.fillRect(0, 0, w, h); x.encre('or'); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++){ const a = (i + (j % 2 ? .5 : 0)) * 102.4 + 25, b = j * 102.4 + 51; x.beginPath(); for (let k = 0; k < 8; k++){ const t = k * Math.PI / 4, r = k % 2 ? 3 : 13; x[k ? 'lineTo' : 'moveTo'](a + Math.cos(t) * r, b + Math.sin(t) * r); } x.fill(); } });
  const LAQUE = new THREE.MeshPhysicalMaterial({ map: motif.map, roughnessMap: motif.orm, metalnessMap: motif.orm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .12 });
  const boite = new THREE.Group(), couv = new THREE.Group(), corps = new THREE.Group(); boite.add(corps, couv); sc.add(boite);
  const M = (g, m, p, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
  M(new RoundedBoxGeometry(2.3, 1.7, 2.3, 4, .06), LAQUE, corps, 0, .85); M(new RoundedBoxGeometry(2.52, .5, 2.52, 4, .06), LAQUE, couv, 0, .25);
  M(new THREE.BoxGeometry(.36, 1.72, 2.34), SATIN, corps, 0, .85); M(new THREE.BoxGeometry(2.34, 1.72, .36), SATIN, corps, 0, .85); M(new RoundedBoxGeometry(.38, .53, 2.56, 2, .03), SATIN, couv, 0, .25); M(new RoundedBoxGeometry(2.56, .53, .38, 2, .03), SATIN, couv, 0, .25);
  function ruban(pts, larg, n = 60){ const c = new THREE.CatmullRomCurve3(pts), P = [], I = [], U = []; for (let i = 0; i <= n; i++){ const p = c.getPoint(i / n), w = larg * (.35 + .65 * Math.sin(Math.PI * clamp(i / n * .94 + .03))); for (const s of [-1, 1]){ P.push(p.x, p.y, p.z + s * w / 2); U.push(i / n, s); } if (i < n){ const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z), noeud = new THREE.Group(); noeud.position.y = .52; couv.add(noeud);
  const bGrande = ruban([V3(0, 0), V3(.35, .42), V3(.85, .62), V3(1.12, .38), V3(.8, .08), V3(.3, .02), V3(0, 0)], .46), bPetite = ruban([V3(0, .04), V3(.16, .5), V3(.44, .84), V3(.68, .7), V3(.46, .3), V3(0, .04)], .36);
  for (const [a, k, w] of [[0, 1, .0], [Math.PI, 1, 0], [.62, .92, .1], [Math.PI - .62, .92, .1], [-.62, .9, .1], [Math.PI + .62, .9, .1]]){ const m = M(bGrande, SATIN, noeud); m.rotation.set(0, a, w); m.scale.setScalar(k); }
  for (const a of [.32, Math.PI - .32, -.95, Math.PI + .95]){ const k = M(bPetite, SATIN, noeud); k.rotation.y = a; } { const kn = M(new THREE.SphereGeometry(.17, 24, 16), SATIN, noeud, 0, .15); kn.scale.set(1.15, .85, 1.1); }

  couv.position.y = 1.52; const lueur = new THREE.Mesh(new THREE.BoxGeometry(2.36, .16, 2.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), toneMapped: false })); lueur.position.y = 1.6; boite.add(lueur);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(2.4, .9, 9, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { uI: { value: 0 } }, vertexShader: fMat.vertexShader, fragmentShader: 'uniform float uI; varying vec2 vU; varying vec3 vN, vV; void main(){ float a = pow(clamp(abs(dot(vN, vV)), 0., 1.), 1.6) * pow(clamp(1. - vU.y, 0., 1.), 1.7); gl_FragColor = vec4(vec3(1., .72, .3) * a * uI, 1.); }' })); jet.position.y = 6.1; boite.add(jet);
  const onde = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sc.add(onde);

  /* ---------------- Le ticket d'or ---------------- */
  const TW = 3.3, TH = 5.2, PX = 310, tic = new THREE.Group(), pivot = new THREE.Group(); tic.add(pivot); sc.add(tic); tic.visible = false;
  const zone = { x: 0, y: .12, w: 2.62, h: 1.98 };    // partie à gratter, en unités du ticket
  function fondTicket(x, w, h){
    x.encre('or'); x.fillRect(0, 0, w, h); x.encre('orFonce'); x.globalAlpha = .55; guilloche(x, w / 2, h * .5, w * .86, 24, 5, 1.6); guilloche(x, w / 2, h * .5, w * .55, 18, 7, 1.4); x.globalAlpha = 1;
    x.encre('bordeaux'); x.lineWidth = 5; x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 26); x.stroke(); x.lineWidth = 2; x.beginPath(); x.roundRect(48, 48, w - 96, h - 96, 18); x.stroke();
    for (const [a, b] of [[78, 78], [w - 78, 78], [78, h - 78], [w - 78, h - 78]]){ x.beginPath(); coeur(x, a, b, 13); x.fill(); }
  }
  const pan = (x, w, h) => { const a = w / 2 + (zone.x - zone.w / 2) * PX, b = h / 2 - (zone.y + zone.h / 2) * PX; x.encre('creme'); x.beginPath(); x.roundRect(a, b, zone.w * PX, zone.h * PX, 20); x.fill(); x.encre('bordeaux'); x.lineWidth = 4; x.stroke(); return [a, b, zone.w * PX, zone.h * PX]; };
  function dessineTicket(choix){
    return planche(Math.round(TW * PX), Math.round(TH * PX), (x, w, h) => {
      fondTicket(x, w, h); x.encre('nuit'); espace(x, 'TICKET D’OR', w / 2, 158, `700 46px ${DISP}`, 11); texteAjuste(x, cfg.prenom, w / 2, 372, w * .7, 'italic 700', 232);
      if (!choix){
        const [, b, , H] = pan(x, w, h); x.encre('bordeaux'); espace(x, 'BON POUR', w / 2, b + 108, `700 40px ${DISP}`, 9); texteAjuste(x, cfg.lot[0], w / 2, b + 268, zone.w * PX * .86, 'italic 700', 138); texteAjuste(x, cfg.lot[1], w / 2, b + 420, zone.w * PX * .86, 'italic 700', 160); x.encre('rose'); x.beginPath(); coeur(x, w / 2, b + H - 92, 26); x.fill();
        x.encre('nuit'); x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(60, h - 372); x.lineTo(w - 60, h - 372); x.stroke(); x.setLineDash([]); cfg.validite.forEach((t, i) => texteAjuste(x, t, w / 2, h - 268 + i * 72, w * .78, 'italic 700', 62)); espace(x, 'N° 24 / 24', w / 2, h - 112, `700 32px ${DISP}`, 6);
      } else {
        x.encre('creme'); x.beginPath(); x.roundRect(82, 440, w - 164, h - 440 - 100, 22); x.fill(); x.encre('bordeaux'); x.lineWidth = 4; x.stroke();
        espace(x, choix.libre ? 'UN AUTRE SOIR' : 'JE T’ATTENDS', w / 2, 528, `700 40px ${DISP}`, 8);
        if (choix.libre){ texteAjuste(x, 'Ce ticket n’a pas', w / 2, 730, w * .72, 'italic 700', 104); texteAjuste(x, 'de date limite', w / 2, 846, w * .72, 'italic 700', 104); x.encre('rose'); x.beginPath(); coeur(x, w / 2, 1080, 92); x.fill(); return; }
        const d = dateDe(choix.jour); texteAjuste(x, d.nom, w / 2, 662, w * .74, 'italic 700', 164); x.encre('rose'); chiffre(x, String(d.n), w / 2, 838, 290); x.encre('bordeaux'); texteAjuste(x, d.mois, w / 2, 1060, w * .7, 'italic 700', 116);
        x.lineWidth = 3; x.beginPath(); x.moveTo(170, 1112); x.lineTo(w - 170, 1112); x.stroke(); const s = cfg.soirees.find(k => k.id === choix.soiree), n = cfg.nuits.find(k => k.id === choix.nuit);
        texteAjuste(x, s.titre, w / 2, 1212, w * .74, '700', 88); x.encre('rose'); texteAjuste(x, n.ticket, w / 2, 1312, w * .74, 'italic 700', 82); x.encre('bordeaux'); espace(x, 'CHEZ MOI', w / 2, 1424, `700 40px ${DISP}`, 10);
      }
    });
  }
  const forme2 = new THREE.Shape(); { const w = TW / 2, h = TH / 2, r = .17, n = .15; const s = forme2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w, -h, r, Math.PI, Math.PI / 2, true); const yN = -h + 1.2; s.lineTo(w, yN - n); s.absarc(w, yN, n, -Math.PI / 2, Math.PI / 2, true); s.lineTo(w, h - r); s.absarc(w, h, r, -Math.PI / 2, Math.PI, true); s.lineTo(-w + r, h); s.absarc(-w, h, r, 0, -Math.PI / 2, true); s.lineTo(-w, yN + n); s.absarc(-w, yN, n, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-w, -h + r); s.absarc(-w, -h, r, Math.PI / 2, 0, true); }
  const uvTicket = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / TW + .5, p.getY(i) / TH + .5); return g; };
  const T0 = dessineTicket(null), matT = new THREE.MeshPhysicalMaterial({ map: T0.map, roughnessMap: T0.orm, metalnessMap: T0.orm, roughness: 1, metalness: 1, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: 1.15 });
  const dos = planche(512, 806, (x, w, h) => { x.encre('or'); x.fillRect(0, 0, w, h); x.encre('orFonce'); guilloche(x, w / 2, h / 2, w * .8, 24, 5, 1.6); guilloche(x, w / 2, h / 2, w * .46, 16, 9, 1.4); x.encre('bordeaux'); x.beginPath(); coeur(x, w / 2, h / 2, 70); x.fill(); });
  const gT = uvTicket(new THREE.ShapeGeometry(forme2, 24)), face = M(gT, matT, pivot, 0, 0, .031), arr = M(gT, new THREE.MeshPhysicalMaterial({ map: dos.map, roughnessMap: dos.orm, metalnessMap: dos.orm, roughness: 1, metalness: 1 }), pivot, 0, 0, -.031); arr.rotation.y = Math.PI; M(new THREE.ExtrudeGeometry(forme2, { depth: .06, bevelEnabled: false, curveSegments: 24 }), OR, pivot, 0, 0, -.03);
  // pellicule argentée à gratter
  const mq = document.createElement('canvas'); mq.width = 640; mq.height = 484; const mx = mq.getContext('2d', { willReadFrequently: true }); mx.fillStyle = '#fff'; mx.fillRect(0, 0, 640, 484); const mTex = new THREE.CanvasTexture(mq);
  const arg = document.createElement('canvas'); arg.width = 1040; arg.height = 786; { const x = arg.getContext('2d'); const g = x.createLinearGradient(0, 0, 1040, 786); ['#b9b2b6', '#efe9ea', '#a89fa5', '#f6f1f0', '#b3aab0'].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; x.fillRect(0, 0, 1040, 786); for (let i = 0; i < 16000; i++){ x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.55)' : 'rgba(80,60,72,.28)'; x.fillRect(Math.random() * 1040, Math.random() * 786, 2.4, 2.4); }
    x.fillStyle = 'rgba(120,96,108,.34)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++){ x.beginPath(); coeur(x, i * 150 + (j % 2 ? 75 : 0), j * 128 + 20, 17); x.fill(); } x.fillStyle = '#5c0f1f'; texteAjuste(x, 'Gratte ici', 520, 440, 900, 'italic 700', 190); }
  const argT = new THREE.CanvasTexture(arg); argT.colorSpace = THREE.SRGBColorSpace; argT.anisotropy = 8;
  const pelli = new THREE.Mesh(new THREE.PlaneGeometry(zone.w, zone.h), new THREE.MeshPhysicalMaterial({ map: argT, alphaMap: mTex, transparent: true, metalness: .75, roughness: .42, envMapIntensity: .9 })); pelli.position.set(zone.x, zone.y, .042); pivot.add(pelli);
  // sceau de cire
  const sceau = new THREE.Group(); { const cire = new THREE.MeshPhysicalMaterial({ color: '#a3122a', roughness: .36, clearcoat: .8, clearcoatRoughness: .28 }); const s = new THREE.Shape(); for (let i = 0; i <= 90; i++){ const t = i / 90 * Math.PI * 2, r = .58 + .035 * Math.sin(t * 5 + 1) + .03 * Math.sin(t * 9) + .02 * Math.sin(t * 3 + 2); s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } M(new THREE.ExtrudeGeometry(s, { depth: .05, bevelThickness: .05, bevelSize: .05, bevelSegments: 6, curveSegments: 40 }), cire, sceau); M(new THREE.TorusGeometry(.43, .035, 12, 64), cire, sceau, 0, 0, .1); const c = new THREE.Shape(); coeur({ moveTo: (a, b) => c.moveTo(a, -b), bezierCurveTo: (a, b, d, e, f, g) => c.bezierCurveTo(a, -b, d, -e, f, -g) }, 0, 0, .23); M(new THREE.ExtrudeGeometry(c, { depth: .03, bevelThickness: .03, bevelSize: .03, bevelSegments: 5, curveSegments: 24 }), cire, sceau, 0, .02, .09); } sceau.position.set(1.24, -2.26, .05); sceau.visible = false; pivot.add(sceau);

  /* ---------------- Paillettes : un seul nuage qui prend toutes les formes ---------------- */
  const N = REDUCED ? 5000 : MOBILE ? 17000 : 30000, K = Math.floor(N * .8), B = { x: 9, y: 8, z: 7 };
  const aA = new Float32Array(N * 3), aB = new Float32Array(N * 3), cA = new Float32Array(N * 3), cB = new Float32Array(N * 3), gr = new Float32Array(N * 4), sB = new Float32Array(N), sA = new Float32Array(N);
  const PAL = [[1, .66, .2], [1, .8, .42], [1, .9, .68], [1, .42, .34], [1, .97, .9]].map(c => c.map(v => v)); const ORF = [[1, .56, .13], [1, .66, .22], [1, .74, .34], [1, .5, .16], [1, .86, .6]]; const teinteF = () => ORF[Math.random() * 4.35 | 0]; const teinte = () => PAL[[0, 0, 0, 1, 1, 1, 2, 2, 3, 4][Math.random() * 10 | 0]];
  function nuage(i, P){ P[i * 3] = (Math.random() - .5) * 2 * B.x; P[i * 3 + 1] = (Math.random() - .5) * 2 * B.y; P[i * 3 + 2] = (Math.random() - .62) * 2 * B.z; }
  for (let i = 0; i < N; i++){ nuage(i, aA); aB.set(aA.subarray(i * 3, i * 3 + 3), i * 3); const t = teinte(), f = .55; for (let k = 0; k < 3; k++) cA[i * 3 + k] = cB[i * 3 + k] = t[k] * f; gr.set([Math.random(), Math.random(), Math.random(), i >= K ? 1 : 0], i * 4); sA[i] = sB[i] = .7; }
  const gP = new THREE.BufferGeometry(); const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); gP.setAttribute(n, b); return b; };
  const bA = at('position', aA, 3), bB = at('aB', aB, 3), dA = at('cA', cA, 3), dB = at('cB', cB, 3), eA = at('sA', sA, 1), eB = at('sB', sB, 1); at('gr', gr, 4);
  const uP = { uT: { value: 0 }, uP: { value: 1 }, uAA: { value: 1 }, uAB: { value: 1 }, uPx: { value: 1 }, uC: { value: new THREE.Vector3() }, uR: { value: 0 }, uSu: { value: 0 }, uSc: { value: new THREE.Vector3() }, uTour: { value: 1 }, uTw: { value: 1 }, uHy: { value: B.y }, uG: { value: 1 } };
  const VIT = '(.12 + .30 * gr.y)';
  const paill = new THREE.Points(gP, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uP,
    vertexShader: `attribute vec3 aB, cA, cB; attribute vec4 gr; attribute float sA, sB; uniform float uT, uP, uAA, uAB, uPx, uR, uSu, uTour, uTw, uHy, uG; uniform vec3 uC, uSc; varying vec3 vC; varying float vS;
      vec3 chute(vec3 p, float a){ if (a < .5) return p; p.y = mod(p.y - uT * ${VIT} + uHy, 2. * uHy) - uHy; p.x += .25 * sin(uT * .5 + gr.x * 40.); return p; }
      void main(){ float d = gr.w; float e = clamp(uP * 1.55 - gr.x * .55, 0., 1.); e = e * e * (3. - 2. * e); if (d > .5) e = 1.;
        vec3 A = chute(position, max(uAA, d)), Bb = chute(aB, max(uAB, d)); float fo = (1. - max(uAB, d)); vec3 r = Bb - uC; float cs = cos(uR * fo), sn = sin(uR * fo); r.xz = mat2(cs, sn, -sn, cs) * r.xz; Bb = uC + r;
        vec3 p = mix(A, Bb, e); float v = sin(3.1416 * e) * uTour; p += v * vec3(sin(gr.y * 60. + e * 7.), cos(gr.z * 60. + e * 6.), sin(gr.x * 50. + e * 5.)) * (.5 + 1.3 * gr.z);
        p += fo * e * .022 * vec3(sin(uT * 1.7 + gr.x * 90.), cos(uT * 1.3 + gr.y * 90.), sin(uT + gr.z * 90.));
        if (uSu > 0.){ vec3 s = p - uSc; float a = uSu * (2.5 + 5. * gr.x), k = 1. - clamp(uSu * (.5 + gr.y * .75), 0., .97); s.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * s.xz; p = uSc + s * k; }
        vec4 m = modelViewMatrix * vec4(p, 1.); float ec = pow(max(0., sin(uT * (1.2 + gr.z * 3.2) + gr.x * 80.)), 14.); float t = mix(1., .62 + 2.6 * ec, uTw);
        vC = mix(cA, cB, e) * t * uG * (1. + .9 * v); vS = ec; gl_PointSize = mix(sA, sB, e) * (.55 + .8 * gr.y) * (1. + ec * uTw * .9) * uPx / -m.z; gl_PointSize = min(gl_PointSize, uPx * .19); vC *= smoothstep(1.2, 4., -m.z); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); float c = smoothstep(1., .0, r); c = c * c * .55 + smoothstep(.42, .2, r); float x = max(0., 1. - abs(p.x) * 9.) * max(0., 1. - abs(p.y)) + max(0., 1. - abs(p.y) * 9.) * max(0., 1. - abs(p.x)); float a = c + x * vS * 1.4; if (a < .01) discard; gl_FragColor = vec4(vC * a, 1.); }` }));
  paill.frustumCulled = false; paill.renderOrder = 5; sc.add(paill);
  const ease = (u, x) => { let e = clamp(u * 1.55 - x * .55); return e * e * (3 - 2 * e); };
  function forme(F, { dur = 1.7, tour = 1, tw = 1, son = true } = {}){   // F : { pts, col, t, amb, c }
    gsap.killTweensOf(uP.uP); const u = uP.uP.value, T = uP.uT.value, ch = (P, i, a) => { if (!a) return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let y = (P[i * 3 + 1] - T * (.12 + .3 * gr[i * 4 + 1]) + B.y) % (2 * B.y); if (y < 0) y += 2 * B.y; return [P[i * 3] + .25 * Math.sin(T * .5 + gr[i * 4] * 40), y - B.y, P[i * 3 + 2]]; };
    for (let i = 0; i < K; i++){
      const e = ease(u, gr[i * 4]), a = ch(aA, i, uP.uAA.value), b = ch(aB, i, uP.uAB.value);
      for (let k = 0; k < 3; k++){ aA[i * 3 + k] = mix(a[k], b[k], e); cA[i * 3 + k] = mix(cA[i * 3 + k], cB[i * 3 + k], e); } sA[i] = mix(sA[i], sB[i], e);
      if (F.amb){ nuage(i, aB); const t = teinte(); for (let k = 0; k < 3; k++) cB[i * 3 + k] = t[k] * .55; sB[i] = .7; }
      else { const j = i % F.n; for (let k = 0; k < 3; k++){ aB[i * 3 + k] = F.pts[j * 3 + k]; cB[i * 3 + k] = F.col[j * 3 + k]; } sB[i] = F.t; }
    }
    [bA, bB, dA, dB, eA, eB].forEach(b => { b.needsUpdate = true; }); uP.uAA.value = 0; uP.uAB.value = F.amb ? 1 : 0; uP.uC.value.copy(F.c || V3(0, 0)); uP.uP.value = 0; uP.uTour.value = tour; gsap.to(uP.uTw, { value: tw, duration: dur });
    gsap.to(uP.uP, { value: 1, duration: REDUCED ? .4 : dur, ease: 'none' }); if (son) joue('paillettes', .55, false, .9 + Math.random() * .25);
  }
  const NEIGE = { amb: true };
  // points tirés d'un dessin 2D ; pal = couleurs, prof = épaisseur
  function depuis(dessin, w, h, taille, c, { couleur = null, prof = .16, t = .5, f = .9, garde = null } = {}){
    const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); dessin(x, w, h); const D = x.getImageData(0, 0, w, h).data, ok = []; 
    for (let y = 0; y < h; y++) for (let z = 0; z < w; z++){ const i = (y * w + z) * 4, a = D[i + 3] / 255; if (a < .1) continue; const p = garde ? garde(D[i] / 255, D[i + 1] / 255, D[i + 2] / 255, z / w, y / h) : a; ok.push([z, y, p, i]); }
    const tot = ok.reduce((s, v) => s + v[2], 0) || 1, pts = new Float32Array(K * 3), col = new Float32Array(K * 3), ech = taille / h, dens = clamp(Math.pow(tot * ech * ech / 3.2, .8) * (MOBILE ? .5 : .4), .05, .6); f *= dens; let ac = 0, j = 0; const pas = tot / K; let but = Math.random() * pas;
    for (const [z, y, p, i] of ok){ ac += p; while (ac > but && j < K){ pts[j * 3] = c.x + (z + Math.random() - w / 2) * ech; pts[j * 3 + 1] = c.y - (y + Math.random() - h / 2) * ech; pts[j * 3 + 2] = c.z + (Math.random() - .5) * prof; const q = couleur ? couleur(D[i] / 255, D[i + 1] / 255, D[i + 2] / 255) : ((k) => teinteF().map(v => v * f * k))(Math.random() < .13 ? 3.4 : .5 + Math.random() * .8); col.set(q, j * 3); j++; but += pas; } }
    const ord = [...Array(j).keys()]; for (let a = j - 1; a > 0; a--){ const b = Math.random() * (a + 1) | 0; [ord[a], ord[b]] = [ord[b], ord[a]]; } const P2 = new Float32Array(j * 3), C2 = new Float32Array(j * 3); ord.forEach((a, b) => { P2.set(pts.subarray(a * 3, a * 3 + 3), b * 3); C2.set(col.subarray(a * 3, a * 3 + 3), b * 3); });
    return { pts: P2, col: C2, n: j || 1, t, c: c.clone() };
  }
  const fDessin = (n, taille, c) => depuis((x) => { x.scale(1.5, 1.5); x.translate(12, 14); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 6.5; x.lineCap = x.lineJoin = 'round'; DESSIN[n](x); }, 330, 330, taille, c);
  const fTexte = (t, taille, c, largeur = 99) => { const m = document.createElement('canvas').getContext('2d'); m.font = `italic 700 200px ${DISP}`; const w = Math.ceil(m.measureText(t).width + 50); return depuis((x) => { x.font = `italic 700 200px ${DISP}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(t, w / 2, 190); }, w, 260, Math.min(taille, largeur * 260 / w), c, { t: .5, f: 1.35 }); };
  let photo = null; const photoOk = new Promise(k => { const i = new Image(); i.onload = () => { photo = i; k(); }; i.onerror = k; i.src = cfg.photo.src; });
  const fPhoto = (taille, c) => { const [a, b, w, h] = cfg.photo.cadre; return depuis((x, W, H) => x.drawImage(photo, a, b, w, h, 0, 0, W, H), 300, Math.round(300 * h / w), taille, c, { couleur: (r, g, b) => { const l = clamp(((r + g + b) / 3 - .1) / .62), k = (.10 + .62 * l * l) * (Math.random() < .06 ? 2.2 : 1); return [k * mix(1, r * 1.5, .3), k * mix(.6, g * 1.2, .35), k * mix(.24, b, .35)]; }, prof: .05, t: .46, garde: (r, g, b, u, v) => { const l = clamp(((r + g + b) / 3 - .16) / .42), d = Math.hypot((u - .5) * 1.02, (v - .5) * 1.02) * 2; return (.004 + l * l * (3 - 2 * l)) * clamp((1.06 - d) * 4.5); } }); };

  // la vraie photo, qui se révèle grain par grain derrière les paillettes puis se redissout
  const tirage = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: null }, uK: { value: 0 }, uC: { value: new THREE.Vector4(0, 0, 1, 1) }, uR: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uM; uniform float uK, uR; uniform vec4 uC; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 c = texture2D(uM, uC.xy + vU * uC.zw).rgb; float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(1.15, .78, .42) * (l * 1.02 + .015), mix(.42, .8, smoothstep(.45, .9, l))); vec2 g = vU * vec2(uR, 1.); float b = n(g * 7.) * .55 + n(g * 26.) * .25 + h(floor(g * 260.)) * .2; float k = uK * 1.25; float a = smoothstep(b, b + .12, k); vec3 lis = vec3(2.6, 1.6, .6) * a * (1. - smoothstep(b + .12, b + .3, k));
        vec2 q = (vU - .5) * vec2(uR, 1.); vec2 e = abs(q) - vec2(uR, 1.) * .5 + .16; float d = length(max(e, 0.)) - .16; a *= smoothstep(0., -.10, d); gl_FragColor = vec4(c * .98 + lis, a); }` })); tirage.visible = false; tirage.renderOrder = 4; sc.add(tirage);
  photoOk.then(() => { if (!photo) return; const t = new THREE.Texture(photo), [a, b, w, h] = cfg.photo.cadre; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const u = tirage.material.uniforms; u.uM.value = t; u.uC.value.set(a / photo.width, 1 - (b + h) / photo.height, w / photo.width, h / photo.height); u.uR.value = w / h; });

  /* ---------------- Copeaux métalliques (grattage, explosion) ---------------- */
  const NC = MOBILE ? 420 : 700, cop = new THREE.InstancedMesh(new THREE.PlaneGeometry(.085, .06), new THREE.MeshStandardMaterial({ metalness: 1, roughness: .22, side: 2, envMapIntensity: 1.6 }), NC); cop.frustumCulled = false; cop.count = NC; sc.add(cop);
  const cp = Array.from({ length: NC }, () => ({ p: V3(0, -99, 0), v: V3(0, 0, 0), r: new THREE.Euler(), w: V3(0, 0, 0), vie: 0, s: 1 })); let ic = 0; const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc3 = V3(1, 1, 1), ct = new THREE.Color();
  function lance(n, pos, vit, haut, coul, etal = .1, vie = 3){ for (let i = 0; i < n; i++){ const c = cp[ic]; c.p.set(pos.x + (Math.random() - .5) * etal, pos.y + (Math.random() - .5) * etal, pos.z + Math.random() * .08); const a = Math.random() * 6.28, z = Math.random() * 2 - .6; c.v.set(Math.cos(a) * vit * Math.random(), haut * (.35 + Math.random() * .8) + Math.sin(a) * vit * .5, z * vit * .6); c.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); c.vie = vie * (.6 + Math.random() * .6); c.s = .5 + Math.random() * .9; cop.setColorAt(ic, ct.set(coul[Math.random() * coul.length | 0])); ic = (ic + 1) % NC; } if (cop.instanceColor) cop.instanceColor.needsUpdate = true; }
  lance(NC, V3(0, -99, 0), 0, 0, ['#f0bd62']); cp.forEach(c => { c.vie = 0; });
  function copeaux(dt){ let i = 0; for (const c of cp){ if (c.vie > 0){ c.vie -= dt; c.v.y -= 4.6 * dt; c.v.multiplyScalar(Math.exp(-dt * 1.1)); c.v.x += Math.sin(c.r.x * 2) * dt * .9; c.p.addScaledVector(c.v, dt); c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt; } const s = c.vie > 0 ? c.s * Math.min(1, c.vie * 2) : 0; mt.compose(c.p, qt.setFromEuler(c.r), sc3.set(s, s, s)); cop.setMatrixAt(i++, mt); } cop.instanceMatrix.needsUpdate = true; }
  const ORS = ['#f6c667', '#ffe09a', '#fff1cf', '#e2525c', '#f6c667'];

  /* ---------------- Cartes à choisir ---------------- */
  const CW = 2.1, CH = 2.95, manege = new THREE.Group(); sc.add(manege); const car = { l: [], i: 0, x: 0, v: 0, drag: null, on: false, ent: 0, cb: null };
  const gC = (() => { const s = new THREE.Shape(), w = CW / 2, h = CH / 2, r = .16; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); const f = new THREE.ShapeGeometry(s, 12), p = f.attributes.position, u = f.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5); return { f, b: new THREE.ExtrudeGeometry(s, { depth: .05, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 12 }) }; })();
  function carteTex(k){ return planche(630, 885, (x, w, h) => {
    x.encre('bordeaux'); if (x.couleur){ const g = x.createRadialGradient(w / 2, h * .4, 40, w / 2, h * .5, h * .72); g.addColorStop(0, '#7d1a2d'); g.addColorStop(1, '#2f0610'); x.fillStyle = g; } x.fillRect(0, 0, w, h); x.encre('orFonce'); x.globalAlpha = .5; guilloche(x, w / 2, h * .42, w * .62, 20, 5, 1.2); x.globalAlpha = 1; x.encre('or'); x.lineWidth = 7; x.beginPath(); x.roundRect(24, 24, w - 48, h - 48, 32); x.stroke(); x.lineWidth = 2; x.beginPath(); x.roundRect(40, 40, w - 80, h - 80, 22); x.stroke();
    if (k.iso){ const d = dateDe(k.iso); x.encre('orClair'); texteAjuste(x, d.nom, w / 2, 178, w * .8, 'italic 700', 132); x.encre('or'); chiffre(x, String(d.n), w / 2, 405, 440); x.encre('orClair'); texteAjuste(x, d.mois, w / 2, 696, w * .74, 'italic 700', 104); if (k.note){ x.encre('creme'); texteAjuste(x, k.note, w / 2, 786, w * .8, 'italic 700', 58); } }
    else { x.save(); x.translate(w / 2 - 165, 120); x.scale(1.65, 1.65); x.encre('or'); x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; DESSIN[k.dessin](x); x.restore(); x.encre('orClair'); const t = k.carte || [k.titre]; t.forEach((l, i) => texteAjuste(x, l, w / 2, (t.length > 1 ? 588 : 630) + i * 88, w * .8, 'italic 700', 92)); if (k.note){ x.encre('creme'); texteAjuste(x, k.note, w / 2, 780, w * .78, 'italic 600', 48); } } }); }
  function manegeOuvre(liste, i0, cb){
    manegeVide(); car.l = liste.map(k => { const t = carteTex(k), g = new THREE.Group(); M(gC.b, OR, g, 0, 0, -.05); M(gC.f, new THREE.MeshPhysicalMaterial({ map: t.map, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, clearcoat: .7, clearcoatRoughness: .18 }), g, 0, 0, .017); const h = M(gC.f, new THREE.MeshStandardMaterial({ color: '#5c0f1f', roughness: .6 }), g, 0, 0, -.067); h.rotation.y = Math.PI; manege.add(g); return { g, k, t }; });
    car.i = i0; car.x = i0; car.v = 0; car.cb = cb; car.on = true; car.ent = 0; gsap.to(car, { ent: 1, duration: REDUCED ? .3 : 1.5, ease: 'none' }); ui.pre.hidden = ui.sui.hidden = false; choisi(i0, true);
  }
  function manegeVide(){ car.l.forEach(c => { manege.remove(c.g); c.t.map.dispose(); c.t.orm.dispose(); }); car.l = []; }
  function manegeFerme(){ car.on = false; ui.pre.hidden = ui.sui.hidden = true; return new Promise(k => gsap.to(car, { ent: 2, duration: REDUCED ? .2 : .75, ease: 'none', onComplete: () => { manegeVide(); k(); } })); }
  let tForme = 0; function choisi(i, force){ i = clamp(i, 0, car.l.length - 1); if (i === car.i && !force) return; car.i = i; if (!force) joue('tic', .5, false, 1 + i * .04); ui.pre.disabled = i === 0; ui.sui.disabled = i === car.l.length - 1; car.cb?.(car.l[i].k, i); clearTimeout(tForme); tForme = setTimeout(() => { if (vivant && car.on){ const k = car.l[car.i].k; forme(k.iso ? fTexte(String(dateDe(k.iso).n), 3.1 * vue.ef, vue.cf, 4.4 * vue.ef) : fDessin(k.dessin, 2.6 * vue.ef, vue.cf), { dur: 1.15, tour: .7, son: !force }); } }, force ? 350 : 140); }
  function manegeAnime(t, dt){
    if (!car.l.length) return; if (!car.drag){ const f = (car.i - car.x) * 90 - car.v * 15; car.v += f * dt; car.x += car.v * dt; }
    const RA = 5.2, ecart = vue.port ? .43 : .40; car.l.forEach((c, i) => { const d = i - car.x, a = d * ecart, n = Math.max(0, 1 - Math.abs(d)), e1 = clamp(car.ent * 1.6 - Math.abs(i - car.i) * .14), s1 = car.ent > 1 ? clamp((car.ent - 1) * 1.5 - Math.abs(i - car.i) * .1) : 0, b = 1 - Math.pow(1 - Math.min(1, e1), 4);
      c.g.position.set(Math.sin(a) * RA, -6 * (1 - b) + Math.sin(t * 1.2 + i) * .035 + n * .12 - s1 * s1 * 9, (Math.cos(a) - 1) * RA * 1.1 + n * .55); c.g.rotation.set(-.02 + (pointe.y * .10) * n + s1 * 1.4, a * .95 + (1 - b) * 3.4 + pointe.x * .24 * n + Math.sin(t * .8 + i) * .04, (1 - b) * .5 + s1 * .4 * (i % 2 ? 1 : -1)); const k = .9 + n * .12; c.g.scale.setScalar(k); c.g.visible = b > .001; });
  }

  /* ---------------- Mise en page ---------------- */
  function taille(){
    const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; vue.w = w; vue.h = h; vue.port = w / h < .95; vue.pet = vue.port && h < 640; cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360); vue.z = Math.max(9.4, 2.32 / (t * cam.aspect)); vue.H = 2 * vue.z * t; vue.W = vue.H * cam.aspect; vue.sol = -vue.H / 2 + (vue.port ? 2.1 : .75);
    R.setPixelRatio(dpr); R.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); bloom.resolution.set(w * dpr / 2, h * dpr / 2); uP.uPx.value = h * dpr * .085 / t * .36; cam.updateProjectionMatrix();
    const dist = vue.z - 2.6, H2 = 2 * dist * t; uR.uH.value = H2 + 1.6; uR.uW.value = H2 * cam.aspect / 2 + .9; sol.position.y = vue.sol - (sol.userData.bas || 0); if (etat !== 'final') boite.position.y = boite.userData.parti ? -20 : vue.sol; onde.position.y = 0;
    vue.cf = vue.port ? V3(0, vue.H * .215, -.6) : V3(-3.0, .35, -.4); vue.ef = vue.port ? clamp(vue.H / 10.4, .7, 1) : 1.1; manege.position.set(vue.port ? 0 : 2.3, vue.port ? -vue.H * .10 : -.12, 0); manege.scale.setScalar(vue.port ? clamp(vue.H / 10.4, .72, 1) : 1.02);
    vue.tE = vue.port ? Math.min(1.12, vue.W * .8 / TW, vue.H * .56 / TH) : Math.min(1.02, vue.H * .74 / TH);
  }

  /* ---------------- Interface ---------------- */
  let etat = '', vivant = true, act = null, act2 = null; const minut = [], plus = (f, ms) => { const i = setTimeout(() => { if (vivant) f(); }, ms); minut.push(i); return i; };
  const reponse = { ...(lire() || {}) }, pointe = { x: 0, y: 0, cx: 0, cy: 0 };
  function titre(t, s = '', cls = ''){
    ui.h.className = 'f24-h ' + cls; ui.h.setAttribute('aria-label', t); ui.h.innerHTML = ''; let i = 0; t.split(' ').forEach((m, j) => { if (j) ui.h.append(' '); const w = document.createElement('span'); w.className = 'm'; [...m].forEach(c => { const e = document.createElement('i'); e.textContent = c; e.style.animationDelay = (i++ * 38) + 'ms'; w.appendChild(e); }); ui.h.appendChild(w); });
    ui.p.textContent = s; ui.p.classList.remove('on'); void ui.p.offsetWidth; if (s) ui.p.classList.add('on');
  }
  function boutons(a, fa, b, fb){ ui.b.hidden = !a; if (a) ui.b.textContent = a; act = fa || null; ui.b2.hidden = !b; if (b) ui.b2.textContent = b; act2 = fb || null; ui.b.disabled = false; }
  ui.b.onclick = () => act?.(); ui.b2.onclick = () => act2?.(); ui.pre.onclick = () => choisi(car.i - 1); ui.sui.onclick = () => choisi(car.i + 1);
  const eclair = (v = .9, d = 1.1) => { if (!REDUCED) gsap.fromTo(ui.flash, { opacity: v }, { opacity: 0, duration: d, ease: 'power2.out' }); };
  const secousse = { a: 0 }; const D = (d) => REDUCED ? Math.min(.35, d) : d;

  /* ---------------- 1. Le rideau ---------------- */
  function rideauDebut(){
    etat = 'rideau'; titre(cfg.t.rideau[0], cfg.t.rideau[1], 'grand'); boutons('Lever le rideau', () => {
      sonDebloque(); lit('attente', .75, 2); boutons(); titre(''); etat = 'ouvre'; joue('tic', .4); track('invitation_debut'); o.debloque?.();
      gsap.to(uR.uO, { value: 1, duration: D(3.6), ease: 'power2.inOut' }); gsap.to(uR.uL, { value: .45, duration: D(3.6) }); gsap.to(fMat.uniforms.uI, { value: .34, duration: D(3), delay: .8 }); gsap.fromTo(dolly, { z: 1.6 }, { z: 0, duration: D(4.6), ease: 'power2.inOut' });
      if (S.recap){ plus(finRevue, D(2.2) * 1000); return; } plus(cadeau, D(2.9) * 1000);
    });
  }
  /* ---------------- 2. Le cadeau : maintenir pour ouvrir ---------------- */
  const tient = { on: false, p: 0, son: null, essais: 0 };
  function cadeau(){ etat = 'cadeau'; titre(cfg.t.cadeau[0], cfg.t.cadeau[1]); boutons(); ui.b2.hidden = false; ui.b2.textContent = 'Ouvrir sans maintenir'; act2 = () => { tient.on = tient.auto = true; }; ui.b2.classList.add('discret'); }
  function serre(on){ if (etat !== 'cadeau' || tient.auto) return; if (on && !tient.on){ tient.on = true; tient.son = joue('montee', .9); if (++tient.essais > 3) tient.auto = true; } else if (!on && tient.on){ tient.on = false; tient.son?.stop(); } }
  function cadeauAnime(t, dt){
    if (etat === 'cadeau'){ tient.p = clamp(tient.p + (tient.on ? dt / 2.3 : -dt * .9)); if (tient.p >= 1) explose(); }
    const p = tient.p, e = p * p; if (etat === 'cadeau' || etat === 'ouvre'){ const s = REDUCED ? 0 : e; boite.rotation.set(Math.sin(t * 47) * .035 * s, Math.sin(t * .5) * .28 + Math.sin(t * 39) * .05 * s, Math.sin(t * 43) * .045 * s); boite.position.x = Math.sin(t * 51) * .04 * s; couv.position.y = 1.52 + e * .2 + Math.abs(Math.sin(t * 21)) * .05 * e; couv.rotation.z = Math.sin(t * 33) * .03 * e; boite.scale.setScalar(BE() * (1 + Math.sin(t * 1.6) * .008 + e * .05)); const g = e * 7; lueur.material.color.setRGB(g, g * .62, g * .2); feu.intensity = e * 90; feu.position.set(0, vue.sol + 1.9, 1.6); uP.uSu.value = e * .9; uP.uSc.value.set(0, vue.sol + 1.5, 0); secousse.a = Math.max(secousse.a, e * .035); jet.material.uniforms.uI.value = e * .18; }
  }
  function descend(d){ sol.userData.bas = 4; gsap.to(sol.position, { y: vue.sol - 4, duration: d, ease: 'power2.inOut' }); }
  const BE = () => vue.port ? 1.12 : 1.2;
  function explose(){
    etat = 'boum'; tient.on = false; tient.son?.stop(.02); joue('eclat', 1); lit('theme', .72, .6); eclair(1, 1.5); titre(''); boutons(); ui.b2.classList.remove('discret'); navigator.vibrate?.([40, 30, 90]); secousse.a = REDUCED ? 0 : .3; feu.intensity = 260; gsap.to(feu, { intensity: 0, duration: 2.2 }); gsap.to(spot, { intensity: 150, duration: 2.6 });
    const o0 = V3(0, vue.sol + 1.8, .4); lance(NC, o0, 5.5, 9.5, ORS, .9, 4.2); gsap.to(couv.position, { x: 3.6, y: 9, z: -3, duration: D(1.5), ease: 'power2.out' }); gsap.to(couv.rotation, { x: 5, z: -4, duration: D(1.6), ease: 'power1.out' });
    onde.position.set(0, o0.y, .5); gsap.fromTo(onde.scale, { x: .3, y: .3 }, { x: 9, y: 9, duration: D(1.3), ease: 'power3.out' }); gsap.fromTo(onde.material, { opacity: .9 }, { opacity: 0, duration: D(1.3) });
    // les paillettes aspirées repartent en gerbe
    for (let i = 0; i < K; i++){ const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = 2 + 5.5 * Math.cbrt(Math.random()), s = Math.sqrt(1 - z * z); aB[i * 3] = Math.cos(a) * s * r; aB[i * 3 + 1] = o0.y + 1.6 + z * r * .9; aB[i * 3 + 2] = Math.sin(a) * s * r * .7; aA[i * 3] = Math.cos(a) * .3; aA[i * 3 + 1] = o0.y; aA[i * 3 + 2] = Math.sin(a) * .3; const q = teinte(); for (let k = 0; k < 3; k++) cA[i * 3 + k] = cB[i * 3 + k] = q[k] * 1.1; }
    [bA, bB, dA, dB].forEach(b => { b.needsUpdate = true; }); uP.uSu.value = 0; uP.uAA.value = uP.uAB.value = 0; uP.uTour.value = .4; uP.uP.value = 0; gsap.to(uP.uP, { value: 1, duration: D(1.7), ease: 'power3.out' }); plus(() => forme(NEIGE, { dur: 3.4, son: false }), D(1.7) * 1000);
    gsap.fromTo(jet.material.uniforms.uI, { value: 2.2 }, { value: .75, duration: D(2.5) }); lueur.material.color.setRGB(9, 5.6, 1.9);
    tic.visible = true; tic.scale.setScalar(.15); tic.position.set(0, vue.sol + 1.4, 0); el.classList.toggle('cote', !vue.port); pivot.rotation.set(0, 0, 0); tourne.y = 0; const yT = 0;
    gsap.to(tic.position, { x: vue.port ? 0 : -2.3, y: yT, z: .6, duration: D(2.8), delay: .25, ease: 'power3.out' }); gsap.to(tic.scale, { x: vue.tE, y: vue.tE, z: vue.tE, duration: D(2.6), delay: .25, ease: 'power3.out' }); gsap.fromTo(tourne, { y: -Math.PI * 6 }, { y: 0, duration: D(3.2), delay: .2, ease: 'power3.out' });
    descend(D(2.4)); gsap.to(boite.position, { y: vue.sol - 7, duration: D(1.6), delay: D(2.2), ease: 'power2.in', onComplete: () => { boite.visible = false; boite.userData.parti = true; } }); gsap.to(jet.material.uniforms.uI, { value: 0, duration: D(1.2), delay: D(2.4) }); plus(grattage, D(3.3) * 1000);
  }
  /* ---------------- 3. Gratter ---------------- */
  const tourne = { y: 0, x: 0 }, ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), grat = { on: false, px: 0, py: 0, son: null, n: 0, fait: false, der: 0 };
  function grattage(){ etat = 'gratte'; titre(cfg.t.gratte[0], cfg.t.gratte[1]); boutons(null, null, 'Tout révéler', () => revele()); ui.b2.classList.add('discret'); }
  const vise2 = (e) => { v2.set(e.clientX / vue.w * 2 - 1, 1 - e.clientY / vue.h * 2); ray.setFromCamera(v2, cam); };
  function gratte(e, debut){
    vise2(e); const h = ray.intersectObject(pelli)[0]; if (!h){ grat.on = grat.on && !debut; grat.px = -1; grat.son?.g.gain.setTargetAtTime(0, S.ctx.currentTime, .05); return; } const x = h.uv.x * 640, y = (1 - h.uv.y) * 484; if (debut || grat.px < 0){ grat.px = x; grat.py = y; }
    const d = Math.hypot(x - grat.px, y - grat.py), n = Math.max(1, Math.ceil(d / 9)); mx.fillStyle = '#000'; for (let i = 0; i <= n; i++){ const a = mix(grat.px, x, i / n), b = mix(grat.py, y, i / n); for (let k = 0; k < 4; k++){ mx.beginPath(); mx.ellipse(a + (Math.random() - .5) * 26, b + (Math.random() - .5) * 26, 25 + Math.random() * 14, 18 + Math.random() * 12, Math.random() * 3, 0, 7); mx.fill(); } }
    mTex.needsUpdate = true; if (d > 2){ lance(Math.min(9, 2 + d / 8 | 0), h.point, 1.5, 1.5, ['#e9e2e4', '#cfc6cb', '#fff', '#f0c56c'], .22, 1.7); navigator.vibrate?.(6); } if (!grat.son) grat.son = joue('gratte', 0, true); if (grat.son) grat.son.g.gain.setTargetAtTime(Math.min(.9, .15 + d * .03), S.ctx.currentTime, .03); clearTimeout(grat.tm); grat.tm = setTimeout(() => grat.son?.g.gain.setTargetAtTime(0, S.ctx.currentTime, .05), 90);
    grat.px = x; grat.py = y; if (++grat.n % 9 === 0 && etatGratte() > .56) revele();
  }
  function etatGratte(){ const p = mx.getImageData(0, 0, 640, 484).data; let n = 0, t = 0; for (let i = 0; i < p.length; i += 4 * 37){ t++; if (p[i] < 90) n++; } return n / t; }
  function revele(){
    if (grat.fait) return; grat.fait = true; etat = 'revele'; grat.on = false; grat.son?.stop(); grat.son = null; const p = V3(); joue('final', .85); eclair(.5, .9); for (let i = 0; i < 9; i++){ pelli.localToWorld(p.set((Math.random() - .5) * zone.w, (Math.random() - .5) * zone.h, .1)); lance(26, p, 3.2, 3.2, ['#e9e2e4', '#fff', '#f6c667', '#ffe09a'], .5, 2.6); }
    gsap.to(pelli.material, { opacity: 0, duration: D(.5), onComplete: () => { pelli.visible = false; } }); gsap.fromTo(tourne, { y: 0 }, { y: Math.PI * 2, duration: D(1.6), ease: 'power3.inOut', onComplete: () => { tourne.y = 0; } }); track('invitation_grattee');
    titre(cfg.t.gagne[0], cfg.t.gagne[1]); boutons(); plus(() => boutons('Continuer', film), D(1.9) * 1000); ui.b2.classList.remove('discret');
  }
  /* ---------------- 4. Le film de paillettes ---------------- */
  async function film(){
    etat = 'film'; el.classList.remove('cote'); boutons(); titre(''); gsap.to(tic.position, { y: vue.H * .9, z: -5, duration: D(1.3), ease: 'power2.in' }); gsap.to(tourne, { y: Math.PI * 2.5, duration: D(1.3), ease: 'power2.in', onComplete: () => { tic.visible = false; tourne.y = 0; } }); gsap.to(spot, { intensity: 90, duration: 1.5 }); gsap.to(fMat.uniforms.uI, { value: .13, duration: 1.5 });
    await photoOk; if (!vivant) return; const c = V3(0, vue.H * (vue.pet ? .115 : vue.port ? .045 : .13), 0), hM = vue.H * (vue.pet ? .42 : .5), L = Math.min(vue.W * .9, vue.port ? 9 : 7.2), pas = (f, ms) => new Promise(k => plus(() => { f(); k(); }, ms)), T = REDUCED ? 1500 : 4300;
    await pas(() => { if (photo) { const hP = Math.min(hM, L * cfg.photo.cadre[3] / cfg.photo.cadre[2]), u = tirage.material.uniforms.uK; forme(fPhoto(hP, c), { dur: 2.4, tw: .3, tour: 1.3 }); tirage.position.copy(c); tirage.position.z -= .06; tirage.scale.set(hP * cfg.photo.cadre[2] / cfg.photo.cadre[3], hP, 1); tirage.visible = true; u.value = 0;
      gsap.to(uP.uG, { value: .3, duration: D(1.6), delay: D(2) }); gsap.to(u, { value: 1, duration: D(2), delay: D(1.7), ease: 'sine.inOut' }); } else forme(fDessin('coeur', 4, c), { dur: 2 }); titre(cfg.t.film[0], '', 'bas'); gsap.fromTo(dolly, { z: 1.1 }, { z: -.6, duration: D(5.6), ease: 'sine.inOut' }); }, 900);
    await pas(() => { gsap.to(tirage.material.uniforms.uK, { value: 0, duration: D(1.1), ease: 'power1.in', onComplete: () => { tirage.visible = false; } }); gsap.to(uP.uG, { value: 1, duration: D(.7) }); forme(fDessin('coeur', Math.min(4.6, vue.W * .8, hM), c), { dur: 1.9, tour: 1.5 }); titre(cfg.t.film[1], '', 'bas'); }, T + 2300);
    await pas(() => { forme(fDessin('maison', Math.min(5, vue.W * .86, hM), c), { dur: 2.1, tour: 1.7 }); titre(cfg.t.film[2], '', 'bas'); gsap.to(dolly, { z: 0, duration: D(3) }); }, T - 300);
    await pas(() => { etat = 'invite'; titre(cfg.t.invite[0], cfg.t.invite[1], 'bas'); boutons('Choisir mon jour', () => etape('jour'), 'Plutôt une autre semaine', autre); }, T - 500);
  }
  /* ---------------- 5. Ses choix ---------------- */
  const ETAPES = {
    jour: { t: cfg.t.jour, l: () => cfg.jours.map(j => ({ id: j.date, iso: j.date, note: j.note })), b: (k) => `Je choisis ${dateDe(k.iso).nom} ${dateDe(k.iso).n}`, suite: 'soiree', nb: 1 },
    soiree: { t: cfg.t.soiree, l: () => cfg.soirees, b: (k) => k.bouton || k.titre, suite: 'nuit', avant: 'jour', nb: 2 },
    nuit: { t: cfg.t.nuit, l: () => cfg.nuits, b: (k) => k.bouton, suite: 'recap', avant: 'soiree', nb: 3 },
  };
  async function etape(n){
    if (etat === 'passe') return; etat = 'passe'; boutons(); titre(''); if (car.l.length) await manegeFerme(); if (tic.visible) gsap.to(tic.position, { y: -vue.H, duration: D(.8), ease: 'power2.in', onComplete: () => { tic.visible = false; } }); if (!vivant) return;
    const E = ETAPES[n]; etat = 'choix'; ui.mot.hidden = true; ui.pas.hidden = false; ui.pas.textContent = `${E.nb} sur 3`; gsap.to(spot, { intensity: 210, duration: 1.2 }); titre(E.t[0], E.t[1]); const l = E.l(), i0 = Math.max(0, l.findIndex(k => k.id === reponse[n]));
    manegeOuvre(l, reponse[n] ? i0 : Math.min(E.depart ?? (n === 'jour' ? 2 : 0), l.length - 1), (k) => boutons(E.b(k), () => { reponse[n] = k.id; delete reponse.libre; joue('paillettes', .8); const p = V3(); car.l[car.i].g.getWorldPosition(p); lance(90, p, 3.4, 4, ORS, 1.5, 2.6); if (E.suite === 'recap') recap(); else etape(E.suite); }, E.avant ? 'Revenir' : 'Plutôt une autre semaine', E.avant ? () => etape(E.avant) : autre));
  }
  let Tc = null; function imprime(){ const T = dessineTicket(reponse); if (Tc){ Tc.map.dispose(); Tc.orm.dispose(); } Tc = T; matT.map = T.map; matT.roughnessMap = matT.metalnessMap = T.orm; matT.needsUpdate = true; pelli.visible = false; }
  function ticketArrive(y, e){ tic.visible = true; tic.position.set(0, -vue.H, .4); tic.scale.setScalar(vue.tE * e); gsap.to(tic.position, { x: vue.port ? 0 : -2.4 * (etat === 'recap' ? 1 : 0), y, duration: D(1.9), ease: 'power3.out' }); gsap.fromTo(tourne, { y: -Math.PI * 4 }, { y: 0, duration: D(2.1), ease: 'power3.out' }); }
  async function recap(){
    if (etat === 'passe') return; etat = 'passe'; boutons(); titre(''); ui.pas.hidden = true; if (car.l.length) await manegeFerme(); if (!vivant) return; imprime(); sceau.visible = false; etat = 'recap'; gsap.to(spot, { intensity: 150, duration: 1 }); forme(NEIGE, { dur: 2, son: false }); ticketArrive(vue.pet ? vue.H * .075 : vue.port ? vue.H * .045 : -.1, vue.pet ? .74 : vue.port ? .86 : .95);
    titre(cfg.t.recap[0], cfg.t.recap[1]); ui.mot.hidden = false; ui.mot.value = reponse.mot || ''; el.classList.toggle('cote', !vue.port); boutons('Sceller mon invitation', scelle, 'Modifier', () => { el.classList.remove('cote'); etape('jour'); });
  }
  async function autre(){ if (etat === 'passe') return; etat = 'passe'; boutons(); titre(''); ui.pas.hidden = true; if (car.l.length) await manegeFerme(); if (!vivant) return; ['jour', 'soiree', 'nuit'].forEach(k => delete reponse[k]); reponse.libre = true; imprime(); sceau.visible = false; etat = 'recap'; gsap.to(spot, { intensity: 150, duration: 1 }); forme(NEIGE, { dur: 2, son: false }); ticketArrive(vue.pet ? vue.H * .075 : vue.port ? vue.H * .045 : -.1, vue.pet ? .74 : vue.port ? .86 : .95); titre(cfg.t.autre[0], cfg.t.autre[1]); ui.mot.hidden = false; ui.mot.value = reponse.mot || ''; el.classList.toggle('cote', !vue.port); boutons('Garder mon ticket', scelle, 'Finalement, je choisis', () => { el.classList.remove('cote'); etape('jour'); }); }
  /* ---------------- 6. Le sceau et le final ---------------- */
  function scelle(){
    etat = 'scelle'; reponse.mot = ui.mot.value.trim().slice(0, 160); ui.mot.blur(); ui.mot.hidden = true; el.classList.remove('cote'); boutons(); titre(''); reponse.quand = Date.now(); ecrire({ ...reponse }); const envoi = envoyer({ ...reponse });
    gsap.to(tic.position, { x: 0, y: vue.port ? vue.H * .02 : -.35, z: 1, duration: D(.9), ease: 'power2.inOut' }); sceau.visible = true; const f = { k: 0 }; sceau.scale.setScalar(3.4); sceau.position.z = 5; sceau.rotation.z = -.9;
    gsap.timeline().to(sceau.position, { z: .05, duration: D(.55), delay: D(.75), ease: 'power4.in' }).to(sceau.scale, { x: 1, y: 1, z: 1, duration: D(.55), ease: 'power4.in' }, '<').to(sceau.rotation, { z: -.18, duration: D(.55), ease: 'power4.in' }, '<').add(() => {
      if (!vivant) return; joue('sceau', 1); navigator.vibrate?.(80); secousse.a = REDUCED ? 0 : .2; const p = V3(); sceau.getWorldPosition(p); lance(130, p, 4.4, 4, ORS, .4, 2.6); onde.position.copy(p); gsap.fromTo(onde.scale, { x: .2, y: .2 }, { x: 4, y: 4, duration: .9, ease: 'power3.out' }); gsap.fromTo(onde.material, { opacity: .8 }, { opacity: 0, duration: .9 });
      gsap.fromTo(tourne, { x: .22 }, { x: 0, duration: 1.2, ease: 'elastic.out(1,.4)' }); plus(() => final(envoi), D(1.1) * 1000);
    });
  }
  function dernier(envoi){
    const d = reponse.jour && dateDe(reponse.jour); titre(d ? `${cfg.t.fin[0]} ${d.nom}` : cfg.t.finAutre[0], '', 'fin'); ui.p.textContent = d ? cfg.t.fin[1] : cfg.t.finAutre[1]; ui.p.classList.add('on');
    boutons('Refermer la case', () => ferme(), 'Garder mon ticket en photo', partage); ui.etat.hidden = false; ui.etat.className = 'f24-etat'; ui.etat.textContent = envoi ? 'J’envoie ta réponse…' : ''; q('.f24-chg').hidden = false;
    envoi?.then(r => { if (!vivant) return; ui.etat.textContent = r === 'ok' ? 'Ta réponse est bien partie ✓' : r === 'test' ? 'Mode test : rien n’a été envoyé.' : 'Pas de réseau pour l’instant : ta réponse partira toute seule à ta prochaine visite. Envoie-moi aussi ton ticket en photo.'; ui.etat.classList.toggle('ko', r === 'attente'); });
  }
  function final(envoi){
    etat = 'final'; joue('final', 1); eclair(.6, 1.2); gsap.to(spot, { intensity: 170, duration: 1 }); gsap.to(fMat.uniforms.uI, { value: .5, duration: 1.5 }); ticketFin(); dernier(envoi);
    const d = reponse.jour && dateDe(reponse.jour); feuArtifice(6); plus(() => forme(d ? fTexte(`${cfg.t.fin[0]} ${d.nom}`, 2.3, posFin(), vue.port ? vue.W * (vue.pet ? .72 : .86) : 5) : fDessin('coeur', 2.4, posFin()), { dur: 2.2, tour: 1.4, son: false }), D(1.5) * 1000);
  }
  const posFin = () => vue.port ? V3(0, vue.H * (vue.pet ? .335 : .315), 0) : V3(2.5, 1.2, 0);
  function ticketFin(){ gsap.to(tic.position, { x: vue.port ? 0 : -2.5, y: vue.pet ? vue.H * .03 : vue.port ? 0 : -.15, z: .4, duration: D(1.6), ease: 'power2.inOut' }); const e = vue.port ? vue.tE * (vue.pet ? .6 : .73) : vue.tE * 1.02; gsap.to(tic.scale, { x: e, y: e, z: e, duration: D(1.6), ease: 'power2.inOut' }); el.classList.add('final'); el.classList.toggle('cote', !vue.port); }
  function feuArtifice(n){ if (REDUCED) return; for (let i = 0; i < n; i++) plus(() => { if (etat !== 'final') return; const p = V3((Math.random() - .5) * vue.W * .8, vue.H * (.05 + Math.random() * .35), -1.5); lance(MOBILE ? 48 : 80, p, 5.2, 2.2, [ORS, ['#ff8d72', '#ffd9a0'], ['#fff1cf', '#ffe09a']][i % 3], .1, 2.4); joue('tic', .25, false, .6 + Math.random() * .5); }, 200 + i * 420); }
  function finRevue(){ imprime(); sceau.visible = true; boite.visible = false; boite.userData.parti = true; etat = 'recap'; tic.position.x = 0; ticketArrive(0, .8); lit('theme', .7, 2); plus(() => { sceau.position.z = .05; final(null); }, D(1.8) * 1000); }
  async function partage(){
    const c = matT.map.image, k = document.createElement('canvas'); k.width = c.width + 160; k.height = c.height + 160; const x = k.getContext('2d'); const g = x.createRadialGradient(k.width / 2, k.height / 2, 100, k.width / 2, k.height / 2, k.height * .7); g.addColorStop(0, '#5c0f1f'); g.addColorStop(1, '#16040a'); x.fillStyle = g; x.fillRect(0, 0, k.width, k.height); x.save(); x.translate(80, 80); x.beginPath(); x.roundRect(0, 0, c.width, c.height, 40); x.clip(); x.drawImage(c, 0, 0); const r = x.createLinearGradient(0, 0, c.width, c.height); r.addColorStop(.2, 'rgba(255,255,255,0)'); r.addColorStop(.42, 'rgba(255,250,225,.30)'); r.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, c.width, c.height); x.restore();
    x.fillStyle = '#a3122a'; x.beginPath(); x.arc(k.width - 250, k.height - 215, 98, 0, 7); x.fill(); x.fillStyle = '#c8364c'; x.beginPath(); coeur(x, k.width - 250, k.height - 215, 46); x.fill();
    const b = await new Promise(r2 => k.toBlob(r2, 'image/png')), f = new File([b], 'ticket-d-or.png', { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [f] })){ await navigator.share({ files: [f] }); return; } } catch(e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ticket-d-or.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  q('.f24-chg').onclick = () => { if (etat !== 'final') return; el.classList.remove('final', 'cote'); ui.etat.hidden = true; q('.f24-chg').hidden = true; sceau.visible = false; etape('jour'); };

  /* ---------------- Pointeur, clavier ---------------- */
  const ecoutes = []; const ec = (c, n, f, op) => { c.addEventListener(n, f, op); ecoutes.push(() => c.removeEventListener(n, f, op)); };
  ec(cv, 'pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch(x) {} if (etat === 'cadeau') serre(true); else if (etat === 'gratte'){ grat.on = true; gratte(e, true); } else if (car.on) car.drag = { x: e.clientX, x0: car.x, d: 0, t: performance.now() }; });
  ec(cv, 'pointermove', (e) => { pointe.cx = e.clientX / vue.w * 2 - 1; pointe.cy = e.clientY / vue.h * 2 - 1; if (grat.on && etat === 'gratte'){ for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (etat === 'gratte') gratte(c); } if (car.drag){ const g = car.drag, dx = e.clientX - g.x; g.d = Math.max(g.d, Math.abs(dx)); const n = clamp(g.x0 - dx / Math.min(vue.w * .42, 230), -.35, car.l.length - .65); car.v = 0; car.x = n; } });
  const lache = (e) => { serre(false); grat.on = false; grat.px = -1; grat.son?.g.gain.setTargetAtTime(0, S.ctx.currentTime, .05); const g = car.drag; if (g){ car.drag = null; if (g.d < 8){ vise2(e); const h = ray.intersectObjects(car.l.map(c => c.g), true)[0]; if (h){ const i = car.l.findIndex(c => c.g === h.object.parent); if (i >= 0) choisi(i); } } else { const v = (g.x - e.clientX) / Math.max(60, performance.now() - g.t); choisi(Math.round(car.x + clamp(v * .45, -.9, .9))); } } };
  ec(cv, 'pointerup', lache); ec(cv, 'pointercancel', lache); ec(cv, 'contextmenu', (e) => e.preventDefault());
  ec(window, 'keydown', (e) => { if (e.target === ui.mot) return; if (car.on && e.key === 'ArrowRight') choisi(car.i + 1); else if (car.on && e.key === 'ArrowLeft') choisi(car.i - 1); });
  ec(window, 'resize', () => { const p = vue.port; taille(); if (['gratte', 'revele'].includes(etat)){ tic.scale.setScalar(vue.tE); tic.position.x = vue.port ? 0 : -2.3; el.classList.toggle('cote', !vue.port); } if (etat === 'final') ticketFin(); if (car.on && p !== vue.port) choisi(car.i, true); });
  ec(document, 'visibilitychange', () => { if (document.hidden) S.bed?.pause(); else if (vivant) S.bed?.play().catch(() => {}); });

  /* ---------------- Boucle ---------------- */
  let raf = 0, der = performance.now(), T = 0, lent = 0, img = 0;
  function rendu(){
    raf = requestAnimationFrame(rendu); const now = performance.now(), br = (now - der) / 1000, dt = Math.min(.05, br); der = now; T += dt; uP.uT.value = uR.uT.value = T; img++;
    if (!qualite && img > 40 && !document.hidden && br < .5){ lent = lent * .96 + br * .04; if (img > 130 && lent > .030 && dpr > 1.05){ dpr = Math.max(1, dpr * .78); lent = .02; img = 60; taille(); } }   // téléphone un peu juste : on allège
    pointe.x += (pointe.cx - pointe.x) * .06; pointe.y += (pointe.cy - pointe.y) * .06; secousse.a *= Math.exp(-dt * 5);
    cadeauAnime(T, dt); manegeAnime(T, dt); copeaux(dt); uP.uR.value = (Math.sin(T * .55) * .34 + pointe.x * .2) * (tirage.visible ? 0 : 1); faisceaux.children.forEach((c, i) => { c.rotation.z = c.userData.r + Math.sin(T * .35 + i * 2) * .07; });
    const m = etat === 'gratte' ? .35 : 1; pivot.rotation.y = tourne.y + (Math.sin(T * .9) * .16 + pointe.x * .3) * m; pivot.rotation.x = tourne.x + (Math.sin(T * .7 + 1) * .05 + pointe.y * .16) * m; pivot.position.y = Math.sin(T * 1.1) * .05;
    const s = secousse.a; cam.position.set(dolly.x + pointe.x * .35 + (Math.random() - .5) * s, dolly.y - pointe.y * .22 + .15 + (Math.random() - .5) * s, vue.z + dolly.z); vise.set(0, 0, 0); cam.lookAt(vise); rideau.visible = true; comp.render();
  }
  function ferme(){
    if (!vivant) return; vivant = false; minut.forEach(clearTimeout); clearTimeout(tForme); ecoutes.forEach(f => f()); grat.son?.stop(); tient.son?.stop(); Object.values(lits).forEach(a => gsap.to(a, { volume: 0, duration: .8, onComplete: () => { a.pause(); a.removeAttribute('src'); a.load(); } })); onFerme();
    setTimeout(() => { cancelAnimationFrame(raf); [uP.uP, uP.uTw, uP.uG, tirage.material.uniforms.uK, uR.uO, uR.uL, dolly, spot, feu, tic.position, tic.scale, tourne, car, boite.position, couv.position, couv.rotation, sceau.position, sceau.scale, sceau.rotation, onde.scale, onde.material, fMat.uniforms.uI, jet.material.uniforms.uI].forEach(k => gsap.killTweensOf(k)); sc.traverse(k => { k.geometry?.dispose(); [k.material].flat().forEach(m2 => { if (m2){ for (const v of Object.values(m2)) v?.isTexture && v.dispose(); m2.dispose(); } }); }); tirage.material.uniforms.uM.value?.dispose(); sc.environment?.dispose(); rt.dispose(); comp.dispose?.(); R.dispose(); R.forceContextLoss(); }, 950);
  }
  taille(); S.recap = !!(reponse.jour || reponse.libre); if (S.recap){ boite.visible = false; boite.userData.parti = true; sol.userData.bas = 4; sol.position.y = vue.sol - 4; spot.intensity = 170; } R.compile(sc, cam); rideauDebut(); rendu();
  return { ferme, dbg: { sc, comp, propre, THREE, tirage, nu(){ boite.visible = false; boite.userData.parti = true; descend(.1); spot.intensity = 150; }, get etat(){ return etat; }, tient, explose, revele, film, etape, recap, scelle, reponse, choisi, car, uP, uR, R, vue, plus, forme, minut, tic, S } };
}
