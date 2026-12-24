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
