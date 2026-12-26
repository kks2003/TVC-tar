// Lemezkép fájljai: VT-DOS (FAT12, alkönyvtárakkal) és UPM (CP/M 2.2). null, ha egyik sem.
// Az UPM 128 bájtra kerekíti a fájlhosszt; a .CAS fejléce tudja a valódit, így a fájl ugyanaz lesz, mint lemez nélkül.
function lemezFajlok(b){
  const w=o=>b[o]|b[o+1]<<8,ki=[],nev=o=>{const s=(k,n)=>String.fromCharCode(...b.subarray(o+k,o+k+n).map(c=>c&127)).trim(),e=s(8,3);return s(0,8)+(e?'.'+e:'')};
  const ossze=(r,h)=>{const d=new Uint8Array(h);let p=0;for(const x of r){if(p>=h)break;d.set(x.subarray(0,h-p),p);p+=x.length}return d};
  if(b.length>=184320&&b[11]===0&&b[12]===2&&b[13]&&b[21]>=0xF0){
    const fat=w(14)*512,gyok=fat+b[16]*w(22)*512,db=w(17),adat=gyok+db*32,kl=b[13]*512,vege=Math.floor((b.length-adat)/kl)+2;
    const kov=n=>{const x=w(fat+(n*3>>1));return n&1?x>>4:x&0xFFF};
    const lanc=n=>{const r=[];while(n>=2&&n<vege&&r.length<vege){r.push(b.subarray(adat+(n-2)*kl,adat+(n-1)*kl));n=kov(n)}return r};
    const mappa=(hely,ut,m)=>{for(const o of hely){if(!b[o])return;if(b[o]===0xE5||b[o]===0x2E||b[o+11]&8)continue;const n=ut+nev(o),l=lanc(w(o+26));
      if(b[o+11]&16){if(m<8)mappa(l.flatMap(x=>Array.from({length:kl/32},(_,i)=>x.byteOffset-b.byteOffset+i*32)),n+'\\',m+1)}
      else ki.push({nev:n,adat:ossze(l,Math.min(w(o+28)|w(o+30)<<16,l.length*kl))})}};
    mappa(Array.from({length:db},(_,i)=>gyok+i*32),'',0);return ki;
  }
  const D=18432,E=[];if(b.length<D+4096)return null;
  for(let o=D;o<D+(b.length<200000?2048:4096);o+=32){if(b[o]===0xE5)continue;if(b[o]>15)return null;for(let i=1;i<12;i++)if((b[o+i]&127)<32)return null;E.push(o)}
  const F=new Map;for(const o of E){const k=b[o]+':'+nev(o+1);F.has(k)?F.get(k).push(o):F.set(k,[o])}
  for(const L of F.values()){
    L.sort((x,y)=>b[x+12]+32*b[x+14]-b[y+12]-32*b[y+14]);const r=[];
    L.forEach((o,i)=>{let h=(i<L.length-1?128:b[o+15])*128;for(let k=16;k<32&&h>0;k+=2){const t=D+w(o+k)*2048;r.push(b.subarray(t,t+Math.min(2048,h)));h-=2048}});
    let d=ossze(r,r.reduce((s,x)=>s+x.length,0));const n=nev(L[0]+1),h=(d[2]|d[3]<<8)*128+(d[4]|d[5]<<8);
    if(/\.CAS$/.test(n)&&d[0]===0x11&&h>128&&h<=d.length)d=d.subarray(0,h);
    ki.push({nev:n,adat:d});
  }
  return ki.length?ki:null;
}
// Fájl írása VT-DOS-lemez (FAT12) gyökerébe; új lemezképet ad vissza, vagy nullt, ha nem fér rá.
function lemezreIr(regi,nev,adat){
  const b=Uint8Array.from(regi),w=o=>b[o]|b[o+1]<<8,fat=w(14)*512,fh=w(22)*512,gyok=fat+b[16]*fh,db=w(17),eleje=gyok+db*32,kl=b[13]*512;
  const vege=Math.min(Math.floor((Math.min(b.length,w(19)*512||b.length)-eleje)/kl)+2,Math.floor(fh*2/3));
  const olvas=n=>{const x=w(fat+(n*3>>1));return n&1?x>>4:x&0xFFF};
  const ir=(n,x)=>{for(let i=0;i<b[16];i++){const o=fat+i*fh+(n*3>>1);if(n&1){b[o]=b[o]&15|(x&15)<<4;b[o+1]=x>>4}else{b[o]=x&255;b[o+1]=b[o+1]&0xF0|x>>8}}};
  let h=-1;for(let i=0;i<db&&h<0;i++)if(!b[gyok+i*32]||b[gyok+i*32]===0xE5)h=gyok+i*32;
  const L=[];for(let n=2;n<vege&&L.length*kl<adat.length;n++)if(!olvas(n))L.push(n);
  if(h<0||L.length*kl<adat.length||!L.length)return null;
  if(!b[h]&&h+32<eleje)b[h+32]=0;   // a katalógus vége eggyel odébb kerül
  L.forEach((n,i)=>{ir(n,L[i+1]||0xFFF);b.set(adat.subarray(i*kl,(i+1)*kl),eleje+(n-2)*kl)});
  const [a,k='']=nev.toUpperCase().split('.');b.fill(0,h,h+32);
  [...a.padEnd(8).slice(0,8)+k.padEnd(3).slice(0,3)].forEach((c,i)=>b[h+i]=c.charCodeAt(0));
  b[h+11]=32;b[h+24]=0x21;b[h+26]=L[0]&255;b[h+27]=L[0]>>8;for(let i=0;i<4;i++)b[h+28+i]=adat.length>>>8*i&255;
  return b;
}
