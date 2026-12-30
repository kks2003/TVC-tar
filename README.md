# TVC-tár

Asztali program a Videoton TV-Computer programjainak listázására, indítására és szerkesztésére, a GameBase mintájára, de csak TVC-re szabva.

**Változat:** 1.1.0. A kész telepítők a [kiadásoknál](https://github.com/kks2003/TVC-tar/releases) vannak, Windowsra, Linuxra és macOS-re, az emulátorokkal és a teljes gyűjteménnyel együtt.

## Futtatás

Összerakás a forrásból ([Node.js](https://nodejs.org) 22.12 vagy újabb; a futtatáshoz már nem kell):

```
npm install
node program/csomag.mjs win32 x64
```

A `win32 x64` helyett `linux x64`, `darwin arm64` (Apple-processzoros Mac) vagy `darwin x64` is lehet; az eredmény a `kesz/` mappába kerül. Összerakás nélkül: `npm start`. Önellenőrzés: `TVC-tar --proba` (láthatatlanul elindítja a Zenegépet, siker esetén 0 a kilépési kód).

Az első Ep128web-indításhoz internet kell: az emulátor a GitHubról, a ROM-ok a tvc.homeserver.hu-ról töltődnek le.

| | Kipróbálva |
|---|---|
| Windows | az önellenőrzés (Zenegép indítása), és mind a 43 változat freeTVC-ben, a 37 nem 256k++/2dfx-es WinTVC-ben |
| Linux | igen: böngészés, CAS-, VT-DOS- és UPM-programok, 256k++, 2dfx |
| macOS | igen, macOS 15-ön: aláírás, böngészés, freeTVC-indítás, mentés; az internetről letöltött csomag első megnyitása még nem |

A `terv/index.html` böngészőben is megnyitható, de úgy a fel nem töltött programok nem indulnak.


A „Teljes képernyőn” jelölő mindhárom emulátorra érvényes, és a program megjegyzi. A freeTVC-nek a `freetvc.ini` `fullscreen` sorát állítja; a WinTVC-nek nincs ilyen beállítása, ezért indulás után megkapja az Alt+Entert; az Ep128webben a lap saját gombját nyomja meg.

## Windowsos telepítő

`node program/telepito.mjs <kész TVC-tar mappa> <Ep128web gh-pages mappája> <makensis.exe> <célfájl>` egyetlen telepítőt készít ([NSIS](https://nsis.sourceforge.io)), benne az emulátorokkal és a teljes gyűjteménnyel. Rendszergazdai jog nélkül települ, alapból a `C:\TVC-tar` mappába: a program a saját mappájába ment, és a freeTVC nem tűr ékezetet az útvonalban. Frissítéskor a meglévő gyűjteményt nem írja felül, az eltávolító pedig megkérdezi, törölje-e. Az Ep128web a neten lévő friss változattal indul, internet nélkül a csomagolttal. Ehhez a kész mappában ott kell lennie az `emulatorok/ep128web/roms/ep128emu_roms-2.0.11.bin` fájlnak (a tvc.homeserver.hu-ról tölthető le).

## Linuxos és macOS-es csomag

`node program/csomagok.mjs <linux|mac-arm64|mac-x64> <kész windowsos TVC-tar mappa> <a freeTVC letöltött csomagja> <célmappa> [rcodesign]` bármelyik rendszeren összerakja, Windowson is. Linuxra `.deb` és `.tar.gz` (benne `telepites.sh`), macOS-re `.zip` készül, a WinTVC nélkül, mert az csak Windowson fut.

Ezeknél a program mappája nem írható, ezért a módosított katalógus, a felvett fájlok és a freeTVC másolata a felhasználó mappájába kerül (`~/.config/TVC-tár`, illetve `~/Library/Application Support/TVC-tár`); ami ott nincs, azt a program a csomagból veszi. Aki már mentett, annál a saját katalógusa marad, a frissítés új programjai nem jelennek meg benne maguktól.

A macOS-es program aláírását a `program/macalairas.mjs` készíti az [rcodesign](https://github.com/indygreg/apple-platform-rs) segítségével. Az Apple-nél nincs bejegyezve, ezért első indításkor engedélyezni kell (Adatvédelem és biztonság > Megnyitás mindenképp).

## Frissítés az internetről

A Szerkesztés lap „Frissítés az internetről” gombja letölti a `https://tvc.homeserver.hu/tvctar/katalogus.json` adatbázist, összeveti a sajáttal, és megmutatja, mi új és mi módosult. Magától soha nem indul el. Jóváhagyás után csak az új vagy megváltozott programok fájljait tölti le: a zipeket a `html/gamezip/`, a képeket a `html/gamepic/` mappából. A kiszolgáló mappáit nem nézi, csak az adatbázist. A külön fájlként felvett mellékletekkel nem foglalkozik; a zipben lévő PDF és TXT viszont, ha a szerkesztőben a „PDF és TXT felvétele a zipből” gombbal melléklet lett, a zippel együtt mindenkihez eljut.

- Ami csak a saját gyűjteményben van meg, az marad. Amit valaki átírt, az is marad, és amit törölt, nem jön vissza. Ehhez az utoljára átvett kiadás a `gyujtemeny/alap.json` fájlban van.
- A lecserélt fájlok a `kuka/` mappába mennek.
- Ha egy program valamelyik fájlja nincs fent, a program kimarad, és a következő frissítéskor újra sorra kerül.
- Az adatbázisból törölt program a már meglévő gyűjteményekben megmarad.

A szerkesztőben felvett fájlt a program zipbe csomagolja, ha nem az, így a `html/gamezip/` mappába mindig zip kerül.

A feltöltendő `katalogus.json` az Emulátorok lap alján, „Az internetes adatbázis karbantartása” alatt készül, a program melletti `upload/` mappába (Linuxon és macOS-en a felhasználói adatok közé). Ez a rész csak azon a gépen látszik, amelyiken ott van a kiadói kulcs. Ablak nélkül: `TVC-tar --kiadas`. Új WinTVC-hez a kipróbált `WinTVC<verzió>.zip` fájlt előbb ugyanebbe a mappába kell tenni; utána az `upload/` teljes tartalma a `tvctar/` mappába megy.

## Biztonság

- **Aláírás:** a `katalogus.json` alá van írva (Ed25519, `program/alairas.mjs`), és benne van minden zip, kép és a WinTVC SHA-256 összege. A program csak az aláírt adatbázist fogadja el, régebbit nem, mint amit már átvett, és az eltérő összegű fájlt kihagyja. A titkos kulcs a kiadó gépén van (Windowson `%APPDATA%\TVC-tár\kiado-kulcs.pem`), ebben a tárolóban soha.
- **Emulátorok:** a WinTVC az aláírt adatbázisban lévő összeggel, a freeTVC a GitHub-kiadás összegével ellenőrizve települ. A WinTVC szerzőjének oldala titkosítatlan, onnan csak az derül ki, van-e újabb.
- **Ep128web:** saját címen (`tvctar://app/emu/`) fut, a gyűjteményhez és a program műveleteihez (`tvctar://tar/`) nem fér hozzá. Kamerát, mikrofont, helyadatot egyik ablak sem kaphat.
- **Bejövő adatok:** a program ellenőrzi az adatbázis minden mezőjét, a zipekből pedig legfeljebb 256 MB-ot bont ki.

## A weboldal programoldalai

A `weboldal/TVC-weboldal.pyw` külön program (Python kell hozzá, más nem): a TVC-tár `gyujtemeny/katalogus.json` fájljából elkészíti a tvc.homeserver.hu `tvc_programok_*.html` oldalait magyarul és angolul, és átírja a darabszámot a főoldalukon. Az angol műfajok és leírások a weboldal `html/galeria/data/games_en.json` fájljából jönnek. Az ott hiányzó leírások a `weboldal/leirasok_en.json` fájlban vannak. Csak a megváltozott oldalakat írja ki, és felsorolja őket. Ablak nélkül: `python TVC-weboldal.pyw <TVC-tár mappája> <weboldal mappája>`.

## A gyűjtemény

A forrásban csak 22 mintaprogram van, a teljes gyűjtemény a telepítőkben. A saját gyűjtemény a program melletti `gyujtemeny/` mappában van, és önmagában teljes: `katalogus.json`, `jatekok/` (zipek), `kepek/`, `mellekletek/`. Mentéskor ez változik. Ami a katalógusból kikerül, a `kuka/` mappába megy; a katalógus előző állapotából naponta egy a `mentesek/` mappában marad.

Egy meglévő GameBase-ből a Szerkesztés lap „Újak átvétele a GameBase-ből” gombja (vagy a `TVC-tar.exe --gyujtemeny "<GameBase mappa>"`) mindent átmásol, ami még nem volt átvéve. A már átvett programokat nem írja felül, a törölteket nem hozza vissza, és a GameBase mappájába nem ír. Az adatbázis Access 97-es, ezt csak Windowson lehet beolvasni.

Átvételkor az azonos című és készítőjű bejegyzések egy program változatai lesznek, ha a címük zárójeles jelölése (v1, v2, 64k+, cartridge, eredeti wav…) megkülönbözteti őket. Ismeretlen készítőnél csak a v1, v2… jelölés számít, és a műfajnak is egyeznie kell.

## Mit mutat a terv?

- **Böngészés:** szűrés gépre és bővítőre (64k, 64k+, 256k++, VT-DOS, UPM, GameCard, Multichip hangkártya, 2dfx), műfajra és évtizedre; keresés címre, készítőre, évre, fájlnévre és CRC-re; képes és listás nézet.
- **Egy program, több változat:** a GameBase-ben külön sorban álló kiadások (pl. a Rohamm lemezes, UPM-es, traineres és kazettás változata) egy adatlapon vannak.
- **Gépigény kétféle:** ami *kell* hozzá, és amit csak *kihasznál*, ha van.
- **Indítás:** WinTVC, freeTVC vagy Ep128web, a gépigényből összerakott paranccsal. A nem kötelező bővítők (pl. melyik hangkártya) indításkor választhatók.
- **Elrendezés:** jobbra a kép, a leírás és a videó, alul széles sávban az indítás, a változatok, az adatok és a lemez tartalma. A videó a böngészőben nyílik meg, mert a YouTube csak bejelentkezve játssza le.
- **Szerkesztés:** a ráhúzott fájlról, zipről vagy lemezképről a TVC CRC alapján megmondja, megvan-e már, vagy szerepel-e a CRC-listában. Zipnél és lemeznél a benne lévő fájlok CRC-je számít, mert a lemezképé minden íráskor megváltozik. VT-DOS- és UPM-lemezt is olvas (`terv/lemez.js`).
- **Felvétel:** az új fájl neve a mentés előtt átírható; a dsk, cas stb. a zipben is ezen a néven lesz, a zipnek csak a saját neve változik.
- **Kipróbálás felvétel nélkül:** a Szerkesztésbe húzott fájl, zip vagy lemez, és a lemez bármelyik CAS-fájlja rögtön elindítható a választott emulátorban, géppel, cartridge-dzsal (UPM, VT-DOS) és bővítővel; a gyűjteménybe semmi sem kerül. A cartridge a lemezről a saját parancssorát indítja, ott a COM-programok nevét kell beírni (ha a VT-DOS-lemezen nincs `COMMAND.COM`, a másolatára rákerül a gyűjteményből); a CAS-ok BASIC-ből, a lemez formájához való kártyával indulnak. A másolatok a `programok/.kiprobal` mappába kerülnek, és a következő indulás törli őket.
- **TVC CRC:** ugyanaz az érték, mint a `tvclist.exe` „Raw CRC”-je (`terv/crc.js`): a CAS-fájl programbájtjainak összege, tízes számrendszerben. 32 KB fölött a Pascal program csak a fájl elejét összegzi; ezt szándékosan így hagytuk, különben a nagy fájlok nem egyeznének a listával. Ami nem CAS (wav, crt, bin, lemezen lévő adatfájl), azt CRC-32 azonosítja.
- **CRC-lista:** a `tvclista.txt` bejegyzései (`terv/crclista.js`). Ha a lista változik, így frissíthető: `node program/crclista.mjs <tvclista.txt>`
- **Fájltípus:** ikon jelöli a dsk, cas, wav, crt és bin fájlokat.
- **Választólisták:** a készítők és a műfaj gépelésre szűkülő listából választható (ékezet nélkül is), és ami hiányzik, ott helyben felvehető. A nevek javíthatók (F2 is); már létező névre javítva a kettő összeolvad. A frissen felvett név törölhető.
- **Méretjelzés:** ha egy CAS programja (a 144 bájtos fejléc nélkül) nagyobb 42 511 bájtnál (BASIC 1.2), illetve 42 411-nél (BASIC 2.2, 64k+), az adatlap, a szerkesztő és az új fájl vizsgálata kiírja, hogy igazi TVC-n nem fér el. Emulátorban ettől még elindítható.
- **Képnagyító:** az adatlapon és a szerkesztőben a képre kattintva; lapozás a nyilakkal, bezárás Esc-kel.
- **Rendezés:** a lista fejlécére kattintva, újabb kattintásra fordítva.

## Emulátorok

| | WinTVC 1.4.2 | freeTVC 1.3.4 | Ep128web |
|---|---|---|---|
| Windows | 10, 11 (64 bites) | 10, 11 (64 bites) | 10, 11 (64 bites) |
| macOS | – | 13+ | 13+ |
| Linux | – | Ubuntu 24.04, Debian 13, Fedora 40 vagy újabb | friss, 64 bites |
| Internet | csak a frissítéshez | csak a frissítéshez | ajánlott; nélküle a letöltött vagy csomagolt változat indul |
| Böngésző | nem kell | nem kell | a programban beépített; a weboldalához Chrome/Edge 103+, Firefox 113+, Safari 16.4+ |
| Nem futtatja | 256k++, 2dfx | – | – |

A WinTVC és a freeTVC a program mellett, az `emulatorok/` mappában van, és onnan indul (macOS-en a `TVC-tar.app` mellett):

```
TVC-tar.exe
emulatorok/wintvc/WinTVCx64.exe   (és a ROM-ok)
emulatorok/freetvc/freetvc.exe    (a teljes freeTVC-csomag)
```

A mappát egy meglévő GameBase-telepítésből ez állítja össze (az eredetihez nem nyúl). Harmadik paraméternek megadható egy újabb WinTVC kibontott mappája; a hangkártya SAA1099- és OPL2-hangjához legalább az 1.4.2 kell:

```
node program/emulatorok.mjs "C:/GameBase/Videoton TV Computer (WinTVC)/Emu" kesz/TVC-tar-win32-x64
```

**Frissítés:** az Emulátorok oldal „Új változat keresése” gombja a freeTVC-t a GitHubról (SHA-256 összeggel ellenőrizve), a WinTVC-t a tvc.homeserver.hu-ról (az aláírt adatbázisban lévő összeggel ellenőrizve) hozza le. A beállítások és a mellé tett ROM-ok maradnak (`program/emufriss.mjs`).

**Továbbadás:** az emulátorok szándékosan nincsenek a tárolóban. A freeTVC GPLv3-as, a licencével együtt továbbadható; a WinTVC leírásában nincs továbbadási engedély, ahhoz Grósz Attila hozzájárulása kell. A rendszer-ROM-ok a Videotoné.

A parancsokat a `terv/parancs.js` rakja össze; a megjegyzései leírják, melyik kapcsoló miért kell. A `program/inditas.mjs` letölti a program zipjét a `programok/` mappába (Windowson a program mellé, mert a freeTVC nem nyit meg ékezetes útvonalat; máshol a felhasználói adatok közé), kibontja és indít. A `programok/` csak munkahely: a fél napja nem használt mappákat a program induláskor törli, kivéve, ha az emulátorból mentettek bele. A felület csak a program azonosítóját adja át, parancsot nem. A `TVC-tar --parancsok lista.json` minden változatot előkészít, és indítás nélkül kiírja a parancsokat.

### Ep128web fel nem töltött programmal

A program a saját, kívülről nem látható `tvctar://app/` címén adja a lapjait, a `fajlok/` mappa programjait és az Ep128webet (`emu/`, a GitHubról letöltve). Az emulátor így eléri a helyi fájlt, és semmi sem kerül fel a netre:

`emu/#m=tvc64-12&s=2,4,0,0&fx=0&url=../fajlok/zenegep.zip&n=zenegep.zip&start=ZENEGEP.CAS`

- `m`: a gép; `s`: a négy bővítőhely kártyái (0 üres, 1 VT-DOS, 2 FILE:, 3 GameCard, 4 Multichip, 5 256k++, 6 UPM); `fx=1`: 2dfx
- VT-DOS-lemezről a `LOAD "*"` beállítással indul magától (az emulátor Gép menüje, `ep128web.tvcDiskAction`); az asztali program ezt alapból bekapcsolja. UPM-lemeznél az emulátor kérdezi meg, melyik program induljon.
- A GameCard játékmenüjét linkből nem lehet bekapcsolni.

## Képek

A `terv/kepek` képernyőképei a [tvc.homeserver.hu](https://tvc.homeserver.hu) programoldalairól származnak.
