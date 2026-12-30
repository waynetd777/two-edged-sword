<!-- source: features.md 7fce9297767f -->

# Funkciók

Bibliatanulmányozó alkalmazás macOS-re és Windowsra: Bibliák, kommentárok, szótárak és könyvek olvasására a saját jegyzetei mellett. Saját könyvtárat hoz magával, így semmi más telepítése nélkül is működik: a [Könyvtár útmutató](library.md#built-in-modules) felsorolja ezeket. Az e-Sword X formátumaiban készült modulokat is olvassa: azokat, amelyeket Ön ad hozzá, Macen pedig az e-Sword X könyvtárát is, ha megvan. Ezeket soha nem módosítja: a naplója, a kiemelései és a tervei külön tárolódnak.

<!-- github -->
**Tartalom:** [Első indítás](#first-run) · [Frissítések](#updates) · [Windowson](#on-windows) · [Eligazodás](#getting-around) · [Nyelvek](#languages) · [Segítsen ellenőrizni egy fordítást](#help-check-a-translation) · [Beállítások](#settings) · [Szinkronizálás a telefonnal](#sync-with-your-phone) · [Licenc és köszönetnyilvánítás](#licence-and-credits)
<!-- /github -->

| Oldal | Mi van benne |
|---|---|
| [Első lépések](getting-started.md) | Lépésről lépésre bemutatja mindazt, amit az alkalmazás tud |
| [Oktatóanyagok](https://two-edged-sword.davies.co.za/tutorials/) | A webhelyen: öt oktatóanyag, mindegyik egy valódi feladat, minden lépéshez képpel |
| [Olvasás](reading.md) | Olvasás a tanulmányozási panellel, könyvek és elmélkedések, Hallgatás, énekek a fejezethez |
| [Tanulmányozás](study.md) | Fordítások összehasonlítása, Keresés, Szótanulmány |
| [Fordítások és kéziratok](manuscripts.md) | Eltérések a KJV-től, görög és héber, A KJV története, a targumok és a Talmud |
| [Napló](journal.md) | Igékhez kapcsolt bejegyzések, amelyek összhangban maradnak az olyan Markdown-jegyzetalkalmazásokkal, mint a [Brainstead](https://brainstead.davies.co.za/), és PDF-be nyomtathatók |
| [Csendes idő](quiet-time.md) | Bibliaolvasási tervek, dicsőítő zene, az emlékeztető, a menüsáv |
| [Ima](prayer.md) | Az imalistája: kategóriák, imaügyek, meghallgatott imák, végigimádkozás |
| [Kérdezés](ask.md) | Az AI-asszisztens, és hogy mit küld el |
| [Könyvtár](library.md) | Az Ön moduljai, újak hozzáadása és készítése |

## Első indítás

<!-- mac -->
Az alkalmazást az Apple hitelesítette, ezért úgy nyílik meg, mint bármely más Mac-alkalmazás.

Ezután a macOS mindenhez egyszer engedélyt kér, amit az alkalmazás használ:

| Kérdés | Mikor | Mire |
|---|---|---|
| Hozzáférés más alkalmazások adataihoz | Első indításkor, ha az e-Sword X telepítve van | Az e-Sword X könyvtárának olvasására |
| Dokumentumok mappa | A napló első mentésekor | A naplóhoz, a Dokumentumok › Two-edged Sword mappában |
| Értesítések | A napi emlékeztető bekapcsolásakor | Az [emlékeztetőhöz](quiet-time.md#daily-reminder) |
| A Zene vezérlése | Az első dicsőítő éneknél | A [dicsőítő zenéhez](quiet-time.md#worship-music) |

Amit tévedésből elutasított, azt a Rendszerbeállítások › Adatvédelem és biztonság alatt engedélyezheti.
<!-- /mac -->

<!-- windows -->
Az alkalmazás nincs kódaláírással ellátva. Ha a telepítő futtatásakor a Windows azt írja, hogy megvédte a számítógépet, kattintson a **További információ**, majd a **Futtatás mindenképp** gombra. Csak az Ön fiókjába települ, nem kell hozzá rendszergazdai jelszó, és más engedélyt sem kér.
<!-- /windows -->

## Frissítések

- Az alkalmazás naponta egyszer keres új verziót, valamint röviddel az indulása után.
- Ha van ilyen, a következő alkalommal, amikor az ablaka előtérbe kerül, elmondja, mi az újdonság, és felkínálja a **Telepítés és újraindítás**, a **Később** (másnap újra megkérdezi) vagy az **Ennek a verziónak a kihagyása** lehetőséget. Az Esc a Később.
- A telepítés mutatja a letöltés állását, menti a munkáját, és újraindítja az alkalmazást.
- A **Frissítések keresése…** azonnal keres. A Beállítások alján található, valamint az <!-- mac -->alkalmazásmenüben<!-- /mac --><!-- github --> Macen, illetve az <!-- /github --><!-- windows -->értesítési terület menüjében<!-- /windows --><!-- github --> Windowson<!-- /github -->.<!-- windows --> A frissítés egy folyamatjelző ablakkal települ, és újra megnyitja az alkalmazást.<!-- /windows -->
- A frissítés vár, amíg a Kérdezés válaszol, vagy amíg a keresési index készül.

<!-- windows -->
## Windowson

Windowson ugyanígy működik, kivéve:

| | Windowson |
|---|---|
| Billentyűparancsok | ⌘ helyett Ctrl, ahogy a menük és a súgó mutatják |
| e-Sword | A Windowsos e-Sword moduljai nem olvashatók: a szövegük titkosított. Az e-Sword X formátumú modulok működnek, a modulmappájában ([Modulok hozzáadása](library.md#adding-modules)) |
| Az adatai | A `%APPDATA%\Two-edged Sword` mappában. Ha az eltávolításkor bejelöli az **Alkalmazásadatok törlése** lehetőséget, ez is törlődik; a Dokumentumok mappában lévő naplója megmarad |
| Hangok | A Windows saját hangjai: továbbiakat is hozzáadhat, héberül és görögül is, ahogy a [Jobb hangok](reading.md#better-voices) leírja |
| Helyesírás | A Windows saját helyesírás-ellenőrzője. A nyelvtant a Harper ellenőrzi, ahogy Macen is |
| Dicsőítő énekek | A Zene mappában lévő zenefájlok, amelyeket az alkalmazás játszik le ([Dicsőítő zene](quiet-time.md#worship-music)) |
| Az ablak | Nincs címsor: a kis méret, a teljes méret és a bezárás gomb jobbra fent van. Az ablakot a felső sáv üres részénél fogva húzhatja, dupla kattintással pedig teljes méretűre állíthatja. A teljes méret gomb fölé víve az egeret megjelennek a Windows 11 ablakelrendezései |
| A menüsáv ikonja | Az értesítési területen, az óra mellett, a Súgóval és a Frissítések keresése… menüponttal |
| Kérdezés | Minden AI-eszköz az Ön Windows-fiókjába települ ([Kérdezés](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Eligazodás

| Billentyűk | Mit csinál |
|---|---|
| ⌘1–⌘9 | Képernyőváltás |
| ⌘K | Ugrás igehelyre, szóra, Strong's-számra vagy parancsra |
| ⌘[ és ⌘] | Vissza és előre, oda, ahol korábban volt |
| ⌘, | Beállítások |
| ⌘+ és ⌘− | Nagyobb vagy kisebb olvasási szöveg: a Biblia, a könyvek, a napló és a tanulmányozási panel |
| ⌘P | Felolvasás indítása vagy szüneteltetése ([Hallgatás](reading.md#listen)) |
| ? vagy ⌘? | Súgó az aktuális képernyőhöz |

- A **Vissza és előre** gombok bal felül vannak.
- Az **oldalsáv** a könyvjelzőit és a legutóbbi fejezeteket sorolja fel. Vigye föléjük az egeret az előnézethez; a × eltávolítja. A legutóbbi fejezet abban a Bibliában nyílik meg, amelyben olvasta.
- Vigye az egeret bármelyik vezérlő fölé, hogy lássa, mit csinál.
- A jobb felső **?** a képernyő mellett nyitja meg a súgót, az adott képernyőhöz tartozó résznél. Gépeljen, hogy az összes útmutatóban keressen. Az **Első lépések** és a **Minden téma** a többi útmutatót nyitja meg. Az alul található **Kérdezés a Two-edged Sword programról** inkább az asszisztenst kérdezi meg. Az Esc bezárja.
<!-- mac -->
- A **Súgó** menüben van a **Two-edged Sword webhely** is. Az alkalmazásmenü **A Two-edged Sword névjegye** pontja megmutatja a verziót.
<!-- /mac -->

## Nyelvek

- A [Beállításokban](app:settings#appearance) található **Nyelv** az angol és ötvennégy további nyelv között váltja a felületet. Mindegyik a saját írásával szerepel: Español, 简体中文, العربية, עברית.
- Mindegyik teljesen le van fordítva, de a többségüket még nem olvasta át olyan valaki, aki beszéli a nyelvet, így egyes megfogalmazások furcsák vagy hibásak lehetnek. A menü ezeket „még nincs ellenőrizve” jelöléssel látja el.
- Az oldalsávban, az olvasóban és a választókban a könyvek nevei a felület nyelvén jelennek meg: japánul 創世記, oroszul Бытие.
- A nyelvváltás az alapértelmezett fordítást is az adott nyelv leggyakrabban használt Bibliájára állítja, ha a könyvtárában van ilyen.
- Az العربية (arab), az עברית (héber) és a ܣܘܪܝܝܐ (szír) jobbról balra olvasandó: az egész elrendezés tükröződik, miközben minden Biblia megtartja a saját írásirányát.
- Az alapértelmezett Biblián kívül a felület nyelve semmi mást nem változtat meg. A Bibliák, a kommentárok és a naplója a saját nyelvükön maradnak, és amit Ön ír, azt soha nem fordítja le.
- A súgó útmutatói és a telefonos alkalmazás is a felület nyelvén jelennek meg; a telefonos alkalmazás a telefon saját nyelvét követi, amíg a Beállításaiban másikat nem választ. A Mac alkalmazásmenüje egyelőre angol.

## Segítsen ellenőrizni egy fordítást

Ha beszéli valamelyik nyelvet, segíthet másoknak, hogy azon a nyelven olvashassák az alkalmazást.

- Olvassa át az alkalmazást a saját nyelvén, és jegyezze fel, ami hibás, érthetetlen vagy természetellenes.
- Ellenőrizd és módosítsd a fordítást a [fordítási oldalon](https://translate.two-edged-sword.workers.dev), a böngésződben. Egymás mellett mutatja az alkalmazást angolul és a te nyelveden, és megmondja, mit kell tenned.
- A neved bekerül a kiadási megjegyzésekbe, amikor megjelenik egy új verzió a módosításaiddal.
- Amint valaki egy egész nyelvet átolvasott, lekerül róla a „még nincs ellenőrizve” jelölés, és ha szeretné, a neve is megjelenik.

## Beállítások

A Beállítások részei sorrendben:

- **[Megjelenés](app:settings#appearance)**: téma, [nyelv](#languages), olvasási betűtípus és -méret, Jézus szavai pirosan, angol szöveg minden szó alatt a görög és héber Bibliákban, hogy a másolt igék tartalmazzák-e a számukat, valamint soronként egy ige vagy bekezdések.
- **[Bibliák](app:settings#bibles)**: az alapértelmezett fordítás, legfeljebb három kedvenc, az [Összehasonlítás](app:compare) oszlopai, és hogy hány modult olvas be.
- **[Kiemelések](app:settings#highlights)**: név a nyolc szín mindegyikéhez, például a téma, amelyet az adott színnel jelöl („Ígéretek”).
- **[Hallgatás](app:settings#listening)**: a hang, a letölthető természetes offline hangok, a héber, görög és latin hangok, a kiejtések, a sebesség, és felolvasás közben: minden szó kiemelése, továbblépés a következő fejezetre vagy naplóbejegyzésre, az igeszámok felolvasása. Továbbá a dal lejátszása közben látható képek, mindegyik alatt egy igével, és a Biblia, amelyből az ige való.
- **[Napló](app:settings#journal)**: hová mentődnek a bejegyzések, jegyzetek az igék mellett, és nyelvtan-ellenőrzés.
- **[AI-asszisztens](app:settings#ai-assistant)**: mely eszközök vannak telepítve, az alapértelmezett modell, mit olvashat és küldhet el a Kérdezés, javasol-e következő kérdést, valamint a csevegései ([Kérdezés](ask.md)).
- **[Csendes idő](app:settings#quiet-time)**: a napi emlékeztető, és mi történjen, ha lemarad.
- **[Telefonok és táblagépek](app:settings#phones-and-tablets)**: telefon párosítása és a párosított eszközök, mindegyiknél a legutóbbi szinkronizálás idejével ([Szinkronizálás a telefonnal](#sync-with-your-phone)).
- Legalul: az alkalmazás verziója, a licence, a **Webhely** és a **Frissítések keresése…**.

## Szinkronizálás a telefonnal

Az iPhone-ra, iPadre és Androidra készült telefonos alkalmazás ugyanúgy tartja ezeket, mint ez a számítógép:

- könyvjelzők és kiemelések
- a napló: a telefonon írt vagy módosított bejegyzések az itteni naplófájljaiba mentődnek
- az imalista
- a bibliaolvasási tervek, a kipipált napok és a Csendes idő lépései
- a hozzáadott elmélkedési webhelyek
- a Legutóbbiak, és hogy melyik fejezetnél tart az egyes könyvekben

A mai dicsőítő énekeket és záró igét, amelyeket itt választ ki, az alkalmazás elküldi a telefonra, hogy ott lejátszhassa és elolvashassa.

Telefon vagy táblagép párosítása:

1. A [Beállítások › Telefonok és táblagépek](app:settings#phones-and-tablets) alatt kattintson a **Párosító kód megjelenítése** gombra.
2. A telefonos alkalmazásban lépjen a ☰ › Beállítások › Szinkronizálás menüpontra, koppintson a **Párosítás a számítógépével** gombra, és írja be a kódot.

- A kód 2 percig működik, amíg a Beállítások nyitva van. Ha ötször hibásan írják be, nem működik tovább: kérjen újat.
- Amíg nincs párosított eszköz, és kód sem látható, ez a számítógép egyáltalán nem figyel a telefonokra.
- A szinkronizálás titkosított, így senki más nem olvashatja a Wi-Fi-hálózaton.

Ezután magától szinkronizál, valahányszor a telefonos alkalmazás nyitva van ugyanazon a Wi-Fi-hálózaton, mint ez a számítógép, és itt fut a Two-edged Sword.

- A telefonon végzett módosítás ezen a számítógépen keresztül jut el a többi telefonjára.
- Ha ugyanazt két helyen módosították, a későbbi módosítás érvényes. A két helyen módosított naplóbejegyzés kétszer marad meg: ennek a számítógépnek a változata, és a telefoné egy „(from iPhone)” címet viselő másolatként.
- A szinkronizálás csak akkor töröl valamit, ha az alkalmazásban törölték. A más jegyzetalkalmazásban törölt naplóbejegyzés visszajön.
- Mielőtt a szinkronizálás módosítaná a napló fájljait, másolatot készít róluk.
- Ha a Beállításokban megváltozik a napló mappája, a telefonok bejegyzései az új mappába mentődnek.

A Beállítások › Telefonok és táblagépek minden eszköz legutóbbi szinkronizálását mutatja: „Szinkronizálva ekkor: 2 perce · 3 elküldve, 1 fogadva”, vagy hogy miért nem sikerült. Ha valami nincs rendben, egy pont jelenik meg az oldalsáv **Beállítások** elemén. A borostyánsárga azt jelenti, hogy egy eszköz legutóbbi szinkronizálása nem sikerült, vagy több mint egy hete nem szinkronizált; a piros azt, hogy az Ön beavatkozására van szükség. Az elemleírása megmondja, melyik eszközről van szó; rákattintva megnyílik a Telefonok és táblagépek.

## Licenc és köszönetnyilvánítás

A Two-edged Sword szabad szoftver, a GNU General Public License 3-as vagy későbbi verziója alatt.

- Használhatja, megoszthatja és módosíthatja.
- Mindennek, amit továbbad, akár módosítva, akár nem, ugyanazon licenc alatt szabadnak kell maradnia, a forráskódjával együtt.
- Semmilyen garanciát nem vállal.
- A licenc a forráskód `LICENSE` fájljában és a [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html) oldalon olvasható.

A Bibliákra és könyvekre a saját feltételeik vonatkoznak:

| Mi | Feltételek |
|---|---|
| A beépített modulok | Többségük közkincs. Minden modul ⓘ gombja a Könyvtár képernyőn megmondja, honnan származik. A borítókat az alkalmazáshoz rajzolták, a Google Fonts betűtípusaival (SIL Open Font License). Nyílt licencűek: az OpenBible.info helyei, párhuzamos igehelyei és a térképeken szereplő helyek (CC BY), a STEPBible szóról szóra angol fordítása (CC BY), a GLAUx Septuaginta-szóalakjai az LXX-Brenton+ modulban (CC BY-SA), Ginsburg héber Bibliája (Apache 2.0 és GPL 3), a Miqra according to the Masorah a héber Wikiforrásból (CC BY-SA). Csak nem kereskedelmi célra: a Vulg-C+, amelynek címkézése a PROIEL treebanken tanított modellből származik (CC BY-NC-SA), valamint a Targum+ és a Ps-Jon+, amelyek angol szövege részben Jastrow szótárának digitalizált változatából való (CC BY-NC); mindhármat hagyja ki minden olyan buildből, amelyet eladnak |
| A forráskód szkriptjeivel készült modulok | Ahogy az egyes szkriptek írják: a legtöbb közkincs vagy CC BY (STEPBible, Open Scriptures), néhány személyes tanulmányozásra |
| Az e-Sword X moduljai | Az e-Sword licence: ott olvassa őket, ahol az e-Sword tárolja, soha nem másolja |
| A természetes offline hangok | Kokoro: Apache 2.0 (az eSpeak NG adatai GPL 3). Héber (BlueTTS): MIT, a hangdekódere BigScience OpenRAIL-M, a magánhangzó-pontozás a RenikudPlus műve (Apache 2.0), a hangok a LibriTTS-R-ből (CC BY 4.0). Görög (Pocket): CC BY 4.0, a Kyutai Pocket TTS-éből, a hangok a Mozilla Common Voice-ból (CC0). Nem használhatók valódi személy megszemélyesítésére, sem arra, hogy amit mondanak, valódi felvételnek tüntessék fel |

Az alkalmazás betűtípusai a SIL Open Font License alá tartoznak.

Köszönet Rick Meyersnek az e-Swordért ([Köszönet az e-Swordnek](library.md#thanks-to-e-sword)).

Köszönet Tony Liunak ([feitonyliu](https://github.com/feitonyliu)) az alkalmazás 55 nyelvre készült fordításaiért és tíz nyelven szóló természetes offline hangjaiért.
