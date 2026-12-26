/* Niaiseries : garde une copie du jeu, pour jouer sur un seul téléphone sans Internet.
   Réseau d'abord : en ligne, on prend toujours la dernière version publiée. Les parties à plusieurs cells ont besoin d'Internet.
   Même fichier dans les trois jeux, sauf ces trois lignes. Un nouveau fichier dans index.html : l'ajouter à BASE (un essai le vérifie). */
const JEU = 'niaiseries', V = JEU + '-copie-2';
const BASE = ['./', 'style.css', 'finition.css', 'lib/qrcode-generator-1.4.4.js', 'langues/fr-CA.js', 'js/reseau.js', 'langues/groupe.fr-CA.js', 'js/groupe.js', 'langues/finition.fr-CA.js', 'js/finition.js', 'langues/temps.fr-CA.js', 'js/temps.js', 'js/orthographe.js', 'js/correction.js', 'js/moteur.js', 'js/niaiseries.js'];
const POLICES = 'https://fonts.googleapis.com/css2?family=Overpass:wght@500;700;900&family=Titan+One&display=swap';
// Les lettres du jeu : la feuille de Google, puis les fichiers qu'elle nomme pour nos langues. Sans elles, le jeu marche avec les lettres du cell.
async function polices(c) {
  const r = await fetch(POLICES); if (!r.ok) return; const css = await r.clone().text(); await c.put(POLICES, r);
  const l = css.split('/*').filter(x => /^ latin(-ext)? /.test(x)).flatMap(x => [...x.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]));
  await Promise.all([...new Set(l)].map(async u => { const p = await fetch(u); if (p.ok) await c.put(u, p); }));
}
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => Promise.all([c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))), polices(c).catch(() => {}), c.add('../folleries/groupe.json').catch(() => {})])));
});
// Le domaine est partagé avec les autres jeux : on efface seulement nos vieilles copies.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(JEU + '-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const delai = (p, ms) => new Promise((oui, non) => { const t = setTimeout(() => non(new Error('lent')), ms); p.then(r => { clearTimeout(t); oui(r); }, e => { clearTimeout(t); non(e); }); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), page = r.mode === 'navigate';
  if (r.method !== 'GET') return;
  // Notre dossier, la liste des jeux et les lettres. Les relais des parties passent jamais par ici.
  const nous = u.href.startsWith(self.registration.scope), liste = u.origin === location.origin && u.pathname.endsWith('/folleries/groupe.json'), lettres = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!nous && !liste && !lettres) return;
  e.respondWith((async () => {
    const c = await caches.open(V), sous = page ? './' : r;
    if (lettres && u.hostname === 'fonts.gstatic.com') { const l = await c.match(r.url); if (l) return l; }   // un fichier de lettres change jamais
    try {
      const rep = await delai(lettres ? fetch(r) : fetch(r, { cache: 'no-cache' }), page ? 6000 : 10000);
      if (rep.ok || rep.type === 'opaque') c.put(sous, rep.clone()).catch(() => {});
      return rep;
    } catch (err) {
      const copie = await c.match(page ? './' : r.url, { ignoreVary: true });
      if (copie) return copie;
      throw err;
    }
  })());
});
