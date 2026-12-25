/* Les cas bizarres : doigt trop vite, bouton Retour, noms en émojis, codes avec accents, hôte qui recharge ou s'en va.
   node tests/bizarre.test.js [scénario…]   (mêmes dépendances que partie.test.js) */
const { relais, site, Cell, dors, jusqua } = require('./banc.js'), assert = require('assert');
const JEU = 'niaiseries', etat = c => c.js(`JSON.parse(localStorage.getItem('${JEU}-hote')).v.H`), vers = (c, ph, max = 20000) => jusqua(async () => (await etat(c)).ph === ph, max, 'phase ' + ph);
const NOMS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'];
const gang = async (n, url, r) => { const c = NOMS.slice(0, n).map(x => new Cell(x, url, r.ports)); await Promise.all(c.map(x => x.pret)); const code = await c[0].creer(); for (const x of c.slice(1)) await x.joindre(code); for (const x of c.slice(1)) await jusqua(() => x.voit('T’es dedans'), 15000, x.nom + ' embarque'); return [c, code]; };
const partir = async h => { await h.tap('h_long', 4); await h.tap('h_partir'); };
const existe = (c, s) => c.js(`!!document.querySelector(${JSON.stringify(s)})`), val = (c, s) => c.js(`document.querySelector(${JSON.stringify(s)})?.value`);
// deux vrais touchers de suite, comme un doigt nerveux
const deux = (c, a, puis = a) => c.js(`(()=>{self.FOLLERIES_DOIGT=1;const b=document.querySelector('[data-a="${a}"]');b.click();document.querySelector('[data-a="${puis}"]')?.click();self.FOLLERIES_DOIGT=0;return 1})()`);
const retour = async c => { await c.js(`(history.back(),1)`); await dors(250); };
const S = {
async code(url, r) {   // le code dicté à voix haute, avec son accent et une espace; un nom en émojis
  const h = new Cell('🦝🎉', url, r.ports), code = await h.creer(); await h.js(`1`); const j = new Cell('🦝', url, r.ports), dit = code.replace('E', 'é').replace(/(\d+)/, ' $1').toLowerCase();
  await j.joindre(dit); await jusqua(() => j.voit('T’es dedans'), 12000, dit); const j2 = new Cell('🦝🎉', url, r.ports); await j2.joindre(code); await jusqua(() => j2.voit('Quelqu’un s’appelle déjà'), 12000, 'même nom en émojis');
  return `« ${dit} » trouve la partie; noms en émojis acceptés et distingués`;
},
async retour(url, r) {   // le bouton Retour du cell
  const [c] = await gang(2, url, r); const j = c[1];
  const seul = new Cell('Zed', url, r.ports); await seul.pret; await seul.tap('f_joindre'); assert(await existe(seul, '#f-joindre')); await retour(seul); assert(await existe(seul, '[data-a=f_joindre]'), 'formulaire vers menu');
  await partir(c[0]); await jusqua(() => existe(j, '[data-a=sur]')); await dors(300); await retour(j); assert(await j.voit('Quitter la partie?'), 'question posée'); await retour(j); assert(!(await j.voit('Quitter la partie?')), 'deuxième Retour : on reste');
  await retour(c[0]); assert(await c[0].voit('Fermer la partie'), 'question à l’hôte'); await c[0].tap('pas_sur'); await retour(j); await j.tap('quitter'); await jusqua(() => existe(j, '[data-a=f_joindre]')); await dors(200); assert.equal(await j.js(`JSON.stringify(history.state)`), 'null', 'historique propre au menu');
  return 'formulaire vers menu, question en partie, historique propre';
},
async fin(url, r) {   // le classement final reste quand l'hôte ferme son cell
  const [c] = await gang(2, url, r); await partir(c[0]); await c[0].js(`(()=>{const o=JSON.parse(localStorage.getItem('${JEU}-hote'));o.v.H.ph='fin';o.v.H.bons=[];o.v.H.pl.forEach((p,i)=>p.s=1000*(i+1));localStorage.setItem('${JEU}-hote',JSON.stringify(o));return 1})()`);
  c[0] = await c[0].recharge(); const gagnant = c.at(-1).nom + ' gagne!'; await jusqua(() => c[1].voit(gagnant), 15000, 'fin vue'); await dors(1500);
  await c[0].tap('folleries'); await dors(300); await c[1].voit(gagnant) || assert.fail('changement de jeu : classement perdu'); c[0].tue(); await dors(21000); assert(await c[1].voit(gagnant), (await c[1].texte()).slice(0, 200));
  return 'classement gardé chez les autres';
},
async unseulfini(url, r) { const u = new Cell('Solo', url, r.ports); await u.pret; await u.js(`localStorage.setItem('${JEU}-un',JSON.stringify({ts:Date.now(),v:{ph:'fin',pl:[],i:0}}))`); await u.tap('f_joindre'); await u.tap('accueil'); assert(!(await u.voit('est pas finie'))); return 'une partie finie est pas à reprendre'; },
async passer(url, r) {   // « Passer à la suite » deux fois : les brouillons partent quand même
  const [c] = await gang(3, url, r); await partir(c[0]); for (const x of c) await jusqua(() => existe(x, '#n-rep')); await c[0].ecrire('rép Alpha'); await c[1].remplir({ 'n-rep': 'brouillon de Bravo' }); await deux(c[0], 'h_passer'); await c[0].tap('h_passer').catch(() => {});
  await vers(c[0], 'vote'); assert((await etat(c[0])).choix.some(x => /brouillon de Bravo/.test(x.t))); return 'brouillon gardé';
},
async modifier(url, r) {
  const [c] = await gang(2, url, r); await partir(c[0]); for (const x of c) await jusqua(() => existe(x, '#n-rep')); await c[1].ecrire('première idée'); assert(await c[1].voit('C’est envoyé')); await c[1].tap('modifier'); await c[1].remplir({ 'n-rep': 'meilleure idée' }); await c[0].ecrire('rép Alpha'); await dors(3500);
  assert.equal((await etat(c[0])).ph, 'ecrit', 'on attend celui qui retouche'); await c[0].tap('h_passer'); await vers(c[0], 'vote'); assert((await etat(c[0])).choix.some(x => x.t === 'meilleure idée'), 'la nouvelle version compte'); return 'attendu, et la nouvelle version compte';
},
async recharge(url, r) {
  const [c] = await gang(3, url, r); await partir(c[0]); for (const x of c) await jusqua(() => existe(x, '#n-rep')); await c[0].ecrire('rép Alpha'); await dors(300); c[0] = await c[0].recharge(); await dors(2500); const h = await etat(c[0]); assert(h.ph === 'ecrit' && h.t > 70, h.ph + h.t); return 'l’hôte recharge, il reste ' + h.t + ' s aux autres';
},
async elision(url, r) {
  const u = new Cell('Solo', url, r.ports); await u.pret; const essai = async (p, rep) => { await u.js(`localStorage.setItem('niaiseries-un',JSON.stringify({ts:Date.now(),v:{cat:'a',ph:'points',i:0,ph_:[{p:${JSON.stringify(p)},m:[]}],pl:[{n:'A',s:0,d:0},{n:'B',s:0,d:0}],tour:0,best:{t:${JSON.stringify(rep)},by:['A']},bons:[]}}))`); await u.js(`sessionStorage.setItem('niaiseries-actif','u')`); const v = await u.recharge(); const t = await v.js(`document.querySelector('.n-pancarte').textContent`); Object.assign(u, v); return t; };
  for (const [p, x, bon] of [['À cause de ____.', 'un écureuil', 'À cause d’un écureuil.'], ['C’est parce que ____.', 'elle est tannée', 'C’est parce qu’elle est tannée.'], ['Plein de ____!', 'fromage', 'Plein de fromage!'], ['Il rêve de ____.', 'onze chats', 'Il rêve de onze chats.'], ['Le roi de ____.', 'yogourt', 'Le roi de yogourt.']]) assert.equal((await essai(p, x)).trim(), bon); return 'd’un écureuil, qu’elle';
},
async sansvote(url, r) {
  const [c] = await gang(2, url, r); await partir(c[0]); for (const x of c) { await jusqua(() => existe(x, '#n-rep')); await x.ecrire('rép ' + x.nom); } await vers(c[0], 'vote'); while ((await etat(c[0])).ph !== 'points') { await c[0].tap('h_passer'); await dors(100); } await dors(300);
  for (const x of c) { const t = await x.texte(); assert(t.includes('Personne a voté') && !t.includes('Tu mènes') && !t.includes('raton est déçu'), t.slice(0, 200)); } return 'Personne a voté, pas de « Tu mènes »';
},
async seul(url, r) {
  const [c] = await gang(2, url, r); await partir(c[0]); await jusqua(() => existe(c[1], '#n-rep')); await c[1].tap('sur'); await c[1].tap('quitter'); await jusqua(() => c[0].voit('Le temps est arrêté'), 9000); await c[0].remplir({ 'n-rep': 'je garde ça' }); await dors(1500); assert.equal(await val(c[0], '#n-rep'), 'je garde ça'); return 'pause expliquée';
},
async unseul(url, r) {
  const u = new Cell('Solo', url, r.ports); await u.pret; await u.tap('f_un'); await u.tap('ajouter'); await u.remplir({ 'n-j0': 'Alpha', 'n-j1': 'Bravo', 'n-j2': '🦝' }, 'f-noms'); await u.tap('un_ecrire'); await u.tap('un_moi'); await u.remplir({ 'n-rep': 'presque fini' }); await u.tap('sur'); await u.tap('pas_sur'); assert.equal(await val(u, '#n-rep'), 'presque fini');
  await u.ecrire('a'); for (const x of ['b', 'c']) { await u.tap('un_moi'); assert.equal(await val(u, '#n-rep'), ''); await u.ecrire(x); } await dors(400); await deux(u, 'un_moi', 'voter'); assert(await existe(u, '[data-a=voter]'), 'le 2e toucher a pas voté'); return 'brouillon gardé, 3 joueurs avec 🦝, pas de vote par accident';
}
};
(async () => {
  const choix = process.argv.slice(2), url = await site(), reste = choix.length ? choix : Object.keys(S); let rate = 0;
  await Promise.all([1, 2, 3].map(async () => { for (let k; (k = reste.shift());) { const d = Date.now(); try { const m = await S[k](url, await relais(1)); console.log('OK  ', k, '—', m, `(${((Date.now() - d) / 1000).toFixed(0)} s)`); } catch (e) { rate++; console.log('RATÉ', k, '—', (e.stack || e).slice(0, 700)); } } }));
  process.exit(rate ? 1 : 0);
})();
