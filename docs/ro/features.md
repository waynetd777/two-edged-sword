<!-- source: features.md 7fce9297767f -->

# Funcții

O aplicație de studiu biblic pentru macOS și Windows, pentru citirea Bibliilor, comentariilor, dicționarelor și cărților alături de propriile note. Vine cu o bibliotecă proprie, așa că funcționează fără să instalați nimic altceva: [ghidul Bibliotecii](library.md#built-in-modules) le enumeră. Citește și module în formatele e-Sword X: cele pe care le adăugați singur și, pe Mac, biblioteca e-Sword X, dacă o aveți. Nu le modifică niciodată: jurnalul, evidențierile și planurile dumneavoastră sunt păstrate separat.

<!-- github -->
**Cuprins:** [Prima pornire](#first-run) · [Actualizări](#updates) · [Pe Windows](#on-windows) · [Navigare](#getting-around) · [Limbi](#languages) · [Ajutați la verificarea unei traduceri](#help-check-a-translation) · [Setări](#settings) · [Sincronizare cu telefonul](#sync-with-your-phone) · [Licență și mulțumiri](#licence-and-credits)
<!-- /github -->

| Pagină | Ce conține |
|---|---|
| [Primi pași](getting-started.md) | Ghiduri pas cu pas pentru tot ce face aplicația |
| [Tutoriale](https://two-edged-sword.davies.co.za/tutorials/) | Pe site: cinci tutoriale, fiecare o sarcină reală, cu o imagine pentru fiecare pas |
| [Citire](reading.md) | Citirea cu panoul de studiu, cărți și devoționale, Ascultă, cântece pentru capitol |
| [Studiu](study.md) | Compararea traducerilor, Căutare, Studiu de cuvânt |
| [Traduceri și manuscrise](manuscripts.md) | Diferențe față de KJV, greacă și ebraică, Istoricul KJV, Targumurile și Talmudul |
| [Jurnal](journal.md) | Intrări legate de versete, ținute în pas cu aplicații de note Markdown precum [Brainstead](https://brainstead.davies.co.za/) și tipărite ca PDF |
| [Timp de liniște](quiet-time.md) | Planuri de citire, muzică de închinare, mementoul, bara de meniu |
| [Rugăciune](prayer.md) | Lista dumneavoastră de rugăciune: categorii, motive de rugăciune, rugăciuni cu răspuns, rugăciunea pentru toate |
| [Întreabă](ask.md) | Asistentul AI și ce trimite |
| [Bibliotecă](library.md) | Modulele dumneavoastră, adăugarea și crearea altora |

## Prima pornire

<!-- mac -->
Aplicația este notarizată de Apple, așa că se deschide ca orice altă aplicație pentru Mac.

După aceea, macOS întreabă o singură dată pentru fiecare lucru pe care îl folosește aplicația:

| Solicitare | Când | Pentru |
|---|---|---|
| Accesul la datele altor aplicații | La prima pornire, dacă e-Sword X este instalat | Citirea bibliotecii e-Sword X |
| Dosarul Documents | La prima salvare în jurnal | Jurnalul, în Documents › Two-edged Sword |
| Notificări | La activarea mementoului zilnic | [Mementoul](quiet-time.md#daily-reminder) |
| Controlul aplicației Music | La primul cântec de închinare | [Muzica de închinare](quiet-time.md#worship-music) |

Ceva refuzat din greșeală poate fi permis în System Settings › Privacy & Security.
<!-- /mac -->

<!-- windows -->
Aplicația nu este semnată digital. Dacă Windows spune că v-a protejat computerul când rulați programul de instalare, faceți clic pe **More info**, apoi pe **Run anyway**. Se instalează numai pentru contul dumneavoastră, nu cere parola de administrator și nu cere alte permisiuni.
<!-- /windows -->

## Actualizări

- Aplicația caută o versiune nouă o dată pe zi și la scurt timp după ce se deschide.
- Când există una, spune ce este nou data viitoare când fereastra ei este în față și oferă **Instalează și repornește**, **Mai târziu** (întreabă din nou a doua zi) sau **Sari peste această versiune**. Esc înseamnă Mai târziu.
- Instalarea arată progresul descărcării, salvează munca dumneavoastră și repornește aplicația.
- **Caută actualizări…** caută imediat. Se află în partea de jos a Setărilor și în <!-- mac -->meniul aplicației<!-- /mac --><!-- github --> pe Mac sau în <!-- /github --><!-- windows -->meniul din zona de notificări<!-- /windows --><!-- github --> pe Windows<!-- /github -->.<!-- windows --> O actualizare se instalează cu o fereastră de progres și redeschide aplicația.<!-- /windows -->
- O actualizare așteaptă cât timp Întreabă răspunde sau se construiește indexul de căutare.

<!-- windows -->
## Pe Windows

Funcționează la fel pe Windows, cu excepția:

| | Pe Windows |
|---|---|
| Scurtături | Ctrl în loc de ⌘, așa cum le arată meniurile și ajutorul |
| e-Sword | Modulele e-Sword pentru Windows nu pot fi citite: textul lor este criptat. Modulele în formatele e-Sword X funcționează, în dosarul de module ([Adăugarea modulelor](library.md#adding-modules)) |
| Datele dumneavoastră | În `%APPDATA%\Two-edged Sword`. Dezinstalarea cu **Delete the application data** bifat le șterge; jurnalul din Documents rămâne |
| Voci | Cele ale Windows: adăugați altele, inclusiv ebraică și greacă, cum spune [Voci mai bune](reading.md#better-voices) |
| Ortografie | Verificatorul ortografic al Windows. Gramatica este verificată de Harper, ca pe Mac |
| Cântece de închinare | Fișierele muzicale din dosarul Music, redate de aplicație ([Muzica de închinare](quiet-time.md#worship-music)) |
| Fereastra | Fără bară de titlu: minimizarea, maximizarea și închiderea sunt în dreapta sus. Trageți partea goală a barei de sus pentru a muta fereastra și faceți dublu clic pe ea pentru a o maximiza. Țineți cursorul peste butonul de maximizare pentru aranjamentele de fixare din Windows 11 |
| Pictograma din bara de meniu | În zona de notificări, lângă ceas, cu Ajutor și Caută actualizări… |
| Întreabă | Fiecare instrument AI este instalat în contul dumneavoastră Windows ([Întreabă](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Navigare

| Taste | Ce face |
|---|---|
| ⌘1 până la ⌘9 | Schimbă ecranul |
| ⌘K | Mergi la o referință, un cuvânt, un număr Strong sau o comandă |
| ⌘[ și ⌘] | Înapoi și înainte, unde ați fost |
| ⌘, | Setări |
| ⌘+ și ⌘− | Text de citire mai mare sau mai mic: Biblia, cărțile, jurnalul și panoul de studiu |
| ⌘P | Pornește sau oprește citirea cu voce tare ([Ascultă](reading.md#listen)) |
| ? sau ⌘? | Ajutor pentru ecranul pe care vă aflați |

- **Înapoi și înainte** sunt în stânga sus.
- **Bara laterală** enumeră marcajele și capitolele recente. Țineți cursorul peste unul pentru o previzualizare; × îl elimină. Un capitol recent se deschide în Biblia în care a fost citit.
- Țineți cursorul peste orice control pentru a vedea ce face.
- **?** din dreapta sus deschide ajutorul lângă ecran, la partea pentru acel ecran. Tastați pentru a căuta în toate ghidurile. **Primi pași** și **Toate temele** deschid celelalte ghiduri. **Întreabă despre Two-edged Sword**, în partea de jos, îl întreabă în schimb pe asistent. Esc îl închide.
<!-- mac -->
- Meniul **Ajutor** are și **Two-edged Sword Website**. **About Two-edged Sword**, în meniul aplicației, arată versiunea.
<!-- /mac -->

## Limbi

- **Limbă**, în [Setări](app:settings#appearance), comută interfața între engleză și alte cincizeci și patru de limbi. Fiecare apare în propria scriere: Español, 简体中文, العربية, עברית.
- Toate sunt traduse complet, dar cele mai multe nu au fost încă citite de cineva care vorbește limba, așa că unele formulări pot fi ciudate sau greșite. Meniul le marchează ca „încă neverificată”.
- Numele cărților din bara laterală, din cititor și din selectoare apar în limba interfeței: 創世記 în japoneză, Бытие în rusă.
- Schimbarea limbii comută și traducerea implicită la Biblia cea mai folosită în acea limbă, dacă biblioteca dumneavoastră are una.
- العربية (araba), עברית (ebraica) și ܣܘܪܝܝܐ (siriaca) se citesc de la dreapta la stânga: tot aspectul se oglindește, iar fiecare Biblie își păstrează propria direcție.
- În afară de Biblia implicită, limba interfeței nu schimbă nimic altceva. Bibliile, comentariile și jurnalul rămân în limbile lor, iar ce scrieți nu este niciodată tradus.
- Ghidurile de ajutor și aplicația pentru telefon apar și ele în limba interfeței; aplicația pentru telefon urmează limba telefonului până când alegeți alta în Setările ei. Meniul aplicației pe Mac este deocamdată în engleză.

## Ajutați la verificarea unei traduceri

Dacă vorbiți una dintre limbi, îi puteți ajuta pe alții să citească aplicația în ea.

- Parcurgeți aplicația în limba dumneavoastră și notați orice este greșit, neclar sau nefiresc.
- Verifică și modifică traducerea pe [pagina de traducere](https://translate.two-edged-sword.workers.dev), în browserul tău. Aceasta arată aplicația în engleză și în limba ta, una lângă alta, și îți spune ce să faci.
- Numele tău apare în notele de lansare când iese o versiune nouă cu modificările tale.
- După ce cineva a citit o limbă în întregime, marcajul „încă neverificată” dispare, cu numele persoanei, dacă dorește.

## Setări

Secțiunile Setărilor, în ordine:

- **[Aspect](app:settings#appearance)**: tema, [limba](#languages), fontul și mărimea textului de citire, cuvintele lui Isus cu roșu, engleza sub fiecare cuvânt în Bibliile grecești și ebraice, dacă versetele copiate includ numerele lor și un verset pe rând sau paragrafe.
- **[Biblii](app:settings#bibles)**: traducerea implicită, până la trei preferate, coloanele din [Comparare](app:compare) și câte module sunt citite.
- **[Evidențieri](app:settings#highlights)**: un nume pentru fiecare dintre cele opt culori, de exemplu tema pe care o marcați cu ea („Promisiuni”).
- **[Ascultare](app:settings#listening)**: vocea, vocile naturale offline de descărcat, vocile ebraică, greacă și latină, pronunțiile, viteza și, la citirea cu voce tare: evidențierea fiecărui cuvânt, continuarea în capitolul sau intrarea de jurnal următoare, citirea numerelor de verset. Tot aici, imaginile afișate în timp ce se redă un cântec, cu un verset sub fiecare și Biblia din care este.
- **[Jurnal](app:settings#journal)**: unde sunt salvate intrările, notele de lângă versete și verificarea gramaticii.
- **[Asistent AI](app:settings#ai-assistant)**: ce instrumente sunt instalate, modelul implicit, ce poate citi și trimite Întreabă, dacă sugerează o întrebare următoare și conversațiile dumneavoastră ([Întreabă](ask.md)).
- **[Timp de liniște](app:settings#quiet-time)**: mementoul zilnic și ce să facă atunci când rămâneți în urmă.
- **[Telefoane și tablete](app:settings#phones-and-tablets)**: asocierea unui telefon și dispozitivele asociate, cu ora ultimei sincronizări a fiecăruia ([Sincronizare cu telefonul](#sync-with-your-phone)).
- În partea de jos: versiunea aplicației, licența ei, **Site** și **Caută actualizări…**.

## Sincronizare cu telefonul

Aplicația pentru telefon, pentru iPhone, iPad și Android, păstrează acestea la fel ca pe acest computer:

- marcajele și evidențierile
- jurnalul: intrările scrise sau modificate pe un telefon sunt salvate aici, în fișierele jurnalului
- lista de rugăciune
- planurile de citire, zilele bifate și pașii din Timp de liniște
- site-urile de devoționale pe care le-ați adăugat
- Recente și capitolul la care ați ajuns în fiecare carte

Cântecele de închinare și versetul de încheiere de azi, alese aici, sunt trimise telefonului pentru a fi redate și citite.

Pentru a asocia un telefon sau o tabletă:

1. În [Setări › Telefoane și tablete](app:settings#phones-and-tablets), faceți clic pe **Arată un cod de asociere**.
2. În aplicația pentru telefon, mergeți la ☰ › Setări › Sincronizare, atingeți **Asociați cu calculatorul** și introduceți codul.

- Codul funcționează 2 minute, cât timp Setările sunt deschise. Dacă este introdus greșit de cinci ori, nu mai funcționează: afișați unul nou.
- Până când un dispozitiv este asociat sau un cod este afișat, acest computer nu ascultă deloc după telefoane.
- Sincronizarea este criptată, așa că nimeni altcineva din rețeaua Wi-Fi nu o poate citi.

După aceea, se sincronizează singură ori de câte ori aplicația pentru telefon este deschisă în aceeași rețea Wi-Fi ca acest computer, cu Two-edged Sword pornit aici.

- O modificare făcută pe un telefon ajunge la celelalte telefoane prin acest computer.
- Dacă același lucru a fost modificat în două locuri, câștigă modificarea mai recentă. O intrare de jurnal modificată în două locuri este păstrată de două ori: cea a acestui computer și cea a telefonului, ca o copie intitulată „(from iPhone)”.
- Sincronizarea elimină ceva numai dacă a fost șters în aplicație. O intrare de jurnal ștearsă într-o altă aplicație de note revine.
- Înainte ca o sincronizare să modifice fișierele jurnalului, păstrează o copie a lor.
- Dacă dosarul jurnalului se schimbă în Setări, intrările telefoanelor sunt salvate în noul dosar.

Setări › Telefoane și tablete arată ultima sincronizare a fiecărui dispozitiv: „Sincronizat acum 2 min · 3 trimise, 1 primit” sau de ce a eșuat. Când ceva nu este în regulă, apare un punct pe **Setări** în bara laterală. Chihlimbariu înseamnă că ultima sincronizare a unui dispozitiv a eșuat sau că nu s-a sincronizat de peste o săptămână; roșu înseamnă că are nevoie de dumneavoastră. Indicația lui spune care dispozitiv; un clic pe el deschide Telefoane și tablete.

## Licență și mulțumiri

Two-edged Sword este software liber, sub GNU General Public License, versiunea 3 sau ulterioară.

- Îl puteți folosi, distribui și modifica.
- Orice transmiteți mai departe, modificat sau nu, trebuie să rămână liber sub aceeași licență, împreună cu sursa.
- Vine fără nicio garanție.
- Licența se află în `LICENSE` în sursă și pe [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Bibliile și cărțile își păstrează propriile condiții:

| Ce | Condiții |
|---|---|
| Modulele încorporate | Domeniu public, cele mai multe. ⓘ-ul fiecărui modul de pe ecranul Bibliotecă spune de unde provine. Copertele sunt desenate pentru aplicație, cu fonturi din Google Fonts (SIL Open Font License). Cu licență deschisă: locurile, trimiterile și locurile de pe hărți de la OpenBible.info (CC BY), engleza cuvânt cu cuvânt de la STEPBible (CC BY), formele de cuvinte ale Septuagintei de la GLAUx în LXX-Brenton+ (CC BY-SA), Biblia ebraică a lui Ginsburg (Apache 2.0 și GPL 3), Miqra după Masora din Wikisource ebraic (CC BY-SA). Numai necomercial: Vulg-C+, a cărei etichetare provine dintr-un model antrenat pe treebank-ul PROIEL (CC BY-NC-SA), și Targum+ și Ps-Jon+, a căror engleză provine parțial dintr-o digitizare a dicționarului lui Jastrow (CC BY-NC); lăsați-le pe toate trei în afara oricărei versiuni vândute |
| Modulele construite cu scripturile din codul sursă | Cum spune fiecare script: cele mai multe domeniu public sau CC BY (STEPBible, Open Scriptures), câteva pentru studiu personal |
| Modulele e-Sword X | Licența e-Sword: citite acolo unde le păstrează e-Sword, niciodată copiate |
| Vocile naturale offline | Kokoro: Apache 2.0 (datele eSpeak NG: GPL 3). Ebraică (BlueTTS): MIT, decodorul audio BigScience OpenRAIL-M, vocalizarea de RenikudPlus (Apache 2.0), voci din LibriTTS-R (CC BY 4.0). Greacă (Pocket): CC BY 4.0, din Pocket TTS de la Kyutai, voci din Mozilla Common Voice (CC0). Nu trebuie folosite pentru a imita o persoană reală sau pentru a prezenta ce spun drept o înregistrare reală |

Fonturile aplicației sunt sub SIL Open Font License.

Mulțumiri lui Rick Meyers pentru e-Sword ([Mulțumiri pentru e-Sword](library.md#thanks-to-e-sword)).

Mulțumiri lui Tony Liu ([feitonyliu](https://github.com/feitonyliu)) pentru traducerile aplicației în 55 de limbi și pentru vocile ei naturale offline în zece limbi.
