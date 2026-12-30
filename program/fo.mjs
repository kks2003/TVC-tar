// TVC-tár: az asztali program ablakai. Hálózati kiszolgáló nincs, a lapok saját címekről jönnek, más program nem látja őket:
// - tvctar://tar/ a program lapjai (terv/) és a műveletei (mentés, indítás, frissítés);
// - tvctar://app/emu/ az Ep128web, mellette csak olvasható programfájlok (jatekok/, kiprobal/, fajlok/).
// Az Ep128web az internetről töltődik, ezért külön címen fut: a gyűjteményhez és a műveletekhez akkor sem fér hozzá, ha valaki
// átírja. (Az app azért az övé, mert a beállításai és a mentett lemezei korábban is ezen a címen voltak.)
import {app,BrowserWindow,Menu,dialog,protocol,session,shell,net} from 'electron';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CSOMAG,KULCS,PROBAZIP,UPLOAD,allapot,dokumentum,indit,kiprobal,melleklet,osszes,takarit,zipje} from './inditas.mjs';
import * as KAT from './katalogus.mjs';
import * as NET from './net.mjs';
import * as EMUFRISS from './emufriss.mjs';

const ITT=path.dirname(path.dirname(fileURLToPath(import.meta.url))),CIM='tvctar://tar/',EMUCIM='tvctar://app/emu/';
const EMU='https://kks2003.github.io/Ep128web/';
const PROBA=process.argv.includes('--proba');
const IKON=path.join(ITT,'ikon','tvctar.png');
const TIPUS={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.gif':'image/gif','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm','.json':'application/json','.webmanifest':'application/manifest+json'};
const NINCS=new Response('Nincs ilyen fájl.',{status:404});

app.commandLine.appendSwitch('lang','hu');   // az Ep128web is magyarul induljon
protocol.registerSchemesAsPrivileged([{scheme:'tvctar',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,codeCache:true}}]);

