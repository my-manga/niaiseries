/* Règles de Niaiseries, sans affichage ni réseau (testable seul). */
(() => {
const MAX_TEXTE = 60, MIN_CHOIX = 4, MIN_JOUEURS = 2, MAX_JOUEURS = 10, POINTS = 500;
// Même pointage que Menteries : 500 par vote, ×1 la première moitié, ×2 la deuxième, ×3 la finale.
const multDe = (i, tot) => i === tot ? 3 : i <= Math.ceil((tot - 1) / 2) ? 1 : 2;
const melanger = (a, r = Math.random) => { a = a.slice(); for (let i = a.length; i > 1;) { const j = r() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Même allure pour toutes les réponses : rien dans la forme ne trahit l'auteur (la majuscule vient du CSS).
const polir = s => {
  return String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTE).replace(/'/g, '’').replace(/([^.])\.$/, '$1').trim();
};
const finir = s => String(s).replace(/\s+/g, ' ').trim().replace(/'/g, '’');   // après la correction : on coupe plus rien, un accent ou un s de plus rentre
const cle = p => { let h = 5381; for (const c of p) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

// Les jamais vues d'abord, au hasard; ensuite celles qui sont sorties il y a le plus longtemps.
function piger(phrases, n, vues = [], r = Math.random) {
  const rang = new Map(vues.map((k, i) => [k, i])), age = x => rang.get(cle(x.p)) ?? -1;
  const pigees = melanger(melanger(phrases, r).sort((a, b) => age(a) - age(b)).slice(0, n), r), prises = new Set(pigees.map(x => cle(x.p)));
  return { pigees, vues: vues.filter(k => !prises.has(k)).concat([...prises]) };
}

// Catégories, comme dans Menteries. c absent : entre adultes; 'b' : les deux; 'k' : P'tits tannants seulement.
const deCategorie = (phrases, cat) => phrases.filter(x => cat === 'k' ? x.c === 'k' || x.c === 'b' : x.c !== 'k');

/* reponses : {joueur: texte} -> choix [{t, by:[joueurs], m:1 si maison}]
   Le raton complète jusqu'à 4 choix : à 3 joueurs, chacun a ainsi 3 réponses entre lesquelles voter.
   Les fautes sont corrigées avant la fusion : « elephant » et « éléphant », c'est la même réponse. */
function construire(phrase, reponses, corriger = x => x, r = Math.random) {
  const g = new Map();
  for (const [k, brut] of Object.entries(reponses)) { const t = corriger(polir(brut)), n = norm(t) || String(t).trim(); if (!n) continue; if (!g.has(n)) g.set(n, { t: finir(t), by: [] }); g.get(n).by.push(k); }
  const choix = [...g.values()];
  if (!choix.length) return [];
  for (const m of melanger(phrase.m, r)) { if (choix.length >= MIN_CHOIX) break; if (!g.has(norm(m))) choix.push({ t: polir(m), by: [], m: 1 }); }
  return melanger(choix, r);
}

/* votes : {joueur: index} -> {delta, rv}. rv est en ordre de dévoilement, gagnante à la fin. */
function depouiller(choix, votes, mult) {
  const delta = {}, qui = choix.map(() => []);
  for (const [k, i] of Object.entries(votes)) if (choix[i] && !choix[i].by.includes(k)) qui[i].push(k);
  const max = Math.max(0, ...qui.map(q => q.length));
  const rv = choix.map((c, i) => {
    const v = qui[i].length, pts = c.m ? 0 : v * POINTS * mult;
    for (const a of c.by) delta[a] = (delta[a] || 0) + pts;
    return { t: c.t, by: c.by, m: c.m ? 1 : 0, f: qui[i], pts, g: v && v === max ? 1 : 0 };
  }).filter(x => x.by.length || x.f.length).sort((a, b) => a.f.length - b.f.length || b.m - a.m);
  return { delta, rv };
}
const gagnants = pl => { const top = Math.max(...pl.map(p => p.s)); return pl.filter(p => p.s === top).map(p => p.n); };
self.NiaiseriesMoteur = { MAX_TEXTE, MIN_JOUEURS, MAX_JOUEURS, melanger, norm, polir, cle, multDe, piger, deCategorie, construire, depouiller, gagnants };
})();
