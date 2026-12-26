"""TVC-weboldal: a tvc.homeserver.hu programoldalainak elkészítése a TVC-tár adataiból.

A TVC-tár gyujtemeny/katalogus.json fájljából elkészíti a tvc_programok_0.html … tvc_programok_z.html oldalakat magyarul (html/)
és angolul (en/html/), és átírja a darabszámot a tvc_programok.html főoldalon. Mást nem ír, a zipekhez és a képekhez nem nyúl.
Az angol szövegek a weboldal html/galeria/data/games_en.json fájljából jönnek, az ott hiányzó leírások a program melletti
leirasok_en.json-ból (magyar szöveg: angol szöveg).

Ablak nélkül: python TVC-weboldal.pyw <TVC-tár mappája> <weboldal mappája>
"""
import json
import os
import re
import sys
import unicodedata
from html import escape
from urllib.parse import quote

ITT = os.path.dirname(os.path.abspath(__file__))
BEALLITAS = os.path.join(ITT, 'beallitas.json')
SAJAT_EN = os.path.join(ITT, 'leirasok_en.json')
BETUK = '0ABCDEFGHIJKLMNOPQRSTUVWXYZ'
EMU = 'https://kks2003.github.io/Ep128web/'
LETOLT = 'https://tvc.homeserver.hu/dl.php?file='


# ---------------------------------------------------------------- szövegek
def egysor(s):
    return re.sub(r'\s+', ' ', s).strip()


def mufajkulcs(s):
    """A GameBase műfaja („Demo - Kép/Animáció”) a TVC-tár alakjában („Demo/Kép, animáció”)."""
    ki = []
    for r in (r.strip() for r in s.split(' - ')):
        if r and not re.match(r'\[?nem kategoriz', r, re.I):
            r = re.sub(r'/(\S)', lambda m: ', ' + m[1].lower(), r)
            ki.append(r[0].upper() + r[1:])
    return '/'.join(ki)


# a változatok nevében előforduló kifejezések; a hosszabbak elöl
VALTOZAT = [
    ('eredeti kazettás verzió - 8 játék', 'original tape version - 8 games'), ('eredeti kazettás verzió', 'original tape version'),
    ('eredeti 1 bites wav', 'original 1-bit wav'), ('eredeti ttp verzió', 'original ttp version'), ('kazettán futó verzió', 'runs from tape'),
    ('csak UPM alatt fut', 'runs only under UPM'), ('választható pálya', 'selectable level'), ('eredeti kazettás', 'original tape'),
    ('eredeti kazetta', 'original tape'), ('kazettás verzió', 'tape version'), ('lemezes verzió', 'disk version'), ('eredeti wav', 'original wav'),
    ('8 bites hang', '8-bit sound'), ('14 zenével', 'with 14 songs'), ('Kártya-ROM', 'Card ROM'), ('egérrel is', 'mouse support'),
    ('Fájlokban', 'As files'), ('252 fájl', '252 files'), ('Traineres', 'Trainer'), ('Alapváltozat', 'Standard version'), ('tömörített', 'compressed'),
    ('örökélet', 'infinite lives'), ('kazettás', 'tape'), ('lemezes', 'disk'), ('magnós', 'tape'), ('feltört', 'cracked'), ('hibás', 'faulty'),
    ('javított', 'fixed'), ('eredeti', 'original'), ('teszt', 'test'), ('joy', 'joystick')]
NYELV = {'Magyar': 'Hungarian', 'Angol': 'English', 'Német': 'German'}

