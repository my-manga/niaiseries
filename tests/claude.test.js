// Page Claude (capacité « room » imitée, 4 Kio max) et ajout d'une deuxième langue. node tests/claude.test.js
const { JSDOM } = require('jsdom'), fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..'), lire = f => fs.readFileSync(path.join(R, f), 'utf8'), dors = ms => new Promise(r => setTimeout(r, ms));
const salles = new Map(); let no = 0;
const room = { async join(nom) {
  assert(/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(nom), nom); if (!salles.has(nom)) salles.set(nom, new Map());
  const s = salles.get(nom), id = 'p' + ++no, moi = { p: {}, f: [] }; s.set(id, moi);
  const dire = () => { for (const [k, x] of s) for (const f of x.f) setTimeout(() => s.has(k) && f({ peers: [...s].map(([a, b]) => ({ peer: a, sameTab: a === k, isMe: false, kind: 'viewer', presence: b.p })) }), 5); };
  return { onPeers(f) { moi.f.push(f); dire(); }, async leave() { s.delete(id); dire(); },
    async presence(p) { const n = { ...moi.p }; for (const k in p) if (p[k] === null) delete n[k]; else n[k] = JSON.parse(JSON.stringify(p[k])); if (Buffer.byteLength(JSON.stringify(n)) > 4096) throw { code: 'invalid_argument' }; moi.p = Object.freeze(n); dire(); } };
} };
function page(langues = ['fr-CA']) {
  const w = new JSDOM('<main id="app"></main>', { url: 'https://exemple.test/', runScripts: 'outside-only', pretendToBeVisual: true }).window;
  w.claude = { use: async n => n === 'room' ? room : null }; w.scrollTo = () => {}; w.TextEncoder = TextEncoder;
  w.eval(lire('langues/fr-CA.js')); if (langues[1]) w.eval(`{const f=NIAISERIES_LANGUES['fr-CA'];NIAISERIES_LANGUES['en-CA']={...f,nom:'English',nombre:'en-CA',ui:{...f.ui,titre:'Sillies'},phrases:Array.from({length:12},(_,i)=>({p:'Test '+i+' ____.',m:['a','b','c']}))}}`);
  w.eval(lire('langues/finition.fr-CA.js')); for (const f of ['finition', 'reseau', 'moteur', 'niaiseries']) w.eval(lire(`js/${f}.js`)); w.eval(`Niaiseries.monter(document.getElementById('app'))`);
  const q = s => w.document.querySelector(s);
  return { w, q, t: () => q('#app').textContent, tap: (a, i) => { const b = q(`[data-a="${a}"]${i === undefined ? '' : `[data-i="${i}"]`}`); assert(b && !b.disabled, a + ' : ' + q('#app').textContent.slice(0, 200)); b.click(); }, form: (id, o) => { for (const k in o) { q('#' + k).value = o[k]; q('#' + k).dispatchEvent(new w.Event('input', { bubbles: true })); } q('#' + id).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); } };
}
const att = async (f, m) => { for (let i = 0; i < 100; i++) { if (f()) return; await dors(60); } throw new Error('trop long ' + m); };
(async () => {
  const a = page(), b = page(), c = page(); assert.equal(a.q('a.n-btn').href, 'https://my-manga.github.io/niaiseries/');
  a.tap('f_creer'); a.form('f-creer', { 'n-nom': 'Un' }); await att(() => a.q('.n-codegros'), 'salon'); assert(!a.q('#n-qr') && !a.q('[data-a=inviter]'));
  const code = a.q('.n-codegros').textContent; for (const [x, n] of [[b, 'Deux'], [c, 'Trois']]) { x.tap('f_joindre'); x.form('f-joindre', { 'n-code': code.toLowerCase(), 'n-nom': n }); }
  await att(() => a.t().includes('3 joueurs'), 'gang'); a.tap('h_long', 4); a.tap('h_partir');
  for (let i = 1; i <= 4; i++) {
    for (const x of [a, b, c]) { await att(() => x.q('#n-rep') && x.t().includes(`Phrase ${i} de 4`), 'écrire ' + i); x.form('f-rep', { 'n-rep': '<b>x</b> ' + no++ }); }
    for (const x of [a, b, c]) { await att(() => x.q('[data-a=voter]'), 'voter'); assert(!x.q('.n-rep b'), 'HTML échappé'); x.tap('voter'); }
    await att(() => a.t().includes('Qui a écrit'), 'dévoile'); while (!a.t().includes('Total :')) { a.tap('h_passer'); await dors(20); } a.tap('h_passer');
  }
  await att(() => c.q('.n-gagnant'), 'fin'); console.log('page Claude : OK,', c.q('.n-gagnant').textContent);
  const d = page(['fr-CA', 'en-CA']); assert(d.t().includes('English')); d.tap('langue', 'en-CA'); assert(d.t().includes('Sillies')); d.tap('f_un'); d.tap('ajouter'); d.form('f-noms', { 'n-j0': 'A', 'n-j1': 'B', 'n-j2': 'C' }); assert(d.t().includes('Test ')); console.log('deuxième langue sans toucher au code : OK'); process.exit();
})().catch(e => { console.log('RATÉ', e.message.slice(0, 500)); process.exit(1); });
