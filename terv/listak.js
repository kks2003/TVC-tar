// Választólisták a szerkesztőhöz, a GameBase-gyűjtemény exportjából (név|programok száma).
// A készítőknél a legalább 3 programmal szereplők; a kész program a teljes listát az adatbázisból veszi.
const KESZITOK=`Bertók Zsolt (Berysoft)|54
Kiss Károly (K&K Soft, KKS2003)|48
Szalontai Béla (Fast&Force)|44
Vindics Isván (STV)|41
Software in LUX (SiL) Bertók Zsolt|35
Valent Miklósné|33
Takács Béla|28
Videoton|27
Kis Róbert (AnyStone)|25
Gutbrod András (Gato Bt.)|21
Bagi László (Cápasoft)|18
'a' studio|18
Molnár János (Molmix)|17
Vámos György (VGy)|16
Jeffrey (Szigeti Zsolt)|15
Geco (Persa Noel)|15
Novotrade|14
Orosz Olivér|13
Gyenge Balázs (Gigasoft)|13
Fecz László (FeCO)|13
Doberdo Brothers (Major Tamás, Sáránszki Mihály)|13
Csatlós Béla|13
Kocsis Árpád (TVCM)|12
Fekete Mónika, Ludányi László, Papp György, Ferencz András|11
Dobrovics Zsolt|11
Agilar|11
Tasnádi Róbert (Cyprinus) (Szeged)|10
Papp László|10
Lupták Norbert|10
Jámbor Krisztián (C.S. Software - C.S.)|10
Octasoft|9
Bit & Guy|9
Unisoft Gmk|8
Ubisoft|8
Lénárt Attila (Atlas, Atkalabor)|8
Gugi Zoltán|8
Tom (Major Tamás)|7
Szipucsu (Bodnár Tamás)|7
SP LTD (Losonczi Attila, Kozár Andor)|7
Flighter Software (Flight Soft)|7
Canjavec Attila|7
Boros Péter, Galbács Gábor, Geretoszky Zsolt, Galbács Péter|7
Vékony Sándor|6
Kiss (Kelgyo) Gyula|6
Dr. Varga András|6
Bata László|6
Vidra Művek|5
Sarkadi Zsolt|5
Nagy László|5
Molnár Árpád|5
King ec Software (Piret Endre)|5
Holi Mihály|5
Buddha Softhouse|5
B.B. Soft (Bordás Bence)|5
Tamási László|4
Szőke Zoltán (Orion)|4
Szeki|4
Scharek János, Kertész Béla|4
SVS Software Ltd|4
Rákos Péter|4
Nyitrai (Játékgyáros)|4
Novotrade-Octasoft|4
Magyar-Holi Studió / Delfin szoftware (Magyar Gyula, Holi Mihály)|4
L.S. (Laza Sándor)|4
Garai Géza|4
Dörnyei József|4
C.Champ.GT-L|4
Albatross|4
Varga Zoltán|3
Ubul|3
Szalai László|3
Surján Péter|3
Sume|3
Steve Software|3
Solti Csaba (SCS - Csongrád)|3
Róta Szabolcs|3
Red Green Blue Software (Ürmössi Zoltán és Bódy Attila)|3
R.ZS Soft (Rózsahegyi Zsolt)|3
Pityke Szoft|3
Papp Tamás|3
Orvos Gábor (Dr.OG)|3
Nickmann László (Entary games)|3
Ludányi László|3
Kronosz|3
Intelligent Chess Software Ltd|3
IHS GMK (Iskolai Hardware Software)|3
Hoványi Péter|3
HLV (Horváth János, Lakos Imre, Vámos György)|3
Gato Bt.|3
Gaba SW (Lipovszki Gábor)|3
Dunder Krisztián (Sixsoft)|3
Bereczky Péter|3
Vass Sándor|2
Claude Opus 5.5 Ai|2`.split('\n').map(s=>s.split('|'));
const MUFAJOK=Object.entries({
 'Demo':'Gyári:8;Kép, animáció:64;Programdemo:10;Programozástechnikai:21;Zene, hang, kép:29;Zene, hang:28',
 'Egyéb':'Pinball:6',
 'Felhasználói':'Hálózati program:1;Információs anyag:5;Lemezkezelő:3;Lemezújság:3;Leírás, segédlet:5;Másoló:28;Mérnöki segédprogram:6;Nyilvántartás, adatbázis:21;Periféria kezelés:6;Programnyelv:36;Programozási segédeszköz, modul:22;Példakód:11;Rajzoló:28;Szövegszerkesztő:6;Zene, hang:29;Egyéb:17',
 'Játék':':52;Gyűjtemény:4;Leírás, segédlet:4;Stratégia:18;Szerencsejáték:20;Szimuláció:8;Szimuláció/Szimulátor:10;Szöveges kaland:44',
 'Játék/Logikai':':56;Aknakereső, torpedó:17;Awari:6;Hanoi torony:4;Kirakó:15;Kártya:18;Ládatologató:5;Memória:4;Othello:6;Soliter, Kikugi típusú:4;Szókitaláló:13;Táblás:32',
 'Játék/Ügyességi':':137;3D:9;Arkanoid típusú:13;Bomber típusú:3;Boulder Dash típusú:14;Centipede típusú:5;Defender típusú:6;Egylövéses:21;Elkapkodós:13;Frogger típusú:5;Invaders típusú:20;Izometrikus:7;Kígyós:16;Labirintusos:48;Lander típusú:3;Le Mans típusú:14;Lode Runner típusú:13;Lövöldözős:44;Pac Man típusú:12;Platformer:66;Pong típusú:5;Sport:28;Területfogalós:4;Tetris:15;Verekedős:10',
 'Oktató':'Angol nyelv:25;Biológia:3;Fizika:26;Földrajz:13;Kémia:2;Magyar nyelv:28;Matematika:68;Német nyelv:22;Rajz:12;Szex:2;Egyéb:12;Életjáték:4;Önismereti teszt:18'
}).flatMap(([f,l])=>l.split(';').map(s=>{const [n,db]=s.split(':');return [n?f+'/'+n:f,db]}));