SZOVEG = {
    'hu': dict(cim='Játékok - {} - Videoton TVC', leir='Letölthető Videoton TVC játékok és programok a(z) {} betűnél.', olyan=' Olyan szoftverekkel, mint: {}.',
               kulcs='Videoton TVC, TV-Computer, játékok, letöltés, programok, {} betű', vissza='Vissza a Programok főoldalra', h1='Letölthető programok: {}',
               darab='Összesen: {} program, {} változatban', keszito='Készítette:', tipus='Típus:', nyelv='Nyelv:', gep='Eredeti gép:', kell='Kell hozzá:',
               jobb='Kihasználja:', ismeretlen='Ismeretlen', le='Letöltés', emu='Indítás az emulátorban',
               emut='Megnyitja a webes emulátort a megfelelő géppel, és betölti a programot',
               fooldal='Összesen {} program, {} letölthető változatban', css='../style.css', kep='gamepic/', zip='gamezip/', lemez='pic/disk.jpg'),
    'en': dict(cim='Games - {} - Videoton TVC', leir='Downloadable Videoton TVC games and programs starting with {}.', olyan=' Includes software such as: {}.',
               kulcs='Videoton TVC, TV-Computer, games, download, programs, letter {}', vissza='Back to Programs main page', h1='Downloadable Programs: {}',
               darab='Total: {} programs in {} versions', keszito='Created by:', tipus='Type:', nyelv='Language:', gep='Original machine:', kell='Requires:',
               jobb='Supports:', ismeretlen='Unknown', le='Download', emu='Launch in emulator',
               emut='Opens the web emulator with the appropriate machine and loads the program',
               fooldal='Total: {} programs in {} downloadable versions', css='../../style.css', kep='../../html/gamepic/', zip='../../html/gamezip/', lemez='../../html/pic/disk.jpg')}


class Forditas:
    def __init__(self, adat):
        self.mufaj = {mufajkulcs(k): v for k, v in adat.get('types', {}).items()}
        self.leiras = {egysor(k): v for k, v in adat.get('descs', {}).items()}
        self.hianyzik = []

    def tipus(self, m):
        return self.mufaj.get(m, m.replace('/', ' - '))

    def szoveg(self, p):
        ki = []
        for r in filter(None, (r.strip() for r in p['l'].split('\n\n'))):
            f = self.leiras.get(egysor(r))
            if f is None and p['c'] not in self.hianyzik:
                self.hianyzik.append(p['c'])
            ki.append(f or r)
        return '\n\n'.join(ki)


def valtozat_en(s):
    for hu, en in VALTOZAT:
        s = re.sub(r'(?<!\w)' + re.escape(hu) + r'(?!\w)', en, s, flags=re.I)
    return s


# ---------------------------------------------------------------- adatok
def beolvas(tar):
    for f in (os.path.join(tar, 'gyujtemeny', 'katalogus.json'), os.path.join(tar, 'katalogus.json')):
        if os.path.isfile(f):
            with open(f, encoding='utf-8') as be:
                return [p for p in json.load(be)['programok'] if not p.get('helyi')]
    raise ValueError('Ebben a mappában nincs TVC-tár: ' + tar)


