// Frissítés az internetről. Egyetlen forrása a tvctar/katalogus.json: ebből derül ki, mi új vagy más, és melyik fájl kell hozzá;
// a kiszolgáló mappáit nem nézi. Háromfelé hasonlít: a kiadott adatbázis, az előző kiadás (alap.json) és a saját gyűjtemény.
// Amit a felhasználó átírt, ahhoz nem nyúl; amit törölt, nem hozza vissza.
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import * as KAT from './katalogus.mjs';

export const CIM='https://tvc.homeserver.hu/';
const HELYE={jatekok:'html/gamezip/',kepek:'html/gamepic/',mellekletek:'tvctar/mellekletek/'},FORMA=1,HATAR=2**27;
const hash=b=>createHash('sha256').update(b).digest('hex'),kis=s=>s.toLowerCase(),azonos=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const kepfajl=n=>KAT.TIPUSOK.kepek.test(n)?n:n+'.gif',kepnev=n=>n.replace(/\.gif$/,'');
const url=f=>{const [fajta,nev]=f.split('/');return CIM+HELYE[fajta]+encodeURIComponent(nev)};
const mez=['c','e','k','m','l','y','ny','er','x','pv'];   // a képek és a változatok együtt: a változat a képek sorszámára hivatkozik
const vesz=(p,m)=>m==='pv'?{p:p.p,v:p.v}:p[m];
const tesz=(p,m,x)=>{if(m==='pv'){p.p=x.p;p.v=x.v}else if(x===undefined)delete p[m];else p[m]=x};
// a program fájljai „fajta/név” alakban; f: mire cserélje őket (a helyi név eltérhet a kiadottól)
function fajlok(p,f=x=>x){
  const q=structuredClone(p),csere=(fajta,nev)=>f(fajta+'/'+nev).slice(fajta.length+1);
  for(const v of q.v)if(v[1])v[1]=csere('jatekok',v[1]);
  q.p=q.p.map(n=>kepnev(csere('kepek',kepfajl(n))));
  for(const x of q.x||[])if(!/^https?:/.test(x[1]))x[1]=csere('mellekletek',x[1]);
  return q;
}
const fajllista=p=>{const L=new Set;fajlok(p,f=>(L.add(f),f));return [...L]};

