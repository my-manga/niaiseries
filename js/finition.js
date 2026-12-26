/* Finition commune aux jeux de Folleries : jetons des joueurs, pointage qui bouge, podium, confettis, sons et vibrations.
   Copie exacte dans chaque jeu (js/finition.js + finition.css + langues/finition.fr-CA.js). Chaque jeu garde son look :
   il donne ses couleurs dans son style.css avec les variables --fx-… .
   Rien ici touche aux règles, au pointage ou au réseau : sans ce fichier, le jeu marche pareil, juste moins beau.
   Le mouvement s'éteint tout seul si le cell demande moins d'animations, et le son avec le bouton du haut. */
(() => {
const TEXTES = self.FOLLERIES_FINITION_TEXTES || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calme = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return true; } };
const bouge = () => !!Element.prototype.animate && !calme();

// ---------- les jetons : une couleur et une lettre par joueur, les mêmes dans tous les écrans ----------
const COULEURS = ['#ffd23f', '#ff7a45', '#4cc9f0', '#ff8ac6', '#8ee06b', '#b59bff', '#ffffff', '#3ddbb0', '#ff5d6c', '#d9a066'];
let connus = new Map();
const cle = n => String(n ?? '').trim().toLowerCase();
const lettres = n => [...String(n ?? '').trim()];
// noms : la gang, dans l'ordre d'arrivée. Deux joueurs avec la même première lettre en montrent deux.
function gang(noms) {
  const debut = noms.map(n => (lettres(n)[0] || '?').toUpperCase()); connus = new Map();
  noms.forEach((n, i) => { const l = lettres(n), double = debut.filter(x => x === debut[i]).length > 1 && l[1] && /\p{L}|\p{N}/u.test(l[1]); connus.set(cle(n), { c: COULEURS[i % COULEURS.length], l: debut[i] + (double ? l[1].toLowerCase() : '') }); });
}
const jeton = (nom, cls = '') => { const x = connus.get(cle(nom)) || { c: '#d8d8d8', l: (lettres(nom)[0] || '?').toUpperCase() }; return `<span class="fx-jeton ${cls}" data-l="${esc(x.l)}" style="--j:${x.c}" aria-hidden="true"></span>`; };
// liste : [{n, fait, absent, moi}]
const puces = (liste, cls = '') => `<ul class="fx-gang ${cls}">${liste.map((p, i) => `<li class="${p.absent ? 'fx-absent' : p.attend ? 'fx-attend' : p.fait ? 'fx-fait' : ''} ${p.moi ? 'fx-moi' : ''}" style="--i:${i}">${jeton(p.n)}${esc(p.n)}${p.fait ? ' ✓' : ''}</li>`).join('')}</ul>`;
const votants = noms => `<span class="fx-votants">${noms.map((n, i) => `<span style="--i:${i}">${jeton(n)}${esc(n)}</span>`).join('')}</span>`;
// l’adresse du jeu se coupe à la barre, jamais au milieu d’un mot
const site = u => `<b class="fx-site">${String(u).split(/(?=\/.)/).map(x => `<span>${esc(x)}</span>`).join('<wbr>')}</b>`;
const pile = noms => `<span class="fx-pile" aria-hidden="true">${noms.map(n => jeton(n)).join('')}</span>`;

