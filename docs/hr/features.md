<!-- source: features.md 7fce9297767f -->

# Značajke

Aplikacija za proučavanje Biblije za macOS i Windows, za čitanje Biblija, komentara, rječnika i knjiga uz vlastite bilješke. Dolazi s vlastitom knjižnicom tih djela, pa radi i kad ništa drugo nije instalirano: [vodič za Knjižnicu](library.md#built-in-modules) ih navodi. Čita i module u formatima e-Sword X: one koje sam dodaš, a na Macu i knjižnicu e-Sword X ako je imaš. Nikad ih ne mijenja: tvoj dnevnik, isticanja i planovi čuvaju se odvojeno.

<!-- github -->
**Sadržaj:** [Prvo pokretanje](#first-run) · [Nove verzije](#updates) · [Na Windowsima](#on-windows) · [Snalaženje](#getting-around) · [Jezici](#languages) · [Pomozi provjeriti prijevod](#help-check-a-translation) · [Postavke](#settings) · [Sinkronizacija s telefonom](#sync-with-your-phone) · [Licenca i zahvale](#licence-and-credits)
<!-- /github -->

| Stranica | Što sadrži |
|---|---|
| [Uvod](getting-started.md) | Vodiči korak po korak kroz sve što aplikacija radi |
| [Upute](https://two-edged-sword.davies.co.za/tutorials/) | Na web-stranici: pet uputa, svaka je jedan stvaran zadatak sa slikom za svaki korak |
| [Čitanje](reading.md) | Čitanje uz okno za proučavanje, knjige i razmišljanja, Slušaj, pjesme za poglavlje |
| [Proučavanje](study.md) | Usporedba prijevoda, Pretraga, Proučavanje riječi |
| [Prijevodi i rukopisi](manuscripts.md) | Razlike u odnosu na KJV, grčki i hebrejski, Povijest KJV-a, targumi i Talmud |
| [Dnevnik](journal.md) | Unosi povezani s recima, usklađeni s aplikacijama za bilješke u Markdownu kao što je [Brainstead](https://brainstead.davies.co.za/), i ispisani kao PDF |
| [Tiho vrijeme](quiet-time.md) | Planovi čitanja, glazba za štovanje, podsjetnik, traka izbornika |
| [Molitva](prayer.md) | Tvoj molitveni popis: kategorije, molitvene potrebe, uslišane molitve, molitva redom |
| [Pitaj](ask.md) | AI pomoćnik i što šalje |
| [Knjižnica](library.md) | Tvoji moduli, dodavanje i izrada novih |

## Prvo pokretanje

<!-- mac -->
Aplikaciju je Apple ovjerio (notarizirao), pa se otvara kao svaka druga aplikacija za Mac.

Nakon toga macOS jednom pita za svaku stvar koju aplikacija koristi:

| Upit | Kada | Za što |
|---|---|---|
| Pristup podacima drugih aplikacija | Prvo pokretanje, ako je e-Sword X instaliran | Čitanje knjižnice e-Sword X |
| Mapa Dokumenti | Prvo spremanje u dnevnik | Dnevnik, u Dokumenti › Two-edged Sword |
| Obavijesti | Uključivanje dnevnog podsjetnika | [Podsjetnik](quiet-time.md#daily-reminder) |
| Upravljanje Glazbom | Prva pjesma za štovanje | [Glazba za štovanje](quiet-time.md#worship-music) |

Ono što si greškom odbio možeš dopustiti u Postavkama sustava › Privatnost i sigurnost.
<!-- /mac -->

<!-- windows -->
Aplikacija nema digitalni potpis. Ako Windows pri pokretanju instalacijskog programa javi da je zaštitio tvoje računalo, klikni **More info** (Više informacija), zatim **Run anyway** (Ipak pokreni). Instalira se samo za tvoj račun, ne treba administratorsku lozinku i ne traži nikakva druga dopuštenja.
<!-- /windows -->

## Nove verzije

- Aplikacija jednom dnevno provjerava ima li nove verzije, i ubrzo nakon što se otvori.
- Kad je ima, sljedeći put kad je njezin prozor ispred kaže što je novo i ponudi **Instaliraj i ponovno pokreni**, **Kasnije** (ponovno pita sljedeći dan) ili **Preskoči ovu verziju**. Esc znači Kasnije.
- Instalacija prikazuje napredak preuzimanja, sprema tvoj rad i ponovno pokreće aplikaciju.
- **Provjeri ima li novih verzija…** provjerava odmah. Nalazi se na dnu Postavki te u <!-- mac -->izborniku aplikacije<!-- /mac --><!-- github --> na Macu ili u <!-- /github --><!-- windows -->izborniku u području obavijesti<!-- /windows --><!-- github --> na Windowsima<!-- /github -->.<!-- windows --> Nova verzija instalira se uz prozor s napretkom i ponovno otvara aplikaciju.<!-- /windows -->
- Nova verzija čeka dok Pitaj odgovara ili dok se gradi indeks za pretragu.

<!-- windows -->
## Na Windowsima

Na Windowsima radi jednako, osim ovoga:

| | Na Windowsima |
|---|---|
| Prečaci | Ctrl umjesto ⌘, kako ih prikazuju izbornici i pomoć |
| e-Sword | Moduli e-Sworda za Windows ne mogu se čitati: njihov je tekst šifriran. Moduli u formatima e-Sword X rade, u tvojoj mapi modula ([Dodavanje modula](library.md#adding-modules)) |
| Tvoji podaci | U `%APPDATA%\Two-edged Sword`. Deinstalacija s označenim **Delete the application data** (Izbriši podatke aplikacije) uklanja ih; tvoj dnevnik u Dokumentima ostaje |
| Glasovi | Vlastiti glasovi Windowsa: dodaj još, uključujući hebrejski i grčki, kako kaže [Bolji glasovi](reading.md#better-voices) |
| Pravopis | Vlastita provjera pravopisa Windowsa. Gramatiku provjerava Harper, kao na Macu |
| Pjesme za štovanje | Glazbene datoteke u tvojoj mapi Glazba, koje reproducira aplikacija ([Glazba za štovanje](quiet-time.md#worship-music)) |
| Prozor | Nema naslovne trake: smanji, povećaj i zatvori su gore desno. Povuci prazni dio gornje trake da pomakneš prozor, a dvoklikni ga da ga povećaš. Zadrži pokazivač iznad gumba za povećanje za rasporede prozora u sustavu Windows 11 |
| Ikona u traci izbornika | U području obavijesti, pokraj sata, s Pomoći i Provjeri ima li novih verzija… |
| Pitaj | Svaki AI alat instalira se u tvoj račun na Windowsima ([Pitaj](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Snalaženje

| Tipke | Što rade |
|---|---|
| ⌘1 do ⌘9 | Promjena zaslona |
| ⌘K | Idi na referencu, riječ, Strongov broj ili naredbu |
| ⌘[ i ⌘] | Natrag i naprijed, tamo gdje si bio |
| ⌘, | Postavke |
| ⌘+ i ⌘− | Veći ili manji tekst za čitanje: Biblija, knjige, dnevnik i okno za proučavanje |
| ⌘P | Reproduciraj ili pauziraj čitanje naglas ([Slušaj](reading.md#listen)) |
| ? ili ⌘? | Pomoć za zaslon na kojem si |

- **Natrag i naprijed** su gore lijevo.
- **Bočna traka** navodi tvoje knjižne oznake i nedavna poglavlja. Zadrži pokazivač iznad jednog za pregled; × ga uklanja. Nedavno poglavlje otvara se u Bibliji u kojoj je čitano.
- Zadrži pokazivač iznad bilo koje kontrole da vidiš što radi.
- **?** gore desno otvara pomoć uz zaslon, na dijelu za taj zaslon. Tipkaj za pretraživanje svih vodiča. **Uvod** i **Sve teme** otvaraju ostale vodiče. **Pitaj o Two-edged Sword**, na dnu, umjesto toga pita pomoćnika. Esc je zatvara.
<!-- mac -->
- Izbornik **Pomoć** ima i **Two-edged Sword Website** (web-stranica Two-edged Sworda). **About Two-edged Sword** (O Two-edged Swordu), u izborniku aplikacije, prikazuje verziju.
<!-- /mac -->

## Jezici

- **Jezik**, u [Postavkama](app:settings#appearance), prebacuje sučelje između engleskog i pedeset četiri druga jezika. Svaki je naveden u vlastitom pismu: Español, 简体中文, العربية, עברית.
- Svi su potpuno prevedeni, ali većinu još nije pročitao netko tko govori taj jezik, pa neki izrazi mogu biti neobični ili pogrešni. Izbornik takve označava s „još nije provjereno”.
- Nazivi knjiga u bočnoj traci, čitaču i izbornicima prikazuju se na jeziku sučelja: 創世記 na japanskom, Бытие na ruskom.
- Promjena jezika prebacuje i zadani prijevod na najkorišteniju Bibliju tog jezika, ako je tvoja knjižnica ima.
- العربية (arapski), עברית (hebrejski) i ܣܘܪܝܝܐ (sirski) čitaju se zdesna nalijevo: cijeli se raspored zrcali, a svaka Biblija zadržava vlastiti smjer.
- Osim zadane Biblije, jezik sučelja ne mijenja ništa drugo. Biblije, komentari i tvoj dnevnik ostaju na svojim jezicima, a ono što pišeš nikad se ne prevodi.
- Vodiči pomoći i aplikacija na telefonu također se prikazuju na jeziku sučelja; aplikacija na telefonu slijedi jezik samog telefona dok u njezinim Postavkama ne odabereš drugi. Izbornik aplikacije na Macu zasad je na engleskom.

## Pomozi provjeriti prijevod

Ako govoriš neki od tih jezika, možeš pomoći drugima da čitaju aplikaciju na njemu.

- Pročitaj aplikaciju na svom jeziku i zabilježi sve što je pogrešno, nejasno ili neprirodno.
- Provjerite i promijenite prijevod na [stranici za prijevod](https://translate.two-edged-sword.workers.dev) u svojem web-pregledniku. Ona prikazuje aplikaciju na engleskom i na vašem jeziku jednu uz drugu i govori vam što učiniti.
- Vaše se ime navodi u napomenama uz izdanje kada izađe nova verzija s vašim izmjenama.
- Kad netko pročita cijeli jezik, oznaka „još nije provjereno” se uklanja, uz njegovo ime ako to želi.

## Postavke

Odjeljci Postavki, redom:

- **[Izgled](app:settings#appearance)**: tema, [jezik](#languages), font i veličina za čitanje, Isusove riječi u crvenom, engleski ispod svake riječi u grčkim i hebrejskim Biblijama, uključuju li kopirani reci svoje brojeve te jedan redak po retku ili odlomci.
- **[Biblije](app:settings#bibles)**: zadani prijevod, do tri omiljena, stupci za [Usporedbu](app:compare) i koliko se modula čita.
- **[Isticanja](app:settings#highlights)**: naziv za svaku od osam boja, primjerice tema koju njome označavaš („Obećanja”).
- **[Slušanje](app:settings#listening)**: glas, prirodni offline glasovi za preuzimanje, hebrejski, grčki i latinski glasovi, izgovori, brzina te tijekom čitanja naglas: isticanje svake riječi, nastavak u sljedeće poglavlje ili unos u dnevniku, čitanje brojeva redaka. Također slike koje se prikazuju dok svira pjesma, s retkom ispod svake i Biblijom iz koje je.
- **[Dnevnik](app:settings#journal)**: gdje se unosi spremaju, bilješke uz retke i provjera gramatike.
- **[AI pomoćnik](app:settings#ai-assistant)**: koji su alati instalirani, zadani model, što Pitaj smije čitati i slati, predlaže li sljedeće pitanje te tvoji razgovori ([Pitaj](ask.md)).
- **[Tiho vrijeme](app:settings#quiet-time)**: dnevni podsjetnik i što učiniti kad zaostaneš.
- **[Telefoni i tableti](app:settings#phones-and-tablets)**: uparivanje telefona i uparene uređaji, s vremenom zadnje sinkronizacije svakog ([Sinkronizacija s telefonom](#sync-with-your-phone)).
- Na dnu: verzija aplikacije, njezina licenca, **Web-stranica** i **Provjeri ima li novih verzija…**.

## Sinkronizacija s telefonom

Aplikacija za telefon, za iPhone, iPad i Android, održava ovo jednakim kao na ovom računalu:

- knjižne oznake i isticanja
- dnevnik: unosi napisani ili promijenjeni na telefonu spremaju se u tvoje datoteke dnevnika ovdje
- molitveni popis
- planovi čitanja, označeni dani i koraci Tihog vremena
- web-stranice s razmišljanjima koje si dodao
- Nedavno i poglavlje do kojeg si stigao u svakoj knjizi

Današnje pjesme za štovanje i završni redak, odabrani ovdje, šalju se na telefon da ih ondje reproduciraš i pročitaš.

Za uparivanje telefona ili tableta:

1. U [Postavke › Telefoni i tableti](app:settings#phones-and-tablets) klikni **Prikaži kôd za uparivanje**.
2. U aplikaciji na telefonu idi na ☰ › Postavke › Sinkronizacija, dodirni **Upari sa svojim računalom** i upiši kôd.

- Kôd radi 2 minute, dok su Postavke otvorene. Ako se pet puta pogrešno upiše, prestaje raditi: prikaži novi.
- Dok uređaj nije uparen ili se ne prikazuje kôd, ovo računalo uopće ne osluškuje telefone.
- Sinkronizacija je šifrirana, pa je nitko drugi na Wi-Fi mreži ne može čitati.

Nakon toga sinkronizira se sama kad god je aplikacija na telefonu otvorena na istoj Wi-Fi mreži kao ovo računalo, a Two-edged Sword ovdje radi.

- Promjena napravljena na jednom telefonu stiže do tvojih ostalih telefona preko ovog računala.
- Ako je ista stvar promijenjena na dva mjesta, pobjeđuje kasnija promjena. Unos u dnevniku promijenjen na dva mjesta čuva se dvaput: onaj s ovog računala i onaj s telefona kao kopija naslovljena "(from iPhone)".
- Sinkronizacija nešto uklanja samo kad je izbrisano u aplikaciji. Unos u dnevniku izbrisan u nekoj drugoj aplikaciji za bilješke vraća se.
- Prije nego što sinkronizacija promijeni datoteke dnevnika, čuva njihovu kopiju.
- Ako se mapa dnevnika promijeni u Postavkama, unosi s telefona spremaju se u novu mapu.

Postavke › Telefoni i tableti prikazuju zadnju sinkronizaciju svakog uređaja: „Sinkronizirano prije 2 min · poslano 3, primljeno 1” ili zašto nije uspjela. Kad nešto nije u redu, na **Postavke** u bočnoj traci pojavi se točka. Narančasta znači da zadnja sinkronizacija nekog uređaja nije uspjela ili se nije sinkronizirao više od tjedan dana; crvena znači da te treba. Njezin opis kaže koji je uređaj; klik na nju otvara Telefone i tablete.

## Licenca i zahvale

Two-edged Sword je slobodan softver pod licencom GNU General Public License, verzija 3 ili novija.

- Smiješ ga koristiti, dijeliti i mijenjati.
- Sve što proslijediš, promijenjeno ili ne, mora ostati slobodno pod istom licencom, uz izvorni kod.
- Dolazi bez ikakvog jamstva.
- Licenca je u `LICENSE` u izvornom kodu i na [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblije i knjige zadržavaju vlastite uvjete:

| Što | Uvjeti |
|---|---|
| Ugrađeni moduli | Većinom javno dobro. Oznaka ⓘ svakog modula na zaslonu Knjižnica kaže odakle je. Naslovnice su nacrtane za aplikaciju, fontovima iz Google Fonts (SIL Open Font License). Pod otvorenom licencom: mjesta, unakrsne reference i mjesta na kartama s OpenBible.info (CC BY), engleski riječ po riječ iz STEPBiblea (CC BY), oblici riječi Septuaginte iz GLAUxa u LXX-Brenton+ (CC BY-SA), Ginsburgova hebrejska Biblija (Apache 2.0 i GPL 3), Miqra prema Masori s hebrejskog Wikizvora (CC BY-SA). Samo za nekomercijalnu uporabu: Vulg-C+, čije označavanje dolazi od modela treniranog na korpusu PROIEL (CC BY-NC-SA), te Targum+ i Ps-Jon+, čiji engleski dijelom dolazi iz digitalizacije Jastrowljeva rječnika (CC BY-NC); izostavi sva tri iz svake verzije koja se prodaje |
| Moduli izrađeni skriptama iz izvornog koda | Kako kaže svaka skripta: većinom javno dobro ili CC BY (STEPBible, Open Scriptures), nekoliko za osobno proučavanje |
| Moduli e-Sword X | Licenca e-Sworda: čitaju se ondje gdje ih e-Sword čuva, nikad se ne kopiraju |
| Prirodni offline glasovi | Kokoro: Apache 2.0 (njegovi podaci eSpeak NG GPL 3). Hebrew (BlueTTS): MIT, njegov audio dekoder BigScience OpenRAIL-M, vokalizacija pomoću RenikudPlus (Apache 2.0), glasovi iz LibriTTS-R (CC BY 4.0). Greek (Pocket): CC BY 4.0, iz Kyutaijeva Pocket TTS, glasovi iz Mozilla Common Voice (CC0). Ne smiju se koristiti za oponašanje stvarne osobe niti za predstavljanje onoga što govore kao stvarne snimke |

Fontovi aplikacije su pod licencom SIL Open Font License.

Hvala Ricku Meyersu za e-Sword ([Hvala e-Swordu](library.md#thanks-to-e-sword)).

Hvala Tonyju Liuu ([feitonyliu](https://github.com/feitonyliu)) za prijevode aplikacije na 55 jezika i njezine prirodne offline glasove na deset jezika.