// a program lapján csak a saját kódja futhat, és másik cím nem ágyazhatja be, nem olvashatja
const VEDELEM={'content-security-policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://i.ytimg.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'cross-origin-resource-policy':'same-origin','x-content-type-options':'nosniff'};
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json'}});
async function inditas(k){
  if(k.method!=='POST')return NINCS.clone();
  try{await indit(await k.json());return json({jo:true})}catch(e){return json({hiba:e.message})}
}
// az új programok átvétele a GameBase-ből; ha nincs meg a mappája, meg kell mutatni
async function frissit(){
  if(process.platform!=='win32')throw Error('A GameBase adatbázisát csak Windowson tudom beolvasni.');
  let gb=KAT.gbHely();
  if(!gb||!existsSync(gb)){const v=await dialog.showOpenDialog({title:'Hol van a TVC-s GameBase? (Az a mappa, amelyikben az .mdb fájl van.)',properties:['openDirectory']});if(v.canceled)return {megse:true};gb=v.filePaths[0]}
  return KAT.atvesz(gb);
}
const muvelet=f=>async k=>{if(k.method!=='POST')return NINCS.clone();try{return json(await f(k)||{jo:true})}catch(e){return json({hiba:e.message})}};
const MENT={mentes:KAT.ment,torles:KAT.torol,atnevezes:KAT.atnevez};
let sor=Promise.resolve();   // a katalógus írásai egymás után
const sorban=f=>k=>sor=sor.then(()=>f(k));
const IRO=Object.fromEntries(Object.entries(MENT).map(([n,f])=>[n,sorban(muvelet(async k=>f(await k.json())))]));
IRO.feltoltes=muvelet(async k=>{const q=new URL(k.url).searchParams,b=Buffer.from(await k.arrayBuffer());if(!b.length||b.length>2**27)throw Error('A fájl üres vagy túl nagy.');return {nev:await KAT.felvesz(q.get('fajta'),q.get('nev')||'',b)}});
IRO.kiprobal=muvelet(async k=>{const b=Buffer.from(await k.arrayBuffer());if(!b.length||b.length>2**27)throw Error('A fájl üres vagy túl nagy.');return kiprobal(Object.fromEntries(new URL(k.url).searchParams),b)});
IRO.frissites=sorban(muvelet(frissit));
IRO['emufriss/megnez']=sorban(muvelet(EMUFRISS.megnez));IRO['emufriss/atvesz']=sorban(muvelet(async k=>EMUFRISS.frissit((await k.json()).emu)));
IRO['net/megnez']=sorban(muvelet(NET.megnez));IRO['net/atvesz']=sorban(muvelet(NET.atvesz));
IRO['net/kiad']=sorban(muvelet(async()=>{const o=await NET.kiad(UPLOAD,KULCS);shell.showItemInFolder(o.fajl);return o}));
const MELLEKLET=muvelet(async k=>{const {id,i,val}=await k.json(),h=await shell.openPath(val===undefined?melleklet(id,i):await dokumentum(id,val,i));if(h)throw Error(h)});
// a gyűjteményt szkriptként más cím is betölthetné, ezért csak az olvassa, aki tudja a jelet; azt csak a saját lapunk kapja meg
const JEL='?'+randomUUID(),JELES=/^(adatok|lemezek)\.js$/;
async function helyi(ut){
  const js=ut==='adatok.js'?KAT.adatokJs():ut==='lemezek.js'?KAT.lemezekJs():null;if(js)return new Response(js,{headers:{'content-type':TIPUS['.js'],'cache-control':'no-store'}});
  if(ut.startsWith('kiprobal/')){const b=PROBAZIP.get(ut.slice(9));return b?new Response(b,{headers:{'content-type':'application/octet-stream'}}):NINCS.clone()}
  if(ut.startsWith('jatekok/'))try{return new Response(await zipje(ut.slice(8)),{headers:{'content-type':'application/octet-stream'}})}catch{return NINCS.clone()}
  const kf=/^(kepek|mellekletek)\/([^/]+)$/.exec(ut);
  if(kf&&KAT.TIPUSOK.kepek.test(ut))try{return new Response(await fs.readFile(KAT.hol(kf[1],kf[2])),{headers:{'content-type':TIPUS[path.extname(ut).toLowerCase()]}})}catch{}
  if(!ut||ut==='index.html')return new Response((await fs.readFile(path.join(ITT,'terv','index.html'),'utf8')).replace(/src="((?:adatok|lemezek)\.js)"/g,`src="$1${JEL}"`),{headers:{'content-type':TIPUS['.html'],'cache-control':'no-store'}});
  const [gyoker,nev]=ut.startsWith('fajlok/')?['fajlok',ut.slice(7)]:['terv',ut||'index.html'];
  const alap=path.join(ITT,gyoker),f=path.join(alap,nev);
  if(!f.startsWith(alap+path.sep))return NINCS.clone();
  try{return new Response(await fs.readFile(f),{headers:{'content-type':TIPUS[path.extname(f).toLowerCase()]||'application/octet-stream'}})}
  catch{return NINCS.clone()}
}
const EMUALAP=`<script>for(const [k,x] of [['tvcAutorun','1'],['tvcDiskAction','load']])if(localStorage.getItem('ep128web.'+k)===null)localStorage.setItem('ep128web.'+k,x)</script>`;
// az emulátor mindig a legfrissebb; internet nélkül a legutóbb letöltött, vagy a program mellé csomagolt (emulatorok/ep128web) indul
async function emulator(ut){
  const mappa=path.join(app.getPath('userData'),'ep128web'),nev=ut.split('?')[0]||'index.html',f=path.join(mappa,nev);
  if(!f.startsWith(mappa+path.sep))return NINCS.clone();
  // magától induljon a kiválasztott program (lemezről LOAD "*"-gal), amíg az emulátorban ki nem kapcsolják
  const valasz=(b,tipus)=>new Response(nev==='index.html'?b.toString('utf8').replace('<head>','<head>'+EMUALAP):b,{headers:{'content-type':tipus}});
  try{
    const r=await net.fetch(new URL(ut,EMU).href,{signal:AbortSignal.timeout(20000)});
    if(!r.ok)return new Response('',{status:r.status});
    const b=Buffer.from(await r.arrayBuffer()),tipus=r.headers.get('content-type')||'application/octet-stream';
    fs.mkdir(path.dirname(f),{recursive:true}).then(()=>Promise.all([fs.writeFile(f,b),fs.writeFile(f+'.tipus',tipus)])).catch(()=>{});
    return valasz(b,tipus);
  }catch{
    try{return valasz(await fs.readFile(f),await fs.readFile(f+'.tipus','utf8'))}catch{}
    try{return valasz(await fs.readFile(path.join(CSOMAG,'emulatorok','ep128web',nev)),TIPUS[path.extname(nev).toLowerCase()]||'application/octet-stream')}
    catch{return new Response('<meta charset="utf-8"><p>Az Ep128web első indításához internetkapcsolat kell.</p>',{status:502,headers:{'content-type':'text/html; charset=utf-8'}})}
  }
}

const ablak=o=>({width:1440,height:900,minWidth:380,minHeight:500,icon:IKON,backgroundColor:'#0b4f55',autoHideMenuBar:true,show:!PROBA,...o,
  webPreferences:{autoplayPolicy:'no-user-gesture-required',backgroundThrottling:!PROBA,offscreen:PROBA}});   // rejtett ablakban nincs képfrissítés, ami az emulátort hajtaná
function nyit(){
  const a=new BrowserWindow(ablak({title:'TVC-tár'}));
  a.loadURL(CIM);
  if(PROBA)a.webContents.setAudioMuted(true);
  return a;
}
// a lap a betöltés után köti be a gombjait, ezt megvárjuk (legfeljebb 10 másodpercig)
const GOMB=`(async()=>{for(let i=0;i<100;i++){if(document.getElementById('tb-full')?.onclick)return true;await new Promise(r=>setTimeout(r,100))}return false})()`;
// az emulátor saját ablakot kap, minden más cím a rendes böngészőben nyílik meg
app.on('web-contents-created',(_,w)=>{
  // a lap teljes képernyőre váltó gombja csak kattintásra működik, ezért azt nyomjuk meg
// (a címet az induláskor nézzük meg, mert az Ep128web betöltés közben átírja)
  let teljes=false;
  w.on('did-start-navigation',e=>{if(e.isMainFrame&&!e.isSameDocument)teljes=e.url.startsWith(EMUCIM+'?teljes')});
  w.on('did-finish-load',()=>{if(teljes)w.executeJavaScript(GOMB).then(jo=>jo&&w.executeJavaScript("document.getElementById('tb-full').click()",true)).catch(()=>{})});
  w.setWindowOpenHandler(({url})=>{
    if(url.startsWith(EMUCIM))return {action:'allow',overrideBrowserWindowOptions:ablak({title:'Ep128web',width:1200,height:900,backgroundColor:'#1b1f45'})};
    if(/^https?:/.test(url))shell.openExternal(url);
    return {action:'deny'};
  });
  w.on('will-prevent-unload',e=>{if(!dialog.showMessageBoxSync({type:'question',message:'A módosításaid nincsenek elmentve. Eldobod őket?',buttons:['Eldobom','Mégse'],defaultId:1,cancelId:1,noLink:true}))e.preventDefault()});
  w.on('will-navigate',e=>{if(!e.url.startsWith(w.getURL().startsWith(CIM)?CIM:EMUCIM)){e.preventDefault();if(/^https?:/.test(e.url))shell.openExternal(e.url)}});
});

// --proba: láthatatlanul elindítja a Zenegépet az Ep128webben, és a kilépési kód mondja meg, sikerült-e
async function proba(a){
  const var_=(w,js)=>w.webContents.executeJavaScript(js,true);
  const emu=new Promise(j=>app.once('browser-window-created',(_,w)=>j(w)));
  await new Promise(j=>a.webContents.once('did-finish-load',j));
  await var_(a,`document.querySelector('#programok [data-id=zenegep]').click();document.querySelector('.start').click()`);
  const w=await emu;w.webContents.setAudioMuted(true);
  await new Promise(j=>w.webContents.once('did-finish-load',j));
  return var_(w,`(async()=>{while(!(window.ep&&ep.state().ready))await new Promise(r=>setTimeout(r,200));await ep.waitText('41 program',{timeout:40000});
    return {helyek:ep.state().tvcSlots,elso:ep.screenText().split('\\n').find(x=>x.trim()).trim()}})()`);
}

// --proba <mappa> <azonosító:változat>…: ezeket indítja el az Ep128webben, és a képüket a mappába menti (egyszerre legfeljebb kettőt)
async function probak(a,mappa,L){
  await new Promise(j=>a.webContents.once('did-finish-load',j));
  const W=[];
  for(const s of L){
    const [id,val=0]=s.split(':'),emu=new Promise(j=>app.once('browser-window-created',(_,w)=>j(w)));
    await a.webContents.executeJavaScript(`document.querySelector('#programok [data-id="${id}"]').click();(r=>{if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}})(document.querySelector('[name=val][value="${val}"]'));document.querySelector('.start').click()`,true);
    const w=await emu;w.webContents.setAudioMuted(true);W.push([s,w]);
  }
  await new Promise(r=>setTimeout(r,35000));
  for(const [s,w] of W)await fs.writeFile(path.join(mappa,s.replace(':','_')+'.png'),(await w.webContents.capturePage()).toPNG());
  return W.length+' kép';
}

if(!PROBA&&!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{const a=BrowserWindow.getAllWindows()[0];if(a){if(a.isMinimized())a.restore();a.focus()}});
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
  app.whenReady().then(async()=>{
    if(process.platform!=='darwin')Menu.setApplicationMenu(null);
    protocol.handle('tvctar',async k=>{
      const u=new URL(k.url),ut=decodeURIComponent(u.pathname).slice(1),olvas=k.method==='GET';
      if(u.host==='app')return !olvas?NINCS.clone():ut.startsWith('emu/')?emulator(ut.slice(4)+u.search):/^(jatekok|kiprobal|fajlok)\//.test(ut)?helyi(ut):NINCS.clone();
      if(u.host!=='tar'||!olvas&&k.headers.get('x-tvctar')!=='1'||JELES.test(ut)&&u.search!==JEL)return NINCS.clone();   // ilyen fejlécet másik cím lapja nem küldhet
      const r=await(ut==='emulatorok'?EMUFRISS.valtozatok().catch(()=>({})).then(valtozat=>json({...allapot(),valtozat})):ut==='net/allas'?json(NET.allas):ut==='indit'?inditas(k):Object.hasOwn(IRO,ut)?IRO[ut](k):ut==='melleklet'?MELLEKLET(k):helyi(ut));
      for(const [n,x] of Object.entries(VEDELEM))r.headers.set(n,x);return r});
    // kamera, mikrofon, helymeghatározás stb. egyik ablaknak sem kell
    const ENGEDELY=['fullscreen','pointerLock','clipboard-sanitized-write'];
    session.defaultSession.setPermissionRequestHandler((_,mi,valasz)=>valasz(ENGEDELY.includes(mi)));
    session.defaultSession.setPermissionCheckHandler((_,mi)=>ENGEDELY.includes(mi));
    // --gyujtemeny <GameBase mappa>: az új programok átvétele ablak nélkül
    const gb=process.argv.indexOf('--gyujtemeny');
    if(gb>0)try{const o=await KAT.atvesz(process.argv[gb+1]);console.log(JSON.stringify(o,null,1));return app.exit(0)}catch(e){console.log('HIBA:',e.message);return app.exit(1)}
    // --kiadas: a tvc.homeserver.hu-ra feltöltendő katalogus.json az upload mappába, ablak nélkül
    if(process.argv.includes('--kiadas'))try{console.log(JSON.stringify(await NET.kiad(UPLOAD,KULCS)));return app.exit(0)}catch(e){console.log('HIBA:',e.message);return app.exit(1)}
    const lista=process.argv.indexOf('--parancsok');
    if(lista>0){await fs.writeFile(process.argv[lista+1],JSON.stringify(await osszes(),null,1));return app.exit(0)}
    // --takarit: a programok/ kibontott másolatainak törlése most, a fél nap kivárása nélkül
    if(process.argv.includes('--takarit')){const L=await takarit(0);console.log('TÖRÖLVE:',L.length);return app.exit(0)}
    if(!PROBA)setTimeout(()=>takarit().catch(()=>{}),5000);
    const a=nyit();
    app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)nyit()});
    if(PROBA){
      const ido=setTimeout(()=>{console.log('PRÓBA: letelt az idő');app.exit(1)},75000);
      const kik=process.argv.slice(process.argv.indexOf('--proba')+1).filter(x=>!x.startsWith('--'));
      (kik.length>1?probak(a,kik[0],kik.slice(1)):proba(a)).then(e=>{console.log('PRÓBA: rendben',JSON.stringify(e));app.exit(0)},e=>{console.log('PRÓBA: hiba',e.message);app.exit(1)}).finally(()=>clearTimeout(ido));
    }
  });
}