async function letolt(cim,ido){
  const {net}=await import('electron');
  const r=await net.fetch(cim,{cache:'no-store',signal:AbortSignal.timeout(ido)}).catch(e=>{throw Error(/CERT/.test(e.message)?'a kiszolgáló tanúsítványa nem ellenőrizhető':e.name==='TimeoutError'?'letelt az idő':'nem érhető el')});
  if(!r.ok)throw Error(r.status===404?'nincs fent':'hibakód: '+r.status);
  if(+r.headers.get('content-length')>HATAR)throw Error('túl nagy');
  return Buffer.from(await r.arrayBuffer());
}
// a letöltött adatbázist nem vesszük készpénznek: csak a várt alakú adat és fájlnév mehet tovább
export function ellenoriz(D){
  if(D?.forma>FORMA)throw Error('Az internetes adatbázishoz újabb TVC-tár kell.');
  if(D?.forma!==FORMA||!Array.isArray(D.programok)||!D.programok.length||typeof D.fajlok!=='object'||!D.fajlok)throw Error('Az internetes adatbázis hibás.');
  const sz=x=>typeof x==='string',id=new Set;
  for(const p of D.programok){
    const jo=p&&sz(p.id)&&/^[a-z0-9][\w.-]*$/i.test(p.id)&&!id.has(p.id)&&[p.c,p.k,p.m,p.l].every(sz)&&p.c&&Number.isInteger(p.e)&&(!p.y||/^https?:\/\/\S+$/.test(p.y))&&[p.y,p.ny,p.er].every(x=>x===undefined||sz(x))
      &&Array.isArray(p.p)&&p.p.every(sz)&&Array.isArray(p.v)&&p.v.length&&p.v.every(v=>Array.isArray(v)&&[v[0],v[1],v[2],v[4],v[5]].every(sz)&&Number.isInteger(v[3])&&[v[6]||[],v[7]||[]].every(L=>Array.isArray(L)&&L.every(sz))&&(v[8]===undefined||v[8]&&typeof v[8]==='object'))
      &&(p.x===undefined||Array.isArray(p.x)&&p.x.every(x=>Array.isArray(x)&&x.length===2&&x.every(sz)))
      &&fajllista(p).every(f=>{const [fajta,...n]=f.split('/'),i=D.fajlok[f];return n.length===1&&!/[\\:*?"<>|\x00-\x1f]|^\./.test(n[0])&&KAT.TIPUSOK[fajta].test(n[0])&&Array.isArray(i)&&Number.isInteger(i[0])&&i[0]<=HATAR&&/^[0-9a-f]{64}$/.test(i[1])});
    if(!jo)throw Error('Az internetes adatbázis hibás ennél a programnál: '+(p?.c||p?.id||'?'));
    id.add(p.id);
  }
  return D;
}
export const allas={kesz:0,ossz:0};
let D0=null;
async function adatbazis(){
  const b=await letolt(CIM+'tvctar/katalogus.json',60000).catch(e=>{throw Error('Az internetes adatbázis: '+e.message+'.')});
  let D;try{D=JSON.parse(b.toString('utf8'))}catch{throw Error('Az internetes adatbázis hibás.')}
  return ellenoriz(D);
}
// a meglévő fájlok tartalma: „fajta/kisbetűs név” → {nev,hash}
async function meglevok(){
  const M=new Map;
  for(const fajta of Object.keys(HELYE))for(const nev of await KAT.nevek(fajta))M.set(fajta+'/'+kis(nev),{nev,hash:hash(await fs.readFile(KAT.hol(fajta,nev)))});
  return M;
}
// mihez képest változott: az előző átvett kiadás, vagy ha még nem volt ilyen, a gyűjtemény az első módosítása előtt
async function elozo(M){
  const a=await KAT.alapotOlvas();if(a.programok&&a.fajlok)return a;
  const programok=a.elso.map(({helyi,...p})=>p),f={};
  for(const p of programok)for(const n of fajllista(p)){const m=M.get(kis(n));if(m)f[n]=[0,m.hash]}
  return {programok,fajlok:f,atirt:{}};
}
// Mi lenne a frissítés után? Nem ír semmit.
export async function tervez(D){
  const M=await meglevok(),A=await elozo(M),alap=new Map(A.programok.map(p=>[p.id,p])),K=structuredClone(KAT.programok()).map(({helyi,...p})=>p),sajat=new Map(K.map(p=>[p.id,p]));
  const atirt={...A.atirt},kell=new Map,O={uj:[],modosult:[],kikerult:[],megtartva:[],letoltendo:kell,atirt,D,A,szerver:new Map(D.programok.map(p=>[p.id,p]))};
  // egy kiadott fájl helyi neve; ha nincs meg vagy régi, letöltendő. A felhasználó azonos nevű, de más fájlja mellé új néven kerül.
  const foglalt=new Map;
  const helyi=f=>{
    if(foglalt.has(f))return foglalt.get(f);
    const [fajta,nev]=f.split('/'),h=D.fajlok[f][1],regi=A.fajlok[f]?.[1],kit=path.extname(nev),to=nev.slice(0,-kit.length);let cel;
    for(let i=0;;i++){
      const n=i===0?(atirt[f]||f).split('/')[1]:i===1?nev:`${to}-${i}${kit}`,m=M.get(fajta+'/'+kis(n));
      if(!m||m.hash===h||regi&&m.hash===regi){cel=fajta+'/'+(m?.nev||n);if(!m||m.hash!==h){kell.set(f,cel);M.set(fajta+'/'+kis(n),{nev:m?.nev||n,hash:h})}break}
    }
    if(cel===f)delete atirt[f];else atirt[f]=cel;
    foglalt.set(f,cel);return cel;
  };
  const regihelyi=f=>A.atirt?.[f]||f,ki=[];
  for(const s of D.programok){
    const b=alap.get(s.id);let o=sajat.get(s.id);
    if(o&&!b&&kis(o.c)!==kis(s.c)){o.id=KAT.szabadId(o.id,[...sajat.keys(),...O.szerver.keys()]);sajat.delete(s.id);sajat.set(o.id,o);o=null}   // véletlenül azonos azonosító
    if(!o){if(!b){const p=fajlok(s,helyi);O.uj.push(p);ki.push(p)}continue}
    const bh=b&&fajlok(b,regihelyi);let mas=0,sajatja=0;
    for(const m of mez){
      if(b&&azonos(vesz(s,m),vesz(b,m))||!b&&azonos(vesz(o,m),vesz(s,m)))continue;
      const uj=vesz(fajlok(s,m==='pv'||m==='x'?helyi:x=>x),m);
      if(azonos(vesz(o,m),uj))continue;
      if(b&&azonos(vesz(o,m),vesz(bh,m))){tesz(o,m,uj);mas++}else sajatja++;
    }
    // azonos néven kicserélt vagy hiányzó fájl
    const most=new Set(fajllista(o).map(kis));let csere=0;
    for(const f of fajllista(s))if(most.has(kis(regihelyi(f)))||most.has(kis(atirt[f]||f))){const e=kell.size,r=kis(regihelyi(f)),c=helyi(f);if(kell.size>e)csere++;if(kis(c)!==r&&most.has(r))Object.assign(o,fajlok(o,x=>kis(x)===r?c:x))}
    if(mas||csere)O.modosult.push(o);if(sajatja)O.megtartva.push(o);
  }
  for(const b of A.programok)if(!O.szerver.has(b.id)&&sajat.has(b.id)){
    const o=sajat.get(b.id);if(azonos(mez.map(m=>vesz(o,m)),mez.map(m=>vesz(fajlok(b,regihelyi),m)))){O.kikerult.push(o);sajat.delete(b.id)}else O.megtartva.push(o)}
  O.programok=[...sajat.values(),...ki];
  O.meret=[...kell.keys()].reduce((a,f)=>a+D.fajlok[f][0],0);
  return O;
}
const nev=L=>L.map(p=>p.c).sort((a,b)=>a.localeCompare(b,'hu')),osszegez=O=>({uj:nev(O.uj),modosult:nev(O.modosult),kikerult:nev(O.kikerult),megtartva:nev(O.megtartva),fajl:O.letoltendo.size,meret:O.meret,kelt:O.D.kelt||''});
export async function megnez(){
  D0=await adatbazis();const O=await tervez(D0);
  if(!O.uj.length&&!O.modosult.length&&!O.kikerult.length&&!O.letoltendo.size)await KAT.alapotIr({programok:D0.programok,fajlok:D0.fajlok,atirt:O.atirt});   // naprakész: innentől ehhez hasonlítunk
  return osszegez(O);
}
export async function atvesz(){
  if(!D0)throw Error('Előbb nézd meg, van-e frissítés.');
  let O=await tervez(D0);const K=new Map,hibak=[],sor=[...O.letoltendo.keys()];allas.kesz=0;allas.ossz=sor.length;
  await Promise.all(Array.from({length:4},async()=>{for(let f;f=sor.shift();allas.kesz++)try{
    const b=await letolt(url(f),120000);if(hash(b)!==D0.fajlok[f][1])throw Error('más van fent, mint ami az adatbázisban szerepel');K.set(f,b);
  }catch(e){hibak.push(f.split('/')[1]+': '+e.message)}}));
  // aminek valamelyik fájlja nem jött le, az most kimarad: az előző kiadás szerint kezeljük tovább, így legközelebb újra sorra kerül
  const D=D0,rossz=new Set([...O.letoltendo.keys()].filter(f=>!K.has(f)));let kimaradt=0;
  if(rossz.size){
    const alap=new Map(O.A.programok.map(p=>[p.id,p])),P=[],F={...D.fajlok};
    for(const p of D.programok)if(fajllista(p).some(f=>rossz.has(f))){kimaradt++;const b=alap.get(p.id);if(b&&!fajllista(b).some(f=>!O.A.fajlok[f])){P.push(b)}}else P.push(p);
    const kesz=new Set(P.filter(p=>D.programok.includes(p)).flatMap(fajllista));
    for(const p of P)for(const f of fajllista(p))if(!kesz.has(f))F[f]=O.A.fajlok[f];
    O=await tervez({...D,programok:P,fajlok:F});
    for(const f of O.letoltendo.keys())if(!K.has(f))throw Error('A letöltés nem sikerült: '+hibak.slice(0,3).join('; '));
  }
  await KAT.frissul(O,new Map([...O.letoltendo].map(([f,cel])=>[cel,K.get(f)])));
  if(!rossz.size)D0=null;
  return {...osszegez(O),kimaradt,hibak:hibak.slice(0,5)};
}
// --- a feltöltendő mappa előállítása: ugyanaz a szerkezet, mint a kiszolgálón. A zipekből és képekből csak az kerül bele,
// ami az eddig kiadott adatbázisban nincs vagy más; elsőre minden.
export async function kiad(hova){
  let E=null;try{E=await adatbazis()}catch(e){if(!/nincs fent/.test(e.message))throw e}
  const programok=structuredClone(KAT.programok()).map(({helyi,...p})=>p).sort((a,b)=>a.id<b.id?-1:1),F={},hiany=[],n=new Date(),nap=[n.getFullYear(),n.getMonth()+1,n.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
  let cel;for(let i=1;existsSync(cel=path.join(hova,'tvctar-feltoltes-'+nap+(i>1?'-'+i:'')));i++);
  const uj=[];
  for(const f of new Set(programok.flatMap(fajllista))){
    const [fajta,nev]=f.split('/');let b;try{b=await fs.readFile(KAT.hol(fajta,nev))}catch{hiany.push(nev);continue}
    F[f]=[b.length,hash(b)];if(E?.fajlok[f]?.[1]!==F[f][1])uj.push(f);
  }
  if(hiany.length)throw Error('Ezek a fájlok hiányoznak a gyűjteményből: '+hiany.slice(0,5).join(', '));
  const D=ellenoriz({forma:FORMA,kelt:nap,lemezek:KAT.lemezek(),programok,fajlok:F});
  for(const f of uj){const [fajta,nev]=f.split('/'),m=path.join(cel,HELYE[fajta]);await fs.mkdir(m,{recursive:true});await fs.copyFile(KAT.hol(fajta,nev),path.join(m,nev))}
  await fs.mkdir(path.join(cel,'tvctar'),{recursive:true});
  const {programok:P,fajlok:L,...tobbi}=D;
  await fs.writeFile(path.join(cel,'tvctar','katalogus.json'),JSON.stringify(tobbi).slice(0,-1)+',"programok":[\n'+P.map(p=>JSON.stringify(p)).join(',\n')+'\n],"fajlok":'+JSON.stringify(L)+'}\n');
  return {mappa:cel,program:P.length,fajl:uj.length,elso:!E};
}
