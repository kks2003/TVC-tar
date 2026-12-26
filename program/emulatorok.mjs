// A WinTVC és a freeTVC összegyűjtése a TVC-tár mellé.
// Futtatás: node program/emulatorok.mjs <GameBase Emu mappája> <a TVC-tár mappája> [az új WinTVC kibontott mappája]
// Az emulátorok nincsenek a tárolóban: a WinTVC-nek nincs leírt licence, a ROM-ok a Videotoné.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const [emu,ide,ujWin]=process.argv.slice(2);
if(!emu||!ide){console.error('Használat: node program/emulatorok.mjs <Emu mappa> <TVC-tár mappája> [új WinTVC mappája]');process.exit(1)}
const cel=path.join(ide,'emulatorok'),win=path.join(cel,'wintvc'),free=path.join(cel,'freetvc');
const masol=(a,b)=>{fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b)};
for(const f of ['WinTVCx64.exe','hbf.rom','hbf-UPM.rom','VTDOS12.crt','tvcfileio.rom','TVC-GameCard-r1229.bin','crt.glsl','Olvassel.txt'])masol(path.join(emu,f),path.join(win,f));
if(ujWin)for(const f of fs.readdirSync(ujWin))masol(path.join(ujWin,f),path.join(win,f));   // pl. az 1.4.2: exe, opl3.dll, crt.glsl
// a két kártya ROM-ja indulókép nélkül (a bekapcsoláskor hívott rutin helyén RET), l. terv/parancs.js
for(const [be,ki,hol,volt] of [['TVC-GameCard-r1229.bin','gamecard-ures.bin',0xE00D,0x3A],['sndmx-fw.z80.bin','sndmx-ures.bin',0x8A,0xF3]]){
  const b=fs.readFileSync(path.join(emu,be));if(b[hol]!==volt)throw Error('Ismeretlen kártya-ROM: '+be);
  b[hol]=0xC9;fs.writeFileSync(path.join(win,ki),b);
}
const verzio=fs.readdirSync(emu).filter(x=>/^freetvc-.*(windows|linux|macos)/i.test(x)&&fs.statSync(path.join(emu,x)).isDirectory()).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).pop();
if(!verzio)throw Error('Nincs freeTVC a megadott mappában.');
fs.cpSync(path.join(emu,verzio),free,{recursive:true});
masol(path.join(emu,'hbf-UPM.rom'),path.join(free,'roms','hbf-UPM.rom'));
// UPM cartridge: a 32 kB-os mentés első fele a cartridge, a teljes fájllal a freeTVC nem indul el
for(const f of [path.join(win,'upm.crt'),path.join(free,'roms','upm.rom')])fs.writeFileSync(f,fs.readFileSync(path.join(emu,'upm.crt')).subarray(0,16384));
fs.writeFileSync(path.join(free,'roms','gamecard-ures.rom'),Buffer.alloc(65536,255));   // l. terv/parancs.js
// a freeTVC által letöltött ROM-okból az, ami a csomagjából hiányzik (Multichip, 256k++ betűkészlet és flash)
const sajat=path.join(process.env.APPDATA||path.join(os.homedir(),'.local','share'),'freeTVC','roms');
if(fs.existsSync(sajat))for(const f of fs.readdirSync(sajat))if(!fs.existsSync(path.join(free,'roms',f)))masol(path.join(sajat,f),path.join(free,'roms',f));
// saját beállításfájl: a gépen máshol használt freeTVC kártyái ne szóljanak bele
if(!fs.existsSync(path.join(free,'freetvc.ini')))fs.writeFileSync(path.join(free,'freetvc.ini'),'language = hu\n');
console.log(`WinTVC és ${verzio}: ${cel}`);
if(!fs.existsSync(path.join(free,'roms','multichip.rom')))console.log('Hiányzik a multichip.rom: a freeTVC „ROM-ok letöltése” menüpontja tölti le.');