// ---------- le pointage ----------
// pl : [{n, s, d, k}] ; s est déjà le nouveau total, d ce qui vient d'être gagné. nb écrit les nombres.
function rangs(pl, { cls = '', moi, nb = String, depuis = 1 } = {}) {
  const l = pl.slice().sort((a, b) => b.s - a.s), avant = pl.slice().sort((a, b) => (b.s - (b.d || 0)) - (a.s - (a.d || 0))), max = Math.max(1, ...pl.map(p => p.s));
  return `<ol class="fx-rangs ${cls}">${l.map(p => { const r = l.findIndex(x => x.s === p.s) + 1; if (r < depuis) return '';
    return `<li class="${p.k && p.k === moi ? 'fx-moi' : ''} ${r === 1 && p.s ? 'fx-tete' : ''}" data-s="${+p.s || 0}" data-d="${+p.d || 0}" data-avant="${avant.indexOf(p)}"><i class="fx-ligne" style="width:${100 * p.s / max}%"></i><b class="fx-rang">${r}</b>${jeton(p.n)}<span class="fx-nom">${esc(p.n)}</span>${p.d ? `<b class="fx-plus">+${esc(nb(p.d))}</b>` : ''}<span class="fx-tot">${esc(nb(p.s))}</span></li>`; }).join('')}</ol>`;
}
const COURONNE = '<svg class="fx-couronne" viewBox="0 0 60 40" aria-hidden="true"><path d="M5 35L2 9l15 12L30 3l13 18L58 9l-3 26z" fill="#ffd23f" stroke="#1a1016" stroke-width="4" stroke-linejoin="round"/><circle cx="30" cy="27" r="3.5" fill="#ff5d6c"/></svg>';
// Le podium : les trois premiers montent un à la fois, du 3e au 1er. Le reste de la gang est dessous.
function podium(pl, { moi, nb = String, titre = '', cls = '' } = {}) {
  const l = pl.slice().sort((a, b) => b.s - a.s).map(p => ({ ...p })); l.forEach(p => { p.r = l.findIndex(x => x.s === p.s) + 1; });
  const t = l.slice(0, 3), ordre = t.length > 2 ? [t[1], t[0], t[2]] : t, suite = l.slice(3);
  return `<section class="fx-podium ${cls}">${titre}<ol class="fx-marches">${ordre.map(p => { const i = t.indexOf(p); return `<li class="fx-m${p.r} ${p.k && p.k === moi ? 'fx-moi' : ''}" style="--o:${t.length - 1 - i};order:${ordre.indexOf(p)}">${p.r === 1 ? COURONNE : ''}${jeton(p.n, 'fx-gros')}<span class="fx-nom">${esc(p.n)}</span><b class="fx-tot">${esc(nb(p.s))}</b><div class="fx-marche"><span>${p.r}</span></div></li>`; }).join('')}</ol>
${suite.length ? `<ol class="fx-rangs fx-suite">${suite.map(p => `<li class="${p.k && p.k === moi ? 'fx-moi' : ''}"><b class="fx-rang">${p.r}</b>${jeton(p.n)}<span class="fx-nom">${esc(p.n)}</span><span class="fx-tot">${esc(nb(p.s))}</span></li>`).join('')}</ol>` : ''}</section>`;
}

// ---------- les tuiles de l'accueil ----------
const ICONES = {
  creer: '<rect x="4" y="10" width="13" height="24" rx="3"/><rect x="31" y="10" width="13" height="24" rx="3"/><rect x="16" y="5" width="16" height="32" rx="4" class="p"/><path d="M24 15v11M18.500 20.500h11"/>',
  joindre: '<path d="M6 16V8a2 2 0 0 1 2-2h8M32 6h8a2 2 0 0 1 2 2v8M42 32v8a2 2 0 0 1-2 2h-8M16 42H8a2 2 0 0 1-2-2v-8"/><rect x="14" y="14" width="8" height="8" class="p"/><rect x="26" y="14" width="8" height="8" class="p"/><rect x="14" y="26" width="8" height="8" class="p"/><path d="M27 27h2v2h-2zM33 33h1v1h-1zM33 27h1M27 34h1"/>',
  tele: '<rect x="4" y="9" width="40" height="26" rx="4" class="p"/><path d="M16 42h16M24 35v7M15 4l9 5 9-5"/>',
  un: '<rect x="15" y="8" width="18" height="32" rx="4" class="p"/><path d="M8 16a18 18 0 0 0 0 16M8 32l-4-3M8 32l3-4M40 32a18 18 0 0 0 0-16M40 16l4 3M40 16l-3 4"/>',
};
const T = (langue, k) => (TEXTES[langue] || Object.values(TEXTES)[0] || {})[k] ?? k;
const tuiles = (langue, a, cls = {}) => `<div class="fx-tuiles">${['creer', 'joindre', 'tele', 'un'].map((k, i) => `<button type="button" class="${i < 2 ? cls[i ? 'pale' : 'fort'] : cls.pale || ''} fx-tuile ${i < 2 ? 'fx-large' : ''}" data-a="${a[k]}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONES[k]}</svg><span><b>${esc(T(langue, 't_' + k))}</b> <small>${esc(T(langue, 't_' + k + '2'))}</small></span></button>`).join('')}</div>`;

