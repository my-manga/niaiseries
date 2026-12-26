/* Le temps de la partie, commun aux jeux de Folleries : la pause de l'hôte, « Je reviens » et le rythme.
   Copie exacte dans chaque jeu : js/temps.js, langues/temps.fr-CA.js et la fin de finition.css.

   Pause : H.pz chez l'hôte, pz: 1 dans l'état diffusé. Tant que c'est là, aucune phase avance et le temps bouge pas. Le reste marche :
   on peut relire, finir d'écrire, voter, se déconnecter et revenir.
   Je reviens : le joueur met ab: 1 dans sa présence. L'hôte le traite comme quelqu'un de déconnecté (personne l'attend, sa réponse et ses points restent),
   sauf que son nom est réservé et que la gang voit qu'il revient.
   Rythme : H.ry, r (relax), n (normal) ou v (vite), choisi au salon et gardé sur l'appareil d'un jeu à l'autre.
   Un cell resté à l'ancienne version joue quand même : il voit juste le temps arrêté, ou un joueur absent. */
(() => {
const TEXTES = self.FOLLERIES_TEMPS_TEXTES || {}, F = self.FolleriesFinition;
const REPRISE = 10;   // secondes, au moins, pour se remettre dedans après une pause
// e : écrire ou jaser, l : ce qui passe à l'écran, v : lire et voter. Vite touche pas au vote : il ferme déjà dès que tout le monde a voté.
const K = { r: { e: 1.5, l: 1.3, v: 1.5 }, n: { e: 1, l: 1, v: 1 }, v: { e: .7, l: .85, v: 1 } }, RYTHMES = Object.keys(K), CLE = 'folleries-rythme';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brut = (l, k, v = {}) => String((TEXTES[l] || Object.values(TEXTES)[0] || {})[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? ''), t = (...a) => esc(brut(...a));
const ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';

// ---------- la pause ----------
// Le bouton du haut, à côté de « Quitter ». cls : les classes de bouton du jeu.
const bouton = (l, cls = '') => `<button type="button" class="${cls} fx-pz" data-a="pause" aria-label="${t(l, 'b_pause')}">${ICONE}<span>${t(l, 'b_pause')}</span></button>`;
// Le bandeau que tout le monde voit. absents : les noms de ceux qu'on entend pas.
const bandeau = (l, { hote, absents = [], cls = '' } = {}) => `<section class="fx-pause" role="status">${ICONE}<div><h2>${t(l, 'titre')}</h2><p>${t(l, hote ? 'texte_h' : 'texte')}</p>${absents.length ? `<p><b>${t(l, 'absents', { noms: absents.join(', ') })}</b></p>` : ''}</div>${hote ? `<button type="button" class="${cls}" data-a="repartir">${t(l, 'b_repartir')}</button>` : ''}</section>`;
function arreter(H) { H.pz = 1; }
function repartir(H) { H.pz = 0; if (!H.tr) H.t = Math.max(H.t, Math.min(H.tm || REPRISE, REPRISE)); }   // tr : tout le monde avait fini, on enchaîne
let avant = null;
function signaler(cle, pz) {   // un son et une vibration quand ça arrête et quand ça repart
  const a = avant; avant = { cle, pz: !!pz }; if (!a || a.cle !== cle || a.pz === !!pz) return;
  F?.son(pz ? 'part' : 'arrive'); F?.vibre(pz ? [60, 80, 60] : 60);
}

// ---------- je reviens ----------
const reviens = (l, cls = '') => `<div class="fx-reviens"><button type="button" class="${cls}" data-a="reviens">${t(l, 'b_reviens')}</button><p>${t(l, 'reviens_note')}</p></div>`;
const parti = (l, cls = '') => `<section class="fx-parti"><h2>${t(l, 'parti')}</h2><p>${t(l, 'parti2')}</p><button type="button" class="${cls}" data-a="rembarque">${t(l, 'b_rembarque')}</button></section>`;
const partis = (l, noms) => noms.length ? `<p class="fx-partis">${t(l, 'partis', { noms: noms.join(', ') })}</p>` : '';

// ---------- le rythme ----------
const bon = r => RYTHMES.includes(r) ? r : 'n';
const rythme = () => { try { return bon(localStorage.getItem(CLE)); } catch { return 'n'; } };
const choisir = r => { try { localStorage.setItem(CLE, bon(r)); } catch {} return bon(r); };
const temps = (H, n, genre) => Math.round(n * K[bon(H.ry)][genre]);
// Même forme que le choix de la longueur. P : le préfixe des classes du jeu.
const choixRythme = (l, P, r) => `<fieldset class="${P}long"><legend>${t(l, 'rythme')}</legend>${RYTHMES.map(x => `<button type="button" class="${P}btn ${P}petit ${P}${bon(r) === x ? 'sel' : 'pale'}" aria-pressed="${bon(r) === x}" data-a="h_ry" data-i="${x}">${t(l, 'ry_' + x)}</button>`).join('')}<p>${t(l, 'ry_' + bon(r) + '_texte')}</p></fieldset>`;
const ligneRythme = (l, r) => r ? `<p>${t(l, 'rythme')} : <b>${t(l, 'ry_' + bon(r))}</b></p>` : '';

self.FolleriesTemps = { bouton, bandeau, arreter, repartir, signaler, court: l => brut(l, 'court'), reviens, parti, partis, RYTHMES, rythme, choisir, temps, choixRythme, ligneRythme, t };
})();
