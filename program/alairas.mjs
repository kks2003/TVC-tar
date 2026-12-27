// Az internetes adatbázis aláírása (Ed25519). A titkos kulcs csak a TVC-tár gazdájának a gépén van, a felhasználói mappájában
// (kiado-kulcs.pem); a program csak a nyilvános felét ismeri, így a kiszolgálót feltörve sem lehet elfogadható adatbázist gyártani.
// Az aláírás a fájl elején áll, külön mezőben, ezért a régebbi TVC-tár is el tudja olvasni a fájlt.
// Új kulcs: node program/alairas.mjs <kulcsfájl>. Meglévőt nem ír felül, és csak a nyilvános felét írja ki, az kerül ide:
import crypto from 'node:crypto';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const NYILVANOS='MCowBQYDK2VwAyEA0UW1oPKz5bfIg+SAx3NbTWooEx7VxFA3w6D/Q4gbiW0=';

const nyilvanos=k=>crypto.createPublicKey(k).export({format:'der',type:'spki'}).toString('base64');
const ELEJE=/^\{"alairas":"([A-Za-z0-9+/]{86}==)",/;
export const osszeg=b=>crypto.createHash('sha256').update(b).digest('hex');
export function alair(json,kulcsfajl){   // json: egy objektum szövege
  let k;try{k=crypto.createPrivateKey(fs.readFileSync(kulcsfajl))}catch{throw Error('Nem tudom beolvasni a kiadói kulcsot: '+kulcsfajl)}
  if(nyilvanos(k)!==NYILVANOS)throw Error('Ez a kiadói kulcs nem ehhez a TVC-tárhoz való: '+kulcsfajl);
  return `{"alairas":"${crypto.sign(null,Buffer.from(json),k).toString('base64')}",`+json.slice(1);
}
export function alairt(b){   // az aláírt fájl adata; hibát dob, ha nem hibátlan
  const s=b.toString('utf8'),m=ELEJE.exec(s);let jo=false;
  if(m)try{jo=crypto.verify(null,Buffer.from('{'+s.slice(m[0].length)),crypto.createPublicKey({key:Buffer.from(NYILVANOS,'base64'),format:'der',type:'spki'}),Buffer.from(m[1],'base64'))}catch{}
  if(!jo)throw Error(m?'Az internetes adatbázist valaki megváltoztatta, nem fogadom el.':'Az internetes adatbázis nincs aláírva, nem fogadom el.');
  return JSON.parse('{'+s.slice(m[0].length));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const f=process.argv[2];if(!f){console.error('Használat: node program/alairas.mjs <kulcsfájl>');process.exit(1)}
  if(!fs.existsSync(f))fs.writeFileSync(f,crypto.generateKeyPairSync('ed25519').privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'});
  console.log(nyilvanos(crypto.createPrivateKey(fs.readFileSync(f))));
}
