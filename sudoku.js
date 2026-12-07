/* Sudoku partagé : la case 9 (Léa) et la page de suivi (le chrono à battre)
   utilisent exactement la même grille et la même interface, pour un duel équitable. */

export const GRILLES = {
  // La vraie grille du duel : ne pas la modifier une fois ton temps enregistré.
  duel: {
    p: '010900458805317060020000000200409700400100630178063504700031905631590840592700310',
    s: '317926458845317269926845173263459781459178632178263594784631925631592847592784316',
  },
  // Grille d'entraînement : utilisée sur la page de test, pour ne pas dévoiler la vraie.
  entrainement: {
    p: '843600290200403056100700030506097301980034060000056070001960083000370415738501620',
    s: '843615297279483156165729834526897341987134562314256978451962783692378415738541629',
  },
};

/* 134 567 ms → « 2:14 » ; précis → « 2 min 14,5 s » */
export function fmt(ms, precis = false){
  ms = Math.max(0, ms || 0);
  const m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000), d = Math.floor(ms % 1000 / 100);
  if (!precis) return m + ':' + String(s).padStart(2, '0');
  return (m ? m + ' min ' : '') + (m ? String(s).padStart(2, '0') : s) + ',' + d + ' s';
}

const CSS = `
.sdk{--ink:#1b2240;--mine:#2456c9;--paper:#fbf6ea;--gold:#d9a441;width:100%;display:flex;flex-direction:column;align-items:center;gap:clamp(10px,2.2vh,18px);
  font-family:"Helvetica Neue",Helvetica,Inter,Arial,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.sdk-grid{position:relative;display:grid;grid-template-columns:repeat(9,1fr);width:100%;aspect-ratio:1;background:var(--paper);border:2.5px solid var(--ink);border-radius:14px;overflow:hidden;
  box-shadow:0 18px 50px rgba(0,0,0,.45),0 0 0 6px rgba(255,255,255,.06);touch-action:manipulation}
.sdk-c{position:relative;display:grid;place-items:center;min-width:0;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;outline-offset:-2px;border-right:1px solid rgba(27,34,64,.18);border-bottom:1px solid rgba(27,34,64,.18);
  background:transparent;font:700 clamp(20px,6.4vw,32px)/1 "Cormorant Garamond",Georgia,serif;color:var(--mine);cursor:pointer;transition:background-color .12s}
.sdk-c:nth-child(9n){border-right:0}.sdk-c:nth-child(n+73){border-bottom:0}
.sdk-c:nth-child(9n+3),.sdk-c:nth-child(9n+6){border-right:2.5px solid var(--ink)}
.sdk-c:nth-child(n+19):nth-child(-n+27),.sdk-c:nth-child(n+46):nth-child(-n+54){border-bottom:2.5px solid var(--ink)}
.sdk-c.g{color:var(--ink);cursor:default}
.sdk-c.zone{background:rgba(27,34,64,.055)}
.sdk-c.meme{background:rgba(217,164,65,.28)}
.sdk-c.sel{background:rgba(217,164,65,.55)!important}
.sdk-c.faux{color:#e0193a;background:rgba(224,25,58,.12)}
.sdk-c.pose{animation:sdkPose .28s cubic-bezier(.2,1.6,.4,1)}
@keyframes sdkPose{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
.sdk-grid.fini .sdk-c{animation:sdkWave .9s ease both;animation-delay:calc(var(--d) * 28ms)}
@keyframes sdkWave{40%{background:rgba(217,164,65,.6);transform:scale(1.08)}}
.sdk-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:clamp(6px,1.6vw,10px);width:100%}
.sdk-pad button{position:relative;margin:0;padding:0;height:clamp(50px,7.4vh,62px);border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.1);color:#fff;
  font:700 clamp(24px,6.6vw,30px)/1 "Cormorant Garamond",Georgia,serif;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:transform .1s,background-color .15s,opacity .3s;touch-action:manipulation}
.sdk-pad button:active{transform:scale(.92);background:rgba(217,164,65,.45)}
.sdk-pad button small{position:absolute;right:7px;top:5px;font:600 10px "Helvetica Neue",Helvetica,Inter,Arial,sans-serif;opacity:.6}
.sdk-pad button.ok{opacity:.28}
.sdk-pad .eff{font:600 13px "Helvetica Neue",Helvetica,Inter,Arial,sans-serif;letter-spacing:.02em}
.sdk-pad button:focus-visible,.sdk-c:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
.sdk-count{position:fixed;inset:0;z-index:40;display:grid;place-items:center;pointer-events:none;font:700 clamp(140px,34vw,260px)/1 "Cormorant Garamond",Georgia,serif;color:#fff;
  text-shadow:0 0 50px rgba(242,199,110,.8),0 10px 40px rgba(0,0,0,.6)}
.sdk-count span{animation:sdkCount .9s cubic-bezier(.2,.9,.3,1) both}
@keyframes sdkCount{from{transform:scale(2.2);opacity:0}30%{opacity:1}to{transform:scale(.7);opacity:0}}
`;
function injectCss(){
  if (document.getElementById('sdk-css')) return;
  const st = document.createElement('style'); st.id = 'sdk-css'; st.textContent = CSS; document.head.appendChild(st);
}

/* 3, 2, 1… (la promesse se résout au « Go ») */
export function compteARebours(onTick){
  injectCss();
  const el = document.createElement('div'); el.className = 'sdk-count'; document.body.appendChild(el);
  return new Promise((res) => {
    const seq = ['3', '2', '1', 'Go !']; let i = 0;
    const step = () => {
      if (i === seq.length){ el.remove(); res(); return; }
      el.innerHTML = ''; const s = document.createElement('span'); s.textContent = seq[i]; if (i === 3) s.style.fontSize = '.55em'; el.appendChild(s);
      onTick?.(i); i++; setTimeout(step, i === seq.length ? 450 : 800);
    };
    step();
  });
}

