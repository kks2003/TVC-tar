// Egy macOS-es .app helyi („ad hoc”) aláírása. Fizetős fejlesztői fiók nélkül ennyi lehetséges, de az Apple Silicon gépeken ez kötelező.
// A gépi kódot az rcodesign írja alá (https://github.com/indygreg/apple-platform-rs); az aláírt fájlok jegyzékét (CodeResources) mi készítjük,
// mert az rcodesign az Electron segédprogramjait nem ismeri fel, és kibontani is csak szimbolikus linkekkel lehetne.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const SZABALY=`	<key>rules</key>
	<dict>
		<key>^Resources/</key><true/>
		<key>^Resources/.*\\.lproj/</key><dict><key>optional</key><true/><key>weight</key><real>1000</real></dict>
		<key>^Resources/.*\\.lproj/locversion.plist$</key><dict><key>omit</key><true/><key>weight</key><real>1100</real></dict>
		<key>^Resources/Base\\.lproj/</key><dict><key>weight</key><real>1010</real></dict>
		<key>^version.plist$</key><true/>
	</dict>
	<key>rules2</key>
	<dict>
		<key>.*\\.dSYM($|/)</key><dict><key>weight</key><real>11</real></dict>
		<key>^(.*/)?\\.DS_Store$</key><dict><key>omit</key><true/><key>weight</key><real>2000</real></dict>
		<key>^(Frameworks|SharedFrameworks|PlugIns|Plug-ins|XPCServices|Helpers|MacOS|Library/(Automator|Spotlight|LoginItems))/</key><dict><key>nested</key><true/><key>weight</key><real>10</real></dict>
		<key>^.*</key><true/>
		<key>^Info\\.plist$</key><dict><key>omit</key><true/><key>weight</key><real>20</real></dict>
		<key>^PkgInfo$</key><dict><key>omit</key><true/><key>weight</key><real>20</real></dict>
		<key>^Resources/</key><dict><key>weight</key><real>20</real></dict>
		<key>^Resources/.*\\.lproj/</key><dict><key>optional</key><true/><key>weight</key><real>1000</real></dict>
		<key>^Resources/.*\\.lproj/locversion.plist$</key><dict><key>omit</key><true/><key>weight</key><real>1100</real></dict>
		<key>^Resources/Base\\.lproj/</key><dict><key>weight</key><real>1010</real></dict>
		<key>^[^/]+$</key><dict><key>nested</key><true/><key>weight</key><real>10</real></dict>
		<key>^embedded\\.provisionprofile$</key><dict><key>weight</key><real>20</real></dict>
		<key>^version\\.plist$</key><dict><key>weight</key><real>20</real></dict>
	</dict>