// ---------- sons et vibrations ----------
// Un seul appareil joue les sons : la télé, sinon le cell de l'hôte. Les autres vibrent. Tout est fabriqué ici, aucun fichier à télécharger.
const CLE = 'folleries-son'; let voulu = true, ctx = null, sortie = null, role = 'joueur';
try { voulu = localStorage.getItem(CLE) !== '0'; } catch {}
function audio() {
  if (!voulu || role === 'joueur') return null;
  try {
    if (!ctx) { const A = self.AudioContext || self.webkitAudioContext; if (!A) return null; ctx = new A(); const c = ctx.createDynamicsCompressor(); sortie = ctx.createGain(); sortie.gain.value = .55; sortie.connect(c); c.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume(); return ctx.state === 'closed' ? null : ctx;
  } catch { return null; }
}
// [fréquence, départ, durée, volume, onde, fréquence d'arrivée]
function jouer(notes) {
  const c = audio(); if (!c) return; const t0 = c.currentTime + .02;
  for (const [f, d, n, v = .2, onde = 'triangle', f2] of notes) {
    const o = c.createOscillator(), g = c.createGain(); o.type = onde; o.frequency.setValueAtTime(f, t0 + d); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d + n);
    g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(v, t0 + d + .012); g.gain.exponentialRampToValueAtTime(.0008, t0 + d + n); o.connect(g); g.connect(sortie); o.start(t0 + d); o.stop(t0 + d + n + .03);
  }
}
function roulement(n) {   // roulement de tambour : du bruit qui monte
  const c = audio(); if (!c) return; const t0 = c.currentTime + .02, b = c.createBuffer(1, c.sampleRate * n, c.sampleRate), x = b.getChannelData(0), coup = c.sampleRate / 22 | 0;
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-(i % coup) / (coup * .28));
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = .7; g.gain.setValueAtTime(.12, t0); g.gain.linearRampToValueAtTime(.6, t0 + n * .92); g.gain.linearRampToValueAtTime(0, t0 + n); s.connect(f); f.connect(g); g.connect(sortie); s.start(t0);
}
const SONS = {
  arrive: () => jouer([[523, 0, .1], [784, .08, .16]]),
  part: () => jouer([[440, 0, .12, .12], [311, .1, .2, .12]]),
  manche: () => jouer([[392, 0, .12], [523, .1, .12], [659, .2, .12], [784, .3, .28]]),
  vote: () => jouer([[587, 0, .1], [587, .13, .1], [880, .26, .24]]),
  touche: () => jouer([[420, 0, .07, .16, 'sine', 820]]),
  tic: () => jouer([[1250, 0, .035, .07, 'square']]),
  temps: () => jouer([[330, 0, .16, .16, 'sawtooth', 220], [220, .16, .3, .16, 'sawtooth', 150]]),
  montre: n => { const f = 262 * 2 ** (Math.min(n || 0, 9) * 2 / 12); jouer([[f, 0, .09, .22, 'square', f * 1.5], [f * 2, .07, .2, .14]]); },
  gagne: () => jouer([[523, 0, .13], [659, .11, .13], [784, .22, .13], [1047, .33, .5, .26], [784, .33, .5, .12], [659, .33, .5, .12]]),
  double: () => jouer([[196, 0, .5, .2, 'sawtooth', 784], [784, .5, .34, .22, 'square'], [988, .5, .34, .12, 'square']]),
  points: () => jouer([0, 1, 2, 3, 4, 5, 6].map(i => [700 + i * 90, .55 + i * .075, .05, .07, 'square'])),
  fanfare: () => jouer([[392, 0, .14, .24, 'square'], [523, .14, .14, .24, 'square'], [659, .28, .14, .24, 'square'], [784, .42, .3, .24, 'square'], [659, .74, .13, .22, 'square'], [784, .88, .9, .26, 'square'], [523, .88, .9, .16], [659, .88, .9, .16], [1047, .88, .9, .14]]),
};
const son = (k, x) => SONS[k]?.(x);
const vibre = m => { if (voulu) try { navigator.vibrate?.(m); } catch {} };
const bouton = langue => `<button type="button" class="fx-son" data-fx="son" aria-pressed="${voulu}" aria-label="${esc(T(langue, 'son'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12.500 19V5L7.500 9.500z" class="p"/><path class="fx-ondes" d="M16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/><path class="fx-barree" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button>`;

