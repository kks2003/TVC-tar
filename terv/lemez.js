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
