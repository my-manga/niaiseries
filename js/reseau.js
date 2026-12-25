/* Réseau commun aux jeux de Folleries. Deux transports, une même interface :
   - site public : relais MQTT publics (WebSocket), plusieurs en parallèle au cas où un tombe;
   - page Claude : la capacité « room ».
   joindre(jeu, code, role) -> { onPeers(f), presence(patch), leave(), enLigne() }
   f({peers:[{peer, sameTab, presence, coupe}]}) ; coupe = son lien est tombé, il est en sursis. Un joueur voit seulement la présence de l'hôte. */
(() => {
const surClaude = !!self.claude?.use;
const RELAIS = ['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const BIBLIO = 'lib/mqtt-5.17.0.min.js';
// SURSIS : temps laissé à un cell coupé (veille, autre app, tunnel) avant que la partie continue sans lui.
const EXPIRE = 45000, SURSIS = 30000, HOTE_PERDU = 16000, BATTEMENT = 4000;
const net = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const fusion = (o, p) => { for (const k in p) if (p[k] === null) delete o[k]; else o[k] = p[k]; };
const lire = b => { try { const s = typeof b === 'string' ? b : new TextDecoder().decode(b); return s ? JSON.parse(s) : null; } catch { return null; } };

let chargement = null;
function charger() {
  if (surClaude || self.mqtt) return Promise.resolve(true);
  return chargement ||= new Promise(ok => {
    const s = document.createElement('script');
    s.src = BIBLIO; s.onload = () => ok(!!self.mqtt); s.onerror = () => { chargement = null; ok(false); };
    document.head.append(s);
  });
}

let salle = null;
async function joindreClaude(jeu, code) {
  salle ||= await Promise.race([self.claude.use('room'), new Promise(r => setTimeout(r, 12000, null))]);
  if (!salle) throw { code: 'module' };
  return salle.join(jeu + '-' + net(code));
}

function joindreMqtt(jeu, code, role, opt) {
  const base = 'folleries-v1/' + jeu + '/' + net(code), UP = base + '/up', DOWN = base + '/down';
  const id = rid(), hote = role === 'hote', moi = {}, ecoute = [];
  let vus = [], mort = false, pret = false, seq = 0;
  const minuteries = [];
  const pair = (peer, presence, coupe) => ({ peer, sameTab: peer === id, presence, coupe: !!coupe });
  const dire = () => { const peers = vus.slice(); for (const f of ecoute) setTimeout(() => mort || f({ peers })); };
  // Une coupure (« will ») donne un sursis; seul un vrai départ (« bye ») retire le joueur tout de suite.
  const will = hote ? undefined : { topic: UP, payload: JSON.stringify({ t: 'will', id }), qos: 0, retain: false };
  const clients = (self.FOLLERIES_RELAIS || RELAIS).map((u, i) => {
    try { return self.mqtt.connect(u, { clientId: 'fol' + id + i, clean: true, connectTimeout: 8000, reconnectPeriod: 1000, keepalive: 15, will, timerVariant: self.Worker ? 'auto' : 'native' }); }
    catch { return null; }
  }).filter(Boolean);
  // Un lien peut avoir l'air ouvert mais être mort (veille, passage du wifi au réseau) : on le coupe pour qu'il se refasse.
  // L'hôte reçoit l'écho de ses propres messages et le joueur entend l'hôte aux 4 s : le silence est donc un signe.
  clients.forEach(c => {
    c.recu = 0; c.patience = 12000;
    c.on('connect', () => { c.recu = Date.now(); }); c.on('message', () => { c.recu = Date.now(); c.patience = 12000; });
  });
  const couper = c => { try { c.stream.destroy(); } catch {} };
  const surveiller = () => { for (const c of clients) if (c.connected && Date.now() - c.recu > c.patience) { c.patience = Math.min(c.patience * 2, 60000); couper(c); } };
  // De retour à l'écran : on se manifeste tout de suite, et un lien qui répond pas en 2,5 s est refait.
  const reveil = () => {
    if (mort || document.visibilityState === 'hidden') return;
    const a = Date.now(); if (pret) envoyerMoi(); publier(UP, { t: 'qui', id });
    setTimeout(() => { if (!mort) for (const c of clients) if (c.connected && c.recu < a) couper(c); }, 2500);
  };
  let envoyerMoi = () => {};
  const signaux = [[document, 'visibilitychange'], [self, 'online'], [self, 'pageshow']];
  signaux.forEach(([o, e]) => o.addEventListener(e, reveil));
  const publier = (sujet, o) => { const s = JSON.stringify(o); for (const c of clients) if (c.connected) try { c.publish(sujet, s, { qos: 0 }); } catch {} };
  const fermer = d => { mort = true; minuteries.forEach(clearInterval); signaux.forEach(([o, e]) => o.removeEventListener(e, reveil)); setTimeout(() => clients.forEach(c => { try { c.end(!d); } catch {} }), d); };
  const api = {
    clients,   // pour le canal de la gang (groupe.js)
    onPeers(f) { ecoute.push(f); setTimeout(() => mort || f({ peers: vus })); },
    enLigne: () => clients.some(c => c.connected && Date.now() - c.recu < 8000),
    presence: null, leave: null
  };
  return new Promise((ok, non) => {
    const refus = code => { if (pret) return; pret = true; clearTimeout(limite); fermer(0); non({ code }); };
    const commencer = () => { if (pret || mort) return; pret = true; clearTimeout(limite); ok(api); };
    const limite = setTimeout(refus, 12000, 'relais');
    if (hote) {
      const joueurs = new Map(); let prevu = false, autre = false, dernier = Date.now();
      const envoyer = () => { prevu = false; if (!mort) publier(DOWN, { t: 'etat', h: id, s: ++seq, ts: Date.now(), p: moi }); };
      const refaire = () => {
        const n = Date.now();
        // L'appareil hôte sort de veille : on laisse le temps aux autres de se manifester.
        if (n - dernier > 10000) for (const v of joueurs.values()) v.at = n;
        dernier = n;
        for (const [k, v] of joueurs) if (n - v.at > EXPIRE) joueurs.delete(k);
        vus = [pair(id, moi), ...[...joueurs].map(([k, v]) => pair(k, v.p, v.coupe))]; dire();
        if (!prevu) { prevu = true; setTimeout(envoyer, 40); }
      };
      envoyerMoi = envoyer;
      for (const c of clients) {
        c.on('connect', () => c.subscribe([UP, DOWN], { qos: 0 }, () => publier(UP, { t: 'qui', id })));
        c.on('message', (sujet, b) => {
          const m = lire(b); if (!m || mort) return;
          if (sujet === DOWN) { if (m.h && m.h !== id) autre = true; return; }
          if (sujet !== UP || typeof m.id !== 'string' || m.id === id) return;
          const cur = joueurs.get(m.id);
          if (m.t === 'qui') return pret && envoyer();
          if (m.t === 'bye') return joueurs.delete(m.id) && refaire();
          if (m.t === 'will') { if (cur) { cur.at = Math.min(cur.at, Date.now() - EXPIRE + SURSIS); cur.coupe = 1; refaire(); } return; }
          if (m.t === 'pres' && m.p && typeof m.p === 'object' && JSON.stringify(m.p).length < 2000) {
            const revenu = cur?.coupe; if (cur && cur.s <= m.s) cur.coupe = 0;
            if (cur && cur.s >= m.s) { if (cur.s === m.s) cur.at = Date.now(); return revenu && refaire(); }
            if (!cur && joueurs.size >= 40) return;
            const pareil = cur && JSON.stringify(cur.p) === JSON.stringify(m.p);
            joueurs.set(m.id, { p: m.p, s: m.s || 0, at: Date.now() });
            if (!pareil || revenu) refaire();
          }
        });
      }
      const attente = setInterval(() => {
        if (!clients.some(c => c.connected)) return;
        clearInterval(attente);
        setTimeout(() => { if (autre && !opt.force) return refus('pris'); commencer(); refaire(); }, 1500);
      }, 200);
      minuteries.push(attente, setInterval(() => { if (pret && !mort) { refaire(); surveiller(); } }, BATTEMENT));
      api.presence = async p => { fusion(moi, p); if (!prevu) { prevu = true; setTimeout(envoyer, 40); } };
      api.leave = async () => { envoyer(); fermer(400); };
    } else {
      let h = null, s = -1, ts = 0, vuA = 0;
      const envoyer = envoyerMoi = () => publier(UP, { t: 'pres', id, s: ++seq, p: moi });
      for (const c of clients) {
        c.on('connect', () => c.subscribe(DOWN, { qos: 0 }, () => mort || envoyer()));
        c.on('message', (sujet, b) => {
          const m = lire(b); if (sujet !== DOWN || !m || m.t !== 'etat' || !m.p || mort) return;
          if (m.h === h ? m.s <= s : m.ts < ts) return;          // vieux message, ou ancien hôte
          h = m.h; s = m.s; ts = m.ts; vuA = Date.now();
          vus = [pair(id, moi), pair(m.h, m.p)]; dire();
        });
      }
      const attente = setInterval(() => { if (clients.some(c => c.connected)) { clearInterval(attente); commencer(); } }, 200);
      minuteries.push(attente, setInterval(() => {
        if (mort) return; envoyer(); surveiller();
        if (vuA && Date.now() - vuA > HOTE_PERDU) { vuA = 0; vus = [pair(id, moi)]; dire(); }
      }, BATTEMENT));
      api.presence = async p => { fusion(moi, p); envoyer(); };
      api.leave = async () => { publier(UP, { t: 'bye', id }); fermer(400); };
    }
  });
}

async function joindre(jeu, code, role, opt = {}) {
  if (surClaude) return joindreClaude(jeu, code);
  if (!await charger()) throw { code: 'module' };
  return joindreMqtt(jeu, code, role, opt);
}
self.FolleriesReseau = { joindre, charger, surClaude };
})();
