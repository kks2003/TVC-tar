// Egy GameBase kiolvasása (csak Windowson: az adatbázisa Access 97-es .mdb). A GameBase mappáját csak olvassa, és nem ír sehova:
// a programokat a terv/ mintáival azonos alakban adja vissza, a katalogus.mjs veszi át belőlük az újakat.
import {execFile} from 'node:child_process';
import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {crc32,kicsomagol} from './zip.mjs';

const TERV=path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))),'terv');
const {PROGRAMOK:MINTA,LEMEZEK:MINTALEMEZ,tvcCrc,lemezFajlok}=vm.runInNewContext(['adatok','crc','lemez','lemezek'].map(n=>readFileSync(path.join(TERV,n+'.js'),'utf8')).join('\n')+';({PROGRAMOK,LEMEZEK,tvcCrc,lemezFajlok})');
export {MINTA,MINTALEMEZ};
const TABLAK=['Games','Genres','PGenres','Publishers','Years','Languages','Programmers','Extras'];

// Az Access 97-es fájlt csak a Windows 32 bites Jet meghajtója nyitja meg, ezért a 32 bites PowerShell olvassa ki, egy másolatból.
async function adatbazis(mdb){
  const m=await fs.mkdtemp(path.join(os.tmpdir(),'tvctar-')),be=path.join(m,'gb.mdb'),ki=path.join(m,'gb.json');
  try{
    await fs.copyFile(mdb,be);
    const ps=`$ErrorActionPreference='Stop'
$c=New-Object Data.OleDb.OleDbConnection ('Provider=Microsoft.Jet.OLEDB.4.0;Mode=Read;Data Source='+$env:TVCTAR_BE);$c.Open()
$ki=[ordered]@{}
foreach($n in '${TABLAK.join("','")}'){$k=$c.CreateCommand();$k.CommandText="select * from [$n]";$r=$k.ExecuteReader();$s=New-Object Collections.ArrayList
 while($r.Read()){$o=[ordered]@{};for($i=0;$i -lt $r.FieldCount;$i++){$x=$r[$i];if($x -is [DBNull]){$x=''};$o[$r.GetName($i)]=$x};[void]$s.Add($o)}
 $r.Close();$ki[$n]=$s}
$c.Close();[IO.File]::WriteAllText($env:TVCTAR_KI,(ConvertTo-Json $ki -Depth 5 -Compress))`;
    await promisify(execFile)(path.join(process.env.SystemRoot||'C:\\Windows','SysWOW64','WindowsPowerShell','v1.0','powershell.exe'),
      ['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true,env:{...process.env,TVCTAR_BE:be,TVCTAR_KI:ki}});
    return JSON.parse(await fs.readFile(ki,'utf8'));
  }finally{await fs.rm(m,{recursive:true,force:true})}
}

// --- változatok: a címek zárójeles jelölései közül ezek csak a változatot különböztetik meg, a többi a cím része
const JELZES=/\s*\((v\d+\w*|f\d+(?:\+f?\d+)?|64k\+?|256k\+{1,2}|2dfx|wav|dos|pas|upm|joy|trainer|cartridge|cracked|feltört|javított|hibás|örökélet|tömörített|magnós|eredeti|(?:kazettás|lemezes|kazettán futó) verzió|eredeti (?:1 bites )?wav|eredeti (?:kazettás|ttp) verzió(?: - 8 játék)?)\)/gi;
const LEMEZ=/\.(dsk|img)$/i,INDUL=/\.(cas|dsk|img|crt|bin|wav|ttp)$/i;
const kis=s=>s.toLocaleLowerCase('hu');
function nevbol(nev,fajl){
  const j=[...nev.matchAll(JELZES)].map(m=>m[1]).map(s=>/^f\d/i.test(s)?LEMEZ.test(fajl)?'lemezes':'':/^\d|^dos$|^upm$|^wav$/i.test(s)?s.toUpperCase().replace('K+','k+').replace(/^(\d+)K/,'$1k').replace('2DFX','2dfx'):kis(s)).filter(Boolean);
  return {cim:nev.replace(JELZES,'').replace(/\s*-?\s*magnós$/i,'').replace(/\s+/g,' ').trim(),jel:[...new Set(j)].join(', ').replace(/\bdos\b/i,'VT-DOS')};
}
const mufaj=(fo,al)=>[fo,...al.split(' - ')].map(s=>s.trim()).filter(s=>s&&!/^\[?nem kategoriz/i.test(s))
  .map(s=>s.replace(/\/(\S)/g,(_,b)=>', '+kis(b)).replace(/^./,b=>b.toLocaleUpperCase('hu'))).join('/');
const videocim=u=>{const m=/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/.exec(u);return m?'https://www.youtube.com/watch?v='+m[1]:/^https?:\/\//.test(u)?u:''};

const crcje=(nev,b)=>/\.cas$/i.test(nev)&&tvcCrc(b)||'$'+crc32(b).toString(16).toUpperCase().padStart(8,'0');
const tartalom=(zip,b)=>/\.zip$/i.test(zip)?kicsomagol(b):null;
// egy indítandó fájl mérete, CRC-je, lemezképnél a tartalma is
function jellemzo(f,b){
  const l=LEMEZ.test(f)&&lemezFajlok(b),o={meret:b.length,crc:''};
  if(l&&l.length)o.lemez=l.map(x=>`${x.nev.replace(/[\s:]/g,'_')}:${x.adat.length}:${crcje(x.nev,x.adat)}`).join(' ');else o.crc=crcje(f,b);
  if(/\.cas$/i.test(f)&&(b[0x82]|b[0x83]<<8)>42500)o.nagy=1;   // nem fér a BASIC memóriájába, l. terv/parancs.js
  return o;
}
export async function jellemzok(zip,b,f){
  const L=tartalom(zip,b),x=L?L.find(x=>x.nev===f):{adat:b};if(!x)throw Error(`A ${zip} fájlban nincs ${f}.`);
  return jellemzo(f,x.adat);
}

export async function gyujt(gb){
  const mdb=(await fs.readdir(gb)).filter(f=>/\.mdb$/i.test(f));if(mdb.length!==1)throw Error('Ebben a mappában nem egy GameBase van: '+gb);
  const helyek={gb,jatekok:path.join(gb,'Games'),kepek:path.join(gb,'Pictures'),mellekletek:path.join(gb,'Extras')};
  const D=await adatbazis(path.join(gb,mdb[0])),szotar=(t,k,n)=>new Map(D[t].map(x=>[x[k],String(x[n]).trim()]));
  const KESZITO=szotar('Publishers','PU_Id','Publisher'),EV=szotar('Years','YE_Id','Year'),NYELV=szotar('Languages','LA_Id','Language'),GEP=szotar('Programmers','PR_Id','Programmer');
  const FO=szotar('PGenres','PG_Id','ParentGenre'),MUFAJ=new Map(D.Genres.map(g=>[g.GE_Id,mufaj(FO.get(g.PG_Id)||'Egyéb',g.Genre)]));
  const lista=async m=>new Map((await fs.readdir(m)).map(f=>[kis(f),f])),ZIPEK=await lista(helyek.jatekok),KEPEK=await lista(helyek.kepek);
  const EXTRA=new Map;for(const x of D.Extras.sort((a,b)=>a.DisplayOrder-b.DisplayOrder))if(x.Path)EXTRA.set(x.GA_Id,[...EXTRA.get(x.GA_Id)||[],[String(x.Name||x.Path),String(x.Path)]]);
  // a kipróbált minták gépigénye és neve megmarad; a sehova fel nem töltött (helyi) program nem a gyűjtemény része
  const ISMERT=new Map;for(const p of MINTA)if(!p.helyi)for(const v of p.v)ISMERT.set(kis(v[1]),{p,v});
  const LEMEZEK={},hibak=[];

  const kepei=f=>{const n=String(f).replace(/\.\w+$/,''),L=[];for(const u of ['',...Array.from({length:9},(_,i)=>'_'+(i+1))]){const k=KEPEK.get(kis(n+u+'.gif'));if(k)L.push(k.slice(0,-4))}return L};
  const R=[];
  for(const g of D.Games){
    const nev=String(g.Name).trim(),be=Object.fromEntries(String(g.Gemus||'').split(/\r?\n/).map(s=>s.trim().toLowerCase().split('=')).filter(x=>x.length===2));
    const zip=ZIPEK.get(kis(String(g.Filename||'')))||'';let f=String(g.FileToRun||''),meret=0,crc='';const o={ga:g.GA_Id};
    if(zip)try{
      const L=tartalom(zip,await fs.readFile(path.join(helyek.jatekok,zip)))||[],jo=L.filter(x=>INDUL.test(x.nev)),torzs=kis(zip.replace(/\.\w+$/,''));
      // a GameBase-ben hiányzó vagy elírt indítandó fájl helyett a zip legvalószínűbb fájlja
      const fo=f&&L.find(x=>kis(x.nev)===kis(f.replaceAll('\\','/')))||jo.find(x=>LEMEZ.test(x.nev))||jo.find(x=>kis(x.nev).startsWith(torzs+'.'))||jo[0];
      if(!fo)throw Error('nincs benne indítható fájl');
      if(f&&kis(fo.nev)!==kis(f.replaceAll('\\','/')))hibak.push(`${nev}: a ${zip} fájlban nincs ${f}, helyette ${fo.nev}`);
      f=fo.nev;const j=jellemzo(f,fo.adat);meret=j.meret;crc=j.crc;if(j.nagy)o.nagy=1;if(j.lemez)LEMEZEK[zip+'|'+f]=j.lemez;
    }catch(e){hibak.push(`${nev}: ${zip}: ${e.message}`);f=''}
    else{hibak.push(nev+': nincs hozzá fájl');f=''}
    const {cim,jel}=nevbol(nev,f),is=ISMERT.get(kis(zip)),kell=[];
    if(/\(256k\+/i.test(nev))kell.push('256k++');if(/\(2dfx\)/i.test(nev))kell.push('2dfx');
    if(be.os==='upm')kell.push('UPM');if(be.os==='dos'){kell.push('VT-DOS');o.dos=1}
    if(be.file&&LEMEZ.test(f))o.nev=be.file.replace(/\.cas$/,'').toUpperCase();
    if(/fekete/.test(be.color||''))o.fekete=1;
    const keszito=KESZITO.get(g.PU_Id)||'',ismeretlen=/^\(?nem ismert|^nincs megjelölve/i.test(keszito);
    R.push({g,cim,jel,is,ismeretlen,k:ismeretlen?'Ismeretlen':keszito,e:/^(19|20)\d\d$/.test(EV.get(g.YE_Id)||'')?+EV.get(g.YE_Id):0,m:MUFAJ.get(g.GE_Id)||'Egyéb',
      v:[is?is.v[0]:jel||'Alapváltozat',f?zip:'',f,meret,crc,is?is.v[5]:be.machine==='64k+'||/\(64k\+/i.test(nev)||o.dos?'64k+':'64k',is?is.v[6]||[]:kell,is?is.v[7]||[]:[],o]});
  }
  // --- egy program változatai egy lapra kerülnek: azonos cím és készítő, és a jelölés megkülönbözteti őket.
  // Ismeretlen készítőnél ez kevés: ott a műfajnak is egyeznie kell, és csak a v1, v2… jelölés számít.
  const CS=new Map;
  for(const r of R){
    const kulcs=r.is?'!'+r.is.p.id:r.ismeretlen?/\bv\d/.test(r.jel)?[kis(r.cim),r.m].join('|'):'#'+r.g.GA_Id:[kis(r.cim),r.g.PU_Id].join('|');
    CS.set(kulcs,[...CS.get(kulcs)||[],r]);
  }
  const ids=new Set(MINTA.map(p=>p.id)),P=[];
  for(const [kulcs,L0] of CS){
    const kulon=kulcs[0]!=='!'&&new Set(L0.map(r=>r.v[0])).size<L0.length;
    for(const L of kulon?L0.map(r=>[r]):[L0]){
      const is=L[0].is;
      if(is)L.sort((a,b)=>is.p.v.indexOf(a.is.v)-is.p.v.indexOf(b.is.v));
      else L.sort((a,b)=>/eredeti/.test(a.v[0])-/eredeti/.test(b.v[0])||a.v[0].localeCompare(b.v[0],'hu',{numeric:true}));
      let id=is?is.p.id:kis(L[0].v[1].replace(/\.\w+$/,'')||L[0].cim).normalize('NFD').replace(/[^a-z0-9]+/g,'')||'p';
      if(!is){const a=id;for(let n=2;ids.has(id);n++)id=a+'-'+n;ids.add(id)}
      const kepek=[];
      for(const r of L){const k=kepei(r.g.ScrnshotFilename);for(const x of k)if(!kepek.includes(x))kepek.push(x);if(k.length)r.v[8].kep=kepek.indexOf(k[0])}
      const mind=f=>[...new Set(L.map(f).flat().filter(Boolean))],elso=f=>mind(f)[0];
      const p={id,c:is?is.p.c:L[0].cim,e:elso(r=>r.e)||0,k:L[0].k,m:L[0].m,p:kepek,l:mind(r=>[r.g.Comment,r.g.MemoText].map(s=>String(s||'').replace(/\r/g,'').trim())).join('\n\n'),
        y:elso(r=>videocim([r.g.V_WebLink_URL,r.g.WebLink_URL].map(String).find(u=>/^https?:/.test(u))||''))||'',v:L.map(r=>r.v)};
      const x=[...new Map(L.flatMap(r=>EXTRA.get(r.g.GA_Id)||[]).map(x=>[x[1],x])).values()];if(x.length)p.x=x;
      const ny=mind(r=>NYELV.get(r.g.LA_Id)).filter(s=>!/ismert/i.test(s)),er=mind(r=>GEP.get(r.g.PR_Id)).filter(s=>!/ismert|ismeretlen eredet|^TVC$/i.test(s));
      if(ny.length)p.ny=ny.join(', ');if(er.length)p.er=er.join(', ');
      P.push(p);
    }
  }
  return {P,lemezek:LEMEZEK,hibak,mappak:helyek};
}
