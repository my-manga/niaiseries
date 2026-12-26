/* Groupe commun aux jeux de Folleries : la gang passe d'un jeu à l'autre sans refaire les invitations.
   Copie exacte dans chaque jeu (js/groupe.js + langues/groupe.fr-CA.js). Le protocole est décrit dans PROTOCOLE.md.
   Aucun texte ici (voir langues/groupe.*.js), aucune liste de jeux (voir groupe.json sur la page Folleries). */
(() => {
const DUREE = 30 * 60000, CLE = 'folleries-suite', TEXTES = self.FOLLERIES_GROUPE_TEXTES || {};
const net = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const rid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lireJSON = b => { try { return JSON.parse(typeof b === 'string' ? b : new TextDecoder().decode(b)); } catch { return null; } };
const nomDeJeu = x => typeof x === 'string' && /^[a-z]{3,20}$/.test(x);

// ---------- la suite : ce qu'un appareil emporte d'une page à l'autre ----------
// sessionStorage suit l'onglet; la copie dans localStorage sert seulement si la page se ferme en chemin.
const boites = () => { const l = []; for (const n of ['sessionStorage', 'localStorage']) try { l.push(self[n]); } catch {} return l; };
const fraiche = b => { try { const s = JSON.parse(b.getItem(CLE)); return s && Date.now() - s.ts < DUREE && 'hjtu'.includes(s.role) ? s : null; } catch { return null; } };
const deposer = s => { const x = JSON.stringify({ ...s, ts: Date.now() }); for (const b of boites()) try { b.setItem(CLE, x); } catch {} };
const effacer = () => { for (const b of boites()) try { b.removeItem(CLE); } catch {} };
const voir = () => { for (const b of boites()) { const s = fraiche(b); if (s) return s; } return null; };
// Celle de cet onglet, si elle est pour ce jeu. Elle reste en place jusqu'à « effacer », au cas où la page se recharge en ouvrant.
const pourMoi = jeu => { try { const s = fraiche(sessionStorage); return s && s.jeu === jeu ? s : null; } catch { return null; } };

const dossier = () => location.origin + location.pathname.replace(/[^/]*$/, '');
const adresseDe = id => new URL('../' + id + '/', dossier()).href;
const aller = id => (self.FOLLERIES_ALLER || (u => location.replace(u)))(adresseDe(id));   // replace : le bouton Retour du cell ramène pas dans l'ancien jeu

// Les jeux qui connaissent le protocole, tels que publiés sur la page Folleries. Pas de liste : pas de bouton, le jeu marche comme avant.
let liste = null, demande = null;
const charger = () => demande ||= Promise.resolve().then(() => fetch(new URL('../folleries/groupe.json', dossier()).href, { cache: 'no-cache' })).then(r => r.ok ? r.json() : null)
  .then(l => { if (Array.isArray(l)) liste = l.filter(j => nomDeJeu(j?.id) && j.nom && j.min > 0 && j.max >= j.min); return liste; }).catch(() => { demande = null; return null; });

// ---------- le canal de la gang : un point de rencontre par code, pareil pour tous les jeux ----------
/* clients : les liens MQTT déjà ouverts par le jeu. role : 'hote' ou 'joueur'.
   Hôte   : o = { j, g, n }        répond « ici » à qui cherche la gang.
   Joueur : o = { jeu, gr(), hote(), suivre(x) }   gr() : { id, n } connu ou rien; hote() : vrai s'il entend un hôte ici. */
function lier(clients, code, role, o) {
  const base = 'folleries-v1/gang/' + net(code), UP = base + '/up', DOWN = base + '/down', hote = role === 'hote', id = rid();
  let moi = hote ? { j: o.j, g: o.g, n: o.n } : null, mort = false, dit = 0, seul = Date.now();
  const publier = (sujet, x) => { const s = JSON.stringify(x); for (const c of clients) if (c.connected) try { c.publish(sujet, s, { qos: 0 }); } catch {} };
  const ici = t => { if (!mort) { dit = Date.now(); publier(DOWN, { t, ...moi }); } };
  const ou = () => { if (!mort && !o.hote()) publier(UP, { t: 'ou', id }); };
  function recu(sujet, b) {
    if (mort || sujet !== (hote ? UP : DOWN)) return;
    const m = lireJSON(b); if (!m) return;
    if (hote) { if (m.t === 'ou' && Date.now() - dit > 400) ici('ici'); return; }
    if (m.t !== 'ici' && m.t !== 'va' || !nomDeJeu(m.j) || m.j === o.jeu || typeof m.g !== 'string' || !Number.isInteger(m.n)) return;
    const gr = o.gr(), la = o.hote();
    // Jamais suivre un vieux message ni une autre gang qui aurait le même code.
    const oui = !gr ? !la : m.g === gr.id ? m.n > gr.n || m.n === gr.n && !la : !la && Date.now() - seul > 8000;
    if (oui) { mort = true; clearInterval(horloge); o.suivre({ j: m.j, g: m.g, n: m.n }); }
  }
  const abonner = c => { try { c.subscribe(hote ? UP : DOWN, { qos: 0 }, () => hote ? ici('ici') : ou()); } catch {} };
  clients.forEach(c => { c.on('connect', () => mort || abonner(c)); c.on('message', recu); if (c.connected) abonner(c); });
  const horloge = hote ? 0 : setInterval(() => { if (o.hote()) seul = Date.now(); else ou(); }, 3000);
  return {
    // L'hôte s'en va : j = le prochain jeu, ou null s'il passe par la page Folleries pour choisir.
    annoncer(j, n) { moi = { ...moi, j, n }; [0, 350, 800].forEach(d => setTimeout(ici, d, 'va')); },
    fermer() { mort = true; clearInterval(horloge); }
  };
}

// ---------- textes et choix du jeu ----------
const t = (langue, k, v = {}) => {
  const T = TEXTES[langue] || TEXTES[Object.keys(TEXTES).find(c => c.slice(0, 2) === String(langue).slice(0, 2))] || Object.values(TEXTES)[0] || {};
  let s = T[k] ?? k; if (s.includes('|')) s = s.split('|')[v.nb > 1 ? 1 : 0];
  return s.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
};
const etatDe = (langue, j, n) => n > j.max ? { bloque: 1, mot: t(langue, 'trop', { max: j.max, n }) } : { mot: t(langue, 'joueurs', { min: j.min, max: j.max }) + (n && n < j.min ? '. ' + t(langue, 'manque', { n: j.min - n }) : '') };
/* Bouton « Changer de jeu », ou la carte de choix quand elle est ouverte. P : préfixe des classes du jeu.
   Gestes attendus : g_changer (ouvre), g_vers avec data-i (choisit), pas_sur (ferme). */
function choix({ jeu, langue, P, n, ouvert, un }) {
  const autres = (liste || []).filter(j => j.id !== jeu); if (!autres.length) return '';
  const T = (k, v) => esc(t(langue, k, v));
  if (!ouvert) return `<button type="button" class="${P}btn ${P}pale" data-a="g_changer">${T('changer')}</button>`;
  return `<div class="${P}carte ${P}jeux" role="group" aria-label="${T('changer')}"><h2>${T('choix')}</h2><p>${T(un ? 'choix_un' : 'choix_texte')}</p>
${autres.map(j => { const e = etatDe(langue, j, n); return `<button type="button" class="${P}btn" data-a="g_vers" data-i="${j.id}" ${e.bloque ? 'disabled' : ''}>${esc(j.nom)}<small>${esc(e.mot)}</small></button>`; }).join('')}
<button type="button" class="${P}btn ${P}pale" data-a="pas_sur">${T('rester')}</button></div>`;
}
// ---------- le classement de la soirée ----------
/* so : [parties jouées, [[nom, victoires], …]]. L'hôte le tient, le diffuse à la fin de chaque partie et l'emporte d'un jeu à l'autre.
   Il arrive par le réseau chez les joueurs : on garde seulement ce qui a la bonne forme. */
const MAX_SO = 14, memeNom = n => String(n ?? '').trim().toLowerCase();
const soir = so => {
  if (!Array.isArray(so) || !Number.isInteger(so[0]) || so[0] < 1 || !Array.isArray(so[1])) return null;
  const l = so[1].filter(x => Array.isArray(x) && typeof x[0] === 'string' && x[0].trim() && Number.isInteger(x[1]) && x[1] >= 0).slice(0, MAX_SO).map(x => [x[0].slice(0, 14), Math.min(x[1], 99)]);
  return l.length ? [Math.min(so[0], 99), l] : null;
};
// pl : [{ n, s }] à la fin d'une partie. À égalité, chacun gagne. Personne a de points : la partie compte pas.
function victoire(avant, pl) {
  const so = soir(avant), top = Math.max(0, ...pl.map(p => p.s)); if (!top) return so;
  const l = so ? so[1].map(x => x.slice()) : [];
  for (const p of pl) { let x = l.find(x => memeNom(x[0]) === memeNom(p.n)); if (!x) l.push(x = [String(p.n).slice(0, 14), 0]); if (p.s === top) x[1]++; }
  const la = new Set(pl.map(p => memeNom(p.n)));
  return [(so ? so[0] : 0) + 1, l.sort((a, b) => b[1] - a[1] || la.has(memeNom(b[0])) - la.has(memeNom(a[0]))).slice(0, MAX_SO)];
}
// À partir de la deuxième partie : après une seule, le podium dit déjà tout.
function tableauSoir({ langue, so, P, moi }) {
  const x = soir(so), F = self.FolleriesFinition; if (!x || x[0] < 2 || !F?.rangs) return '';
  return `<section class="${P}carte fx-soir"><h2>${esc(t(langue, 'soir'))}</h2><p>${esc(t(langue, 'soir_texte', { n: x[0] }))}</p>${F.rangs(x[1].map(([n, s]) => ({ n, s, k: memeNom(n) })), { moi: moi && memeNom(moi), nb: n => t(langue, 'victoires', { n, nb: n }) })}</section>`;
}
const meneurs = so => { const x = soir(so); if (!x) return null; const v = Math.max(...x[1].map(l => l[1])); return { noms: x[1].filter(l => l[1] === v).map(l => l[0]), v }; };

// ---------- une invitation reçue par texto s'ouvre dans le navigateur : ce lien passe à l'application Android ----------
/* L'application accepte déjà les adresses du site; Android demande juste de la nommer. Si elle est pas installée, le navigateur
   revient ici avec « sansapp », et le bouton disparaît. */
const sansApp = () => /[?&]sansapp\b/.test(location.search);
function boutonApp({ langue, P, code }) {
  const ua = navigator.userAgent; if (!/Android/i.test(ua) || /FolleriesApp\/|; wv\)/.test(ua) || !code || location.protocol !== 'https:') return '';
  if (sansApp()) return `<p class="fx-app">${esc(t(langue, 'app_absente'))}</p>`;
  const u = location.host + location.pathname.replace(/[^/]*$/, '') + '?c=' + encodeURIComponent(code);
  return `<a class="${P}btn ${P}clair fx-app" href="${esc(`intent://${u}#Intent;scheme=https;package=io.github.mymanga.folleries;S.browser_fallback_url=${encodeURIComponent('https://' + u + '&sansapp=1')};end`)}">${esc(t(langue, 'app_ouvrir'))}</a>`;
}
self.FolleriesGroupe = { soir, victoire, tableauSoir, meneurs, boutonApp, neuf: () => ({ id: rid(), n: 1 }), charger, liste: () => liste, deposer, effacer, voir, pourMoi, aller, lier, t, etatDe, choix };
})();
