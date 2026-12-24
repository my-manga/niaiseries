/* Banc d'essai : de vrais relais MQTT locaux, et un processus par cell (jsdom), qu'on peut geler comme un cell en veille.
   Dépendances (hors du jeu) : NODE_PATH vers un dossier avec jsdom, aedes, ws et jsqr. */
const { fork } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const dors = ms => new Promise(r => setTimeout(r, ms));

async function relais(n = 3) {
  const { Aedes } = require('aedes'), ws = require('ws'), ports = [], serveurs = [], bloques = new Set(), muets = new WeakSet();
  for (let i = 0; i < n; i++) {
    const b = await Aedes.createBroker({ preConnect: (c, p, f) => f(null, ![...bloques].some(x => p.clientId.startsWith(x))), authorizeForward: (c, p) => muets.has(c) ? null : p }), s = http.createServer(), w = new ws.WebSocketServer({ server: s, handleProtocols: p => [...p][0] });
    w.on('connection', (c, req) => b.handle(ws.createWebSocketStream(c), req));
    await new Promise(r => s.listen(0, '127.0.0.1', r)); ports.push('ws://127.0.0.1:' + s.address().port + '/mqtt'); serveurs.push({ b, s, w });
  }
  // décrocher : les liens d'un cell sautent, comme quand Android ou iOS les ferme. Avec ms, il reste sans réseau ce temps-là.
  const decrocher = async (cell, ms = 0) => { const id = cell.lien || await cell.js(`self.LIEN`); if (ms) bloques.add(id); for (const { b } of serveurs) for (const [k, c] of Object.entries(b.clients)) if (k.startsWith(id)) c.conn.destroy(); if (ms) { await dors(ms); bloques.delete(id); } };
  // rendre muet : les liens ont l'air ouverts, mais plus rien n'arrive (passage du wifi au réseau cellulaire)
  const muet = async cell => { const id = await cell.js(`self.LIEN`); for (const { b } of serveurs) for (const [k, c] of Object.entries(b.clients)) if (k.startsWith(id)) muets.add(c); };
  return { ports, serveurs, decrocher, muet, couper(i) { serveurs[i].w.clients.forEach(c => c.terminate()); serveurs[i].s.close(); } };
}
async function site(retouche = (f, x) => x) {
  const s = http.createServer((q, r) => { const f = path.join(RACINE, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(RACINE) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8' }).end(retouche(path.basename(f), fs.readFileSync(f))); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); return 'http://127.0.0.1:' + s.address().port + '/';
}
class Cell {
  constructor(nom, url, ports, memoire) { this.nom = nom; this.args = [nom, url, ports, memoire]; this.p = fork(__filename, ['cell'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); this.att = new Map(); this.n = 0; this.p.on('message', m => { const f = this.att.get(m.n); if (f) { this.att.delete(m.n); m.e ? f[1](new Error(nom + ': ' + m.e)) : f[0](m.v); } }); this.pret = this.dem('init', { url, ports, memoire }); }
  dem(t, x) { return new Promise((o, n) => { const k = ++this.n; this.att.set(k, [o, n]); this.p.send({ n: k, t, x }); }); }
  js(c) { return this.dem('js', c); }
  tap(a, i) { return this.js(`(()=>{const b=document.querySelector('[data-a="${a}"]${i === undefined ? '' : `[data-i="${i}"]`}');if(!b||b.disabled)throw new Error('pas de bouton ${a} ${i ?? ''} : '+document.querySelector('#app').textContent.slice(0,300));b.click();return true})()`); }
  remplir(o, f) { return this.js(`(()=>{for(const [k,v] of Object.entries(${JSON.stringify(o)})){const e=document.querySelector('#'+k);if(!e)throw new Error('pas de champ '+k+' : '+document.querySelector('#app').textContent.slice(0,200));e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}${f ? `document.querySelector('#${f}').requestSubmit();` : ''}return true})()`); }
  html() { return this.js(`document.querySelector('#app').innerHTML`); }
  texte() { return this.js(`document.querySelector('#app').textContent.replace(/\\s+/g,' ')`); }
  memoire() { return this.js(`({l:{...localStorage},s:{...sessionStorage}})`); }
  gele() { this.p.kill('SIGSTOP'); } degele() { this.p.kill('SIGCONT'); }
  tue() { this.p.kill('SIGKILL'); }
  // Mise en veille ou changement d'app : la page gèle, ses liens se ferment, puis elle revient à l'écran.
  async veille(r, ms) { this.lien = await this.js(`self.LIEN`); await this.js(`(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));return 1})()`); this.gele(); await r.decrocher(this); await dors(ms); this.degele(); this.lien = 0; await this.js(`(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));return 1})()`); }
  async recharge(url) { const m = await this.memoire(); this.tue(); const c = new Cell(this.nom, url || this.args[1], this.args[2], m); await c.pret; return c; }
  async creer() { await this.pret; await this.tap('f_creer'); await this.remplir({ 'n-nom': this.nom }, 'f-creer'); await jusqua(() => this.voit('Fais embarquer')); return (await this.js(`document.querySelector('.n-codegros').textContent`)); }
  async joindre(code) { await this.pret; await this.tap('f_joindre'); await this.remplir({ 'n-code': code, 'n-nom': this.nom }, 'f-joindre'); }
  async voit(x) { return (await this.texte()).includes(x); }
  ecrire(t) { return this.remplir({ 'n-rep': t }, 'f-rep'); }
  // vote au hasard parmi les choix permis; renvoie le texte choisi
  voter() { return this.js(`(()=>{const b=[...document.querySelectorAll('[data-a="voter"]')];const x=b[Math.random()*b.length|0];const t=x.textContent;x.click();return t})()`); }
}
async function jusqua(f, max = 20000, quoi = '') { const d = Date.now(); for (;;) { if (await f()) return Date.now() - d; if (Date.now() - d > max) throw new Error('trop long : ' + (quoi || f)); await dors(80); } }
async function partieFinie(cells, { ecrit = (c, i) => c.nom + ' dit ' + i, rapide = true, manche, apres } = {}) {
  for (let i = 1; ; i++) {
    await jusqua(async () => (await cells[0].voit(`Phrase ${i} de`)) || (await cells[0].voit('Les meilleures')), 40000, 'phrase ' + i);
    if (await cells[0].voit('Les meilleures')) return i - 1;
    await Promise.all(cells.map(async c => { await jusqua(() => c.js(`!!document.querySelector('#n-rep')`), 9000, c.nom + ' écrit'); await c.ecrire(ecrit(c, i)); }));
    await Promise.all(cells.map(async c => { await jusqua(() => c.voit('Laquelle est la plus drôle'), 12000, c.nom + ' vote'); }));
    if (manche) await manche(i, cells);
    await Promise.all(cells.map(c => c.voter()));
    await jusqua(() => cells[0].voit('Qui a écrit ça'), 12000);
    if (rapide) while (!(await cells[0].voit('Total :'))) { await cells[0].tap('h_passer').catch(() => {}); await dors(120); }
    await dors(200); if (apres) await apres(); await cells[0].tap('h_passer');
  }
}
function cell() {
  process.on('disconnect', () => process.exit());
  const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom'); let w;
  process.on('message', async m => {
    try {
      let v = true;
      if (m.t === 'init') {
        const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented|Could not load/.test(e.message)) console.log('ERREUR PAGE', e.message, e.cause?.stack || ''); }); vc.on('error', (...a) => console.log('console.error', ...a));
        const d = await JSDOM.fromURL(m.x.url, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, beforeParse(x) {
          x.FOLLERIES_RELAIS = m.x.ports; const dico = m.x.memoire?.dico;   // jsdom a pas fetch : on le prête, sauf dictionnaire « absent » ou « lent »
          x.fetch = f => dico === 'absent' ? Promise.reject(new Error('404')) : dico === 'lent' ? new Promise(() => {}) : fetch(new URL(f, m.x.url)); x.TextEncoder = TextEncoder; x.TextDecoder = TextDecoder; x.scrollTo = () => {};
          x.addEventListener('unhandledrejection', e => console.log('REJET', e.reason));
          for (const [k, s] of [['l', 'localStorage'], ['s', 'sessionStorage']]) for (const [a, b] of Object.entries(m.x.memoire?.[k] || {})) x[s].setItem(a, b);
        } }); w = d.window;
        while (!w.mqtt) await dors(20); { const vrai = w.mqtt; w.mqtt = { connect: (u, o) => { w.LIEN = o.clientId.slice(0, -1); return vrai.connect(u, o); } }; }
        while (!w.Niaiseries || !w.document.querySelector('#app').innerHTML) await dors(20);
      } else { v = w.eval(m.x); if (v && typeof v.then === 'function') v = await v; }
      process.send({ n: m.n, v });
    } catch (e) { process.send({ n: m.n, e: e.message }); }
  });
}
if (process.argv[2] === 'cell') cell(); else module.exports = { relais, site, Cell, dors, jusqua, partieFinie };
