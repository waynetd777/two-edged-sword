<!-- source: features.md 7fce9297767f -->

# Funktioner

En bibelstudie-app til macOS og Windows, til at læse bibler, kommentarer, ordbøger og bøger side om side med dine egne noter. Den har sit eget bibliotek med, så den virker uden at du skal installere andet: [vejledningen til biblioteket](library.md#built-in-modules) viser dem. Den læser også moduler i e-Sword X's formater: dem du selv tilføjer, og på en Mac e-Sword X's bibliotek, hvis du har det. Den ændrer dem aldrig: din dagbog, dine fremhævninger og dine planer gemmes for sig.

<!-- github -->
**Indhold:** [Første start](#first-run) · [Opdateringer](#updates) · [På Windows](#on-windows) · [Find rundt](#getting-around) · [Sprog](#languages) · [Hjælp med at tjekke en oversættelse](#help-check-a-translation) · [Indstillinger](#settings) · [Synkronisér med din telefon](#sync-with-your-phone) · [Licens og tak](#licence-and-credits)
<!-- /github -->

| Side | Hvad den indeholder |
|---|---|
| [Kom godt i gang](getting-started.md) | Trin-for-trin-gennemgange af alt, hvad appen kan |
| [Vejledninger](https://two-edged-sword.davies.co.za/tutorials/) | På hjemmesiden: fem vejledninger, hver en rigtig opgave med et billede til hvert trin |
| [Læsning](reading.md) | Læs med studiepanelet, bøger og andagter, Lyt, sange til kapitlet |
| [Studium](study.md) | Sammenlign oversættelser, Søg, Ordstudium |
| [Oversættelser og håndskrifter](manuscripts.md) | Forskelle fra KJV, græsk og hebraisk, KJV's historie, targummerne og Talmud |
| [Dagbog](journal.md) | Indlæg knyttet til vers, holdt i trit med Markdown-noteapps som [Brainstead](https://brainstead.davies.co.za/) og udskrevet som PDF |
| [Stille tid](quiet-time.md) | Læseplaner, tilbedelsesmusik, påmindelsen, menulinjen |
| [Bøn](prayer.md) | Din bønneliste: kategorier, bønneemner, bønhørelse, at bede listen igennem |
| [Spørg](ask.md) | AI-assistenten og hvad den sender |
| [Bibliotek](library.md) | Dine moduler, og hvordan du tilføjer og bygger flere |

## Første start

<!-- mac -->
Appen er notariseret af Apple, så den åbner som enhver anden Mac-app.

Derefter spørger macOS én gang om hver ting, appen bruger:

| Forespørgsel | Hvornår | Til |
|---|---|---|
| Adgang til data fra andre apps | Første start, hvis e-Sword X er installeret | At læse e-Sword X's bibliotek |
| Mappen Dokumenter | Første gang dagbogen gemmes | Dagbogen, i Dokumenter › Two-edged Sword |
| Notifikationer | Når den daglige påmindelse slås til | [Påmindelsen](quiet-time.md#daily-reminder) |
| Styring af Music | Første tilbedelsessang | [Tilbedelsesmusik](quiet-time.md#worship-music) |

Noget, du har afvist ved en fejl, kan tillades i Systemindstillinger › Anonymitet og sikkerhed.
<!-- /mac -->

<!-- windows -->
Appen er ikke kodesigneret. Hvis Windows siger, at den har beskyttet din pc, når du kører installationsprogrammet, så klik på **Flere oplysninger** og derefter **Kør alligevel**. Den installeres kun til din konto, kræver ingen administratoradgangskode og beder ikke om andre tilladelser.
<!-- /windows -->

## Opdateringer

- Appen søger efter en ny version én gang om dagen og kort efter, at den åbnes.
- Når der er en, fortæller den, hvad der er nyt, næste gang dens vindue er forrest, og tilbyder **Installér og genstart**, **Senere** (spørger igen næste dag) eller **Spring denne version over**. Esc er Senere.
- Installationen viser downloadens fremskridt, gemmer dit arbejde og genstarter appen.
- **Søg efter opdateringer…** søger med det samme. Den findes nederst i Indstillinger og i <!-- mac -->appmenuen<!-- /mac --><!-- github --> på en Mac eller <!-- /github --><!-- windows -->menuen i meddelelsesområdet<!-- /windows --><!-- github --> på Windows<!-- /github -->.<!-- windows --> En opdatering installeres med et statusvindue og åbner appen igen.<!-- /windows -->
- En opdatering venter, mens Spørg er ved at svare, eller søgeindekset er ved at blive bygget.

<!-- windows -->
## På Windows

Det virker på samme måde på Windows, bortset fra:

| | På Windows |
|---|---|
| Genveje | Ctrl i stedet for ⌘, som menuerne og hjælpen viser dem |
| e-Sword | Moduler fra e-Sword til Windows kan ikke læses: deres tekst er krypteret. Moduler i e-Sword X's formater virker, i din modulmappe ([Tilføj moduler](library.md#adding-modules)) |
| Dine data | I `%APPDATA%\Two-edged Sword`. Afinstallation med **Delete the application data** markeret fjerner dem; din dagbog i Dokumenter bliver |
| Stemmer | Windows' egne: tilføj flere, også hebraisk og græsk, som [Bedre stemmer](reading.md#better-voices) beskriver |
| Stavning | Windows' egen stavekontrol. Grammatikken kontrolleres af Harper, som på en Mac |
| Tilbedelsessange | Musikfilerne i din mappe Musik, afspillet af appen ([Tilbedelsesmusik](quiet-time.md#worship-music)) |
| Vinduet | Ingen titellinje: minimér, maksimér og luk sidder øverst til højre. Træk i den tomme del af den øverste linje for at flytte vinduet, og dobbeltklik på den for at maksimere. Hold musen over maksimér for at få Windows 11's fastgørelseslayout |
| Ikonet i menulinjen | I meddelelsesområdet, ved uret, med Hjælp og Søg efter opdateringer… |
| Spørg | Hvert AI-værktøj installeres i din Windows-konto ([Spørg](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Find rundt

| Taster | Gør |
|---|---|
| ⌘1 til ⌘9 | Skift skærm |
| ⌘K | Gå til en reference, et ord, et Strong's-nummer eller en kommando |
| ⌘[ og ⌘] | Tilbage og frem, til hvor du var |
| ⌘, | Indstillinger |
| ⌘+ og ⌘− | Større eller mindre læsetekst: Bibelen, bøger, dagbogen og studiepanelet |
| ⌘P | Afspil eller sæt oplæsning på pause ([Lyt](reading.md#listen)) |
| ? eller ⌘? | Hjælp til den skærm, du er på |

- **Tilbage** og **Frem** sidder øverst til venstre.
- **Sidepanelet** viser dine bogmærker og seneste kapitler. Hold musen over et for at se et uddrag; × fjerner det. Et seneste kapitel åbnes i den bibel, det blev læst i.
- Hold musen over en hvilken som helst knap for at se, hvad den gør.
- **?** øverst til højre åbner hjælpen ved siden af skærmen, ved afsnittet om den skærm. Skriv for at søge i alle vejledningerne. **Kom godt i gang** og **Alle emner** åbner de andre vejledninger. **Spørg om Two-edged Sword**, nederst, spørger i stedet assistenten. Esc lukker den.
<!-- mac -->
- Menuen **Help** (macOS' menuer er på engelsk) har også **Two-edged Sword Website**. **About Two-edged Sword**, i appmenuen, viser versionen.
<!-- /mac -->

## Sprog

- **Sprog**, i [Indstillinger](app:settings#appearance), skifter brugerfladen mellem engelsk og fireoghalvtreds andre sprog. Hvert sprog står med sin egen skrift: Español, 简体中文, العربية, עברית.
- Alle er fuldt oversat, men de fleste er endnu ikke blevet læst igennem af en, der taler sproget, så noget af ordlyden kan være mærkelig eller forkert. Menuen markerer dem med "endnu ikke tjekket".
- Bøgernes navne i sidepanelet, læseren og vælgerne vises på brugerfladens sprog: 創世記 på japansk, Бытие på russisk.
- Når du skifter sprog, skifter standardoversættelsen også til sprogets mest brugte bibel, hvis dit bibliotek har en.
- العربية (arabisk), עברית (hebraisk) og ܣܘܪܝܝܐ (syrisk) læses fra højre mod venstre: hele layoutet spejles, mens hver bibel beholder sin egen retning.
- Ud over standardbiblen ændrer brugerfladens sprog intet andet. Bibler, kommentarer og din dagbog forbliver på deres egne sprog, og det, du skriver, bliver aldrig oversat.
- Hjælpevejledningerne og telefonappen vises også på brugerfladens sprog; telefonappen følger telefonens eget sprog, indtil du vælger et andet i dens Indstillinger. Macens appmenu er på engelsk indtil videre.

## Hjælp med at tjekke en oversættelse

Hvis du taler et af sprogene, kan du hjælpe andre med at læse appen på det.

- Læs appen igennem på dit sprog, og notér alt, der er forkert, uklart eller unaturligt.
- Tjek og ret oversættelsen på [oversættelsessiden](https://translate.two-edged-sword.workers.dev) i din browser. Den viser appen på engelsk og på dit sprog side om side og fortæller dig, hvad du skal gøre.
- Dit navn kommer med i udgivelsesnoterne, når en ny version udkommer med dine ændringer.
- Når nogen har læst et helt sprog igennem, forsvinder mærket "endnu ikke tjekket", med vedkommendes navn, hvis de ønsker det.

## Indstillinger

Indstillingernes afsnit, i rækkefølge:

- **[Udseende](app:settings#appearance)**: tema, [sprog](#languages), læsefont og -størrelse, Jesu ord i rødt, engelsk under hvert ord i de græske og hebraiske bibler, om kopierede vers medtager deres numre, og ét vers pr. linje eller afsnit.
- **[Bibler](app:settings#bibles)**: standardoversættelsen, op til tre favoritter, kolonnerne i [Sammenlign](app:compare), og hvor mange moduler der læses.
- **[Fremhævninger](app:settings#highlights)**: et navn til hver af de otte farver, f.eks. det tema, du markerer med den ("Løfter").
- **[Lytning](app:settings#listening)**: stemmen, de naturlige offline-stemmer, der kan downloades, de hebraiske, græske og latinske stemmer, udtaler, hastighed, og under oplæsning: fremhæv hvert ord, fortsæt ind i næste kapitel eller dagbogsindlæg, læs versnumre. Desuden billederne, der vises, mens en sang spiller, med et vers under hvert og den bibel, det er fra.
- **[Dagbog](app:settings#journal)**: hvor indlæg gemmes, noter ved siden af vers og grammatikkontrol.
- **[AI-assistent](app:settings#ai-assistant)**: hvilke værktøjer der er installeret, standardmodellen, hvad Spørg må læse og sende, om den foreslår et nyt spørgsmål, og dine chats ([Spørg](ask.md)).
- **[Stille tid](app:settings#quiet-time)**: den daglige påmindelse, og hvad der skal ske, når du kommer bagud.
- **[Telefoner og tablets](app:settings#phones-and-tablets)**: parring af en telefon og de parrede enheder, med hvornår hver sidst blev synkroniseret ([Synkronisér med din telefon](#sync-with-your-phone)).
- Nederst: appens version, dens licens, **Hjemmeside** og **Søg efter opdateringer…**.

## Synkronisér med din telefon

Telefonappen, til iPhone, iPad og Android, holder disse ting ens med denne computer:

- bogmærker og fremhævninger
- dagbogen: indlæg, der er skrevet eller ændret på en telefon, gemmes i dine dagbogsfiler her
- bønnelisten
- læseplaner, de afkrydsede dage og stille tids trin
- de andagtswebsites, du har tilføjet
- Seneste og det kapitel, du er nået til i hver bog

Dagens tilbedelsessange og afsluttende vers, valgt her, sendes til telefonen, så de kan afspilles og læses der.

Sådan parrer du en telefon eller tablet:

1. I [Indstillinger › Telefoner og tablets](app:settings#phones-and-tablets) klikker du på **Vis en parringskode**.
2. I telefonappen går du til ☰ › Indstillinger › Synkronisering, trykker på **Kobl sammen med din computer** og indtaster koden.

- Koden virker i 2 minutter, mens Indstillinger er åben. Indtastes den forkert fem gange, holder den op med at virke: vis en ny.
- Indtil en enhed er parret, eller en kode vises, lytter denne computer slet ikke efter telefoner.
- Synkroniseringen er krypteret, så ingen andre på wi-fi-netværket kan læse den.

Derefter synkroniserer den af sig selv, når telefonappen er åben på samme wi-fi som denne computer, og Two-edged Sword kører her.

- En ændring på en telefon når dine andre telefoner via denne computer.
- Hvis det samme er ændret to steder, vinder den seneste ændring. Et dagbogsindlæg, der er ændret to steder, gemmes to gange: computerens, og telefonens som en kopi med titlen "(from iPhone)".
- Noget fjernes kun af synkroniseringen, hvis det blev slettet i appen. Et dagbogsindlæg, der er slettet i en anden noteapp, kommer tilbage.
- Før en synkronisering ændrer dagbogens filer, gemmer den en kopi af dem.
- Hvis dagbogens mappe ændres i Indstillinger, gemmes telefonernes indlæg i den nye mappe.

Indstillinger › Telefoner og tablets viser hver enheds seneste synkronisering: "Synkroniseret for 2 min. siden · 3 sendt, 1 modtaget", eller hvorfor den mislykkedes. Når noget ikke er i orden, vises en prik ved **Indstillinger** i sidepanelet. Gul betyder, at en enheds seneste synkronisering mislykkedes, eller at den ikke er synkroniseret i over en uge; rød betyder, at den har brug for dig. Dens værktøjstip siger hvilken enhed; et klik på den åbner Telefoner og tablets.

## Licens og tak

Two-edged Sword er fri software under GNU General Public License, version 3 eller senere.

- Du må bruge den, dele den og ændre den.
- Alt, hvad du giver videre, ændret eller ej, skal forblive frit under samme licens, med kildekoden.
- Den leveres uden nogen garanti.
- Licensen ligger i `LICENSE` i kildekoden og på [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblerne og bøgerne har deres egne vilkår:

| Hvad | Vilkår |
|---|---|
| De indbyggede moduler | Offentligt domæne, de fleste af dem. Hvert moduls ⓘ på skærmen Bibliotek fortæller, hvor det kommer fra. Omslagene er tegnet til appen, med skrifttyper fra Google Fonts (SIL Open Font License). Åbent licenseret: OpenBible.info's steder, krydshenvisninger og stederne på kortene (CC BY), STEPBible's ord-for-ord-engelsk (CC BY), GLAUx' ordformer i Septuaginta i LXX-Brenton+ (CC BY-SA), Ginsburgs hebraiske bibel (Apache 2.0 og GPL 3), Miqra ifølge Masoraen fra hebraisk Wikisource (CC BY-SA). Kun til ikke-kommerciel brug: Vulg-C+, hvis opmærkning kommer fra en model trænet på PROIEL-trædatabasen (CC BY-NC-SA), og Targum+ og Ps-Jon+, hvis engelsk delvis kommer fra en digitalisering af Jastrows ordbog (CC BY-NC); udelad alle tre af enhver udgave, der sælges |
| Moduler bygget med kildekodens scripts | Som hvert script siger: de fleste offentligt domæne eller CC BY (STEPBible, Open Scriptures), nogle få til personligt studium |
| e-Sword X's moduler | e-Swords licens: læses, hvor e-Sword gemmer dem, kopieres aldrig |
| De naturlige offline-stemmer | Kokoro: Apache 2.0 (dens eSpeak NG-data GPL 3). Hebraisk (BlueTTS): MIT, dens lyddekoder BigScience OpenRAIL-M, vokalisering ved RenikudPlus (Apache 2.0), stemmer fra LibriTTS-R (CC BY 4.0). Græsk (Pocket): CC BY 4.0, fra Kyutais Pocket TTS, stemmer fra Mozilla Common Voice (CC0). De må ikke bruges til at udgive sig for at være en virkelig person eller til at udgive det, de siger, for en ægte optagelse |

Appens skrifttyper er under SIL Open Font License.

Tak til Rick Meyers for e-Sword ([Tak til e-Sword](library.md#thanks-to-e-sword)).

Tak til Tony Liu ([feitonyliu](https://github.com/feitonyliu)) for appens oversættelser til 55 sprog og dens naturlige offline-stemmer på ti sprog.
