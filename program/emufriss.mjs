// A WinTVC és a freeTVC frissítése a szerzőik oldaláról. (Az Ep128web magától mindig a legfrissebb, l. fo.mjs: emulator.)
// freeTVC: a GitHubra tett legújabb kiadás, a mellé adott SHA-256 összeggel ellenőrizve.
// WinTVC: Grósz Attila letöltőoldala; ez titkosítatlan, és összeg sincs hozzá, ezért csak a felhasználó kérésére töltjük le.
// Csak a csomagban lévő fájlokat írja felül; a beállítások és a mellé tett ROM-ok (l. emulatorok.mjs) maradnak.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import {EXE,allapot,freeKesz} from './inditas.mjs';
import {letolt} from './net.mjs';
import {kicsomagol} from './zip.mjs';

const WINOLDAL='http://gaia.atilia.eu/downloads.html',KIADAS='https://github.com/LaM3rzLG/FreeTVC/releases/';
const NEV={win:'WinTVC',free:'freeTVC'};
const ujabb=(a,b)=>a.localeCompare(b,'en',{numeric:true})>0;
const exeverzio=b=>/v(\d+(?:\.\d+)+)\0/.exec(b.toString('utf16le'))?.[1]||'';   // „Emulátor v1.4.2” a névjegyében
export async function valtozatok(){
  const van=allapot(),be=f=>fs.readFile(f).catch(()=>Buffer.alloc(0)),O={};
  if(van.win)O.win=exeverzio(await be(EXE.win));
  if(van.free){await freeKesz();O.free=/^## (\d[\d.]*)/m.exec((await be(path.join(path.dirname(EXE.free),'CHANGELOG.md'))).toString('utf8'))?.[1]||''}
  return O;
}
const FORRAS={
  async win(){
    const t=(await letolt(WINOLDAL,20000)).toString('latin1');
    const mind=[...t.matchAll(/href="([^"]*wintvc[^"\/]*\.(?:zip|7z|rar|exe))"/gi)].map(m=>{const cim=new URL(m[1],WINOLDAL),nev=cim.pathname.split('/').pop();return {cim,nev,verzio:cim.host==='gaia.atilia.eu'&&/^WinTVC(\d+(?:\.\d+)+)\.zip$/i.exec(nev)?.[1]}});
    const L=mind.filter(x=>x.verzio).sort((a,b)=>ujabb(a.verzio,b.verzio)?-1:1),mas=mind.find(x=>!x.verzio);
    if(!L.length)throw Error(mas?`a letöltőoldalon lévő csomagot nem ismerem fel (${mas.nev})`:'a letöltőoldalon nem találom');
    return {verzio:L[0].verzio,cim:L[0].cim.href,mas:mas?.nev};   // mas: szokatlan nevű csomag, lehet, hogy az az új
  },
  async free(){
    const rendszer={win32:'windows-x64.zip',linux:'linux-x86_64.tar.gz',darwin:`macos-${process.arch==='arm64'?'arm64':'x86_64'}.zip`}[process.platform];
    const t=(await letolt(KIADAS+'latest/download/SHA256SUMS'+(process.platform==='darwin'?'-macos':''),20000)).toString('utf8');
    const m=[...t.matchAll(/^([0-9a-f]{64}) [ *](freeTVC-(\d+(?:\.\d+)+)-(\S+))\s*$/gm)].find(m=>m[4]===rendszer);
    if(!m)throw Error('a legújabb kiadásban nincs erre a rendszerre való csomag');
    return {verzio:m[3],osszeg:m[1],cim:`${KIADAS}download/v${m[3]}/${m[2]}`};
  }};
export async function megnez(){
  const van=await valtozatok();
  return Object.fromEntries(await Promise.all(Object.keys(van).map(async e=>[e,{most:van[e],...await FORRAS[e]().then(f=>ujabb(f.verzio,van[e])||!f.mas?{uj:f.verzio,van:ujabb(f.verzio,van[e])}:{hiba:`a letöltőoldalon van egy csomag, amit nem ismerek fel (${f.mas})`},h=>({hiba:h.message}))}])));
}
function tarbol(gz){   // tar.gz -> [{nev, adat}]
  const b=zlib.gunzipSync(gz),sz=(o,n)=>b.toString('utf8',o,o+n).split('\0')[0],L=[];
  for(let o=0;o+512<=b.length&&b[o];){
    const n=parseInt(sz(o+124,12),8),elo=sz(o+257,5)==='ustar'?sz(o+345,155):'',tip=b[o+156];
    if(tip===48||tip===0)L.push({nev:(elo?elo+'/':'')+sz(o,100),adat:b.subarray(o+512,o+512+n)});
    else if(tip!==53)throw Error('Ismeretlen elem a csomagban.');
    o+=512+Math.ceil(n/512)*512;
  }
  return L;
}
const futtathato=b=>b.toString('latin1',0,4)==='\x7fELF'||b.toString('latin1',0,2)==='#!'||[0xfeedfacf,0xbebafeca].includes(b.length>3?b.readUInt32LE(0):0);
export async function frissit(emu){
  if(!Object.hasOwn(FORRAS,emu)||!allapot()[emu])throw Error('Ez az emulátor nincs meg ezen a gépen.');
  const nev=NEV[emu],hiba=e=>{throw Error(`${nev}: ${e.message}.`)},regi=(await valtozatok())[emu],f=await FORRAS[emu]().catch(hiba);
  if(!ujabb(f.verzio,regi))return {verzio:regi};
  const b=await letolt(f.cim,300000).catch(hiba);
  if(f.osszeg&&crypto.createHash('sha256').update(b).digest('hex')!==f.osszeg)throw Error(`${nev}: a letöltött csomag sérült, nem telepítettem.`);
  let L;try{L=(f.cim.endsWith('.zip')?kicsomagol:tarbol)(b)}catch{throw Error(`${nev}: a letöltött csomag hibás, nem telepítettem.`)}
  if(emu==='free')L=L.filter(x=>!/(^|\/)(\._|__MACOSX)/.test(x.nev)).map(x=>({...x,nev:x.nev.replace(/^(\.\/)?[^/]+\//,'')}));   // a csomag külső mappája nélkül
  const mappa=path.dirname(EXE[emu]),fo=path.basename(EXE[emu]),exe=L.find(x=>x.nev===fo);
  if(!exe||emu==='win'&&exeverzio(exe.adat)!==f.verzio||L.some(x=>/[\\:]|^\/|(^|\/)\.\.(\/|$)/.test(x.nev)))throw Error(`${nev}: a letöltött csomag nem az, aminek lennie kell, nem telepítettem.`);
  // előbb minden új fájl a régiek mellé kerül, és csak utána cserélődnek, elsőként a program: ha az éppen fut, semmi nem változik
  const UJ='.tvctar-uj',sor=[exe,...L.filter(x=>x!==exe)].map(x=>({be:x.adat,ki:path.join(mappa,x.nev)}));
  let cserelve=0;
  try{
    for(const {be,ki} of sor){await fs.mkdir(path.dirname(ki),{recursive:true});await fs.writeFile(ki+UJ,be,{mode:futtathato(be)?0o755:0o644})}
    for(const {ki} of sor){await fs.rename(ki+UJ,ki);cserelve++}
  }catch(e){
    for(const {ki} of sor.slice(cserelve))await fs.unlink(ki+UJ).catch(()=>{});
    throw Error(cserelve?`${nev}: a frissítés félbeszakadt (${e.code||e.message}). Zárd be az emulátort, és próbáld újra.`:/EPERM|EBUSY|EACCES|ETXTBSY/.test(e.code)?`${nev}: nem tudom felülírni. Ha fut, zárd be, és próbáld újra.`:`${nev}: a frissítés nem sikerült (${e.code||e.message}).`);
  }
  return {verzio:f.verzio};
}
