<!-- source: features.md 7fce9297767f -->

# Functies

Een app voor bijbelstudie op macOS en Windows, om bijbels, commentaren, woordenboeken en boeken te lezen naast uw eigen notities. Er wordt een hele bibliotheek meegeleverd, dus de app werkt zonder dat u iets anders installeert: de [handleiding Bibliotheek](library.md#built-in-modules) somt alles op. De app leest ook modules in de formaten van e-Sword X: modules die u zelf toevoegt, en op een Mac de bibliotheek van e-Sword X als u die hebt. De app verandert ze nooit: uw dagboek, markeringen en leesplannen worden apart bewaard.

<!-- github -->
**Inhoud:** [Eerste keer starten](#first-run) · [Updates](#updates) · [Op Windows](#on-windows) · [Uw weg vinden](#getting-around) · [Talen](#languages) · [Help een vertaling na te kijken](#help-check-a-translation) · [Instellingen](#settings) · [Synchroniseren met uw telefoon](#sync-with-your-phone) · [Licentie en dankwoord](#licence-and-credits)
<!-- /github -->

| Pagina | Wat erin staat |
|---|---|
| [Aan de slag](getting-started.md) | Stap-voor-stap-rondleidingen door alles wat de app doet |
| [Tutorials](https://two-edged-sword.davies.co.za/tutorials/) | Op de website: vijf tutorials, elk een echte taak met een afbeelding bij elke stap |
| [Lezen](reading.md) | Lezen met het studiepaneel, boeken en overdenkingen, Luisteren, liederen bij het hoofdstuk |
| [Studie](study.md) | Vertalingen vergelijken, Zoeken, Woordstudie |
| [Vertalingen en handschriften](manuscripts.md) | Verschillen met de KJV, Grieks en Hebreeuws, Geschiedenis van de KJV, de Targums en de Talmud |
| [Dagboek](journal.md) | Items gekoppeld aan versen, gelijk gehouden met Markdown-notitieapps zoals [Brainstead](https://brainstead.davies.co.za/), en afgedrukt als pdf |
| [Stille tijd](quiet-time.md) | Leesplannen, aanbiddingsmuziek, de herinnering, de menubalk |
| [Gebed](prayer.md) | Uw gebedslijst: categorieën, gebedspunten, verhoorde gebeden, voor alles bidden |
| [Vragen](ask.md) | De AI-assistent en wat die verstuurt |
| [Bibliotheek](library.md) | Uw modules, en meer toevoegen en bouwen |

## Eerste keer starten

<!-- mac -->
De app is door Apple genotariseerd, dus hij opent zoals elke andere Mac-app.

Daarna vraagt macOS één keer toestemming voor elk ding dat de app gebruikt:

| Vraag | Wanneer | Waarvoor |
|---|---|---|
| Toegang tot gegevens van andere apps | Eerste keer starten, als e-Sword X geïnstalleerd is | De bibliotheek van e-Sword X lezen |
| Map Documenten | Eerste keer dat het dagboek wordt bewaard | Het dagboek, in Documenten › Two-edged Sword |
| Berichtgeving | De dagelijkse herinnering aanzetten | De [herinnering](quiet-time.md#daily-reminder) |
| Music bedienen | Eerste aanbiddingslied | [Aanbiddingsmuziek](quiet-time.md#worship-music) |

Wat u per ongeluk hebt geweigerd, kunt u toestaan in Systeeminstellingen › Privacy en beveiliging.
<!-- /mac -->

<!-- windows -->
De app heeft geen codehandtekening. Als Windows bij het uitvoeren van het installatieprogramma meldt dat het uw pc heeft beschermd, klikt u op **Meer informatie** en daarna op **Toch uitvoeren**. De app wordt alleen voor uw eigen account geïnstalleerd, heeft geen beheerderswachtwoord nodig en vraagt geen andere machtigingen.
<!-- /windows -->

## Updates

- De app zoekt één keer per dag naar een nieuwe versie, en kort nadat hij is geopend.
- Is er een, dan vertelt de app wat er nieuw is zodra het venster weer vooraan staat, en biedt **Installeren en opnieuw starten**, **Later** (de volgende dag wordt het opnieuw gevraagd) of **Deze versie overslaan** aan. Esc staat voor Later.
- Tijdens het installeren ziet u de voortgang van de download; uw werk wordt bewaard en de app start opnieuw.
- **Controleren op updates…** zoekt meteen. U vindt het onderaan Instellingen, en in het <!-- mac -->appmenu<!-- /mac --><!-- github --> op een Mac of het <!-- /github --><!-- windows -->menu in het systeemvak<!-- /windows --><!-- github --> op Windows<!-- /github -->.<!-- windows --> Een update wordt geïnstalleerd met een voortgangsvenster en opent de app daarna weer.<!-- /windows -->
- Een update wacht zolang Vragen een antwoord geeft of de zoekindex wordt opgebouwd.

<!-- windows -->
## Op Windows

Op Windows werkt alles hetzelfde, behalve:

| | Op Windows |
|---|---|
| Sneltoetsen | Ctrl in plaats van ⌘, zoals de menu's en de help ze tonen |
| e-Sword | Modules van e-Sword voor Windows zijn niet te lezen: hun tekst is versleuteld. Modules in de formaten van e-Sword X werken wel, in uw modulemap ([Modules toevoegen](library.md#adding-modules)) |
| Uw gegevens | In `%APPDATA%\Two-edged Sword`. Verwijderen met **Delete the application data** aangevinkt wist ze; uw dagboek in Documenten blijft staan |
| Stemmen | Die van Windows zelf: voeg er meer toe, ook Hebreeuwse en Griekse, zoals [Betere stemmen](reading.md#better-voices) uitlegt |
| Spelling | De spellingcontrole van Windows zelf. De grammatica wordt gecontroleerd door Harper, net als op een Mac |
| Aanbiddingsliederen | De muziekbestanden in uw map Muziek, afgespeeld door de app ([Aanbiddingsmuziek](quiet-time.md#worship-music)) |
| Het venster | Geen titelbalk: minimaliseren, maximaliseren en sluiten staan rechtsboven. Sleep het lege deel van de bovenbalk om het venster te verplaatsen, en dubbelklik erop om te maximaliseren. Houd de muis boven maximaliseren voor de Snap-indelingen van Windows 11 |
| Het menubalkpictogram | In het systeemvak, bij de klok, met Help en Controleren op updates… |
| Vragen | Elke AI-tool wordt in uw Windows-account geïnstalleerd ([Vragen](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Uw weg vinden

| Toetsen | Doet |
|---|---|
| ⌘1 tot ⌘9 | Wisselen tussen schermen |
| ⌘K | Naar een verwijzing, woord, Strong's-nummer of opdracht gaan |
| ⌘[ en ⌘] | Terug en vooruit, naar waar u was |
| ⌘, | Instellingen |
| ⌘+ en ⌘− | Grotere of kleinere leestekst: de Bijbel, boeken, het dagboek en het studiepaneel |
| ⌘P | Voorlezen afspelen of pauzeren ([Luisteren](reading.md#listen)) |
| ? of ⌘? | Help bij het scherm waarop u bent |

- **Terug en vooruit** staan linksboven.
- De **zijbalk** toont uw bladwijzers en recente hoofdstukken. Houd de muis boven een ervan voor een voorbeeld; × verwijdert het. Een recent hoofdstuk opent in de bijbel waarin het gelezen is.
- Houd de muis boven een knop om te zien wat die doet.
- De **?** rechtsboven opent de help naast het scherm, bij het deel over dat scherm. Typ om in alle handleidingen te zoeken. **Aan de slag** en **Alle onderwerpen** openen de andere handleidingen. **Vraag over Two-edged Sword**, onderaan, stelt de vraag in plaats daarvan aan de assistent. Esc sluit de help.
<!-- mac -->
- Het menu **Help** bevat ook **Two-edged Sword Website** (de menu's van macOS zijn Engels). **About Two-edged Sword**, in het appmenu, toont de versie.
<!-- /mac -->

## Talen

- **Taal**, in [Instellingen](app:settings#appearance), zet de interface in het Engels of in een van vierenvijftig andere talen. Elke taal staat in haar eigen schrift in de lijst: Español, 简体中文, العربية, עברית.
- Alle talen zijn volledig vertaald, maar de meeste zijn nog niet nagelezen door iemand die de taal spreekt, dus sommige formuleringen kunnen vreemd of fout zijn. Het menu markeert die met "nog niet nagekeken".
- Boeknamen in de zijbalk, de lezer en de kiezers verschijnen in de taal van de interface: 創世記 in het Japans, Бытие in het Russisch.
- Een andere taal kiezen zet ook de standaardvertaling op de meest gebruikte bijbel in die taal, als uw bibliotheek er een heeft.
- العربية (Arabisch), עברית (Hebreeuws) en ܣܘܪܝܝܐ (Syrisch) lezen van rechts naar links: de hele indeling wordt gespiegeld, terwijl elke bijbel zijn eigen richting houdt.
- Behalve de standaardbijbel verandert de interfacetaal niets. Bijbels, commentaren en uw dagboek blijven in hun eigen taal, en wat u schrijft wordt nooit vertaald.
- Ook de helphandleidingen en de telefoonapp verschijnen in de interfacetaal; de telefoonapp volgt de taal van de telefoon zelf, totdat u in de Instellingen van de app een andere kiest. Het appmenu van de Mac is voorlopig Engels.

## Help een vertaling na te kijken

Als u een van de talen spreekt, kunt u anderen helpen de app in die taal te gebruiken.

- Loop de app in uw taal door en noteer alles wat fout, onduidelijk of onnatuurlijk is.
- Controleer en wijzig de vertaling op de [vertaalpagina](https://translate.two-edged-sword.workers.dev), in je webbrowser. Die toont de app in het Engels en in jouw taal naast elkaar en vertelt je wat je moet doen.
- Je naam komt in de release-opmerkingen te staan wanneer er een nieuwe versie met jouw wijzigingen uitkomt.
- Zodra iemand een hele taal heeft nagelezen, verdwijnt het label "nog niet nagekeken", met de naam van die persoon als die dat wil.

## Instellingen

De onderdelen van Instellingen, op volgorde:

- **[Weergave](app:settings#appearance)**: thema, [taal](#languages), lettertype en -grootte om te lezen, woorden van Jezus in het rood, Engels onder elk woord in de Griekse en Hebreeuwse bijbels, of gekopieerde versen hun nummers meenemen, en één vers per regel of alinea's.
- **[Bijbels](app:settings#bibles)**: de standaardvertaling, maximaal drie favorieten, de kolommen van [Vergelijken](app:compare), en hoeveel modules worden gelezen.
- **[Markeringen](app:settings#highlights)**: een naam voor elk van de acht kleuren, zoals het thema dat u ermee markeert ("Beloften").
- **[Luisteren](app:settings#listening)**: de stem, de natuurlijke offline stemmen om te downloaden, de Hebreeuwse, Griekse en Latijnse stemmen, uitspraak, snelheid, en tijdens het voorlezen: elk woord markeren, doorgaan naar het volgende hoofdstuk of dagboekitem, versnummers voorlezen. Ook de afbeeldingen die verschijnen terwijl een lied speelt, met een vers onder elke afbeelding en de bijbel waaruit het komt.
- **[Dagboek](app:settings#journal)**: waar items worden bewaard, notities naast versen, en grammaticacontrole.
- **[AI-assistent](app:settings#ai-assistant)**: welke tools geïnstalleerd zijn, het standaardmodel, wat Vragen mag lezen en versturen, of het een vervolgvraag voorstelt, en uw chats ([Vragen](ask.md)).
- **[Stille tijd](app:settings#quiet-time)**: de dagelijkse herinnering, en wat er moet gebeuren als u achterloopt.
- **[Telefoons en tablets](app:settings#phones-and-tablets)**: een telefoon koppelen, en de gekoppelde apparaten, met wanneer elk het laatst gesynchroniseerd is ([Synchroniseren met uw telefoon](#sync-with-your-phone)).
- Onderaan: de versie van de app, de licentie, **Website** en **Controleren op updates…**.

## Synchroniseren met uw telefoon

De telefoonapp, voor iPhone, iPad en Android, houdt deze dingen gelijk met deze computer:

- bladwijzers en markeringen
- het dagboek: items die op een telefoon geschreven of gewijzigd zijn, worden hier in uw dagboekbestanden bewaard
- de gebedslijst
- leesplannen, de afgevinkte dagen, en de stappen van de stille tijd
- de overdenkingssites die u hebt toegevoegd
- Onlangs, en het hoofdstuk waar u in elk boek bent

De aanbiddingsliederen en het afsluitende vers van vandaag, hier gekozen, worden naar de telefoon gestuurd om daar af te spelen en te lezen.

Zo koppelt u een telefoon of tablet:

1. Klik in [Instellingen › Telefoons en tablets](app:settings#phones-and-tablets) op **Toon een koppelcode**.
2. Ga in de telefoonapp naar ☰ › Instellingen › Synchronisatie, tik op **Koppelen met uw computer** en voer de code in.

- De code werkt 2 minuten, zolang Instellingen geopend is. Na vijf keer een verkeerde invoer werkt hij niet meer: toon dan een nieuwe.
- Zolang er geen apparaat gekoppeld is en er geen code wordt getoond, luistert deze computer helemaal niet naar telefoons.
- De synchronisatie is versleuteld, zodat niemand anders op de wifi haar kan lezen.

Daarna synchroniseert de telefoon vanzelf wanneer de telefoonapp open is op dezelfde wifi als deze computer, terwijl Two-edged Sword hier draait.

- Een wijziging op een telefoon bereikt uw andere telefoons via deze computer.
- Als hetzelfde op twee plaatsen is gewijzigd, wint de laatste wijziging. Een dagboekitem dat op twee plaatsen is gewijzigd, wordt twee keer bewaard: dat van deze computer, en dat van de telefoon als kopie met de titel "(from iPhone)".
- Iets wordt alleen door de synchronisatie verwijderd als het in de app is verwijderd. Een dagboekitem dat in een andere notitieapp is verwijderd, komt terug.
- Voordat een synchronisatie de bestanden van het dagboek wijzigt, bewaart ze er een kopie van.
- Als de map van het dagboek in Instellingen verandert, worden de items van de telefoons in de nieuwe map bewaard.

Instellingen › Telefoons en tablets toont de laatste synchronisatie van elk apparaat: "Gesynchroniseerd 2 min geleden · 3 verzonden, 1 ontvangen", of waarom die mislukte. Als er iets niet klopt, verschijnt er een stip bij **Instellingen** in de zijbalk. Oranje betekent dat de laatste synchronisatie van een apparaat is mislukt of dat het al meer dan een week niet is gesynchroniseerd; rood betekent dat het uw aandacht nodig heeft. De tooltip zegt om welk apparaat het gaat; erop klikken opent Telefoons en tablets.

## Licentie en dankwoord

Two-edged Sword is vrije software onder de GNU General Public License, versie 3 of later.

- U mag de app gebruiken, delen en wijzigen.
- Alles wat u doorgeeft, gewijzigd of niet, moet vrij blijven onder dezelfde licentie, met de broncode.
- De app wordt zonder enige garantie geleverd.
- De licentie staat in `LICENSE` in de broncode, en op [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

De bijbels en boeken houden hun eigen voorwaarden:

| Wat | Voorwaarden |
|---|---|
| De ingebouwde modules | Grotendeels publiek domein. De ⓘ van elke module op het scherm Bibliotheek zegt waar ze vandaan komt. De omslagen zijn voor de app getekend, in lettertypen van Google Fonts (SIL Open Font License). Onder een open licentie: de plaatsen, parallelle teksten en plaatsen op de kaarten van OpenBible.info (CC BY), het woord-voor-woord-Engels van STEPBible (CC BY), de woordvormen van de Septuagint van GLAUx in LXX-Brenton+ (CC BY-SA), de Hebreeuwse Bijbel van Ginsburg (Apache 2.0 en GPL 3), Miqra volgens de Masora uit de Hebreeuwse Wikisource (CC BY-SA). Alleen niet-commercieel: Vulg-C+, waarvan de tagging komt van een model dat getraind is op de PROIEL-treebank (CC BY-NC-SA), en Targum+ en Ps-Jon+, waarvan het Engels deels uit een digitalisering van het woordenboek van Jastrow komt (CC BY-NC); laat alle drie weg uit elke build die verkocht wordt |
| Modules gebouwd met de scripts uit de broncode | Zoals elk script vermeldt: de meeste publiek domein of CC BY (STEPBible, Open Scriptures), een paar alleen voor persoonlijke studie |
| De modules van e-Sword X | De licentie van e-Sword: gelezen waar e-Sword ze bewaart, nooit gekopieerd |
| De natuurlijke offline stemmen | Kokoro: Apache 2.0 (de eSpeak NG-gegevens GPL 3). Hebreeuws (BlueTTS): MIT, de audiodecoder BigScience OpenRAIL-M, klinkertekens door RenikudPlus (Apache 2.0), stemmen uit LibriTTS-R (CC BY 4.0). Grieks (Pocket): CC BY 4.0, uit Pocket TTS van Kyutai, stemmen uit Mozilla Common Voice (CC0). Ze mogen niet worden gebruikt om een echt persoon na te bootsen, of om wat ze zeggen voor te doen als een echte opname |

De lettertypen van de app vallen onder de SIL Open Font License.

Met dank aan Rick Meyers voor e-Sword ([Met dank aan e-Sword](library.md#thanks-to-e-sword)).

Met dank aan Tony Liu ([feitonyliu](https://github.com/feitonyliu)) voor de vertalingen van de app in 55 talen en de natuurlijke offline stemmen in tien talen.
