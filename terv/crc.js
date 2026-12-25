// A TVC-s CRC: a tvclist.exe (TVCLIST.PAS) „Raw CRC”-je, tízes számrendszerben.
// A CAS-fájl programbájtjainak összege a 0x90. bájttól; a fejléc és a fájl végi töltelék nem számít bele.
// A méretet szándékosan úgy veszi, ahogy a Pascal program: 32 KB fölött a blokkszám felső bájtját kisebb súllyal
// számolja, ezért ott csak a fájl eleje van benne. A tvclista.txt értékei így készültek, másképp nem egyeznének.
// Üres szöveg, ha nem CAS, vagy ha az összeg 0 (ezeket a tvclist is kihagyja).
function tvcCrc(b){
  if(b.length<=0x90||b[0]!==0x11)return '';
  const vege=Math.min(b.length,(b[1]*256+b[2])*128+b[3]*256+b[4]);let s=0;
  for(let i=0x90;i<vege;i++)s+=b[i];
  return s?String(s):'';
}