// ---------- confettis et annonces ----------
let toile = null;
function confettis(n = 130, couleurs = COULEURS) {
  if (!bouge()) return; toile?.remove(); const c = toile = document.createElement('canvas'); c.className = 'fx-confettis'; const g = c.getContext('2d'); if (!g) return;
  const L = innerWidth, l = innerHeight, k = Math.min(2, devicePixelRatio || 1); c.width = L * k; c.height = l * k; g.scale(k, k); document.body.append(c);
  const p = Array.from({ length: n }, (_, i) => { const g = i % 2; return { x: g ? -8 : L + 8, y: l * (.5 + Math.random() * .25), vx: (g ? 1 : -1) * (2 + Math.random() * L / 75), vy: -(7 + Math.random() * l / 62), a: Math.random() * 6, va: (Math.random() - .5) * .35, t: 6 + Math.random() * 7, c: couleurs[i % couleurs.length], r: i % 3 }; });
  let avant = 0, age = 0; const pas = t => {
    if (!c.isConnected) return; const d = avant ? Math.min(3, (t - avant) / 16.7) : 1; avant = t; age += d; g.clearRect(0, 0, L, l);
    for (const x of p) { x.vx *= .985 ** d; x.vy += .26 * d; if (x.vy > 3.4) x.vy = 3.4; x.x += x.vx * d; x.y += x.vy * d; x.a += x.va * d; g.save(); g.globalAlpha = Math.max(0, Math.min(1, (190 - age) / 40)); g.translate(x.x, x.y); g.rotate(x.a); g.fillStyle = x.c; if (x.r) g.fillRect(-x.t / 2, -x.t / 3 * Math.cos(x.a * 2), x.t, x.t * .66 * Math.abs(Math.cos(x.a * 2)) + 1); else { g.beginPath(); g.arc(0, 0, x.t / 2.6, 0, 7); g.fill(); } g.restore(); }
    age < 190 ? requestAnimationFrame(pas) : c.remove();
  }; requestAnimationFrame(pas);
}
function annonce(app, gros, petit) {   // « Les points doublent! » : passe en avant-plan, sans bloquer les doigts
  if (!bouge()) return; document.querySelector('.fx-annonce')?.remove(); const e = document.createElement('div'); e.className = 'fx-annonce'; e.setAttribute('role', 'status');
  const s = getComputedStyle(app); for (const v of ['--fx-accent', '--fx-sur-accent', '--fx-titre']) e.style.setProperty(v, s.getPropertyValue(v));
  e.innerHTML = `<div><b>${esc(gros)}</b><span>${esc(petit)}</span></div>`; document.body.append(e); setTimeout(() => e.remove(), 2100);
}

