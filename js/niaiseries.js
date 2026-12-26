/* Niaiseries : affichage et déroulement. S'installe dans n'importe quel élément :
   Niaiseries.monter(element, { langue, quitter }) — prêt pour le futur menu de Folleries. */
(() => {
const M = self.NiaiseriesMoteur, R = self.FolleriesReseau, C = self.FolleriesCorrection || { charger() {}, corriger: x => x }, LANGUES = self.NIAISERIES_LANGUES;
const JEU = 'niaiseries', T_ECRIRE = 90, T_VOTER = 45, T_POINTS = 25, T_ETAPE = 4, T_GAGNANTE = 7, REPRISE = 30 * 60000;
const LONGUEURS = [4, 7, 10], CATEGORIES = ['a', 'k'];
const VERSION = '2026-12-25-9';   // à changer à chaque mise en ligne qui touche aux échanges entre cells
const SITE_PUBLIC = 'https://my-manga.github.io/niaiseries/';
const FOLLERIES = 'https://my-manga.github.io/folleries/';   // la page qui mène à tous les jeux

const F = self.FolleriesFinition;
// Pause, « Je reviens » et rythme (js/temps.js). Sans ce fichier (page gardée d'une vieille version), le jeu marche comme avant.
const Z = self.FolleriesTemps || { bouton: () => '', bandeau: () => '', arreter() {}, repartir() {}, signaler() {}, court: () => '', reviens: () => '', parti: () => '', partis: () => '', rythme: () => 'n', choisir: r => r, temps: (H, n) => n, choixRythme: () => '', ligneRythme: () => '' };
// Page gardée d'une vieille version avec des fichiers neufs (le quart d'heure après une mise en ligne) : on relit la page une fois.
if (!F) { let deja = 1; try { deja = sessionStorage.getItem('relue'); sessionStorage.setItem('relue', '1'); } catch {} if (!deja) fetch(location.pathname, { cache: 'reload' }).then(() => location.reload(), () => {}); }
const lire = (k, max) => { try { const v = JSON.parse(localStorage.getItem(JEU + '-' + k)); return v && (!max || Date.now() - v.ts < max) ? v.v : null; } catch { return null; } };
const garder = (k, v) => { try { v == null ? localStorage.removeItem(JEU + '-' + k) : localStorage.setItem(JEU + '-' + k, JSON.stringify({ v, ts: Date.now() })); } catch {} };
const actif = v => { try { if (v === undefined) return sessionStorage.getItem(JEU + '-actif'); v ? sessionStorage.setItem(JEU + '-actif', v) : sessionStorage.removeItem(JEU + '-actif'); } catch { return null; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10);
const cleNom = n => M.norm(n) || String(n ?? '').trim();   // un nom fait seulement d'émojis est un vrai nom
const netCode = s => String(s ?? '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');   // « Étable 63 » : l'accent part, la lettre reste

const RATON = titre => `<svg class="n-raton fx-vit" viewBox="0 0 300 290" role="img" aria-label="${esc(titre)}">
<ellipse cx="150" cy="280" rx="112" ry="9" fill="#000" opacity=".18"/>
<g stroke="#15191c" stroke-width="6" stroke-linejoin="round">
<path d="M66 158c-20-30-16-62 4-66 18-3 36 14 44 34z" fill="#8d979c"/><path d="M234 158c20-30 16-62-4-66-18-3-36 14-44 34z" fill="#8d979c"/>
<path d="M150 112c62 0 104 40 104 92 0 46-46 74-104 74S46 250 46 204c0-52 42-92 104-92z" fill="#a9b3b8"/></g>
<path d="M78 146c-6-16-4-32 0-36 8 0 18 10 22 20zM222 146c6-16 4-32 0-36-8 0-18 10-22 20z" fill="#3b4348"/>
<path d="M150 158c30-14 74-6 92 22 8 24-10 44-42 42-24-2-36-16-50-16s-26 14-50 16c-32 2-50-18-42-42 18-28 62-36 92-22z" fill="#2b3236"/>
<path d="M52 176c12-20 34-32 60-32 16 0 30 4 38 10 8-6 22-10 38-10 26 0 48 12 60 32-16-14-34-20-56-20-18 0-32 4-42 12-10-8-24-12-42-12-22 0-40 6-56 20z" fill="#fff"/>
<ellipse cx="150" cy="236" rx="40" ry="32" fill="#fff"/>
<circle cx="106" cy="190" r="22" fill="#fff"/><circle cx="196" cy="188" r="17" fill="#fff"/>
<circle cx="112" cy="194" r="10" fill="#15191c"/><circle cx="191" cy="184" r="7" fill="#15191c"/><circle cx="115" cy="190" r="3" fill="#fff"/>
<path d="M136 214c0-8 28-8 28 0 0 9-8 15-14 15s-14-6-14-15z" fill="#15191c"/>
<path d="M150 229v8M122 240c10 14 46 14 58-4" fill="none" stroke="#15191c" stroke-width="5" stroke-linecap="round"/>
<path d="M150 247c4 0 20-2 22-6 6 16-2 28-11 28-8 0-12-10-11-22z" fill="#ff5f8a" stroke="#15191c" stroke-width="4" stroke-linejoin="round"/>
<g transform="rotate(-9 150 120)" stroke="#15191c" stroke-width="6" stroke-linejoin="round">
<path d="M138 10h24l36 104h-96z" fill="#ff7a1a"/><path d="M127.600 40h44.800l9.700 28h-64.200z" fill="#fff"/><path d="M111 88h78l5.500 16h-89z" fill="#fff"/>
<rect x="78" y="110" width="144" height="18" rx="7" fill="#ff7a1a"/></g></svg>`;

function monter(app, options = {}) {
app.classList.add('nia');
const codesLangue = Object.keys(LANGUES);
let langue = [options.langue, lire('langue'), navigator.language, codesLangue[0]].map(l => codesLangue.find(c => c === l) || codesLangue.find(c => l && c.slice(0, 2) === l.slice(0, 2))).find(Boolean);
const D = () => LANGUES[langue];
const brut = (k, v = {}) => {
  let s = D().ui[k] ?? k;
  if (s.includes('|')) s = s.split('|')[D().pluriel(v.n)];
  return s.replace(/\{(\w+)\}/g, (_, x) => typeof v[x] === 'number' ? v[x].toLocaleString(D().nombre) : v[x] ?? '');
};
const t = (k, v) => esc(brut(k, v));
const brutNb = n => n.toLocaleString(D().nombre), nb = n => esc(brutNb(n));
const noms = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + D().ui.et + a.at(-1);

let S = { v: 'accueil' };        // écran courant et formulaires
let H = null, HE = null;         // partie tenue par cet appareil, et ce qu'elle montre
let J = null;                    // ce joueur
let L = null;                    // partie sur un seul cell
let part = false, salle = null, pairs = [], horloge = null, essai = 0, envoye = '', neufA = 0, reprisA = 0;

// ---------- groupe commun : la gang passe d'un jeu à l'autre (js/groupe.js, protocole dans la page Folleries) ----------
const G = R.surClaude || options.quitter ? null : self.FolleriesGroupe;
const gt = (k, v) => esc(G.t(langue, k, v));
let lien = null;   // le canal de la gang, sur les mêmes liens que la partie
const enCours = () => H ? !['salon', 'fin'].includes(H.ph) : !!L && S.v === 'un' && L.ph !== 'fin';
const soiree = s => G ? G.tableauSoir({ langue, so: s.so, P: 'n-', moi: J?.nom }) : '';   // les victoires d'un jeu à l'autre
const nGang = () => H ? H.pl.filter(p => !p.g).length : S.v === 'noms' ? S.gang.filter(cleNom).length : L ? L.pl.length : 0;
const jeux = () => !G || !(H || L || S.v === 'noms') ? '' : G.choix({ jeu: JEU, langue, P: 'n-', n: nGang(), ouvert: S.sur === 'c', un: !H });
const enChemin = s => G && s.er?.length ? `<p class="n-dit">${gt('en_route', { noms: noms(s.er), nb: s.er.length })}</p>` : '';
// Ce que l'hôte ajoute à ce qu'il diffuse : le numéro du groupe, et ceux qui sont pas encore arrivés du jeu d'avant.
function marquer(s) {
  if (!H.gr) return s; s.gr = [H.gr.id, H.gr.n];
  const er = H.ph === 'salon' && H.att && Date.now() < H.att.fin ? H.att.l.filter(x => !H.pl.some(p => p.k === x.k)).map(x => x.n) : [];
  if (er.length) s.er = er; return s;
}
function changerJeu(id) {   // id null : l'hôte passe par la page Folleries pour choisir
  if (S.v === 'noms') S.gang = lireGang();
  const vers = { jeu: id, cat: H ? H.cat : L ? L.cat : S.cat || 'a' };
  if (!H) {
    G.deposer({ ...vers, role: 'u', so: L ? L.so : S.so, gang: L ? L.pl.map(p => p.n) : S.gang.map(n => n.trim()).filter(Boolean) });
    L = null; garder('un', null); actif(''); aller('change', { va: 'va_hote' }); setTimeout(() => G.aller(id || 'folleries'), 80); return;
  }
  const n = H.gr.n + 1, moi = H.moi;
  G.deposer({ ...vers, role: H.tele ? 't' : 'h', so: H.so, c: H.c, n: moi?.n, k: moi?.k, pl: H.pl.filter(p => !p.g && p.k !== moi?.k).map(p => ({ k: p.k, n: p.n })), gr: { id: H.gr.id, n } });
  salle.presence({ r: 'h', s: { c: H.c, ph: 'ferme', pl: [], va: 1 } }).catch(() => {}); lien?.annoncer(id, n);
  essai++; clearInterval(horloge); garder('hote', null); actif(''); part = true; salle = lien = H = HE = J = null; pairs = [];
  aller('change', { va: 'va_hote' }); setTimeout(() => G.aller(id || 'folleries'), 1300);   // le temps que la gang l'apprenne
}
function suivreGang(x) {
  G.deposer({ jeu: x.j, role: 'j', c: J.code, n: J.nom, k: J.k, ab: J.ab, gr: { id: x.g, n: x.n } });
  const avant = salle; essai++; garder('joueur', null); actif(''); salle = lien = J = null;
  aller('change', { va: 'va_joueur' }); avant?.leave().catch(() => {}); setTimeout(() => G.aller(x.j), 500 + Math.random() * 500);
}
function demarrerSuite(s) {
  S.cat = CATEGORIES.includes(s.cat) ? s.cat : 'a'; if (s.n) S.nom = s.n;
  if (s.role === 'u') { G.effacer(); S.so = G.soir(s.so); S.gang = s.gang.slice(0, M.MAX_JOUEURS); return GESTES.f_un(); }
  if (s.role === 'j') return joindre(s.c, s.n, { k: s.k, gr: s.gr, ab: s.ab, suite: 1 });
  ouvrir(s.n, null, s.role === 't', s);
}
const vueChange = va => `<div class="n-hero">${RATON(brut('mascotte'))}<h2>${gt(va)}</h2><p>${gt(va + '2')}</p></div>`;

// ---------- affichage ----------
let dernier = '', dernierePhase = '';
function dessiner() {
  const phase = S.v + '|' + (S.v === 'jeu' ? (J?.hs?.ph || '') + (J?.hs?.r || '') : S.v === 'tele' ? HE.ph + HE.r : S.v === 'un' ? L.ph + L.i + L.tour : '');
  if ((S.sur === 'f' || S.sur === 'c' && !enCours()) && phase !== dernierePhase) S.sur = false;   // la question du retour à Folleries reste pas ouverte d'un écran à l'autre
  if (phase !== dernierePhase) { neufA = Date.now(); if (S.v === 'jeu') S.err = ''; }
  const gens = S.v === 'jeu' ? J?.hs?.pl : S.v === 'tele' ? HE.pl : S.v === 'un' ? L.pl : null; if (gens?.length) F.gang(gens.map(p => p.n));
  const vue = S.v === 'jeu' ? vueJeu() + bReviens() : S.v === 'tele' ? vueTele(HE) : (VUES[S.v] || VUES.accueil)();
  app.classList.toggle('n-tele', S.v === 'tele');
  if (vue !== dernier) {
    const y = self.scrollY, f = document.activeElement?.dataset?.a ? [document.activeElement.dataset.a, document.activeElement.dataset.i] : null;
    const ecrivait = document.activeElement?.id === 'n-rep' && [document.activeElement.selectionStart, document.activeElement.selectionEnd];
    app.innerHTML = vue; dernier = vue;
    const champ = app.querySelector('#n-rep');
    if (champ) champ.value = brouillon();
    if (champ && ecrivait && phase === dernierePhase) { champ.focus({ preventScroll: true }); champ.setSelectionRange(...ecrivait); }   // le clavier reste ouvert
    const qr = app.querySelector('#n-qr'); if (qr) dessinerQR(qr);
    if (phase === dernierePhase) {
      if (f) app.querySelector(`[data-a="${f[0]}"]${f[1] ? `[data-i="${f[1]}"]` : ''}`)?.focus({ preventScroll: true });
      if (self.scrollY !== y) self.scrollTo?.(0, y);
    } else { self.scrollTo?.(0, 0); app.querySelector('[data-foyer]')?.focus({ preventScroll: true }); }
    const type = genre(); F.apres(app, { neuf: phase !== dernierePhase, type, nb: brutNb });
    dernierePhase = phase;
  }
  if (S.v === 'un') F.suivre(app, pouls(etatPouls()));
  if (S.v === 'jeu' && J?.hs) direct(J.hs); else if (S.v === 'tele') direct(HE);
}
// Ce que la finition commune a besoin de savoir pour les sons, les annonces et les animations.
const GENRES = { salon: 'salon', ecrit: 'ecrire', vote: 'vote', devoile: 'montre', points: 'points', fin: 'fin' };
const genre = () => S.v === 'un' ? GENRES[L.ph] || '' : S.v === 'jeu' || S.v === 'tele' ? GENRES[(S.v === 'jeu' ? J?.hs : HE)?.ph] || 'menu' : 'menu';
const etatPouls = () => ({ ...L, qn: L.i + 1, tot: L.ph_.length, m: M.multDe(L.i + 1, L.ph_.length), r: L.i, t: 99, tm: 1 });
const pouls = s => { const moi = J && s.pl.find(p => p.k === J.k), der = s.st >= s.sn - 1; return {
  jeu: JEU + s.g, role: S.v === 'un' ? 'un' : S.v === 'tele' ? 'tele' : H ? 'hote' : 'joueur', type: genre(), ecran: [s.ph, s.r, s.st, ''].join(),
  n: s.pl.filter(p => !p.g).length, t: s.pz ? 99 : s.t, tm: s.tm, m: s.m, qn: s.qn, etape: s.st, moi: !!moi, fini: !!moi?.ok,
  gagnante: s.ph === 'devoile' && der && s.rv?.some(x => x.g && !x.m), suspense: false, double_: F.t(langue, 'double'), final_: F.t(langue, 'finale') }; };
function direct(s) {   // ce qui bouge chaque seconde, sans redessiner
  if (J?.ab) return;   // il est parti un moment : pas de son ni de vibration
  const mettre = (k, x) => app.querySelectorAll(`[data-l="${k}"]`).forEach(e => { if (e.textContent !== x) e.textContent = x; });
  const la = s.pl.filter(p => !p.g && !p.w), faits = la.filter(p => p.ok).length;
  mettre('t', s.pz ? Z.court(langue) : brut('reste', { n: s.t })); app.classList.toggle('fx-gele', !!s.pz); Z.signaler(s.g, s.pz);
  mettre('rep', brut('faites', { n: faits, total: la.length }));
  mettre('votes', brut('votes_faits', { n: faits, total: la.length })); F.suivre(app, pouls(s));
  const b = app.querySelector('#n-barre'); if (b) b.style.width = 100 * s.t / (s.tm || 1) + '%';
}
// Le bouton Retour du cell : d'un formulaire, il ramène au menu; en partie, il pose la question au lieu de sortir du jeu.
const dedans = () => !['accueil', 'change'].includes(S.v); let recule = false;   // recule : c'est nous qui retirons la page de trop
function garderRetour() { if (options.quitter || R.surClaude) return; try { if (dedans()) { if (!history.state?.fol) history.pushState({ fol: 1 }, ''); } else if (history.state?.fol && !recule) { recule = true; history.back(); } } catch {} }
self.addEventListener('popstate', () => {
  if (recule) { recule = false; return garderRetour(); }
  if (!dedans() || options.quitter || R.surClaude) return;
  if (['creer', 'joindre', 'noms', 'attente'].includes(S.v)) return GESTES.accueil();
  if (!J?.hs && !H && !L) return GESTES.quitter();
  S.sur = S.sur ? false : true; garderRetour(); dessiner(); if (S.sur) self.scrollTo?.(0, 0);
});
const aller = (v, plus) => { Object.assign(S, { err: '', sur: false }, plus); S.v = v; dernierePhase = ''; garderRetour(); dessiner(); };
function dessinerQR(el) {
  try {
    const g = self.qrcode(0, 'M'); g.addData(lienPartie()); g.make(); el.innerHTML = g.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { el.remove(); }
}
const adresse = () => location.origin + location.pathname.replace(/[^/]*$/, '');
const lienPartie = () => adresse() + '?c=' + encodeURIComponent(H.c);

const btn = (a, k, cls = '', plus = '') => `<button type="button" class="n-btn ${cls}" data-a="${a}" ${plus}>${t(k)}</button>`;
const haut = (droite = '') => `<header class="n-haut"><span class="n-marque">${t('titre')}</span>${droite}${F.bouton(langue)}</header>`;
const retour = () => btn('accueil', 'menu', 'n-petit n-clair');
const erreur = () => S.err ? `<p class="n-err" role="alert">${t(S.err)}</p>` : '';
const elider = (a, x) => /(^|[\s’«])(de|que)\s$/i.test(a) && /^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(x) && !/^(onz|oui|yo|y[ae]|ya|ye|uhd|un[ -]?deux)/i.test(x) ? a.replace(/e\s$/, '’') : a;
const pancarte = (q, rep) => {
  let [a, b] = q.split('____'); if (rep !== undefined) a = elider(a, rep);
  return `<div class="n-pancarte"><p>${esc(a)}${rep === undefined ? '<span class="n-trou" aria-label="…"></span>' : `<mark>${esc(rep)}</mark>`}${esc(b)}</p></div>`;
};
const puces = pl => F.puces(pl.map(p => ({ n: p.n, absent: p.g, moi: J && p.k === J.k })), 'n-puces');
const etiquette = s => `<p class="n-etiq"><span>${t('phrase_sur', { i: s.qn, n: s.tot })}</span><b class="n-m${+s.m || 1}">${t(s.m === 3 ? 'finale' : 'mult', { n: s.m })}</b></p>`;
const minuterie = () => `<div class="n-minut"><div class="n-barre"><i id="n-barre"></i></div><span data-l="t"></span></div>`;
const choixLongueur = (a, v) => `<fieldset class="n-long"><legend>${t('longueur')}</legend>${LONGUEURS.map(n => `<button type="button" class="n-btn n-petit ${v === n ? 'n-sel' : 'n-pale'}" aria-pressed="${v === n}" data-a="${a}" data-i="${n}">${t('phrases_n', { n })}</button>`).join('')}</fieldset>`;

const choixCategorie = (a, v = 'a') => `<fieldset class="n-long"><legend>${t('categorie')}</legend>${CATEGORIES.map(c => `<button type="button" class="n-btn n-petit ${v === c ? 'n-sel' : 'n-pale'}" aria-pressed="${v === c}" data-a="${a}" data-i="${c}">${t('cat_' + c)}</button>`).join('')}<p>${t('cat_' + v + '_texte')}</p></fieldset>`;

const revele = (x, neuf) => `<li class="n-bulle ${x.g && x.der ? 'n-gagne' : ''} ${neuf ? 'n-pop' : ''}">
${x.g && x.der ? `<b class="n-ruban">${x.m ? t('maison_gagne') : t('gagnante')}</b>` : ''}
<p class="n-rep">${esc(x.t)}</p><p class="n-par">${x.by.length ? F.pile(x.by) + ' ' : ''}${t('par', { noms: x.m ? D().ui.maison : noms(x.by) })}${x.pts ? ` <b class="n-pts">+${nb(x.pts)}</b>` : ''}</p>
<p class="n-votes">${x.f.length ? `<span class="n-votes-n">${t('votes_n', { n: x.f.length })}</span> ${F.votants(x.f)}` : t('aucun_vote')}</p></li>`;
const vueDevoile = s => { const der = s.st >= s.sn - 1; return `${etiquette(s)}${pancarte(s.q)}<h2 class="n-h2">${t('devoile')}</h2>
<ul class="n-bulles">${s.rv.map((x, i) => ({ x: { ...x, der }, i })).reverse().map(({ x, i }) => revele(x, i >= s.nv)).join('')}</ul>`; };
const rangs = pl => { const l = pl.slice().sort((a, b) => b.s - a.s); return l.map(p => ({ ...p, rang: l.findIndex(x => x.s === p.s) + 1 })); };
const tableau = (pl, k) => F.rangs(pl, { cls: 'n-tableau', moi: k, nb: brutNb });
const monRang = (pl, k) => {
  const p = k && rangs(pl).find(p => p.k === k); if (!p) return `<h2>${t('pointage')}</h2>`;
  return `<h2>${!p.s ? t('pointage') : p.rang > 1 ? t('rang', { n: p.rang }) : t(rangs(pl).filter(x => x.rang === 1).length > 1 ? 'egal_tete' : 'mene')}</h2><p>${p.d ? t('gain', { n: p.d }) : t('gain_0')} ${t('total', { n: p.s })}</p>`;
};
const vuePoints = (s, k) => `${etiquette(s)}${s.best ? pancarte(s.q, s.best.t) + `<p class="n-legende">${t('par', { noms: s.best.m ? D().ui.maison : noms(s.best.by) })}</p>` : `<p class="n-carte">${t(s.ec ? 'sans_vote' : 'rien_ecrit')}</p>`}
<section class="n-carte">${monRang(s.pl, k)}${tableau(s.pl, k)}</section>`;
const vueFin = (s, k) => {
  const g = M.gagnants(s.pl);
  return `<div class="n-hero n-petithero">${RATON(brut('mascotte'))}<h1 class="n-gagnant fx-titre-fin">${t(g.length > 1 ? 'egalite' : 'gagne', { noms: noms(g) })}</h1></div>
${F.podium(s.pl, { moi: k, nb: brutNb })}
${soiree(s)}${s.bons?.length ? `<h2 class="n-h2">${t('palmares')}</h2>${s.bons.map(b => `${pancarte(b.q, b.t)}<p class="n-legende">${t('par', { noms: noms(b.by) })} · ${t('votes_n', { n: b.v })}</p>`).join('')}` : ''}`;
};

const regles = () => `<details class="n-carte"><summary>${t('comment')}</summary><ol>${D().ui.regles.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`;
const COCHE = '<div class="fx-coche" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M6 17l7 7L26 9"/></svg></div>';
const quiReste = s => { const l = s.pl.filter(p => !p.g && !p.w); return l.length > 1 ? F.puces(l.map(p => ({ n: p.n, fait: p.ok, attend: !p.ok }))) : ''; };

const VUES = {
change: () => vueChange(S.va),
accueil() {
  const h = lire('hote', REPRISE), j = lire('joueur', REPRISE), u0 = lire('un', REPRISE), u = u0?.ph === 'fin' ? null : u0;
  const ap = G?.voir(), rep = ap ? null : h ? ['reprise_h', t('reprendre_h', { code: h.H.c })] : j ? ['reprise_j', t('reprendre_j', { code: j.code })] : u ? ['reprise_u', t('reprendre_u')] : null;
  return `<div class="n-hero">${RATON(brut('mascotte'))}<h1>${t('titre')}</h1><p>${t('accroche')}</p></div><div class="n-ligne" aria-hidden="true"></div>
${S.err ? `<div class="n-carte">${erreur()}</div>` : ''}
${R.surClaude ? `<div class="n-carte"><p>${t('essai_prive')}</p><a class="n-btn" href="${SITE_PUBLIC}" target="_blank" rel="noopener">${t('b_site')}</a></div>` : ''}
${ap ? `<div class="n-carte n-reprise"><p>${gt(ap.c ? 'suite_code' : 'suite', { code: ap.c })}</p><button type="button" class="n-btn" data-a="g_suite">${gt('b_suite')}</button></div>` : ''}
${rep ? `<div class="n-carte n-reprise"><p>${rep[1]}</p>${btn(rep[0], 'b_reprendre')}</div>` : ''}
${F.tuiles(langue, { creer: 'f_creer', joindre: 'f_joindre', tele: 'f_tele', un: 'f_un' }, { fort: 'n-btn', pale: 'n-btn n-pale' })}<div class="n-pile">${R.surClaude ? '' : `<a class="n-btn n-clair" href="${FOLLERIES}">${t('b_folleries')}</a>`}</div>
<details class="n-carte"><summary>${t('comment')}</summary><ol>${D().ui.regles.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p>${t('regles_plus')}</p><p class="n-menu">${t(R.surClaude ? 'prive' : 'relais')}</p></details>
${codesLangue.length > 1 ? `<fieldset class="n-long n-surfond"><legend>${t('langue')}</legend>${codesLangue.map(c => `<button type="button" class="n-btn n-petit ${c === langue ? 'n-sel' : 'n-pale'}" aria-pressed="${c === langue}" data-a="langue" data-i="${esc(c)}">${esc(LANGUES[c].nom)}</button>`).join('')}</fieldset>` : ''}
${options.quitter ? btn('sortir', 'quitter', 'n-clair') : ''}`;
},
creer: () => `${haut(retour())}<form id="f-creer" class="n-carte"><h2>${t('creer_titre')}</h2><p>${t('creer_texte')}</p>
<label for="n-nom">${t('ton_nom')}</label><input id="n-nom" maxlength="14" autocomplete="off" enterkeyhint="go" value="${esc(S.nom)}" data-foyer>${erreur()}
<button class="n-btn">${t('b_ouvrir')}</button></form>`,
joindre: () => `${haut(retour())}<form id="f-joindre" class="n-carte"><h2>${t('joindre_titre')}</h2>
<label for="n-code">${t('code')}</label><input id="n-code" class="n-code" maxlength="14" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(S.code)}" ${S.code ? '' : 'data-foyer'}>
<label for="n-nom">${t('ton_nom')}</label><input id="n-nom" maxlength="14" autocomplete="off" enterkeyhint="go" value="${esc(S.nom)}" ${S.code ? 'data-foyer' : ''}>${erreur()}
<button class="n-btn">${t('b_embarquer')}</button></form>${G && S.invite ? G.boutonApp({ langue, P: 'n-', code: S.code }) : ''}`,
attente: () => `${haut(retour())}<div class="n-hero">${RATON(brut('mascotte'))}<h2>${t(S.msg, { code: S.code })}</h2></div>`,
noms: () => `${haut(retour())}<form id="f-noms" class="n-carte"><h2>${t('qui_joue')}</h2><p>${t('un_texte')}</p>
${S.gang.map((n, i) => `<div class="n-joueur"><input id="n-j${i}" aria-label="${t('joueur_n', { n: i + 1 })}" placeholder="${t('joueur_n', { n: i + 1 })}" maxlength="14" autocomplete="off" value="${esc(n)}">${S.gang.length > M.MIN_JOUEURS ? `<button type="button" class="n-btn n-pale n-x" data-a="retirer" data-i="${i}" aria-label="${t('retirer')}">×</button>` : ''}</div>`).join('')}
${S.gang.length < M.MAX_JOUEURS ? btn('ajouter', 'b_ajouter', 'n-pale') : ''}${choixLongueur('long_un', S.long || 7)}${choixCategorie('cat_un', S.cat)}${erreur()}<button class="n-btn">${t('b_go')}</button></form>${jeux()}`,
un() {
  const nom = L.pl[L.tour]?.n, s = { ...L, qn: L.i + 1, tot: L.ph_.length, q: L.ph_[L.i].p, m: M.multDe(L.i + 1, L.ph_.length) }, sortie = S.sur ? '' : btn('sur', 'quitter', 'n-petit n-clair');
  const tete = haut(sortie) + confirmation();
  switch (L.ph) {
  case 'lire': return `${tete}${etiquette(s)}${pancarte(s.q)}<p class="n-dit">${t('lisez')}</p>${btn('un_ecrire', 'b_ecrire')}`;
  case 'passe': return `${tete}<div class="n-passe"><p>${t('passe')}</p><p class="n-geant">${esc(nom)}</p><p>${t('regardez')}</p></div>${btn('un_moi', 'cest_moi')}`;
  case 'ecrit': return `${tete}${pancarte(s.q)}${formulaire()}`;
  case 'vote': return `${tete}${pancarte(s.q)}<h2 class="n-h2">${t('vote_de', { nom })}. ${t('vote_titre')}</h2>${listeVotes(L.choix.map(c => c.t), L.choix.findIndex(c => c.by.includes(String(L.tour))), -1)}`;
  case 'devoile': return `${tete}${vueDevoile(s)}${btn('un_suite', L.st < L.sn - 1 ? 'b_suivant' : 'b_points')}`;
  case 'points': return `${tete}${vuePoints(s)}${btn('un_phrase', L.i + 1 < L.ph_.length ? 'b_suivante' : 'b_finale')}`;
  case 'fin': return `${vueFin(s)}<div class="n-pile">${btn('un_encore', 'b_rejouer')}${jeux()}${btn('un_quitter', 'menu', 'n-pale')}${versFolleries()}</div>`;
  }
}
};
const formulaire = () => `<form id="f-rep" class="n-carte"><label for="n-rep">${t('ecris')}</label><textarea id="n-rep" rows="2" maxlength="${M.MAX_TEXTE}" autocomplete="off" autocapitalize="none" enterkeyhint="send" placeholder="${t('ecris_ph')}" data-foyer></textarea>${erreur()}<button class="n-btn">${t('b_envoyer')}</button></form>`;
const listeVotes = (o, mien, vote) => `<div class="n-bulles">${o.map((x, i) => i === mien ? `<div class="n-bulle n-tienne"><span class="n-rep">${esc(x)}</span><small>${t('la_tienne')}</small></div>` : `<button type="button" class="n-bulle ${i === vote ? 'n-sel' : ''}" aria-pressed="${i === vote}" data-a="voter" data-i="${i}"><span class="n-rep">${esc(x)}</span></button>`).join('')}</div>`;
const question = oui => `<div class="n-carte n-sur" role="alertdialog"><p>${t(H ? 'sur_h' : 'sur_j')}</p><div class="n-duo">${btn(oui, 'b_oui')}${btn('pas_sur', 'b_non', 'n-pale')}</div>${oui === 'quitter' && enCours() ? jeux() : ''}</div>`;
const confirmation = () => S.sur === true ? question('quitter') : S.sur === 'c' && enCours() ? jeux() : '';
// À la fin d'une partie. Sur plusieurs cells, la question se pose à la place du bouton : l'hôte qui s'en va ferme la partie de tout le monde.
const versFolleries = () => R.surClaude ? '' : S.sur === 'f' ? question('folleries_oui') : btn('folleries', 'b_folleries', 'n-clair');
const autreVersion = () => { const l = H.pl.filter(p => p.ov && !p.g).map(p => p.n); return l.length ? `<div class="n-carte n-sur"><p>${t('version_h', { n: l.length, noms: noms(l) })}</p></div>` : ''; };
const seul = () => H && !H.pz && !['salon', 'fin'].includes(H.ph) && !H.mq && !H.pl.some(p => !p.g && p.k !== H.moi?.k) ? message('manque', 'seul_texte') : '';
const arretable = () => !!H && !H.pz && !['salon', 'fin'].includes(H.ph);
const bPause = () => arretable() ? Z.bouton(langue, 'n-btn n-petit n-clair') : '';
const dansPartie = () => !!J?.hs && !H && !['salon', 'fin', 'ferme'].includes(J.hs.ph) && J.hs.pl.some(p => p.k === J.k);
const bReviens = () => dansPartie() && !J.ab ? Z.reviens(langue, 'n-btn n-petit n-clair') : '';
const surPartis = s => s.pz ? '' : Z.partis(langue, s.pl.filter(p => p.ab).map(p => p.n));
const surPause = s => s.pz ? Z.bandeau(langue, { hote: !!H, absents: s.pl.filter(p => p.g).map(p => p.n), cls: 'n-btn' }) : '';
const message = (a, b, v, boutons = '') => `<section class="n-carte"><h2>${t(a, v)}</h2><p>${t(b, v)}</p>${boutons}</section>`;

function vueJeu() {
  const s = J.hs, k = J.k; if (s?.ph === 'fin') J.fin = s; else if (s && s.ph !== 'ferme' && !s.va) J.fin = null;
  const reste = J.fin && !H ? vueFin(J.fin, k) : ''; let tete = haut(`<span class="n-moi-puce">${esc(J.nom)}</span>${S.sur ? '' : bPause() + btn('sur', 'quitter', 'n-petit n-clair')}`) + confirmation();
  if (s && s.ph !== 'ferme' && !H && s.ver !== VERSION) tete += `<div class="n-carte n-sur"><p>${t('version_j')}</p>${btn('recharger', 'b_recharger')}</div>`;
  if (H) tete += autreVersion() + seul();
  if (s?.pz) tete += surPause(s); else if (s && !J.ab && s.ph !== 'ferme') tete += surPartis(s);
  if (s?.va || !s && J.va && Date.now() - J.va < 600000) return haut(retour()) + vueChange('va_joueur') + reste;
  if (!s && reste) return tete + reste + `<p class="n-dit">${t('fin_seule')}</p><div class="n-pile">${versFolleries()}</div>`;
  if (!s) return tete + (J.trouve ? message('hote_parti', 'hote_parti2') : message('introuvable', 'introuvable2', { code: J.code }, `<div class="n-pile">${btn('reessayer', 'b_reessayer')}${btn('autre_code', 'b_autre', 'n-pale')}</div>`));
  if (s.ph === 'ferme') return haut(retour()) + message('fermee', reste ? 'fin_seule' : 'accroche') + reste;
  if (J.ab) return tete + Z.parti(langue, 'n-btn');
  const moi = s.pl.find(p => p.k === k), refus = s.ref?.[k];
  if (!moi && refus === 'nom') return tete + message('nom_pris', 'nom_pris2', { nom: J.nom }, btn('autre_code', 'b_autre_nom'));
  if (!moi && refus) return tete + message('plein', 'plein2');
  if (!moi) return tete + `<div class="n-hero">${RATON(brut('mascotte'))}<h2>${t('connexion', { code: J.code })}</h2></div>`;
  if (moi.w && s.ph !== 'points' && s.ph !== 'fin') return tete + `<div class="n-hero">${RATON(brut('mascotte'))}<h2>${t(s.qn < s.tot ? 'prochaine' : 'prochaine_partie')}</h2></div>`;
  const hote = H && (s.ph === 'ecrit' || s.ph === 'vote' || s.ph === 'devoile') ? `<div class="n-hote">${btn('h_passer', 'b_passer', 'n-petit n-clair')}</div>` : '';
  switch (s.ph) {
  case 'salon': return tete + (H ? salonHote(s) : `<div class="n-hero">${RATON(brut('mascotte'))}<h2>${t('salon_attente')}</h2><p>${t('salon_attente2')}</p><p>${t('categorie')} : <b>${t('cat_' + (s.k || 'a'))}</b></p>${Z.ligneRythme(langue, s.ry)}</div>${puces(s.pl)}${enChemin(s)}${regles()}`);
  case 'ecrit':
    if ((moi.ok || J.my[s.r]) && J.edite !== s.r) return `${tete}${etiquette(s)}${pancarte(s.q, J.my[s.r])}${minuterie()}<section class="n-carte fx-envoye">${COCHE}<h2>${t('envoyee')}</h2><p data-l="rep"></p>${quiReste(s)}${btn('modifier', 'b_changer', 'n-pale')}</section>${hote}`;
    return `${tete}${etiquette(s)}${pancarte(s.q)}${minuterie()}${formulaire()}${hote}`;
  case 'vote': {
    const mien = moi.i ?? (J.my[s.r] ? s.o.findIndex(x => M.norm(x) === M.norm(M.polir(J.my[s.r]))) : -1), vote = J.vote[s.r];
    return `${tete}${etiquette(s)}${pancarte(s.q)}${minuterie()}<h2 class="n-h2">${t('vote_titre')}</h2>${listeVotes(s.o, mien < 0 && moi.x ? vote : mien, moi.x ? -1 : vote ?? -1)}
<p class="n-dit">${moi.x ? t('vote_soi') : moi.ok ? t('vote_ok') : ''} <span data-l="votes"></span></p>${hote}`;
  }
  case 'devoile': return tete + vueDevoile(s) + hote;
  case 'points': return tete + vuePoints(s, k) + (H ? btn('h_passer', s.qn < s.tot ? 'b_suivante' : 'b_finale') : '');
  case 'fin': return tete + vueFin(s, k) + (H ? `<div class="n-pile">${btn('h_encore', 'b_rejouer')}${jeux()}${versFolleries()}</div>` : `<p class="n-dit">${t('attente_rejouer')}</p><div class="n-pile">${versFolleries()}</div>`);
  }
  return tete;
}
function salonHote(s) {
  const n = s.pl.filter(p => !p.g).length, manque = M.MIN_JOUEURS - n;
  return `<section class="n-carte"><h2>${t('salon_titre')}</h2>
${R.surClaude ? `<p>${t('salon_prive')}</p>` : `<div class="n-inviter"><div id="n-qr" role="img" aria-label="${t('qr')}"></div><p>${t('salon_qr', { site: '|' }).replace('|', F.site(FOLLERIES.replace(/^https?:\/\//, '')))}</p></div>`}
<p class="n-geant n-codegros">${esc(H.c)}</p>${R.surClaude || H.tele ? '' : btn('inviter', S.copie ? 'copie' : 'b_inviter', 'n-pale')}</section>
${puces(s.pl)}${enChemin(s)}<p class="n-dit">${t('joueurs_n', { n })}. ${manque > 0 ? t('encore_n', { n: manque }) : t('salon_pret')}</p>
<div class="n-reglages">${choixLongueur('h_long', H.tot)}${choixCategorie('h_cat', H.cat)}${Z.choixRythme(langue, 'n-', H.ry)}</div><div class="n-surfond"></div>${`<div class="fx-pied">${btn('h_partir', 'b_partir', '', manque > 0 ? 'disabled' : '')}</div>`}${jeux()}
<p class="n-dit">${t(H.tele ? 'garder_tele' : 'garder_cell')}</p>`;
}
// L'écran télé : il tient la partie et montre tout, mais il joue pas.
function vueTele(s) {
  const tete = haut(`<span class="n-moi-puce">${t('code_de', { code: H.c })}</span>${S.sur ? '' : bPause() + btn('sur', 'quitter', 'n-petit n-clair')}`) + confirmation() + autreVersion() + seul() + surPause(s) + surPartis(s);
  const passer = `<div class="n-hote">${btn('h_passer', 'b_passer', 'n-petit n-clair')}</div>`;
  const gang = F.puces(s.pl.map(p => ({ n: p.n, absent: p.g, fait: p.ok, attend: !p.ok })), 'n-puces');
  switch (s.ph) {
  case 'salon': return `${tete}<div class="n-deux"><div class="n-hero">${RATON(brut('mascotte'))}<h1>${t('titre')}</h1></div><div>${salonHote(s)}</div></div>`;
  case 'ecrit': return `${tete}${etiquette(s)}${pancarte(s.q)}${minuterie()}<h2 class="n-h2">${t('tele_ecrire')}</h2>${gang}${passer}`;
  case 'vote': return `${tete}${etiquette(s)}${pancarte(s.q)}${minuterie()}<h2 class="n-h2">${t('tele_voter')}</h2>
<ul class="n-bulles">${s.o.map(x => `<li class="n-bulle"><span class="n-rep">${esc(x)}</span></li>`).join('')}</ul><div class="n-surfond"></div>${gang}${passer}`;
  case 'devoile': return tete + vueDevoile(s) + passer;
  case 'points': return tete + vuePoints(s) + btn('h_passer', s.qn < s.tot ? 'b_suivante' : 'b_finale');
  case 'fin': return `${tete}${vueFin(s)}<div class="n-pile">${btn('h_encore', 'b_rejouer')}${jeux()}${versFolleries()}</div>`;
  }
  return tete;
}
const brouillon = () => S.v === 'un' ? S.saisie || '' : J?.brouillon?.r === J?.hs?.r ? J.brouillon.t : J?.my[J.hs?.r] || '';

// ---------- hôte ----------
async function ouvrir(nom, reprise, tele, ap) {
  C.charger();
  const n = ++essai;
  aller('attente', { msg: 'ouverture' });
  reprisA = reprise ? Date.now() : 0;
  H = reprise ? reprise.H : { g: rid(), c: '', ph: 'salon', pl: [], no: 0, r: 0, qn: 0, tot: 7, phrases: [], rep: {}, votes: {}, choix: [], rv: [], st: 0, t: 0, tm: 1, bons: [], ref: {}, cat: S.cat || 'a', ry: Z.rythme(), ...(tele ? { tele: 1 } : { moi: { k: ap?.k || rid(), n: nom } }) };
  J = reprise ? reprise.J : tele ? null : { k: H.moi.k, nom, my: {}, vote: {}, trouve: true }; if (J) J.hs = null; HE = etat();
  if (G) H.gr ||= ap?.gr || G.neuf(); if (ap) H.so = G?.soir(ap.so); if (ap) H.att = { l: ap.pl || [], fin: Date.now() + 45000 };
  for (let i = 0; ; i++) {
    if (!reprise) H.c = ap ? ap.c : M.melanger(D().codes)[0] + (10 + Math.random() * 90 | 0);
    try { const x = await R.joindre(JEU, H.c, 'hote', { force: !!(reprise || ap) }); if (n !== essai) return x.leave(); salle = x; break; }
    catch (e) {
      if (n !== essai) return;
      if (e?.code === 'pris' && i < 4) continue;
      H = J = null; actif(''); return aller('accueil', { err: e?.code === 'module' ? 'e_module' : 'e_salle' });
    }
  }
  actif('h'); pairs = []; envoye = ''; S.v = H.tele ? 'tele' : 'jeu'; S.err = '';
  salle.onPeers(c => { pairs = c.peers; recevoir(); });
  if (G) { G.effacer(); if (salle.clients) lien = G.lier(salle.clients, H.c, 'hote', { j: JEU, g: H.gr.id, n: H.gr.n }); }
  clearInterval(horloge); horloge = setInterval(tic, 1000);
  recevoir(); eveil();
}
const presents = () => H.pl.filter(p => !p.g && p.r0 <= H.r);
function recevoir() {
  if (!H) return;
  const vus = new Map();
  for (const p of [...pairs, ...(H.moi ? [{ presence: { r: 'j', d: 1, ...H.moi } }] : [])]) {
    const x = p.presence || {};
    if (x.r !== 'j' || typeof x.k !== 'string' || typeof x.n !== 'string' || p.kind === 'agent') continue;
    const n = x.n.trim().slice(0, 14); if (!n || x.k.length > 20) continue;
    if (!vus.has(x.k) || (x.d || 0) > (vus.get(x.k).d || 0)) vus.set(x.k, { ...x, n, coupe: p.coupe });
  }
  // Les joueurs connus d'abord, pour qu'un nouveau venu prenne pas la place ou le nom de quelqu'un.
  const grace = Date.now() - reprisA < 30000;   // cet appareil vient d'être rechargé : il entend encore personne, mais la gang est pas partie
  for (const pl of H.pl) { const v = vus.get(pl.k); pl.g = v ? (v.ab ? 1 : 0) : grace && !pl.g ? 0 : 1; if (v) pl.ab = v.ab ? 1 : 0; }   // ab : « Je reviens »
  if (H.ph === 'salon') H.pl = H.pl.filter(p => !p.g);
  H.ref = {};
  for (const x of vus.values()) {
    let pl = H.pl.find(p => p.k === x.k);
    if (!pl && x.ab) continue;   // sorti de la liste pendant qu'il était parti : il rembarque en revenant
    if (!pl) {
      const meme = H.pl.find(p => cleNom(p.n) === cleNom(x.n));
      if (meme && (!meme.g && !vus.get(meme.k)?.coupe || meme.ab && vus.has(meme.k))) { H.ref[x.k] = 'nom'; continue; }
      if (meme) { pl = meme; pl.k = x.k; pl.g = 0; }
      else {
        if (H.pl.filter(p => !p.g).length >= M.MAX_JOUEURS) { H.ref[x.k] = 'plein'; continue; }
        pl = { id: 'j' + ++H.no, k: x.k, n: x.n, s: 0, d: 0, g: 0, r0: H.ph === 'ecrit' ? H.r : H.r + 1 };
        H.pl.push(pl);
      }
    }
    pl.ov = x.ver !== VERSION && x.k !== H.moi?.k ? 1 : 0;
    if (x.g && H.g && x.g !== H.g) continue;   // réponses d'une autre partie
    pl.e = H.ph === 'ecrit' && x.e === H.r ? 1 : 0;
    if (H.ph === 'ecrit' && Array.isArray(x.a) && x.a[0] === H.r && typeof x.a[1] === 'string' && x.a[1].trim()) H.rep[pl.id] = x.a[1].slice(0, M.MAX_TEXTE);
    if (H.ph === 'vote' && Array.isArray(x.v) && x.v[0] === H.r && H.choix[x.v[1]] && pl.r0 <= H.r) {
      if (H.choix[x.v[1]].by.includes(pl.id)) { delete H.votes[pl.id]; pl.x = 1; } else { H.votes[pl.id] = x.v[1]; pl.x = 0; }
    }
  }
  const la = presents();
  if (H.ph === 'ecrit') {   // tout le monde a fini : 2 s; quelqu'un se ravise juste à temps : on lui rend son temps
    if (la.length && la.every(p => H.rep[p.id] && !p.e)) { if (H.t > 2) { H.tr = H.t; H.t = 2; } } else if (H.tr) { H.t = H.tr; H.tr = 0; }
  }
  if (la.length && H.ph === 'vote' && la.every(p => H.votes[p.id] !== undefined)) H.t = Math.min(H.t, 3);
  pousser();
}
let gel = 0;
function tic() {
  if (!H || H.ph === 'salon' || H.ph === 'fin') return;
  if (H.pz) { if (++gel % 60 === 0) envoye = ''; return pousser(); }   // sur pause; la partie est regardée comme fraîche même après une longue pause
  if (!presents().some(p => p.k !== H.moi?.k)) return pousser();   // tout le monde est parti : on met en pause
  if (salle?.enLigne && !salle.enLigne()) return pousser();       // cet appareil a perdu le réseau : le temps des autres arrête
  if (--H.t <= 0) return suite();
  pousser();
}
function finir() { if (H.ph === 'fin') return; H.ph = 'fin'; H.mq = 0; if (G) H.so = G.victoire(H.so, H.pl); pousser(); }
function nouvelleManche() {
  if (H.qn >= H.tot) { H.bons = H.bons.sort((a, b) => b.v - a.v).slice(0, 5); return finir(); }
  H.qn++; H.r++; Object.assign(H, { ph: 'ecrit', tr: 0, rep: {}, votes: {}, choix: [], rv: [], st: 0 }); H.t = H.tm = Z.temps(H, T_ECRIRE, 'e');
  H.pl.forEach(p => { p.d = 0; p.x = 0; }); pousser();
}
function suite() {
  const q = H.phrases[H.qn - 1];
  if (H.ph === 'ecrit') {
    H.choix = M.construire(q, H.rep, x => C.corriger(x, H.pl.map(p => p.n)));
    if (H.choix.length) { H.ph = 'vote'; H.t = H.tm = Z.temps(H, T_VOTER, 'v'); } else { H.rv = []; H.ph = 'points'; H.t = H.tm = Z.temps(H, T_POINTS, 'l'); }
  } else if (H.ph === 'vote') {
    const d = M.depouiller(H.choix, H.votes, M.multDe(H.qn, H.tot)), nom = id => H.pl.find(p => p.id === id)?.n || '?';
    H.pl.forEach(p => { p.d = d.delta[p.id] || 0; });
    H.rv = d.rv.map(x => ({ ...x, by: x.by.map(nom), f: x.f.map(nom) }));
    H.et = etapes(H.rv); H.st = 0; H.ph = 'devoile'; H.t = Z.temps(H, H.et.length > 1 ? T_ETAPE : T_GAGNANTE, 'l');
  } else if (H.ph === 'devoile') {
    if (H.st < H.et.length - 1) { H.st++; H.t = Z.temps(H, H.st === H.et.length - 1 ? T_GAGNANTE : T_ETAPE, 'l'); }
    else { H.pl.forEach(p => { p.s += p.d; }); noter(H.bons, H.rv, q.p); H.ph = 'points'; H.t = H.tm = Z.temps(H, T_POINTS, 'l'); }
  } else if (H.ph === 'points') return nouvelleManche();
  pousser();
}
// Dévoilement : d'abord toutes les réponses sans vote, ensuite une à la fois jusqu'à la gagnante (les égalités ensemble).
const etapes = rv => { const e = []; const z = rv.filter(x => !x.f.length).length; if (z) e.push(z); for (let i = z; i < rv.length; i++) { if (rv[i].g) { e.push(rv.length); break; } e.push(i + 1); } return e.length ? e : [rv.length]; };
const noter = (bons, rv, q) => { for (const x of rv) if (x.g && !x.m) bons.push({ q, t: x.t, by: x.by, v: x.f.length }); };
const meilleure = rv => { const x = rv.filter(x => x.g).sort((a, b) => a.m - b.m)[0]; return x && { t: x.t, by: x.by, m: x.m }; };
function etat() {
  const s = { c: H.c, ver: VERSION, g: H.g, k: H.cat, ph: H.ph, r: H.r, qn: H.qn, tot: H.tot, m: M.multDe(H.qn, H.tot), t: Math.max(0, H.t), tm: H.tm, ry: H.ry || 'n', ...(H.pz && { pz: 1 }),
    pl: H.pl.map(p => ({ k: p.k, n: p.n, s: p.s, d: p.d, ...(p.g && { g: 1 }), ...(p.g && p.ab && { ab: 1 }), ...((H.ph === 'ecrit' ? H.rep[p.id] && !p.e : H.ph === 'vote' && H.votes[p.id] !== undefined) && { ok: 1 }), ...(p.x && { x: 1 }), ...(H.ph === 'vote' && H.choix.some(c => c.by.includes(p.id)) && { i: H.choix.findIndex(c => c.by.includes(p.id)) }), ...(p.r0 > H.r && H.ph !== 'salon' && { w: 1 }) })) };
  if (Object.keys(H.ref).length) s.ref = H.ref;
  if (H.ph !== 'salon' && H.ph !== 'fin') s.q = H.phrases[H.qn - 1].p;
  if (H.ph === 'vote') s.o = H.choix.map(c => c.t);
  if (H.ph === 'devoile') Object.assign(s, { rv: H.rv.slice(0, H.et[H.st]), nv: H.st ? H.et[H.st - 1] : 0, st: H.st, sn: H.et.length });
  if (H.ph === 'points') { s.best = meilleure(H.rv); if (H.rv.length) s.ec = 1; }
  if (H.ph === 'fin' && H.so) s.so = H.so;
  if (H.ph === 'fin') { s.bons = H.bons.slice(); while (s.bons.length && new TextEncoder().encode(JSON.stringify(s)).length > 3700) s.bons.pop(); }
  return s;
}
function pousser() {
  if (!H || !salle) return;
  const s = HE = marquer(etat()); if (J) J.hs = s;
  const texte = JSON.stringify(s);
  if (texte !== envoye) { envoye = texte; salle.presence({ r: 'h', s }).catch(() => {}); garder('hote', { H, J: J && { ...J, hs: null } }); }
  if (S.v === 'jeu' || S.v === 'tele') { dessiner(); if (J) envoiAuto(s); }
}
function partir() {
  if (H.pl.filter(p => !p.g).length < M.MIN_JOUEURS) return;
  H.pl = H.pl.filter(p => !p.g); H.pl.forEach(p => { p.s = p.d = 0; p.r0 = 0; });
  H.phrases = piger(H.tot, H.cat); H.qn = 0; H.bons = []; nouvelleManche();
}
function piger(n, cat) { const x = M.piger(M.deCategorie(D().phrases, cat), n, lire('vues-' + langue) || []); garder('vues-' + langue, x.vues); return x.pigees; }

// ---------- joueur ----------
async function joindre(code, nom, avant) {
  const n = ++essai;
  aller('attente', { msg: 'connexion', code });
  J = { code, nom, g: avant?.g, k: avant?.k || rid(), my: avant?.my || {}, vote: avant?.vote || {}, brouillon: avant?.brouillon, gr: avant?.gr, ab: avant?.ab, hs: null, trouve: false };
  try { const x = await R.joindre(JEU, code, 'joueur'); if (n !== essai) return x.leave(); salle = x; }
  catch (e) { if (n !== essai) return; J = null; actif(''); return aller('joindre', { code, nom, err: e?.code === 'module' ? 'e_module' : 'e_joindre' }); }
  const moi = J; actif('j'); garderJ();
  if (G && salle.clients) lien = G.lier(salle.clients, code, 'joueur', { jeu: JEU, gr: () => moi.gr, hote: () => !!moi.hs && moi.hs.ph !== 'ferme', suivre: x => J === moi && suivreGang(x) });
  salle.onPeers(c => {
    if (J !== moi) return;
    const h = c.peers.find(p => p.presence?.r === 'h' && M.norm(p.presence.s?.c) === M.norm(code) && Array.isArray(p.presence.s?.pl));
    J.hs = h ? h.presence.s : null;
    if (J.hs?.va) J.va ||= Date.now();
    else if (J.hs && J.hs.ph !== 'ferme') { J.va = 0; const g = J.hs.gr; if (g && (J.gr?.id !== g[0] || J.gr.n !== g[1])) { J.gr = { id: g[0], n: g[1] }; garderJ(); } if (!J.recu) { J.recu = 1; G?.effacer(); } }
    if (h && h.presence.s.g !== J.g) {
      if (J.g) { J.my = {}; J.vote = {}; J.brouillon = null; }
      J.g = h.presence.s.g; garderJ(); salle.presence({ g: J.g || null, ...(!Object.keys(J.my).length && { a: null, v: null }) }).catch(() => {});
    }
    if (h) J.trouve = true; else if (!J.trouve) return;
    if (J.hs?.pz) garderJ();   // une longue pause fait pas vieillir la reprise
    if (S.v === 'attente') { S.v = 'jeu'; garderRetour(); }
    if (S.v === 'jeu') { dessiner(); if (J.hs) envoiAuto(J.hs); }
  });
  // On renvoie aussi ce qu'on avait déjà répondu : utile après un rechargement de la page.
  const der = o => { const r = Math.max(0, ...Object.keys(o).map(Number)); return r ? [r, o[r]] : null; };
  salle.presence({ r: 'j', k: J.k, n: nom, ver: VERSION, d: Date.now(), ...(J.ab && { ab: 1 }), g: J.g || null, a: der(J.my), v: der(J.vote) }).catch(() => {});
  setTimeout(() => { if (J === moi && !J.trouve && S.v === 'attente') { S.v = 'jeu'; dessiner(); } }, avant?.suite ? 40000 : 10000);
  eveil();
}
const garderJ = () => { if (J && !H) garder('joueur', { code: J.code, nom: J.nom, g: J.g, k: J.k, gr: J.gr, ab: J.ab, my: J.my, vote: J.vote, brouillon: J.brouillon }); };
function envoyer(patch) { garderJ(); if (H) { Object.assign(H.moi, patch); recevoir(); } else salle?.presence(patch).catch(() => {}); }
function repondre(texte) {
  const s = J.hs; J.my = { [s.r]: texte }; J.edite = 0; J.brouillon = null;
  envoyer({ a: [s.r, texte], e: null });
  const moi = s.pl.find(p => p.k === J.k); if (!H && moi) { moi.ok = 1; dessiner(); }
}
// Le temps achève : ce qui est écrit part tout seul.
function envoiAuto(s) {
  if (s.pz || J.ab) return;
  if (s.ph !== 'ecrit' || s.t > 2 || J.brouillon?.r !== s.r || !J.brouillon.t.trim()) return;
  if (J.edite === s.r || !s.pl.find(p => p.k === J.k)?.ok) repondre(J.brouillon.t.trim());
}
function fermer() {
  essai++; clearInterval(horloge); lien?.fermer(); lien = null; G?.effacer();
  if (salle) { if (H) salle.presence({ s: { c: H.c, ph: 'ferme', pl: [] } }).catch(() => {}); const x = salle; setTimeout(() => x.leave().catch(() => {}), R.surClaude ? 400 : 0); }
  if (H) garder('hote', null); else if (J) garder('joueur', null);
  salle = H = HE = J = null; pairs = []; actif('');
}
let verrou = null;
async function eveil() { try { if (navigator.wakeLock && document.visibilityState === 'visible' && !verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } } catch { verrou = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (H || J || L)) eveil(); });

// ---------- un seul cell ----------
function commencerUn(gang, n, cat = 'a') {
  L = { cat, pl: gang.map(n => ({ n, s: 0, d: 0 })), ph_: piger(n, cat), i: 0, tour: 0, etape: 'ecrit', ph: 'lire', rep: {}, votes: {}, choix: [], bons: [] };
  L.so = S.so; C.charger(); actif('u'); montrerUn('lire'); eveil();
}
function finirUn() { if (G) S.so = L.so = G.victoire(L.so, L.pl); montrerUn('fin'); }
function montrerUn(ph) { L.ph = ph; garder('un', L); S.v = 'un'; S.err = S.saisie = ''; S.sur = false; dessiner(); }
function tourSuivant() {
  L.tour++;
  if (L.tour < L.pl.length) return montrerUn('passe');
  L.tour = 0;
  if (L.etape === 'ecrit') { L.choix = M.construire(L.ph_[L.i], L.rep, x => C.corriger(x, L.pl.map(p => p.n))); L.etape = 'vote'; return montrerUn('passe'); }
  const d = M.depouiller(L.choix, L.votes, M.multDe(L.i + 1, L.ph_.length)), nom = i => L.pl[i].n;
  L.pl.forEach((p, i) => { p.d = d.delta[i] || 0; });
  L.tout = d.rv.map(x => ({ ...x, by: x.by.map(nom), f: x.f.map(nom) })); L.et = etapes(L.tout); L.st = -1; etapeUn();
}
function etapeUn() { L.st++; Object.assign(L, { rv: L.tout.slice(0, L.et[L.st]), nv: L.st ? L.et[L.st - 1] : 0, sn: L.et.length }); montrerUn('devoile'); }

// ---------- gestes ----------
const lireGang = () => S.gang.map((n, i) => app.querySelector('#n-j' + i)?.value ?? n);
const GESTES = {
  accueil() { fermer(); aller('accueil'); },
  sortir() { fermer(); options.quitter(); },
  langue(i, v) { langue = v; garder('langue', v); aller('accueil'); },
  f_creer() { aller('creer', { nom: S.nom ?? lire('nom') ?? '' }); },
  f_joindre() { aller('joindre', { nom: S.nom ?? lire('nom') ?? '', code: S.code || '' }); },
  f_un() { aller('noms', { gang: S.gang || lire('gang') || ['', ''] }); },
  f_tele() { ouvrir(null, null, true); },
  ajouter() { S.gang = lireGang().concat(''); S.err = ''; dessiner(); app.querySelector('#n-j' + (S.gang.length - 1))?.focus(); },
  retirer(i) { S.gang = lireGang(); S.gang.splice(i, 1); dessiner(); },
  long_un(i) { S.gang = lireGang(); S.long = i; dessiner(); },
  cat_un(i, v) { S.gang = lireGang(); S.cat = v; dessiner(); },
  reprise_h() { const x = lire('hote', REPRISE); x ? ouvrir(null, x) : aller('accueil'); },
  reprise_j() { const x = lire('joueur', REPRISE); x ? joindre(x.code, x.nom, x) : aller('accueil'); },
  reprise_u() { L = lire('un', REPRISE); if (!L) return aller('accueil'); S.so = L.so; C.charger(); actif('u'); montrerUn(L.ph); eveil(); },
  sur() { S.sur = true; dessiner(); }, pas_sur() { if (S.v === 'noms') S.gang = lireGang(); S.sur = false; dessiner(); },
  g_changer() { if (S.v === 'noms') S.gang = lireGang(); S.sur = 'c'; dessiner(); app.querySelector('.n-jeux')?.scrollIntoView?.({ block: 'center' }); },
  g_vers(i, id) { changerJeu(id); },
  g_suite() { const s = G.voir(); if (!s) return aller('accueil'); s.jeu ||= JEU; G.deposer(s); s.jeu === JEU ? demarrerSuite(s) : G.aller(s.jeu); },
  quitter() { if (S.v === 'un') return GESTES.un_quitter(); fermer(); aller('accueil'); },
  // L'hôte garde sa gang : elle attend pendant qu'il choisit sur la page Folleries.
  folleries() { if (G?.liste()?.length && (H || S.v === 'un')) return changerJeu(null); if (S.v === 'un') return GESTES.folleries_oui(); S.sur = 'f'; dessiner(); },
  folleries_oui() { const d = salle ? 500 : 0; GESTES.quitter(); setTimeout(() => location.assign(FOLLERIES), d || 80); },   // le temps que les autres cells apprennent le départ
  async recharger() {   // le navigateur peut garder 10 minutes les vieux fichiers : on les redemande avant de recharger
    part = true; const f = [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.src || e.href).filter(u => u.startsWith(location.origin));
    try { await Promise.all([location.pathname, ...f].map(u => fetch(u, { cache: 'reload' }))); } catch {} location.reload();
  },
  reessayer() { const x = J; fermer(); joindre(x.code, x.nom, x); },
  autre_code() { const x = J; fermer(); aller('joindre', { code: x.trouve ? x.code : '', nom: x.nom }); },
  async inviter() {
    const url = lienPartie(), text = brut('invite', { code: H.c });
    try { if (navigator.share) await navigator.share({ title: brut('titre'), text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); S.copie = true; dessiner(); setTimeout(() => { S.copie = false; if (H?.ph === 'salon') dessiner(); }, 2500); } } catch {}
  },
  h_long(i) { H.tot = i; pousser(); },
  h_cat(i, v) { H.cat = S.cat = v; pousser(); },
  h_partir: partir,
  // Pendant l'écriture, on laisse 2 s pour que ce qui est commencé parte. Un deuxième toucher coupe pas ça.
  pause() { if (!arretable()) return; Z.arreter(H); pousser(); },
  reviens() { if (!dansPartie()) return; J.ab = 1; S.sur = false; garderJ(); salle?.presence({ ab: 1 }).catch(() => {}); dessiner(); self.scrollTo?.(0, 0); },
  rembarque() { if (!J) return; J.ab = 0; garderJ(); salle?.presence({ ab: null }).catch(() => {}); eveil(); dessiner(); self.scrollTo?.(0, 0); },
  h_ry(i, v) { H.ry = Z.choisir(v); pousser(); },
  repartir() { if (!H?.pz) return; Z.repartir(H); recevoir(); },
  h_passer() { if (H.pz) return; if (H.ph !== 'ecrit') return suite(); if (H.t > 2) { H.t = 2; H.tr = 0; pousser(); } else if (seul() || salle?.enLigne && !salle.enLigne()) suite(); },
  h_encore() { H.ph = 'salon'; H.pl = H.pl.filter(p => !p.g); H.pl.forEach(p => { p.s = p.d = 0; }); pousser(); },
  modifier() { J.edite = J.hs.r; J.brouillon = { r: J.hs.r, t: J.my[J.hs.r] || '' }; dernierePhase = ''; envoyer({ e: J.hs.r }); dessiner(); },
  voter(i) {
    if (S.v === 'un') { L.votes[L.tour] = i; return tourSuivant(); }
    J.vote = { [J.hs.r]: i }; envoyer({ v: [J.hs.r, i] }); if (!H) dessiner();
  },
  un_ecrire() { L.etape = 'ecrit'; L.tour = 0; L.rep = {}; L.votes = {}; montrerUn('passe'); },
  un_moi() { montrerUn(L.etape); },
  un_suite() { if (L.st < L.sn - 1) return etapeUn(); L.pl.forEach(p => { p.s += p.d; }); noter(L.bons, L.tout, L.ph_[L.i].p); L.best = meilleure(L.tout); L.ec = L.tout.length; montrerUn('points'); },
  un_phrase() { if (L.i + 1 < L.ph_.length) { L.i++; montrerUn('lire'); } else { L.bons = L.bons.sort((a, b) => b.v - a.v).slice(0, 5); finirUn(); } },
  un_encore() { commencerUn(L.pl.map(p => p.n), L.ph_.length, L.cat); },
  un_quitter() { L = S.so = null; garder('un', null); actif(''); aller('accueil'); }
};
const doigt = e => e.isTrusted || self.FOLLERIES_DOIGT;
app.addEventListener('click', e => { if (H || J || L) eveil(); const b = e.target.closest('[data-a]'); if (b && b.dataset.a !== 'pause' && doigt(e) && Date.now() - neufA < 350) return; if (b && !b.disabled) GESTES[b.dataset.a]?.(+b.dataset.i, b.dataset.i); });
F.installer(app);
app.addEventListener('input', e => { if (e.target.id === 'n-rep' && S.v === 'un') S.saisie = e.target.value; if (e.target.id === 'n-rep' && S.v === 'jeu' && J?.hs) { J.brouillon = { r: J.hs.r, t: e.target.value }; garderJ(); } });
app.addEventListener('keydown', e => { if (e.target.id === 'n-rep' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
app.addEventListener('submit', e => {
  e.preventDefault();
  const v = id => (app.querySelector(id)?.value || '').trim(), rate = k => { S.err = k; dessiner(); };
  if (e.target.id === 'f-creer') { S.nom = v('#n-nom'); if (!cleNom(S.nom)) return rate('e_nom'); garder('nom', S.nom); ouvrir(S.nom); }
  if (e.target.id === 'f-joindre') {
    S.code = netCode(v('#n-code')); S.nom = v('#n-nom');
    if (!S.code) return rate('e_code'); if (!cleNom(S.nom)) return rate('e_nom');
    garder('nom', S.nom); const x = lire('joueur', REPRISE);
    joindre(S.code, S.nom, x && x.code === S.code && x.nom === S.nom ? x : null);
  }
  if (e.target.id === 'f-noms') {
    S.gang = lireGang(); const g = S.gang.map(n => n.trim()).filter(Boolean);
    if (g.length < M.MIN_JOUEURS) return rate('e_deux'); if (new Set(g.map(cleNom)).size < g.length) return rate('e_double');
    garder('gang', g); commencerUn(g, S.long || 7, S.cat);
  }
  if (e.target.id === 'f-rep') {
    const x = v('#n-rep'); if (!x) return rate('e_vide');
    if (S.v === 'un') { L.rep[L.tour] = x; return tourSuivant(); }
    if (J?.hs?.ph === 'ecrit') { S.err = ''; repondre(x); }
  }
});
self.addEventListener('beforeunload', e => { if (H && H.ph !== 'fin' && !part) e.preventDefault(); });

// ---------- démarrage ----------
// Une copie du jeu reste sur le cell : « un seul téléphone » marche au chalet, sans Internet (sw.js).
if (!R.surClaude && !options.quitter && 'serviceWorker' in navigator && location.protocol === 'https:') self.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
R.charger(); G?.charger().then(l => { if (l) { if (S.v === 'noms') S.gang = lireGang(); dessiner(); } });
let c = ''; try { c = new URLSearchParams(location.search).get('c') || ''; } catch {}
const etait = actif(), jv = lire('joueur', REPRISE);
const apporte = G?.pourMoi(JEU);
if (apporte) demarrerSuite(apporte);
else if (etait === 'h' && lire('hote', REPRISE)) GESTES.reprise_h();
else if (etait === 'j' && jv && (!c || M.norm(c) === M.norm(jv.code))) GESTES.reprise_j();
else if (etait === 'u' && lire('un', REPRISE)) GESTES.reprise_u();
else if (c) aller('joindre', { invite: 1, code: netCode(c).slice(0, 14), nom: lire('nom') || '' });
else dessiner();
}
self.Niaiseries = { monter };
})();