`;
const hash=(a,b)=>createHash(a).update(b).digest('base64'),x=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const machO=b=>b.length>32&&b.readUInt32LE(0)===0xfeedfacf;
const kulcs=(p,k)=>new RegExp(`<key>${k}</key>\\s*<string>([^<]*)</string>`).exec(p)?.[1];
// az aláírás azonosítója (cdhash): a CodeDirectory SHA-256-ának első 20 bájtja
function cdhash(b){
  let o=32;for(let n=b.readUInt32LE(16);n--;o+=b.readUInt32LE(o+4))if(b.readUInt32LE(o)===0x1d){
    const s=b.readUInt32LE(o+8);let jo;
    for(let i=0;i<b.readUInt32BE(s+8);i++){const t=b.readUInt32BE(s+12+i*8),c=s+b.readUInt32BE(s+16+i*8);if((t===0||t>>>4===0x100)&&b[c+37]===2)jo=createHash('sha256').update(b.subarray(c,c+b.readUInt32BE(c+4))).digest().subarray(0,20)}
    if(jo)return jo;
  }
  throw Error('Nincs aláírás.');
}
// L: az .app bejegyzései (l. archiv.mjs), helyben cseréli az aláírt fájlokat; app: „TVC-tar.app”
export function alair(L,app,rcodesign){
  const T=fs.mkdtempSync(path.join(os.tmpdir(),'alairas-')),M=new Map(L.map(e=>[e.nev,e]));
  const ir=(e,azon,plist,jegyzek)=>{
    const be=path.join(T,'be'),ki=path.join(T,'ki'),a=['sign','--binary-identifier',azon];fs.writeFileSync(be,e.adat);fs.rmSync(ki,{force:true});
    if(plist){fs.writeFileSync(path.join(T,'p'),plist);a.push('--info-plist-file',path.join(T,'p'))}
    if(jegyzek){fs.writeFileSync(path.join(T,'j'),jegyzek);a.push('--code-resources-file',path.join(T,'j'))}
    execFileSync(rcodesign,[...a,be,ki],{stdio:['ignore','ignore','pipe']});e.adat=fs.readFileSync(ki);
  };
  // gy: a csomag gyökere (…/Contents vagy …/Versions/A), plistnev: az Info.plist helye benne
  function csomag(gy,plistnev,beagyazott){
    const plist=M.get(gy+plistnev).adat,p=plist.toString(),nev=kulcs(p,'CFBundleExecutable'),fo=M.get(gy+(plistnev==='Info.plist'?'MacOS/':'')+nev);
    if(!fo)throw Error('Nincs meg a csomag programja: '+gy+nev);
    const F=[],F2=[],alatt=[...beagyazott.keys()];
    const lapok=[...M.values()].filter(e=>e.nev.startsWith(gy)&&e!==fo&&!e.nev.startsWith(gy+'_CodeSignature/')).sort((a,b)=>a.nev<b.nev?-1:1);
    for(const e of lapok)if(!e.link&&machO(e.adat)&&!alatt.some(b=>e.nev.startsWith(b)))ir(e,path.posix.basename(e.nev).replace(/\.dylib$/,''));
    const cd=h=>`<dict><key>cdhash</key><data>${h.toString('base64')}</data><key>requirement</key><string>cdhash H"${h.toString('hex')}"</string></dict>`;
    for(const [b,h] of beagyazott)F2.push([b.slice(gy.length,-1),cd(h)]);
    for(const e of lapok){
      const r=e.nev.slice(gy.length),l=/^Resources\/(?!Base\.lproj).*\.lproj\//.test(r),opt=l?'<key>optional</key><true/>':'';
      if(alatt.some(b=>e.nev.startsWith(b))||r==='Info.plist'||r==='PkgInfo')continue;
      if(e.link!=null){F2.push([r,`<dict><key>symlink</key><string>${x(e.link)}</string></dict>`]);continue}
      if(r.startsWith('Resources/')){const h=`<data>${hash('sha1',e.adat)}</data>`;F.push([r,l?`<dict><key>hash</key>${h}${opt}</dict>`:h])}
      F2.push([r,/^(Frameworks|Helpers|MacOS)\//.test(r)&&machO(e.adat)?cd(cdhash(e.adat)):`<dict><key>hash2</key><data>${hash('sha256',e.adat)}</data>${opt}</dict>`]);
    }
    const lista=A=>'<dict>\n'+A.sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>`		<key>${x(k)}</key>${v}\n`).join('')+'	</dict>\n';
    const jegyzek=`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>files</key>
	${lista(F)}	<key>files2</key>
	${lista(F2)}${SZABALY}</dict>
</plist>
`;
    ir(fo,kulcs(p,'CFBundleIdentifier'),plist,jegyzek);
    const cs={nev:gy+'_CodeSignature/CodeResources',mod:0o644,adat:Buffer.from(jegyzek)};M.set(cs.nev,cs);L.push(cs);
    return cdhash(fo.adat);
  }
  try{
    const C=app+'/Contents/',B=new Map;
    for(const f of new Set(L.map(e=>e.nev).filter(n=>n.startsWith(C+'Frameworks/')).map(n=>n.split('/').slice(0,4).join('/')+'/')))
      B.set(f,f.endsWith('.framework/')?csomag(f+'Versions/A/','Resources/Info.plist',new Map):csomag(f+'Contents/','Info.plist',new Map));
    csomag(C,'Info.plist',B);
  }finally{fs.rmSync(T,{recursive:true,force:true})}
}
