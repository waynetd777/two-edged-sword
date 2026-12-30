<!-- source: features.md 7fce9297767f -->

# Funkce

Aplikace pro studium Bible pro macOS a Windows, ve které čtete Bible, komentáře, slovníky a knihy vedle vlastních poznámek. Má vlastní knihovnu, takže funguje i bez instalace čehokoli dalšího: seznam najdete v [průvodci Knihovnou](library.md#built-in-modules). Čte také moduly ve formátech e-Sword X: ty, které si přidáte sami, a na Macu i knihovnu e-Sword X, pokud ji máte. Nikdy je nemění: váš deník, zvýraznění a plány se ukládají zvlášť.

<!-- github -->
**Obsah:** [První spuštění](#first-run) · [Aktualizace](#updates) · [Ve Windows](#on-windows) · [Orientace v aplikaci](#getting-around) · [Jazyky](#languages) · [Pomozte zkontrolovat překlad](#help-check-a-translation) · [Nastavení](#settings) · [Synchronizace s telefonem](#sync-with-your-phone) · [Licence a poděkování](#licence-and-credits)
<!-- /github -->

| Stránka | Co v ní najdete |
|---|---|
| [Začínáme](getting-started.md) | Podrobné postupy krok za krokem pro vše, co aplikace umí |
| [Návody](https://two-edged-sword.davies.co.za/tutorials/) | Na webu: pět návodů, každý je jeden skutečný úkol s obrázkem ke každému kroku |
| [Čtení](reading.md) | Čtení se studijním panelem, knihy a pobožnosti, poslech, písně ke kapitole |
| [Studium](study.md) | Srovnání překladů, hledání, Studium slov |
| [Překlady a rukopisy](manuscripts.md) | Rozdíly oproti KJV, řečtina a hebrejština, Historie KJV, Targumy a Talmud |
| [Deník](journal.md) | Zápisy propojené s verši, sladěné s aplikacemi na poznámky v Markdownu, jako je [Brainstead](https://brainstead.davies.co.za/), a tisk do PDF |
| [Tichý čas](quiet-time.md) | Plány čtení, hudba uctívání, připomínka, lišta nabídek |
| [Modlitba](prayer.md) | Váš modlitební seznam: kategorie, náměty, vyslyšené modlitby, modlitba za vše |
| [Zeptat se](ask.md) | Asistent AI a co odesílá |
| [Knihovna](library.md) | Vaše moduly, přidávání a vytváření dalších |

## První spuštění

<!-- mac -->
Aplikace je notarizovaná společností Apple, a proto se otevírá jako každá jiná aplikace pro Mac.

Potom se macOS jednou zeptá na každou věc, kterou aplikace používá:

| Dotaz | Kdy | K čemu |
|---|---|---|
| Přístup k datům jiných aplikací | Při prvním spuštění, pokud je nainstalován e-Sword X | Čtení knihovny e-Sword X |
| Složka Dokumenty | Při prvním uložení deníku | Deník, ve složce Dokumenty › Two-edged Sword |
| Oznámení | Při zapnutí denní připomínky | [Připomínka](quiet-time.md#daily-reminder) |
| Ovládání Hudby | Při první písni uctívání | [Hudba uctívání](quiet-time.md#worship-music) |

Co jste omylem odmítli, můžete povolit v Nastavení systému › Soukromí a zabezpečení.
<!-- /mac -->

<!-- windows -->
Aplikace není podepsaná. Pokud Windows při spuštění instalátoru oznámí, že ochránil váš počítač, klikněte na **Další informace** a pak na **Přesto spustit**. Instaluje se jen pro váš účet, nepotřebuje heslo správce a nežádá o žádná další oprávnění.
<!-- /windows -->

## Aktualizace

- Aplikace jednou denně a krátce po spuštění zkontroluje, zda je k dispozici nová verze.
- Pokud ano, řekne vám, co je nového, až bude její okno příště v popředí, a nabídne **Instalovat a restartovat**, **Později** (zeptá se znovu další den) nebo **Přeskočit tuto verzi**. Esc znamená Později.
- Při instalaci se zobrazuje průběh stahování, vaše práce se uloží a aplikace se restartuje.
- **Zkontrolovat aktualizace…** zkontroluje hned. Najdete to v dolní části Nastavení a v <!-- mac -->nabídce aplikace<!-- /mac --><!-- github --> na Macu nebo v <!-- /github --><!-- windows -->nabídce v oznamovací oblasti<!-- /windows --><!-- github --> ve Windows<!-- /github -->.<!-- windows --> Aktualizace se nainstaluje s oknem průběhu a aplikaci znovu otevře.<!-- /windows -->
- Aktualizace počká, dokud Zeptat se odpovídá nebo se vytváří index pro hledání.

<!-- windows -->
## Ve Windows

Ve Windows vše funguje stejně, až na tyto rozdíly:

| | Ve Windows |
|---|---|
| Klávesové zkratky | Ctrl místo ⌘, jak je ukazují nabídky a nápověda |
| e-Sword | Moduly e-Sword pro Windows nelze číst: jejich text je zašifrovaný. Moduly ve formátech e-Sword X fungují, ve vaší složce modulů ([Přidávání modulů](library.md#adding-modules)) |
| Vaše data | V `%APPDATA%\Two-edged Sword`. Odinstalace se zaškrtnutou volbou **Odstranit data aplikace** je smaže; váš deník ve složce Dokumenty zůstane |
| Hlasy | Vlastní hlasy Windows: další, včetně hebrejštiny a řečtiny, přidáte podle části [Lepší hlasy](reading.md#better-voices) |
| Pravopis | Vlastní kontrola pravopisu Windows. Gramatiku kontroluje Harper, stejně jako na Macu |
| Písně uctívání | Hudební soubory ve vaší složce Hudba, které přehrává aplikace ([Hudba uctívání](quiet-time.md#worship-music)) |
| Okno | Bez záhlaví: minimalizace, maximalizace a zavření jsou vpravo nahoře. Okno přesunete tažením za prázdnou část horní lišty, dvojklikem na ni ho maximalizujete. Najetím na tlačítko maximalizace zobrazíte rozložení přichycení ve Windows 11 |
| Ikona v liště nabídek | V oznamovací oblasti u hodin, s Nápovědou a Zkontrolovat aktualizace… |
| Zeptat se | Každý nástroj AI se instaluje do vašeho účtu Windows ([Zeptat se](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Orientace v aplikaci

| Klávesy | Co dělají |
|---|---|
| ⌘1 až ⌘9 | Přepínání obrazovek |
| ⌘K | Přejít na odkaz, slovo, číslo Strong's nebo příkaz |
| ⌘[ a ⌘] | Zpět a vpřed, tam, kde jste byli |
| ⌘, | Nastavení |
| ⌘+ a ⌘− | Větší nebo menší text pro čtení: Bible, knihy, deník a studijní panel |
| ⌘P | Přehrát nebo pozastavit předčítání ([Poslech](reading.md#listen)) |
| ? nebo ⌘? | Nápověda k obrazovce, na které jste |

- **Zpět a vpřed** jsou vlevo nahoře.
- **Postranní panel** obsahuje vaše záložky a nedávné kapitoly. Najetím myší na položku zobrazíte náhled; × ji odebere. Nedávná kapitola se otevře v té Bibli, ve které jste ji četli.
- Najetím myší na jakýkoli ovládací prvek zjistíte, co dělá.
- **?** vpravo nahoře otevře nápovědu vedle obrazovky, v části pro tuto obrazovku. Psaním prohledáte všechny průvodce. **Začínáme** a **Všechna témata** otevřou ostatní průvodce. **Zeptat se na Two-edged Sword** v dolní části se místo toho zeptá asistenta. Esc nápovědu zavře.
<!-- mac -->
- Nabídka **Help** obsahuje také **Two-edged Sword Website**. **About Two-edged Sword** v nabídce aplikace ukazuje verzi.
<!-- /mac -->

## Jazyky

- **Jazyk** v [Nastavení](app:settings#appearance) přepíná rozhraní mezi angličtinou a padesáti čtyřmi dalšími jazyky. Každý je uveden ve svém vlastním písmu: Español, 简体中文, العربية, עברית.
- Všechny jsou přeložené celé, ale většinu zatím nepřečetl rodilý mluvčí, takže některé formulace mohou být zvláštní nebo chybné. Nabídka je označuje „zatím nezkontrolováno“.
- Názvy biblických knih v postranním panelu, ve čtečce a ve výběrech se zobrazují v jazyce rozhraní: 創世記 v japonštině, Бытие v ruštině.
- Změna jazyka přepne i výchozí překlad na nejpoužívanější Bibli daného jazyka, pokud ji ve své knihovně máte.
- العربية (arabština), עברית (hebrejština) a ܣܘܪܝܝܐ (syrština) se čtou zprava doleva: celé rozvržení se zrcadlově otočí, každá Bible si však ponechá svůj směr.
- Kromě výchozí Bible jazyk rozhraní nic jiného nemění. Bible, komentáře i váš deník zůstávají ve svých jazycích a to, co píšete, se nikdy nepřekládá.
- Průvodci nápovědy i aplikace pro telefon se také zobrazují v jazyce rozhraní; aplikace pro telefon se řídí jazykem telefonu, dokud v jejím Nastavení nevyberete jiný. Nabídka aplikace na Macu je zatím anglicky.

## Pomozte zkontrolovat překlad

Pokud mluvíte některým z jazyků, můžete pomoci ostatním, aby v něm aplikaci mohli číst.

- Projděte aplikaci ve svém jazyce a poznamenejte si vše, co je chybné, nejasné nebo nepřirozené.
- Zkontrolujte a upravte překlad na [stránce pro překlady](https://translate.two-edged-sword.workers.dev) ve webovém prohlížeči. Ukazuje aplikaci v angličtině a ve vašem jazyce vedle sebe a poradí vám, co dělat.
- Až vyjde nová verze s vašimi změnami, bude vaše jméno uvedeno v poznámkách k vydání.
- Jakmile někdo projde celý jazyk, označení „zatím nezkontrolováno“ zmizí, a pokud si to přeje, objeví se jeho jméno.

## Nastavení

Části Nastavení v pořadí:

- **[Vzhled](app:settings#appearance)**: motiv, [jazyk](#languages), písmo a velikost pro čtení, Ježíšova slova červeně, angličtina pod každým slovem v řeckých a hebrejských Biblích, zda kopírované verše obsahují svá čísla, a jeden verš na řádek nebo odstavce.
- **[Bible](app:settings#bibles)**: výchozí překlad, až tři oblíbené, sloupce v [Srovnání](app:compare) a kolik modulů se načítá.
- **[Zvýraznění](app:settings#highlights)**: název pro každou z osmi barev, například téma, které jí označujete („Zaslíbení“).
- **[Poslech](app:settings#listening)**: hlas, přirozené offline hlasy ke stažení, hebrejský, řecký a latinský hlas, výslovnosti, rychlost a chování při předčítání: zvýraznit každé slovo, pokračovat do další kapitoly nebo dalšího zápisu v deníku, číst čísla veršů. Také obrázky zobrazené během přehrávání písně, s veršem pod každým z nich a Biblí, ze které je.
- **[Deník](app:settings#journal)**: kam se zápisy ukládají, poznámky vedle veršů a kontrola gramatiky.
- **[asistent AI](app:settings#ai-assistant)**: které nástroje jsou nainstalované, výchozí model, co smí Zeptat se číst a odesílat, zda navrhuje další dotaz, a vaše chaty ([Zeptat se](ask.md)).
- **[Tichý čas](app:settings#quiet-time)**: denní připomínka a co dělat, když se zpozdíte.
- **[Telefony a tablety](app:settings#phones-and-tablets)**: spárování telefonu a spárovaná zařízení s časem poslední synchronizace každého z nich ([Synchronizace s telefonem](#sync-with-your-phone)).
- Úplně dole: verze aplikace, její licence, **Web** a **Zkontrolovat aktualizace…**.

## Synchronizace s telefonem

Aplikace pro telefon, pro iPhone, iPad a Android, udržuje stejné jako na tomto počítači:

- záložky a zvýraznění
- deník: zápisy napsané nebo změněné na telefonu se ukládají do souborů vašeho deníku zde
- modlitební seznam
- plány čtení, odškrtnuté dny a kroky Tichého času
- weby s pobožnostmi, které jste přidali
- Nedávné a kapitolu, u které jste v každé knize

Dnešní písně uctívání a závěrečný verš, vybrané zde, se posílají do telefonu k přehrání a přečtení.

Spárování telefonu nebo tabletu:

1. V [Nastavení › Telefony a tablety](app:settings#phones-and-tablets) klikněte na **Zobrazit párovací kód**.
2. V aplikaci pro telefon přejděte do ☰ › Nastavení › Synchronizace, klepněte na **Spárovat s počítačem** a zadejte kód.

- Kód platí 2 minuty, dokud je Nastavení otevřené. Po pěti chybných zadáních přestane fungovat: zobrazte nový.
- Dokud není žádné zařízení spárované nebo se nezobrazuje kód, tento počítač telefonům vůbec nenaslouchá.
- Synchronizace je šifrovaná, takže ji nikdo jiný ve Wi-Fi nemůže číst.

Potom se synchronizuje sama, kdykoli je aplikace pro telefon otevřená ve stejné Wi-Fi jako tento počítač a Two-edged Sword zde běží.

- Změna provedená na jednom telefonu se k vašim dalším telefonům dostane přes tento počítač.
- Pokud se stejná věc změnila na dvou místech, platí pozdější změna. Zápis v deníku změněný na dvou místech se uchová dvakrát: verze z tohoto počítače a verze z telefonu jako kopie s názvem „(from iPhone)“.
- Synchronizace něco odstraní, jen když to bylo smazáno v aplikaci. Zápis v deníku smazaný v jiné aplikaci na poznámky se vrátí.
- Než synchronizace změní soubory deníku, uloží si jejich kopii.
- Pokud se složka deníku v Nastavení změní, zápisy z telefonů se uloží do nové složky.

Nastavení › Telefony a tablety ukazuje poslední synchronizaci každého zařízení: „Synchronizováno před 2 min · odesláno 3, přijato 1“ nebo proč selhala. Když něco není v pořádku, objeví se v postranním panelu u **Nastavení** tečka. Oranžová znamená, že poslední synchronizace zařízení selhala nebo se déle než týden nesynchronizovalo; červená znamená, že je potřeba váš zásah. Její popisek řekne, o které zařízení jde; kliknutím na ni otevřete Telefony a tablety.

## Licence a poděkování

Two-edged Sword je svobodný software pod licencí GNU General Public License, verze 3 nebo novější.

- Smíte ho používat, sdílet a měnit.
- Cokoli předáte dál, změněné či nezměněné, musí zůstat svobodné pod stejnou licencí, včetně zdrojového kódu.
- Je poskytován bez jakékoli záruky.
- Licence je v souboru `LICENSE` ve zdrojovém kódu a na [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Bible a knihy mají své vlastní podmínky:

| Co | Podmínky |
|---|---|
| Vestavěné moduly | Většinou volné dílo. Ikona ⓘ u každého modulu na obrazovce Knihovna říká, odkud pochází. Obálky jsou nakreslené pro aplikaci, písmy z Google Fonts (SIL Open Font License). S otevřenou licencí: místa, křížové odkazy a místa na mapách z OpenBible.info (CC BY), angličtina slovo po slově ze STEPBible (CC BY), tvary slov Septuaginty z GLAUx v LXX-Brenton+ (CC BY-SA), Ginsburgova hebrejská Bible (Apache 2.0 a GPL 3), Miqra podle masory z hebrejského Wikizdroje (CC BY-SA). Jen pro nekomerční užití: Vulg-C+, jejíž značkování pochází z modelu natrénovaného na treebanku PROIEL (CC BY-NC-SA), a Targum+ a Ps-Jon+, jejichž angličtina částečně pochází z digitalizace Jastrowova slovníku (CC BY-NC); všechny tři vynechte z každého sestavení, které se prodává |
| Moduly vytvořené skripty ze zdrojového kódu | Podle toho, co uvádí každý skript: většinou volné dílo nebo CC BY (STEPBible, Open Scriptures), několik jen pro osobní studium |
| Moduly e-Sword X | Licence e-Sword: čtou se tam, kde je e-Sword uchovává, nikdy se nekopírují |
| Přirozené offline hlasy | Kokoro: Apache 2.0 (jeho data eSpeak NG GPL 3). Hebrejština (BlueTTS): MIT, její zvukový dekodér BigScience OpenRAIL-M, vokalizace pomocí RenikudPlus (Apache 2.0), hlasy z LibriTTS-R (CC BY 4.0). Řečtina (Pocket): CC BY 4.0, z Pocket TTS od Kyutai, hlasy z Mozilla Common Voice (CC0). Nesmějí se používat k vydávání se za skutečnou osobu ani k tomu, aby se to, co říkají, vydávalo za skutečnou nahrávku |

Písma aplikace jsou pod licencí SIL Open Font License.

Děkujeme Ricku Meyersovi za e-Sword ([Poděkování e-Swordu](library.md#thanks-to-e-sword)).

Děkujeme Tonymu Liuovi ([feitonyliu](https://github.com/feitonyliu)) za překlady aplikace do 55 jazyků a její přirozené offline hlasy v deseti jazycích.
