// node tests/moteur.test.js
global.self = global; const assert = require('assert');
require('../langues/fr-CA.js'); require('../js/moteur.js');
const M = NiaiseriesMoteur, L = NIAISERIES_LANGUES['fr-CA'];
// phrases
assert(L.phrases.length >= 60); const cles = new Set(L.phrases.map(x => M.cle(x.p))); assert.equal(cles.size, L.phrases.length, 'clés uniques');
for (const x of L.phrases) { assert.equal(x.p.split('____').length, 2, x.p); assert.equal(x.m.length, 3); assert.equal(new Set(x.m.map(M.norm)).size, 3); for (const m of x.m) assert(m.length <= M.MAX_TEXTE, m); }
// toutes les clés de texte utilisées existent
const src = require('fs').readFileSync(__dirname + '/../js/niaiseries.js', 'utf8');
for (const m of src.matchAll(/\b(?:t|brut|btn|message)\(([^()]*)/g)) for (const k of m[1].matchAll(/'([a-z]+_[a-z0-9_]+)'/g)) if (!/^(f|un|h|long|reprise|autre|pas)_/.test(k[1]) || L.ui[k[1]]) assert(L.ui[k[1]] !== undefined, k[1]);
// catégories : assez de phrases dans chacune, et la mémoire de l'une efface pas celle de l'autre
const A = M.deCategorie(L.phrases, 'a'), K = M.deCategorie(L.phrases, 'k'); assert(A.length >= 60 && K.length >= 60, A.length + ' / ' + K.length); assert(!A.some(x => x.c === 'k') && !K.some(x => !x.c)); assert(L.phrases.every(x => [undefined, 'b', 'k'].includes(x.c)));
{ const deA = A.filter(x => !x.c).slice(0, 5).map(x => M.cle(x.p)), v = M.piger(K, 7, deA.concat(K.map(x => M.cle(x.p)))).vues; assert.equal(v.length, 5 + K.length); assert(deA.every(k => v.includes(k))); }
// pige sans répétition
let vues = [], tirees = []; for (let i = 0; i < 9; i++) { const p = M.piger(L.phrases, 7, vues); vues = p.vues; tirees.push(...p.pigees); } assert.equal(new Set(tirees).size, 63);
{ const T = L.phrases.map(x => M.cle(x.p)), p = M.piger(L.phrases, 7, T); assert.deepEqual(p.pigees.map(x => T.indexOf(M.cle(x.p))).sort(), [0, 1, 2, 3, 4, 5, 6], 'tout est sorti : les plus vieilles reviennent'); assert.equal(p.vues.length, T.length); }
assert.equal(M.piger(L.phrases, 7, L.phrases.slice(2).map(x => M.cle(x.p))).pigees.filter(x => L.phrases.indexOf(x) < 2).length, 2, 'les deux dernières jamais vues sortent d’abord');
// choix
const q = L.phrases[0];
for (const [n, attendu] of [[1, 4], [2, 4], [3, 4], [4, 4], [6, 6], [10, 10]]) { const r = {}; for (let i = 0; i < n; i++) r['j' + i] = 'Réponse ' + i; assert.equal(M.construire(q, r).length, attendu); }
assert.equal(M.construire(q, {}).length, 0);
const dup = M.construire(q, { a: 'Du fromage!', b: 'du  FROMAGE', c: 'l\'auto' }); assert.deepEqual(dup.find(c => c.by.length === 2).by, ['a', 'b']); assert(dup.some(c => c.t === 'l’auto'));
assert.equal(M.construire(q, { a: '😂😂', b: 'x' }).filter(c => c.by.length).length, 2, 'émojis seuls acceptés');
// votes
const ch = [{ t: 'A', by: ['a'] }, { t: 'B', by: ['b'] }, { t: 'C', by: ['c'] }, { t: 'M', by: [], m: 1 }];
let d = M.depouiller(ch, { a: 1, b: 0, c: 0 }, 1); assert.deepEqual(d.delta, { a: 1000, b: 500, c: 0 }); assert.equal(d.rv.at(-1).t, 'A'); assert(!d.rv.some(x => x.m), 'le raton sans vote reste caché');
d = M.depouiller(ch, { a: 0, b: 3, c: 9 }, 2); assert.deepEqual(d.delta, { a: 0, b: 0, c: 0 }); assert.equal(d.rv.at(-1).m, 1);
const c5 = ['a', 'b', 'c', 'd'].map(k => ({ t: k, by: [k] })); d = M.depouiller(c5, { b: 0, c: 0, d: 0 }, 2); assert.equal(d.delta.a, 3000);
for (const [tot, m] of [[4, '1123'], [7, '1112223'], [10, '1111122223']]) assert.equal(Array.from({ length: tot }, (_, i) => M.multDe(i + 1, tot)).join(''), m);
d = M.depouiller(c5, { a: 1, b: 0, c: 3, d: 2 }, 1); assert.equal(d.rv.filter(x => x.g).length, 4, 'égalité générale');
assert.deepEqual(M.gagnants([{ n: 'x', s: 3 }, { n: 'y', s: 3 }, { n: 'z', s: 1 }]), ['x', 'y']);
// correction des fautes
(async () => {
const fs = require('fs'), R = __dirname + '/../'; global.Orthographe = (0, eval)(fs.readFileSync(R + 'js/orthographe.js', 'utf8').replace('const Orthographe=', 'globalThis.Orthographe=') + ';globalThis.Orthographe');
require('../js/correction.js'); const c = (x, g) => FolleriesCorrection.corriger(x, g); assert.equal(c('un elephant'), 'un elephant', 'sans dictionnaire, rien change');
global.fetch = async f => ({ ok: true, text: async () => fs.readFileSync(R + f, 'utf8') }); assert(await FolleriesCorrection.charger());
for (const [a, b] of [['un elephant dans la cusine', 'un éléphant dans la cuisine'], ['mes trois ami', 'mes trois amis'], ['un crokodile en pijama', 'un crocodile en pyjama'], ['ma belle-mere', 'ma belle-mère'], ['les cheval', 'les chevaux'], ['une peirre', 'une pierre'], ['je les mange', 'je les mange'], ['ma sœur les aime', 'ma sœur les aime'], ['ti-guy les achete', 'ti-guy les achète'], ['je debarque', 'je débarque'], ['ferme les porte', 'ferme les portes'], ['pour les chien', 'pour les chiens']]) assert.equal(c(a), b);
for (const x of L.phrases.flatMap(x => x.m)) assert.equal(c(M.polir(x)), M.polir(x), 'réponse du raton changée');
for (const x of ['mononcle kevin', 'matante Ginette', 'câlisse', 'viarge', 'de la marde', 'un niochon', 'un orignalopithèque', 'un bizounomètre', 'noooon', 'what the fuck', 'une game de hockey', 'un hot dog', 'pantoute', 'faque', 'chus tanné', 'deux mille piasses', 'une joke plate', 'laval', 'fortnite', '😂😂']) assert.equal(c(x), x);
assert.equal(c('la face a zebulon'), c('la face a zebulon', ['Zébulon'])); assert.equal(c('un guitarre', ['Guitarre']), 'un guitarre', 'nom de la gang protégé');
assert.equal(M.construire(q, { a: 'un elephant', b: 'Un éléphant' }, c).find(x => x.by.length === 2).t, 'un éléphant');
console.log('correction : OK');
})().catch(e => { console.log('RATÉ', e.message); process.exit(1); });
console.log('moteur : OK,', L.phrases.length, 'phrases :', A.length, 'adultes,', K.length, 'P’tits tannants');
