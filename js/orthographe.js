// orthographe.js : petit correcteur français, sur l'appareil, sans Internet ni service externe.
// Corrige les accents (elephant -> éléphant), une faute de frappe (girafle -> girafe),
// parfois deux sur les longs mots, pis le pluriel simple après les, des, mes, deux… (les chat -> les chats).
// « Les » devant un verbe reste un pronom : « je les mange », « ma sœur les aime ». Dans le doute, on touche à rien.
// Laisse tels quels : les mots qu'il connaît, les noms propres (majuscule), les mots inventés sans voisin proche.
//
// Pour le brancher dans un autre jeu :
//   ajoute orthographe.js dans la page avec une balise script (src="orthographe.js")
//   Orthographe.charger('lib/fr-mots-v1.txt');        // ou Orthographe.charger(texteDuDictionnaire)
//   const t = Orthographe.corriger(reponse);          // retourne le texte corrigé (ou tel quel si le dictionnaire est pas prêt)
// Le dictionnaire est une liste de mots, un par ligne, du plus fréquent au moins fréquent.
// Garde-le en cache (service worker) pour que ça marche hors ligne.
const Orthographe=(()=>{
  let MOTS=null,RANG=null,SANS=null,DEL=null,pret=false,attente=null;
  const IRR={'œil':'yeux'};
  const ACC=/[àâäçéèêëîïôöùûüÿœæ]/;
  const desac=s=>s.replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  // jamais proposer ces mots comme correction (des enfants jouent aussi)
  const JAMAIS=new Set('con cons conne cul culs merde merdes bite bites pute putes chier chie salope salaud baise baiser foutre nique niquer cochonne sexe sexy pénis vagin seins drogue drogues bière bières vin vins'.split(' '));
  const PLURIEL=new Set('les des mes tes ses ces nos vos leurs plusieurs quelques deux trois quatre cinq six sept huit neuf dix douze vingt trente cent mille certains certaines différents différentes nombreux nombreuses'.split(' '));
  const ALPHA='abcdefghijklmnopqrstuvwxyz'.split('');
  function construire(txt){
    const l=txt.split(/\r?\n/);MOTS=new Set();RANG=new Map();SANS=new Map();
    l.forEach((w,i)=>{w=w.trim();if(!w||MOTS.has(w))return;MOTS.add(w);RANG.set(w,i);const k=desac(w);if(!SANS.has(k))SANS.set(k,w)});
    pret=true;
    const bout=()=>{try{indexer(2500)}catch(e){return}if(!DEL.fini)setTimeout(bout,30)};setTimeout(bout,1500); // prépare l'index des deux fautes en arrière-plan
  }
  function charger(src){
    if(pret)return Promise.resolve(true);if(attente)return attente;
    if(typeof src==='string'&&src.includes('\n')){construire(src);return Promise.resolve(true)}
    attente=fetch(src).then(r=>r.ok?r.text():Promise.reject(new Error(r.status))).then(t=>{construire(t);return true}).catch(()=>{attente=null;return false});
    return attente;
  }
  const rang=w=>RANG.has(w)?RANG.get(w):1e9;
  function edits1(w){
    const out=new Set();
    for(let i=0;i<=w.length;i++){
      const a=w.slice(0,i),b=w.slice(i);
      if(b)out.add(a+b.slice(1));                                  // lettre de trop
      if(b.length>1)out.add(a+b[1]+b[0]+b.slice(2));               // deux lettres inversées
      for(const c of ALPHA){if(b)out.add(a+c+b.slice(1));out.add(a+c+b)} // mauvaise lettre, lettre oubliée
    }
    return out;
  }
  function meilleur(cands,max){
    let best=null,br=1e9;
    for(const k of cands){const w=SANS.get(k);if(!w||JAMAIS.has(w))continue;const r=rang(w);if(r<br&&r<max){best=w;br=r}}
    return best;
  }
  function mot(w,premier){
    const low=w.toLowerCase();
    if(low.length<2||/\d/.test(low)||MOTS.has(low))return null;
    if(/[A-ZÀ-ÖØ-ÞŒÆ]/.test(w.slice(1))&&w!==w.toUpperCase())return null; // iPhone, McDo : on touche pas
    if(w.length>1&&w===w.toUpperCase())return null;                // sigle en majuscules
    const cap=w[0]!==low[0];
    if(cap&&!premier)return null;                                   // nom propre probable
    const k=desac(low);
    let r=SANS.get(k);                                              // accents seulement
    if(r&&!JAMAIS.has(r))return r;
    if(cap||low.length<4)return null;                               // 1er mot en majuscule : accents seulement
    if(/(.)\1\1/.test(k)){const c=k.replace(/(.)\1+/g,'$1$1');r=SANS.get(c)||SANS.get(k.replace(/(.)\1+/g,'$1'));if(r&&!JAMAIS.has(r))return r}
    const e1=edits1(k);
    r=meilleur(e1,low.length<6?20000:60000);if(r)return r;
    if(low.length>=7){r=deux(k);if(r)return r}
    return null;
  }
  // deux fautes : index des mots courants sans une lettre (recherche « symmetric delete »)
  const dels=w=>{const o=new Set([w]);for(let i=0;i<w.length;i++)o.add(w.slice(0,i)+w.slice(i+1));return o};
  function dist(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?0:j}
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
    return d[a.length][b.length]}
  let LISTE=null,POS=0;
  function indexer(n){ // construit l'index par petits bouts pour pas geler l'écran
    if(!DEL){DEL=new Map();LISTE=[...MOTS].slice(0,40000);POS=0}
    const fin=Math.min(LISTE.length,POS+n);
    for(;POS<fin;POS++){const w=LISTE[POS];if(w.length<6||JAMAIS.has(w))continue;const kw=desac(w);for(const d of dels(kw)){let a=DEL.get(d);if(!a)DEL.set(d,a=[]);if(a.length<12)a.push(w)}}
    if(POS>=LISTE.length){DEL.fini=true;LISTE=null}
  }
  function deux(k){
    if(!DEL||!DEL.fini)indexer(1e9);
    let best=null,bd=3,br=1e9;
    for(const d of dels(k)){const a=DEL.get(d);if(!a)continue;for(const w of a){const x=dist(k,desac(w));const r=rang(w);if(x<bd||(x===bd&&r<br)){best=w;bd=x;br=r}}}
    return bd<=2?best:null;
  }
  function casse(orig,rep){
    if(orig===orig.toUpperCase()&&orig.length>1)return rep.toUpperCase();
    if(orig[0]!==orig[0].toLowerCase())return rep[0].toUpperCase()+rep.slice(1);
    return rep;
  }
  function pluriel(w){
    const low=w.toLowerCase();if(IRR[low])return IRR[low];if(/[sxz]$/.test(low)||!MOTS.has(low))return null;
    for(const c of [low+'s',low+'x',low.replace(/al$/,'aux'),low.replace(/ail$/,'aux')])if(c!==low&&MOTS.has(c)&&!JAMAIS.has(c))return c;
    return null;
  }
  // ---------- « les » devant un verbe ----------
  const M=s=>new Set(s.split(' '));
  const SUJET=M('je j tu il elle on y ça ca qui nous vous ils elles');
  const CLIT=M('me m te t se s en ne n leur lui');                                        // « je te les donne »
  const DET=M('le la l un une mon ma ton ta son sa ce cet cette notre votre leur les des mes tes ses ces nos vos mononcle matante');
  const FORMES=M('prend vend met voit boit lit dit fait sait tient perd rend sent sort suit veut peut connait connaît reçoit recoit finit choisit mord tond bat attend entend répond repond comprend');
  const AVANT=M('dans sur sous avec chez entre vers contre pour sans par et ou ni comme avant après apres derrière derriere devant tous toutes de à a que quand');
  const enER=w=>/e$/.test(w)&&SANS.has(desac(w)+'r');                                      // mange -> manger
  const verbePossible=w=>enER(w)||FORMES.has(w);
  // av : les mots d'avant dans le même bout de phrase, le dernier est « les ». Vrai si le mot qui suit est sûrement conjugué.
  function pronom(av,low){
    const n=av.length,p=av[n-2];
    if(!p||AVANT.has(p))return false;
    if(SUJET.has(p)||CLIT.has(p))return true;
    if(!verbePossible(low))return false;
    if(DET.has(av[n-3]))return true;                                                       // « ma police les arrête »
    return !(verbePossible(p)||/(er|ir|re|é|ez|ent|ons|ais|ait)$/.test(p));                 // « ferme les porte » : ici, c'est un article
  }
  // un verbe conjugué sans ses accents : achete -> achète, jamais « acheté »
  function conjugue(low){
    if(!enER(low))return null;
    let l=[low],bon=null;                                                                  // chaque « e » du milieu, avec ou sans accent; le mot le plus courant gagne
    for(let i=0;i<low.length-1;i++)if(low[i]==='e')l=l.flatMap(x=>['e','é','è','ê'].map(e=>x.slice(0,i)+e+x.slice(i+1))).slice(0,256);
    for(const c of l)if(MOTS.has(c)&&(bon===null||rang(c)<rang(bon)))bon=c;
    if(bon)return bon;
    const s=SANS.get(low);return s&&!/é$/.test(s)?s:low;
  }
  function corriger(texte){
    if(!pret||typeof texte!=='string')return texte;
    const parts=texte.split(/([A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*)/);
    let vu=0,avant='',av=[];
    for(let i=1;i<parts.length;i+=2){
      const w=parts[i],sep=parts[i-1]||'';
      let n=w;
      if(!/^[\s'’-]*$/.test(sep))av=[];                               // une virgule coupe la phrase
      const low=w.toLowerCase(),les=avant==='les'&&pronom(av,low),sujet=SUJET.has(avant)&&avant!=='y';
      const c=mot(w,vu===0),v=c&&(les||sujet)&&/é$/.test(c)&&conjugue(low);
      if(v)n=casse(w,v);else if(c)n=casse(w,c);
      if(!les&&PLURIEL.has(avant)&&/^\s+$/.test(sep)){const p=pluriel(n);if(p)n=casse(n,p)}
      parts[i]=n;avant=n.toLowerCase();av.push(avant);vu++;
    }
    return parts.join('');
  }
  return {charger,corriger,pret:()=>pret,connu:m=>pret&&MOTS.has(String(m).toLowerCase())};
})();
if(typeof module!=='undefined')module.exports=Orthographe;
