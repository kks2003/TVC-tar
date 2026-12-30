// A TVC-tár saját gyűjteménye: gyujtemeny/katalogus.json, mellette jatekok/, kepek/, mellekletek/. Minden fájl ide másolódik,
// így a program a GameBase nélkül is teljes. A katalógusból kikerült fájlok a kuka/ mappába mennek, nem törlődnek;
// a katalógus előző állapotából naponta egy a mentesek/ mappában marad.
import fs from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {MINTA,MINTALEMEZ,gyujt,jellemzok} from './gyujtemeny.mjs';
import {becsomagol} from './zip.mjs';

const ITT=path.dirname(import.meta.dirname);
export const TIPUSOK={jatekok:/\.(zip|cas|dsk|img|crt|bin|wav|ttp)$/i,kepek:/\.(gif|png|jpe?g|webp)$/i,mellekletek:/\.(jpe?g|png|gif|bmp|pdf|txt|zip)$/i};
// A zipben lévő leírások a változat „dok” mezőjében: [[név, út a zipben]…]. Nem másolódnak ki, ezért a zippel együtt mennek mindenhová.
export const dokjo=d=>Array.isArray(d)&&d.length===2&&d.every(s=>typeof s==='string'&&s&&s.length<=300&&!/[\x00-\x1f]/.test(s))&&/\.(pdf|txt)$/i.test(d[1])&&!/(^|[\\/])\.\.([\\/]|$)|^[\\/]|:/.test(d[1]);
export const BOVITOK=['256k++','VT-DOS','UPM','GameCard','Multichip','2dfx'];
let K=null,HELY='',GYARI='';
const kis=s=>s.toLowerCase();
// gyari: a programmal együtt települt, írásvédett gyűjtemény (Linux, macOS); ami a sajátban nincs meg, azt onnan vesszük
export function nyit(mappa,gyari=''){
  HELY=mappa;GYARI=gyari;K=null;
  for(const m of [mappa,gyari]){const f=m&&path.join(m,'katalogus.json');if(f&&existsSync(f)){K=JSON.parse(readFileSync(f,'utf8'));break}}
}
export const van=()=>!!K;
export const programok=()=>K?K.programok:MINTA;
export const hely=(fajta,nev='')=>path.join(HELY,fajta,nev&&path.basename(nev));
export const hol=(fajta,nev)=>{const f=hely(fajta,nev),g=GYARI&&path.join(GYARI,fajta,path.basename(nev));return g&&!existsSync(f)&&existsSync(g)?g:f};   // olvasáshoz
export const lemezek=()=>K?K.lemezek:MINTALEMEZ;
// minden megvan fájl neve, a programmal települtekkel együtt
export const nevek=async fajta=>[...new Set((await Promise.all([hely(fajta),GYARI&&path.join(GYARI,fajta)].filter(Boolean).map(m=>fs.readdir(m).catch(()=>[])))).flat())].filter(n=>TIPUSOK[fajta].test(n));
export const gbHely=()=>K?.gb||'';
export const adatokJs=()=>K&&'const GYUJTEMENY=true;\nconst PROGRAMOK='+JSON.stringify(K.programok)+';';
export const lemezekJs=()=>K&&'const LEMEZEK='+JSON.stringify(K.lemezek)+';';

