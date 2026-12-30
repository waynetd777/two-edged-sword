<!-- source: features.md 7fce9297767f -->

# Funkcie

Aplikácia na štúdium Biblie pre macOS a Windows: čítaš v nej Biblie, komentáre, slovníky a knihy vedľa vlastných poznámok. Má vlastnú knižnicu, takže funguje bez inštalácie čohokoľvek ďalšieho: zoznam je v [príručke ku Knižnici](library.md#built-in-modules). Číta aj moduly vo formátoch e-Sword X: tie, ktoré si pridáš sám, a na Macu knižnicu e-Sword X, ak ju máš. Nikdy ich nemení: tvoj denník, zvýraznenia a plány sa ukladajú oddelene.

<!-- github -->
**Obsah:** [Prvé spustenie](#first-run) · [Aktualizácie](#updates) · [Vo Windows](#on-windows) · [Orientácia](#getting-around) · [Jazyky](#languages) · [Pomôž skontrolovať preklad](#help-check-a-translation) · [Nastavenia](#settings) · [Synchronizácia s telefónom](#sync-with-your-phone) · [Licencia a poďakovanie](#licence-and-credits)
<!-- /github -->

| Stránka | Čo obsahuje |
|---|---|
| [Začíname](getting-started.md) | Podrobné prehliadky všetkého, čo aplikácia dokáže, krok za krokom |
| [Návody](https://two-edged-sword.davies.co.za/tutorials/) | Na webovej stránke: päť návodov, každý jedna skutočná úloha s obrázkom ku každému kroku |
| [Čítanie](reading.md) | Čítanie s panelom na štúdium, knihy a pobožnosti, Počúvať, piesne ku kapitole |
| [Štúdium](study.md) | Porovnanie prekladov, Hľadať, Štúdium slova |
| [Preklady a rukopisy](manuscripts.md) | Rozdiely oproti KJV, gréčtina a hebrejčina, História KJV, targumy a Talmud |
| [Denník](journal.md) | Záznamy prepojené s veršami, zosúladené s aplikáciami na poznámky v Markdowne, ako je [Brainstead](https://brainstead.davies.co.za/), a tlačené do PDF |
| [Tichý čas](quiet-time.md) | Plány čítania, hudba uctievania, pripomienka, lišta menu |
| [Modlitba](prayer.md) | Tvoj modlitebný zoznam: kategórie, námety, vyslyšané modlitby, modlitba celým zoznamom |
| [Opýtať sa](ask.md) | AI asistent a čo odosiela |
| [Knižnica](library.md) | Tvoje moduly, pridávanie a vytváranie ďalších |

## Prvé spustenie

<!-- mac -->
Aplikácia je notarizovaná spoločnosťou Apple, preto sa otvára ako každá iná aplikácia pre Mac.

Potom sa macOS jedenkrát opýta na každú vec, ktorú aplikácia používa:

| Výzva | Kedy | Na čo |
|---|---|---|
| Prístup k dátam iných aplikácií | Prvé spustenie, ak je nainštalovaný e-Sword X | Čítanie knižnice e-Sword X |
| Priečinok Dokumenty | Prvé uloženie denníka | Denník, v Dokumenty › Two-edged Sword |
| Hlásenia | Zapnutie dennej pripomienky | [Pripomienka](quiet-time.md#daily-reminder) |
| Ovládanie Hudby | Prvá pieseň uctievania | [Hudba uctievania](quiet-time.md#worship-music) |

Čo si omylom zamietol, môžeš povoliť v Systémové nastavenia › Súkromie a bezpečnosť.
<!-- /mac -->

<!-- windows -->
Aplikácia nemá podpis kódu. Ak Windows pri spustení inštalátora oznámi, že ochránil tvoj počítač, klikni na **Ďalšie informácie** a potom na **Spustiť aj tak**. Inštaluje sa len pre tvoje konto, nepotrebuje heslo správcu a nežiada žiadne ďalšie povolenia.
<!-- /windows -->

## Aktualizácie

- Aplikácia hľadá novú verziu raz denne a krátko po otvorení.
- Keď nejaká je, pri najbližšom zobrazení okna v popredí povie, čo je nové, a ponúkne **Nainštalovať a reštartovať**, **Neskôr** (opýta sa znova na druhý deň) alebo **Preskočiť túto verziu**. Esc znamená Neskôr.
- Inštalácia ukazuje priebeh sťahovania, uloží tvoju prácu a reštartuje aplikáciu.
- **Skontrolovať aktualizácie…** skontroluje hneď. Je na konci Nastavení a v <!-- mac -->menu aplikácie<!-- /mac --><!-- github --> na Macu alebo v <!-- /github --><!-- windows -->menu oblasti oznámení<!-- /windows --><!-- github --> vo Windows<!-- /github -->.<!-- windows --> Aktualizácia sa nainštaluje s oknom priebehu a aplikáciu znova otvorí.<!-- /windows -->
- Aktualizácia počká, kým Opýtať sa odpovedá alebo kým sa vytvára index vyhľadávania.

<!-- windows -->
## Vo Windows

Vo Windows to funguje rovnako, okrem tohto:

| | Vo Windows |
|---|---|
| Skratky | Ctrl namiesto ⌘, ako ich ukazujú ponuky a pomocník |
| e-Sword | Moduly e-Sword pre Windows sa nedajú čítať: ich text je zašifrovaný. Moduly vo formátoch e-Sword X fungujú, v tvojom priečinku modulov ([Pridávanie modulov](library.md#adding-modules)) |
| Tvoje dáta | V `%APPDATA%\Two-edged Sword`. Odinštalovanie so zaškrtnutým **Odstrániť údaje aplikácie** ich vymaže; tvoj denník v Dokumentoch zostane |
| Hlasy | Vlastné hlasy Windows: ďalšie, aj hebrejské a grécke, pridáš podľa časti [Lepšie hlasy](reading.md#better-voices) |
| Pravopis | Vlastná kontrola pravopisu Windows. Gramatiku kontroluje Harper, ako na Macu |
| Piesne uctievania | Hudobné súbory v tvojom priečinku Hudba, ktoré prehráva aplikácia ([Hudba uctievania](quiet-time.md#worship-music)) |
| Okno | Bez záhlavia: minimalizovať, maximalizovať a zavrieť sú vpravo hore. Okno presunieš ťahaním prázdnej časti horného panela a dvojklikom naň ho maximalizuješ. Ukázaním na maximalizovať sa zobrazia rozloženia prichytenia Windows 11 |
| Ikona v lište menu | V oblasti oznámení pri hodinách, s Pomocníkom a Skontrolovať aktualizácie… |
| Opýtať sa | Každý nástroj AI je nainštalovaný v tvojom konte Windows ([Opýtať sa](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Orientácia

| Klávesy | Čo robia |
|---|---|
| ⌘1 až ⌘9 | Prepínanie obrazoviek |
| ⌘K | Prejsť na odkaz, slovo, Strongovo číslo alebo príkaz |
| ⌘[ a ⌘] | Späť a vpred, tam, kde si bol |
| ⌘, | Nastavenia |
| ⌘+ a ⌘− | Väčší alebo menší text na čítanie: Biblia, knihy, denník a panel na štúdium |
| ⌘P | Spustiť alebo pozastaviť čítanie nahlas ([Počúvať](reading.md#listen)) |
| ? alebo ⌘? | Pomocník k obrazovke, na ktorej si |

- **Späť a vpred** sú vľavo hore.
- **Bočný panel** obsahuje tvoje záložky a nedávne kapitoly. Ukáž na niektorú a uvidíš ukážku; × ju odstráni. Nedávna kapitola sa otvorí v Biblii, v ktorej si ju čítal.
- Ukáž na ktorýkoľvek ovládací prvok a uvidíš, čo robí.
- **?** vpravo hore otvorí pomocníka vedľa obrazovky, na časti pre túto obrazovku. Písaním prehľadáš všetky príručky. **Začíname** a **Všetky témy** otvoria ostatné príručky. **Opýtať sa na Two-edged Sword** dole sa namiesto toho opýta asistenta. Esc ho zatvorí.
<!-- mac -->
- Menu **Pomocník** má aj **Webová stránka Two-edged Sword**. **O aplikácii Two-edged Sword** v menu aplikácie ukazuje verziu.
<!-- /mac -->

## Jazyky

- **Jazyk** v [Nastaveniach](app:settings#appearance) prepína rozhranie medzi angličtinou a päťdesiatimi štyrmi ďalšími jazykmi. Každý je uvedený vo vlastnom písme: Español, 简体中文, العربية, עברית.
- Všetky sú preložené úplne, ale väčšinu ešte neprečítal človek, ktorý daným jazykom hovorí, takže niektoré formulácie môžu byť zvláštne alebo nesprávne. Ponuka ich označuje ako „zatiaľ neskontrolované“.
- Názvy kníh v bočnom paneli, v čítačke a vo výberoch sa zobrazujú v jazyku rozhrania: 創世記 v japončine, Бытие v ruštine.
- Zmena jazyka prepne aj predvolený preklad na najpoužívanejšiu Bibliu daného jazyka, ak ju tvoja knižnica má.
- العربية (arabčina), עברית (hebrejčina) a ܣܘܪܝܝܐ (sýrčina) sa čítajú sprava doľava: celé rozloženie sa zrkadlovo otočí, pričom každá Biblia si zachová vlastný smer.
- Okrem predvolenej Biblie jazyk rozhrania nemení nič iné. Biblie, komentáre a tvoj denník zostávajú vo svojich jazykoch a to, čo píšeš, sa nikdy neprekladá.
- Príručky pomocníka a aplikácia pre telefón sa tiež zobrazujú v jazyku rozhrania; aplikácia pre telefón sa riadi jazykom telefónu, kým si v jej Nastaveniach nevyberieš iný. Menu aplikácie na Macu je zatiaľ v angličtine.

## Pomôž skontrolovať preklad

Ak hovoríš niektorým z týchto jazykov, môžeš pomôcť iným čítať aplikáciu v ňom.

- Prejdi aplikáciou vo svojom jazyku a poznač si všetko, čo je nesprávne, nejasné alebo neprirodzené.
- Skontrolujte a upravte preklad na [stránke na preklad](https://translate.two-edged-sword.workers.dev) vo webovom prehliadači. Ukazuje aplikáciu v angličtine a vo vašom jazyku vedľa seba a povie vám, čo robiť.
- Keď vyjde nová verzia s vašimi zmenami, vaše meno bude uvedené v poznámkach k vydaniu.
- Keď niekto prečíta celý jazyk, označenie „zatiaľ neskontrolované“ zmizne, a ak chce, uvedie sa jeho meno.

## Nastavenia

Časti Nastavení v poradí:

- **[Vzhľad](app:settings#appearance)**: téma, [jazyk](#languages), písmo a veľkosť textu na čítanie, slová Ježiša červeným písmom, angličtina pod každým slovom v gréckych a hebrejských Bibliách, či kopírované verše obsahujú čísla a či je jeden verš na riadok alebo odseky.
- **[Biblie](app:settings#bibles)**: predvolený preklad, až tri obľúbené, stĺpce [Porovnať](app:compare) a koľko modulov sa číta.
- **[Zvýraznenia](app:settings#highlights)**: názov pre každú z ôsmich farieb, napríklad téma, ktorú ňou označuješ („Zasľúbenia“).
- **[Počúvanie](app:settings#listening)**: hlas, prirodzené offline hlasy na stiahnutie, hebrejský, grécky a latinský hlas, výslovnosti, rýchlosť a pri čítaní nahlas: zvýrazniť každé slovo, pokračovať do ďalšej kapitoly alebo záznamu v denníku, čítať čísla veršov. Aj obrázky zobrazené počas prehrávania piesne, s veršom pod každým a Bibliou, z ktorej je.
- **[Denník](app:settings#journal)**: kam sa ukladajú záznamy, poznámky pri veršoch a kontrola gramatiky.
- **[AI asistent](app:settings#ai-assistant)**: ktoré nástroje sú nainštalované, predvolený model, čo smie Opýtať sa čítať a odosielať, či navrhuje ďalšiu otázku a tvoje chaty ([Opýtať sa](ask.md)).
- **[Tichý čas](app:settings#quiet-time)**: denná pripomienka a čo robiť, keď meškáš.
- **[Telefóny a tablety](app:settings#phones-and-tablets)**: spárovanie telefónu a spárované zariadenia s časom poslednej synchronizácie ([Synchronizácia s telefónom](#sync-with-your-phone)).
- Úplne dole: verzia aplikácie, jej licencia, **Webová stránka** a **Skontrolovať aktualizácie…**.

## Synchronizácia s telefónom

Aplikácia pre telefón, pre iPhone, iPad a Android, udržiava toto rovnaké ako na tomto počítači:

- záložky a zvýraznenia
- denník: záznamy napísané alebo zmenené v telefóne sa ukladajú do tvojich súborov denníka tu
- modlitebný zoznam
- plány čítania, odškrtnuté dni a kroky Tichého času
- webové stránky s pobožnosťami, ktoré si pridal
- Nedávne a kapitolu, na ktorej si v každej knihe

Dnešné piesne uctievania a záverečný verš, vybrané tu, sa pošlú do telefónu na prehranie a čítanie.

Ako spárovať telefón alebo tablet:

1. V [Nastavenia › Telefóny a tablety](app:settings#phones-and-tablets) klikni na **Zobraziť párovací kód**.
2. V aplikácii pre telefón choď do ☰ › Nastavenia › Synchronizácia, ťukni na **Spárovať s počítačom** a zadaj kód.

- Kód platí 2 minúty, kým sú Nastavenia otvorené. Po piatich nesprávnych zadaniach prestane fungovať: zobraz nový.
- Kým nie je spárované žiadne zariadenie ani sa nezobrazuje kód, tento počítač telefóny vôbec nepočúva.
- Synchronizácia je šifrovaná, takže nikto iný na Wi-Fi ju neprečíta.

Potom sa synchronizuje sama vždy, keď je aplikácia pre telefón otvorená na tej istej Wi-Fi ako tento počítač a Two-edged Sword tu beží.

- Zmena urobená v jednom telefóne sa k ostatným telefónom dostane cez tento počítač.
- Ak sa tá istá vec zmenila na dvoch miestach, vyhráva neskoršia zmena. Záznam v denníku zmenený na dvoch miestach sa uchová dvakrát: verzia tohto počítača a verzia telefónu ako kópia s názvom „(from iPhone)“.
- Synchronizácia niečo odstráni, len keď to bolo odstránené v aplikácii. Záznam v denníku odstránený v inej aplikácii na poznámky sa vráti.
- Predtým, ako synchronizácia zmení súbory denníka, uloží si ich kópiu.
- Ak sa priečinok denníka v Nastaveniach zmení, záznamy z telefónov sa uložia do nového priečinka.

Nastavenia › Telefóny a tablety ukazujú poslednú synchronizáciu každého zariadenia: „Synchronizované pred 2 min · odoslané 3, prijaté 1“, alebo prečo zlyhala. Keď niečo nie je v poriadku, na **Nastavenia** v bočnom paneli sa zobrazí bodka. Oranžová znamená, že posledná synchronizácia zariadenia zlyhala alebo sa nesynchronizovalo viac ako týždeň; červená znamená, že potrebuje teba. Jej popis hovorí, o ktoré zariadenie ide; kliknutím na ňu sa otvoria Telefóny a tablety.

## Licencia a poďakovanie

Two-edged Sword je slobodný softvér pod licenciou GNU General Public License, verzia 3 alebo novšia.

- Môžeš ho používať, šíriť a meniť.
- Čokoľvek ďalej odovzdáš, zmenené alebo nie, musí zostať slobodné pod tou istou licenciou, so zdrojovým kódom.
- Neposkytuje sa naň žiadna záruka.
- Licencia je v súbore `LICENSE` v zdrojovom kóde a na [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblie a knihy majú vlastné podmienky:

| Čo | Podmienky |
|---|---|
| Vstavané moduly | Väčšinou voľné dielo. Ikona ⓘ každého modulu na obrazovke Knižnica uvádza, odkiaľ pochádza. Obálky sú nakreslené pre aplikáciu, písmami z Google Fonts (SIL Open Font License). S otvorenou licenciou: miesta, krížové odkazy a miesta na mapách od OpenBible.info (CC BY), anglický preklad slovo po slove od STEPBible (CC BY), tvary slov Septuaginty od GLAUx v LXX-Brenton+ (CC BY-SA), Ginsburgova hebrejská Biblia (Apache 2.0 a GPL 3), Miqra podľa masory z hebrejského Wikizdroja (CC BY-SA). Len na nekomerčné použitie: Vulg-C+, ktorého značkovanie pochádza z modelu natrénovaného na treebanku PROIEL (CC BY-NC-SA), a Targum+ a Ps-Jon+, ktorých angličtina čiastočne pochádza z digitalizácie Jastrowovho slovníka (CC BY-NC); všetky tri vynechaj z každého zostavenia, ktoré sa predáva |
| Moduly vytvorené skriptmi zo zdrojového kódu | Podľa jednotlivých skriptov: väčšinou voľné dielo alebo CC BY (STEPBible, Open Scriptures), niekoľko na osobné štúdium |
| Moduly e-Sword X | Licencia e-Sword: čítajú sa tam, kde ich e-Sword uchováva, nikdy sa nekopírujú |
| Prirodzené offline hlasy | Kokoro: Apache 2.0 (jeho dáta eSpeak NG GPL 3). Hebrew (BlueTTS): MIT, jeho zvukový dekodér BigScience OpenRAIL-M, vokalizácia od RenikudPlus (Apache 2.0), hlasy z LibriTTS-R (CC BY 4.0). Greek (Pocket): CC BY 4.0, z Pocket TTS od Kyutai, hlasy z Mozilla Common Voice (CC0). Nesmú sa používať na napodobňovanie skutočnej osoby ani na vydávanie toho, čo hovoria, za skutočnú nahrávku |

Písma aplikácie sú pod licenciou SIL Open Font License.

Vďaka Rickovi Meyersovi za e-Sword ([Vďaka e-Swordu](library.md#thanks-to-e-sword)).

Vďaka Tonymu Liuovi ([feitonyliu](https://github.com/feitonyliu)) za preklady aplikácie do 55 jazykov a jej prirodzené offline hlasy v desiatich jazykoch.
