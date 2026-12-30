<!-- source: features.md 7fce9297767f -->

# Karakteristika

Një aplikacion për studimin e Biblës, për macOS dhe Windows, për të lexuar Bibla, komente, fjalorë dhe libra pranë shënimeve tuaja. Vjen me bibliotekën e vet, ndaj punon pa pasur gjë tjetër të instaluar: [udhëzuesi i Bibliotekës](library.md#built-in-modules) i rendit ato. Lexon edhe module në formatet e e-Sword X: ato që shtoni vetë, dhe në Mac bibliotekën e e-Sword X, nëse e keni. Nuk i ndryshon kurrë: ditari, nxjerrjet në pah dhe planet tuaja ruhen veçmas.

<!-- github -->
**Përmbajtja:** [Hapja e parë](#first-run) · [Përditësimet](#updates) · [Në Windows](#on-windows) · [Lëvizja në aplikacion](#getting-around) · [Gjuhët](#languages) · [Ndihmoni të kontrollohet një përkthim](#help-check-a-translation) · [Cilësimet](#settings) · [Sinkronizimi me telefonin](#sync-with-your-phone) · [Licenca dhe falënderimet](#licence-and-credits)
<!-- /github -->

| Faqja | Çfarë përmban |
|---|---|
| [Nisja](getting-started.md) | Udhëzime hap pas hapi për gjithçka që bën aplikacioni |
| [Mësimet](https://two-edged-sword.davies.co.za/tutorials/) | Në faqen e internetit: pesë mësime, secili një detyrë e vërtetë me një figurë për çdo hap |
| [Leximi](reading.md) | Leximi me panelin e studimit, librat dhe meditimet, Dëgjo, këngët për kapitullin |
| [Studimi](study.md) | Krahasimi i përkthimeve, Kërko, Studim fjale |
| [Përkthimet dhe dorëshkrimet](manuscripts.md) | Ndryshimet nga KJV, greqishtja dhe hebraishtja, Historia e KJV, Targumet dhe Talmudi |
| [Ditari](journal.md) | Hyrje të lidhura me vargje, të mbajtura në hap me aplikacione shënimesh Markdown si [Brainstead](https://brainstead.davies.co.za/), dhe të printuara si PDF |
| [Koha e qetë](quiet-time.md) | Planet e leximit, muzika e adhurimit, kujtesa, shiriti i menuve |
| [Lutja](prayer.md) | Lista juaj e lutjeve: kategoritë, kërkesat, lutjet e përgjigjura, lutja me radhë |
| [Pyet](ask.md) | Asistenti AI dhe çfarë dërgon ai |
| [Biblioteka](library.md) | Modulet tuaja, shtimi dhe ndërtimi i të rejave |

## Hapja e parë

<!-- mac -->
Aplikacioni është noterizuar nga Apple, ndaj hapet si çdo aplikacion tjetër për Mac.

Pas kësaj, macOS pyet një herë për secilën gjë që përdor aplikacioni:

| Pyetja | Kur | Për çfarë |
|---|---|---|
| Qasje në të dhënat e aplikacioneve të tjera | Hapja e parë, nëse e-Sword X është i instaluar | Leximin e bibliotekës së e-Sword X |
| Dosja Documents | Ruajtja e parë në ditar | Ditarin, te Documents › Two-edged Sword |
| Njoftimet | Kur ndizni kujtesën e përditshme | [Kujtesën](quiet-time.md#daily-reminder) |
| Kontrolli i Music | Kënga e parë e adhurimit | [Muzikën e adhurimit](quiet-time.md#worship-music) |

Diçka e refuzuar gabimisht mund të lejohet te System Settings › Privacy & Security.
<!-- /mac -->

<!-- windows -->
Aplikacioni nuk ka nënshkrim kodi. Nëse Windows thotë se e mbrojti kompjuterin kur ekzekutoni instaluesin, klikoni **More info**, pastaj **Run anyway**. Instalohet vetëm për llogarinë tuaj, nuk kërkon fjalëkalim administratori dhe nuk kërkon leje të tjera.
<!-- /windows -->

## Përditësimet

- Aplikacioni kontrollon për version të ri një herë në ditë, dhe pak pasi hapet.
- Kur ka një të tillë, tregon çfarë ka të re herën tjetër që dritarja e vet është përpara, dhe ofron **Instalo dhe rinis**, **Më vonë** (pyet sërish ditën tjetër) ose **Kapërce këtë version**. Esc do të thotë Më vonë.
- Instalimi tregon ecurinë e shkarkimit, ruan punën tuaj dhe rinis aplikacionin.
- **Kontrollo për përditësime…** kontrollon menjëherë. Ndodhet në fund të Cilësimeve, dhe te <!-- mac -->menuja e aplikacionit<!-- /mac --><!-- github --> në Mac ose te <!-- /github --><!-- windows -->menuja e zonës së njoftimeve<!-- /windows --><!-- github --> në Windows<!-- /github -->.<!-- windows --> Përditësimi instalohet me një dritare ecurie dhe e rihap aplikacionin.<!-- /windows -->
- Përditësimi pret ndërsa Pyet po përgjigjet ose ndërsa po ndërtohet indeksi i kërkimit.

<!-- windows -->
## Në Windows

Punon njësoj në Windows, përveç:

| | Në Windows |
|---|---|
| Shkurtoret | Ctrl në vend të ⌘, siç i tregojnë menutë dhe ndihma |
| e-Sword | Modulet e e-Sword për Windows nuk mund të lexohen: teksti i tyre është i enkriptuar. Modulet në formatet e e-Sword X punojnë, në dosjen tuaj të moduleve ([Shtimi i moduleve](library.md#adding-modules)) |
| Të dhënat tuaja | Te `%APPDATA%\Two-edged Sword`. Çinstalimi me **Delete the application data** të shënuar i heq ato; ditari juaj te Documents mbetet |
| Zërat | Ata të vetë Windows: shtoni të tjerë, edhe hebraisht e greqisht, siç thotë [Zëra më të mirë](reading.md#better-voices) |
| Drejtshkrimi | Kontrolluesi i drejtshkrimit i vetë Windows. Gramatikën e kontrollon Harper, si në Mac |
| Këngët e adhurimit | Skedarët muzikorë në dosjen tuaj Music, të luajtur nga aplikacioni ([Muzika e adhurimit](quiet-time.md#worship-music)) |
| Dritarja | Pa shirit titulli: minimizimi, maksimizimi dhe mbyllja janë lart djathtas. Tërhiqni pjesën bosh të shiritit të sipërm për ta lëvizur dritaren, dhe klikojeni dy herë për ta maksimizuar. Mbani miun mbi maksimizimin për paraqitjet snap të Windows 11 |
| Ikona e shiritit të menuve | Në zonën e njoftimeve, pranë orës, me Ndihmë dhe Kontrollo për përditësime… |
| Pyet | Çdo mjet AI instalohet në llogarinë tuaj të Windows ([Pyet](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Lëvizja në aplikacion

| Tastet | Çfarë bëjnë |
|---|---|
| ⌘1 deri ⌘9 | Ndërrojnë ekranin |
| ⌘K | Shkon te një referencë, fjalë, numër Strong's ose komandë |
| ⌘[ dhe ⌘] | Prapa dhe përpara, aty ku ishit |
| ⌘, | Cilësimet |
| ⌘+ dhe ⌘− | Tekst leximi më i madh ose më i vogël: Bibla, librat, ditari dhe paneli i studimit |
| ⌘P | Luan ose ndal leximin me zë ([Dëgjo](reading.md#listen)) |
| ? ose ⌘? | Ndihmë për ekranin ku jeni |

- **Prapa** dhe **Përpara** janë lart majtas.
- **Shiriti anësor** rendit faqeruesit tuaj dhe kapitujt e fundit. Mbani miun mbi njërin për një parapamje; × e heq. Një kapitull i fundit hapet në Biblën ku u lexua.
- Mbani miun mbi çdo kontroll për të parë çfarë bën.
- **?** lart djathtas hap ndihmën pranë ekranit, te pjesa për atë ekran. Shkruani për të kërkuar në çdo udhëzues. **Nisja** dhe **Të gjitha temat** hapin udhëzuesit e tjerë. **Pyet për Two-edged Sword**, në fund, i drejtohet asistentit. Esc e mbyll.
<!-- mac -->
- Menuja **Help** ka edhe **Two-edged Sword Website**. **About Two-edged Sword**, te menuja e aplikacionit, tregon versionin.
<!-- /mac -->

## Gjuhët

- **Gjuha**, te [Cilësimet](app:settings#appearance), e ndërron ndërfaqen midis anglishtes dhe pesëdhjetë e katër gjuhëve të tjera. Secila renditet me shkrimin e vet: Español, 简体中文, العربية, עברית.
- Të gjitha janë përkthyer plotësisht, por shumicën ende nuk e ka lexuar nga fillimi në fund dikush që e flet gjuhën, ndaj disa shprehje mund të jenë të çuditshme ose të gabuara. Menuja i shënon ato "ende e pakontrolluar".
- Emrat e librave në shiritin anësor, në lexues dhe në përzgjedhës shfaqen në gjuhën e ndërfaqes: 創世記 në japonisht, Бытие në rusisht.
- Ndërrimi i gjuhës e ndërron edhe përkthimin e parazgjedhur me Biblën më të përdorur të asaj gjuhe, kur biblioteka juaj ka një të tillë.
- العربية (arabisht), עברית (hebraisht) dhe ܣܘܪܝܝܐ (sirisht) lexohen nga e djathta në të majtë: e gjithë paraqitja pasqyrohet, ndërsa çdo Bibël ruan drejtimin e vet.
- Përveç Biblës së parazgjedhur, gjuha e ndërfaqes nuk ndryshon asgjë tjetër. Biblat, komentet dhe ditari juaj mbeten në gjuhët e tyre, dhe ajo që shkruani nuk përkthehet kurrë.
- Udhëzuesit e ndihmës dhe aplikacioni për telefon shfaqen edhe ata në gjuhën e ndërfaqes; aplikacioni për telefon ndjek gjuhën e vetë telefonit derisa të zgjidhni një tjetër te Cilësimet e tij. Menuja e aplikacionit në Mac është në anglisht për tani.

## Ndihmoni të kontrollohet një përkthim

Nëse flisni një nga gjuhët, mund t'i ndihmoni të tjerët ta lexojnë aplikacionin në të.

- Lexojeni aplikacionin në gjuhën tuaj dhe shënoni çdo gjë të gabuar, të paqartë ose të panatyrshme.
- Kontrollojeni dhe ndryshojeni përkthimin te [faqja e përkthimit](https://translate.two-edged-sword.workers.dev), në shfletuesin tuaj. Ajo e tregon aplikacionin në anglisht dhe në gjuhën tuaj krah për krah dhe ju thotë çfarë të bëni.
- Emri juaj del në shënimet e versionit kur del një version i ri me ndryshimet tuaja.
- Pasi dikush ta ketë lexuar të gjithë një gjuhë, shënimi "ende e pakontrolluar" hiqet, me emrin e tij nëse e dëshiron.

## Cilësimet

Seksionet e Cilësimeve, me radhë:

- **[Pamja](app:settings#appearance)**: motivi, [gjuha](#languages), shkronjat dhe madhësia për lexim, fjalët e Jezusit me të kuqe, anglishtja nën çdo fjalë në Biblat greke dhe hebraike, nëse vargjet e kopjuara përfshijnë numrat e tyre, dhe një varg për rresht ose paragrafë.
- **[Biblat](app:settings#bibles)**: përkthimi i parazgjedhur, deri në tre të preferuara, kolonat e [Krahaso](app:compare), dhe sa module lexohen.
- **[Nxjerrjet në pah](app:settings#highlights)**: një emër për secilën nga tetë ngjyrat, si tema që shënoni me të ("Premtimet").
- **[Dëgjimi](app:settings#listening)**: zëri, zërat natyralë pa internet për t'u shkarkuar, zërat hebraisht, greqisht dhe latinisht, shqiptimet, shpejtësia, dhe gjatë leximit me zë: nxjerr në pah çdo fjalë, vazhdo te kapitulli ose hyrja e ditarit pasardhëse, lexo numrat e vargjeve. Edhe figurat që shfaqen gjatë luajtjes së një kënge, me një varg poshtë secilës dhe Biblën nga vjen.
- **[Ditari](app:settings#journal)**: ku ruhen hyrjet, shënimet pranë vargjeve dhe kontrolli i gramatikës.
- **[Asistenti AI](app:settings#ai-assistant)**: cilat mjete janë instaluar, modeli i parazgjedhur, çfarë mund të lexojë dhe dërgojë Pyet, nëse sugjeron një pyetje tjetër, dhe bisedat tuaja ([Pyet](ask.md)).
- **[Koha e qetë](app:settings#quiet-time)**: kujtesa e përditshme, dhe çfarë të bëhet kur mbeteni pas.
- **[Telefonat dhe tabletët](app:settings#phones-and-tablets)**: palësimi i një telefoni, dhe pajisjet e palësuara, me kohën kur u sinkronizua secila për herë të fundit ([Sinkronizimi me telefonin](#sync-with-your-phone)).
- Në fund: versioni i aplikacionit, licenca e tij, **Faqja e internetit** dhe **Kontrollo për përditësime…**.

## Sinkronizimi me telefonin

Aplikacioni për telefon, për iPhone, iPad dhe Android, i mban këto njësoj si në këtë kompjuter:

- faqeruesit dhe nxjerrjet në pah
- ditarin: hyrjet e shkruara ose të ndryshuara në telefon ruhen këtu në skedarët e ditarit tuaj
- listën e lutjeve
- planet e leximit, ditët e shënuara dhe hapat e Kohës së qetë
- faqet e internetit të meditimeve që keni shtuar
- Të fundit, dhe kapitullin ku jeni në secilin libër

Këngët e adhurimit dhe vargu i mbylljes së ditës, të zgjedhura këtu, i dërgohen telefonit për t'u luajtur dhe lexuar.

Për të palësuar një telefon ose tablet:

1. Te [Cilësimet › Telefonat dhe tabletët](app:settings#phones-and-tablets), klikoni **Shfaq një kod palësimi**.
2. Në aplikacionin e telefonit, shkoni te ☰ › Cilësimet › Sinkronizimi, prekni **Palësoni me kompjuterin tuaj** dhe shkruani kodin.

- Kodi vlen për 2 minuta, derisa Cilësimet të jenë të hapura. Nëse shkruhet gabim pesë herë, nuk punon më: shfaqni një të ri.
- Derisa të palësohet një pajisje ose të shfaqet një kod, ky kompjuter nuk pret fare telefona.
- Sinkronizimi është i enkriptuar, ndaj askush tjetër në Wi-Fi nuk mund ta lexojë.

Pas kësaj, sinkronizohet vetë sa herë që aplikacioni i telefonit është i hapur në të njëjtin Wi-Fi me këtë kompjuter, me Two-edged Sword të hapur këtu.

- Një ndryshim i bërë në një telefon arrin te telefonat e tjerë përmes këtij kompjuteri.
- Nëse e njëjta gjë u ndryshua në dy vende, fiton ndryshimi i mëvonshëm. Një hyrje ditari e ndryshuar në dy vende ruhet dy herë: ajo e këtij kompjuteri, dhe ajo e telefonit si kopje me titullin "(from iPhone)".
- Sinkronizimi heq diçka vetëm kur ajo është fshirë në aplikacion. Një hyrje ditari e fshirë në një aplikacion tjetër shënimesh kthehet përsëri.
- Para se sinkronizimi të ndryshojë skedarët e ditarit, ruan një kopje të tyre.
- Nëse dosja e ditarit ndryshon te Cilësimet, hyrjet e telefonave ruhen në dosjen e re.

Cilësimet › Telefonat dhe tabletët tregon sinkronizimin e fundit të çdo pajisjeje: "U sinkronizua 2 min më parë · 3 të dërguara, 1 të marra", ose pse dështoi. Kur diçka nuk shkon, një pikë shfaqet te **Cilësimet** në shiritin anësor. Ngjyra qelibar do të thotë se sinkronizimi i fundit i një pajisjeje dështoi ose se nuk është sinkronizuar për më shumë se një javë; e kuqja do të thotë se ka nevojë për ju. Këshilla e saj tregon cila pajisje; një klikim mbi të hap Telefonat dhe tabletët.

## Licenca dhe falënderimet

Two-edged Sword është softuer i lirë sipas GNU General Public License, versioni 3 ose më i ri.

- Mund ta përdorni, ta ndani dhe ta ndryshoni.
- Çdo gjë që ua jepni të tjerëve, e ndryshuar apo jo, duhet të mbetet e lirë sipas së njëjtës licencë, me kodin burimor.
- Vjen pa asnjë garanci.
- Licenca ndodhet te `LICENSE` në kodin burimor, dhe te [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblat dhe librat ruajnë kushtet e tyre:

| Çfarë | Kushtet |
|---|---|
| Modulet e integruara | Në domenin publik, shumica e tyre. Butoni ⓘ i çdo moduli në ekranin Biblioteka tregon nga vjen. Kopertinat janë vizatuar për aplikacionin, me shkronja nga Google Fonts (SIL Open Font License). Me licencë të hapur: vendet, referencat e kryqëzuara dhe vendet në harta nga OpenBible.info (CC BY), anglishtja fjalë për fjalë e STEPBible (CC BY), format e fjalëve të Septuagintës nga GLAUx te LXX-Brenton+ (CC BY-SA), Bibla hebraike e Ginsburg (Apache 2.0 dhe GPL 3), Miqra sipas Masorës nga Wikisource hebraike (CC BY-SA). Vetëm për përdorim jotregtar: Vulg-C+, etiketimi i së cilës vjen nga një model i trajnuar mbi treebank-un PROIEL (CC BY-NC-SA), dhe Targum+ e Ps-Jon+, anglishtja e të cilave vjen pjesërisht nga një dixhitalizim i fjalorit të Jastrow (CC BY-NC); lërini jashtë të treja nga çdo version që shitet |
| Modulet e ndërtuara me skriptet e kodit burimor | Siç thotë secili skript: shumica në domenin publik ose CC BY (STEPBible, Open Scriptures), disa për studim personal |
| Modulet e e-Sword X | Licenca e e-Sword: lexohen aty ku i mban e-Sword, nuk kopjohen kurrë |
| Zërat natyralë pa internet | Kokoro: Apache 2.0 (të dhënat e saj eSpeak NG GPL 3). Hebraishtja (BlueTTS): MIT, dekoduesi i audios BigScience OpenRAIL-M, zanoret nga RenikudPlus (Apache 2.0), zërat nga LibriTTS-R (CC BY 4.0). Greqishtja (Pocket): CC BY 4.0, nga Pocket TTS i Kyutai, zërat nga Mozilla Common Voice (CC0). Nuk duhen përdorur për t'u paraqitur si një person i vërtetë, ose për ta paraqitur atë që thonë si regjistrim të vërtetë |

Shkronjat e aplikacionit janë sipas SIL Open Font License.

Falënderojmë Rick Meyers për e-Sword ([Falënderim për e-Sword](library.md#thanks-to-e-sword)).

Falënderojmë Tony Liu ([feitonyliu](https://github.com/feitonyliu)) për përkthimet e aplikacionit në 55 gjuhë dhe për zërat e tij natyralë pa internet në dhjetë gjuhë.
