// Gépelésre szűkülő választó. tobb: több érték is választható (címkékként jelennek meg).
// javit(régi, új): ha van, a lista elemei átnevezhetők, a frissen felvettek törölhetők is.
// Kis- és nagybetű, ékezet nem számít; több szót bármilyen sorrendben megtalál.
function valaszto(hely,{id,cimke,lista,ertek=[],tobb=false,uj='',mutat=s=>s,helyorzo='',tisztit=s=>s,valt=()=>{},javit}){
  const sima=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const E=(t,o='',szo='')=>{const e=document.createElement(t);if(o)e.className=o;if(szo)e.textContent=szo;return e};
  let V=[...ertek],nyitva=false,akt=0,T=[];
  const cim=E('label','',cimke),doboz=E('div','vdoboz'),be=E('input'),ul=E('ul','vlista');
  cim.htmlFor=be.id=id;ul.id=id+'-lista';be.placeholder=helyorzo;be.autocomplete='off';
  for(const [k,x] of Object.entries({role:'combobox','aria-autocomplete':'list','aria-expanded':'false','aria-controls':ul.id}))be.setAttribute(k,x);
  ul.setAttribute('role','listbox');ul.setAttribute('aria-label',cimke);ul.hidden=true;
  hely.classList.add('valaszto');hely.replaceChildren(cim,doboz,ul);
  const alap=()=>tobb?'':V[0]?mutat(V[0]):'';
  function cimkek(){
    doboz.replaceChildren(...(tobb?V.map(x=>{const c=E('span','vcimke',mutat(x)),b=E('button','','×');b.type='button';b.setAttribute('aria-label',mutat(x)+' törlése');
      b.onclick=()=>{V=V.filter(y=>y!==x);cimkek();be.focus();valt(V)};c.append(b);return c}):[]),be);
    be.value=alap();
  }
  function kiemel(szoveg,szavak){
    const li=E('span'),s=sima(szoveg);if(s.length!==szoveg.length||!szavak.length){li.textContent=szoveg;return li}
    const jel=new Uint8Array(s.length);szavak.forEach(w=>{const i=s.indexOf(w);if(i>=0)jel.fill(1,i,i+w.length)});
    for(let i=0;i<s.length;){let j=i;while(j<s.length&&jel[j]===jel[i])j++;li.append(jel[i]?E('mark','',szoveg.slice(i,j)):szoveg.slice(i,j));i=j}
    return li;
  }
  const muvelet=(nev,n,f)=>{const b=E('button','vmuv',nev);b.type='button';b.tabIndex=-1;b.setAttribute('aria-label',mutat(n)+': '+nev.toLowerCase());b.onclick=e=>{e.stopPropagation();f()};return b};
  function torol(n){lista.splice(lista.findIndex(x=>x[0]===n),1);if(V.includes(n)){V=V.filter(x=>x!==n);valt(V)}const q=be.value;cimkek();if(tobb)be.value=q;be.focus();nyitva=true;rajz()}
  function javito(li,n){
    const m=E('input','vjavit'),kesz=()=>{const u=tisztit(m.value.trim());be.focus();if(u&&u!==n){
        const i=lista.findIndex(x=>x[0]===n),j=lista.findIndex(x=>x[0]===u);   // már létező névre javítva a kettő összeolvad
        if(j<0)lista[i][0]=u;else{lista[j][1]=(+lista[j][1]||0)+(+lista[i][1]||0)||'új';lista.splice(i,1)}
        V=[...new Set(V.map(x=>x===n?u:x))];javit(n,u);valt(V)}
      cimkek();nyitva=true;rajz()};
    m.value=mutat(n);m.setAttribute('aria-label',mutat(n)+' új neve');m.onclick=e=>e.stopPropagation();m.onpointerdown=e=>e.stopPropagation();
    m.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();kesz()}if(e.key==='Escape'){e.preventDefault();be.focus();rajz()}};
    m.onblur=e=>{if(!hely.contains(e.relatedTarget))zar()};
    li.onclick=null;li.replaceChildren(m,muvelet('Kész',n,kesz));m.focus();m.select();
  }
  function rajz(){
    const q=be.value===alap()?'':be.value.trim(),sz=sima(q).split(/[\s/]+/).filter(Boolean);
    T=lista.filter(([n])=>sz.every(w=>sima(mutat(n)).includes(w))).map(([n,db])=>({n,db}));
    const elol=n=>sz.filter(w=>(' '+sima(n).replace(/[^a-z0-9]+/g,' ')).includes(' '+w)).length;   // a szó elején egyezők előre
    if(sz.length)T.sort((a,b)=>elol(b.n)-elol(a.n));
    if(uj&&q&&!lista.some(([n])=>sima(n)===sima(tisztit(q))))T.push({n:tisztit(q),uj:true});
    akt=Math.min(akt,Math.max(0,T.length-1));
    ul.replaceChildren(...T.map((t,i)=>{const li=E('li',t.uj?'vuj':'');li.id=id+'-'+i;li.setAttribute('role','option');li.setAttribute('aria-selected',i===akt);
      li.append(t.uj?E('span','',uj+': '+mutat(t.n)):kiemel(mutat(t.n),sz));if(tobb&&V.includes(t.n))li.append(E('b','','kiválasztva'));else if(t.db)li.append(E('b','',t.db));if(javit&&!t.uj)li.append(muvelet('Javítás',t.n,()=>javito(li,t.n)),...(t.db==='új'?[muvelet('Törlés',t.n,()=>torol(t.n))]:[]));
      li.onpointerdown=e=>e.preventDefault();li.onclick=()=>kivalaszt(i);return li}));
    if(!T.length)ul.append(E('li','vures','Nincs ilyen a listában.'));
    ul.hidden=!nyitva;be.setAttribute('aria-expanded',nyitva);
    if(nyitva&&T.length){be.setAttribute('aria-activedescendant',id+'-'+akt);const a=ul.children[akt];if(a.offsetTop<ul.scrollTop)ul.scrollTop=a.offsetTop;else if(a.offsetTop+a.offsetHeight>ul.scrollTop+ul.clientHeight)ul.scrollTop=a.offsetTop+a.offsetHeight-ul.clientHeight}
    else be.removeAttribute('aria-activedescendant');
  }
  const zar=()=>{nyitva=false;be.value=alap();rajz()};
  function kivalaszt(i){const t=T[i];if(!t)return;if(t.uj)lista.push([t.n,'új']);V=tobb?[...new Set([...V,t.n])]:[t.n];akt=0;cimkek();nyitva=false;rajz();be.focus();valt(V)}
  const nyit=()=>{if(!nyitva){nyitva=true;akt=0;if(!tobb)be.select();rajz()}};
  be.onclick=nyit;be.oninput=()=>{nyitva=true;akt=0;rajz()};be.onblur=e=>{if(hely.contains(e.relatedTarget))return;if(!tobb&&!be.value.trim()&&V.length){V=[];valt(V)}zar()};
  doboz.onclick=e=>{if(e.target===doboz)be.focus(),nyit()};
  be.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!nyitva)return nyit();akt=(akt+(e.key==='ArrowDown'?1:-1)+T.length)%(T.length||1);rajz()}
    else if(e.key==='Enter'){e.preventDefault();if(nyitva)kivalaszt(akt);else nyit()}
    else if(e.key==='F2'&&javit&&nyitva&&T[akt]&&!T[akt].uj){e.preventDefault();javito(ul.children[akt],T[akt].n)}
    else if(e.key==='Escape'&&nyitva){e.preventDefault();zar()}
    else if(e.key==='Backspace'&&tobb&&!be.value&&V.length){V.pop();cimkek();rajz();valt(V)}
  };
  cimkek();
}
