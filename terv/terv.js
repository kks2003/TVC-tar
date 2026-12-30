{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const v=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=PROGRAMOK.map(p=>({...p,v:p.v.map(([n,zip,f,meret,crc,gep,kell=[],jobb=[],m={}])=>({n,zip,f,meret,crc,gep,kell,jobb,...m,t:(/\.(dsk|img)$/i.test(f)&&(LEMEZEK[zip+'|'+f]||LEMEZEK[zip])||'').split(' ').filter(Boolean).map(s=>{const [nev,m,c]=s.split(':');return {nev,meret:+m,crc:c}})}))}));
const JELEK=['64k','64k+','256k++','VT-DOS','UPM','GameCard','Multichip','2dfx'];
const NEVEK={'64k':'Alap 64k','Multichip':'Multichip hangkártya'};
const van=(p,j)=>p.v.some(x=>x.gep===j&&(j!=='64k'||!x.kell.length)||x.kell.includes(j)||x.jobb.includes(j));
const EVEK=[['1980-as évek',1980,1989],['1990-es évek',1990,1999],['2000-es évek',2000,2009],['2010-es évek',2010,2019],['2020-as évek',2020,2029],['Ismeretlen',0,0]];
const A={kesz:'',gep:'',mufaj:'',ev:-1,q:'',rend:'c',le:false,lista:false,id:'lemmings',val:0,kep:0,emu:'web'};
const P0=id=>P.find(p=>p.id===id);
const keszitok=p=>p.k.split('; ');   // több készítő: pontosvesszővel
const meret=b=>b<1048576?(b/1024).toFixed(1).replace('.',',')+' KB':(b/1048576).toFixed(1).replace('.',',')+' MB';
const kepcim=n=>'kepek/'+encodeURIComponent(/\.(gif|png|jpe?g|webp)$/i.test(n)?n:n+'.gif'),evki=p=>p.e||'ismeretlen év';
const kep=(n,o='',cim='')=>n?`<img class="kep ${o}" src="${kepcim(n)}" loading="lazy" alt="${v(cim)}">`:`<span class="kep nincs ${o}">Még nincs kép</span>`;

// --- fájltípusok ikonja
const kit=x=>x.f.split('.').pop().toLowerCase();
const FAJTA={dsk:['Lemezkép (DSK)','<path d="M3 3h13l5 5v13H3z"/><path d="M7 3v6h8V3M7 21v-7h10v7"/>'],
 cas:['Programfájl (CAS)','<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="11" r="2"/><path d="M7 19l1.500-3h7l1.500 3"/>'],
 wav:['Kazettafelvétel (WAV)','<path d="M3 10v4M7 6v12M11 3v18M15 7v10M19 10v4"/>'],
 crt:['Cartridge (CRT)','<path d="M4 3h16v13h-3v5H7v-5H4z"/><path d="M8 7h8v4H8zM10 17v4M14 17v4"/>'],
 bin:['Kártya ROM-ja (BIN)','<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M6 7H3M6 12H3M6 17H3M21 7h-3M21 12h-3M21 17h-3"/>']};
FAJTA.img=FAJTA.dsk;
const ikon=k=>{if(!k)return '';const [n,d]=FAJTA[k]||[k.toUpperCase()+' fájl','<path d="M5 3h9l5 5v13H5z"/>'];return `<svg class="ikon" viewBox="0 0 24 24" role="img" aria-label="${n}"><title>${n}</title>${d}</svg>`};
const fajtak=p=>[...new Set(p.v.map(kit))].sort((a,b)=>Object.keys(FAJTA).indexOf(a)-Object.keys(FAJTA).indexOf(b));
const ikonok=p=>`<span class="ikonok">${fajtak(p).map(ikon).join('')}</span>`;

// --- cimkék: teli = kell hozzá, szaggatott = kihasználja, ha van
const cimkek=x=>`<span class="cimkek">${x.gep==='64k+'?'<span class="cimke kell">64k+</span>':''}${x.kell.map(k=>`<span class="cimke kell">${k}</span>`).join('')}${x.jobb.map(k=>`<span class="cimke jobb" title="Nem kötelező, de kihasználja">${k}</span>`).join('')}</span>`;
const osszes=p=>{const kell=new Set,jobb=new Set;p.v.forEach(x=>{if(x.gep==='64k+')kell.add('64k+');x.kell.forEach(k=>kell.add(k));x.jobb.forEach(k=>jobb.add(k))});
  const alap=p.v.some(x=>x.gep==='64k'&&!x.kell.length);
  return `<span class="cimkek">${alap?'<span class="cimke">64k</span>':''}${[...kell].map(k=>`<span class="cimke kell">${k}</span>`).join('')}${[...jobb].filter(k=>!kell.has(k)).map(k=>`<span class="cimke jobb">${k}</span>`).join('')}</span>`};

// --- szűrés
// a CRC teljes egyezéssel, öt jegytől az elejével is megtalálható; a közepe nem számít, különben egy évszám is CRC-kre találna
const crcre=p=>(p.crck??=p.v.flatMap(x=>(x.t.length?x.t:[x]).map(y=>String(y.crc||'').replace('$','').toLowerCase())).filter(Boolean)).some(c=>c===A.q||A.q.length>4&&c.startsWith(A.q.replace('$','')));
const illik=(p,ki)=>(ki==='gep'||!A.gep||van(p,A.gep))&&(ki==='mufaj'||!A.mufaj||p.m===A.mufaj||p.m.startsWith(A.mufaj+'/'))
  &&(ki==='kesz'||!A.kesz||keszitok(p).includes(A.kesz))&&(ki==='ev'||A.ev<0||p.e>=EVEK[A.ev][1]&&p.e<=EVEK[A.ev][2])
  &&(!A.q||(p.szoveg??=[p.c,p.k,p.e||'',p.l,...p.x?['melléklet',...p.x.flat()]:[],...p.v.flatMap(x=>[x.n,x.zip,x.f||'nincs fájl',...x.t.length?x.t.map(y=>y.nev):[]])].join(' ').toLocaleLowerCase('hu')).includes(A.q)||crcre(p));
const gomb=(mit,ert,nev,db,o='')=>`<button data-${mit}="${v(ert)}" class="${o}" aria-pressed="${A[mit]===ert}"><span>${v(nev)}</span><b>${db}</b></button>`;
function szurok(){
  const db=(ki,f)=>P.filter(p=>illik(p,ki)&&f(p)).length;
  $('#gepek').innerHTML=gomb('gep','','Mind',db('gep',()=>1))+JELEK.map(j=>gomb('gep',j,NEVEK[j]||j,db('gep',p=>van(p,j)))).join('');
  const fa=new Map;P.forEach(p=>{const r=p.m.split('/');for(let i=1;i<=r.length;i++)fa.set(r.slice(0,i).join('/'),i)});
  const kulcs=[...fa.keys()].sort((a,b)=>a.localeCompare(b,'hu'));
  $('#mufajok').innerHTML=gomb('mufaj','','Minden műfaj',db('mufaj',()=>1))+kulcs.filter(k=>fa.get(k)===1||A.mufaj.split('/')[0]===k.split('/')[0]&&(fa.get(k)===2||A.mufaj.startsWith(k.split('/').slice(0,2).join('/'))))
    .map(k=>gomb('mufaj',k,k.split('/').pop(),db('mufaj',p=>p.m===k||p.m.startsWith(k+'/')),fa.get(k)>1?'al':'')).join('');
  $('#evek').innerHTML=EVEK.map((x,i)=>gomb('ev',i,x[0],db('ev',p=>p.e>=x[1]&&p.e<=x[2]))).join('');
}
// --- rendezés: a lista fejlécére kattintva is; ugyanarra újra kattintva megfordul
const gepszam=p=>JELEK.reduce((s,j,i)=>s+(van(p,j)?2**i:0),0);
const HASONLIT={c:(a,b)=>a.c.localeCompare(b.c,'hu'),k:(a,b)=>a.k.localeCompare(b.k,'hu'),e:(a,b)=>!a.e-!b.e&&(A.le?-1:1)*(!a.e-!b.e)||a.e-b.e,m:(a,b)=>a.m.split('/').pop().localeCompare(b.m.split('/').pop(),'hu'),g:(a,b)=>gepszam(a)-gepszam(b),f:(a,b)=>fajtak(a).join().localeCompare(fajtak(b).join())};
const sorrend=(a,b)=>(A.le?-1:1)*HASONLIT[A.rend](a,b)||HASONLIT.c(a,b);
const fej=(k,nev,o='')=>`<th class="${o}" aria-sort="${A.rend!==k?'none':A.le?'descending':'ascending'}"><button data-rend="${k}">${nev}<i aria-hidden="true">${A.rend!==k?'':A.le?'▼':'▲'}</i></button></th>`;
function programok(){
  const L=P.filter(p=>illik(p)).sort(sorrend);
  $('#talalat').textContent=L.length?`${L.length} program, ${L.reduce((s,p)=>s+p.v.length,0)} változat`:'Nincs találat. Törölj egy szűrőt vagy a keresést.';
  $('#programok').innerHTML=A.lista?`<table class="lista"><thead><tr>${fej('c','Cím')}${fej('k','Készítő','rejt')}${fej('e','Év')}${fej('m','Műfaj','rejt')}${fej('f','Fájl')}${fej('g','Gép')}</tr></thead><tbody>${L.map(p=>`<tr data-id="${p.id}" aria-selected="${p.id===A.id}"><td><button>${v(p.c)}</button></td><td class="rejt">${v(p.k)}</td><td>${p.e||''}</td><td class="rejt">${v(p.m.split('/').pop())}</td><td>${ikonok(p)}</td><td>${osszes(p)}</td></tr>`).join('')}</tbody></table>`
   :`<div class="racs">${L.map(p=>`<button class="kartya" data-id="${p.id}" aria-pressed="${p.id===A.id}">${kep(p.p[0])}<strong>${v(p.c)}</strong><small>${evki(p)}, ${v(p.k)}</small><span class="also">${osszes(p)}${ikonok(p)}</span></button>`).join('')}</div>`;
}

// --- emulátorok: ki mit tud, és hogyan indul
const EMU={
 win:{n:'WinTVC',nem:['256k++','2dfx']},
 free:{n:'freeTVC',nem:[]},
 web:{n:'Ep128web',nem:[]}};
const HELYBEN=location.protocol==='tvctar:';   // az asztali programban
const CSAKWIN=HELYBEN&&!/Windows/.test(navigator.userAgent);   // Linuxon és macOS-en nincs WinTVC
const tudja=(e,x)=>!!x.f&&!(e==='win'&&CSAKWIN)&&!NEMNYIT[e](x)&&!x.kell.some(k=>EMU[e].nem.includes(k));
// a választható bővítők közül az adott emulátorban indulók; alapból mind bent van
const KI=new Set;
let TELJES=HELYBEN&&localStorage.getItem('tvctar.teljes')==='1';   // az emulátorok teljes képernyőn induljanak
const KILEP={win:'Alt+Enter',free:'F11',web:'F10 vagy Esc'};
const be=(p,x,j)=>!KI.has(p.id+'|'+x.n+'|'+j);
const kartyak=(e,p,x)=>[...x.kell,...x.jobb.filter(j=>!EMU[e].nem.includes(j)&&be(p,x,j))];
// hely: 0 = lemezkártya vagy FILE:, 1 = Multichip (a Jukebox csak itt fogadja el), 2 = GameCard, 3 = 256k++
const weblink=(p,x)=>webcim(p,x,kartyak('web',p,x));
function webcim(p,x,K){
  const lemez=kit(x)==='dsk',upm=K.includes('UPM');
  const s=[upm?6:lemez||K.includes('VT-DOS')?1:2,K.includes('Multichip')?4:0,K.includes('GameCard')?3:0,K.includes('256k++')?5:0];
  // a tvc.homeserver.hu fájljait is címmel adjuk át: így pontosan a megadott gép és kártyák maradnak
  const hol=p.hol||(p.helyi?'../fajlok/'+x.zip:HELYBEN?'../jatekok/'+encodeURIComponent(x.zip):'https://tvc.homeserver.hu/dl.php?file='+encodeURIComponent(x.zip));
  const mit=kit(x)==='bin'?'':`&url=${encodeURIComponent(hol)}&n=${encodeURIComponent(x.zip)}`+(kit(x)==='cas'?'&start='+encodeURIComponent(x.f):'');
  return (HELYBEN?'tvctar://app/emu/'+(TELJES?'?teljes':''):'https://kks2003.github.io/Ep128web/')+`#m=${x.upmc?'tvc64p-12-upm':p.hol&&x.dos?'tvc64p-22-vtdoscart':x.gep==='64k+'?'tvc64p-22':'tvc64-12'}&s=${s}&fx=${K.includes('2dfx')?1:0}`+mit;
}
function parancs(e,p,x){
  if(e==='web')return decodeURIComponent(decodeURIComponent(weblink(p,x))).replace(/^[^#]*/,'');
  const id=s=>!s||/\s/.test(s)?`"${s}"`:s;
  return (e==='win'?'WinTVCx64.exe ':'freetvc ')+emuParancs(e,x,kartyak(e,p,x),x.f).map(id).join(' ');
}
const teendo=(p,x)=>!x.f?'Ehhez a programhoz nincs fájl a gyűjteményben.':CSAKWIN&&(x.nagy||kit(x)==='ttp')?'Ezt csak a WinTVC tudja betölteni, az pedig csak Windowson fut.':x.nagy?'Akkora program, hogy csak a WinTVC tudja betölteni.':x.dos?'A lemez VT-DOS alatt fut. Ha a program nem indul el magától, a nevét kell beírni a parancssorba.':A.emu!=='web'?'':x.nev?`A lemez másik programja indulna magától. Ezt így lehet betölteni: LOAD "${x.nev}", utána RUN.`:p.helyi&&!HELYBEN?'Ez a program nincs feltöltve a netre. Az asztali TVC-tár programból indítható.'
  :x.kell.includes('UPM')?'Az emulátor felsorolja a lemez programjait, ott válaszd ki, melyik induljon.'
  :kit(x)==='dsk'&&!HELYBEN?'Hogy lemezről magától induljon, az emulátor Gép menüjében a TVC lemez ráhúzásakor beállítás legyen LOAD "*".'
  :kit(x)==='bin'?'A kártya játékmenüjéhez kapcsold be az emulátor Bővítők lapján a GameCard valódi ROM-ját.':'';
// Igazi TVC-n ennyi bájtnyi programot tud a LOAD betölteni: a 64 KB-ból lejön a 16 KB ROM, a rendszer 6639 bájtja és a BASIC 2 bájtja,
// a 2.2-es BASIC-nél (64k+) még 100 a funkcióbillentyűké. A CAS 144 bájtos fejléce nem kerül a memóriába.
const FER={'64k':42511,'64k+':42411};
function tulnagy(f,meret,gep='64k'){const n=meret-0x90;if(!/\.cas$/i.test(f||'')||n<=FER['64k+'])return '';
  const sz=x=>x.toLocaleString('hu'),h=n>FER['64k']&&gep!=='64k+'?'64k':'64k+';
  return h==='64k'||gep==='64k+'?`Igazi TVC-n nem fér el: ${sz(n)} bájt, legfeljebb ${sz(FER[h])} lehet.`:`Igazi TVC-n csak 1.2-es BASIC-kel fér el, 2.2-essel nem: ${sz(n)} bájt, ott legfeljebb ${sz(FER[h])} lehet.`}
const tulnagyki=(...a)=>{const t=tulnagy(...a);return t?`<p class="tulnagy">${t}</p>`:''};
// TVC CRC csak CAS-fájlnak van; a többit a $-ral kezdődő CRC-32 azonosítja
const crcKi=c=>c[0]==='$'?`<span class="nemcas">nem CAS, CRC-32: <code>${v(c.slice(1))}</code></span>`:`<code>${v(c)}</code>`;
const lemeztabla=(L,o='')=>`<div class="lemez"><table><thead><tr><th>Fájl</th><th>Méret</th><th>TVC CRC</th>${o?'<th></th>':''}</tr></thead><tbody>${L.map(f=>`<tr><td>${v(f.nev)}</td><td class="szam">${f.meret.toLocaleString('hu')} B</td><td>${crcKi(f.crc)}</td>${o?`<td>${o(f)}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
// --- jobb oldal: kép, leírás, videó
function kepresz(){const p=P0(A.id);
  $('#kepresz').innerHTML=`${p.p.length?`<button class="nagyit" data-nagy="${A.kep}" aria-label="Kép nagyítása">${kep(p.p[A.kep],'nagy',p.c+' képernyőképe')}<span>Nagyítás</span></button>`:kep('','nagy')}
  ${p.p.length>1?`<div class="kicsik">${p.p.map((n,i)=>`<button data-kep="${i}" aria-pressed="${i===A.kep}" aria-label="${i+1}. kép"><img src="${kepcim(n)}" alt=""></button>`).join('')}</div>`:''}`}
// A videó a böngészőben nyílik meg: a YouTube csak bejelentkezve játszik le, beágyazva ezért nem menne.
const videoid=u=>(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/.exec(u||'')||[])[1];
function video(p){const id=videoid(p.y);return p.y?`<a class="film" target="_blank" rel="noopener" href="${v(p.y)}">${id?`<img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="">`:''}<span>Videó a böngészőben</span></a>`:''}
// mellékletek (kazettaborító, leírás…): a képek a nagyítóban, a többi a gép saját programjában nyílik meg
const KEPMELL=/\.(jpe?g|png|gif)$/i,kepmell=p=>HELYBEN?(p.x||[]).filter(m=>Array.isArray(m)&&!/^https?:/.test(m[1])&&KEPMELL.test(m[1])):[];
const mellcim=m=>'mellekletek/'+encodeURIComponent(m[1]);
// a zipben lévő leírások a változatok dok mezőjében; ugyanaz a fájl több változatban csak egyszer
const dokok=p=>HELYBEN?p.v.flatMap((x,val)=>(x.dok||[]).map((d,i)=>({nev:d[0],ut:d[1],zip:x.zip,val,i}))).filter((d,n,L)=>L.findIndex(e=>e.zip===d.zip&&e.ut===d.ut)===n):[];
function mellekletek(p){const x=p.x||[],DK=dokok(p);if(!x.length&&!DK.length)return '';const K=kepmell(p);
  return `<section class="mellekletek"><h2>Mellékletek (${x.length+DK.length})</h2>${K.length?`<div class="borito">${K.map((m,i)=>`<button class="nagyit" data-nagy="${p.p.length+i}"><img loading="lazy" src="${mellcim(m)}" alt=""><span>${v(m[0])}</span></button>`).join('')}</div>`:''}
  ${DK.map(d=>`<p><button class="mell" data-mell="${d.i}" data-val="${d.val}">${v(d.nev)} (${v(d.ut.split('.').pop().toUpperCase())})</button></p>`).join('')}${x.map((m,i)=>K.includes(m)?'':`<p>${!Array.isArray(m)?v(m):/^https?:/.test(m[1])?`<a target="_blank" rel="noopener" href="${v(m[1])}">${v(m[0])}</a>`:`<button class="mell" data-mell="${i}">${v(m[0])} (${m[1].split('.').pop().toUpperCase()})</button>`}</p>`).join('')}</section>`}
function adatlap(){const p=P0(A.id);
  $('#adatlap').innerHTML=`<button id="vissza">Vissza a listához</button><div id="kepresz"></div>
  <div class="adat"><h1>${v(p.c)}</h1><p class="ki">${v(p.k)}, ${evki(p)}</p>
  <p class="leiras ${p.l?'':'ures'}">${v(p.l||'Ehhez a programhoz még nincs leírás.')}</p>${mellekletek(p)}${video(p)}</div>`;
  kepresz();alul()}
// --- alsó sáv: indítás, változatok, adatok, a lemez tartalma
function alul(){
  const p=P0(A.id),x=p.v[A.val];A.emu=[A.kedvenc,'web','free','win'].find(e=>e&&tudja(e,x))||'web';
  const senki=x.f&&!Object.keys(EMU).some(e=>tudja(e,x)),tiltva=!x.f||senki||A.emu==='web'&&p.helyi&&!HELYBEN,t=teendo(p,x);
  $('#alul').className=x.t.length?'negy':'';
  $('#alul').innerHTML=`<div class="inditas"><h2>${v(p.c)}</h2>
  <div class="indit">${A.emu==='web'&&!tiltva?`<a class="start" target="_blank" href="${v(weblink(p,x))}">Indítás</a>`:`<button class="start" id="start" ${x.f&&!senki?'':'disabled'}>Indítás</button>`}
  <select id="emu" aria-label="Emulátor">${Object.entries(EMU).filter(([k])=>k!=='win'||!CSAKWIN).map(([k,e])=>`<option value="${k}" ${k===A.emu?'selected':''} ${tudja(k,x)?'':'disabled'}>${e.n}${tudja(k,x)?'':' (nem futtatja)'}</option>`).join('')}</select></div>
  ${HELYBEN?`<label class="teljes"><input type="checkbox" id="teljes" ${TELJES?'checked':''}>Teljes képernyőn <small>(kilépés: ${KILEP[A.emu]})</small></label>`:''}
  ${x.jobb.length?`<fieldset class="bovitok"><legend>Bővítők az indításhoz</legend>${x.jobb.map(j=>{const nem=EMU[A.emu].nem.includes(j);return `<label><input type="checkbox" name="bov" value="${j}" ${nem?'disabled':be(p,x,j)?'checked':''}>${NEVEK[j]||j}${nem?` (${EMU[A.emu].n} nem tudja)`:''}</label>`}).join('')}</fieldset>`:''}
  ${t?`<p class="teendo2">${t}</p>`:''}${tulnagyki(x.f,x.meret,x.gep)}
  <details class="parancs" ${A.emu==='web'?'':'open'}><summary>Indítási parancs</summary><code>${v(parancs(A.emu,p,x))}</code></details></div>
  <div><h2>${p.v.length>1?p.v.length+' változat':'Változat'}</h2>${p.v.map((y,i)=>`<label class="valtozat"><input type="radio" name="val" value="${i}" ${i===A.val?'checked':''}><span class="vn"><span>${ikon(kit(y))}${v(y.n)}</span>${cimkek(y)}</span></label>`).join('')}</div>
  <div><h2>Adatok</h2><dl><dt>Műfaj</dt><dd>${v(p.m.split('/').join(', '))}</dd>${p.ny?`<dt>Nyelv</dt><dd>${v(p.ny)}</dd>`:''}${p.er?`<dt>Eredeti gép</dt><dd>${v(p.er)}</dd>`:''}<dt>Fájl</dt><dd>${x.f?`${v(x.f)} (${kit(x).toUpperCase()}, ${meret(x.meret)})`:'nincs'}</dd>${x.t.length||!x.f?'':`<dt>TVC CRC</dt><dd>${crcKi(x.crc)}</dd>`}</dl><div class="gombsor"><button class="masod" id="szerk">Szerkesztés</button></div></div>
  ${x.t.length?`<div class="tartalma"><h2>A lemezen (${x.t.length} fájl)</h2>${lemeztabla(x.t)}</div>`:''}`;
}
// melyik emulátor van a program mellett; csak az asztali programban derül ki
let VAN={};
async function indit(){
  const p=P0(A.id),x=p.v[A.val],n=EMU[A.emu].n;
  if(A.emu==='web')return uzen(teendo(p,x));
  if(!HELYBEN)return uzen(`A(z) ${n} az asztali TVC-tár programból indítható.`);
  const b=$('#start');b.disabled=true;b.textContent='Indul…';
  const r=await kuld('indit',{emu:A.emu,id:p.id,val:A.val,teljes:TELJES,ki:x.jobb.filter(j=>!be(p,x,j))});
  if(b.isConnected){b.disabled=false;b.textContent='Indítás'}
  uzen(r.hiba||`A ${n} elindult: ${p.c}, ${x.n}.`);
}
function rajzol(){szurok();programok();adatlap()}
// szűrés és keresés után, ha a kiválasztott program kiesett a listából, a lista első programja lesz a kiválasztott
function ujszures(){szurok();programok();const e=$('#programok [data-id]');if(!e||illik(P0(A.id)))return;const ny=$('#reszlet').classList.contains('nyitva');valaszt(e.dataset.id);$('#reszlet').classList.toggle('nyitva',ny)}
function valaszt(id){A.id=id;A.val=0;A.kep=P0(id).v[0]?.kep||0;$$('[data-id]').forEach(e=>{const be=e.dataset.id===id;e.setAttribute(e.tagName==='TR'?'aria-selected':'aria-pressed',be)});adatlap();$('#adatlap').scrollTop=0;$('#reszlet').classList.add('nyitva')}
let ora;const uzen=s=>{const u=$('#uzenet');u.textContent=s;u.classList.add('be');clearTimeout(ora);ora=setTimeout(()=>u.classList.remove('be'),6000)};

$('#szurok').addEventListener('click',e=>{const b=e.target.closest('.sorok button');if(!b)return;const [k,x]=Object.entries(b.dataset)[0],ert=k==='ev'?+x:x;A[k]=A[k]===ert?(k==='ev'?-1:''):ert;ujszures()});
$('#programok').addEventListener('click',e=>{const f=e.target.closest('[data-rend]');if(f){const k=f.dataset.rend;A.le=A.rend===k&&!A.le;A.rend=k;$('#rend').value=k+(A.le?'-':'');programok();$(`[data-rend=${k}]`).focus();return}const b=e.target.closest('[data-id]');if(b)valaszt(b.dataset.id)});
$('#keres').addEventListener('input',e=>{A.q=e.target.value.trim().toLocaleLowerCase('hu');if(nezet()!=='lista')location.hash='lista';ujszures()});
$('#rend').addEventListener('change',e=>{A.rend=e.target.value[0];A.le=e.target.value.endsWith('-');programok()});
for(const [id,l] of [['#nkep',false],['#nlista',true]])$(id).addEventListener('click',()=>{A.lista=l;$('#nkep').setAttribute('aria-pressed',!l);$('#nlista').setAttribute('aria-pressed',l);programok()});
$('#reszlet').addEventListener('click',e=>{const k=e.target.closest('[data-kep]');if(k){A.kep=+k.dataset.kep;kepresz();$(`[data-kep="${A.kep}"]`).focus()}
  if(e.target.id==='vissza')$('#reszlet').classList.remove('nyitva');
  if(e.target.id==='szerk'){$('#reszlet').classList.remove('nyitva');location.hash='szerkeszto'}
  if(e.target.id==='start')indit();
  const m=e.target.closest('[data-mell]');if(m)kuld('melleklet',{id:A.id,i:+m.dataset.mell,val:m.dataset.val&&+m.dataset.val}).then(r=>{if(r.hiba)uzen(r.hiba)})});
$('#reszlet').addEventListener('change',e=>{if(e.target.id==='teljes'){TELJES=e.target.checked;localStorage.setItem('tvctar.teljes',TELJES?'1':'');alul();$('#teljes').focus()}if(e.target.name==='val'){A.val=+e.target.value;const k=P0(A.id).v[A.val].kep;if(k!=null){A.kep=k;kepresz()}alul();$(`[name=val][value="${A.val}"]`).focus()}if(e.target.name==='bov'){const p=P0(A.id),k=p.id+'|'+p.v[A.val].n+'|'+e.target.value;e.target.checked?KI.delete(k):KI.add(k);alul();$(`[name=bov][value="${e.target.value}"]`).focus()}if(e.target.id==='emu'){A.kedvenc=e.target.value;alul();$('#emu').focus()}});

// --- szerkesztő: U a szerkesztett program munkapéldánya, a mentésig csak itt változik
document.addEventListener('error',e=>{if(e.target.closest?.('.film')&&e.target.tagName==='IMG')e.target.remove()},true);   // videókép net nélkül
const kuld=(ut,o)=>fetch(ut,{method:'POST',headers:{'x-tvctar':'1'},body:o instanceof Blob?o:JSON.stringify(o)}).then(r=>r.json()).catch(e=>({hiba:e.message}));
const mezo=(c,nev,ert,o='',t='input')=>`<label class="mezo ${o}">${c}${t==='textarea'?`<textarea rows="4" name="${nev}">${v(ert)}</textarea>`:`<input name="${nev}" value="${v(ert)}">`}</label>`;
let U=null,piszkos=false;
const elhagy=()=>!piszkos||confirm('A módosításaid nincsenek elmentve. Eldobod őket?');
const munka=p=>({id:p.id||'',c:p.c||'',e:p.e||'',k:p.k&&p.k!=='Ismeretlen'?keszitok(p):[],m:p.m||'',y:p.y||'',l:p.l||'',ny:p.ny||'',er:p.er||'',sel:0,
  x:(p.x||[]).filter(Array.isArray).map(([nev,ut])=>({nev,ut})),p:p.p.map(n=>({n})),v:p.v.map(x=>({...x,kell:[...x.kell],jobb:[...x.jobb],dok:(x.dok||[]).map(d=>[...d]),kepe:p.p[x.kep]}))});
// egy készítő vagy műfaj nevének javítása minden programnál, azonnal mentve
async function atnevez(mi,regi,uj){
  if(HELYBEN){const r=await kuld('atnevezes',{mi,regi,uj});if(r.hiba)return uzen(r.hiba);uzen(`Átnevezve ${r.db} programnál: ${uj}`)}
  P.forEach(p=>{if(mi==='m'?p.m===regi:keszitok(p).includes(regi))p[mi]=mi==='m'?uj:[...new Set(keszitok(p).map(s=>s===regi?uj:s))].join('; ');delete p.szoveg});
  if(A.kesz===regi&&mi==='k')A.kesz=uj;if(A.mufaj===regi&&mi==='m')A.mufaj=uj;keszitoszuro();rajzol()}
const kepsrc=k=>k.n?kepcim(k.n):k.url;
function urlap(uj){U=munka(uj||P0(A.id));piszkos=!!uj&&uj.v.length>0;$('#szprog').value=U.id;U.v.forEach((x,i)=>{if(uj)x.forras=uj.v[i].forras});urlaprajz()}
function urlaprajz(){
  const x=U.v[U.sel=Math.min(U.sel,Math.max(0,U.v.length-1))],lemez=x&&/\.(dsk|img)$/i.test(x.f);
  $('#urlap').innerHTML=`<h2 class="szel">${v(U.id?P0(U.id).c:'Új program')}</h2>
  ${mezo('Cím','c',U.c)}${mezo('Megjelenés éve (üres, ha nem ismert)','e',U.e)}<div class="mezo" id="v-mufaj"></div>
  <div class="mezo fel" id="v-keszito"></div>${mezo('Videó címe','y',U.y,'fel')}${mezo('Leírás','l',U.l,'szel','textarea')}${mezo('Nyelv','ny',U.ny)}${mezo('Eredeti gép, ha átirat','er',U.er)}
  <h3 class="szel">Változatok és fájlok</h3>
  <div class="szel scroll"><table><thead><tr><th>Változat neve</th><th>Fájl</th><th>Méret</th><th>TVC CRC</th><th>Gép és bővítő</th><th></th></tr></thead><tbody>${U.v.map((x,i)=>`<tr><td><input data-vnev="${i}" aria-label="Változat neve" value="${v(x.n)}"></td><td>${ikon(kit(x))}${x.lehet&&x.lehet.length>1?`<select data-vfajl="${i}" aria-label="Indítandó fájl">${x.lehet.map((g,j)=>`<option value="${j}" ${g.nev===x.f?'selected':''}>${v(g.nev)}</option>`).join('')}</select>`:v(x.f||'nincs fájl')}${x.forras?` <span class="uj">új</span><label class="mentnev">Mentés ezen a néven <span><input data-vment="${i}" value="${v(mentnev(x))}">${v(MENTKIT(x))}</span></label>`:''}</td><td class="szam">${x.f?meret(x.meret):''}${tulnagyki(x.f,x.meret,x.gep)}</td><td>${!x.f?'':x.t.length?'a fájljaié számít':crcKi(x.crc)}</td><td>${x.gep==='64k'&&!x.kell.length&&!x.jobb.length?'64k':cimkek(x)}</td><td class="muv"><label class="mell">Csere<input type="file" class="rejtett" data-vcsere="${i}"></label> <button type="button" class="mell" data-vtorol="${i}">Törlés</button></td></tr>${x.t.length?`<tr class="tartalom"><td colspan="6"><details><summary>A lemez tartalma: ${x.t.length} fájl</summary>${lemeztabla(x.t)}</details></td></tr>`:''}`).join('')||'<tr><td colspan="6">Még nincs fájl.</td></tr>'}</tbody></table></div>
  <div class="szel gombsor"><label class="masod fajlgomb">Fájl hozzáadása<input type="file" id="ujfajl" class="rejtett" multiple></label><span class="halk">Ami nem zip, azt a program becsomagolja. Több fájlból álló programot egy zipben adj meg.</span></div>
  ${x?`<h3 class="szel">Mi kell hozzá?${U.v.length>1?` <select id="igval" aria-label="Melyik változathoz">${U.v.map((y,i)=>`<option value="${i}" ${i===U.sel?'selected':''}>${v(y.n)}</option>`).join('')}</select>`:''}</h3>
  <div class="szel igeny">${JELEK.slice(1).map((j,i)=>{const a=x.gep===j||x.kell.includes(j)?1:x.jobb.includes(j)?2:0;return `<label for="ig${i}">${NEVEK[j]||j}<select id="ig${i}" data-ig="${j}">${['nem kell','kell','kihasználja'].slice(0,i?3:2).map((s,n)=>`<option value="${n}" ${n===a?'selected':''}>${s}</option>`).join('')}</select></label>`}).join('')}
  ${lemez?`<label>Induló fájl a lemezen<input id="ignev" value="${v(x.nev||'')}" placeholder="az első"></label><label class="pipa"><input type="checkbox" id="igdos" ${x.dos?'checked':''}> VT-DOS parancssorból indul</label>`:''}</div>`:''}
  <h3 class="szel">Képek</h3><div class="szel kepsor">${U.p.map((k,i)=>`<figure><button type="button" class="nagyit" data-nagy="${i}" aria-label="${i+1}. kép nagyítása"><img class="kep" src="${kepsrc(k)}" alt=""></button><figcaption>${i?`<button type="button" class="mell" data-kelore="${i}">Legyen borító</button>`:'Borítókép'} <button type="button" class="mell" data-ktorol="${i}">Törlés</button></figcaption></figure>`).join('')}<label class="ujkep">Kép hozzáadása<small>vagy Ctrl+V, ráhúzás</small><input type="file" id="ujkepfajl" class="rejtett" multiple accept=".gif,.png,.jpg,.jpeg,.webp"></label></div>
  <h3 class="szel">Mellékletek</h3><div class="szel">${U.v.flatMap((x,i)=>(x.dok||[]).map((d,j)=>`<div class="mellek"><input data-dnev="${i},${j}" aria-label="Melléklet neve" value="${v(d[0])}"><span>a zipben: ${v(d[1])}</span><button type="button" class="mell" data-dtorol="${i},${j}">Törlés</button></div>`)).join('')}${U.x.map((m,i)=>`<div class="mellek"><input data-xnev="${i}" aria-label="Melléklet neve" value="${v(m.nev)}"><span>${v(m.ut||m.forras.name)}</span><button type="button" class="mell" data-xtorol="${i}">Törlés</button></div>`).join('')}<div class="gombsor"><button type="button" class="masod" id="dokgomb" ${U.v.some(vanzip)?'':'disabled'}>PDF és TXT felvétele a zipből</button><label class="masod fajlgomb">Melléklet hozzáadása<input type="file" id="ujmell" class="rejtett" multiple accept=".jpg,.jpeg,.png,.gif,.bmp,.pdf,.txt,.zip"></label></div></div>
  <div class="szel gombsor"><button class="gomb" id="mentgomb">Mentés</button><button type="button" class="masod" id="megse">Mégse</button>${U.id?'<button type="button" class="masod" id="progtorol">Program törlése</button>':''}</div>`;
  valaszto($('#v-keszito'),{javit:(r,u)=>atnevez('k',r,u),valt:V=>{U.k=V;piszkos=true},id:'keszito',cimke:'Készítők (többet is választhatsz)',lista:KESZITOK,ertek:U.k,tobb:true,uj:'Új készítő',tisztit:s=>s.replace(/\s*;\s*/g,', ').trim(),helyorzo:'Kezdj gépelni'});
  valaszto($('#v-mufaj'),{javit:(r,u)=>atnevez('m',r,u),valt:V=>{U.m=V[0]||'';piszkos=true},id:'mufaj',cimke:'Műfaj',lista:MUFAJOK,ertek:U.m?[U.m]:[],mutat:s=>s.split('/').join(' / '),uj:'Új műfaj',tisztit:s=>s.split('/').map(x=>x.trim()).filter(Boolean).join('/'),helyorzo:'Kezdj gépelni'});
}
const valtoz=()=>{piszkos=true;urlaprajz()};
// a változatok zipjeiben lévő PDF és TXT fájlok felvétele mellékletnek; a zipben maradnak, csak a helyük kerül a katalógusba
const vanzip=x=>/\.zip$/i.test(x.forras?x.forras.name:x.zip||'');
async function dokfel(){
  const R=U,b=$('#dokgomb');b.disabled=true;let db=0,van=0;
  try{
    const volt=new Set(U.v.flatMap(x=>(x.dok||[]).map(d=>x.zip+'|'+d[1])));
    for(const x of U.v.filter(vanzip)){
      const r=x.forras||await fetch('jatekok/'+encodeURIComponent(x.zip)).then(r=>{if(!r.ok)throw Error('Nem találom a zipet: '+x.zip);return r});
      for(const f of zipLista(new Uint8Array(await r.arrayBuffer()))||[])if(/\.(pdf|txt)$/i.test(f.nev)){van++;const k=x.zip+'|'+f.nev;if(volt.has(k))continue;volt.add(k);
        (x.dok||=[]).push([f.nev.split('/').pop().replace(/\.\w+$/,'').replace(/_/g,' '),f.nev]);db++}
    }
  }catch(e){uzen(e.message)}
  if(U!==R)return;   // közben másik programra váltott
  if(db){valtoz();uzen(`Felvéve a zipből: ${db} melléklet. A nevük átírható, a Mentés gombbal kerül be.`)}else{b.disabled=false;uzen(van?'A zipben lévő leírások már fel vannak véve.':'A zipben nincs PDF vagy TXT fájl.')}
}
// az új fájl neve kiterjesztés nélkül, a mentés előtt átírható; a zipnél a zipé, a benne lévőké marad
const MENTKIT=x=>(/\.\w+$/.exec(x.forras.name)||[''])[0],mentnev=x=>x.ment??x.forras.name.slice(0,x.forras.name.length-MENTKIT(x).length);
// a beolvasott fájlokból (beolvas) változat: zipnél a lemezkép vagy a zip nevét viselő CAS az indítandó, a többi választható
const INDUL=/\.(cas|dsk|img|crt|bin|wav|ttp)$/i;
function valtozatba(x,g){Object.assign(x,{f:g.nev,meret:g.meret,crc:g.crc,t:g.lemez||[]});delete x.nev;return x}
function ujvaltozat(L,g,regi){
  const lehet=L.filter(y=>y.forras===g.forras&&INDUL.test(y.nev)),to=g.forras?g.forras.name.replace(/\.\w+$/,'').toLowerCase():'';
  const jo=INDUL.test(g.nev)&&g.kert?g:lehet.find(y=>/\.(dsk|img)$/i.test(y.nev))||lehet.find(y=>y.nev.split('/').pop().toLowerCase().startsWith(to+'.'))||lehet[0];if(!jo)return null;
  return valtozatba({...(regi||{n:'',gep:'64k',kell:[],jobb:[]}),zip:g.forras?.name||'',forras:g.forras,ment:undefined,lehet,dok:(regi?.dok||[]).filter(d=>L.some(y=>y.forras===g.forras&&y.nev===d[1]))},jo);
}
async function ujfajlok(F,csere){
  const L=await beolvas(F);let db=0;
  for(const f of F){const g=L.find(y=>y.forras===f),x=g&&ujvaltozat(L,g,csere!=null?U.v[csere]:null);if(!x){uzen(`Ebben nincs indítható TVC-fájl: ${f.name}`);continue}
    if(!x.n)x.n=U.v.length?f.name.replace(/\.\w+$/,''):'Alapváltozat';
    const pr=x.t.filter(programfajl),t=x.t.length?pr.length&&pr.every(y=>keres(y.crc))&&keres(pr[0].crc):keres(x.crc);if(t&&csere==null)uzen(`Ez a fájl már megvan: ${t.p.c}, ${t.x.n}.`);
    if(csere!=null)U.v[csere]=x;else{U.v.push(x);U.sel=U.v.length-1}db++}
  if(db)valtoz();
}
function ujkepek(F){for(const f of F)if(/\.(gif|png|jpe?g|webp)$/i.test(f.name))U.p.push({forras:f,url:URL.createObjectURL(f)});else uzen('Képnek GIF, PNG, JPG vagy WEBP jó.');valtoz()}
async function mentes(){
  if(!HELYBEN)return uzen('Menteni az asztali TVC-tár programban lehet.');
  if(!U.c.trim())return uzen('A programnak kell cím.');if(!U.v.length)return uzen('Adj hozzá legalább egy fájlt.');
  if(U.v.some(x=>x.forras&&(!mentnev(x).trim()||/[<>:"|?*\\/]/.test(mentnev(x)))))return uzen('A fájlnév nem lehet üres, és nem lehet benne: < > : " | ? * / \\');
  const b=$('#mentgomb');b.disabled=true;b.textContent='Mentés…';
  const fel=async(fajta,f,nev=f.name)=>{const r=await kuld(`feltoltes?fajta=${fajta}&nev=${encodeURIComponent(nev)}`,f);if(r.hiba)throw Error(r.hiba);return r.nev};
  try{
    for(const x of U.v)if(x.forras){const nev=mentnev(x).trim()+MENTKIT(x);x.zip=await fel('jatekok',x.forras,nev);if(!/\.zip$/i.test(nev))x.f=nev;delete x.forras;delete x.ment}
    for(const k of U.p)if(k.forras){const n=await fel('kepek',k.forras),r=k.url;k.n=n.replace(/\.gif$/,'');delete k.forras;U.v.forEach(x=>{if(x.kepe===r)x.kepe=k.n})}
    for(const m of U.x)if(m.forras){m.ut=await fel('mellekletek',m.forras);delete m.forras}
    const nevek=U.p.map(k=>k.n),r=await kuld('mentes',{id:U.id,p:{c:U.c,e:U.e,k:U.k.join('; '),m:U.m,y:U.y,l:U.l,ny:U.ny,er:U.er,p:nevek,x:U.x.map(m=>[m.nev,m.ut]),
      v:U.v.map(({n,zip,f,gep,kell,jobb,nev,dos,fekete,ga,dok,kepe})=>({n,zip,f,gep,kell,jobb,nev,dos,fekete,ga,dok,kep:nevek.indexOf(kepe)}))}});
    if(r.hiba)throw Error(r.hiba);
    ujratolt('Elmentve: '+U.c,{id:r.id,val:0,kep:0});
  }catch(e){uzen('Nem sikerült menteni. '+e.message);b.disabled=false;b.textContent='Mentés'}
}
// mentés után a lap a friss katalógussal újraindul, a szűrők és a nézet megmaradnak
function ujratolt(uz,mas={}){piszkos=false;sessionStorage.setItem('tvctar',JSON.stringify({A:{...A,...mas},uz}));location.reload()}
$('#szprog').innerHTML='<option value="" hidden>Új program</option>'+[...P].sort((a,b)=>a.c.localeCompare(b.c,'hu')).map(p=>`<option value="${p.id}">${v(p.c)}</option>`).join('');
$('#szprog').addEventListener('change',e=>{if(!elhagy()){e.target.value=U.id;return}valaszt(e.target.value);$('#reszlet').classList.remove('nyitva');urlap()});
$('#ujprog').addEventListener('click',()=>{if(!elhagy())return;urlap({p:[],v:[]});$('#urlap').scrollIntoView()});
$('#urlap').addEventListener('submit',e=>{e.preventDefault();mentes()});
$('#urlap').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])'))e.preventDefault()});   // Enter ne mentsen félkész adatot
$('#urlap').addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(['c','e','y','l','ny','er'].includes(t.name))U[t.name]=t.value;else if(d.vnev)U.v[d.vnev].n=t.value;else if(d.vment)U.v[d.vment].ment=t.value;else if(d.xnev)U.x[d.xnev].nev=t.value;else if(d.dnev){const [i,j]=d.dnev.split(',');U.v[i].dok[j][0]=t.value}else if(t.id==='ignev')U.v[U.sel].nev=t.value;else return;piszkos=true});
$('#urlap').addEventListener('change',e=>{const t=e.target,d=t.dataset,x=U.v[U.sel],F=t.files?[...t.files]:[];
  if(t.id==='igval'){U.sel=+t.value;urlaprajz()}
  if(d.ig){if(d.ig==='64k+')x.gep=t.value==='1'?'64k+':'64k';else{x.kell=x.kell.filter(j=>j!==d.ig);x.jobb=x.jobb.filter(j=>j!==d.ig);if(t.value==='1')x.kell.push(d.ig);if(t.value==='2')x.jobb.push(d.ig)}const id=t.id;valtoz();$('#'+id).focus()}
  if(t.id==='igdos'){x.dos=t.checked?1:0;if(x.dos&&!x.kell.includes('VT-DOS'))x.kell.push('VT-DOS');valtoz()}
  if(d.vfajl){const y=U.v[d.vfajl];valtozatba(y,y.lehet[t.value]);valtoz()}
  if(!F.length)return;
  if(t.id==='ujfajl')ujfajlok(F);if(d.vcsere)ujfajlok(F.slice(0,1),+d.vcsere);if(t.id==='ujkepfajl')ujkepek(F);
  if(t.id==='ujmell'){U.x.push(...F.map(f=>({nev:f.name.replace(/\.\w+$/,''),forras:f})));valtoz()}});
$('#urlap').addEventListener('click',async e=>{const t=e.target,d=t.dataset;
  if(t.id==='dokgomb')dokfel();if(d.dtorol){const [i,j]=d.dtorol.split(',');U.v[i].dok.splice(j,1);valtoz()}
  if(t.id==='megse'){const volt=piszkos;urlap();if(volt)uzen('A módosításokat eldobtam.')}
  if(d.vtorol){U.v.splice(d.vtorol,1);valtoz()}if(d.xtorol){U.x.splice(d.xtorol,1);valtoz()}if(d.ktorol){U.p.splice(d.ktorol,1);valtoz()}
  if(d.kelore){const [k]=U.p.splice(d.kelore,1);U.p.unshift(k);if(U.v[0])U.v[0].kepe=k.n||k.url;valtoz()}
  if(t.id==='progtorol'){if(!HELYBEN)return uzen('Törölni az asztali TVC-tár programban lehet.');
    if(!confirm(`Törlöd ezt a programot minden változatával együtt: ${P0(U.id).c}?`))return;const r=await kuld('torles',{id:U.id});r.hiba?uzen(r.hiba):ujratolt('Törölve: '+P0(U.id).c,{id:'',val:0,kep:0})}});
$('#urlap').addEventListener('drop',e=>{const F=[...e.dataTransfer.files],K=F.filter(f=>/^image\//.test(f.type)),M=F.filter(f=>!K.includes(f));if(K.length)ujkepek(K);if(M.length)ujfajlok(M)});
addEventListener('paste',e=>{const F=[...e.clipboardData.files].filter(f=>/^image\//.test(f.type));if(nezet()==='szerkeszto'&&F.length){e.preventDefault();ujkepek(F.map(f=>new File([f],`${(U.c||'kep').normalize('NFD').replace(/[^\w]+/g,'')||'kep'}.${f.type.split('/')[1]}`,{type:f.type})))}});
addEventListener('beforeunload',e=>{if(piszkos)e.preventDefault()});
$('.teendo').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Object.assign(A,{gep:'',mufaj:'',kesz:'',ev:-1,q:''});
  if(b.dataset.t==='ev')A.ev=EVEK.length-1;if(b.dataset.t==='kesz')A.kesz='Ismeretlen';if(b.dataset.t==='fajl')A.q='nincs fájl';
  $('#keres').value=A.q;$('#kesztorol').hidden=!A.kesz;keszitoszuro();ujszures();location.hash='lista'});

// --- képnagyító: a böngészőben és a szerkesztőben is
const D=$('#nagyito');let ni=0,nk=[],ncime='';
function nagykep(i){ni=(i+nk.length)%nk.length;$('#nkepe').src=nk[ni];$('#nkepe').classList.toggle('foto',nk[ni].startsWith('mellekletek/'));$('#nkepe').alt=`${ncime}, ${ni+1}. kép`;$('#ncim').textContent=ncime+(nk.length>1?` (${ni+1}/${nk.length})`:'');$('#elozo').hidden=$('#kovetkezo').hidden=nk.length<2}
document.addEventListener('click',e=>{const b=e.target.closest('[data-nagy]');if(!b)return;const sz=nezet()==='szerkeszto';nk=sz?U.p.map(kepsrc):[...P0(A.id).p.map(kepcim),...kepmell(P0(A.id)).map(mellcim)];ncime=sz?U.c:P0(A.id).c;nagykep(+b.dataset.nagy);D.showModal()});
$('#elozo').onclick=()=>nagykep(ni-1);$('#kovetkezo').onclick=()=>nagykep(ni+1);$('#nbezar').onclick=()=>D.close();
D.onclick=e=>{if(e.target===D||e.target.id==='nkepe'||e.target.id==='nter')D.close()};
D.onkeydown=e=>{if(nk.length>1&&e.key==='ArrowLeft')nagykep(ni-1);if(nk.length>1&&e.key==='ArrowRight')nagykep(ni+1)};

// --- ellenőrző összegek: CAS-fájlra a TVC CRC (crc.js), minden másra CRC-32
const T=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?n>>>1^0xEDB88320:n>>>1;return n});
const crc32=b=>{let c=-1;for(const x of b)c=T[(c^x)&255]^c>>>8;return (~c>>>0)};
const hex=n=>'$'+n.toString(16).toUpperCase().padStart(8,'0');
const crcje=(nev,b)=>/\.cas$/i.test(nev)&&tvcCrc(b)||hex(crc32(b));
function zipLista(b){
  const d=new DataView(b.buffer,b.byteOffset,b.length);let i=b.length-22;while(i>=0&&d.getUint32(i,true)!==0x06054b50)i--;if(i<0)return null;
  let o=d.getUint32(i+16,true);const db=d.getUint16(i+10,true),L=[];
  for(let n=0;n<db&&o+46<=b.length&&d.getUint32(o,true)===0x02014b50;n++){const h=d.getUint16(o+28,true),utf=d.getUint16(o+8,true)&0x800;
    const nev=new TextDecoder(utf?'utf-8':'iso-8859-2').decode(b.subarray(o+46,o+46+h));if(!nev.endsWith('/'))L.push({nev,crc:hex(d.getUint32(o+16,true)),meret:d.getUint32(o+24,true),mod:d.getUint16(o+10,true),tomor:d.getUint32(o+20,true),hely:d.getUint32(o+42,true)});
    o+=46+h+d.getUint16(o+30,true)+d.getUint16(o+32,true)}
  return L;
}
// egy fájlt magában és lemezen belül is keres; a lemezt a fájljai alapján ismeri fel
const HOL=new Map;for(const p of P)for(const x of p.v)for(const f of x.t.length?x.t:x.f?[{nev:x.f,crc:x.crc}]:[])HOL.has(f.crc)?HOL.get(f.crc).push({p,x,f}):HOL.set(f.crc,[{p,x,f}]);
for(const L of HOL.values())L.sort((a,b)=>a.x.t.length-b.x.t.length);   // előbb az, ahol önállóan van meg, nem egy gyűjtőlemezen
const keres=crc=>(HOL.get(crc)||[])[0];
// Egy lemezt csak a programjai azonosítanak: a CAS-fájlok és a DOS-programok. A DOS rendszerfájljai (COMMAND.COM), a több programhoz
// is adott segédprogramok és az adatfájlok nem, attól még nem ugyanaz a program.
const RENDSZER=/(^|[\\/])(command\.com|autoexec\.bat|config\.sys)$/i;
const programfajl=f=>/\.cas$/i.test(f.nev)||/\.com$/i.test(f.nev)&&!RENDSZER.test(f.nev)&&new Set((HOL.get(f.crc)||[]).map(t=>t.p)).size<2;
// a saját CRC-lista (tvclista.txt): egy értékhez több név is tartozhat
const LISTA=new Map;for(const [c,nev,f] of CRCLISTA)LISTA.has(c)?LISTA.get(c).push({nev,f}):LISTA.set(c,[{nev,f}]);
const nevek=crc=>[...new Set((LISTA.get(crc)||[]).map(x=>x.nev))].map(v).join(' vagy ');
let talalt=[];
function lemezlelet(g,i){
  const cas=f=>/\.cas$/i.test(f.nev)?probagomb(i,f.nev,'Indítás'):'';
  const L=g.lemez,PR=L.filter(programfajl),van=PR.filter(f=>keres(f.crc)),db=new Map;
  van.forEach(f=>new Map(HOL.get(f.crc).map(t=>[t.x,t])).forEach(t=>db.set(t.x,{...t,db:((db.get(t.x)||{}).db||0)+1})));
  // legj: a gyűjtemény egyetlen változata, amelyikben minden megtalált program benne van; ha többfelé vannak, nincs ilyen
  const legj=[...db.values()].filter(t=>t.db===van.length).sort((a,b)=>a.x.t.length-b.x.t.length)[0],mind=PR.length&&van.length===PR.length;
  const ism=PR.filter(f=>LISTA.has(f.crc)),n=legj?`, ${v(legj.p.c)}`:'';
  const cim=!L.length?'Üres lemez':!PR.length?'Nincs rajta program':mind?legj?`Már megvan: ${v(legj.p.c)}, ${v(legj.x.n)}`:`Mind a ${PR.length} programfájlja megvan`:van.length?`Részben megvan: ${PR.length} programfájlból ${van.length}${n}`:ism.length?`A CRC-listádból ismert: ${PR.length} programfájlból ${ism.length}`:'Új, egyik programja sincs a gyűjteményben';
  return `<div class="lelet lemezes"><div><strong class="${mind||PR.length&&!van.length&&ism.length===PR.length?'van':'uj'}">${cim}</strong><br>${ikon('dsk')}${v(g.nev)}, ${L.length} fájl${mind&&legj&&legj.x.t.length>L.length?`<br>Az ismert lemezen ${legj.x.t.length} fájl van.`:''}</div>${L.length?probagomb(i):''}${legj?`<button class="masod" data-nyit="${legj.p.id}">Megnyitás</button>`:''}${mind||!PR.length?'':`<button class="masod" data-uj="${i}">Felvétel új programként</button>`}
  <details ${L.length<9?'open':''}><summary>A lemez tartalma${mind||!PR.length?'':`, <b>${PR.length-van.length} új program</b>`}</summary>${lemeztabla(L,f=>{const t=keres(f.crc);const pr=programfajl(f);
    if(!pr)return `<span class="nemcas">${t?'megvan':'nincs meg'} (${RENDSZER.test(f.nev)?'DOS-rendszerfájl':'kísérőfájl'+(t?', '+v(t.x.f):'')})</span>`;
    return t?`<span class="van">megvan: ${v(t.p.c)}</span>${cas(f)}`:`<span class="uj">új${LISTA.has(f.crc)?`, a CRC-listádban: ${nevek(f.crc)}`:''}</span>${cas(f)}`})}</details></div>`;
}
const probagomb=(i,benne,nev='Kipróbálás')=>HELYBEN&&INDUL.test(benne||talalt[i].nev)?`<button class="masod" data-kiprobal="${i}" ${benne?`data-benne="${v(benne)}"`:''} title="Elindítja a választott emulátorban, a gyűjteménybe nem veszi fel">${nev}</button>`:'';
async function kiprobal(b){
  const g=talalt[b.dataset.kiprobal],benne=b.dataset.benne||'',nev=benne||g.nev,emu=$('#kpemu').value,s=b.textContent;if(!g.forras)return;
  b.disabled=true;b.textContent='Indul…';
  const r=await kuld('kiprobal?'+new URLSearchParams({emu,f:g.nev,benne,gep:$('#kpgep').value,bov:$('#kpbov').value,kart:$('#kpkart').value,...TELJES?{teljes:1}:{}}),g.forras);
  b.disabled=false;b.textContent=s;if(r.hiba)return uzen(r.hiba);
  if(r.zip)open(webcim({hol:'../kiprobal/'+r.zip},{...r.x,zip:r.zip},r.K),'_blank','noopener');
  const kart=r.x.dos||r.x.upmc?`${!r.x.dos?'':r.potolt?'A lemezen nem volt COMMAND.COM, a kipróbált másolatra rátettem. ':r.cmd?'':'Ezen a lemezen nincs COMMAND.COM, és nem fér rá, vagy a gyűjteményben sincs. A VT-DOS addig kéri, amíg olyan lemezt nem teszel be, amelyiken van. '}${r.x.upmc&&emu==='win'?'A * jelnél nyomj RETURN-t. ':''}Az A> után a program nevét írd be${r.com.length?', például: '+r.com.slice(0,6).join(', '):''}.`:'';
  $('#kpuzen').textContent=kart;
  uzen(`Elindult az ${EMU[emu].n==='Ep128web'?'Ep128webben':'emulátorban ('+EMU[emu].n+')'}: ${nev}`);
}
function lelet(L){talalt=L;$('#kpuzen').textContent='';$('#kpbeall').hidden=!HELYBEN||!L.some(g=>INDUL.test(g.nev));
  $('#eredmeny').innerHTML=L.slice(0,12).map((g,i)=>{if(g.lemez)return lemezlelet(g,i);if(RENDSZER.test(g.nev))return `<div class="lelet"><div><strong>DOS-rendszerfájl, nem program</strong><br>${v(g.nev)}, ${meret(g.meret)}</div></div>`;const t=keres(g.crc),b=t&&t.x.t.length,l=nevek(g.crc);return `<div class="lelet"><div><strong class="${t||l?'van':'uj'}">${t?`Már megvan: ${v(t.p.c)}, ${v(t.x.n)}`:l?`Ismert a CRC-listádból: ${l}`:'Új, még nincs a gyűjteményben'}</strong><br>${v(g.nev)}, ${meret(g.meret)}, ${g.crc[0]==='$'?'':'TVC CRC '}${crcKi(g.crc)}${b?`<br>A(z) ${v(t.x.f)} lemezen ${v(t.f.nev)} néven szerepel.`:t&&t.x.f!==g.nev?`<br>A gyűjteményben ${v(t.x.f)} néven szerepel.`:''}${l&&!t?'<br>A gyűjteménybe még nincs felvéve.':t&&l?`<br>A CRC-listádban: ${l}.`:''}${tulnagyki(g.nev,g.meret)}</div><span class="gombsor">${probagomb(i)}<button class="masod" ${t?`data-nyit="${t.p.id}"`:`data-uj="${i}"`}>${t?'Megnyitás':'Felvétel új programként'}</button></span></div>`}).join('')+(L.length>12?`<p>És még ${L.length-12} fájl a zipben.</p>`:'');
}
const lemezkep=(nev,b)=>{const L=/\.(dsk|img)$/i.test(nev)&&lemezFajlok(b);return L?{nev,meret:b.length,crc:'',lemez:L.map(f=>({nev:f.nev,meret:f.adat.length,crc:crcje(f.nev,f.adat)}))}:null};
async function kibont(b,z){   // egy fájl a zipből
  const d=new DataView(b.buffer,b.byteOffset,b.length),o=z.hely+30+d.getUint16(z.hely+26,true)+d.getUint16(z.hely+28,true),r=b.subarray(o,o+z.tomor);
  if(!z.mod)return r;
  const R=[];let n=0;for await(const x of new Blob([r]).stream().pipeThrough(new DecompressionStream('deflate-raw'))){if((n+=x.length)>2**28)throw Error('A zip kibontva túl nagy.');R.push(x)}
  return new Uint8Array(await new Blob(R).arrayBuffer());
}
async function beolvas(fs){
  const L=[];
  for(const f of fs){const kezd=L.length,b=new Uint8Array(await f.arrayBuffer()),z=b[0]===0x50&&b[1]===0x4b?zipLista(b):null;
    if(z)for(const x of z){const a=/\.(dsk|img|cas)$/i.test(x.nev)&&await kibont(b,x);L.push(a&&lemezkep(x.nev,a)||(a?{...x,crc:crcje(x.nev,a)}:x))}
    else L.push(lemezkep(f.name,b)||{nev:f.name,crc:crcje(f.name,b),meret:b.length});for(const g of L.slice(kezd))g.forras=f}
  return L}
const fajlok=async fs=>lelet(await beolvas(fs));
const ej=$('#ejto');
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>e.preventDefault());
ej.addEventListener('dragenter',()=>ej.classList.add('huz'));ej.addEventListener('dragleave',e=>{if(!ej.contains(e.relatedTarget))ej.classList.remove('huz')});
ej.addEventListener('drop',e=>{ej.classList.remove('huz');fajlok([...e.dataTransfer.files])});
$('#fajl').addEventListener('change',e=>{fajlok([...e.target.files]);e.target.value=''});
const PROBA=[[{nev:'MR. ALEX.cas',crc:'1209360',meret:21482}],[{nev:'AKNAK.CAS',crc:'673753',meret:6942}],[{nev:'32.cas',crc:'1105560',meret:24156}]];
ej.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.kiprobal)return kiprobal(b);
  if(d.proba)lelet(PROBA[d.proba]);if((d.nyit||d.uj)&&!elhagy())return;if(d.nyit){valaszt(d.nyit);$('#reszlet').classList.remove('nyitva');urlap()}
  if(d.uj){const g=talalt[d.uj],n=g.nev.split('/').pop(),x=ujvaltozat(talalt,{...g,kert:true});if(!x)return uzen('Ez nem indítható TVC-fájl.');x.n='Alapváltozat';
    urlap({c:((LISTA.get(g.crc)||[])[0]||{nev:n.replace(/\.[^.]+$/,'')}).nev.replace(/\s*\(\d+\/\d+\).*$/,''),p:[],v:[x]});$('#urlap').scrollIntoView()}});

// --- emulátorok lap
// A TVC-tár (Electron 45) maga is Windows 10-et, macOS 13-at kér, ezért az emulátoroknál sem írunk régebbit. A freeTVC-é a leírásából való,
// a böngészőké abból, mit használ az Ep128web (AudioWorklet, WebAssembly, a zipekhez deflate-raw kibontás).
const KELL=[
 ['Windows','10 vagy 11, 64 bites','10 vagy 11, 64 bites','10 vagy 11, 64 bites'],
 ['macOS','','13 (Ventura) vagy újabb, Apple és Intel gépen is','13 (Ventura) vagy újabb, Apple és Intel gépen is'],
 ['Linux','','64 bites; Ubuntu 24.04, Debian 13, Fedora 40 vagy újabb','64 bites, friss kiadás'],
 ['Internet','nem kell, csak a frissítéshez','nem kell, csak a frissítéshez','Ajánlott: indításkor a legfrissebb változat töltődik le. Nélküle a legutóbb letöltött vagy a programhoz csomagolt indul.'],
 ['Böngésző','nem kell','nem kell','A programban nem kell, be van építve. A weboldalához Chrome vagy Edge 103, Firefox 113, Safari 16.4 vagy újabb, és az első megnyitáshoz internet.'],
 ['Videokártya','bármilyen; a képcsőhatáshoz OpenGL','OpenGL 3.3; nélküle egyszerűbb a kép','bármilyen; a képszűrőkhöz WebGL']];
const sorok=(cim,L)=>`<tr class="csoport"><th colspan="4">${cim}</th></tr>`+L.join('');
$('#tudas').innerHTML='<thead><tr><td></td>'+Object.values(EMU).map(e=>`<th>${e.n}</th>`).join('')+'</tr></thead><tbody>'
  +sorok('Mi kell hozzá?',KELL.map(([n,...L])=>`<tr><th>${n}</th>${L.map(x=>x?`<td>${x}</td>`:'<td class="nem">nem fut</td>').join('')}</tr>`))
  +sorok('Mit futtat?',JELEK.map(j=>`<tr><th>${NEVEK[j]||j}</th>${Object.values(EMU).map(e=>e.nem.includes(j)?'<td class="nem">nem</td>':'<td class="igen">igen</td>').join('')}</tr>`))
  +'</tbody>';
const EMUOLDAL={win:'http://gaia.atilia.eu/downloads.html',free:'https://github.com/LaM3rzLG/FreeTVC/releases/latest'};   // ha a frissítés nem megy, innen kézzel lehet
let UJEMU={};   // amit az „Új változat keresése” talált
function utak(){$('#utak').innerHTML=[['WinTVC','win'],['freeTVC','free'],['Ep128web','']].map(([n,e])=>{
  const jo=!e||VAN[e],hol=!e?'A program része, a legfrissebb változat az internetről töltődik.':VAN.utak?(VAN[e]?VAN.utak[e]:e==='win'&&VAN.rendszer!=='win32'?'Csak Windowson fut.':'Nincs meg. Ide kell tenni: '+VAN.utak[e]):'Az asztali program mellett, az emulatorok mappában.';
  const u=UJEMU[e],uj=u&&(u.hiba?`<small class="gond">${v(u.hiba.replace(/\.?$/,'.'))}</small>`:'')+(u.van?`<button class="masod" data-emufriss="${e}">Frissítés: ${v(u.uj)}</button>${e==='win'?'<small>A tvc.homeserver.hu-ról, ellenőrizve.</small>':''}`:u.hiba?'':'<small>Ez a legújabb.</small>')
    +(u.hiba?`<a class="masod" href="${EMUOLDAL[e]}" target="_blank" rel="noopener">Letöltőoldal megnyitása</a><small>Kézi frissítés: a letöltött ${e==='free'?'zipben lévő mappa':'zip'} tartalmát másold a fenti mappába, a régi fájlokra.</small>`:'');
  return `<div class="ut"><strong>${n} ${v(VAN.valtozat?.[e]||'')}</strong><span>${v(hol)}${uj?`<span class="ujemu">${uj}</span>`:''}</span><b class="${jo?'igen':'nem'}">${VAN.utak?(jo?'megvan':'nincs'):''}</b></div>`}).join('')}
utak();if(HELYBEN)fetch('emulatorok').then(r=>r.json()).then(x=>{VAN=x;utak();$('#verzio').textContent='TVC-tár '+x.verzio;
  $('#kpemu').innerHTML=['web','free','win'].filter(e=>e==='web'||VAN[e]).map(e=>`<option value="${e}">${EMU[e].n}</option>`).join('');const k=localStorage.getItem('tvctar.kpemu');if(k==='web'||VAN[k])$('#kpemu').value=k;
  $('#emukeres').hidden=!VAN.win&&!VAN.free;$('#netkiad').hidden=!VAN.kiado;
  $('#kpkart').onchange=e=>{if(e.target.value==='VT-DOS')$('#kpgep').value='64k+'};
  $('#kpemu').onchange=e=>localStorage.setItem('tvctar.kpemu',e.target.value)});

$('#emukeres').addEventListener('click',async()=>{const b=$('#emukeres'),s=b.textContent;b.disabled=true;b.textContent='Keresés…';const r=await kuld('emufriss/megnez',{});b.disabled=false;b.textContent=s;if(r.hiba)return uzen(r.hiba);for(const [e,u] of Object.entries(r))VAN.valtozat[e]=u.most;UJEMU=r;utak();
  const g=Object.keys(r).filter(e=>r[e].gond);if(g.length)uzen(g.map(e=>EMU[e].n).join(' és ')+': gond volt az új változat keresésével.')});
$('#utak').addEventListener('click',async e=>{const b=e.target.closest('[data-emufriss]');if(!b)return;const emu=b.dataset.emufriss;$$('[data-emufriss]').forEach(x=>x.disabled=true);$('#emukeres').disabled=true;b.textContent='Letöltés…';
  const r=await kuld('emufriss/atvesz',{emu});$('#emukeres').disabled=false;if(r.hiba)UJEMU[emu].hiba=r.hiba;else{VAN.valtozat[emu]=r.verzio;UJEMU[emu]={}}utak();uzen(r.hiba||`${EMU[emu].n}: frissítve erre: ${r.verzio}`)});

// --- nézetváltás
const nezet=()=>['lista','szerkeszto','emulatorok'].find(n=>'#'+n===location.hash)||'lista';
function valt(){const n=nezet();$$('.nezet').forEach(e=>e.classList.toggle('be',e.id==='n-'+n));$$('nav a').forEach(a=>a.getAttribute('href')==='#'+n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(n==='szerkeszto'&&(!piszkos||U.id!==A.id&&elhagy()))urlap();scrollTo(0,0)}
addEventListener('hashchange',valt);
function keszitoszuro(){const db=new Map;P.forEach(p=>keszitok(p).forEach(k=>db.set(k,(db.get(k)||0)+1)));
  valaszto($('#v-szkeszito'),{id:'szkeszito',cimke:'Készítő',helyorzo:'Kezdj gépelni',ertek:A.kesz?[A.kesz]:[],lista:[...db].sort((a,b)=>a[0].localeCompare(b[0],'hu')),valt:x=>{A.kesz=x[0]||'';$('#kesztorol').hidden=!A.kesz;ujszures()}})}
$('#kesztorol').addEventListener('click',()=>{const b=$('#szkeszito');b.value='';b.focus();b.blur()});
// --- a GameBase-ből beolvasott gyűjtemény
const GY=typeof GYUJTEMENY!=='undefined';
if(GY){
  const szamol=f=>[...P.reduce((m,p)=>{for(const n of f(p))m.set(n,(m.get(n)||0)+1);return m},new Map)].filter(x=>x[0]&&x[0]!=='Ismeretlen').sort((a,b)=>b[1]-a[1]);
  KESZITOK.splice(0,1/0,...szamol(keszitok));MUFAJOK.splice(0,1/0,...szamol(p=>[p.m]));
  $('#osszeg').textContent=`${P.length} program, ${P.reduce((s,p)=>s+p.v.length,0)} változat.`;$('#osszeg2').textContent='';
}
const hiany=f=>P.filter(f).length;$('#nincsev').textContent=hiany(p=>!p.e);$('#nincskesz').textContent=hiany(p=>p.k==='Ismeretlen');$('#nincsfajl').textContent=hiany(p=>p.v.some(x=>!x.f));
// --- frissítés az internetről: előbb megmutatja, mi változna, és csak jóváhagyás után tölt le
$('#netfriss').hidden=!HELYBEN;
const nevsor=(cim,L)=>L.length?`<details><summary>${cim}: <b>${L.length}</b></summary><p>${L.map(v).join('<br>')}</p></details>`:'';
const F=$('#frissdoboz');let folyik=false;
F.addEventListener('cancel',e=>{if(folyik)e.preventDefault()});$('#fmegse').onclick=()=>F.close();
$('#netfriss').addEventListener('click',async()=>{if(!elhagy())return;const b=$('#netfriss'),s=b.textContent;b.disabled=true;b.textContent='Keresés…';
  const r=await kuld('net/megnez',{});b.disabled=false;b.textContent=s;if(r.hiba)return uzen(r.hiba);
  const van=r.uj.length+r.modosult.length;if(!van)return uzen('A gyűjteményed naprakész.'+(r.megtartva.length?` ${r.megtartva.length} programnál a te módosításod maradt.`:''));
  $('#ftart').innerHTML=nevsor('Új program',r.uj)+nevsor('Módosult',r.modosult)+nevsor('A te módosításod marad',r.megtartva)+`<p>${r.fajl?`Letöltendő: ${r.fajl} fájl.`:'Fájlt nem kell letölteni.'}</p>`;
  $('#fmehet').hidden=false;$('#fmegse').hidden=false;F.showModal()});
$('#fmehet').addEventListener('click',async()=>{folyik=true;$('#fmehet').hidden=$('#fmegse').hidden=true;$('#ftart').innerHTML='<p>Letöltés…</p><progress></progress>';
  const t=setInterval(async()=>{const a=await fetch('net/allas').then(r=>r.json()).catch(()=>null),h=$('#ftart progress');if(a&&a.ossz&&h){h.max=a.ossz;h.value=a.kesz;$('#ftart p').textContent=`Letöltés: ${a.kesz} / ${a.ossz} fájl`}},400);
  const r=await kuld('net/atvesz',{});clearInterval(t);folyik=false;
  const vege=r.hiba||`Átvéve: ${r.uj.length} új, ${r.modosult.length} módosult.`;
  if(r.hiba||!r.kimaradt.length){F.close();return r.hiba?uzen(vege):ujratolt(vege)}
  $('#ftart').innerHTML=`<p>${v(vege)}</p>${nevsor('Kimaradt, mert nem jött le minden fájlja',r.kimaradt)}<p>${r.hibak.map(v).join('<br>')}</p><p>A következő frissítés újra megpróbálja.</p>`;
  $('#fmegse').hidden=false;$('#fmegse').textContent='Rendben';$('#fmegse').onclick=()=>ujratolt(vege)});
$('#kiadgomb').addEventListener('click',async()=>{if(!elhagy())return;const b=$('#kiadgomb');b.disabled=true;$('#kiaderedmeny').textContent='Készül…';const r=await kuld('net/kiad',{});b.disabled=false;
  $('#kiaderedmeny').textContent=r.hiba||`Kész: ${r.fajl} (${r.program} program, ${r.wintvc?'WinTVC '+r.wintvc:'WinTVC nélkül'}).${r.hianyzik.length?' Nincs meg: '+r.hianyzik.join(', '):''}`});
$('#frissites').hidden=!HELYBEN||CSAKWIN;$$('[data-proba]').forEach(b=>b.hidden=HELYBEN);
$('#frissites').addEventListener('click',async()=>{if(!elhagy())return;const b=$('#frissites'),s=b.textContent;b.disabled=true;b.textContent='Beolvasás…';
  const r=await kuld('frissites',{});b.disabled=false;b.textContent=s;if(r.hiba)uzen(r.hiba);else if(!r.megse)r.valtozat?ujratolt(`Átvéve a GameBase-ből: ${r.program} új program, ${r.valtozat} változat.`):uzen('A GameBase-ben nincs új program.')});
const vissza=JSON.parse(sessionStorage.getItem('tvctar')||'null');sessionStorage.removeItem('tvctar');
if(vissza){Object.assign(A,vissza.A);$('#keres').value=A.q;$('#rend').value=A.rend+(A.le?'-':'');$('#nkep').setAttribute('aria-pressed',!A.lista);$('#nlista').setAttribute('aria-pressed',A.lista);$('#kesztorol').hidden=!A.kesz}
if(!P0(A.id))A.id=P[0].id;
A.kep=P0(A.id).v[0].kep||0;keszitoszuro();rajzol();if(!HELYBEN)lelet(PROBA[0]);valt();if(vissza)uzen(vissza.uz);
}
