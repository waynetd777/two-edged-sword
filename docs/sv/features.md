<!-- source: features.md 7fce9297767f -->

# Funktioner

En bibelstudieapp för macOS och Windows, där du läser biblar, kommentarer, ordböcker och böcker bredvid dina egna anteckningar. Den har ett eget bibliotek med sådana, så den fungerar utan att något annat är installerat: [guiden Bibliotek](library.md#built-in-modules) räknar upp dem. Den läser också moduler i e-Sword X:s format: sådana du lägger till själv, och på en Mac e-Sword X:s bibliotek om du har det. Den ändrar dem aldrig: din dagbok, dina markeringar och dina planer sparas för sig.

<!-- github -->
**Innehåll:** [Första start](#first-run) · [Uppdateringar](#updates) · [I Windows](#on-windows) · [Hitta runt](#getting-around) · [Språk](#languages) · [Hjälp till att granska en översättning](#help-check-a-translation) · [Inställningar](#settings) · [Synka med telefonen](#sync-with-your-phone) · [Licens och tack](#licence-and-credits)
<!-- /github -->

| Sida | Innehåll |
|---|---|
| [Kom igång](getting-started.md) | Genomgångar steg för steg av allt appen gör |
| [Handledningar](https://two-edged-sword.davies.co.za/tutorials/) | På webbplatsen: fem handledningar, var och en en verklig uppgift med en bild för varje steg |
| [Läsning](reading.md) | Läs med studiepanelen, böcker och andakter, Lyssna, sånger till kapitlet |
| [Studium](study.md) | Jämför översättningar, Sök, Ordstudium |
| [Översättningar och handskrifter](manuscripts.md) | Skillnader mot KJV, grekiska och hebreiska, KJV:s historia, targumerna och Talmud |
| [Dagbok](journal.md) | Anteckningar kopplade till verser, synkade med Markdown-anteckningsappar som [Brainstead](https://brainstead.davies.co.za/), och utskrivna som PDF |
| [Stilla stund](quiet-time.md) | Läseplaner, tillbedjansmusik, påminnelsen, menyraden |
| [Bön](prayer.md) | Din bönelista: kategorier, böneämnen, besvarade böner, att be igenom listan |
| [Fråga](ask.md) | AI-assistenten och vad den skickar |
| [Bibliotek](library.md) | Dina moduler, och hur du lägger till och bygger fler |

## Första start

<!-- mac -->
Appen är notariserad av Apple, så den öppnas som vilken annan Mac-app som helst.

Därefter frågar macOS en gång om varje sak appen använder:

| Fråga | När | För |
|---|---|---|
| Komma åt data från andra appar | Första starten, om e-Sword X är installerat | Att läsa e-Sword X:s bibliotek |
| Mappen Dokument | Första gången dagboken sparas | Dagboken, i Dokument › Two-edged Sword |
| Notiser | När den dagliga påminnelsen slås på | [Påminnelsen](quiet-time.md#daily-reminder) |
| Styra Music | Första tillbedjanssången | [Tillbedjansmusik](quiet-time.md#worship-music) |

Något du nekat av misstag kan tillåtas i Systeminställningar › Integritet och säkerhet.
<!-- /mac -->

<!-- windows -->
Appen är inte kodsignerad. Om Windows säger att den har skyddat datorn när du kör installationsprogrammet klickar du på **Mer information** och sedan **Kör ändå**. Den installeras bara för ditt konto, kräver inget administratörslösenord och ber inte om några andra behörigheter.
<!-- /windows -->

## Uppdateringar

- Appen söker efter en ny version en gång om dagen, och strax efter att den har öppnats.
- När det finns en berättar den vad som är nytt nästa gång dess fönster ligger främst, och erbjuder **Installera och starta om**, **Senare** (du får frågan igen nästa dag) eller **Hoppa över den här versionen**. Esc betyder Senare.
- Installationen visar hur nedladdningen går, sparar ditt arbete och startar om appen.
- **Sök efter uppdateringar…** söker direkt. Knappen finns längst ned i Inställningar, och i <!-- mac -->appmenyn<!-- /mac --><!-- github --> på en Mac eller i <!-- /github --><!-- windows -->menyn i meddelandefältet<!-- /windows --><!-- github --> i Windows<!-- /github -->.<!-- windows --> En uppdatering installeras med ett förloppsfönster och öppnar appen igen.<!-- /windows -->
- En uppdatering väntar medan Fråga svarar eller sökindexet byggs.

<!-- windows -->
## I Windows

Appen fungerar likadant i Windows, utom:

| | I Windows |
|---|---|
| Kortkommandon | Ctrl i stället för ⌘, så som menyerna och hjälpen visar dem |
| e-Sword | Moduler från e-Sword för Windows kan inte läsas: deras text är krypterad. Moduler i e-Sword X:s format fungerar, i din modulmapp ([Lägga till moduler](library.md#adding-modules)) |
| Dina data | I `%APPDATA%\Two-edged Sword`. Avinstallerar du med **Delete the application data** ikryssat tas de bort; din dagbok i Dokument finns kvar |
| Röster | Windows egna: lägg till fler, även hebreiska och grekiska, så som [Bättre röster](reading.md#better-voices) beskriver |
| Stavning | Windows egen stavningskontroll. Grammatiken kontrolleras av Harper, som på en Mac |
| Tillbedjanssånger | Musikfilerna i din Musik-mapp, spelade av appen ([Tillbedjansmusik](quiet-time.md#worship-music)) |
| Fönstret | Ingen namnlist: minimera, maximera och stäng finns uppe till höger. Dra i den tomma delen av det övre fältet för att flytta fönstret, och dubbelklicka på den för att maximera. Håll pekaren över maximera för Windows 11:s fästlayouter |
| Menyradsikonen | I meddelandefältet, vid klockan, med Hjälp och Sök efter uppdateringar… |
| Fråga | Varje AI-verktyg installeras i ditt Windows-konto ([Fråga](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Hitta runt

| Tangenter | Gör |
|---|---|
| ⌘1 till ⌘9 | Byter skärm |
| ⌘K | Går till ett ställe, ett ord, ett Strong-nummer eller ett kommando |
| ⌘[ och ⌘] | Bakåt och framåt, dit du var |
| ⌘, | Inställningar |
| ⌘+ och ⌘− | Större eller mindre lästext: Bibeln, böcker, dagboken och studiepanelen |
| ⌘P | Spela upp eller pausa uppläsningen ([Lyssna](reading.md#listen)) |
| ? eller ⌘? | Hjälp för skärmen du är på |

- **Tillbaka** och **Fram** finns uppe till vänster.
- **Sidofältet** visar dina bokmärken och senaste kapitel. Håll pekaren över ett för att förhandsgranska; × tar bort det. Ett senaste kapitel öppnas i den bibel det lästes i.
- Håll pekaren över en kontroll för att se vad den gör.
- **?** uppe till höger öppnar hjälpen bredvid skärmen, vid avsnittet för den skärmen. Skriv för att söka i alla guider. **Kom igång** och **Alla ämnen** öppnar de andra guiderna. **Fråga om Two-edged Sword**, längst ned, frågar assistenten i stället. Esc stänger den.
<!-- mac -->
- Menyn **Help** (macOS-menyerna är på engelska) har också **Two-edged Sword Website**. **About Two-edged Sword**, i appmenyn, visar versionen.
<!-- /mac -->

## Språk

- **Språk**, i [Inställningar](app:settings#appearance), växlar gränssnittet mellan engelska och femtiofyra andra språk. Vart och ett står i sin egen skrift: Español, 简体中文, العربية, עברית.
- Alla är helt översatta, men de flesta har ännu inte lästs igenom av någon som talar språket, så vissa formuleringar kan vara konstiga eller fel. Menyn markerar dem med ”inte granskat ännu”.
- Boknamnen i sidofältet, läsaren och väljarna visas på gränssnittets språk: 創世記 på japanska, Бытие på ryska.
- När du byter språk byts också standardöversättningen till språkets mest använda bibel, om ditt bibliotek har en.
- العربية (arabiska), עברית (hebreiska) och ܣܘܪܝܝܐ (syriska) läses från höger till vänster: hela layouten spegelvänds, medan varje bibel behåller sin egen riktning.
- Utöver standardbibeln ändrar gränssnittets språk inget annat. Biblar, kommentarer och din dagbok förblir på sina egna språk, och det du skriver översätts aldrig.
- Hjälpguiderna och telefonappen visas också på gränssnittets språk; telefonappen följer telefonens eget språk tills du väljer ett annat i dess Inställningar. Macens appmeny är på engelska tills vidare.

## Hjälp till att granska en översättning

Om du talar något av språken kan du hjälpa andra att läsa appen på det.

- Läs igenom appen på ditt språk och skriv upp allt som är fel, oklart eller onaturligt.
- Kontrollera och ändra översättningen på [översättningssidan](https://translate.two-edged-sword.workers.dev) i din webbläsare. Den visar appen på engelska och på ditt språk sida vid sida och talar om vad du ska göra.
- Ditt namn kommer med i versionsinformationen när en ny version ges ut med dina ändringar.
- När någon har läst igenom ett helt språk försvinner markeringen ”inte granskat ännu”, med personens namn om hen vill.

## Inställningar

Avsnitten i Inställningar, i ordning:

- **[Utseende](app:settings#appearance)**: tema, [språk](#languages), läsningens typsnitt och storlek, Jesu ord i rött, engelska under varje ord i de grekiska och hebreiska biblarna, om kopierade verser tar med sina nummer, och en vers per rad eller stycken.
- **[Biblar](app:settings#bibles)**: standardöversättningen, upp till tre favoriter, kolumnerna i [Jämför](app:compare), och hur många moduler som läses.
- **[Markeringar](app:settings#highlights)**: ett namn för var och en av de åtta färgerna, till exempel temat du markerar med den (”Löften”).
- **[Uppläsning](app:settings#listening)**: rösten, de naturliga offline-rösterna att ladda ner, de hebreiska, grekiska och latinska rösterna, uttal, hastighet, och vad som gäller under uppläsning: markera varje ord, fortsätt in i nästa kapitel eller anteckning, läs versnummer. Även bilderna som visas medan en sång spelas, med en vers under varje och vilken bibel den kommer från.
- **[Dagbok](app:settings#journal)**: var anteckningarna sparas, noteringar bredvid verser, och grammatikkontroll.
- **[AI-assistent](app:settings#ai-assistant)**: vilka verktyg som är installerade, standardmodellen, vad Fråga får läsa och skicka, om den föreslår en nästa fråga, och dina chattar ([Fråga](ask.md)).
- **[Stilla stund](app:settings#quiet-time)**: den dagliga påminnelsen, och vad som ska hända när du hamnar efter.
- **[Telefoner och surfplattor](app:settings#phones-and-tablets)**: att para ihop en telefon, och de ihopparade enheterna, med när var och en senast synkade ([Synka med telefonen](#sync-with-your-phone)).
- Längst ned: appens version, dess licens, **Webbplats** och **Sök efter uppdateringar…**.

## Synka med telefonen

Telefonappen, för iPhone, iPad och Android, håller detta likadant som på den här datorn:

- bokmärken och markeringar
- dagboken: anteckningar som skrivs eller ändras på en telefon sparas i dina dagboksfiler här
- bönelistan
- läseplaner, de dagar som är avbockade, och den stilla stundens steg
- de andaktssidor du har lagt till
- Senast, och kapitlet du är på i varje bok

Dagens tillbedjanssånger och avslutande vers, som väljs här, skickas till telefonen för att spelas och läsas där.

Så parar du ihop en telefon eller surfplatta:

1. I [Inställningar › Telefoner och surfplattor](app:settings#phones-and-tablets) klickar du på **Visa en parningskod**.
2. I telefonappen går du till ☰ › Inställningar › Synk, trycker på **Para ihop med din dator** och anger koden.

- Koden fungerar i 2 minuter, medan Inställningar är öppet. Anges den fel fem gånger slutar den fungera: visa en ny.
- Tills en enhet är ihopparad eller en kod visas lyssnar den här datorn inte efter telefoner alls.
- Synkningen är krypterad, så ingen annan på Wi-Fi-nätet kan läsa den.

Därefter synkar den av sig själv när telefonappen är öppen på samma Wi-Fi som den här datorn, med Two-edged Sword igång här.

- En ändring som görs på en telefon når dina andra telefoner via den här datorn.
- Om samma sak har ändrats på två ställen vinner den senaste ändringen. En anteckning som ändrats på två ställen sparas två gånger: den här datorns, och telefonens som en kopia med rubriken ”(from iPhone)”.
- Något tas bort av synkningen bara när det raderades i appen. En anteckning som raderats i en annan anteckningsapp kommer tillbaka.
- Innan en synkning ändrar dagbokens filer sparar den en kopia av dem.
- Om dagbokens mapp ändras i Inställningar sparas telefonernas anteckningar i den nya mappen.

Inställningar › Telefoner och surfplattor visar varje enhets senaste synkning: ”Synkad för 2 min sedan · 3 skickade, 1 mottagen”, eller varför den misslyckades. När något inte stämmer visas en prick på **Inställningar** i sidofältet. Gul betyder att en enhets senaste synkning misslyckades eller att den inte har synkat på över en vecka; röd betyder att den behöver dig. Dess knappbeskrivning säger vilken enhet det gäller; klickar du på den öppnas Telefoner och surfplattor.

## Licens och tack

Two-edged Sword är fri programvara under GNU General Public License, version 3 eller senare.

- Du får använda den, dela den och ändra den.
- Allt du för vidare, ändrat eller inte, måste förbli fritt under samma licens, med sin källkod.
- Den levereras utan garanti.
- Licensen finns i `LICENSE` i källkoden, och på [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblarna och böckerna har sina egna villkor:

| Vad | Villkor |
|---|---|
| De inbyggda modulerna | De flesta är allmän egendom. Varje moduls ⓘ på skärmen Bibliotek säger var den kommer ifrån. Omslagen är ritade för appen, med typsnitt från Google Fonts (SIL Open Font License). Öppet licensierade: OpenBible.info:s platser, korshänvisningar och platserna på kartorna (CC BY), STEPBibles engelska ord för ord (CC BY), GLAUx ordformer för Septuaginta i LXX-Brenton+ (CC BY-SA), Ginsburgs hebreiska bibel (Apache 2.0 och GPL 3), Miqra according to the Masorah från hebreiska Wikisource (CC BY-SA). Endast icke-kommersiellt: Vulg-C+, vars taggning kommer från en modell tränad på PROIEL-trädbanken (CC BY-NC-SA), och Targum+ och Ps-Jon+, vars engelska delvis kommer från en digitalisering av Jastrows ordbok (CC BY-NC); utelämna alla tre ur en version som säljs |
| Moduler som byggs med källkodens skript | Som varje skript anger: de flesta allmän egendom eller CC BY (STEPBible, Open Scriptures), några för personligt studium |
| e-Sword X:s moduler | e-Swords licens: de läses där e-Sword förvarar dem och kopieras aldrig |
| De naturliga offline-rösterna | Kokoro: Apache 2.0 (dess eSpeak NG-data GPL 3). Hebreiska (BlueTTS): MIT, dess ljudavkodare BigScience OpenRAIL-M, vokaltecken av RenikudPlus (Apache 2.0), röster från LibriTTS-R (CC BY 4.0). Grekiska (Pocket): CC BY 4.0, från Kyutais Pocket TTS, röster från Mozilla Common Voice (CC0). De får inte användas för att utge sig för att vara en verklig person, eller för att låta det de säger framstå som en verklig inspelning |

Appens typsnitt omfattas av SIL Open Font License.

Tack till Rick Meyers för e-Sword ([Tack till e-Sword](library.md#thanks-to-e-sword)).

Tack till Tony Liu ([feitonyliu](https://github.com/feitonyliu)) för appens översättningar till 55 språk och dess naturliga offline-röster på tio språk.