def sima(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()


def betu(cim):
    c = sima(re.sub(r'^\$ ?', '', cim))[:1].upper()
    return c if c in BETUK[1:] and c else '0'


def kepfajl(n):
    return n if re.search(r'\.(gif|png|jpe?g|webp)$', n, re.I) else n + '.gif'


def emulator(v):
    """A webes emulátor hivatkozása, ugyanaz, mint a TVC-tárban (terv/terv.js, weblink), és a VT-DOS lemezek
    a VT-DOS kazettás gépen indulnak; None, ha ott nem futtatható."""
    zipnev, f, gep = v[1], v[2], v[5]
    igeny, jobb, m = (list(v[6:9]) + [None] * 3)[:3]
    m, tip = m or {}, f.rsplit('.', 1)[-1].lower()
    if not f or tip in ('ttp', 'bin') or m.get('nagy'):
        return None
    k = [*(igeny or []), *(jobb or [])]
    s = [6 if 'UPM' in k else 1 if tip == 'dsk' or 'VT-DOS' in k else 2, 4 if 'Multichip' in k else 0, 3 if 'GameCard' in k else 0, 5 if '256k++' in k else 0]
    q = lambda x: quote(x, safe='')
    return (f"{EMU}#m={'tvc64p-22-vtdoscart' if m.get('dos') else 'tvc64p-22' if gep == '64k+' else 'tvc64-12'}&s={','.join(map(str, s))}&fx={int('2dfx' in k)}"
            f"&url={q(LETOLT + q(zipnev))}&n={q(zipnev)}" + ('&start=' + q(f) if tip == 'cas' else ''))


# ---------------------------------------------------------------- oldalak
STILUS = """
        .abc-nav { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 25px; background: #333; padding: 12px; border-radius: 6px; }
        .abc-nav a { display: inline-block; width: 32px; height: 32px; line-height: 32px; text-align: center; background: #555; color: #fff; text-decoration: none; font-weight: bold; border-radius: 4px; font-size: 0.9em; }
        .abc-nav a:hover, .abc-nav a.active { background: #48ff00; color: #000; }

        .game-item { background: #fff; color: #333; border-radius: 8px; margin-bottom: 40px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.2); border: 1px solid #ddd; }
        .game-header { background: linear-gradient(90deg, #1a1a1a 0%, #333 100%); color: #48ff00; padding: 15px 25px; display: flex; justify-content: space-between; align-items: center; gap: 15px; border-bottom: 3px solid #48ff00; }
        .game-header h2 { margin: 0; font-size: 1.4em; letter-spacing: 1.5px; color: #48ff00 !important; text-shadow: 0 0 10px rgba(72, 255, 0, 0.4); text-transform: uppercase; }
        .game-header span { font-weight: bold; background: rgba(72, 255, 0, 0.1); color: #48ff00; padding: 4px 12px; border: 1px solid rgba(72, 255, 0, 0.3); border-radius: 20px; font-size: 0.85em; }

        .game-body { padding: 20px; display: flex; gap: 25px; flex-wrap: wrap; }
        .game-info { flex: 2; min-width: min(300px, 100%); }
        .game-images { flex: 1.2; min-width: min(280px, 100%); display: flex; flex-direction: column; gap: 12px; align-items: center; }

        .main-thumb { width: 100%; max-width: 360px; height: auto; border: 2px solid #444; border-radius: 6px; cursor: zoom-in; box-shadow: 0 4px 12px rgba(0,0,0,0.3); background: #000; transition: transform 0.2s; }
        .main-thumb:hover { transform: scale(1.02); }
        .extra-thumbs { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 5px; }
        .extra-thumbs img { width: 100px; height: 75px; object-fit: cover; border: 2px solid #eee; border-radius: 4px; cursor: zoom-in; opacity: 0.9; transition: all 0.2s; background: #000; }
        .extra-thumbs img:hover { opacity: 1; border-color: #48ff00; transform: translateY(-2px); }

        .meta-grid { display: grid; grid-template-columns: auto 1fr; gap: 10px; margin-bottom: 20px; }
        .meta-label { font-weight: bold; color: #666; font-size: 0.9em; }
        .meta-value { font-weight: 500; color: #111; }

        .description { background: #f9f9f9; padding: 15px; border-radius: 6px; border-left: 4px solid #444; margin-bottom: 20px; line-height: 1.5; color: #444; font-style: italic; white-space: pre-line; overflow-wrap: anywhere; }

        .actions { display: flex; flex-wrap: wrap; gap: 10px 15px; align-items: center; margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px; }
        .actions + .actions { margin-top: 15px; padding-top: 15px; }
        .version { flex: 1 0 100%; color: #111; }
        .version small { color: #666; margin-left: 8px; }
        .download-btn { display: inline-flex; align-items: center; gap: 10px; background: #000; color: #48ff00; padding: 10px 25px; border-radius: 6px; text-decoration: none; font-weight: bold; border: 2px solid #000; transition: all 0.2s; }
        .download-btn:hover { background: #48ff00; color: #000; }
        .download-btn img { width: 24px; }
        .emu-btn { background: #48ff00; color: #000; border-color: #48ff00; }
        .emu-btn:hover { background: #000; color: #48ff00; }

        #lightbox { display: none; position: fixed; z-index: 9999; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.95); justify-content: center; align-items: center; cursor: zoom-out; }
        #lightbox-img { max-width: 95vw; max-height: 95vh; width: auto; height: auto; border: 3px solid #48ff00; image-rendering: pixelated; box-shadow: 0 0 30px rgba(72, 255, 0, 0.3); }
        /* a kis képek nagyítva */
        .upscale { width: 80% !important; height: auto !important; object-fit: contain; }
    """
NAGYITO = """
        document.addEventListener('DOMContentLoaded', () => {
            const lightbox = document.getElementById('lightbox');
            const nagy = document.getElementById('lightbox-img');
            nagy.addEventListener('load', () => nagy.classList.toggle('upscale', nagy.naturalWidth < 600));
            document.querySelectorAll('.game-images img').forEach(el => el.addEventListener('click', () => {
                nagy.src = el.src;
                lightbox.style.display = 'flex';
            }));
        });
    """


def kartya(p, nyelv, ford):
    T, en, e = SZOVEG[nyelv], nyelv == 'en', escape
    cim = e(re.sub(r'^\$ ?', '', p['c']))
    kepek = [T['kep'] + quote(kepfajl(n)) for n in p['p']]
    kep = f'<img src="{kepek[0]}" class="main-thumb" alt="{cim}" loading="lazy">' if kepek else ''
    if kepek[1:]:
        kep += '<div class="extra-thumbs">' + ''.join(f'<img src="{k}" alt="{cim} ({i})" loading="lazy">' for i, k in enumerate(kepek[1:], 2)) + '</div>'

    keszito = p['k'].replace('; ', ', ')
    adat = [(T['keszito'], T['ismeretlen'] if keszito == 'Ismeretlen' else keszito), (T['tipus'], ford.tipus(p['m']) if en else p['m'].replace('/', ' - '))]
    if p.get('ny'):
        adat.append((T['nyelv'], re.sub(r'\w+', lambda m: NYELV.get(m[0], m[0]), p['ny']) if en else p['ny']))
    if p.get('er'):
        adat.append((T['gep'], p['er']))
    adatok = '\n'.join(f'                            <span class="meta-label">{c}</span><span class="meta-value">{e(x)}</span>' for c, x in adat)

    leiras = ford.szoveg(p) if en else p['l']
    video = ''
    m = re.search(r'(?:v=|youtu\.be/|embed/)([\w-]{11})', p.get('y') or '')
    if m:
        video = f'<div class="video-responsive"><iframe src="https://www.youtube.com/embed/{m[1]}" title="{cim}" loading="lazy" frameborder="0" allowfullscreen></iframe></div>'

    sorok = []
    for v in p['v']:
        if not v[1]:
            continue
        igeny, jobb, _ = (list(v[6:9]) + [None] * 3)[:3]
        igeny = ([] if v[5] == '64k' else [v[5]]) + (igeny or [])
        nev = '' if len(p['v']) == 1 and v[0] == 'Alapváltozat' else f"<b>{e(valtozat_en(v[0]) if en else v[0])}</b>"
        for c, L in ((T['kell'], igeny), (T['jobb'], jobb)):
            if L:
                nev += f"<small>{c} {e(', '.join(L))}</small>"
        gombok = (f'<a href="{T["zip"]}{quote(v[1])}" class="download-btn"><img src="{T["lemez"]}" alt=""> {T["le"]} ({e(os.path.splitext(v[1])[1].lower())})</a>')
        cimzett = emulator(v)
        if cimzett:
            gombok += f'<a href="{e(cimzett)}" class="download-btn emu-btn" target="_blank" rel="noopener" title="{T["emut"]}">&#9654; {T["emu"]}</a>'
        sorok.append('                        <div class="actions">' + (f'<span class="version">{nev}</span>' if nev else '') + gombok + '</div>')
    return '\n'.join(filter(None, [
        '            <div class="game-item">',
        f'                <div class="game-header"><h2>{cim}</h2><span>{p["e"] or "????"}</span></div>',
        '                <div class="game-body">',
        f'                    <div class="game-images">{kep}</div>' if kep else '',
        '                    <div class="game-info">',
        '                        <div class="meta-grid">', adatok, '                        </div>',
        f'                        <div class="description">{e(leiras)}</div>' if leiras else '',
        '                        ' + video if video else '',
        *sorok,
        '                    </div>', '                </div>', '            </div>']))


def oldal(l, L, nyelv, ford):
    T, e = SZOVEG[nyelv], escape
    cimek = [p['c'] for p in L[:5]]
    keszitok = list(dict.fromkeys(k for p in L for k in p['k'].split('; ') if k != 'Ismeretlen'))[:5]
    leir = T['leir'].format(l) + (T['olyan'].format(', '.join(cimek)) if cimek else '')
    nav = ''.join(f'<a href="tvc_programok_{b.lower()}.html"{" class=" + chr(34) + "active" + chr(34) if b == l else ""}>{b}</a>' for b in BETUK)
    return f"""<!DOCTYPE html>
<html lang="{nyelv}">
<head>
    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-T7TWCK5HGR"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){{dataLayer.push(arguments);}}
      gtag('js', new Date());

      gtag('config', 'G-T7TWCK5HGR');
    </script>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{T['cim'].format(l)}</title>
    <meta name="description" content="{e(leir)}">
    <meta name="keywords" content="{e(', '.join([T['kulcs'].format(l), *keszitok, *cimek]))}">
    <link rel="stylesheet" href="{T['css']}">
    <script src="../menu.js" defer></script>
    <style>{STILUS}</style>
</head>
<body>
    <div class="layout">
        <aside id="sidebar-container" class="sidebar"></aside>
        <main class="content">
            <a href="tvc_programok.html" class="back-link" style="color: #48ff00; font-weight: bold; text-decoration: none; display: inline-block; margin-bottom: 20px;">&larr; {T['vissza']}</a>
            <h1 class="cim">{T['h1'].format(l)}</h1>
            <p style="text-align: center; font-weight: bold; font-size: 1.2em; color: #444; margin-top: -10px; margin-bottom: 20px;">{T['darab'].format(len(L), sum(len(p['v']) for p in L))}</p>
            <div class="abc-nav">{nav}</div>
            <div class="game-list">
{chr(10).join(kartya(p, nyelv, ford) for p in L)}
            </div>
        </main>
    </div>
    <div id="lightbox" onclick="this.style.display='none'">
        <img id="lightbox-img" src="" alt="">
    </div>
    <script>{NAGYITO}</script>
</body>
</html>
"""


def ment(f, szoveg):
    """Csak a megváltozott oldalt írja ki; megmondja, változott-e."""
    try:
        with open(f, encoding='utf-8') as be:
            if be.read() == szoveg:
                return False
    except (FileNotFoundError, UnicodeDecodeError):
        pass
    with open(f + '.uj', 'w', encoding='utf-8') as ki:
        ki.write(szoveg)
    os.replace(f + '.uj', f)
    return True


def keszit(tar, web, ir=print):
    fooldal = os.path.join(web, 'html', 'tvc_programok.html')
    if not os.path.isfile(fooldal):
        raise ValueError('Ez nem a weboldal mappája, nincs benne html\\tvc_programok.html: ' + web)
    P = beolvas(tar)
    try:
        with open(os.path.join(web, 'html', 'galeria', 'data', 'games_en.json'), encoding='utf-8') as be:
            ford = Forditas(json.load(be))
    except FileNotFoundError:
        ford = Forditas({})
        ir('Nincs meg a games_en.json, az angol oldalakon magyarul marad a műfaj és a leírás.')
    if os.path.isfile(SAJAT_EN):
        with open(SAJAT_EN, encoding='utf-8') as be:
            for k, s in json.load(be).items():
                ford.leiras.setdefault(egysor(k), s)
    csoport = {l: [] for l in BETUK}
    for p in P:
        csoport[betu(p['c'])].append(p)
    for L in csoport.values():
        L.sort(key=lambda p: (sima(re.sub(r'^\$ ?', '', p['c'])), p['c']))
    # előbb minden oldal elkészül, és csak utána íródik ki bármi
    kesz = []
    for nyelv, mappa in (('hu', 'html'), ('en', 'en/html')):
        for l in BETUK:
            kesz.append((f'{mappa}/tvc_programok_{l.lower()}.html', oldal(l, csoport[l], nyelv, ford)))
        f = f'{mappa}/tvc_programok.html'
        if os.path.isfile(os.path.join(web, f)):
            with open(os.path.join(web, f), encoding='utf-8') as be:
                regi = be.read()
            db = SZOVEG[nyelv]['fooldal'].format(len(P), sum(1 for p in P for v in p['v'] if v[1]))
            uj, n = re.subn(r'(<p id="total-games-count"[^>]*>).*?(</p>)', lambda m: m[1] + db + m[2], regi, flags=re.S)
            if n:
                kesz.append((f, uj))
            else:
                ir(f'A darabszám helyét nem találom ebben: {f}')
    for m in ('html', 'en/html'):
        os.makedirs(os.path.join(web, m), exist_ok=True)
    valtozott = [f for f, s in kesz if ment(os.path.join(web, f), s)]
    ir(f'{len(P)} program, {sum(len(p["v"]) for p in P)} változat.')
    if ford.hianyzik:
        ir(f'\nNincs angol leírása, ezért az angol oldalon magyarul szerepel ({len(ford.hianyzik)}):\n' + ', '.join(ford.hianyzik))
    ir(f'\nFeltöltendő oldalak ({len(valtozott)}):\n' + '\n'.join(valtozott) if valtozott else '\nAz oldalak naprakészek, nincs mit feltölteni.')
    return valtozott


# ---------------------------------------------------------------- ablak
def ablak():
    import threading
    import tkinter as tk
    from tkinter import filedialog, ttk
    try:
        import ctypes
        ctypes.windll.shcore.SetProcessDpiAwareness(1)
    except Exception:
        pass
    try:
        with open(BEALLITAS, encoding='utf-8') as be:
            B = json.load(be)
    except (OSError, ValueError):
        B = {}
    a = tk.Tk()
    a.title('TVC-weboldal')
    a.minsize(720, 480)
    k = ttk.Frame(a, padding=16)
    k.pack(fill='both', expand=True)
    k.columnconfigure(1, weight=1)
    k.rowconfigure(3, weight=1)
    mezo = {}
    alap = {'tar': os.path.join(os.path.dirname(ITT), 'TVC-tar'), 'web': os.path.join(os.path.expanduser('~'), 'Documents', 'Antigravity', 'TVCWEB')}
    for s, (n, cimke) in enumerate((('tar', 'A TVC-tár mappája'), ('web', 'A weboldal mappája'))):
        mezo[n] = tk.StringVar(value=B.get(n) or alap[n])
        ttk.Label(k, text=cimke).grid(row=s, column=0, sticky='w', pady=4)
        ttk.Entry(k, textvariable=mezo[n]).grid(row=s, column=1, sticky='ew', padx=8)

        def tallozas(n=n, cimke=cimke):
            m = filedialog.askdirectory(parent=a, title=cimke, initialdir=mezo[n].get())
            if m:
                mezo[n].set(os.path.normpath(m))
        ttk.Button(k, text='Tallózás', command=tallozas).grid(row=s, column=2)
    gomb = ttk.Button(k, text='Weboldal készítése')
    gomb.grid(row=2, column=0, columnspan=3, sticky='w', pady=12)
    naplo = tk.Text(k, wrap='word', state='disabled', relief='flat', padx=10, pady=8, font=('Segoe UI', 10))
    naplo.grid(row=3, column=0, columnspan=3, sticky='nsew')
    g = ttk.Scrollbar(k, command=naplo.yview)
    g.grid(row=3, column=3, sticky='ns')
    naplo['yscrollcommand'] = g.set

    def kiir(szoveg):
        naplo['state'] = 'normal'
        naplo.delete('1.0', 'end')
        naplo.insert('1.0', szoveg)
        naplo['state'] = 'disabled'

    def indit():
        gomb['state'] = 'disabled'
        kiir('Készül…')
        tar, web, sorok = mezo['tar'].get().strip(), mezo['web'].get().strip(), []

        def munka():
            try:
                keszit(tar, web, sorok.append)
                with open(BEALLITAS, 'w', encoding='utf-8') as ki:
                    json.dump({'tar': tar, 'web': web}, ki, ensure_ascii=False, indent=1)
            except Exception as h:
                sorok.append(f'Nem sikerült: {h}')
        szal = threading.Thread(target=munka)
        szal.start()

        def figyel():
            if szal.is_alive():
                a.after(100, figyel)
            else:
                kiir('\n'.join(sorok))
                gomb['state'] = 'normal'
        figyel()
    gomb['command'] = indit
    a.mainloop()


if __name__ == '__main__':
    if len(sys.argv) == 3:
        sys.stdout.reconfigure(encoding='utf-8')
        keszit(sys.argv[1], sys.argv[2])
    else:
        ablak()
