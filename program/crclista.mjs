// A tvclista.txt (CP1250; soronként név, fájlnév, CRC) átalakítása a program számára.
// Futtatás: node program/crclista.mjs <tvclista.txt>
import fs from 'node:fs';
import path from 'node:path';
const be=process.argv[2];
if(!be){console.error('Használat: node program/crclista.mjs <tvclista.txt>');process.exit(1)}
const s=new TextDecoder('windows-1250').decode(fs.readFileSync(be)).split(/\r?\n/);
while(s.length&&!s.at(-1).trim())s.pop();
if(s.length%3)throw Error(`A sorok száma (${s.length}) nem osztható hárommal`);
const L=[];
for(let i=0;i<s.length;i+=3){
  const [nev,fajl,crc]=s.slice(i,i+3).map(x=>x.trim());
  if(!/^\d+$/.test(crc))throw Error(`${i+3}. sor: nem szám a CRC: ${crc}`);
  L.push([crc,nev,fajl]);
}
const ki=path.join(import.meta.dirname,'..','terv','crclista.js');
fs.writeFileSync(ki,'// A tvclista.txt-ből készíti a program/crclista.mjs: [TVC CRC, név, fájlnév]\nconst CRCLISTA=[\n'+L.map(x=>JSON.stringify(x)).join(',\n')+'];\n');
console.log(`${L.length} bejegyzés: ${ki}`);
