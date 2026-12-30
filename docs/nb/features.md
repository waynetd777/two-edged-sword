<!-- source: features.md 7fce9297767f -->

# Funksjoner

En bibelstudieapp for macOS og Windows, der du leser bibler, kommentarer, ordbøker og bøker ved siden av dine egne notater. Den har med seg et bibliotek av dem, så den fungerer uten at noe annet er installert: [veiledningen for Bibliotek](library.md#built-in-modules) lister dem opp. Den leser også moduler i e-Sword X-formatene: moduler du legger til selv, og på Mac biblioteket til e-Sword X hvis du har det. Den endrer dem aldri: dagboken, uthevingene og planene dine lagres for seg.

<!-- github -->
**Innhold:** [Første oppstart](#first-run) · [Oppdateringer](#updates) · [På Windows](#on-windows) · [Finn frem](#getting-around) · [Språk](#languages) · [Hjelp til med å sjekke en oversettelse](#help-check-a-translation) · [Innstillinger](#settings) · [Synkroniser med telefonen](#sync-with-your-phone) · [Lisens og takk](#licence-and-credits)
<!-- /github -->

| Side | Hva den handler om |
|---|---|
| [Kom i gang](getting-started.md) | Steg-for-steg-gjennomganger av alt appen kan |
| [Veiledninger](https://two-edged-sword.davies.co.za/tutorials/) | På nettstedet: fem veiledninger, hver med én virkelig oppgave og et bilde for hvert steg |
| [Lesing](reading.md) | Les med studiepanelet, bøker og andakter, Lytt, sanger til kapittelet |
| [Studium](study.md) | Sammenlign oversettelser, Søk, Ordstudium |
| [Oversettelser og håndskrifter](manuscripts.md) | Forskjeller fra KJV, gresk og hebraisk, KJV-historikk, targumene og Talmud |
| [Dagbok](journal.md) | Notater lenket til vers, holdt i takt med Markdown-notatapper som [Brainstead](https://brainstead.davies.co.za/), og skrevet ut som PDF |
| [Stille tid](quiet-time.md) | Leseplaner, tilbedelsesmusikk, påminnelsen, menylinjen |
| [Bønn](prayer.md) | Bønnelisten din: kategorier, bønneemner, bønnhørte bønner, å be igjennom |
| [Spør](ask.md) | AI-assistenten og hva den sender |
| [Bibliotek](library.md) | Modulene dine, og hvordan du legger til og bygger flere |

## Første oppstart

<!-- mac -->
Appen er notarisert av Apple, så den åpnes som alle andre Mac-apper.

Etter det spør macOS én gang for hver ting appen bruker:

| Spørsmål | Når | Til |
|---|---|---|
| Få tilgang til data fra andre apper | Første oppstart, hvis e-Sword X er installert | Å lese biblioteket til e-Sword X |
| Dokumenter-mappen | Første gang dagboken lagres | Dagboken, i Dokumenter › Two-edged Sword |
| Varslinger | Når du slår på den daglige påminnelsen | [Påminnelsen](quiet-time.md#daily-reminder) |
| Styre Music | Første tilbedelsessang | [Tilbedelsesmusikk](quiet-time.md#worship-music) |

Har du avslått noe ved en feil, kan du tillate det i Systeminnstillinger › Personvern og sikkerhet.
<!-- /mac -->

<!-- windows -->
Appen er ikke kodesignert. Hvis Windows sier at den beskyttet PC-en din når du kjører installasjonsprogrammet, klikker du **Mer informasjon** og deretter **Kjør likevel**. Den installeres bare for kontoen din, trenger ikke administratorpassord og ber ikke om andre tillatelser.
<!-- /windows -->

## Oppdateringer

- Appen ser etter en ny versjon én gang om dagen, og kort tid etter at den åpnes.
- Når det finnes en, forteller den hva som er nytt neste gang vinduet er i forgrunnen, og tilbyr **Installer og start på nytt**, **Senere** (du blir spurt igjen neste dag) eller **Hopp over denne versjonen**. Esc er Senere.
- Under installeringen vises fremdriften for nedlastingen; arbeidet ditt lagres, og appen startes på nytt.
- **Se etter oppdateringer…** sjekker med en gang. Du finner den nederst i Innstillinger, og i <!-- mac -->appmenyen<!-- /mac --><!-- github --> på Mac eller <!-- /github --><!-- windows -->menyen i varslingsområdet<!-- /windows --><!-- github --> på Windows<!-- /github -->.<!-- windows --> En oppdatering installeres med et fremdriftsvindu og åpner appen igjen.<!-- /windows -->
- En oppdatering venter mens Spør svarer eller søkeindeksen bygges.

<!-- windows -->
## På Windows

Appen fungerer likt på Windows, bortsett fra:

| | På Windows |
|---|---|
| Hurtigtaster | Ctrl i stedet for ⌘, slik menyene og hjelpen viser dem |
| e-Sword | Modulene til e-Sword for Windows kan ikke leses: teksten deres er kryptert. Moduler i e-Sword X-formatene fungerer, i modulmappen din ([Legge til moduler](library.md#adding-modules)) |
| Dataene dine | I `%APPDATA%\Two-edged Sword`. Avinstallerer du med **Delete the application data** avkrysset, fjernes de; dagboken din i Dokumenter blir værende |
| Stemmer | Windows' egne: legg til flere, også hebraisk og gresk, slik [Bedre stemmer](reading.md#better-voices) forklarer |
| Stavekontroll | Windows' egen stavekontroll. Grammatikken sjekkes av Harper, som på Mac |
| Tilbedelsessanger | Musikkfilene i Musikk-mappen din, spilt av appen ([Tilbedelsesmusikk](quiet-time.md#worship-music)) |
| Vinduet | Ingen tittellinje: minimer, maksimer og lukk ligger øverst til høyre. Dra i den tomme delen av topplinjen for å flytte vinduet, og dobbeltklikk der for å maksimere. Hold pekeren over maksimer for Windows 11s fest-oppsett |
| Menylinjeikonet | I varslingsområdet, ved klokken, med Hjelp og Se etter oppdateringer… |
| Spør | Hvert AI-verktøy installeres i Windows-kontoen din ([Spør](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Finn frem

| Taster | Gjør |
|---|---|
| ⌘1 til ⌘9 | Bytt skjerm |
| ⌘K | Gå til en referanse, et ord, et Strong-nummer eller en kommando |
| ⌘[ og ⌘] | Tilbake og frem, dit du var |
| ⌘, | Innstillinger |
| ⌘+ og ⌘− | Større eller mindre lesetekst: Bibelen, bøker, dagboken og studiepanelet |
| ⌘P | Spill av eller sett opplesingen på pause ([Lytt](reading.md#listen)) |
| ? eller ⌘? | Hjelp for skjermen du er på |

- **Tilbake** og **Frem** ligger øverst til venstre.
- **Sidepanelet** viser bokmerkene og de nylige kapitlene dine. Hold pekeren over ett for å forhåndsvise det; × fjerner det. Et nylig kapittel åpnes i bibelen det ble lest i.
- Hold pekeren over en hvilken som helst kontroll for å se hva den gjør.
- **?** øverst til høyre åpner hjelpen ved siden av skjermen, på delen for den skjermen. Skriv for å søke i alle veiledningene. **Kom i gang** og **Alle emner** åpner de andre veiledningene. **Spør om Two-edged Sword**, nederst, spør assistenten i stedet. Esc lukker den.
<!-- mac -->
- **Hjelp**-menyen har også **Two-edged Sword Website**. **About Two-edged Sword**, i appmenyen, viser versjonen.
<!-- /mac -->

## Språk

- **Språk**, i [Innstillinger](app:settings#appearance), bytter grensesnittet mellom engelsk og femtifire andre språk. Hvert språk står oppført med sin egen skrift: Español, 简体中文, العربية, עברית.
- Alle er fullstendig oversatt, men de fleste er ennå ikke lest gjennom av noen som snakker språket, så noen formuleringer kan være rare eller feil. Menyen merker disse med «ikke gjennomlest ennå».
- Boknavn i sidepanelet, leseren og velgerne vises på grensesnittspråket: 創世記 på japansk, Бытие på russisk.
- Bytter du språk, bytter også standardoversettelsen til den mest brukte bibelen på det språket, når biblioteket ditt har en.
- العربية (arabisk), עברית (hebraisk) og ܣܘܪܝܝܐ (syrisk) leses fra høyre til venstre: hele oppsettet speilvendes, mens hver bibel beholder sin egen retning.
- Utover standardbibelen endrer grensesnittspråket ingenting annet. Bibler, kommentarer og dagboken din forblir på sine egne språk, og det du skriver, blir aldri oversatt.
- Hjelpeveiledningene og telefonappen vises også på grensesnittspråket; telefonappen følger telefonens eget språk til du velger et annet i Innstillinger i appen. Appmenyen på Mac er på engelsk foreløpig.

## Hjelp til med å sjekke en oversettelse

Snakker du et av språkene, kan du hjelpe andre å lese appen på det.

- Les gjennom appen på ditt språk, og noter alt som er feil, uklart eller unaturlig.
- Sjekk og endre oversettelsen på [oversettelsessiden](https://translate.two-edged-sword.workers.dev) i nettleseren din. Den viser appen på engelsk og på ditt språk side om side, og forteller deg hva du skal gjøre.
- Navnet ditt kommer med i utgivelsesnotatene når en ny versjon kommer ut med endringene dine.
- Når noen har lest gjennom et helt språk, fjernes merket «ikke gjennomlest ennå», med navnet deres hvis de ønsker det.

## Innstillinger

Delene i Innstillinger, i rekkefølge:

- **[Utseende](app:settings#appearance)**: tema, [språk](#languages), leseskrift og størrelse, Jesu ord i rødt, engelsk under hvert ord i de greske og hebraiske biblene, om kopierte vers tar med versenummer, og ett vers per linje eller avsnitt.
- **[Bibler](app:settings#bibles)**: standardoversettelsen, inntil tre favoritter, kolonnene i [Sammenlign](app:compare), og hvor mange moduler som leses.
- **[Uthevinger](app:settings#highlights)**: et navn på hver av de åtte fargene, for eksempel temaet du merker med den («Løfter»).
- **[Opplesing](app:settings#listening)**: stemmen, de naturlige offline-stemmene du kan laste ned, de hebraiske, greske og latinske stemmene, uttale, fart, og under opplesing: uthev hvert ord, fortsett til neste kapittel eller dagboknotat, les opp versenumre. Også bildene som vises mens en sang spiller, med et vers under hvert og bibelen det er hentet fra.
- **[Dagbok](app:settings#journal)**: hvor notatene lagres, notater ved siden av versene, og grammatikkontroll.
- **[AI-assistent](app:settings#ai-assistant)**: hvilke verktøy som er installert, standardmodellen, hva Spør får lese og sende, om den foreslår et nytt spørsmål, og chattene dine ([Spør](ask.md)).
- **[Stille tid](app:settings#quiet-time)**: den daglige påminnelsen, og hva som skal skje når du kommer bakpå.
- **[Telefoner og nettbrett](app:settings#phones-and-tablets)**: å koble til en telefon, og enhetene som er koblet til, med når hver sist ble synkronisert ([Synkroniser med telefonen](#sync-with-your-phone)).
- Nederst: appens versjon, lisensen, **Nettsted** og **Se etter oppdateringer…**.

## Synkroniser med telefonen

Telefonappen, for iPhone, iPad og Android, holder dette likt med denne datamaskinen:

- bokmerker og uthevinger
- dagboken: notater som skrives eller endres på en telefon, lagres i dagbokfilene dine her
- bønnelisten
- leseplaner, dagene som er krysset av, og stegene i Stille tid
- andaktsnettstedene du har lagt til
- Nylig, og kapittelet du er kommet til i hver bok

Dagens tilbedelsessanger og avsluttende vers, valgt her, sendes til telefonen for å spilles av og leses.

Slik kobler du til en telefon eller et nettbrett:

1. I [Innstillinger › Telefoner og nettbrett](app:settings#phones-and-tablets) klikker du **Vis en koblingskode**.
2. I telefonappen går du til ☰ › Innstillinger › Synkronisering, trykker **Koble til datamaskinen din** og skriver inn koden.

- Koden er gyldig i 2 minutter, så lenge Innstillinger er åpent. Skrives den feil fem ganger, slutter den å virke: vis en ny.
- Før en enhet er koblet til eller en kode vises, lytter ikke denne datamaskinen etter telefoner i det hele tatt.
- Synkroniseringen er kryptert, så ingen andre på Wi-Fi-nettet kan lese den.

Etter det synkroniseres alt av seg selv hver gang telefonappen er åpen på samme Wi-Fi som denne datamaskinen, og Two-edged Sword kjører her.

- En endring gjort på en telefon når de andre telefonene dine via denne datamaskinen.
- Ble det samme endret to steder, vinner den siste endringen. Et dagboknotat som er endret to steder, beholdes to ganger: denne datamaskinens, og telefonens som en kopi med tittelen "(from iPhone)".
- Noe fjernes av synkroniseringen bare når det ble slettet i appen. Et dagboknotat som er slettet i en annen notatapp, kommer tilbake.
- Før en synkronisering endrer dagbokfilene, tar den en kopi av dem.
- Bytter dagbokmappen i Innstillinger, lagres telefonenes notater i den nye mappen.

Innstillinger › Telefoner og nettbrett viser hver enhets siste synkronisering: «Synkronisert for 2 min siden · 3 sendt, 1 mottatt», eller hvorfor den feilet. Når noe ikke er som det skal, vises en prikk på **Innstillinger** i sidepanelet. Gul betyr at en enhets siste synkronisering feilet eller at den ikke har synkronisert på over en uke; rød betyr at den trenger deg. Verktøytipset sier hvilken enhet det gjelder; klikker du på den, åpnes Telefoner og nettbrett.

## Lisens og takk

Two-edged Sword er fri programvare under GNU General Public License, versjon 3 eller nyere.

- Du kan bruke den, dele den og endre den.
- Alt du gir videre, endret eller ikke, må forbli fritt under samme lisens, med kildekoden.
- Den kommer uten garanti.
- Lisensen ligger i `LICENSE` i kildekoden, og på [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblene og bøkene har sine egne vilkår:

| Hva | Vilkår |
|---|---|
| De innebygde modulene | De fleste er fri for opphavsrett. Hver moduls ⓘ på skjermen Bibliotek sier hvor den kommer fra. Omslagene er tegnet for appen, med skrifter fra Google Fonts (SIL Open Font License). Med åpen lisens: stedene, kryssreferansene og stedene på kartene fra OpenBible.info (CC BY), STEPBibles ord-for-ord-engelsk (CC BY), GLAUx' ordformer for Septuaginta i LXX-Brenton+ (CC BY-SA), Ginsburgs hebraiske bibel (Apache 2.0 og GPL 3), Miqra according to the Masorah fra hebraisk Wikisource (CC BY-SA). Bare ikke-kommersielt: Vulg-C+, der merkingen kommer fra en modell trent på PROIEL-trebanken (CC BY-NC-SA), og Targum+ og Ps-Jon+, der engelsken delvis kommer fra en digitalisering av Jastrows ordbok (CC BY-NC); utelat alle tre fra enhver utgave som selges |
| Moduler bygd med skriptene i kildekoden | Slik hvert skript sier: de fleste fri for opphavsrett eller CC BY (STEPBible, Open Scriptures), noen få for personlig studium |
| Modulene til e-Sword X | e-Swords lisens: leses der e-Sword oppbevarer dem, kopieres aldri |
| De naturlige offline-stemmene | Kokoro: Apache 2.0 (eSpeak NG-dataene GPL 3). Hebraisk (BlueTTS): MIT, lyddekoderen BigScience OpenRAIL-M, vokalpunktering med RenikudPlus (Apache 2.0), stemmer fra LibriTTS-R (CC BY 4.0). Gresk (Pocket): CC BY 4.0, fra Kyutais Pocket TTS, stemmer fra Mozilla Common Voice (CC0). De må ikke brukes til å utgi seg for å være en virkelig person, eller til å gi inntrykk av at det de sier, er et virkelig opptak |

Appens skrifter er under SIL Open Font License.

Takk til Rick Meyers for e-Sword ([Takk til e-Sword](library.md#thanks-to-e-sword)).

Takk til Tony Liu ([feitonyliu](https://github.com/feitonyliu)) for oversettelsene av appen til 55 språk og de naturlige offline-stemmene på ti språk.
