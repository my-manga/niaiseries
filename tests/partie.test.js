// node tests/partie.test.js [scénario…]  — chaque scénario est une partie complète simulée
const { relais, site, Cell, dors, jusqua, partieFinie } = require('./banc.js'), assert = require('assert');
const gang = async (n, url, ports) => { const c = Array.from({ length: n }, (_, i) => new Cell(['Alpha', 'Bravo', 'Charlie', 'Delta', 'Écho', 'Foxtrot', 'Golf', 'Hôtel', 'India', 'Juliette'][i], url, ports)); await Promise.all(c.map(x => x.pret)); const code = await c[0].creer(); await Promise.all(c.slice(1).map(x => x.joindre(code))); await jusqua(() => c[0].voit(n + ' joueurs')); return [c, code]; };
const etatHote = c => c.js(`JSON.parse(localStorage.getItem('niaiseries-hote')).v.H`);
// Lit vraiment le code QR affiché (dépendance de test : jsqr).
async function lireQR(c) {
  const svg = await c.js(`document.querySelector('#n-qr svg')?.outerHTML||''`); assert(svg, 'pas de code QR');
  const n = +/viewBox="0 0 (\d+)/.exec(svg)[1], m = 16, w = n + 2 * m, d = new Uint8ClampedArray(w * w * 4).fill(255);
  for (const [, x, y, l, h] of svg.matchAll(/M(\d+),(\d+)l(\d+),0 0,(\d+)/g)) for (let j = +y; j < +y + +h; j++) for (let i = +x; i < +x + +l; i++) d.fill(0, ((j + m) * w + i + m) * 4, ((j + m) * w + i + m) * 4 + 3);
  return require('jsqr')(d, w, w)?.data;
}
async function vide(x, ou) { await jusqua(() => x.js(`!!document.querySelector('#n-rep')`), 12000, x.nom + ' écrit, ' + ou); const v = await x.js(`document.querySelector('#n-rep').value`); assert.equal(v, '', `${x.nom}, ${ou} : la case contient encore « ${v} »`); }
async function partieVide(tient, js, ou) {
  await tient.tap('h_long', 4); await tient.tap('h_partir');
  for (let i = 1; i <= 4; i++) {
    await jusqua(() => tient.voit(`Phrase ${i} de 4`)); for (const x of js) await vide(x, ou + ', phrase ' + i);
    for (const x of js) await x.ecrire(`${x.nom} ${ou} ${i}`);
    for (const x of js) { await jusqua(() => x.js(`!!document.querySelector('[data-a=voter]')`)); assert(!(await x.js(`!!document.querySelector('.n-bulle.n-sel')`)), 'ancien vote encore là'); await x.voter(); }
    await jusqua(() => tient.voit('Qui a écrit ça'), 12000); while (!(await tient.js(`!!document.querySelector('.n-tableau')`))) { await tient.tap('h_passer').catch(() => {}); await dors(100); } await tient.tap('h_passer');
  }
  await jusqua(() => tient.js(`!!document.querySelector('.n-gagnant')`));
}
const S = {
async trois(url, r) {   // 3 joueurs, 4 phrases, votes vérifiés, puis on rejoue
  const [c] = await gang(3, url, r.ports); await c[0].tap('h_long', 4); await c[0].tap('h_partir');
  let bulles = [], fuite = 0; const H0 = [];
  const n = await partieFinie(c, { apres: async () => { const h = await etatHote(c[0]); H0.push(h.pl.map(p => p.d)); }, manche: async (i, cs) => { for (const x of cs) { const h = await x.html(); bulles.push((h.match(/data-a="voter"/g) || []).length); assert(h.includes('La tienne'), x.nom + ' voit pas la sienne'); if (/par (Alpha|Bravo|Charlie)/.test(h)) fuite++; } } });
  assert.equal(n, 4); assert(bulles.every(x => x === 3), 'chacun vote parmi 3 : ' + bulles); assert.equal(fuite, 0);
  const attendu = [500, 500, 1000, 1500]; H0.forEach((r, i) => assert(r.every(d => d % attendu[i] === 0) && r.some(d => d), 'ronde ' + (i + 1) + ' : ' + r)); assert.equal(H0.length, 4);
  const H = await etatHote(c[0]), somme = H.pl.reduce((a, p) => a + p.s, 0); assert(somme > 0 && somme % 500 === 0);
  await Promise.all(c.map(x => jusqua(() => x.js(`!!document.querySelector('.n-gagnant')`), 5000)));
  const fins = await Promise.all(c.map(x => x.js(`document.querySelector('.n-gagnant').textContent`))); assert(fins[0] && fins.every(f => f === fins[0]), fins.join('|'));
  await c[0].tap('h_encore'); await jusqua(() => c[1].voit('T’es dedans')); await c[0].tap('h_partir'); await jusqua(() => c[2].voit('Phrase 1 de 4')); const H2 = await etatHote(c[0]); assert(H2.pl.every(p => p.s === 0)); assert(!H2.phrases.some(p => H.phrases.some(q => q.p === p.p)), 'nouvelles phrases');
  return `4 phrases, ${fins[0]} (${somme} points donnés), rejouée`;
},
async veille(url, r) {  // l'hôte gèle 55 s pendant l'écriture, un joueur gèle 25 s au vote
  const [c] = await gang(4, url, r.ports); await c[0].tap('h_long', 4); await c[0].tap('h_partir');
  await jusqua(() => c[3].js(`!!document.querySelector('#n-rep')`)); await c[1].ecrire('avant la veille'); await dors(500);
  const t0 = (await etatHote(c[0])).t; c[0].gele(); await jusqua(() => c[2].voit('On attend l’hôte'), 25000); await dors(38000); c[0].degele();
  const ret = await jusqua(() => c[2].js(`!!document.querySelector('#n-rep')`), 15000); await dors(3000);
  const H = await etatHote(c[0]); assert.equal(H.ph, 'ecrit', 'la partie a sauté une étape au réveil'); assert.equal(H.qn, 1); assert(t0 - H.t < 20, 'le temps a continué');
  for (const i of [0, 2, 3]) { await jusqua(() => c[i].js(`!!document.querySelector('#n-rep')`)); await c[i].ecrire('après ' + i); }
  await jusqua(() => c[3].voit('Laquelle est')); assert(/avant la veille/i.test(await c[3].texte()), 'réponse d’avant la veille perdue');
  c[3].gele(); await Promise.all([0, 1, 2].map(i => c[i].voter())); await dors(5000); assert.equal((await etatHote(c[0])).ph, 'vote', 'a pas attendu le joueur en veille'); c[3].degele(); await dors(1500); await c[3].voter();
  await jusqua(() => c[3].voit('Qui a écrit ça'), 10000);
  return `hôte de retour, partie reprise en ${(ret / 1000).toFixed(1)} s, réponses gardées`;
},
async retours(url, r) { // rechargement d'un joueur, changement de cell, nom pris, retardataire, rechargement de l'hôte
  let [c, code] = await gang(4, url, r.ports); await c[0].tap('h_long', 4);
  const faux = new Cell('bravo', url, r.ports); await faux.joindre(code); await jusqua(() => faux.voit('Quelqu’un s’appelle déjà')); faux.tue();
  await c[0].tap('h_partir'); await jusqua(() => c[1].js(`!!document.querySelector('#n-rep')`));
  await c[1].ecrire('réponse de Bravo'); await c[2].remplir({ 'n-rep': 'brouillon de Charlie' }); await dors(400);
  c[1] = await c[1].recharge(); c[2] = await c[2].recharge();
  await jusqua(() => c[1].voit('C’est envoyé'), 9000, 'Bravo revient'); await jusqua(() => c[2].js(`document.querySelector('#n-rep')?.value==='brouillon de Charlie'`), 9000, 'brouillon');
  let H = await etatHote(c[0]); assert.equal(H.pl.length, 4); assert.equal(H.ph, 'ecrit');
  c[3].tue(); await dors(11000); const autre = new Cell('Delta', url, r.ports); await autre.joindre(code); await jusqua(() => autre.js(`!!document.querySelector('#n-rep')`), 40000, 'Delta sur un autre cell'); c[3] = autre;
  assert.equal((await etatHote(c[0])).pl.length, 4);
  c[0] = await c[0].recharge(); await jusqua(() => c[0].js(`!!document.querySelector('#n-rep')`), 12000, 'hôte rechargé'); H = await etatHote(c[0]); assert.equal(H.ph, 'ecrit'); assert.equal(H.rep[H.pl.find(p => p.n === 'Bravo').id], 'réponse de Bravo');
  await dors(1500); await c[0].tap('h_passer'); await jusqua(() => c[3].voit('Laquelle est'), 9000); assert(/brouillon de Charlie/i.test(await c[3].texte()), 'le brouillon part tout seul');
  const tard = new Cell('Zoulou', url, r.ports); await tard.joindre(code); await jusqua(() => tard.voit('prochaine phrase')); 
  await Promise.all(c.map(x => x.voter())); await jusqua(() => c[1].voit('Qui a écrit')); while (!(await c[0].voit('Phrase 2 de'))) { await c[0].tap('h_passer').catch(() => {}); await dors(150); }
  await jusqua(() => tard.js(`!!document.querySelector('#n-rep')`)); 
  await c[0].tap('sur'); await c[0].tap('quitter'); await jusqua(() => tard.voit('a fermé la partie'));
  return 'rechargements, changement de cell, nom pris, retardataire et fermeture';
},
async dix(url, r) {     // 10 joueurs, textes les plus longs, taille des messages, 11e refusé
  const [c, code] = await gang(10, url, r.ports);
  const onze = new Cell('Kilo', url, r.ports); await onze.joindre(code); await jusqua(() => onze.voit('La partie est pleine')); onze.tue();
  await c[0].js(`(()=>{const p=self.FolleriesReseau;self.maxi=0;const s=self.JSON.stringify;self.JSON.stringify=(o,...a)=>{const x=s(o,...a);if(o&&o.pl&&o.ph)self.maxi=Math.max(self.maxi,new TextEncoder().encode(x).length);return x};return 1})()`);
  await c[0].tap('h_long', 4); await c[0].tap('h_partir');
  const n = await partieFinie(c, { ecrit: (x, i) => (x.nom + i + ' é').padEnd(60, 'éà ') }); assert.equal(n, 4);
  const m = await c[0].js('maxi'); assert(m < 3990, 'trop gros : ' + m); return 'message le plus gros : ' + m + ' octets';
},
async panne(url, r) {   // un relais tombe en pleine partie, un autre a jamais répondu
  const [c] = await gang(3, url, [r.ports[0], r.ports[1], 'ws://127.0.0.1:9/mqtt']); await c[0].tap('h_long', 4); await c[0].tap('h_partir');
  const n = await partieFinie(c, { manche: async i => { if (i === 2) r.couper(0); } }); assert.equal(n, 4); return 'partie finie avec un seul relais sur trois';
},
async modes(url, r) {    // les quatre mêmes choix que Menteries, et un code QR qui mène à la partie
  const c = new Cell('Un', url, r.ports); await c.pret;
  assert.deepEqual(await c.js(`[...document.querySelectorAll('.n-pile [data-a]')].map(b=>b.textContent)`), ['Jouer sur un seul téléphone', 'Créer une partie (écran télé)', 'Créer une partie, tout le monde sur son cell', 'Rejoindre avec un code']);
  const code = await c.creer(), lu = await lireQR(c); assert.equal(lu, url + '?c=' + code);
  const d = new Cell('Deux', lu, r.ports); await d.pret; assert.equal(await d.js(`document.querySelector('#n-code').value`), code); await d.remplir({ 'n-nom': 'Deux' }, 'f-joindre');
  await jusqua(() => c.voit('2 joueurs')); await c.tap('h_cat', 'k'); await jusqua(() => d.voit('P’tits tannants')); await c.tap('h_long', 4); await c.tap('h_partir');
  const n = await partieFinie([c, d]); assert.equal(n, 4); const H = await etatHote(c); assert(H.phrases.every(p => p.c), 'phrase pour adultes chez les enfants'); return 'partie à 2 par code QR, P’tits tannants';
},
async tele(url, r) {     // l'écran télé tient la partie sans jouer; il est rechargé en plein vote
  let T = new Cell('Télé', url, r.ports); await T.pret; await T.tap('f_tele'); await jusqua(() => T.voit('Fais embarquer')); assert(await T.voit('0 joueur')); assert(await T.js(`document.querySelector('[data-a=h_partir]').disabled`));
  const lu = await lireQR(T), c = ['Alpha', 'Bravo', 'Charlie'].map(n => new Cell(n, lu, r.ports)); for (const x of c) { await x.pret; await x.remplir({ 'n-nom': x.nom }, 'f-joindre'); }
  await jusqua(() => T.voit('3 joueurs')); await T.tap('h_long', 4); await T.tap('h_partir');
  for (let i = 1; i <= 4; i++) {
    await jusqua(() => T.voit(`Phrase ${i} de 4`)); assert(await T.voit('Écrivez votre niaiserie')); assert(!(await T.js(`!!document.querySelector('#n-rep')`)));
    for (const x of c) { await jusqua(() => x.js(`!!document.querySelector('#n-rep')`)); await x.ecrire(x.nom + i); }
    await jusqua(() => T.voit('Votez pour la plus drôle')); assert.equal(await T.js(`document.querySelectorAll('.n-bulle').length`), 4); assert.equal(await T.js(`document.querySelectorAll('[data-a=voter]').length`), 0); assert(!/par Alpha/.test(await T.texte()));
    if (i === 2) { T = await T.recharge(); await jusqua(() => T.voit('Votez pour la plus drôle'), 9000, 'télé rechargée'); }
    for (const x of c) { await jusqua(() => x.js(`!!document.querySelector('[data-a=voter]')`)); await x.voter(); }
    await jusqua(() => T.voit('Qui a écrit ça'), 12000); while (!(await T.voit('Pointage'))) { await T.tap('h_passer').catch(() => {}); await dors(120); }
    await jusqua(() => c[1].voit('Total :')); await T.tap('h_passer');
  }
  await jusqua(() => T.js(`!!document.querySelector('.n-gagnant')`)); await jusqua(() => c[2].js(`!!document.querySelector('.n-gagnant')`)); assert.equal((await etatHote(T)).pl.length, 3);
  await T.tap('h_encore'); await jusqua(() => c[0].voit('T’es dedans')); await T.tap('sur'); await T.tap('quitter'); await jusqua(() => c[0].voit('a fermé la partie')); assert(await T.voit('Jouer sur un seul téléphone'));
  return '3 joueurs et une télé, rechargée en plein vote';
},
// Deux parties de suite dans chaque mode : la case est toujours vide au début d'une phrase.
async rejouer(url, r) { // chacun son cell : même gang, avec rechargement d'un joueur entre les deux
  const [c] = await gang(2, url, r.ports); await partieVide(c[0], c, 'partie 1');
  c[1] = await c[1].recharge(); await jusqua(() => c[1].js(`!!document.querySelector('.n-gagnant')`)); await c[0].tap('h_encore'); await jusqua(() => c[1].voit('T’es dedans')); await partieVide(c[0], c, 'même gang');
  return 'même gang, cases toujours vides';
},
async nouvelle(url, r) { // chacun son cell : partie fermée, puis une nouvelle avec un nouveau code
  const [c] = await gang(2, url, r.ports); await partieVide(c[0], c, 'partie 1');
  await c[0].tap('sur'); await c[0].tap('quitter'); await jusqua(() => c[1].voit('a fermé la partie')); await c[1].tap('accueil'); const code = await c[0].creer(); await c[1].joindre(code); await jusqua(() => c[0].voit('2 joueurs')); await partieVide(c[0], c, 'nouvelle partie');
  return 'nouveau code, cases toujours vides';
},
async teledeux(url, r) { // écran télé, même gang
  const T = new Cell('Télé', url, r.ports); await T.pret; await T.tap('f_tele'); await jusqua(() => T.voit('Fais embarquer')); const code = await T.js(`document.querySelector('.n-codegros').textContent`), c = ['Alpha', 'Bravo'].map(n => new Cell(n, url, r.ports));
  for (const x of c) await x.joindre(code); await jusqua(() => T.voit('2 joueurs')); await partieVide(T, c, 'télé 1'); await T.tap('h_encore'); await jusqua(() => c[1].voit('T’es dedans')); await partieVide(T, c, 'télé 2');
  return 'même gang, cases toujours vides';
},
async seuldeux(url, r) { // un seul téléphone : même gang, puis retour au menu et nouvelle partie
  const u = new Cell('Solo', url, r.ports); await u.pret; await u.tap('f_un'); await u.remplir({ 'n-j0': 'Aa', 'n-j1': 'Bb' }); await u.tap('long_un', 4); await u.js(`document.querySelector('#f-noms').requestSubmit()`);
  for (const ou of ['partie 1', 'même gang', 'nouvelle']) {
    for (let i = 1; i <= 4; i++) { await jusqua(() => u.voit(`Phrase ${i} de 4`), 2000, ou + ' ' + i); await u.tap('un_ecrire'); for (const n of 'AB') { await u.tap('un_moi'); await vide(u, ou + ', phrase ' + i); await u.ecrire('rép ' + n + i); } for (const n of 'AB') { await u.tap('un_moi'); await u.voter(); } while (!(await u.voit('Pointage'))) await u.tap('un_suite'); await u.tap('un_phrase'); }
    if (ou === 'partie 1') await u.tap('un_encore'); if (ou === 'même gang') { await u.tap('un_quitter'); await u.tap('f_un'); await u.js(`document.querySelector('#f-noms').requestSubmit()`); }
  }
  return 'trois parties, cases toujours vides';
},
async fautes(url, r) {   // fautes corrigées au vote, réponses pareilles fusionnées, chacun reconnaît la sienne, joual et noms laissés tranquilles
  const [c] = await gang(4, url, r.ports); await jusqua(() => c[0].js(`Orthographe.pret()`), 9000, 'dictionnaire'); await c[0].tap('h_long', 4); await c[0].tap('h_partir');
  const dit = ['un elephant geant', 'un éléphant géant', 'matante a pogné une débarque', 'la guitarre a delta'], voulu = ['un éléphant géant', 'un éléphant géant', 'matante a pogné une débarque', 'la guitare a delta'];
  for (const [i, x] of c.entries()) { await jusqua(() => x.js(`!!document.querySelector('#n-rep')`)); await x.ecrire(dit[i]); }
  for (const [i, x] of c.entries()) { await jusqua(() => x.js(`!!document.querySelector('[data-a=voter]')`)); assert.equal(await x.js(`document.querySelector('.n-tienne .n-rep').textContent`), voulu[i]); assert.equal(await x.js(`document.querySelectorAll('.n-tienne').length`), 1); }
  assert.equal((await etatHote(c[0])).choix.filter(x => x.by.length).length, 3); return 'elephant -> éléphant, fusion, « La tienne » au bon endroit';
},
async sansdico(url, r) { // le dictionnaire charge pas, ou jamais : on joue pareil, dans les trois modes
  for (const dico of ['absent', 'lent']) {
    const u = new Cell('Solo', url, r.ports, { dico }); await u.pret; await u.tap('f_un'); await u.remplir({ 'n-j0': 'Aa', 'n-j1': 'Bb' }, 'f-noms'); await u.tap('un_ecrire'); for (const n of 'AB') { await u.tap('un_moi'); await u.ecrire('un elephant ' + n); } await u.tap('un_moi'); assert(await u.voit('un elephant A')); u.tue();
    const h = new Cell('Hôte', url, r.ports, { dico }), j = new Cell('Joueur', url, r.ports, { dico }); await h.pret; await j.joindre(await h.creer()); await jusqua(() => h.voit('2 joueurs')); await h.tap('h_long', 4); await h.tap('h_partir');
    for (const x of [h, j]) { await jusqua(() => x.js(`!!document.querySelector('#n-rep')`)); await x.ecrire('un elephant ' + x.nom); } for (const x of [h, j]) { await jusqua(() => x.js(`!!document.querySelector('[data-a=voter]')`)); assert((await x.js(`document.querySelector('.n-tienne').textContent`)).includes('un elephant ' + x.nom)); }
    const T = new Cell('Télé', url, r.ports, { dico }); await T.pret; await T.tap('f_tele'); await jusqua(() => T.voit('Fais embarquer')); const c = await T.js(`document.querySelector('.n-codegros').textContent`), a = [new Cell('A', url, r.ports), new Cell('B', url, r.ports)]; for (const x of a) await x.joindre(c); await jusqua(() => T.voit('2 joueurs')); await T.tap('h_partir'); for (const x of a) { await jusqua(() => x.js(`!!document.querySelector('#n-rep')`)); await x.ecrire('réponse ' + x.nom); } await jusqua(() => T.voit('Votez pour'));
    [h, j, T, ...a].forEach(x => x.tue());
  }
  return 'dictionnaire absent ou jamais arrivé : les trois modes jouables';
},
async autrepartie(url, r) { // un cell qui se souvient d'une vieille partie embarque dans une nouvelle qui a le même code
  const h = new Cell('Hôte', url, r.ports); await h.pret; const code = await h.creer();
  const vieux = { v: { code, nom: 'Bravo', g: 'vieille', k: 'abc123', my: { 1: 'vieille réponse' }, vote: { 1: 0 }, brouillon: { r: 1, t: 'vieux brouillon' } }, ts: Date.now() };
  const b = new Cell('Bravo', url, r.ports, { l: { 'niaiseries-joueur': JSON.stringify(vieux) } }); await b.pret; await b.tap('reprise_j'); await jusqua(() => h.voit('2 joueurs')); await jusqua(() => b.voit('T’es dedans')); await dors(300);
  await partieVide(h, [h, b], 'même code'); return 'aucune vieille réponse, la case est vide';
},
async folleries(url, r) { // le retour à Folleries : à l'accueil et à la fin, jamais pendant une partie
  const F = 'https://my-manga.github.io/folleries/', ici = await site((f, x) => f === 'niaiseries.js' ? String(x).replace('location.assign(FOLLERIES)', 'self.PARTI = FOLLERIES') : x), a = (x, s) => x.js(`!!document.querySelector('${s}')`), parti = x => jusqua(() => x.js(`self.PARTI === '${F}'`), 3000, x.nom + ' part'), pas = async x => assert(!(await x.voit('Retour à Folleries')), x.nom + ' voit le bouton en pleine partie');
  const u = new Cell('Solo', ici, r.ports); await u.pret; assert.equal(await u.js(`document.querySelector('.n-pile a').href`), F); assert.equal(await u.js(`document.querySelector('.n-pile a').textContent`), 'Retour à Folleries');
  await u.tap('f_un'); await u.remplir({ 'n-j0': 'Aa', 'n-j1': 'Bb' }); await u.tap('long_un', 4); await u.js(`document.querySelector('#f-noms').requestSubmit()`);
  for (let i = 1; i <= 4; i++) { await pas(u); await u.tap('un_ecrire'); for (const n of 'AB') { await pas(u); await u.tap('un_moi'); await pas(u); await u.ecrire(n + i); } for (const n of 'AB') { await u.tap('un_moi'); await pas(u); await u.voter(); } while (!(await u.voit('Pointage'))) { await pas(u); await u.tap('un_suite'); } await pas(u); await u.tap('un_phrase'); }
  await u.tap('folleries'); await parti(u); assert.equal(await u.js(`localStorage.getItem('niaiseries-un')`), null); u.tue();
  const T = new Cell('Télé', ici, r.ports); await T.pret; await T.tap('f_tele'); await jusqua(() => T.voit('Fais embarquer')); await pas(T); const code = await T.js(`document.querySelector('.n-codegros').textContent`), c = ['Alpha', 'Bravo', 'Charlie'].map(n => new Cell(n, ici, r.ports)); for (const x of c) await x.joindre(code); await jusqua(() => T.voit('3 joueurs')); for (const x of c) await pas(x);
  await partieVide(T, c, 'télé'); for (const x of c) await jusqua(() => a(x, '.n-gagnant'));
  await c[0].tap('folleries'); assert(await c[0].voit('Quitter la partie?')); await c[0].tap('pas_sur'); assert(!(await c[0].js(`self.PARTI`))); assert(await a(c[0], '[data-a=folleries]'));
  await c[1].tap('folleries'); await T.tap('folleries'); assert(await T.voit('Fermer la partie pour tout le monde?')); await T.tap('h_encore'); await jusqua(() => c[1].voit('T’es dedans')); for (const x of [T, ...c]) { await pas(x); assert(!(await a(x, '[data-a=folleries_oui]')), 'question restée ouverte'); assert(await a(x, '[data-a=sur]')); }
  await partieVide(T, c, 'télé 2'); for (const x of c) await jusqua(() => a(x, '[data-a=folleries]')); assert(!(await a(c[1], '[data-a=folleries_oui]')));
  await c[1].tap('folleries'); await c[1].tap('folleries_oui'); await parti(c[1]); await jusqua(() => T.js(`JSON.parse(localStorage.getItem('niaiseries-hote')).v.H.pl.length < 3 || JSON.parse(localStorage.getItem('niaiseries-hote')).v.H.pl.some(p => p.g)`), 5000, 'la télé apprend le départ');
  await T.tap('folleries'); await T.tap('folleries_oui'); await parti(T); await jusqua(() => c[0].voit('a fermé la partie')); assert.equal(await T.js(`localStorage.getItem('niaiseries-hote')`), null); return 'accueil et fin seulement; question avant de quitter à plusieurs';
},
async versions(url, r) { // un cell pas à jour, ou un hôte pas à jour : les deux côtés le disent, et la partie marche pareil
  const vieux = await site((f, x) => f === 'niaiseries.js' ? String(x).replace(/VERSION = '[^']+'/, "VERSION = 'vieille'") : x);
  for (const [uh, uj] of [[url, vieux], [vieux, url]]) {
    const h = new Cell('Hôte', uh, r.ports), a = new Cell('Alpha', uj, r.ports), b = new Cell('Bravo', uh, r.ports); await h.pret; const code = await h.creer(); await a.joindre(code); await b.joindre(code); await jusqua(() => h.voit('3 joueurs'));
    await jusqua(() => h.voit('Alpha a une autre version')); await jusqua(() => a.voit('pas la même version')); assert(await a.js(`!!document.querySelector('[data-a=recharger]')`)); assert(!(await b.voit('même version'))); assert(!(await h.voit('Bravo a une autre')));
    await h.tap('h_partir'); await jusqua(() => a.js(`!!document.querySelector('#n-rep')`)); await a.ecrire('ça marche pareil'); await jusqua(async () => Object.keys((await etatHote(h)).rep).length === 1); [h, a, b].forEach(x => x.tue());
  }
  return 'signalée des deux côtés';
},
async silence(url, r) {  // des liens qui ont l'air ouverts mais où plus rien passe : refaits tout seuls, chez un joueur puis chez l'hôte
  const [c] = await gang(3, url, r.ports); await c[0].tap('h_partir'); for (const x of c) await jusqua(() => x.js(`!!document.querySelector('#n-rep')`));
  await r.muet(c[1]); for (const x of c) await x.ecrire(x.nom); const a = await jusqua(() => c[1].js(`!!document.querySelector('[data-a=voter]')`), 25000, 'Bravo rattrape la partie');
  const t0 = (await etatHote(c[0])).t; await r.muet(c[0]); await c[2].voter(); let d = Date.now(); await jusqua(async () => Object.keys((await etatHote(c[0])).votes).length === 1, 25000, 'l’hôte réentend les autres'); const b = Date.now() - d, mange = t0 - (await etatHote(c[0])).t; assert(mange <= 12, 'temps coulé : ' + mange);
  return `joueur rattrapé en ${(a / 1000).toFixed(0)} s, hôte en ${(b / 1000).toFixed(0)} s, ${mange} s de vote mangées`;
},
async six(url, r) {      // partie à 6 : les cells tombent un à la fois, puis l'hôte
  const [c] = await gang(6, url, r.ports), notes = [], note = (q, ms) => notes.push(q + ' ' + (ms / 1000).toFixed(1) + ' s');
  const etat = () => etatHote(c[0]), ecran = (x, s) => x.js(`!!document.querySelector('${s}')`), la = async (nom) => { const p = (await etat()).pl.find(p => p.n === nom); return p && !p.g; };
  await c[0].tap('h_long', 4); await c[0].tap('h_partir'); for (const x of c) await jusqua(() => ecran(x, '#n-rep'));
  // 1. veille courte pendant l'écriture, sans envoyer : la réponse commencée reste
  await c[1].remplir({ 'n-rep': 'brouillon de Bravo' }); await c[1].veille(r, 5000); let d = Date.now(); await jusqua(async () => (await ecran(c[1], '#n-rep')), 15000, 'Bravo revient'); assert(await la('Bravo'), 'Bravo sorti pour 5 s'); assert.equal(await c[1].js(`document.querySelector('#n-rep').value`), 'brouillon de Bravo');
  await c[1].ecrire('Bravo revenu'); await jusqua(async () => { const H = await etat(); return H.rep[H.pl.find(p => p.n === 'Bravo').id]; }, 15000, 'réponse de Bravo reçue'); note('retour après 5 s', Date.now() - d);
  // 2. changement d'app de 18 s pendant que les autres finissent : la phrase l'attend
  const dort = c[2].veille(r, 18000); await dors(800); for (const i of [0, 3, 4, 5]) await c[i].ecrire(c[i].nom + ' 1'); await dort; d = Date.now();
  assert.equal((await etat()).ph, 'ecrit', 'la phrase a passé sans Charlie, parti 18 s'); await jusqua(() => ecran(c[2], '#n-rep'), 15000); await c[2].ecrire('Charlie revenu'); await jusqua(async () => (await etat()).ph === 'vote', 15000, 'au vote'); note('retour après 18 s', Date.now() - d);
  // 3. vote fait, puis veille : le vote reste, même écran au retour
  for (const x of c) await jusqua(() => ecran(x, '[data-a=voter]')); await c[3].voter(); await dors(500); const v = (await etat()).votes; await c[3].veille(r, 6000); await jusqua(() => ecran(c[3], '.n-bulle.n-sel'), 9000, 'vote de Delta encore marqué'); assert.deepEqual((await etat()).votes, v);
  // 4. réseau perdu 12 s (métro, ascenseur) sans que la page gèle, vote fait hors ligne
  const coupe = r.decrocher(c[4], 12000); await dors(1500); await c[4].voter(); await coupe; d = Date.now(); await jusqua(async () => { const H = await etat(); return H.votes[H.pl.find(p => p.n === 'Écho').id] !== undefined; }, 15000, 'vote hors ligne de Écho'); note('vote hors ligne arrivé', Date.now() - d);
  // 5. l'hôte tombe 12 s sans réseau, page active : le temps des autres arrête
  const t0 = (await etat()).t; await r.decrocher(c[0], 12000); d = Date.now(); await jusqua(() => c[5].js(`!!document.querySelector('[data-a=voter]')`), 15000, 'Foxtrot revoit le vote'); await dors(1500); const t1 = (await etat()).t; note('temps mangé pendant la coupure de 12 s de l’hôte :', (t0 - t1) * 1000); assert(t0 - t1 <= 8, 'le temps a coulé pendant que l’hôte était coupé : ' + (t0 - t1) + ' s'); assert.equal((await etat()).ph, 'vote');
  for (const i of [0, 1, 2, 5]) await c[i].voter(); await jusqua(async () => (await etat()).ph === 'devoile', 15000, 'dévoilement');
  // 6. l'hôte en veille 20 s, puis 7. une longue veille (55 s) : le joueur est sorti, revient à sa place avec ses points
  await c[0].veille(r, 20000); d = Date.now(); await jusqua(() => c[5].voit('Phrase 1 de'), 15000); note('hôte de retour après 20 s', Date.now() - d);
  while ((await etat()).ph !== 'points') { await c[0].tap('h_passer').catch(() => {}); await dors(150); } const pts = Object.fromEntries((await etat()).pl.map(p => [p.n, p.s])); await c[0].tap('h_passer'); await jusqua(() => ecran(c[5], '#n-rep'));
  const long = c[5].veille(r, 50000); await dors(1000); for (const i of [0, 1, 2, 3, 4]) await c[i].ecrire(c[i].nom + ' 2'); await jusqua(async () => (await etat()).ph === 'vote', 48000, 'la partie continue sans Foxtrot'); assert(!(await la('Foxtrot'))); await long; d = Date.now();
  await jusqua(() => la('Foxtrot'), 15000, 'Foxtrot de retour'); note('retour après 50 s', Date.now() - d); const H = await etat(); assert.equal(H.pl.length, 6, 'joueur en double'); for (const p of H.pl) assert.equal(p.s, pts[p.n], 'points de ' + p.n); await jusqua(async () => (await ecran(c[5], '[data-a=voter]')) || (await c[5].voit('prochaine')), 9000); await jusqua(() => ecran(c[5], '[data-a=voter]'), 5000, 'Foxtrot peut voter');
  return notes.join('; ');
},
async unseul(url, r) {  // un seul cell qu'on se passe, avec rechargement
  let c = new Cell('Solo', url, r.ports); await c.pret; await c.tap('f_un'); await c.tap('ajouter'); await c.remplir({ 'n-j0': 'Aa', 'n-j1': 'Bb', 'n-j2': 'aa' }, 'f-noms'); assert(await c.voit('même nom'));
  await c.remplir({ 'n-j2': 'Cc' }); await c.tap('long_un', 4); await c.js(`document.querySelector('#f-noms').requestSubmit()`);
  for (let i = 1; i <= 4; i++) {
    assert(await c.voit(`Phrase ${i} de 4`)); await c.tap('un_ecrire');
    for (const n of 'ABC') { assert(await c.voit(n + n.toLowerCase())); await c.tap('un_moi'); await c.ecrire('rép ' + n + i); }
    if (i === 2) c = await c.recharge();
    for (const n of 'ABC') { await c.tap('un_moi'); assert(!(await c.js(`[...document.querySelectorAll('[data-a=voter]')].some(b=>b.textContent.includes("rép ${n}${i}"))`))); await c.voter(); }
    while (!(await c.voit('Pointage'))) await c.tap('un_suite'); await c.tap('un_phrase');
  }
  assert(await c.voit('Les meilleures')); await c.tap('un_encore'); assert(await c.voit('Phrase 1 de 4')); return 'complète, reprise après rechargement';
}
};
(async () => {
  const choix = process.argv.slice(2), url = await site(); let rate = 0;
  await Promise.all((choix.length ? choix : Object.keys(S)).map(async k => { const d = Date.now(); try { const m = await S[k](url, await relais()); console.log('OK  ', k, '—', m, `(${((Date.now() - d) / 1000).toFixed(0)} s)`); } catch (e) { rate++; console.log('RATÉ', k, '—', e.message.slice(0, 600)); } }));
  process.exit(rate ? 1 : 0);
})();
