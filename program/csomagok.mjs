// Linuxos és macOS-es csomag, bármelyik rendszeren (Windowson is) összerakható:
// node program/csomagok.mjs <linux|mac-arm64|mac-x64> <kész windowsos TVC-tar mappa> <a freeTVC letöltött csomagja> <célmappa> [rcodesign]
// Linuxra .deb (Ubuntu, Debian, Mint) és .tar.gz (minden más) készül, macOS-re .zip. A WinTVC csak Windowson fut, ezért kimarad.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import zlib from 'node:zlib';
import {GEPROM,gyujtemeny} from './anyag.mjs';
import {tarba,tarbol,zipbe,zipbol} from './archiv.mjs';
import {alair} from './macalairas.mjs';
const ITT=path.dirname(import.meta.dirname),[mire,be,freeCsomag,cel,rcodesign]=process.argv.slice(2);
const [os_,arch]=mire==='linux'?['linux','x64']:(mire||'').split('-').map(s=>s==='mac'?'darwin':s);
if(!cel||!['linux','darwin'].includes(os_)||os_==='darwin'&&!rcodesign){console.error('Használat: node program/csomagok.mjs <linux|mac-arm64|mac-x64> <TVC-tar mappa> <freeTVC csomag> <célmappa> [rcodesign]');process.exit(1)}
const {version}=JSON.parse(fs.readFileSync(path.join(ITT,'package.json'),'utf8')),kell=createRequire(import.meta.url);
const olvas=f=>fs.readFileSync(f),lap=(nev,adat,mod=0o644)=>({nev,mod,adat:Buffer.isBuffer(adat)?adat:Buffer.from(adat)});
const mappa=(m,ide)=>fs.readdirSync(m,{recursive:true,withFileTypes:true}).filter(d=>d.isFile()).map(d=>{const f=path.join(d.parentPath,d.name);return lap(ide+path.relative(m,f).replaceAll('\\','/'),olvas(f))});

