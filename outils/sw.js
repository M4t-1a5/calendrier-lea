/* Service worker du calendrier : déchiffre à la volée les fichiers du site (c/*.bin) avec la clé gardée sur l'appareil.
   Sans clé, il laisse passer les requêtes : le serveur ne renvoie alors que l'écran de mot de passe. */
const SCOPE = new URL(self.registration.scope);
const BASE = SCOPE.pathname;                       // « /calendrier-lea/ » sur GitHub Pages
const PUBLIC = /^(sw\.js|cle\.json|c\/|belle-ile\/data\/|outils\/|supabase\/)/;
let KEY = null, MAN = null, MAN_AT = 0;
const MEM = new Map(); let memTaille = 0; const MEM_MAX = 90e6;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data === 'oublie') { KEY = null; MAN = null; MEM.clear(); memTaille = 0; } });

function idb(mode, fn) {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('calendrier', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cle');
    r.onerror = () => ko(r.error);
    r.onsuccess = () => { const t = r.result.transaction('cle', mode); const q = fn(t.objectStore('cle')); t.oncomplete = () => ok(q && q.result); t.onerror = () => ko(t.error); };
  });
}
async function cle() {
  if (KEY) return KEY;
  const raw = await idb('readonly', (s) => s.get('k')).catch(() => null);
  if (!raw) return null;
  KEY = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return KEY;
}
async function dechiffre(buf) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, await cle(), new Uint8Array(buf, 12));
}
async function sommaire(frais) {
  if (MAN && !frais && Date.now() - MAN_AT < 300e3) return MAN;
  const r = await fetch(BASE + 'c/m.bin', { cache: 'no-cache' });
  if (!r.ok) throw new Error('sommaire');
  MAN = JSON.parse(new TextDecoder().decode(await dechiffre(await r.arrayBuffer()))); MAN_AT = Date.now();
  return MAN;
}
function garde(p, id, buf) {
  MEM.set(p, { id, buf }); memTaille += buf.byteLength;
  for (const [k, v] of MEM) { if (memTaille <= MEM_MAX || k === p) break; MEM.delete(k); memTaille -= v.buf.byteLength; }
}

self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (u.origin !== SCOPE.origin || req.method !== 'GET' || !u.pathname.startsWith(BASE)) return;
  let p = decodeURIComponent(u.pathname.slice(BASE.length));
  if (p === '' || p.endsWith('/')) p += 'index.html';
  if (PUBLIC.test(p)) return;
  e.respondWith(sers(req, p));
});

async function sers(req, p) {
  try {
    if (!(await cle())) return fetch(req);
    const nav = req.mode === 'navigate';
    const it = (await sommaire(nav))[p];
    if (!it) return fetch(req);
    let m = MEM.get(p);
    if (!m || m.id !== it.id || nav) {
      const r = await fetch(BASE + 'c/' + it.id + '.bin', { cache: nav ? 'no-cache' : 'default' });
      if (!r.ok) return fetch(req);
      m = { id: it.id, buf: await dechiffre(await r.arrayBuffer()) };
      if (!nav) garde(p, it.id, m.buf);
    }
    const buf = m.buf, n = buf.byteLength;
    const h = { 'Content-Type': it.t, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
    if (range && (range[1] || range[2])) {
      let a, b;
      if (range[1] === '') { a = Math.max(0, n - Number(range[2])); b = n - 1; }
      else { a = Number(range[1]); b = range[2] === '' ? n - 1 : Math.min(n - 1, Number(range[2])); }
      if (a >= n || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
      return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': String(b - a + 1) } });
    }
    return new Response(buf, { status: 200, headers: { ...h, 'Content-Length': String(n) } });
  } catch (err) {
    // clé périmée (mot de passe changé) ou réseau : on retombe sur le serveur, donc sur l'écran de mot de passe
    return fetch(req);
  }
}