// ---------- ce qui se passe après chaque dessin ----------
function compter(app, nb) {   // les totaux montent, les lignes s'allongent, puis tout le monde prend sa nouvelle place
  const lis = [...app.querySelectorAll('.fx-rangs li[data-s]')]; if (!lis.length || !lis.some(l => +l.dataset.d)) return;
  const max = Math.max(1, ...lis.map(l => +l.dataset.s)), pos = lis.map(l => l.offsetTop), cote = lis.map(l => l.offsetLeft), douce = 'cubic-bezier(.3,1.3,.5,1)';
  lis.forEach((l, i) => {
    const s = +l.dataset.s, d = +l.dataset.d, tot = l.querySelector('.fx-tot'), k = Math.min(+l.dataset.avant, pos.length - 1), de = pos[k] - pos[i], dx = cote[k] - cote[i];
    if (de || dx) l.animate([{ transform: `translate(${dx}px,${de}px)`, zIndex: de > 0 ? 2 : 1 }, { transform: `translate(${dx}px,${de}px) scale(${de > 0 ? 1.03 : 1})`, offset: .01 }, { transform: 'none' }], { delay: 1250, duration: 620, fill: 'backwards', easing: douce });
    l.querySelector('.fx-ligne')?.animate([{ width: 100 * (s - d) / max + '%' }, { width: 100 * s / max + '%' }], { delay: 450, duration: 700, fill: 'backwards', easing: 'ease-out' });
    l.querySelector('.fx-plus')?.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .7 }, { transform: 'none' }], { delay: 200, duration: 320, fill: 'backwards' });
    if (d && tot) { const t0 = performance.now() + 450; tot.textContent = nb(s - d); const pas = t => { if (!tot.isConnected) return; const x = Math.max(0, Math.min(1, (t - t0) / 700)); tot.textContent = nb(Math.round((s - d * (1 - x)) / 10) * 10); if (x < 1) requestAnimationFrame(pas); else tot.textContent = nb(s); }; requestAnimationFrame(pas); }
  });
}
// « deux points » et guillemets restent collés à leur mot : jamais tout seuls au début d'une ligne
function insecables(app) {
  const w = document.createTreeWalker(app, 4); for (let n; (n = w.nextNode());) { const x = n.data, y = x.replace(/ (?=[:;»!?])/g, '\u00a0').replace(/« /g, '«\u00a0'); if (y !== x && !n.parentNode.closest('textarea,script')) n.data = y; }
}
// Aucun mot coupé : un nom, un code ou un titre plus large que l'écran rapetisse. L'application Android grossit parfois tout le texte de 30 %,
// donc on mesure pour vrai au lieu de se fier à la largeur du cell.
let app_ = null;
const deborde = e => e.scrollWidth > e.clientWidth + 1;
function rentrer(app) {
  app_ = app;
  for (const e of app.querySelectorAll('h1,h2,.fx-tuile b,.big,[class*="-geant"],[class*="-codegros"],p[class*="-mot"]')) {
    e.style.fontSize = ''; e.style.overflowWrap = 'normal'; if (!e.clientWidth || !deborde(e)) continue;
    const s = getComputedStyle(e), m = parseFloat(s.paddingLeft || 0) + parseFloat(s.paddingRight || 0), k = (e.clientWidth - m) / (e.scrollWidth - m); e.style.fontSize = `calc(${s.fontSize} * ${(k * .985).toFixed(3)})`;
    for (let i = 0, t = parseFloat(s.fontSize) * k; i < 6 && deborde(e); i++) e.style.fontSize = (t *= .92) + 'px';
  }
  for (const e of app.querySelectorAll('[class$="-moi-puce"]')) { const m = e.parentNode.querySelector('[class$="-marque"]'); if (!m) continue; m.style.fontSize = e.style.display = ''; if (deborde(e) || deborde(e.parentNode)) m.style.fontSize = '.98em'; if (deborde(e.parentNode)) { m.style.fontSize = '.8em'; e.style.display = 'none'; } }
  for (const l of app.querySelectorAll('.fx-rangs,.fx-marches')) { l.classList.remove('fx-serre', 'fx-serre2'); const n = [...l.querySelectorAll('.fx-nom')]; n.forEach(e => { e.style.overflowWrap = 'normal'; }); if (n.some(deborde)) l.classList.add('fx-serre'); if (n.some(deborde)) l.classList.add('fx-serre2'); n.forEach(e => { e.style.overflowWrap = ''; }); }
}
let attente = 0; const mesurer = () => { cancelAnimationFrame(attente); attente = requestAnimationFrame(() => app_?.isConnected && rentrer(app_)); };
self.addEventListener?.('resize', mesurer); try { document.fonts?.addEventListener?.('loadingdone', mesurer); } catch {}
let minuterie = 0;
/* Après chaque dessin. neuf : c'est un nouvel écran. type : menu, salon, ecrire, vote, montre, points, fin. */
function apres(app, { neuf, type, nb = String }) {
  insecables(app); rentrer(app); clearTimeout(minuterie); app.classList.remove('fx-anime'); if (!neuf || !bouge()) return;
  void app.offsetWidth; app.classList.add('fx-anime'); minuterie = setTimeout(() => app.classList.remove('fx-anime'), type === 'fin' ? 4200 : type === 'montre' ? 2600 : 900);
  if (type === 'points') compter(app, nb);
}
/* Suit la partie d'une seconde à l'autre et joue les sons au bon moment.
   x : { role, type, ecran, n (joueurs), t (secondes), m (multiplicateur), qn, etape, final, gros, petit } */