async function kiir(){
  await fs.mkdir(path.join(HELY,'mentesek'),{recursive:true});
  const f=path.join(HELY,'katalogus.json'),n=new Date(),nap=[n.getFullYear(),n.getMonth()+1,n.getDate()].map(x=>String(x).padStart(2,'0')).join('-'),regi=path.join(HELY,'mentesek',`katalogus-${nap}.json`);
  if(existsSync(f)&&!existsSync(regi))await fs.copyFile(f,regi);
  K.programok.sort((a,b)=>a.c.localeCompare(b.c,'hu'));
  const {programok,...tobbi}=K;
  await fs.writeFile(f+'.uj',JSON.stringify(tobbi).slice(0,-1)+',"programok":[\n'+programok.map(p=>JSON.stringify(p)).join(',\n')+'\n]}\n');
  await fs.rename(f+'.uj',f);
}
// egy fájl a gyűjteménybe; azonos nevű, de más tartalmú fájlt nem ír felül, hanem sorszámot kap
export async function tarol(fajta,nev,b){
  if(!TIPUSOK[fajta]?.test(nev))throw Error('Ilyen fájlt ide nem tudok felvenni: '+nev);
  const n=nev.split(/[\\/]/).pop().normalize('NFC').replace(/[<>:"|?*\x00-\x1f]/g,'_'),kit=path.extname(n),to=n.slice(0,-kit.length)||'fajl';
  await fs.mkdir(hely(fajta),{recursive:true});
  for(let i=1;;i++){
    const jelolt=i>1?`${to}-${i}${kit}`:to+kit,f=hely(fajta,jelolt),van=hol(fajta,jelolt);
    if(!existsSync(van)){await fs.writeFile(f+'.uj',b);await fs.rename(f+'.uj',f);return jelolt}
    if(b.equals(await fs.readFile(van)))return jelolt;
  }
}
// a szerkesztőben felvett fájl; a gyűjteményben minden program zipben van, ezért amelyik nem az, azt becsomagoljuk
export async function felvesz(fajta,nev,b){
  const n=nev.split(/[\\/]/).pop();
  return fajta==='jatekok'&&TIPUSOK.jatekok.test(n)&&!/\.zip$/i.test(n)?tarol(fajta,n.replace(/\.\w+$/,'.zip'),becsomagol(n,b)):tarol(fajta,nev,b);
}
const kepfajl=n=>TIPUSOK.kepek.test(n)?n:n+'.gif';
export const szabadId=(a,foglalt)=>{let id=a;for(let n=2;foglalt.includes(id);n++)id=a+'-'+n;return id};
const ujid=c=>szabadId(c.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'')||'p',K.programok.map(p=>p.id));
// a tárolóval jövő, sehova fel nem töltött programok fájljai is a gyűjteménybe kerülnek
async function sajat(p){
  if(!p.helyi)return p;
  const {helyi,...uj}=structuredClone(p);
  for(const v of uj.v){const l=MINTALEMEZ[v[1]],z=await tarol('jatekok',v[1],await fs.readFile(path.join(ITT,'fajlok',v[1])));if(l&&/\.dsk$/i.test(v[2]))K.lemezek[z+'|'+v[2]]=l;v[1]=z}
  return uj;
}
async function alap(){   // első mentés GameBase nélkül: a minták lesznek a kiindulás
  if(K)return;
  K={programok:[],lemezek:{},ismert:[]};
  for(const p of MINTA)for(const v of p.v)if(!p.helyi&&MINTALEMEZ[v[1]]&&/\.dsk$/i.test(v[2]))K.lemezek[v[1]+'|'+v[2]]=MINTALEMEZ[v[1]];
  for(const p of MINTA)K.programok.push(await sajat(p));
}
const fajljai=p=>[...p.v.map(v=>v[1]&&'jatekok|'+v[1]),...p.p.map(n=>'kepek|'+kepfajl(n)),...(p.x||[]).filter(x=>Array.isArray(x)&&!/^https?:/.test(x[1])).map(x=>'mellekletek|'+x[1])].filter(Boolean);
async function kukaba(regi){
  const kell=new Set(K.programok.flatMap(fajljai).map(s=>s.toLowerCase()));
  for(const s of new Set(regi))if(!kell.has(s.toLowerCase())){
    const [fajta,nev]=s.split('|'),be=hely(fajta,nev);if(!existsSync(be))continue;
    const m=path.join(HELY,'kuka',fajta);await fs.mkdir(m,{recursive:true});
    await fs.rename(be,path.join(m,existsSync(path.join(m,path.basename(nev)))?Date.now()+'-'+path.basename(nev):path.basename(nev)));
  }
  for(const k of Object.keys(K.lemezek))if(!K.programok.some(p=>p.v.some(v=>v[1]+'|'+v[2]===k)))delete K.lemezek[k];
}
const szoveg=(s,h=300)=>String(s??'').replace(/\r/g,'').trim().slice(0,h);
export async function ment({id,p}){
  const regi=id?programok().find(x=>x.id===id):null;if(id&&!regi)throw Error('Ez a program már nincs a gyűjteményben.');
  const c=szoveg(p.c),e=szoveg(p.e);if(!c)throw Error('A programnak kell cím.');
  if(e&&!/^(19|20)\d\d$/.test(e))throw Error('Az évszám négy számjegy legyen, vagy maradjon üres.');
  const y=szoveg(p.y);if(y&&!/^https?:\/\/\S+$/.test(y))throw Error('A videó címe https:// kezdetű legyen.');
  if(!p.v?.length)throw Error('Legalább egy változat kell.');
  await alap();
  const most=id&&K.programok.find(x=>x.id===id),V=[];
  for(const w of p.v){
    const zip=w.zip?path.basename(w.zip):'',f=String(w.f||''),r=most&&most.v.find(v=>v[1]===zip&&v[2]===f),o={};
    let meret=r?r[3]:0,crc=r?r[4]:'';
    if(r&&r[8]?.nagy)o.nagy=1;
    if(zip&&!r){const j=await jellemzok(zip,await fs.readFile(hol('jatekok',zip)),f);meret=j.meret;crc=j.crc;if(j.nagy)o.nagy=1;if(j.lemez)K.lemezek[zip+'|'+f]=j.lemez}
    if(Number.isInteger(w.kep)&&w.kep>=0&&w.kep<p.p.length)o.kep=w.kep;
    if(w.nev)o.nev=szoveg(w.nev,12).toUpperCase().replace(/["\\]/g,'');if(w.dos)o.dos=1;if(w.fekete)o.fekete=1;if(w.ga)o.ga=w.ga;
    const dok=zip?(w.dok||[]).map(([n,u])=>[szoveg(n)||String(u).split('/').pop(),String(u)]).filter(dokjo).slice(0,50):[];if(dok.length)o.dok=dok;
    const lista=L=>(L||[]).filter(j=>BOVITOK.includes(j)),kell=lista(w.kell);
    V.push([szoveg(w.n)||'Alapváltozat',zip,f,meret,crc,w.gep==='64k+'?'64k+':'64k',kell,lista(w.jobb).filter(j=>!kell.includes(j)),o]);
  }
  const uj={id:id||ujid(c),c,e:+e||0,k:szoveg(p.k)||'Ismeretlen',m:szoveg(p.m)||'Egyéb',p:(p.p||[]).map(n=>path.basename(String(n))),l:szoveg(p.l,20000),y,v:V};
  const x=(p.x||[]).map(([n,u])=>[szoveg(n)||String(u),/^https?:\/\//.test(u)?String(u):path.basename(String(u))]);if(x.length)uj.x=x;
  if(szoveg(p.ny))uj.ny=szoveg(p.ny);if(szoveg(p.er))uj.er=szoveg(p.er);
  if(most)K.programok[K.programok.indexOf(most)]=uj;else K.programok.push(uj);
  if(most)await kukaba(fajljai(most));
  await kiir();return {id:uj.id};
}
export async function torol({id}){
  await alap();const p=K.programok.find(x=>x.id===id);if(!p)throw Error('Ez a program már nincs a gyűjteményben.');
  K.programok.splice(K.programok.indexOf(p),1);await kukaba(fajljai(p));await kiir();
}
export async function atnevez({mi,regi,uj}){
  const u=szoveg(uj);if(!u||!['k','m'].includes(mi))throw Error('Hibás név.');
  await alap();let db=0;
  for(const p of K.programok){const e=mi==='m'?(p.m===regi?u:p.m):[...new Set(p.k.split('; ').map(s=>s===regi?u:s))].join('; ');if(e!==p[mi]){p[mi]=e;db++}}
  await kiir();return {db};
}
// Átvétel a GameBase-ből: csak ami még nem volt átvéve (GA_Id szerint), a meglévő programokhoz nem nyúl.
// A törölt program sem jön vissza.
export async function atvesz(gb){
  const {P,lemezek,hibak,mappak}=await gyujt(gb),elso=!K;
  if(!K)K={programok:[],lemezek:{},ismert:[]};
  K.gb=gb;const ismert=new Set(K.ismert),kesz=new Map,o={program:0,valtozat:0,hibak:elso?hibak:[]};
  const mintabol=new Set(K.programok.flatMap(p=>p.v).filter(v=>!v[8]?.ga).map(v=>v[1].toLowerCase()));
  const at=async(fajta,mappa,nev)=>{const k=fajta+'|'+nev;if(!kesz.has(k))kesz.set(k,await tarol(fajta,nev,await fs.readFile(path.join(mappa,nev))));return kesz.get(k)};
  for(const p of P){
    const V=p.v.filter(v=>!ismert.has(v[8].ga));p.v.forEach(v=>ismert.add(v[8].ga));
    const uj=V.filter(v=>elso||!v[1]||!mintabol.has(v[1].toLowerCase()));if(!uj.length)continue;
    const nevek=p.p.slice(),kepek=[];for(const n of nevek)kepek.push((await at('kepek',mappak.kepek,n+'.gif')).slice(0,-4));
    const x=[];for(const [n,u] of p.x||[])try{x.push([n,/^https?:/.test(u)?u:await at('mellekletek',mappak.mellekletek,u)])}catch(e){hibak.push(`${p.c}: ${u}: ${e.message}`)}
    for(const v of uj)if(v[1]){const z=await at('jatekok',mappak.jatekok,v[1]),l=lemezek[v[1]+'|'+v[2]];if(l)K.lemezek[z+'|'+v[2]]=l;v[1]=z}
    const van=K.programok.find(q=>q.v.some(v=>v[8]?.ga&&p.v.some(w=>w[8].ga===v[8].ga)));
    if(van){
      const j=kepek.map(n=>{if(!van.p.includes(n))van.p.push(n);return van.p.indexOf(n)});
      for(const v of uj)if(v[8].kep!=null)v[8].kep=j[v[8].kep];
      van.v.push(...uj);for(const m of x)if(!(van.x||=[]).some(y=>y[1]===m[1]))van.x.push(m);
    }else{K.programok.push({...p,id:K.programok.some(q=>q.id===p.id)?ujid(p.id):p.id,p:kepek,v:uj,...x.length?{x}:{}});o.program++}
    o.valtozat+=uj.length;
  }
  if(elso)for(const p of MINTA)if(p.helyi)K.programok.push(await sajat(p));
  K.ismert=[...ismert];await kiir();
  return {...o,osszesen:K.programok.length};
}

// --- frissítés az internetről (l. net.mjs). alap.json: a legutóbb átvett kiadás, ehhez képest derül ki, mit írt át a felhasználó
const ALAP=()=>path.join(HELY,'alap.json');
export async function alapotOlvas(){
  try{return JSON.parse(await fs.readFile(ALAP(),'utf8'))}catch(e){if(e.code!=='ENOENT')throw Error('Hibás fájl: '+ALAP())}
  // még nem volt frissítés: a gyűjtemény az első módosítása előtt
  const elso=(await fs.readdir(path.join(HELY,'mentesek')).catch(()=>[])).filter(n=>/^katalogus-.*\.json$/.test(n)).sort()[0];
  for(const f of [GYARI&&path.join(GYARI,'katalogus.json'),elso&&path.join(HELY,'mentesek',elso)])if(f&&existsSync(f)){const {programok,lemezek}=JSON.parse(await fs.readFile(f,'utf8'));return {programok,lemezek}}
  return {programok:programok(),lemezek:lemezek()};
}
export async function alapotIr(a){await fs.mkdir(HELY,{recursive:true});await fs.writeFile(ALAP()+'.uj',JSON.stringify(a));await fs.rename(ALAP()+'.uj',ALAP())}
export async function frissul(tetelek,B,lemezek,ujalap,atnevezo,fajllista){
  await alap();
  const regi=K.programok.flatMap(fajljai),{atirt}=ujalap,kesz=new Map;
  // egy letöltött fájl a helyére; ha ilyen néven más van, és azt másik program használja, új nevet kap, különben a régi a kukába megy
  const helyez=async(f,id)=>{
    if(kesz.has(f))return kesz.get(f);
    const [fajta,nev]=f.split('/'),b=B.get(f),regiut=hol(fajta,(atirt[f]||f).split('/')[1]),ide=path.basename(regiut);let n;
    const masik=K.programok.some(p=>p.id!==id&&fajljai(p).some(s=>kis(s)===kis(fajta+'|'+ide)));
    if(!existsSync(regiut)||masik||b.equals(await fs.readFile(regiut)))n=await tarol(fajta,existsSync(regiut)&&!masik?ide:nev,b);
    else{
      const h=hely(fajta,ide);await fs.mkdir(hely(fajta),{recursive:true});
      if(existsSync(h)){const m=path.join(HELY,'kuka',fajta);await fs.mkdir(m,{recursive:true});await fs.rename(h,path.join(m,existsSync(path.join(m,ide))?Date.now()+'-'+ide:ide))}
      await fs.writeFile(h+'.uj',b);await fs.rename(h+'.uj',h);n=ide;
    }
    const ki=fajta+'/'+n;if(ki===f)delete atirt[f];else atirt[f]=ki;kesz.set(f,ki);return ki;
  };
  for(const t of tetelek){
    let o=t.o&&K.programok.find(p=>p.id===t.s.id);
    if(!o){
      const u=K.programok.find(p=>p.id===t.s.id);if(u)u.id=szabadId(u.id,[...K.programok,...ujalap.programok].map(p=>p.id));   // véletlenül azonos azonosító
      o={id:t.s.id};K.programok.push(o);
    }
    if(t.mezok.includes('pv')){
      const nevek={};for(const f of fajllista(t.s))nevek[f]=t.kell.includes(f)?await helyez(f,t.s.id):atirt[f]||f;
      const q=atnevezo(t.s,f=>nevek[f]);o.p=q.p;o.v=q.v;
      t.s.v.forEach((v,i)=>{const l=lemezek[v[1]+'|'+v[2]],k=q.v[i][1]+'|'+v[2];if(l)K.lemezek[k]=l;else delete K.lemezek[k]});
    }
    for(const m of t.mezok)if(m!=='pv'){if(t.s[m]===undefined)delete o[m];else o[m]=t.s[m]}
  }
  K.ismert=[...new Set([...K.ismert||[],...ujalap.programok.flatMap(p=>p.v.map(v=>v[8]?.ga)).filter(Boolean)])];
  await kukaba(regi);await kiir();await alapotIr(ujalap);
}
