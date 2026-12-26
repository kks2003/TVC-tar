// A WinTVC és a freeTVC indítása. Ugyanezt a kódot használja a felület (a parancs kiírására)
// és a program/fo.mjs (a tényleges indításra), így mindig az indul, ami a képernyőn látszik.
// x: változat {f,gep,kell,jobb}; K: a bedugott bővítők; fajl: az indítandó fájl útja;
// o: a freeTVC-nek előkészített fájlok (l. program/inditas.mjs), a képernyőn csak a nevük látszik
const FAJLTIPUS=f=>f.split('.').pop().toLowerCase();
// Amit az emulátor nem tud elindítani: a TTP-t és a BASIC szabad memóriájánál nagyobb CAS-t (x.nagy) csak a WinTVC tölti be,
// az Ep128webben pedig nincs VT-DOS kazetta
const NEMNYIT={win:()=>false,free:x=>FAJLTIPUS(x.f)==='ttp'||!!x.nagy,web:x=>FAJLTIPUS(x.f)==='ttp'||!!x.nagy||!!x.dos};
const LEMEZES=k=>k==='dsk'||k==='img';
function emuParancs(e,x,K,fajl,o={}){
  const k=j=>K.includes(j),t=FAJLTIPUS(x.f),lemez=LEMEZES(t),plusz=x.gep==='64k+';
  // WinTVC, a GameBase indítószkriptje (wintvc.txt) nyomán, a kipróbáláskor ezzel kiegészítve:
  // - a különálló fájlokból álló programok a FILEIO kártyáról töltik a folytatást;
  // - a hangkártya és a GameCard indulóképe megállítaná az automatikus betöltést, ezért az -ures ROM-ok kerülnek be;
  // - a VT-DOS kazettája parancssort indít, ezért csak a VT-DOS alatt futó programokhoz kell (x.dos); az UPM-hez a program neve is (o.nev).
  // x.nev: a lemez nem első programja indul; x.fekete: fekete-fehér képernyőre készült
  if(e==='win'){
    const a=[plusz?'/m64p':'/m64',...x.fekete?['/f']:[]];
    // /i0–/i3: a négy kártyahely (a leírása nem említi; a sima /i mindig a 0.-ba tesz). Mindet megadjuk, az üreset is,
    // mert a WinTVC megjegyzi a legutóbbi kártyákat.
    [k('UPM')?'hbf-UPM.rom':lemez?'hbf.rom':t==='cas'?'tvcfileio.rom':'',k('Multichip')?'sndmx-ures.bin':'',
      k('GameCard')?t==='bin'?'TVC-GameCard-r1229.bin':'gamecard-ures.bin':'',''].forEach((f,i)=>a.push('/i'+i,f));
    if(x.upmc)a.push('/d',fajl,'/c','upm.crt');   // UPM cartridge: RETURN-re vár, aztán parancssor
    else if(x.dos)a.push('/d',fajl,'/c','VTDOS12.crt');   // ebben a sorrendben, /a nélkül; másképp BASIC-ben marad
    else if(lemez)a.push('/d',fajl,'/a',...k('UPM')?[o.nev||'NÉV']:x.nev?[x.nev]:[]);else if(t==='crt')a.push('/c',fajl);else if(t!=='bin')a.push(fajl);
    return a;
  }
  // freeTVC. A kipróbáláskor derült ki:
  // - a 256k++ magához veszi a LOAD-ot, ezért mellette nem a lemezkártya olvas: a lemezről kibontott fájl indul (o.cas);
  // - a kártya programjai a saját meghajtójukról (pendrive) töltenek, ez a program mappája (o.mappa);
  // - a GameCard saját menüje megállítaná az indulást, ezért csak a kártya-ROM indításakor kerül bele a ROM-ja;
  // - UPM alól a freeTVC nem tud magától indítani, ezért a LOAD-ot egy szkript gépeli be (o.szkript).
  const a=['--preset',plusz?'64k+-2.2':'64k-1.2'],k256=k('256k++');
  if(k256)a.push('--card256','0','--card256-usb',o.mappa||'.');
  if(k('Multichip'))a.push('--multichip','1');
  if(k('GameCard'))a.push('--gamecard','2',...t==='bin'?[]:['--gamecard-rom','roms/gamecard-ures.rom']);
  if(k('2dfx'))a.push('--2dfx','3');
  if(x.upmc)a.push('--cart','roms/upm.rom');
  if(k('UPM'))a.push('--disk-card','--disk-rom','roms/hbf-UPM.rom','--disk','A:'+fajl,'--moncommands',o.szkript||'upm.txt');
  else if(x.dos)a.push('--cart','roms/vtdos12.rom','--disk-card','--disk-rom','1.2','--disk','A:'+fajl);
  else if(x.nev&&lemez)a.push('--disk-card','--disk','A:'+fajl,'--moncommands',o.szkript||'inditas.txt');
  else if(t==='crt')a.push('--cart',fajl);
  else if(t!=='bin')a.push('--autostart',k256&&lemez?o.cas||x.f.replace(/\.\w+$/,'.CAS'):fajl);
  return a;
}
