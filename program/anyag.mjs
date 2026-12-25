// A telepítők közös része: mi kerül a csomagokba a gyűjteményből
import fs from 'node:fs';
import path from 'node:path';
// Csak amire a katalógus hivatkozik, a saját GameBase-mappa útvonala nélkül. fajlok: „fajta/név” utak a gyujtemeny mappában
export function gyujtemeny(be){
  const {gb,...K}=JSON.parse(fs.readFileSync(path.join(be,'gyujtemeny','katalogus.json'),'utf8'));
  const fajlok=[...new Set(K.programok.flatMap(p=>[...p.v.map(v=>v[1]&&'jatekok/'+v[1]),...p.p.map(n=>'kepek/'+(/\.(gif|png|jpe?g|webp)$/i.test(n)?n:n+'.gif')),...(p.x||[]).filter(x=>!/^https?:/.test(x[1])).map(x=>'mellekletek/'+x[1])]).filter(Boolean))];
  return {json:JSON.stringify(K),fajlok,program:K.programok.length};
}
// az Ep128web gép-ROM-jai: a neten lévő változata letölti őket, internet nélkül innen veszi
export const GEPROM='emulatorok/ep128web/roms/ep128emu_roms-2.0.11.bin';