let vu = {};
function suivre(app, x) {
  role = x.role; const a = vu; vu = x; if (!a.type || a.jeu !== x.jeu) { app.classList.toggle('fx-presse', false); return; }
  const chrono = x.type === 'ecrire' || x.type === 'vote', presse = chrono && x.t <= 10 && x.tm > 15; app.classList.toggle('fx-presse', presse);
  if (x.type === 'salon' && a.type === 'salon' && x.n !== a.n) son(x.n > a.n ? 'arrive' : 'part');
  if (x.ecran !== a.ecran) {
    if (x.qn !== a.qn && x.m !== a.m && x.m > 1 && x.qn > 1) { annonce(app, '×' + x.m, x.m === 3 ? x.final_ : x.double_); son('double'); vibre([30, 50, 90]); }
    else if (x.type === 'ecrire' && x.type !== a.type) { son('manche'); vibre(40); }
    else if (x.type === 'vote' && a.type !== 'vote') { son('vote'); vibre(40); }
    else if (x.type === 'montre') { if (x.gagnante) { son('gagne'); vibre([30, 60, 120]); if (!x.sobre) setTimeout(() => confettis(70), 150); } else if (x.suspense) { roulement(1.5); setTimeout(() => son('gagne'), 1550); vibre([15, 80, 15, 80, 15, 80, 200]); } else son('montre', x.etape); }
    else if (x.type === 'points' && a.type !== 'points') son('points');
    else if (x.type === 'fin' && a.type !== 'fin') { roulement(1.7); setTimeout(() => { son('fanfare'); confettis(170); vibre([60, 80, 60, 80, 220]); }, 1750); }
  } else if (chrono && x.t !== a.t && x.t > 0 && x.t <= 5 && x.tm > 15 && !x.fini) { son('tic'); if (x.moi) vibre(18); }
}
function installer(app) {
  app.classList.add('fx');
  app.addEventListener('click', e => {
    const b = e.target.closest?.('[data-fx=son]');
    if (b) { voulu = !voulu; try { localStorage.setItem(CLE, voulu ? '1' : '0'); } catch {} app.querySelectorAll('[data-fx=son]').forEach(x => x.setAttribute('aria-pressed', voulu)); if (voulu) { const r = role; role = 'hote'; son('arrive'); role = r; vibre(30); } return; }
    if (e.isTrusted && e.target.closest?.('button:not([disabled]),a')) { vibre(12); audio(); }
  });
}
self.FolleriesFinition = { gang, jeton, puces, votants, pile, site, rangs, podium, tuiles, bouton, son, vibre, confettis, annonce, apres, suivre, installer, COURONNE, t: T };
})();
