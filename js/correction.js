/* Correction des fautes avant le vote. Le correcteur (orthographe.js) est celui de Menteries, copié tel quel.
   Ici, les réponses sont niaiseuses exprès : dans le doute, on touche à rien.
   - lib/mots-blagues-v1.txt : joual, sacres doux, prénoms, villes, marques et anglais courant que le correcteur doit laisser tranquilles;
   - les noms de la gang sont protégés aussi;
   - une faute de frappe est corrigée seulement si le mot est assez long et commence pareil.
   Si le dictionnaire est pas chargé, la réponse passe telle quelle. */
(() => {
const DOSSIER = 'lib/', MOT = /[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*/g;
const nu = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const JAMAIS = new Set('nichon nichons enfoire enfoires putain putains bordel negre negres pede pedes gouine gouines viol violer violeur suicide sexuel sexuelle nazi nazis pisse couille couilles nibard nibards encule encules batard batards'.split(' '));
let attente = null;
function charger() {
  if (typeof Orthographe === 'undefined') return Promise.resolve(false);
  const lire = f => fetch(DOSSIER + f).then(r => { if (!r.ok) throw 0; return r.text(); });
  return attente ||= (async () => Orthographe.charger((await Promise.all([lire('fr-mots-v1.txt'), lire('mots-blagues-v1.txt')])).join('\n')))()
    .catch(() => { attente = null; return false; });
}
const lettres = s => [...s].sort().join('');
function prudent(avant, apres) {
  const a = nu(avant), b = nu(apres), accents = s => s.normalize('NFD').length - s.length;
  if (/(.)\1\1/.test(a) || a === 'mille' || a.endsWith('eux')) return false;     // « nooooon », deux mille, « mangeux » : exprès
  if (a === b && accents(apres) < accents(avant)) return false;                  // un mot déjà accentué est sûrement voulu
  if (a === b || b === a + 's' || b === a + 'x') return true;                    // accents, pluriel
  if (JAMAIS.has(b)) return false;
  if (/a(l|il)$/.test(a) && b === a.replace(/a(l|il)$/, 'aux')) return true;     // cheval -> chevaux
  if (a.length < 5 || a[0] !== b[0]) return false;
  return a.length > 5 || lettres(a) === lettres(b);                             // mot de 5 lettres : seulement deux lettres inversées
}
function corriger(texte, noms = []) {
  try {
    if (!Orthographe.pret()) return texte;
    const gang = new Set(noms.flatMap(n => n.match(MOT) || []).map(nu)), neuf = Orthographe.corriger(texte).match(MOT) || [];
    let i = 0;
    return texte.replace(MOT, m => { const n = neuf[i++]; return n && n !== m && !gang.has(nu(m)) && prudent(m, n) ? n : m; });
  } catch { return texte; }
}
self.FolleriesCorrection = { charger, corriger };
})();
