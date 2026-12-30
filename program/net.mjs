// Frissítés az internetről. Egyetlen forrása a tvctar/katalogus.json: ebből derül ki, mi új vagy más; a kiszolgáló mappáit nem nézi.
// Csak az új vagy megváltozott programok zipjeit és képeit tölti le. Háromfelé hasonlít: a kiadott adatbázis, az előző kiadás
// (alap.json) és a saját gyűjtemény. Ami csak nálunk van meg, vagy amit a felhasználó átírt, az marad; amit törölt, nem jön vissza.
// A külön fájlban lévő mellékletekkel nem foglalkozik; a zipben lévők (dok) a zippel együtt jönnek.
import fs from 'node:fs/promises';
import path from 'node:path';
import {jellemzok} from './gyujtemeny.mjs';
import * as KAT from './katalogus.mjs';
import {alair,alairt,osszeg} from './alairas.mjs';
import {kicsomagol} from './zip.mjs';

export const CIM='https://tvc.homeserver.hu/';
const HELYE={jatekok:'html/gamezip/',kepek:'html/gamepic/'},FORMA=1,HATAR=2**27;
const kis=s=>s.toLowerCase(),azonos=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const kepfajl=n=>KAT.TIPUSOK.kepek.test(n)?n:n+'.gif';
const mez=['c','e','k','m','l','y','ny','er','pv'];   // a képek és a változatok együtt: a változat a képek sorszámára hivatkozik
// egy mező értéke az összehasonlításhoz; lemezképnél a tartalma is számít, mert annak nincs CRC-je
const vesz=(p,m,lemezek)=>m==='pv'?[p.p,p.v.map(v=>[...v.slice(0,6),v[6]||[],v[7]||[],v[8]||{},lemezek[v[1]+'|'+v[2]]||''])]:p[m]||'';
const fajllista=p=>[...new Set([...p.v.map(v=>v[1]&&'jatekok/'+v[1]).filter(Boolean),...p.p.map(n=>'kepek/'+kepfajl(n))])];
// a program fájlnevei cserélve (a helyi név eltérhet a kiadottól)
function atnevez(p,f){
  const q=structuredClone(p);for(const v of q.v)if(v[1])v[1]=f('jatekok/'+v[1]).slice(8);
  q.p=q.p.map(n=>f('kepek/'+kepfajl(n)).slice(6).replace(/\.gif$/,''));return q;
}
export async function letolt(cim,ido){
  const {net}=await import('electron');
  const r=await net.fetch(cim,{cache:'no-store',signal:AbortSignal.timeout(ido)}).catch(e=>{throw Error(/CERT/.test(e.message)?'a kiszolgáló tanúsítványa nem ellenőrizhető':e.name==='TimeoutError'?'letelt az idő':'nem érhető el')});
  if(!r.ok)throw Error(r.status===404?'nincs fent':'hibakód: '+r.status);
  if(+r.headers.get('content-length')>HATAR)throw Error('túl nagy');
  const b=Buffer.from(await r.arrayBuffer());if(b.length>HATAR)throw Error('túl nagy');
  return b;
}
// a letöltött adatbázist nem vesszük készpénznek: csak a várt alakú adat és fájlnév mehet tovább
export function ellenoriz(D){
  if(D?.forma>FORMA)throw Error('Az internetes adatbázishoz újabb TVC-tár kell.');
  if(typeof D?.kelt!=='string'||D.wintvc&&!(/^\d+(\.\d+)+$/.test(D.wintvc.verzio)&&/^[0-9a-f]{64}$/.test(D.wintvc.osszeg)))throw Error('Az internetes adatbázis hibás.');
  if(D?.forma!==FORMA||!Array.isArray(D.programok)||!D.programok.length||typeof D.lemezek!=='object'||!D.lemezek||!Object.values(D.lemezek).every(x=>typeof x==='string'))throw Error('Az internetes adatbázis hibás.');
  const sz=x=>typeof x==='string',id=new Set;
  for(const p of D.programok){
    const jo=p&&sz(p.id)&&/^[a-z0-9][\w.-]*$/i.test(p.id)&&!id.has(p.id)&&[p.c,p.k,p.m,p.l].every(sz)&&p.c&&Number.isInteger(p.e)&&(!p.y||/^https?:\/\/\S+$/.test(p.y))&&[p.y,p.ny,p.er].every(x=>x===undefined||sz(x))
      &&Array.isArray(p.p)&&p.p.every(sz)&&Array.isArray(p.v)&&p.v.length&&p.v.every(v=>Array.isArray(v)&&[v[0],v[1],v[2],v[4],v[5]].every(sz)&&Number.isInteger(v[3])&&[v[6]||[],v[7]||[]].every(L=>Array.isArray(L)&&L.every(sz))&&(v[8]===undefined||v[8]&&typeof v[8]==='object')
        &&/^\$?[0-9a-f]*$/i.test(v[4])&&/^64k\+?$/.test(v[5])&&[...v[6]||[],...v[7]||[]].every(k=>KAT.BOVITOK.includes(k))&&!/[\x00-\x1f]|(^|[\\/])\.\.([\\/]|$)|^[\\/]|:/.test(v[2])
        &&Object.entries(v[8]||{}).every(([k,x])=>k==='nev'?sz(x)&&/^[^"\\\x00-\x1f\x7f]{1,40}$/.test(x):k==='dok'?Array.isArray(x)&&x.length<=50&&x.every(KAT.dokjo):['kep','ga','dos','nagy','fekete'].includes(k)&&Number.isInteger(x)))
      &&fajllista(p).every(f=>{const [fajta,...n]=f.split('/');return n.length===1&&!/[\\:*?"<>|\x00-\x1f]|^\./.test(n[0])&&KAT.TIPUSOK[fajta].test(n[0])});
    if(!jo)throw Error('Az internetes adatbázis hibás ennél a programnál: '+(p?.c||p?.id||'?'));
    id.add(p.id);delete p.x;
  }
  return D;
}
export const allas={kesz:0,ossz:0};
let D0=null;
async function adatbazis(){
  const b=await letolt(CIM+'tvctar/katalogus.json',60000).catch(e=>{throw Error('Az internetes adatbázis: '+e.message+'.')});
  const D=ellenoriz(alairt(b));
  // egy régi, de érvényesen aláírt kiadással se lehessen visszaállítani a már kijavítottat
  if(D.kelt<((await KAT.alapotOlvas()).kelt||''))throw Error('Az internetes adatbázis régebbi annál, amit már átvettél. Nem fogadom el.');
  return D;
}
// az átnézett WinTVC adatai az aláírt adatbázisból; a zipje a katalogus.json mellett van
export async function wintvc(){const w=(await adatbazis()).wintvc;return w&&{verzio:w.verzio,osszeg:w.osszeg,cim:CIM+'tvctar/WinTVC'+w.verzio+'.zip'}}
// Mi változna? Nem ír semmit. Egy tétel: s a kiadott program, o a mostani (újnál nincs), mezok amit átvesz, kell a letöltendő fájlok.
export async function tervez(D){
  const A=await KAT.alapotOlvas(),atirt=A.atirt||{},alap=new Map(A.programok.map(p=>[p.id,p])),K=KAT.programok(),L=KAT.lemezek(),sajat=new Map(K.map(p=>[p.id,p]));
  const van={};for(const fajta of Object.keys(HELYE))van[fajta]=new Set((await KAT.nevek(fajta)).map(kis));
  const helyi=f=>atirt[f]||f,megvan=f=>{const [fajta,nev]=helyi(f).split('/');return van[fajta].has(kis(nev))};
  const lem=(p,Lk)=>Object.fromEntries(p.v.map(v=>[helyi('jatekok/'+v[1]).slice(8)+'|'+v[2],Lk[v[1]+'|'+v[2]]]));   // a lemeztartalmak a helyi néven
  const O={tetel:[],megtartva:[],A,D,atirt};
  for(const s of D.programok){
    const b=alap.get(s.id),o=sajat.get(s.id);
    if(!o||!b&&kis(o.c)!==kis(s.c)){if(!b)O.tetel.push({s,utkozik:o,mezok:mez,kell:fajllista(s)});continue}   // új; vagy a felhasználó törölte
    const mezok=[];let sajatja=0;
    for(const m of mez){
      const pv=m==='pv',uj=pv?vesz(atnevez(s,helyi),m,lem(s,D.lemezek)):vesz(s,m),most=vesz(o,m,L);
      if(b&&azonos(vesz(s,m,D.lemezek),vesz(b,m,A.lemezek))||azonos(most,uj))continue;
      if(b&&azonos(most,pv?vesz(atnevez(b,helyi),m,lem(b,A.lemezek)):vesz(b,m)))mezok.push(m);else sajatja++;
    }
    if(sajatja)O.megtartva.push(s);
    if(!mezok.length)continue;
    const leir=(p,Lk,zip)=>p.v.filter(v=>v[1]===zip).map(v=>[v[2],v[3],v[4],Lk[v[1]+'|'+v[2]]||'']).sort();
    const kell=!mezok.includes('pv')?[]:fajllista(s).filter(f=>!megvan(f)||f.startsWith('jatekok/')&&b.v.some(v=>v[1]===f.slice(8))&&!azonos(leir(s,D.lemezek,f.slice(8)),leir(b,A.lemezek,f.slice(8))));
    O.tetel.push({s,o,mezok,kell});
  }
  O.fajlok=[...new Set(O.tetel.flatMap(t=>t.kell))];
  return O;
}
const nev=L=>L.map(p=>p.c).sort((a,b)=>a.localeCompare(b,'hu'));
const osszegez=O=>({uj:nev(O.tetel.filter(t=>!t.o).map(t=>t.s)),modosult:nev(O.tetel.filter(t=>t.o).map(t=>t.s)),megtartva:nev(O.megtartva),fajl:O.fajlok.length});
export async function megnez(){
  D0=await adatbazis();const O=await tervez(D0);
  if(!O.tetel.length)await KAT.alapotIr({programok:D0.programok,lemezek:D0.lemezek,atirt:O.atirt,kelt:D0.kelt});   // naprakész: innentől ehhez hasonlítunk
  return osszegez(O);
}
export async function atvesz(){
  if(!D0)throw Error('Előbb nézd meg, van-e frissítés.');
  const D=D0,O=await tervez(D),B=new Map,hiba=new Map,sor=O.fajlok.slice();allas.kesz=0;allas.ossz=sor.length;
  await Promise.all(Array.from({length:4},async()=>{for(let f;f=sor.shift();allas.kesz++)try{const [fajta,n]=f.split('/');const b=await letolt(CIM+HELYE[fajta]+encodeURIComponent(n),120000);if(osszeg(b)!==D.osszegek?.[f])throw Error('nem az a fájl, amit az adatbázis készítője feltöltött');B.set(f,b)}catch(e){hiba.set(f,e.message)}}));
  // a letöltött zipben ott kell lennie az indítandó fájlnak
  for(const t of O.tetel)for(const v of t.s.v){const f='jatekok/'+v[1];if(t.kell.includes(f)&&B.has(f)&&v[2])await jellemzok(v[1],B.get(f),v[2]).catch(e=>hiba.set(f,e.message))}
  const jo=O.tetel.filter(t=>!t.kell.some(f=>hiba.has(f))),rossz=O.tetel.filter(t=>!jo.includes(t)),regi=new Map(O.A.programok.map(p=>[p.id,p])),kimarad=new Set(rossz.map(t=>t.s.id));
  if(jo.length){
    // ami kimaradt, az az előző kiadás szerint marad számon tartva, így legközelebb újra sorra kerül
    const programok=D.programok.flatMap(p=>kimarad.has(p.id)?regi.get(p.id)||[]:p),lemezek={...D.lemezek};
    for(const p of programok)if(kimarad.has(p.id))for(const v of p.v){const k=v[1]+'|'+v[2];if(O.A.lemezek[k])lemezek[k]=O.A.lemezek[k];else delete lemezek[k]}
    await KAT.frissul(jo,B,D.lemezek,{programok,lemezek,atirt:O.atirt,kelt:D.kelt},atnevez,fajllista);
  }
  if(!rossz.length)D0=null;
  return {...osszegez({...O,tetel:jo}),kimaradt:nev(rossz.map(t=>t.s)),hibak:[...hiba].slice(0,20).map(([f,e])=>HELYE[f.split('/')[0]]+f.split('/')[1]+': '+e)};
}
// Az upload mappa tartalmának elkészítése: a katalogus.json aláírva (alairas.mjs), benne minden zip és kép összege, és mellette
// a kipróbált WinTVC, ha oda tették (WinTVC<verzió>.zip). Mást nem csinál, a kint lévőt sem nézi.
export async function kiad(mappa,kulcs){
  const programok=structuredClone(KAT.programok()).map(({helyi,x,...p})=>p).sort((a,b)=>a.id<b.id?-1:1),osszegek={},hianyzik=[];
  const {programok:P,...tobbi}=ellenoriz({forma:FORMA,kelt:new Date().toISOString(),lemezek:KAT.lemezek(),programok});
  for(const f of [...new Set(P.flatMap(fajllista))].sort()){const [fajta,n]=f.split('/');try{osszegek[f]=osszeg(await fs.readFile(KAT.hol(fajta,n)))}catch{hianyzik.push(n)}}
  const fajl=path.join(mappa,'katalogus.json');await fs.mkdir(mappa,{recursive:true});
  let wintvc=await fs.readFile(fajl).then(b=>alairt(b).wintvc).catch(()=>undefined);   // új zip nélkül marad az előző
  const zip=(await fs.readdir(mappa)).filter(n=>WINZIP.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).pop();
  if(zip){
    const verzio=WINZIP.exec(zip)[1],b=await fs.readFile(path.join(mappa,zip)),exe=kicsomagol(b).find(x=>x.nev==='WinTVCx64.exe');
    if(!exe||exeverzio(exe.adat)!==verzio)throw Error(`A ${zip} fájlban nem ${verzio} változatú WinTVCx64.exe van.`);
    wintvc={verzio,osszeg:osszeg(b)};
  }
  const json=JSON.stringify({...tobbi,...wintvc?{wintvc}:{},osszegek}).slice(0,-1)+',"programok":[\n'+P.map(p=>JSON.stringify(p)).join(',\n')+'\n]}\n';
  await fs.writeFile(fajl+'.uj',alair(json,kulcs));await fs.rename(fajl+'.uj',fajl);
  return {fajl,program:P.length,wintvc:wintvc?.verzio||'',hianyzik};
}
const WINZIP=/^WinTVC(\d+(?:\.\d+)+)\.zip$/;
export const exeverzio=b=>/v(\d+(?:\.\d+)+)\0/.exec(b.toString('utf16le'))?.[1]||'';   // „Emulátor v1.4.2” a WinTVC névjegyében
