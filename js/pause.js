/* La pause de l'hôte, commune aux jeux de Folleries. Copie exacte dans chaque jeu : js/pause.js, langues/pause.fr-CA.js et .fx-pause dans finition.css.
   Le jeu garde pz: 1 dans la partie que l'hôte tient et dans l'état qu'il diffuse. Tant que c'est là, aucune phase avance et le temps bouge pas.
   Le reste marche : on peut relire, finir d'écrire, voter, se déconnecter et revenir. Un cell resté à l'ancienne version voit juste le temps arrêté. */
(() => {
const TEXTES = self.FOLLERIES_PAUSE_TEXTES || {}, F = self.FolleriesFinition;
const REPRISE = 10;   // secondes, au moins, pour se remettre dedans après une pause
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brut = (l, k, v = {}) => String((TEXTES[l] || Object.values(TEXTES)[0] || {})[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
// Le bouton du haut, à côté de « Quitter ». cls : les classes de bouton du jeu.
const bouton = (l, cls = '') => `<button type="button" class="${cls} fx-pz" data-a="pause" aria-label="${esc(brut(l, 'b_pause'))}">${ICONE}<span>${esc(brut(l, 'b_pause'))}</span></button>`;
// Le bandeau que tout le monde voit. absents : les noms de ceux qu'on entend pas.
const bandeau = (l, { hote, absents = [], cls = '' } = {}) => `<section class="fx-pause" role="status">${ICONE}<div><h2>${esc(brut(l, 'titre'))}</h2><p>${esc(brut(l, hote ? 'texte_h' : 'texte'))}</p>${absents.length ? `<p><b>${esc(brut(l, 'absents', { noms: absents.join(', ') }))}</b></p>` : ''}</div>${hote ? `<button type="button" class="${cls}" data-a="repartir">${esc(brut(l, 'b_repartir'))}</button>` : ''}</section>`;
function arreter(H) { H.pz = 1; }
function repartir(H) { H.pz = 0; if (!H.tr) H.t = Math.max(H.t, Math.min(H.tm || REPRISE, REPRISE)); }   // tr : tout le monde avait fini, on enchaîne
let avant = null;
function signaler(cle, pz) {   // un son et une vibration quand ça arrête et quand ça repart
  const a = avant; avant = { cle, pz: !!pz }; if (!a || a.cle !== cle || a.pz === !!pz) return;
  F?.son(pz ? 'part' : 'arrive'); F?.vibre(pz ? [60, 80, 60] : 60);
}
self.FolleriesPause = { bouton, bandeau, arreter, repartir, signaler, court: l => brut(l, 'court') };
})();
