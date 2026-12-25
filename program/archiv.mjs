// Zip és tar olvasása, írása a futtatási jogokkal és a szimbolikus linkekkel együtt: így Windowson is össze lehet rakni a linuxos és a macOS-es csomagot.
// Egy bejegyzés: {nev,mod,adat} vagy {nev,link}; a mappák nem kellenek bele
import fs from 'node:fs';
import zlib from 'node:zlib';
import {crc32} from './zip.mjs';

export function zipbol(fajl){
  const b=fs.readFileSync(fajl);let e=b.length-22;while(b.readUInt32LE(e)!==0x06054b50)e--;
  const L=[];let o=b.readUInt32LE(e+16);
  for(let n=b.readUInt16LE(e+10);n--;){
    const mod=b.readUInt16LE(o+40),m=b.readUInt16LE(o+10),cs=b.readUInt32LE(o+20),nh=b.readUInt16LE(o+28),h=b.readUInt32LE(o+42),nev=b.toString('utf8',o+46,o+46+nh);
    o+=46+nh+b.readUInt16LE(o+30)+b.readUInt16LE(o+32);
    if(nev.endsWith('/'))continue;
    const k=h+30+b.readUInt16LE(h+26)+b.readUInt16LE(h+28),r=b.subarray(k,k+cs),adat=m===8?zlib.inflateRawSync(r):Buffer.from(r);
    L.push((mod&0o170000)===0o120000?{nev,link:adat.toString()}:{nev,mod:mod&0o111?0o755:0o644,adat});
  }
  return L;
}
export function tarbol(fajl){
  const b=zlib.gunzipSync(fs.readFileSync(fajl)),L=[],s=(o,n)=>b.toString('utf8',o,o+n).replace(/\0.*$/s,'');let hosszu='';
  for(let o=0;o<b.length&&b[o];){
    const t=String.fromCharCode(b[o+156]),meret=parseInt(s(o+124,12),8)||0,elo=s(o+257,5)==='ustar'&&s(o+345,155),nev=hosszu||(elo?elo+'/':'')+s(o,100),adat=b.subarray(o+512,o+512+meret);
    hosszu='';o+=512+Math.ceil(meret/512)*512;
    if(t==='L')hosszu=adat.toString().replace(/\0.*$/s,'');
    else if(t==='0'||t==='\0')L.push({nev,mod:parseInt(s(o-512-Math.ceil(meret/512)*512+100,8),8)&0o111?0o755:0o644,adat});
    else if(t!=='5'&&t!=='g')throw Error(`Ismeretlen tar-bejegyzés: ${t} ${nev}`);
  }
  return L;
}
const TOMOR=/\.(zip|png|gif|jpe?g|gz|asar|pdf)$/i;   // ezeket nincs értelme tovább tömöríteni
export function zipbe(fajl,L){
  const f=fs.openSync(fajl,'w'),kp=[];let o=0;const ir=b=>{fs.writeSync(f,b);o+=b.length};
  for(const x of L){
    const a=x.link!=null?Buffer.from(x.link):x.adat,t=x.link==null&&!TOMOR.test(x.nev)?zlib.deflateRawSync(a):null,m=t&&t.length<a.length?8:0,r=m?t:a,nev=Buffer.from(x.nev),h=Buffer.alloc(30),k=Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50);k.writeUInt32LE(0x02014b50);k.writeUInt16LE(3<<8|20,4);
    for(const [b,d] of [[h,4],[k,6]]){b.writeUInt16LE(20,d);b.writeUInt16LE(0x800,d+2);b.writeUInt16LE(m,d+4);b.writeUInt16LE(0,d+6);b.writeUInt16LE((2026-1980)<<9|1<<5|1,d+8);b.writeUInt32LE(crc32(a)>>>0,d+10);b.writeUInt32LE(r.length,d+14);b.writeUInt32LE(a.length,d+18);b.writeUInt16LE(nev.length,d+22)}
    k.writeUInt32LE((x.link!=null?0o120755:0o100000|x.mod)*65536,38);k.writeUInt32LE(o,42);kp.push(k,nev);
    ir(h);ir(nev);ir(r);
  }
  const c=o;for(const b of kp)ir(b);
  const e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(L.length,8);e.writeUInt16LE(L.length,10);e.writeUInt32LE(o-c,12);e.writeUInt32LE(c,16);ir(e);fs.closeSync(f);
  if(o>=2**32||L.length>65535)throw Error('Túl nagy zip.');
}
export function tarba(L,ido=1767225600){
  const ki=[],kesz=new Set;
  const fej=(nev,t,mod,meret,link='')=>{
    const h=Buffer.alloc(512),o=(v,p,n)=>h.write(v.toString(8).padStart(n-1,'0'),p,n-1);
    Buffer.from(nev).copy(h,0,0,99);o(mod,100,8);o(0,108,8);o(0,116,8);o(meret,124,12);o(ido,136,12);h.fill(32,148,156);h.write(t,156);h.write(link,157,100);h.write('ustar\0'+'00',257);h.write('root',265);h.write('root',297);
    h.write(h.reduce((a,b)=>a+b,0).toString(8).padStart(6,'0')+'\0 ',148);return h};
  const tolt=b=>{ki.push(b);if(b.length%512)ki.push(Buffer.alloc(512-b.length%512))};
  const be=(nev,t,mod,adat,link)=>{
    // 100 bájtnál hosszabb név: GNU-féle külön bejegyzésben (a pax fejlécet a dpkg nem ismeri)
    if(Buffer.byteLength(nev)>99){const b=Buffer.from(nev+'\0');ki.push(fej('././@LongLink','L',0o644,b.length));tolt(b)}
    ki.push(fej(nev,t,mod,adat?adat.length:0,link));if(adat)tolt(adat)};
  for(const x of L){
    const r=x.nev.split('/');for(let i=r[0]==='.'?2:1;i<r.length;i++){const m=r.slice(0,i).join('/')+'/';if(!kesz.has(m)){kesz.add(m);be(m,'5',0o755)}}
    if(x.link!=null)be(x.nev,'2',0o777,null,x.link);else be(x.nev,'0',x.mod,x.adat);
  }
  ki.push(Buffer.alloc(1024));return Buffer.concat(ki);
}
