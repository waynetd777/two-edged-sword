<!-- source: features.md 7fce9297767f -->

# Võimalused

Piibliuurimise rakendus macOS-ile ja Windowsile, et lugeda Piibleid, kommentaare, sõnaraamatuid ja raamatuid oma märkmete kõrval. Sellega on kaasas terve kogu, nii et see töötab ka siis, kui midagi muud pole paigaldatud: [raamatukogu juhend](library.md#built-in-modules) loetleb need. See loeb ka e-Sword X-i vormingus mooduleid: neid, mille ise lisad, ja Macis e-Sword X-i kogu, kui see sul on. Ta ei muuda neid kunagi: sinu päevikut, esiletõstmisi ja lugemiskavasid hoitakse eraldi.

<!-- github -->
**Sisukord:** [Esimene käivitus](#first-run) · [Uuendused](#updates) · [Windowsis](#on-windows) · [Liikumine](#getting-around) · [Keeled](#languages) · [Aita tõlget kontrollida](#help-check-a-translation) · [Seaded](#settings) · [Sünkroonimine telefoniga](#sync-with-your-phone) · [Litsents ja tänusõnad](#licence-and-credits)
<!-- /github -->

| Leht | Mis seal on |
|---|---|
| [Kuidas alustada](getting-started.md) | Samm-sammult läbikäigud kõigest, mida rakendus teeb |
| [Õpetused](https://two-edged-sword.davies.co.za/tutorials/) | Veebisaidil: viis õpetust, igaüks üks päris ülesanne, iga sammu juures pilt |
| [Lugemine](reading.md) | Lugemine koos uuringu paneeliga, raamatud ja mõtisklused, Kuula, peatüki laulud |
| [Uurimine](study.md) | Tõlgete võrdlemine, Otsi, Sõnauuring |
| [Tõlked ja käsikirjad](manuscripts.md) | Erinevused KJV-st, kreeka ja heebrea keel, KJV ajalugu, targumid ja Talmud |
| [Päevik](journal.md) | Salmidega seotud kirjed, mida hoitakse kooskõlas Markdowni märkmerakendustega, nagu [Brainstead](https://brainstead.davies.co.za/), ja mida saab trükkida PDF-ina |
| [Vaikne aeg](quiet-time.md) | Lugemiskavad, ülistusmuusika, meeldetuletus, menüüriba |
| [Palve](prayer.md) | Sinu palvenimekiri: kategooriad, palvesoovid, vastatud palved, läbipalvetamine |
| [Küsi](ask.md) | Tehisintellekti assistent ja see, mida ta saadab |
| [Raamatukogu](library.md) | Sinu moodulid, uute lisamine ja koostamine |

## Esimene käivitus

<!-- mac -->
Apple on rakenduse notariseerinud, seega avaneb see nagu iga teine Maci rakendus.

Pärast seda küsib macOS iga asja kohta, mida rakendus kasutab, ühe korra:

| Küsimus | Millal | Milleks |
|---|---|---|
| Juurdepääs teiste rakenduste andmetele | Esimesel käivitusel, kui e-Sword X on paigaldatud | e-Sword X-i kogu lugemiseks |
| Kaust Dokumendid | Päeviku esimesel salvestamisel | Päevik, kaustas Dokumendid › Two-edged Sword |
| Märguanded | Igapäevase meeldetuletuse sisselülitamisel | [Meeldetuletus](quiet-time.md#daily-reminder) |
| Muusika juhtimine | Esimese ülistuslaulu ajal | [Ülistusmuusika](quiet-time.md#worship-music) |

Kogemata keelatud asja saab lubada jaotises Süsteemiseaded › Privaatsus ja turvalisus.
<!-- /mac -->

<!-- windows -->
Rakendusel pole koodiallkirja. Kui Windows ütleb paigaldaja käivitamisel, et kaitses sinu arvutit, klõpsa **Rohkem teavet** ja siis **Käivita siiski**. See paigaldub ainult sinu kontole, ei vaja administraatori parooli ega küsi muid õigusi.
<!-- /windows -->

## Uuendused

- Rakendus kontrollib uut versiooni kord päevas ja varsti pärast avamist.
- Kui uus versioon on olemas, ütleb ta järgmine kord, kui tema aken on ees, mis on uut, ja pakub valikuid **Paigalda ja taaskäivita**, **Hiljem** (küsib järgmisel päeval uuesti) või **Jäta see versioon vahele**. Esc tähendab „Hiljem“.
- Paigaldamise ajal näidatakse allalaadimise edenemist, sinu töö salvestatakse ja rakendus taaskäivitub.
- **Kontrolli uuendusi…** kontrollib kohe. See on Seadete lõpus ja <!-- mac -->rakenduse menüüs<!-- /mac --><!-- github --> Macis või <!-- /github --><!-- windows -->teavitusala menüüs<!-- /windows --><!-- github --> Windowsis<!-- /github -->.<!-- windows --> Uuendus paigaldub edenemisaknaga ja avab rakenduse uuesti.<!-- /windows -->
- Uuendus ootab, kuni Küsi vastab või otsinguindeksit koostatakse.

<!-- windows -->
## Windowsis

Windowsis töötab kõik samamoodi, välja arvatud:

| | Windowsis |
|---|---|
| Kiirklahvid | ⌘ asemel Ctrl, nagu menüüd ja abi neid näitavad |
| e-Sword | Windowsi e-Swordi mooduleid ei saa lugeda: nende tekst on krüpteeritud. e-Sword X-i vormingus moodulid töötavad, kui need on sinu moodulite kaustas ([Moodulite lisamine](library.md#adding-modules)) |
| Sinu andmed | Kaustas `%APPDATA%\Two-edged Sword`. Kui eemaldad rakenduse nii, et **Kustuta rakenduse andmed** on märgitud, kustutatakse need; sinu päevik kaustas Dokumendid jääb alles |
| Hääled | Windowsi enda hääled: lisa neid juurde, ka heebrea ja kreeka hääli, nagu [Paremad hääled](reading.md#better-voices) kirjeldab |
| Õigekiri | Windowsi enda õigekirjakontroll. Grammatikat kontrollib Harper, nagu Macis |
| Ülistuslaulud | Muusikafailid sinu kaustas Muusika, mida mängib rakendus ise ([Ülistusmuusika](quiet-time.md#worship-music)) |
| Aken | Tiitliriba pole: minimeerimine, maksimeerimine ja sulgemine on üleval paremal. Akna liigutamiseks lohista ülemise riba tühja osa ja maksimeerimiseks topeltklõpsa sellel. Windows 11 paigutuste nägemiseks hoia kursorit maksimeerimisnupu kohal |
| Menüüriba ikoon | Teavitusalal kella kõrval, koos valikutega Abi ja Kontrolli uuendusi… |
| Küsi | Iga tehisintellekti tööriist paigaldatakse sinu Windowsi kontole ([Küsi](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Liikumine

| Klahvid | Mida teeb |
|---|---|
| ⌘1 kuni ⌘9 | Vahetab ekraane |
| ⌘K | Mine viite, sõna, Strong'i numbri või käsu juurde |
| ⌘[ ja ⌘] | Tagasi ja edasi, sinna, kus olid |
| ⌘, | Seaded |
| ⌘+ ja ⌘− | Suurem või väiksem lugemistekst: Piibel, raamatud, päevik ja uuringu paneel |
| ⌘P | Ettelugemise esitus või paus ([Kuula](reading.md#listen)) |
| ? või ⌘? | Abi selle ekraani kohta, kus oled |

- **Tagasi ja Edasi** on üleval vasakul.
- **Külgriba** loetleb sinu järjehoidjad ja hiljutised peatükid. Eelvaate nägemiseks hoia kursorit selle kohal; × eemaldab selle. Hiljutine peatükk avaneb selles Piiblis, milles seda loeti.
- Hoia kursorit mis tahes juhtelemendi kohal, et näha, mida see teeb.
- Üleval paremal olev **?** avab abi ekraani kõrval, selle ekraani kohta käiva osa juures. Kirjuta, et otsida kõigist juhenditest. **Kuidas alustada** ja **Kõik teemad** avavad teised juhendid. Allosas olev **Küsi Two-edged Swordi kohta** küsib hoopis assistendilt. Esc sulgeb selle.
<!-- mac -->
- Menüüs **Help** on ka **Two-edged Sword Website**. Rakenduse menüüs olev **About Two-edged Sword** näitab versiooni.
<!-- /mac -->

## Keeled

- [Seadetes](app:settings#appearance) olev **Keel** vahetab liidese keele inglise ja viiekümne nelja muu keele vahel. Iga keel on loetletud tema enda kirjas: Español, 简体中文, العربية, עברית.
- Kõik need on täielikult tõlgitud, kuid enamikku pole veel keegi, kes seda keelt räägib, läbi lugenud, nii et mõni sõnastus võib olla veider või vale. Menüü märgib need sõnadega „veel kontrollimata“.
- Raamatute nimed külgribal, lugejas ja valijates on liidese keeles: jaapani keeles 創世記, vene keeles Бытие.
- Keele vahetamine vahetab ka vaikimisi tõlke selle keele enim kasutatud Piibli vastu, kui see sinu kogus on.
- العربية (araabia), עברית (heebrea) ja ܣܘܪܝܝܐ (süüria) loetakse paremalt vasakule: kogu paigutus peegeldub, kuid iga Piibel säilitab oma suuna.
- Peale vaikimisi Piibli ei muuda liidese keel midagi muud. Piiblid, kommentaarid ja sinu päevik jäävad oma keelde ning sinu kirjutatut ei tõlgita kunagi.
- Ka abijuhendid ja telefonirakendus on liidese keeles; telefonirakendus järgib telefoni enda keelt, kuni valid selle Seadetes mõne teise. Maci rakenduse menüü on praegu inglise keeles.

## Aita tõlget kontrollida

Kui räägid mõnda neist keeltest, saad aidata teistel rakendust selles keeles lugeda.

- Loe rakendus oma keeles läbi ja pane kirja kõik, mis on vale, ebaselge või ebaloomulik.
- Kontrolli ja muuda tõlget [tõlkelehel](https://translate.two-edged-sword.workers.dev) oma veebibrauseris. See näitab rakendust inglise keeles ja sinu keeles kõrvuti ning ütleb, mida teha.
- Sinu nimi läheb väljalaskemärkmetesse, kui ilmub uus versioon sinu muudatustega.
- Kui keegi on kogu keele läbi lugenud, kaob selle märge „veel kontrollimata“, soovi korral koos tema nimega.

## Seaded

Seadete jaotised järjekorras:

- **[Välimus](app:settings#appearance)**: teema, [keel](#languages), lugemise font ja suurus, Jeesuse sõnad punaselt, inglise sõna iga sõna all kreeka- ja heebreakeelsetes Piiblites, kas kopeeritud salmidel on numbrid, ning üks salm real või lõigud.
- **[Piiblid](app:settings#bibles)**: vaikimisi tõlge, kuni kolm lemmikut, [Võrdle](app:compare) veerud ja see, mitu moodulit loetakse.
- **[Esiletõstmised](app:settings#highlights)**: nimi igale kaheksale värvile, näiteks teema, mida sellega märgid („Tõotused“).
- **[Kuulamine](app:settings#listening)**: hääl, allalaaditavad looduslikud võrguühenduseta hääled, heebrea, kreeka ja ladina hääled, hääldused, kiirus ning ettelugemise ajal: iga sõna esiletõstmine, jätkamine järgmisse peatükki või päevikukirjesse, salminumbrite lugemine. Samuti pildid, mida laulu ajal näidatakse, iga pildi all salm ja Piibel, kust see pärineb.
- **[Päevik](app:settings#journal)**: kuhu kirjed salvestatakse, märkused salmide kõrval ja grammatikakontroll.
- **[Tehisintellekti assistent](app:settings#ai-assistant)**: millised tööriistad on paigaldatud, vaikimisi mudel, mida Küsi tohib lugeda ja saata, kas ta pakub järgmist küsimust, ning sinu vestlused ([Küsi](ask.md)).
- **[Vaikne aeg](app:settings#quiet-time)**: igapäevane meeldetuletus ja mida teha, kui jääd maha.
- **[Telefonid ja tahvelarvutid](app:settings#phones-and-tablets)**: telefoni sidumine ja seotud seadmed koos sellega, millal igaüks viimati sünkroonis ([Sünkroonimine telefoniga](#sync-with-your-phone)).
- Allosas: rakenduse versioon, selle litsents, **Veebisait** ja **Kontrolli uuendusi…**.

## Sünkroonimine telefoniga

Telefonirakendus iPhone'ile, iPadile ja Androidile hoiab need samad nagu selles arvutis:

- järjehoidjad ja esiletõstmised
- päevik: telefonis kirjutatud või muudetud kirjed salvestatakse siinsetesse päevikufailidesse
- palvenimekiri
- lugemiskavad, märgitud päevad ja Vaikse aja sammud
- lisatud mõtiskluste veebisaidid
- Hiljutised ja peatükk, mille juures oled igas raamatus

Tänased ülistuslaulud ja lõpusalm, mis siin valitakse, saadetakse telefoni, et neid seal mängida ja lugeda.

Telefoni või tahvelarvuti sidumiseks:

1. Klõpsa jaotises [Seaded › Telefonid ja tahvelarvutid](app:settings#phones-and-tablets) nuppu **Näita paariskoodi**.
2. Mine telefonirakenduses ☰ › Seaded › Sünkroonimine, puuduta **Sea oma arvutiga paari** ja sisesta kood.

- Kood töötab 2 minutit, niikaua kui Seaded on avatud. Kui see viis korda valesti sisestatakse, lakkab see töötamast: näita uut.
- Kuni ükski seade pole seotud ega koodi näidata, ei kuula see arvuti telefone üldse.
- Sünkroonimine on krüpteeritud, nii et keegi teine samas WiFi-võrgus ei saa seda lugeda.

Pärast seda sünkroonib see iseenesest alati, kui telefonirakendus on avatud samas WiFi-võrgus selle arvutiga ja Two-edged Sword siin töötab.

- Telefonis tehtud muudatus jõuab sinu teistesse telefonidesse selle arvuti kaudu.
- Kui sama asja muudeti kahes kohas, jääb peale hilisem muudatus. Kahes kohas muudetud päevikukirjet hoitakse kaks korda: selle arvuti oma ja telefoni oma koopiana pealkirjaga „(from iPhone)“.
- Sünkroonimine eemaldab midagi ainult siis, kui see rakenduses kustutati. Muus märkmerakenduses kustutatud päevikukirje tuleb tagasi.
- Enne kui sünkroonimine päeviku faile muudab, teeb see neist koopia.
- Kui päeviku kaust Seadetes muutub, salvestatakse telefonide kirjed uude kausta.

Jaotis Seaded › Telefonid ja tahvelarvutid näitab iga seadme viimast sünkroonimist: „Sünkroonitud 2 min tagasi · saadetud 3, vastu võetud 1“ või miks see ebaõnnestus. Kui midagi on valesti, ilmub külgribal **Seaded** juurde täpp. Merevaigukollane tähendab, et seadme viimane sünkroonimine ebaõnnestus või see pole üle nädala sünkrooninud; punane tähendab, et see vajab sind. Selle kohtspikker ütleb, milline seade; klõpsamine avab jaotise Telefonid ja tahvelarvutid.

## Litsents ja tänusõnad

Two-edged Sword on vaba tarkvara GNU üldise avaliku litsentsi (GPL) versiooni 3 või hilisema alusel.

- Võid seda kasutada, jagada ja muuta.
- Kõik, mida edasi annad, muudetuna või mitte, peab jääma vabaks sama litsentsi alusel, koos lähtekoodiga.
- Sellel pole mingit garantiid.
- Litsents on lähtekoodis failis `LICENSE` ja aadressil [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Piiblitel ja raamatutel on oma tingimused:

| Mis | Tingimused |
|---|---|
| Sisseehitatud moodulid | Enamasti avalik omand. Iga mooduli ⓘ raamatukogu ekraanil ütleb, kust see pärineb. Kaaned on joonistatud rakenduse jaoks Google Fontsi fontidega (SIL Open Font License). Avatud litsentsiga: OpenBible.info kohad, ristviited ja kaartidel olevad kohad (CC BY), STEPBible'i sõnasõnaline inglise tõlge (CC BY), GLAUxi Septuaginta sõnavormid moodulis LXX-Brenton+ (CC BY-SA), Ginsburgi heebrea Piibel (Apache 2.0 ja GPL 3), Miqra according to the Masorah heebreakeelsest Wikisource'ist (CC BY-SA). Ainult mitteäriliseks kasutuseks: Vulg-C+, mille märgendus pärineb PROIEL-i puudepangal treenitud mudelist (CC BY-NC-SA), ning Targum+ ja Ps-Jon+, mille inglise tekst pärineb osaliselt Jastrow' sõnaraamatu digiteeringust (CC BY-NC); jäta kõik kolm välja igast müüdavast versioonist |
| Lähtekoodi skriptidega koostatud moodulid | Nagu iga skript ütleb: enamik avalik omand või CC BY (STEPBible, Open Scriptures), mõned isiklikuks uurimiseks |
| e-Sword X-i moodulid | e-Swordi litsents: loetakse sealt, kus e-Sword neid hoiab, neid ei kopeerita kunagi |
| Looduslikud võrguühenduseta hääled | Kokoro: Apache 2.0 (selle eSpeak NG andmed GPL 3). Heebrea (BlueTTS): MIT, selle helidekooder BigScience OpenRAIL-M, vokaalimärgid RenikudPlusilt (Apache 2.0), hääled LibriTTS-R-ist (CC BY 4.0). Kreeka (Pocket): CC BY 4.0, Kyutai Pocket TTS-ist, hääled Mozilla Common Voice'ist (CC0). Neid ei tohi kasutada päris inimese jäljendamiseks ega selleks, et nende öeldut päris salvestisena esitada |

Rakenduse fondid on SIL Open Font License'i all.

Täname Rick Meyersit e-Swordi eest ([Tänu e-Swordile](library.md#thanks-to-e-sword)).

Täname Tony Liud ([feitonyliu](https://github.com/feitonyliu)) rakenduse tõlgete eest 55 keelde ja selle looduslike võrguühenduseta häälte eest kümnes keeles.
