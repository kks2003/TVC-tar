// WinTVC és freeTVC indítása. A felület csak azt mondja meg, melyik program melyik változata induljon;
// a parancsot itt rakjuk össze a katalógusból, így a lapról tetszőleges parancsot nem lehet futtatni.
import {app,net} from 'electron';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import {closeSync,existsSync,openSync,readFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {TIPUSOK,dokjo,hol,nevek,nyit,programok as katalogus,van} from './katalogus.mjs';
import {csomag,kicsomagol} from './zip.mjs';

const ITT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// CSOMAG: amit a program magával hoz (emulatorok, gyujtemeny). A kész programnál az exe mellett van, macOS-en a TVC-tar.app-on belül,
// fejlesztéskor a forrás mellett. ADAT: ahová írunk. Windowson ugyanaz a mappa, Linuxon és macOS-en a felhasználó saját mappája,
// mert a telepített program ott írásvédett.
export const CSOMAG=!app.isPackaged?ITT:process.platform==='darwin'?process.resourcesPath:path.dirname(process.execPath);
const ADAT=app.isPackaged&&process.platform!=='win32'?app.getPath('userData'):CSOMAG;
export const UPLOAD=path.join(ADAT,'upload');
// a saját gyűjtemény (program/katalogus.mjs); amíg nincs, a csomagolt, annak híján a terv/ mintái látszanak
nyit(path.join(ADAT,'gyujtemeny'),ADAT===CSOMAG?'':path.join(CSOMAG,'gyujtemeny'));
const {emuParancs,lemezFajlok,lemezreIr,NEMNYIT}=vm.runInNewContext(['lemez','parancs'].map(n=>readFileSync(path.join(ITT,'terv',n+'.js'),'utf8')).join('\n')+';({emuParancs,lemezFajlok,lemezreIr,NEMNYIT})');
export const EXE={win:path.join(CSOMAG,'emulatorok','wintvc','WinTVCx64.exe'),free:path.join(ADAT,'emulatorok','freetvc',process.platform==='win32'?'freetvc.exe':'freetvc')};
// A freeTVC a saját mappájába menti a beállításait, ezért írásvédett csomagból az első indításkor (és új változat után) kimásoljuk.
const FREECSOMAG=path.join(CSOMAG,'emulatorok','freetvc');
export async function freeKesz(){
  if(ADAT===CSOMAG)return;
  const ide=path.dirname(EXE.free),jel=path.join(ide,'.valtozat'),s=await fs.stat(path.join(FREECSOMAG,'freetvc')),most=app.getVersion()+' '+s.size;
  if(await fs.readFile(jel,'utf8').catch(()=>'')===most)return;
  // amit közben az internetről frissítettek (program/emufriss.mjs), azt a program új változata ne cserélje régebbire
  const verzio=async m=>/^## (\d[\d.]*)/m.exec(await fs.readFile(path.join(m,'CHANGELOG.md'),'utf8').catch(()=>''))?.[1]||'';
  if(existsSync(EXE.free)&&(await verzio(ide)).localeCompare(await verzio(FREECSOMAG),'en',{numeric:true})>0)return fs.writeFile(jel,most);
  for(const d of await fs.readdir(FREECSOMAG,{recursive:true,withFileTypes:true})){
    if(!d.isFile())continue;
    const be=path.join(d.parentPath,d.name),ki=path.join(ide,path.relative(FREECSOMAG,be));
    await fs.mkdir(path.dirname(ki),{recursive:true});await fs.rm(ki,{force:true});
    await fs.writeFile(ki,await fs.readFile(be),{mode:(await fs.stat(be)).mode&0o111?0o755:0o644});
  }
  if(!existsSync(path.join(ide,'freetvc.ini')))await fs.writeFile(path.join(ide,'freetvc.ini'),'language = hu\n');
  await fs.writeFile(jel,most);
}
// A letöltött programok helye. Windowson a freeTVC nem nyit meg ékezetes útvonalat, a felhasználói mappa pedig ékezetes
// (TVC-tár, és a felhasználónév is lehet az), ezért ott a program mellé kerülnek, vagy ha oda nem lehet, a ProgramData alá.
async function programok(){
  if(process.platform!=='win32')return path.join(app.getPath('userData'),'programok');
  for(const m of [ADAT,path.join(process.env.ProgramData||'C:\\ProgramData','TVC-tar')].map(m=>path.join(m,'programok'))){
    if(/[^ -~]/.test(m))continue;
    try{await fs.mkdir(m,{recursive:true});await fs.writeFile(path.join(m,'.iras'),'');await fs.rm(path.join(m,'.iras'));return m}catch{}
  }
  throw Error('Nem találok írható mappát a letöltött programoknak.');
}
const HIBAS={win:['256k++','2dfx'],free:[]};

export const KULCS=path.join(app.getPath('userData'),'kiado-kulcs.pem');   // l. alairas.mjs
export const allapot=()=>({kiado:existsSync(KULCS),win:process.platform==='win32'&&existsSync(EXE.win),free:existsSync(path.join(FREECSOMAG,path.basename(EXE.free))),utak:EXE,rendszer:process.platform,verzio:app.getVersion()});

// Egy zip: a saját gyűjteményből, ha ott nincs meg, a tvc.homeserver.hu-ról
export async function zipje(zip,helyi){
  if(helyi&&!van())return fs.readFile(path.join(ITT,'fajlok',path.basename(zip)));
  try{return await fs.readFile(hol('jatekok',zip))}catch{}
  const r=await net.fetch('https://tvc.homeserver.hu/dl.php?file='+encodeURIComponent(zip),{signal:AbortSignal.timeout(30000)}).catch(()=>{throw Error('A programot nem sikerült letölteni. Van internetkapcsolat?')});
  if(!r.ok)throw Error(`A programot nem sikerült letölteni (${r.status}).`);
  return Buffer.from(await r.arrayBuffer());
}
export function melleklet(id,i){
  const m=katalogus().find(p=>p.id===id)?.x?.[i]?.[1];if(!m||!van())throw Error('Nincs ilyen melléklet.');
  const f=hol('mellekletek',m);
  if(!TIPUSOK.mellekletek.test(f))throw Error('Ezt a mellékletet nem tudom megnyitni.');
  if(!existsSync(f))throw Error('Nincs meg a fájl: '+f);
  return f;
}
// egy zipben lévő leírás: az ideiglenes mappába kerül, onnan nyitja meg a gép saját programja
export async function dokumentum(id,val,i){
  const p=katalogus().find(p=>p.id===id),v=p?.v?.[val],d=v?.[8]?.dok?.[i];if(!d||!dokjo(d))throw Error('Nincs ilyen melléklet.');
  const x=kicsomagol(await zipje(v[1],p.helyi)).find(f=>f.nev===d[1]);if(!x)throw Error(`A ${v[1]} fájlban nincs ${d[1]}.`);
  const mappa=path.join(app.getPath('temp'),'tvctar-dok',createHash('sha256').update(v[1]+'|'+d[1]).update(x.adat).digest('hex').slice(0,16));
  const f=path.join(mappa,biztos(d[1]).split('/').pop().replace(/[<>:"|?*\\]/g,'_'));
  if(!(await fs.readFile(f).catch(()=>null))?.equals(x.adat)){await fs.mkdir(mappa,{recursive:true});await fs.writeFile(f,x.adat)}   // ha épp nyitva van, nem írjuk felül
  return f;
}
// A program fájljai saját mappába kerülnek, mert a többrészesek innen töltik a folytatást. A lemezre mentett állás megmarad,
// amíg a gyűjteményben ki nem cserélik a zipet (.forras: a kibontott zip mérete és ideje).
async function fajl(p,x){
  if(!x.zip)throw Error('Ehhez a programhoz nincs fájl a gyűjteményben.');
  const mappa=path.join(await programok(),(p.helyi?'helyi-':'')+mappanev(x.zip)),nev=path.join(mappa,...biztos(x.f).split('/'));
  if(!path.resolve(nev).startsWith(mappa+path.sep))throw Error('Hibás fájlnév: '+x.f);
  const s=!p.helyi&&await fs.stat(hol('jatekok',x.zip)).catch(()=>null),forras=s?s.size+' '+Math.round(s.mtimeMs):'';
  if(existsSync(nev)&&(!forras||forras===await fs.readFile(path.join(mappa,'.forras'),'utf8').catch(()=>''))){const m=new Date;await fs.utimes(path.join(mappa,'.forras'),m,m).catch(()=>{});return nev}
  const b=await zipje(x.zip,p.helyi);
  const L=/\.zip$/i.test(x.zip)?kicsomagol(b):[{nev:x.f,adat:b}],fo=L.find(f=>f.nev===x.f)||L.find(f=>f.nev.toLowerCase()===x.f.toLowerCase());
  if(!fo)throw Error(`A ${x.zip} fájlban nincs ${x.f}.`);
  for(const f of L){
    const c=path.resolve(mappa,biztos(f.nev));if(!c.startsWith(mappa+path.sep)||f===fo)continue;
    await fs.mkdir(path.dirname(c),{recursive:true});await fs.writeFile(c,f.adat);
  }
  await fs.mkdir(path.dirname(nev),{recursive:true});await fs.writeFile(nev,fo.adat);   // utoljára: ha ez megvan, a többi is
  if(forras)await fs.writeFile(path.join(mappa,'.forras'),forras);
  return nev;
}
const mappanev=zip=>zip.normalize('NFD').replace(/[^\w.+-]/g,'_');
// A programok/ csak munkahely: a fél napja nem használt mappákat induláskor eltakarítjuk. Ami nem egyezik bájtra a zippel
// (az emulátorból lemezre mentettek bele), vagy aminek a zipje nincs meg, az marad.
export async function takarit(kor=432e5){
  const M=await programok();
  for(const d of await fs.readdir(path.join(M,KIPROBAL)).catch(()=>[]))if(!d.startsWith(process.pid+'-'))await fs.rm(path.join(M,KIPROBAL,d),{recursive:true,force:true}).catch(()=>{});
  const zipek=new Map((await nevek('jatekok')).map(n=>[mappanev(n),n])),ki=[];
  for(const d of await fs.readdir(M,{withFileTypes:true})){
    if(!d.isDirectory())continue;
    const m=path.join(M,d.name);
    if(d.name.startsWith('.torol-')){await fs.rm(m,{recursive:true,force:true}).catch(()=>{});continue}
    const pihen=async()=>Date.now()-(await fs.stat(path.join(m,'.forras')).catch(()=>fs.stat(m))).mtimeMs>=kor;
    try{
      if(!zipek.has(d.name)||!await pihen()||!await erintetlen(m,zipek.get(d.name))||!await pihen())continue;
      const t=path.join(M,'.torol-'+d.name);await fs.rename(m,t);ki.push(d.name);await fs.rm(t,{recursive:true,force:true});
    }catch{}   // épp használja valami: majd legközelebb
  }
  return ki;
}
async function erintetlen(m,zip){
  const b=await fs.readFile(hol('jatekok',zip)),kell=new Map,tesz=(n,adat)=>kell.set(path.normalize(n).toLowerCase(),adat);
  if(/\.zip$/i.test(zip))for(const f of kicsomagol(b))tesz(biztos(f.nev),f.adat);
  else for(const n of [zip,...katalogus().flatMap(p=>p.v.filter(v=>v[1]===zip).map(v=>v[2]))])tesz(biztos(n),b);
  for(const [n,adat] of [...kell])if(/\.(dsk|img)$/i.test(n))for(const l of lemezFajlok(adat)||[])tesz(path.join(path.dirname(n),'lemezrol',l.nev.replaceAll('\\','/')),l.adat);
  for(const f of await fs.readdir(m,{recursive:true,withFileTypes:true})){
    if(f.isDirectory())continue;
    const ut=path.join(f.parentPath,f.name),n=path.relative(m,ut).toLowerCase();
    if(f.name==='.forras'||/^(inditas-\w+|upm-inditas)\.txt$/.test(f.name)||n.endsWith('-8bit.wav')&&!kell.has(n)&&kell.has(n.replace('-8bit','')))continue;   // ezeket mi készítettük
    if(!kell.has(n)||!Buffer.from(kell.get(n)).equals(await fs.readFile(ut)))return false;
  }
  return true;
}
// a freeTVC ékezetes fájlnevet sem nyit meg
const biztos=n=>process.platform==='win32'?n.replaceAll('\\','/').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,'_'):n;
// A freeTVC szkriptje fájlt is tud írni, ezért a begépelt névben nem lehet idézőjel, \ és sorvég (a TVC-s nevekben nincs is ilyen).
const gepel=n=>{if(/["\\\x00-\x1f\x7f]/.test(n)||n.length>40)throw Error('Hibás programnév.');return n};
// Amit a lemezes és a 256k++ programokhoz elő kell készíteni (az okok: terv/parancs.js)
async function elokeszit(x,K,f){
  const o={},mappa=path.dirname(f),lemez=/\.(dsk|img)$/i.test(f);
  if(K.includes('256k++')){
    o.mappa=mappa;
    if(lemez){
      o.mappa=path.join(mappa,'lemezrol');const L=lemezFajlok(await fs.readFile(f))||[],elso=L.find(l=>/\.cas$/i.test(l.nev));
      if(!elso)throw Error('A lemezen nincs indítható program.');
      for(const l of L){const c=path.resolve(o.mappa,l.nev.replaceAll('\\','/'));if(!c.startsWith(o.mappa+path.sep)||existsSync(c))continue;await fs.mkdir(path.dirname(c),{recursive:true});await fs.writeFile(c,l.adat)}
      o.cas=path.join(o.mappa,elso.nev.replaceAll('\\','/'));
    }else if((await fs.readdir(mappa)).filter(n=>n!=='.forras').length===1)o.mappa='mouse';   // egyfájlos program: a kártya USB-je az egéré
  }
  if(x.nev&&lemez){   // a lemez nem első programja
    o.nev=x.nev;o.szkript=path.join(mappa,'inditas-'+x.nev.replace(/\W/g,'_')+'.txt');
    await fs.writeFile(o.szkript,`keybuf "${'\\n'.repeat(20)}LOAD \\"${gepel(x.nev)}\\"${'\\n'.repeat(16)}RUN\\n"\n`);
  }
  if(x.upmc){   // a cartridge a * után RETURN-re vár; az A> jelnél a fölösleges RETURN nem csinál semmit
    o.szkript=path.join(mappa,'upm-inditas.txt');await fs.writeFile(o.szkript,`keybuf "${'\\n'.repeat(40)}"\n`);
  }else if(K.includes('UPM')){
    const elso=(lemezFajlok(await fs.readFile(f))||[]).find(l=>/\.cas$/i.test(l.nev)),n=k=>'\\n'.repeat(k);
    if(!elso)throw Error('A lemezen nincs indítható program.');
    o.szkript=path.join(mappa,'upm-inditas.txt');
    o.nev=elso.nev.replace(/\.cas$/i,'');
    await fs.writeFile(o.szkript,`keybuf "${n(20)}LOAD \\"${gepel(o.nev)}\\"${n(16)}RUN\\n"\n`);
  }
  return o;
}
// a freeTVC csak 8 és 16 bites WAV-ot olvas, az 1 bites felvételekből 8 bites másolat készül
async function egybites(f){
  const b=await fs.readFile(f);let o=12,fmt=0;
  for(;o+8<=b.length&&b.toString('latin1',o,o+4)!=='data';o+=8+b.readUInt32LE(o+4)+(b.readUInt32LE(o+4)&1))if(b.toString('latin1',o,o+4)==='fmt ')fmt=o+8;
  if(!fmt||b.readUInt16LE(fmt+14)!==1)return f;
  const uj=f.replace(/\.wav$/i,'-8bit.wav');if(existsSync(uj))return uj;
  const be=b.subarray(o+8,Math.min(b.length,o+8+b.readUInt32LE(o+4))),ki=Buffer.alloc(44+be.length*8),hz=b.readUInt32LE(fmt+4);
  ki.write('RIFF');ki.writeUInt32LE(ki.length-8,4);ki.write('WAVEfmt ',8);ki.writeUInt32LE(16,16);ki.writeUInt16LE(1,20);ki.writeUInt16LE(1,22);
  ki.writeUInt32LE(hz,24);ki.writeUInt32LE(hz,28);ki.writeUInt16LE(1,32);ki.writeUInt16LE(8,34);ki.write('data',36);ki.writeUInt32LE(be.length*8,40);
  for(let i=0;i<be.length*8;i++)ki[44+i]=be[i>>3]&128>>(i&7)?224:32;
  await fs.writeFile(uj,ki);return uj;
}
export async function parancs({emu,id,val,ki=[]}){
  const p=katalogus().find(p=>p.id===id),v=p&&p.v[val];if(!v||!Object.hasOwn(EXE,emu))throw Error('Ismeretlen program.');
  if(!allapot()[emu])throw Error(emu==='win'&&process.platform!=='win32'?'A WinTVC csak Windowson fut.':`Nem találom az emulátort: ${EXE[emu]}`);
  const [,zip,f,,,gep,kell=[],jobb=[],m={}]=v,x={zip,f,gep,...m};
  if(kell.some(k=>HIBAS[emu].includes(k))||NEMNYIT[emu](x))throw Error('Ez az emulátor nem futtatja ezt a változatot.');
  const K=[...kell,...jobb.filter(j=>!HIBAS[emu].includes(j)&&!ki.includes(j))];
  if(emu==='free')await freeKesz();
  let f1=await fajl(p,x);
  if(emu==='free'&&/\.wav$/i.test(f1))f1=await egybites(f1);
  return {exe:EXE[emu],args:[...emuParancs(emu,x,K,f1,await elokeszit(x,K,f1))]};
}
// Teljes képernyő. A freeTVC-nek csak beállítása van rá, a freetvc.ini-ben.
async function freeTeljes(be){
  const f=path.join(path.dirname(EXE.free),'freetvc.ini'),s=await fs.readFile(f,'utf8').catch(()=>''),sor=/^[ \t]*fullscreen[ \t]*=.*$/m;
  const uj=sor.test(s)?s.replace(sor,'fullscreen = '+(be?'yes':'no')):be?s.replace(/([^\n])$/,'$1\n')+'fullscreen = yes\n':s;
  if(uj!==s)await fs.writeFile(f,uj);
}
// A WinTVC-nek kapcsolója sincs, ezért az ablaka megjelenése után megkapja az Alt+Entert.
function winTeljes(pid){
  const ps=`$ErrorActionPreference='Stop';$w=New-Object -ComObject WScript.Shell
for($i=0;$i -lt 50 -and (Get-Process -Id ${pid}).MainWindowHandle -eq 0;$i++){Start-Sleep -Milliseconds 100}
Start-Sleep -Milliseconds 300
if($w.AppActivate(${pid})){$w.SendKeys('%{ENTER}')}`;
  spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{windowsHide:true,stdio:'ignore'}).on('error',()=>{});
}
export const indit=async k=>futtat(k,await parancs(k));
async function futtat(k,{exe,args}){
  if(k.emu==='free')await freeTeljes(!!k.teljes).catch(()=>{});   // írásvédett mappában ablakban indul
  // a kimenete fájlba megy, hogy hiba esetén az emulátor saját üzenete is látszódjon
  const naplo=path.join(app.getPath('userData'),'emulator.log'),ki=openSync(naplo,'w');
  await new Promise((jo,rossz)=>{
    const g=spawn(exe,args,{cwd:path.dirname(exe),detached:true,stdio:['ignore',ki,ki]});closeSync(ki);
    if(k.emu==='win'&&k.teljes&&g.pid)winTeljes(g.pid);
    g.once('error',e=>rossz(Error('Az emulátor nem indult el: '+e.message)));
    g.once('exit',kod=>kod?rossz(Error(`Az emulátor hibával kilépett (${kod}). `+readFileSync(naplo,'utf8').trim().split(/\r?\n/).pop())):jo());
    setTimeout(jo,2500);g.unref();
  });
}
// A Szerkesztésben behúzott fájl kipróbálása felvétel nélkül. b: a fájl vagy zip, amit behúztak; q.f: benne az indítandó; q.benne: a lemez egyik
// CAS-fájlja, ez a lemezről kimásolva indul, a mappája többi fájljával együtt, hogy a folytatását is megtalálja.
// q.kart: 'UPM' vagy 'VT-DOS' cartridge, ez a lemezről a saját parancssorát indítja, ahol a COM-programok nevét kell beírni (LOAD ott nincs,
// CAS-t nem indít). Üresen a lemezből derül ki: ha van rajta CAS, BASIC-ből indul a formájához való lemezkártyával, ha csak COM, cartridge-dzsal.
// Az Ep128webnek a zipet adjuk vissza, a másik kettő itt indul. A másolatokat a következő indulás takarítja el.
const KIPROBAL='.kiprobal';let hanyadik=0;
export const PROBAZIP=new Map;
async function commandCom(){
  for(const p of katalogus())for(const [,zip,f,,,,,,m={}] of p.v){
    if(!m.dos||!zip)continue;
    try{
      const b=await zipje(zip,p.helyi),d=/\.zip$/i.test(zip)?kicsomagol(b).find(y=>y.nev.toLowerCase()===f.toLowerCase())?.adat:b;
      const c=d&&lemezFajlok(d)?.find(y=>y.nev.toUpperCase()==='COMMAND.COM');if(c)return c.adat;
    }catch{}
  }
  return null;
}
export async function kiprobal(q,b){
  let L=b[0]===0x50&&b[1]===0x4B?kicsomagol(b):[{nev:q.f,adat:b}],f=q.f;
  const lemeze=n=>{const x=L.find(y=>y.nev===n);if(!x)throw Error('Nincs ilyen fájl: '+n);return x.adat};
  const az=(q.kart==='UPM'?'Az ':'A ')+q.kart;
  let adat=lemeze(f),upm=false,dos=false,upmc=false,com=[],cmd=true;
  if(/\.(dsk|img)$/i.test(f)){
    const D=lemezFajlok(adat);if(!D)throw Error('Ezt a lemezt nem tudom elolvasni.');
    upm=!(adat[11]===0&&adat[12]===2);const nevei=y=>y.nev.toUpperCase();com=D.filter(y=>/\.com$/i.test(y.nev)&&nevei(y)!=='COMMAND.COM').map(y=>y.nev.replace(/\.com$/i,''));
    const segely=n=>/^(load|stat|pip|tpip|ed|submit|dump|copy|dcopy|format|filcomp|ddzt|asmz80)$/i.test(n);com.sort((a,b)=>segely(a)-segely(b));   // a példák között a rendszer segédprogramjai a végén
    cmd=D.some(y=>nevei(y)==='COMMAND.COM');
    if(q.kart){
      if(q.benne)throw Error(`${az} parancssora CAS-fájlt nem indít. Ehhez a Cartridge legyen automatikus.`);
      if(upm!==(q.kart==='UPM'))throw Error(`Ez ${upm?'UPM':'VT-DOS'}-formájú lemez, ${az.toLowerCase().replace(/upm|vt-dos/,q.kart)} cartridge nem olvassa.`);
      upmc=upm;dos=!upm;
    }else if(q.benne){
      const x=D.find(y=>y.nev===q.benne),m=q.benne.replace(/[^\\]*$/,'');if(!x)throw Error('Nincs ilyen fájl a lemezen: '+q.benne);
      L=D.filter(y=>y.nev.startsWith(m)&&!y.nev.slice(m.length).includes('\\')).map(y=>({nev:y.nev.slice(m.length),adat:Buffer.from(y.adat)}));
      f=q.benne.slice(m.length);adat=x.adat;upm=false;
    }else if(!D.some(y=>/\.cas$/i.test(y.nev))){if(!com.length)throw Error('A lemezen nincs indítható program.');dos=!upm;upmc=upm}
  }else if(q.kart)throw Error(`${az} cartridge lemezről indít programot, ehhez a lemezképet húzd be.`);
  // COMMAND.COM nélkül a VT-DOS cartridge addig kérné a rendszerlemezt, amíg nem kap: a másolatra rátesszük a gyűjtemény egyik VT-DOS-lemezéről
  let potolt=false;
  if(dos&&!cmd){const c=await commandCom(),uj=c&&lemezreIr(adat,'COMMAND.COM',c);if(uj){adat=Buffer.from(uj);L=L.map(y=>y.nev===f?{nev:f,adat}:y);cmd=potolt=true}}
  const x={f,gep:q.gep==='64k+'||dos?'64k+':'64k',kell:[],jobb:[],...dos?{dos:1}:{},...upmc?{upmc:1}:{},.../\.cas$/i.test(f)&&(adat[0x82]|adat[0x83]<<8)>42500?{nagy:1}:{}};
  const K=[...['256k++','2dfx','GameCard','Multichip'].filter(k=>k===q.bov),...upm?['UPM']:[]];
  if(q.emu==='web'){
    if(NEMNYIT.web({...x,dos:0}))throw Error('Ezt a fájlt csak a WinTVC tudja betölteni.');
    PROBAZIP.clear();const zip=++hanyadik+'.zip';PROBAZIP.set(zip,csomag(L));
    return {zip,x,K,com,cmd,potolt};
  }
  if(!Object.hasOwn(EXE,q.emu)||!allapot()[q.emu])throw Error('Ez az emulátor nincs meg ezen a gépen.');
  if(NEMNYIT[q.emu](x))throw Error('Ezt a fájlt csak a WinTVC tudja betölteni.');
  if(K.some(k=>HIBAS[q.emu].includes(k)))throw Error(`Ezt a bővítőt a WinTVC nem ismeri: ${q.bov}.`);
  if(q.emu==='free')await freeKesz();
  const rom=path.join(path.dirname(EXE[q.emu]),...q.emu==='win'?['upm.crt']:['roms','upm.rom']);
  if(upmc&&!existsSync(rom))throw Error('Nincs meg az UPM cartridge: '+rom);
  const mappa=path.join(await programok(),KIPROBAL,process.pid+'-'+ ++hanyadik);let f1='';
  for(const y of L){const c=path.resolve(mappa,biztos(y.nev));if(!c.startsWith(mappa+path.sep))continue;await fs.mkdir(path.dirname(c),{recursive:true});await fs.writeFile(c,y.adat);if(y.nev===f)f1=c}
  if(!f1)throw Error('Ezt a fájlnevet nem tudom kiírni: '+f);
  if(q.emu==='free'&&/\.wav$/i.test(f1))f1=await egybites(f1);
  await futtat(q,{exe:EXE[q.emu],args:emuParancs(q.emu,x,K,f1,await elokeszit(x,K,f1))});
  return {x,com,cmd,potolt};
}
// --parancsok <fájl>: minden változat fájljait előkészíti, és kiírja az indítóparancsokat; ellenőrzéshez, indítás nélkül
export async function osszes(){
  const L=[];
  for(const p of katalogus())for(const val of p.v.keys())for(const emu of Object.keys(EXE))
    L.push({id:p.id,val,emu,...await parancs({emu,id:p.id,val}).catch(e=>({hiba:e.message}))});
  return L;
}
