// Navigateur du calendrier de Léa : lecture d'une page produit (+ recherche de secours).
// GET ?url=...     -> infos de la page (titre, images, prix, description, produits, liens)
// GET ?url=...&full=1 -> pareil + le HTML de la vraie page, nettoyé (sans scripts), pour l'afficher dans le téléphone
// GET ?q=...&s=0   -> résultats de recherche (DuckDuckGo ; bloqué depuis les serveurs de fonctions, la page passe par la base)

const ALLOWED_ORIGINS = ['https://m4t-1a5.github.io', 'http://localhost:8765', 'http://127.0.0.1:5500', 'http://localhost:5500'];
const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const UA_DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MAX_BYTES = 4_000_000;
const MAX_HTML = 3_000_000;

function cors(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'apikey, content-type, authorization, x-client-info',
    'Vary': 'Origin',
  };
}
function json(body: unknown, status: number, origin: string | null, cache = 300) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${cache}` } });
}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â', auml: 'ä', ccedil: 'ç', ocirc: 'ô', ouml: 'ö', ucirc: 'û', ugrave: 'ù', uuml: 'ü', icirc: 'î', iuml: 'ï', Eacute: 'É', Egrave: 'È', Agrave: 'À', Ccedil: 'Ç', euro: '€', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', laquo: '«', raquo: '»', ndash: '–', mdash: '—', middot: '·', bull: '•', times: '×', reg: '®', copy: '©', trade: '™' };
function decode1(s: string) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return ''; } })
    .replace(/&#(\d+);/g, (_, d) => { try { return String.fromCodePoint(+d); } catch { return ''; } })
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? ENT[n.toLowerCase()] ?? m);
}
const decode = (s: string) => decode1(decode1(s));
const strip = (s: string) => decode(s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function isPrivateHost(h: string) {
  h = h.toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.lan')) return true;
  if (h.includes(':')) return true;
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b] = [+m[1], +m[2]];
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) return true;
  }
  return false;
}
async function safeUrl(raw: string) {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  if (u.port && !['80', '443'].includes(u.port)) return null;
  if (isPrivateHost(u.hostname)) return null;
  try {
    // @ts-ignore : Deno.resolveDns peut ne pas exister partout
    const ips: string[] = await Deno.resolveDns(u.hostname, 'A');
    if (ips.some((ip) => isPrivateHost(ip))) return null;
  } catch { /* résolution indisponible : on continue */ }
  return u;
}

async function fetchText(url: string, init: RequestInit = {}, ua = UA_MOBILE) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    let current = url; let res: Response | null = null;
    for (let hop = 0; hop < 5; hop++) {
      const u = await safeUrl(current);
      if (!u) throw new Error('adresse refusée');
      res = await fetch(u.toString(), { ...init, redirect: 'manual', signal: ctrl.signal, headers: { 'User-Agent': ua, 'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.6', ...(init.headers || {}) } });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) { current = new URL(loc, u).toString(); init = { headers: init.headers }; continue; }
      break;
    }
    if (!res) throw new Error('pas de réponse');
    const reader = res.body?.getReader(); let size = 0; const chunks: Uint8Array[] = [];
    if (reader) { while (true) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); size += value.length; if (size > MAX_BYTES) { try { await reader.cancel(); } catch { /* */ } break; } } }
    const buf = new Uint8Array(Math.min(size, MAX_BYTES)); let o = 0;
    for (const c of chunks) { const n = Math.min(c.length, buf.length - o); if (n <= 0) break; buf.set(c.subarray(0, n), o); o += n; }
    const ct = res.headers.get('content-type') || '';
    const cs = (ct.match(/charset=([\w-]+)/i)?.[1] || 'utf-8').toLowerCase();
    let text: string; try { text = new TextDecoder(cs).decode(buf); } catch { text = new TextDecoder().decode(buf); }
    return { status: res.status, url: current, text, type: ct };
  } finally { clearTimeout(t); }
}

type Result = { title: string; url: string; snippet: string; site: string };
function cleanHref(h: string) {
  let href = decode(h);
  const ud = href.match(/[?&]uddg=([^&]+)/); if (ud) href = decodeURIComponent(ud[1]);
  if (href.startsWith('//')) href = 'https:' + href;
  return href;
}
function siteOf(u: string) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }
function parseHtmlResults(html: string): Result[] {
  const out: Result[] = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]*?)(?=<a[^>]+class="result__a"|$)/gi; let m;
  while ((m = re.exec(html)) && out.length < 15) {
    const href = cleanHref(m[1]);
    if (!/^https?:\/\//.test(href) || /duckduckgo\.com\/y\.js|\/\/duckduckgo\.com\//.test(href)) continue;
    const sn = m[3].match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|td)>/i);
    out.push({ title: strip(m[2]), url: href, snippet: sn ? strip(sn[1]) : '', site: siteOf(href) });
  }
  return out;
}
async function search(q: string, s: number) {
  const r = await fetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}&kl=fr-fr${s ? `&s=${s}&dc=${s + 1}` : ''}`, {}, UA_DESKTOP);
  return { results: parseHtmlResults(r.text) };
}

