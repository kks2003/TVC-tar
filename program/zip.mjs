import zlib from 'node:zlib';
export const crc32=b=>zlib.crc32(b);
const HATAR=2**28;   // ennél többre kibontott zip nem lehet jóhiszemű; e nélkül egy apró fájl megtöltené a memóriát
export function kicsomagol(b){   // zip -> [{nev, adat}]
  let marad=HATAR;const bont=r=>{try{return zlib.inflateRawSync(r,{maxOutputLength:marad})}catch(e){throw e.code==='ERR_BUFFER_TOO_LARGE'?Error('A zip kibontva túl nagy.'):e}};
  let i=b.length-22;while(i>=0&&b.readUInt32LE(i)!==0x06054b50)i--;if(i<0)throw Error('A letöltött fájl nem zip.');
  let o=b.readUInt32LE(i+16);const db=b.readUInt16LE(i+10),L=[];
  for(let n=0;n<db;n++){
    const mod=b.readUInt16LE(o+10),tomor=b.readUInt32LE(o+20),h=b.readUInt16LE(o+28),hely=b.readUInt32LE(o+42);
    const nev=new TextDecoder(b.readUInt16LE(o+8)&0x800?'utf-8':'iso-8859-2').decode(b.subarray(o+46,o+46+h));
    const a=hely+30+b.readUInt16LE(hely+26)+b.readUInt16LE(hely+28),r=b.subarray(a,a+tomor);
    if(!/[\\/]$/.test(nev)){const adat=mod?bont(r):r;if((marad-=adat.length)<=0)throw Error('A zip kibontva túl nagy.');L.push({nev,adat})}
    o+=46+h+b.readUInt16LE(o+30)+b.readUInt16LE(o+32);
  }
  return L;
}
// egyetlen fájl -> zip; a dátuma mindig ugyanaz, így azonos fájlból azonos zip lesz
export const becsomagol=(nev,b)=>csomag([{nev,adat:b}]);
export function csomag(L){   // [{nev, adat}] -> zip
  const elol=[],hatul=[];let hely=0;
  for(const {nev,adat} of L){const [a,b]=tetel(nev,adat,hely);elol.push(a);hatul.push(b);hely+=a.length}
  const kozep=Buffer.concat(hatul),veg=Buffer.alloc(22);
  veg.write('PK\x05\x06');veg.writeUInt16LE(L.length,8);veg.writeUInt16LE(L.length,10);veg.writeUInt32LE(kozep.length,12);veg.writeUInt32LE(hely,16);
  return Buffer.concat([...elol,kozep,veg]);
}
function tetel(nev,b,hely){
  const n=Buffer.from(nev,'utf8'),t=zlib.deflateRawSync(b,{level:9}),kicsi=t.length<b.length,adat=kicsi?t:b,f=Buffer.alloc(26);
  f.writeUInt16LE(20,0);f.writeUInt16LE(/[^ -~]/.test(nev)?0x800:0,2);f.writeUInt16LE(kicsi?8:0,4);f.writeUInt16LE(0x21,8);
  f.writeUInt32LE(crc32(b),10);f.writeUInt32LE(adat.length,14);f.writeUInt32LE(b.length,18);f.writeUInt16LE(n.length,22);
  const veg=Buffer.alloc(14);veg.writeUInt32LE(hely,10);
  return [Buffer.concat([Buffer.from('PK\x03\x04'),f,n,adat]),Buffer.concat([Buffer.from('PK\x01\x02\x14\x00','latin1'),f,veg,n])];
}
