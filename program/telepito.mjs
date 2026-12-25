// Windowsos telepítő: node program/telepito.mjs <kész TVC-tar mappa> <Ep128web gh-pages mappája> <makensis.exe> <célfájl>
// A kész mappából mindent beletesz (emulátorok, gyűjtemény), a gépre jellemző dolgok nélkül: gyorstár, kuka, mentések, beállítások.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {GEPROM,gyujtemeny} from './anyag.mjs';
const ITT=path.dirname(import.meta.dirname),[be,ep,makensis,ki]=process.argv.slice(2);
if(!ki){console.error('Használat: node program/telepito.mjs <TVC-tar mappa> <Ep128web mappa> <makensis> <célfájl>');process.exit(1)}
const {version}=JSON.parse(fs.readFileSync(path.join(ITT,'package.json'),'utf8')),S=path.join(path.dirname(path.resolve(ki)),'telepito-anyag');
if(fs.existsSync(S))throw Error('Már létezik: '+S);
const masol=(a,b,kihagy=[])=>fs.cpSync(a,b,{recursive:true,filter:f=>!kihagy.includes(path.relative(a,f).replaceAll('\\','/'))});
masol(be,path.join(S,'program'),['gyujtemeny','programok','upload','emulatorok/freetvc/freetvc.ini','emulatorok/freetvc/layout.ini','emulatorok/ep128web']);
masol(ep,path.join(S,'program','emulatorok','ep128web'),['.git','.nojekyll','pr-preview']);
if(!fs.existsSync(path.join(be,GEPROM)))throw Error('Hiányzik: '+path.join(be,GEPROM));
fs.mkdirSync(path.dirname(path.join(S,'program',GEPROM)),{recursive:true});fs.copyFileSync(path.join(be,GEPROM),path.join(S,'program',GEPROM));
fs.copyFileSync(path.join(ITT,'telepito','OLVASSEL.txt'),path.join(S,'program','OLVASSEL.txt'));
// ezeket a frissítés nem írja felül
fs.mkdirSync(path.join(S,'elso','emulatorok','freetvc'),{recursive:true});
fs.writeFileSync(path.join(S,'elso','emulatorok','freetvc','freetvc.ini'),'language = hu\n');
const G=gyujtemeny(be),cel=path.join(S,'gyujtemeny');
for(const f of G.fajlok){fs.mkdirSync(path.join(cel,path.dirname(f)),{recursive:true});fs.copyFileSync(path.join(be,'gyujtemeny',f),path.join(cel,f))}
fs.writeFileSync(path.join(cel,'katalogus.json'),G.json);
// az eltávolító csak azt törli, amit a telepítő tett oda
const torol=fs.readdirSync(path.join(S,'program'),{withFileTypes:true}).map(d=>d.isDirectory()?`RMDir /r "$INSTDIR\\${d.name}"`:`Delete "$INSTDIR\\${d.name}"`);
fs.writeFileSync(path.join(S,'torles.nsh'),torol.join('\r\n')+'\r\n');
const win=process.platform==='win32',o=win?'/':'-';
execFileSync(makensis,[o+'V2',o+'INPUTCHARSET',"UTF8",`${o}DVERZIO=${version}`,`${o}DANYAG=${S}`,`${o}DIKON=${path.join(ITT,'ikon','tvctar.ico')}`,`${o}DKI=${path.resolve(ki)}`,path.join(ITT,'telepito','tvctar.nsi')],{stdio:'inherit'});
fs.rmSync(S,{recursive:true});
console.log(`${ki}: ${Math.round(fs.statSync(ki).size/2**20)} MB, ${G.program} program, ${G.fajlok.length} fájl`);