/* Monte une partie dans « host ».
   opts : grille ('duel' | 'entrainement'), debut (timestamp du départ du chrono), valeurs (81 chiffres sauvegardés),
   chrono (élément où afficher le temps), onChange(valeurs), onFini(ms), son { pose(n), faute(), fini() } */
export function creerSudoku(host, opts){
  injectCss();
  const G = GRILLES[opts.grille] || GRILLES.duel;
  const P = [...G.p].map(Number), S = [...G.s].map(Number);
  const V = opts.valeurs && opts.valeurs.length === 81 ? opts.valeurs.slice() : P.slice();
  P.forEach((v, i) => { if (v) V[i] = v; });
  const root = document.createElement('div'); root.className = 'sdk';
  const grid = document.createElement('div'); grid.className = 'sdk-grid'; grid.setAttribute('role', 'grid'); grid.setAttribute('aria-label', 'Grille de sudoku');
  const pad = document.createElement('div'); pad.className = 'sdk-pad';
  root.append(grid, pad); host.innerHTML = ''; host.appendChild(root);
  const cells = [];
  for (let i = 0; i < 81; i++){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sdk-c' + (P[i] ? ' g' : '');
    const r = Math.floor(i / 9), c = i % 9; b.style.setProperty('--d', r + c);
    b.setAttribute('aria-label', `Ligne ${r + 1}, colonne ${c + 1}`);
    b.onpointerdown = (e) => { e.preventDefault(); choisir(i); };
    b.onclick = () => choisir(i);
    grid.appendChild(b); cells.push(b);
  }
  const keys = [];
  for (let n = 1; n <= 10; n++){
    const b = document.createElement('button'); b.type = 'button';
    if (n === 10){ b.className = 'eff'; b.textContent = 'Effacer'; b.setAttribute('aria-label', 'Effacer la case'); }
    else { b.innerHTML = n + '<small></small>'; b.setAttribute('aria-label', 'Chiffre ' + n); }
    b.onpointerdown = (e) => { e.preventDefault(); saisir(n === 10 ? 0 : n); };
    b.onclick = (e) => { if (e.detail === 0) saisir(n === 10 ? 0 : n); };   // clavier / lecteur d'écran
    pad.appendChild(b); keys.push(b);
  }
  let sel = P.findIndex(v => !v), fini = false, timer = 0;
  const peer = (a, b) => { const ra = Math.floor(a / 9), ca = a % 9, rb = Math.floor(b / 9), cb = b % 9; return ra === rb || ca === cb || (Math.floor(ra / 3) === Math.floor(rb / 3) && Math.floor(ca / 3) === Math.floor(cb / 3)); };
  function dessiner(){
    const n = sel >= 0 ? V[sel] : 0;
    for (let i = 0; i < 81; i++){
      const b = cells[i], v = V[i];
      if (b.textContent !== (v ? String(v) : '')) b.textContent = v ? v : '';
      const faux = v && !P[i] && cells.some((_, j) => j !== i && V[j] === v && peer(i, j));
      b.classList.toggle('faux', !!faux);
      b.classList.toggle('sel', i === sel);
      b.classList.toggle('zone', sel >= 0 && i !== sel && peer(i, sel));
      b.classList.toggle('meme', !!n && v === n && i !== sel);
    }
    for (let d = 1; d <= 9; d++){
      const reste = 9 - V.filter(v => v === d).length;
      keys[d - 1].classList.toggle('ok', reste <= 0); keys[d - 1].querySelector('small').textContent = reste > 0 ? reste : '';
    }
  }
  function choisir(i){ if (fini) return; sel = i; dessiner(); }
  function saisir(n){
    if (fini || sel < 0 || P[sel]) return;
    if (V[sel] === n) n = 0;
    V[sel] = n; dessiner();
    if (n){ cells[sel].classList.remove('pose'); void cells[sel].offsetWidth; cells[sel].classList.add('pose'); }
    if (n && cells[sel].classList.contains('faux')) opts.son?.faute?.(); else if (n) opts.son?.pose?.(n);
    opts.onChange?.(V.slice());
    if (V.every((v, i) => v === S[i])) terminer();
  }
  function terminer(){
    fini = true; const ms = Date.now() - opts.debut; clearInterval(timer);
    if (opts.chrono) opts.chrono.textContent = fmt(ms);
    sel = -1; dessiner(); grid.classList.add('fini'); opts.son?.fini?.();
    setTimeout(() => opts.onFini?.(ms), 1100);
  }
  function clavier(e){
    if (fini || !root.isConnected) return;
    if (/^[1-9]$/.test(e.key)){ saisir(+e.key); e.preventDefault(); return; }
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0'){ saisir(0); e.preventDefault(); return; }
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
    if (mv){ e.preventDefault(); let i = sel < 0 ? 40 : sel + mv; if (mv === -1 && sel % 9 === 0) i = sel + 8; if (mv === 1 && sel % 9 === 8) i = sel - 8; sel = (i + 81) % 81; dessiner(); }
  }
  addEventListener('keydown', clavier);
  const tick = () => { if (opts.chrono) opts.chrono.textContent = fmt(Date.now() - opts.debut); };
  tick(); timer = setInterval(tick, 250);
  dessiner();
  if (V.every((v, i) => v === S[i])) terminer();
  return { detruire(){ clearInterval(timer); removeEventListener('keydown', clavier); root.remove(); }, get fini(){ return fini; } };
}