// az Electron eredeti csomagja, ellenőrzőösszeggel
const {downloadArtifact}=await import(pathToFileURL(kell.resolve('@electron/get',{paths:[path.dirname(kell.resolve('electron/package.json'))]})));
const electron=zipbol(await downloadArtifact({version:kell('electron/package.json').version,platform:os_,arch,artifactName:'electron'})).filter(e=>!e.nev.endsWith('default_app.asar'));
// amit a program magával hoz: emulátorok, gyűjtemény, leírás (l. inditas.mjs: CSOMAG)
const anyag=[];
const free=(freeCsomag.endsWith('.zip')?zipbol:tarbol)(freeCsomag).filter(e=>!/(^|\/)(\._|__MACOSX)/.test(e.nev)).map(e=>({...e,nev:'emulatorok/freetvc/'+e.nev.replace(/^(\.\/)?[^/]+\//,'')}));
if(!free.some(e=>e.nev==='emulatorok/freetvc/freetvc'&&e.mod===0o755))throw Error('Nem freeTVC-csomag: '+freeCsomag);
const van=new Set(free.map(e=>e.nev));
anyag.push(...free,...mappa(path.join(be,'emulatorok','freetvc','roms'),'emulatorok/freetvc/roms/').filter(e=>!van.has(e.nev)));   // ami a csomagjából hiányzik, l. emulatorok.mjs
anyag.push(...mappa(path.join(be,'emulatorok','ep128web'),'emulatorok/ep128web/'));
if(!anyag.some(e=>e.nev===GEPROM))throw Error('Hiányzik: '+GEPROM);
const G=gyujtemeny(be);
anyag.push(lap('gyujtemeny/katalogus.json',G.json),...G.fajlok.map(f=>lap('gyujtemeny/'+f,olvas(path.join(be,'gyujtemeny',f)))));
const leiras=olvas(path.join(ITT,'telepito',os_==='linux'?'OLVASSEL-linux.txt':'OLVASSEL-mac.txt')),asar=olvas(path.join(be,'resources','app.asar'));
fs.mkdirSync(cel,{recursive:true});
const kesz=(f,meret)=>console.log(`${path.join(cel,f)}: ${Math.round(fs.statSync(path.join(cel,f)).size/2**20)} MB, ${G.program} program`);

if(os_==='linux'){
  const L=[...electron.map(e=>e.nev==='electron'?{...e,nev:'TVC-tar'}:e),lap('resources/app.asar',asar),lap('OLVASSEL.txt',leiras),lap('tvctar.png',olvas(path.join(ITT,'ikon','tvctar.png'))),...anyag];
  const alatt=(m,A)=>A.map(e=>({...e,nev:m+e.nev})),fajl=n=>olvas(path.join(ITT,'telepito','linux',n)).toString().replaceAll('\r','').replaceAll('@VERZIO@',version);
  const tgz=`TVC-tar-${version}-linux-x64.tar.gz`,deb=`tvc-tar_${version}_amd64.deb`,gz=b=>zlib.gzipSync(b,{level:9});
  fs.writeFileSync(path.join(cel,tgz),gz(tarba(alatt('TVC-tar/',[...L,lap('telepites.sh',fajl('telepites.sh'),0o755)]))));kesz(tgz);
  // a .deb az /opt/TVC-tar mappába települ; a chrome-sandbox a Chromium homokozójához kell, rendszergazdai joggal
  const adat=tarba([...alatt('./opt/TVC-tar/',L.map(e=>e.nev==='chrome-sandbox'?{...e,mod:0o4755}:e)),{nev:'./usr/bin/tvc-tar',link:'/opt/TVC-tar/TVC-tar'},
    lap('./usr/share/applications/tvc-tar.desktop',fajl('tvc-tar.desktop').replaceAll('@HELY@','/opt/TVC-tar')),lap('./usr/share/icons/hicolor/512x512/apps/tvc-tar.png',olvas(path.join(ITT,'ikon','tvctar.png')))]);
  const vez=tarba([lap('./control',fajl('control').replace('@MERET@',Math.ceil(adat.length/1024)))]);
  const ar=(n,b)=>[Buffer.from(n.padEnd(16)+'1767225600'.padEnd(12)+'0'.padEnd(6)+'0'.padEnd(6)+'100644'.padEnd(8)+String(b.length).padEnd(10)+'`\n'),b,...b.length%2?[Buffer.from('\n')]:[]];
  fs.writeFileSync(path.join(cel,deb),Buffer.concat([Buffer.from('!<arch>\n'),...ar('debian-binary',Buffer.from('2.0\n')),...ar('control.tar.gz',gz(vez)),...ar('data.tar.gz',gz(adat))]));kesz(deb);
}else{
  const A='TVC-tar.app',C=A+'/Contents/';
  const L=electron.filter(e=>e.nev.startsWith('Electron.app/')).map(e=>({...e,nev:e.nev.replace('Electron.app/',A+'/').replace(C+'MacOS/Electron',C+'MacOS/TVC-tar')})).filter(e=>e.nev!==C+'Resources/electron.icns');
  const plist=L.find(e=>e.nev===C+'Info.plist');let p=plist.adat.toString();
  for(const [k,v] of Object.entries({CFBundleDisplayName:'TVC-tár',CFBundleName:'TVC-tar',CFBundleExecutable:'TVC-tar',CFBundleIdentifier:'hu.tvc.tar',CFBundleIconFile:'tvctar.icns',CFBundleShortVersionString:version,CFBundleVersion:version})){
    const r=new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*`);if(!r.test(p))throw Error('Nincs az Info.plistben: '+k);p=p.replace(r,'$1'+v)}
  plist.adat=Buffer.from(p.replace(/\s*<key>ElectronAsarIntegrity<\/key>\s*<dict>.*?<\/dict>\s*<\/dict>/s,''));
  for(const e of L){   // a segédprogramok leírójából hiányzik a programjuk neve, e nélkül nem írhatók alá
    const h=/Frameworks\/([^/]+)\.app\/Contents\/Info\.plist$/.exec(e.nev);
    if(h&&!e.adat.includes('CFBundleExecutable'))e.adat=Buffer.from(e.adat.toString().replace('<dict>',`<dict>\n\t<key>CFBundleExecutable</key>\n\t<string>${h[1]}</string>`));
  }
  L.push(lap(C+'Resources/tvctar.icns',olvas(path.join(ITT,'ikon','tvctar.icns'))),lap(C+'Resources/app.asar',asar),...anyag.map(e=>({...e,nev:C+'Resources/'+e.nev})));
  alair(L,A,path.resolve(rcodesign));
  const zip=`TVC-tar-${version}-macos-${arch==='arm64'?'apple-silicon':'intel'}.zip`;
  zipbe(path.join(cel,zip),[...L,lap('OLVASSEL.txt',leiras)]);kesz(zip);
}
