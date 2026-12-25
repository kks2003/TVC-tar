import zlib from 'node:zlib';
export const crc32=b=>zlib.crc32(b);
export function kicsomagol(b){   // zip -> [{nev, adat}]
  let i=b.length-22;while(i>=0&&b.readUInt32LE(i)!==0x06054b50)i--;if(i<0)throw Error('A letöltött fájl nem zip.');
  let o=b.readUInt32LE(i+16);const db=b.readUInt16LE(i+10),L=[];
  for(let n=0;n<db;n++){
    const mod=b.readUInt16LE(o+10),tomor=b.readUInt32LE(o+20),h=b.readUInt16LE(o+28),hely=b.readUInt32LE(o+42);
    const nev=new TextDecoder(b.readUInt16LE(o+8)&0x800?'utf-8':'iso-8859-2').decode(b.subarray(o+46,o+46+h));
    const a=hely+30+b.readUInt16LE(hely+26)+b.readUInt16LE(hely+28),r=b.subarray(a,a+tomor);
    if(!/[\\/]$/.test(nev))L.push({nev,adat:mod?zlib.inflateRawSync(r):r});
    o+=46+h+b.readUInt16LE(o+30)+b.readUInt16LE(o+32);
  }
  return L;
}