function meta(html: string, keys: string[]) {
  for (const k of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']+)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${k}["']`, 'i');
    const m = html.match(re1) || html.match(re2); if (m) return decode(m[1]).trim();
  }
  return '';
}
function jsonLdNodes(html: string) {
  const prods: any[] = []; const lists: any[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi; let m;
  const isT = (n: any, t: string) => n && (n['@type'] === t || (Array.isArray(n['@type']) && n['@type'].includes(t)));
  const walk = (n: any) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; }
    if (isT(n, 'Product')) prods.push(n); if (isT(n, 'ItemList')) lists.push(n);
    if (n['@graph']) walk(n['@graph']); if (n.mainEntity) walk(n.mainEntity);
  };
  while ((m = re.exec(html))) { try { walk(JSON.parse(m[1].trim())); } catch { /* json invalide */ } }
  return { prods, lists };
}
const toArr = (x: any) => (Array.isArray(x) ? x : x ? [x] : []);
function imgUrl(x: any): string { if (!x) return ''; if (typeof x === 'string') return x; if (Array.isArray(x)) return imgUrl(x[0]); if (x.url) return String(x.url); if (x.contentUrl) return String(x.contentUrl); return ''; }
function offerOf(p: any) {
  const offers = toArr(p?.offers).flatMap((o: any) => (o && o['@type'] === 'AggregateOffer' ? [o, ...toArr(o.offers)] : [o]));
  const off = offers.find((o: any) => o && (o.price || o.lowPrice)) || {};
  return { price: off.price ?? off.lowPrice ?? '', currency: off.priceCurrency || '' };
}

// HTML de la vraie page, rendu inoffensif : plus aucun script, cadre, redirection ni gestionnaire d'événement.
function sanitize(html: string) {
  let h = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/<(iframe|frameset|object|template)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(?:iframe|frame|object|embed|base|portal)\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?(?:refresh|content-security-policy|x-frame-options|set-cookie)[^>]*>/gi, '')
    .replace(/<link\b[^>]*\brel\s*=\s*["']?(?:preload|modulepreload|prefetch|prerender|manifest|serviceworker)\b[^>]*>/gi, '');
  h = h.replace(/<[a-zA-Z][^>]*>/g, (tag) => tag
    .replace(/\s(?:on[a-z]+|integrity|crossorigin|nonce)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '')
    .replace(/\s(href|src|action|formaction|xlink:href)\s*=\s*(["']?)\s*(?:javascript|vbscript|data:text\/html)[^"'>\s]*\2/gi, ' $1="#"'));
  return h;
}
function textLength(html: string) {
  const body = html.match(/<body[\s\S]*$/i)?.[0] || html;
  return strip(body.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')).length;
}

async function page(raw: string, full = false) {
  const r = await fetchText(raw);
  const base = new URL(r.url);
  const abs = (u: string) => { try { return new URL(decode(u), base).toString(); } catch { return ''; } };
  const site0 = base.hostname.replace(/^www\./, '');
  if (r.status >= 400 || (r.type && !/html|xml/i.test(r.type))) return { ok: false, status: r.status, url: r.url, site: site0 };
  const html = r.text;
  const head = html.slice(0, 400_000);
  const { prods, lists } = jsonLdNodes(html);
  const listed: { n: string; u: string; i: string; p: string; c: string }[] = [];
  const pushP = (p: any, url?: string) => {
    const n = p?.name ? strip(String(p.name)) : ''; const u = abs(String(url || p?.url || p?.offers?.url || ''));
    if (!n || !u || listed.some((x) => x.u === u)) return;
    const o = offerOf(p); listed.push({ n: n.slice(0, 120), u, i: abs(imgUrl(p.image)), p: o.price ? String(o.price) : '', c: o.currency });
  };
  for (const l of lists) for (const it of toArr(l.itemListElement)) { if (it?.item && typeof it.item === 'object') pushP(it.item, it.item.url || it.url); else if (it?.name) pushP(it, it.url); }
  if (prods.length > 1) prods.forEach((p) => pushP(p));
  const pickImg = (tag: string) => {
    for (const at of ['data-src', 'data-original', 'data-lazy-src', 'src', 'data-srcset', 'srcset']) {
      const mm = tag.match(new RegExp(`\\s${at}=["']([^"']+)["']`, 'i')); if (!mm) continue;
      const first = decode(mm[1]).split(',')[0].trim().split(/\s+/)[0]; const u = abs(first);
      if (/^https?:/.test(u) && !/\.svg(\?|$)|logo|icon|sprite|pixel|placeholder|blank|loader/i.test(u)) return u;
    }
    return '';
  };
  const productUrl = /\/(dp|gp\/product|p|produit|produits|product|products|item|itm|article|fiche)\//i.test(base.pathname) || /\/a\d{5,}/.test(base.pathname);
  const listingUrl = /\/(c|category|categorie|categories|collections?|catalog|catalogue|rayon|univers|search|recherche|s)\//i.test(base.pathname) || /[?&](q|query|search|k|keyword)=/i.test(base.search);
  const micro: typeof listed = [];
  const parts = html.split(/itemtype=["']https?:\/\/schema\.org\/Product["']/i).slice(1);
  for (const seg0 of parts) {
    if (micro.length >= 24) break;
    const seg = seg0.slice(0, 8000);
    const href = seg.match(/<a[^>]+href=["']([^"'#]+)["']/i)?.[1]; const u = href ? abs(href) : ''; if (!u || u === r.url) continue;
    const tag = seg.match(/<img[^>]*>/i)?.[0] || ''; const img = tag ? pickImg(tag) : '';
    let n = decode(seg.match(/itemprop=["']name["'][^>]*content=["']([^"']+)["']/i)?.[1] || '') || strip(seg.match(/itemprop=["']name["'][^>]*>([\s\S]*?)<\//i)?.[1] || '');
    if (!n) n = decode(tag.match(/\s(?:alt|title)=["']([^"']*)["']/i)?.[1] || '').replace(/\s*\|.*$/, '').trim();
    if (!n || n.length < 3 || micro.some((x) => x.u === u)) continue;
    const pr = seg.match(/itemprop=["']price["'][^>]*content=["']([\d.,]+)["']/i)?.[1] || strip(seg).match(/(\d{1,5}(?:[.,]\d{2})?)\s?€/)?.[1] || '';
    micro.push({ n: n.slice(0, 120), u, i: img, p: pr.replace(',', '.'), c: pr ? 'EUR' : '' });
  }
  if (micro.length >= 3 && (listingUrl || (prods.length !== 1 && !productUrl))) { listed.length = 0; listed.push(...micro); }
  if ((listingUrl || (prods.length !== 1 && !productUrl)) && listed.length < 3) {
    const reA = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,5000}?)<\/a>/gi; let mm;
    const cards: typeof listed = [];
    while ((mm = reA.exec(html)) && cards.length < 24) {
      const inner = mm[2]; const tag = inner.match(/<img[^>]*>/i)?.[0]; if (!tag) continue;
      const u = abs(mm[1]); if (!u || u === r.url) continue;
      let h = ''; try { h = new URL(u).hostname; } catch { continue; }
      if (h !== base.hostname || /(login|connexion|compte|account|cart|panier|checkout|cookie|newsletter|wishlist|magasins|store-locator)/i.test(u)) continue;
      const img = pickImg(tag); if (!img) continue;
      const alt = decode(tag.match(/\salt=["']([^"']*)["']/i)?.[1] || '').trim(); const txt = strip(inner);
      const n = (alt.length >= 4 ? alt : txt).slice(0, 120); if (n.length < 4) continue;
      if (cards.some((x) => x.u === u) || listed.some((x) => x.u === u)) continue;
      const pm = txt.match(/(\d{1,5}(?:[.,]\d{2})?)\s?€/);
      cards.push({ n, u, i: img, p: pm ? pm[1].replace(',', '.') : '', c: pm ? 'EUR' : '' });
    }
    if (cards.length >= 3) listed.push(...cards.slice(0, 24 - listed.length));
  }
  const single = listed.length >= 3 ? null : prods.length >= 1 ? prods[0] : null;
  const o = offerOf(single);
  let price = o.price; let currency = o.currency;
  if (!price && !listed.length) { price = meta(head, ['product:price:amount', 'og:price:amount', 'price']); currency = currency || meta(head, ['product:price:currency', 'og:price:currency', 'priceCurrency']); }
  if (!price && !listed.length) {
    const off = html.match(/class=["']a-offscreen["'][^>]*>\s*([^<]{1,20})</i)?.[1] || html.match(/itemprop=["']price["'][^>]*content=["']([\d.,]+)["']/i)?.[1] || '';
    const pm = decode(off).match(/(\d[\d\s .]*[.,]?\d*)/); if (pm) { price = pm[1].replace(/[\s ]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); currency = currency || 'EUR'; }
  }
  const extraImgs: string[] = [];
  for (const mm of html.matchAll(/"hiRes"\s*:\s*"(https:[^"]+)"/g)) { if (extraImgs.length >= 5) break; if (!extraImgs.includes(mm[1])) extraImgs.push(mm[1]); }
  const land = html.match(/id=["']landingImage["'][^>]*>/i)?.[0]; if (land) { const hi = land.match(/data-old-hires=["']([^"']+)["']/i)?.[1] || land.match(/\ssrc=["'](https:[^"']+)["']/i)?.[1]; if (hi) extraImgs.unshift(decode(hi)); }
  const images = [...extraImgs, ...toArr(single?.image).map(imgUrl), meta(head, ['og:image', 'og:image:url', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'])]
    .filter(Boolean).map(abs).filter((u, i, a) => u && /^https?:/.test(u) && a.indexOf(u) === i).slice(0, 6);
  if (images.length < 2 && !listed.length) {
    const re = /<img[^>]+(?:data-src|src)=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["'][^>]*>/gi; let m;
    while ((m = re.exec(html)) && images.length < 6) { const u = abs(m[1]); if (u && !/logo|icon|sprite|pixel|tracking|placeholder|badge|flag|payment/i.test(u) && !images.includes(u)) images.push(u); }
  }
  const title = (single?.name ? strip(String(single.name)) : '') || meta(head, ['og:title', 'twitter:title']) || strip(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  const description = (single?.description ? strip(String(single.description)) : '') || meta(head, ['og:description', 'description', 'twitter:description']);
  const site = meta(head, ['og:site_name', 'application-name']) || site0;
  const brand = typeof single?.brand === 'string' ? single.brand : single?.brand?.name || '';
  const links: { t: string; u: string }[] = []; const seen = new Set<string>(listed.map((x) => x.u));
  const re = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi; let m;
  while ((m = re.exec(html)) && links.length < 40) {
    const u = abs(m[1]); if (!u || seen.has(u)) continue;
    let h = ''; try { h = new URL(u).hostname; } catch { continue; }
    if (h !== base.hostname || u === r.url) continue;
    const t = strip(m[2]).slice(0, 90);
    if (t.length < 4 || /^(cookies?|connexion|se connecter|login|panier|cart|mon compte|compte|account|menu|fermer|close|aide|faq)$/i.test(t)) continue;
    if (/\.(pdf|jpg|png|zip)$/i.test(u) || /(login|connexion|compte|account|cart|panier|checkout|cookie|privacy|cgv|mentions|newsletter|wishlist|store-locator|magasins)/i.test(u)) continue;
    seen.add(u); links.push({ t, u });
  }
  const isProduct = (!!single || (productUrl && !listingUrl)) && listed.length < 2;
  const out: Record<string, unknown> = { ok: true, url: r.url, site, title: title.slice(0, 200), description: description.slice(0, 600), images, price: price ? String(price) : '', currency, brand, isProduct, products: listed.slice(0, 24), links };
  if (full) {
    const clean = sanitize(html);
    out.textLen = textLength(clean);
    if (clean.length <= MAX_HTML) out.html = clean;
  }
  return out;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ error: 'origine refusée' }, 403, origin, 0);
  const u = new URL(req.url);
  try {
    const q = (u.searchParams.get('q') || '').trim();
    const target = (u.searchParams.get('url') || '').trim();
    if (q) {
      if (q.length > 200) return json({ error: 'recherche trop longue' }, 400, origin, 0);
      const s = Math.max(0, Math.min(90, +(u.searchParams.get('s') || 0)));
      return json(await search(q, s), 200, origin, 0);
    }
    if (target) return json(await page(target, u.searchParams.get('full') === '1'), 200, origin);
    return json({ error: 'paramètre q ou url attendu' }, 400, origin, 0);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e).slice(0, 200) }, 200, origin, 0);
  }
});
