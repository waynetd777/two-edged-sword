<!-- source: features.md 7fce9297767f -->

# Funkcije

Aplikacija za preučevanje Svetega pisma za macOS in Windows, v kateri berete Biblije, komentarje, slovarje in knjige ob svojih zapiskih. Priložena ji je knjižnica takih del, zato deluje brez česar koli drugega: našteva jih [vodnik po knjižnici](library.md#built-in-modules). Bere tudi module v formatih e-Sword X: tiste, ki jih dodate sami, na Macu pa tudi knjižnico e-Sword X, če jo imate. Nikoli jih ne spreminja: vaš dnevnik, poudarki in načrti so shranjeni ločeno.

<!-- github -->
**Vsebina:** [Prvi zagon](#first-run) · [Posodobitve](#updates) · [V sistemu Windows](#on-windows) · [Premikanje po aplikaciji](#getting-around) · [Jeziki](#languages) · [Pomagajte preveriti prevod](#help-check-a-translation) · [Nastavitve](#settings) · [Sinhronizacija s telefonom](#sync-with-your-phone) · [Licenca in zahvale](#licence-and-credits)
<!-- /github -->

| Stran | Kaj vsebuje |
|---|---|
| [Za začetek](getting-started.md) | Vodenje po korakih skozi vse, kar aplikacija zna |
| [Vadnice](https://two-edged-sword.davies.co.za/tutorials/) | Na spletni strani: pet vadnic, vsaka je resnična naloga s sliko za vsak korak |
| [Branje](reading.md) | Branje s področjem za študij, knjige in premišljevanja, poslušanje, pesmi za poglavje |
| [Študij](study.md) | Primerjava prevodov, iskanje, študij besed |
| [Prevodi in rokopisi](manuscripts.md) | Razlike od KJV, grščina in hebrejščina, Zgodovina KJV, targumi in Talmud |
| [Dnevnik](journal.md) | Vnosi, povezani z vrsticami, usklajeni z aplikacijami za zapiske v formatu Markdown, kot je [Brainstead](https://brainstead.davies.co.za/), in natisnjeni kot PDF |
| [Tihi čas](quiet-time.md) | Bralni načrti, glasba za čaščenje, opozorilo, menijska vrstica |
| [Molitev](prayer.md) | Vaš molitveni seznam: kategorije, molitvene potrebe, uslišane molitve, molitev po vrsti |
| [Vprašaj](ask.md) | AI-pomočnik in kaj pošilja |
| [Knjižnica](library.md) | Vaši moduli, dodajanje in izdelava novih |

## Prvi zagon

<!-- mac -->
Aplikacija je overjena pri Applu, zato se odpre kot vsaka druga aplikacija za Mac.

Nato macOS za vsako stvar, ki jo aplikacija uporablja, enkrat vpraša za dovoljenje:

| Poziv | Kdaj | Za kaj |
|---|---|---|
| Dostop do podatkov drugih aplikacij | Ob prvem zagonu, če je nameščen e-Sword X | Branje knjižnice e-Sword X |
| Mapa Dokumenti | Ob prvem shranjevanju dnevnika | Dnevnik, v Dokumenti › Two-edged Sword |
| Obvestila | Ob vklopu dnevnega opozorila | [Opozorilo](quiet-time.md#daily-reminder) |
| Upravljanje aplikacije Music | Ob prvi pesmi za čaščenje | [Glasba za čaščenje](quiet-time.md#worship-music) |

Kar ste pomotoma zavrnili, lahko dovolite v Sistemskih nastavitvah › Zasebnost in varnost.
<!-- /mac -->

<!-- windows -->
Aplikacija ni digitalno podpisana. Če Windows ob zagonu namestitvenega programa sporoči, da je zaščitil vaš računalnik, kliknite **Več informacij** in nato **Vseeno zaženi**. Namesti se samo za vaš račun, ne potrebuje skrbniškega gesla in ne zahteva nobenih drugih dovoljenj.
<!-- /windows -->

## Posodobitve

- Aplikacija enkrat na dan in kmalu po zagonu preveri, ali je na voljo nova različica.
- Ko je, ob naslednjem prikazu okna v ospredju pove, kaj je novega, in ponudi **Namesti in znova zaženi**, **Kasneje** (vpraša znova naslednji dan) ali **Preskoči to različico**. Esc pomeni Kasneje.
- Namestitev prikazuje napredek prenosa, shrani vaše delo in znova zažene aplikacijo.
- **Preveri posodobitve…** preveri takoj. Najdete ga na dnu Nastavitev in v <!-- mac -->meniju aplikacije<!-- /mac --><!-- github --> na Macu oziroma v <!-- /github --><!-- windows -->meniju v obvestilnem predelu<!-- /windows --><!-- github --> v sistemu Windows<!-- /github -->.<!-- windows --> Posodobitev se namesti z oknom napredka in znova odpre aplikacijo.<!-- /windows -->
- Posodobitev počaka, dokler Vprašaj odgovarja ali se gradi iskalni indeks.

<!-- windows -->
## V sistemu Windows

V sistemu Windows deluje enako, razen:

| | V sistemu Windows |
|---|---|
| Bližnjice | Ctrl namesto ⌘, kot jih prikazujejo meniji in pomoč |
| e-Sword | Modulov e-Sword za Windows ni mogoče brati: njihovo besedilo je šifrirano. Moduli v formatih e-Sword X delujejo, v vaši mapi z moduli ([Dodajanje modulov](library.md#adding-modules)) |
| Vaši podatki | V `%APPDATA%\Two-edged Sword`. Odstranitev z obkljukano možnostjo **Izbriši podatke aplikacije** jih izbriše; vaš dnevnik v Dokumentih ostane |
| Glasovi | Glasovi sistema Windows: dodajte nove, tudi hebrejske in grške, kot pove [Boljši glasovi](reading.md#better-voices) |
| Črkovanje | Črkovalnik sistema Windows. Slovnico preverja Harper, kot na Macu |
| Pesmi za čaščenje | Glasbene datoteke v vaši mapi Glasba, ki jih predvaja aplikacija ([Glasba za čaščenje](quiet-time.md#worship-music)) |
| Okno | Brez naslovne vrstice: pomanjšaj, povečaj in zapri so zgoraj desno. Okno premaknete tako, da povlečete prazen del zgornje vrstice; z dvoklikom nanj ga povečate. Za postavitve pripenjanja sistema Windows 11 se z miško ustavite nad gumbom za povečavo |
| Ikona v menijski vrstici | V obvestilnem predelu ob uri, s Pomočjo in Preveri posodobitve… |
| Vprašaj | Vsako orodje AI je nameščeno v vašem računu Windows ([Vprašaj](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Premikanje po aplikaciji

| Tipke | Kaj naredijo |
|---|---|
| ⌘1 do ⌘9 | Preklop med zasloni |
| ⌘K | Pojdi na sklic, besedo, številko Strong's ali ukaz |
| ⌘[ in ⌘] | Nazaj in naprej, tja, kjer ste bili |
| ⌘, | Nastavitve |
| ⌘+ in ⌘− | Večje ali manjše besedilo za branje: Biblija, knjige, dnevnik in področje za študij |
| ⌘P | Predvajaj ali zaustavi branje na glas ([Poslušaj](reading.md#listen)) |
| ? ali ⌘? | Pomoč za zaslon, na katerem ste |

- **Nazaj in naprej** sta zgoraj levo.
- **Stranska vrstica** prikazuje vaše zaznamke in nedavna poglavja. Za predogled se z miško ustavite nad enim; × ga odstrani. Nedavno poglavje se odpre v Bibliji, v kateri ste ga brali.
- Z miško se ustavite nad katerim koli gumbom, da vidite, kaj naredi.
- **?** zgoraj desno odpre pomoč ob zaslonu, na delu za ta zaslon. Tipkajte, da iščete po vseh vodnikih. **Za začetek** in **Vse teme** odpreta druge vodnike. **Vprašaj o Two-edged Sword** na dnu namesto tega vpraša pomočnika. Esc jo zapre.
<!-- mac -->
- Meni **Help** ima tudi **Two-edged Sword Website**. **About Two-edged Sword** v meniju aplikacije prikaže različico.
<!-- /mac -->

## Jeziki

- **Jezik** v [Nastavitvah](app:settings#appearance) preklopi vmesnik med angleščino in štiriinpetdesetimi drugimi jeziki. Vsak je naveden v svoji pisavi: Español, 简体中文, العربية, עברית.
- Vsi so v celoti prevedeni, vendar jih večine še ni prebral nekdo, ki jezik govori, zato je lahko kakšna beseda nenavadna ali napačna. Meni jih označi z »še ni preverjeno«.
- Imena knjig v stranski vrstici, bralniku in izbiralnikih so prikazana v jeziku vmesnika: 創世記 v japonščini, Бытие v ruščini.
- Ob menjavi jezika se privzeti prevod preklopi na najbolj razširjeno Biblijo v tem jeziku, če jo vaša knjižnica ima.
- العربية (arabščina), עברית (hebrejščina) in ܣܘܪܝܝܐ (sirščina) se berejo od desne proti levi: zrcali se celotna postavitev, vsaka Biblija pa ohrani svojo smer.
- Razen privzete Biblije jezik vmesnika ne spremeni ničesar drugega. Biblije, komentarji in vaš dnevnik ostanejo v svojih jezikih, vaše pisanje pa se nikoli ne prevaja.
- Tudi vodniki pomoči in aplikacija za telefon so prikazani v jeziku vmesnika; aplikacija za telefon sledi jeziku telefona, dokler v njenih Nastavitvah ne izberete drugega. Meni aplikacije na Macu je zaenkrat v angleščini.

## Pomagajte preveriti prevod

Če govorite enega od jezikov, lahko pomagate drugim brati aplikacijo v njem.

- Preberite aplikacijo v svojem jeziku in si zapišite vse, kar je napačno, nejasno ali nenaravno.
- Prevod preverite in spremenite na [strani za prevajanje](https://translate.two-edged-sword.workers.dev) v svojem spletnem brskalniku. Prikazuje aplikacijo v angleščini in v vašem jeziku drugo ob drugi ter vam pove, kaj storiti.
- Ko izide nova različica z vašimi spremembami, je vaše ime navedeno v opombah ob izdaji.
- Ko nekdo prebere celoten jezik, oznaka »še ni preverjeno« izgine, po želji z njegovim imenom.

## Nastavitve

Razdelki Nastavitev po vrsti:

- **[Videz](app:settings#appearance)**: tema, [jezik](#languages), pisava in velikost besedila za branje, Jezusove besede v rdeči, angleščina pod vsako besedo v grških in hebrejskih Biblijah, ali kopirane vrstice vključujejo svoje številke ter vsaka vrstica v svoji vrsti ali odstavki.
- **[Biblije](app:settings#bibles)**: privzeti prevod, do tri priljubljene, stolpci v [Primerjaj](app:compare) in koliko modulov se bere.
- **[Poudarki](app:settings#highlights)**: ime za vsako od osmih barv, na primer tema, ki jo z njo označujete (»Obljube«).
- **[Poslušanje](app:settings#listening)**: glas, naravni glasovi brez povezave za prenos, hebrejski, grški in latinski glasovi, izgovorjave, hitrost ter med branjem na glas: poudari vsako besedo, nadaljuj v naslednje poglavje ali dnevniški vnos, beri številke vrstic. Tudi slike, prikazane med predvajanjem pesmi, z vrstico pod vsako in Biblijo, iz katere je.
- **[Dnevnik](app:settings#journal)**: kam se shranjujejo vnosi, opombe ob vrsticah in preverjanje slovnice.
- **[AI-pomočnik](app:settings#ai-assistant)**: katera orodja so nameščena, privzeti model, kaj Vprašaj sme brati in pošiljati, ali predlaga naslednje vprašanje, in vaši klepeti ([Vprašaj](ask.md)).
- **[Tihi čas](app:settings#quiet-time)**: dnevno opozorilo in kaj storiti, ko zaostanete.
- **[Telefoni in tablice](app:settings#phones-and-tablets)**: seznanjanje telefona in seznanjene naprave, s časom zadnje sinhronizacije vsake ([Sinhronizacija s telefonom](#sync-with-your-phone)).
- Na dnu: različica aplikacije, njena licenca, **Spletna stran** in **Preveri posodobitve…**.

## Sinhronizacija s telefonom

Aplikacija za telefon, za iPhone, iPad in Android, ohranja enako kot na tem računalniku:

- zaznamke in poudarke
- dnevnik: vnosi, napisani ali spremenjeni na telefonu, se shranijo v vaše dnevniške datoteke tukaj
- molitveni seznam
- bralne načrte, obkljukane dneve in korake Tihega časa
- spletne strani s premišljevanji, ki ste jih dodali
- Nedavno in poglavje, pri katerem ste v vsaki knjigi

Današnje pesmi za čaščenje in zaključna vrstica, izbrane tukaj, se pošljejo na telefon, da jih tam predvajate in preberete.

Seznanjanje telefona ali tablice:

1. V [Nastavitvah › Telefoni in tablice](app:settings#phones-and-tablets) kliknite **Prikaži kodo za seznanjanje**.
2. V aplikaciji za telefon pojdite na ☰ › Nastavitve › Sinhronizacija, tapnite **Seznani z računalnikom** in vnesite kodo.

- Koda deluje 2 minuti, medtem ko so Nastavitve odprte. Če jo petkrat vnesete napačno, preneha delovati: prikažite novo.
- Dokler naprava ni seznanjena ali koda ni prikazana, ta računalnik telefonov sploh ne posluša.
- Sinhronizacija je šifrirana, zato je nihče drug v omrežju Wi-Fi ne more prebrati.

Nato se sinhronizira samodejno, kadar je aplikacija za telefon odprta v istem omrežju Wi-Fi kot ta računalnik in Two-edged Sword teče tukaj.

- Sprememba, narejena na telefonu, pride do vaših drugih telefonov prek tega računalnika.
- Če je bila ista stvar spremenjena na dveh mestih, obvelja poznejša sprememba. Dnevniški vnos, spremenjen na dveh mestih, se ohrani dvakrat: različica tega računalnika in različica telefona kot kopija z naslovom »(from iPhone)«.
- Sinhronizacija odstrani nekaj le, če je bilo izbrisano v aplikaciji. Dnevniški vnos, izbrisan v drugi aplikaciji za zapiske, se vrne.
- Preden sinhronizacija spremeni dnevniške datoteke, shrani njihovo kopijo.
- Če se mapa dnevnika v Nastavitvah spremeni, se vnosi s telefonov shranijo v novo mapo.

Nastavitve › Telefoni in tablice prikazujejo zadnjo sinhronizacijo vsake naprave: »Synced 2 min ago · 3 sent, 1 received« ali zakaj ni uspela. Ko nekaj ni v redu, se na **Nastavitve** v stranski vrstici prikaže pika. Oranžna pomeni, da zadnja sinhronizacija naprave ni uspela ali da se ni sinhronizirala več kot teden dni; rdeča pomeni, da potrebuje vas. Njen opis orodja pove, katera naprava; klik nanjo odpre Telefoni in tablice.

## Licenca in zahvale

Two-edged Sword je prosto programje pod licenco GNU General Public License, različica 3 ali novejša.

- Smete ga uporabljati, deliti in spreminjati.
- Vse, kar posredujete naprej, spremenjeno ali ne, mora ostati prosto pod isto licenco, skupaj z izvorno kodo.
- Na voljo je brez kakršne koli garancije.
- Licenca je v `LICENSE` v izvorni kodi in na [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblije in knjige ohranijo svoje pogoje:

| Kaj | Pogoji |
|---|---|
| Vgrajeni moduli | Večinoma javna domena. ⓘ ob vsakem modulu na zaslonu Knjižnica pove, od kod je. Platnice so narisane za aplikacijo, s pisavami iz Google Fonts (SIL Open Font License). Pod odprto licenco: kraji, navzkrižni sklici in kraji na zemljevidih OpenBible.info (CC BY), angleščina beseda za besedo STEPBible (CC BY), oblike besed Septuaginte GLAUx v LXX-Brenton+ (CC BY-SA), Ginsburgova hebrejska Biblija (Apache 2.0 in GPL 3), Miqra according to the Masorah s hebrejskega Wikivira (CC BY-SA). Samo za nekomercialno rabo: Vulg-C+, katerega označevanje izvira iz modela, naučenega na drevesnici PROIEL (CC BY-NC-SA), ter Targum+ in Ps-Jon+, katerih angleščina deloma izvira iz digitalizacije Jastrowovega slovarja (CC BY-NC); vse tri izpustite iz vsake izdaje, ki se prodaja |
| Moduli, izdelani s skriptami iz izvorne kode | Kot pove posamezna skripta: večinoma javna domena ali CC BY (STEPBible, Open Scriptures), nekaj za osebni študij |
| Moduli e-Sword X | Licenca e-Sword: berejo se tam, kjer jih hrani e-Sword, nikoli se ne kopirajo |
| Naravni glasovi brez povezave | Kokoro: Apache 2.0 (njegovi podatki eSpeak NG GPL 3). Hebrejski (BlueTTS): MIT, njegov zvočni dekoder BigScience OpenRAIL-M, samoglasniška punktuacija RenikudPlus (Apache 2.0), glasovi iz LibriTTS-R (CC BY 4.0). Grški (Pocket): CC BY 4.0, iz Kyutai Pocket TTS, glasovi iz Mozilla Common Voice (CC0). Ne smejo se uporabljati za posnemanje resnične osebe ali za predstavljanje njihovega govora kot resničnega posnetka |

Pisave aplikacije so pod licenco SIL Open Font License.

Hvala Ricku Meyersu za e-Sword ([Hvala e-Swordu](library.md#thanks-to-e-sword)).

Hvala Tonyju Liuju ([feitonyliu](https://github.com/feitonyliu)) za prevode aplikacije v 55 jezikov in njene naravne glasove brez povezave v desetih jezikih.
