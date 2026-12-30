<!-- source: features.md 7fce9297767f -->

# Funkcje

Aplikacja do studium Biblii dla systemów macOS i Windows, do czytania Biblii, komentarzy, słowników i książek obok własnych notatek. Ma w zestawie ich bibliotekę, więc działa bez instalowania czegokolwiek innego: wymienia je [przewodnik po Bibliotece](library.md#built-in-modules). Czyta też moduły w formatach e-Sword X: te, które dodasz sam, a na Macu bibliotekę e-Sword X, jeśli ją masz. Nigdy ich nie zmienia: Twój dziennik, podświetlenia i plany są przechowywane osobno.

<!-- github -->
**Spis treści:** [Pierwsze uruchomienie](#first-run) · [Aktualizacje](#updates) · [W systemie Windows](#on-windows) · [Poruszanie się](#getting-around) · [Języki](#languages) · [Pomóż sprawdzić tłumaczenie](#help-check-a-translation) · [Ustawienia](#settings) · [Synchronizacja z telefonem](#sync-with-your-phone) · [Licencja i podziękowania](#licence-and-credits)
<!-- /github -->

| Strona | Co zawiera |
|---|---|
| [Pierwsze kroki](getting-started.md) | Przewodniki krok po kroku po wszystkim, co robi aplikacja |
| [Samouczki](https://two-edged-sword.davies.co.za/tutorials/) | Na stronie internetowej: pięć samouczków, każdy to jedno prawdziwe zadanie z obrazkiem do każdego kroku |
| [Czytanie](reading.md) | Czytanie z panelem studium, książki i rozważania, Słuchaj, pieśni do rozdziału |
| [Studium](study.md) | Porównywanie przekładów, Szukaj, Studium słowa |
| [Przekłady i rękopisy](manuscripts.md) | Różnice względem KJV, grecki i hebrajski, Historia KJV, targumy i Talmud |
| [Dziennik](journal.md) | Wpisy powiązane z wersetami, synchronizowane z aplikacjami do notatek w Markdown, np. [Brainstead](https://brainstead.davies.co.za/), i drukowane jako PDF |
| [Cichy czas](quiet-time.md) | Plany czytania, muzyka uwielbienia, przypomnienie, pasek menu |
| [Modlitwa](prayer.md) | Twoja lista modlitewna: kategorie, intencje, wysłuchane modlitwy, modlitwa po kolei |
| [Zapytaj](ask.md) | Asystent AI i to, co wysyła |
| [Biblioteka](library.md) | Twoje moduły, dodawanie i budowanie kolejnych |

## Pierwsze uruchomienie

<!-- mac -->
Aplikacja jest notaryzowana przez Apple, więc otwiera się jak każda inna aplikacja na Maca.

Potem macOS pyta raz o każdą rzecz, z której korzysta aplikacja:

| Pytanie | Kiedy | Po co |
|---|---|---|
| Dostęp do danych innych aplikacji | Pierwsze uruchomienie, jeśli zainstalowany jest e-Sword X | Odczyt biblioteki e-Sword X |
| Folder Dokumenty | Pierwszy zapis w dzienniku | Dziennik, w Dokumenty › Two-edged Sword |
| Powiadomienia | Włączenie codziennego przypomnienia | [Przypomnienie](quiet-time.md#daily-reminder) |
| Sterowanie Muzyką | Pierwsza pieśń uwielbienia | [Muzyka uwielbienia](quiet-time.md#worship-music) |

Jeśli przez pomyłkę czegoś odmówisz, możesz na to zezwolić w Ustawienia systemowe › Prywatność i ochrona.
<!-- /mac -->

<!-- windows -->
Aplikacja nie jest podpisana cyfrowo. Jeśli przy uruchamianiu instalatora Windows powie, że ochronił Twój komputer, kliknij **Więcej informacji**, a potem **Uruchom mimo to**. Instaluje się tylko dla Twojego konta, nie wymaga hasła administratora i nie prosi o żadne inne uprawnienia.
<!-- /windows -->

## Aktualizacje

- Aplikacja sprawdza, czy jest nowa wersja, raz dziennie oraz krótko po uruchomieniu.
- Gdy jest, przy następnym wysunięciu okna na wierzch mówi, co nowego, i proponuje **Zainstaluj i uruchom ponownie**, **Później** (pyta znowu następnego dnia) lub **Pomiń tę wersję**. Esc oznacza Później.
- Instalacja pokazuje postęp pobierania, zapisuje Twoją pracę i uruchamia aplikację ponownie.
- **Sprawdź aktualizacje…** sprawdza od razu. Jest na dole Ustawień oraz w <!-- mac -->menu aplikacji<!-- /mac --><!-- github --> na Macu lub w <!-- /github --><!-- windows -->menu w zasobniku systemowym<!-- /windows --><!-- github --> w systemie Windows<!-- /github -->.<!-- windows --> Aktualizacja instaluje się z oknem postępu i ponownie otwiera aplikację.<!-- /windows -->
- Aktualizacja czeka, gdy Zapytaj odpowiada lub gdy budowany jest indeks wyszukiwania.

<!-- windows -->
## W systemie Windows

W systemie Windows działa tak samo, z wyjątkiem:

| | W systemie Windows |
|---|---|
| Skróty | Ctrl zamiast ⌘, tak jak pokazują je menu i pomoc |
| e-Sword | Modułów e-Sword dla Windows nie da się odczytać: ich tekst jest zaszyfrowany. Moduły w formatach e-Sword X działają, w Twoim folderze modułów ([Dodawanie modułów](library.md#adding-modules)) |
| Twoje dane | W `%APPDATA%\Two-edged Sword`. Odinstalowanie z zaznaczonym **Delete the application data** je usuwa; Twój dziennik w Dokumentach zostaje |
| Głosy | Własne głosy systemu Windows: dodaj więcej, w tym hebrajskie i greckie, jak opisuje [Lepsze głosy](reading.md#better-voices) |
| Pisownia | Własny moduł sprawdzania pisowni systemu Windows. Gramatykę sprawdza Harper, tak jak na Macu |
| Pieśni uwielbienia | Pliki muzyczne w Twoim folderze Muzyka, odtwarzane przez aplikację ([Muzyka uwielbienia](quiet-time.md#worship-music)) |
| Okno | Bez paska tytułu: minimalizacja, maksymalizacja i zamykanie są w prawym górnym rogu. Przeciągnij pustą część górnego paska, aby przesunąć okno, i kliknij ją dwukrotnie, aby je zmaksymalizować. Najedź na przycisk maksymalizacji, aby zobaczyć układy przyciągania Windows 11 |
| Ikona paska menu | W zasobniku systemowym, przy zegarze, z poleceniami Pomoc i Sprawdź aktualizacje… |
| Zapytaj | Każde narzędzie AI instaluje się na Twoim koncie Windows ([Zapytaj](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Poruszanie się

| Klawisze | Co robią |
|---|---|
| od ⌘1 do ⌘9 | Przełączanie ekranów |
| ⌘K | Przejście do odnośnika, słowa, numeru Strong's lub polecenia |
| ⌘[ i ⌘] | Wstecz i dalej, tam, gdzie byłeś |
| ⌘, | Ustawienia |
| ⌘+ i ⌘− | Większy lub mniejszy tekst do czytania: Biblia, książki, dziennik i panel studium |
| ⌘P | Odtwarzanie lub pauza czytania na głos ([Słuchaj](reading.md#listen)) |
| ? lub ⌘? | Pomoc do bieżącego ekranu |

- **Wstecz i dalej** są w lewym górnym rogu.
- **Pasek boczny** wymienia Twoje zakładki i ostatnio czytane rozdziały. Najedź na jeden, aby zobaczyć podgląd; × go usuwa. Ostatni rozdział otwiera się w Biblii, w której był czytany.
- Najedź na dowolny element sterujący, aby zobaczyć, co robi.
- **?** w prawym górnym rogu otwiera pomoc obok ekranu, w części dotyczącej tego ekranu. Pisz, aby przeszukać wszystkie przewodniki. **Pierwsze kroki** i **Wszystkie tematy** otwierają pozostałe przewodniki. **Zapytaj o Two-edged Sword** na dole zamiast tego pyta asystenta. Esc ją zamyka.
<!-- mac -->
- Menu **Help** ma też **Two-edged Sword Website**. **About Two-edged Sword** w menu aplikacji pokazuje wersję.
<!-- /mac -->

## Języki

- **Język** w [Ustawieniach](app:settings#appearance) przełącza interfejs między angielskim a pięćdziesięcioma czterema innymi językami. Każdy jest wymieniony we własnym piśmie: Español, 简体中文, العربية, עברית.
- Wszystkie są w pełni przetłumaczone, ale większości nie przeczytał jeszcze w całości ktoś, kto mówi w danym języku, więc niektóre sformułowania mogą być dziwne lub błędne. Menu oznacza je jako „jeszcze niesprawdzone”.
- Nazwy ksiąg na pasku bocznym, w czytniku i w oknach wyboru są pokazywane w języku interfejsu: 創世記 po japońsku, Бытие po rosyjsku.
- Zmiana języka przełącza też domyślny przekład na najpopularniejszą Biblię w tym języku, jeśli masz ją w bibliotece.
- العربية (arabski), עברית (hebrajski) i ܣܘܪܝܝܐ (syryjski) czyta się od prawej do lewej: cały układ jest odwracany, a każda Biblia zachowuje własny kierunek.
- Poza domyślną Biblią język interfejsu niczego więcej nie zmienia. Biblie, komentarze i Twój dziennik pozostają w swoich językach, a to, co piszesz, nigdy nie jest tłumaczone.
- Przewodniki pomocy i aplikacja na telefon także są pokazywane w języku interfejsu; aplikacja na telefon używa języka telefonu, dopóki nie wybierzesz innego w jej Ustawieniach. Menu aplikacji na Macu jest na razie po angielsku.

## Pomóż sprawdzić tłumaczenie

Jeśli mówisz w jednym z tych języków, możesz pomóc innym korzystać z aplikacji w tym języku.

- Przejrzyj aplikację w swoim języku i zanotuj wszystko, co jest błędne, niejasne lub nienaturalne.
- Sprawdź i zmień tłumaczenie na [stronie tłumaczeń](https://translate.two-edged-sword.workers.dev) w przeglądarce. Pokazuje ona aplikację po angielsku i w twoim języku obok siebie i podpowiada, co zrobić.
- Twoje imię i nazwisko trafi do informacji o wydaniu, gdy ukaże się nowa wersja z twoimi zmianami.
- Gdy ktoś przeczyta cały język, znika oznaczenie „jeszcze niesprawdzone”, a jeśli chce, pojawia się jego imię i nazwisko.

## Ustawienia

Sekcje Ustawień, po kolei:

- **[Wygląd](app:settings#appearance)**: motyw, [język](#languages), czcionka i rozmiar tekstu, słowa Jezusa na czerwono, angielski pod każdym słowem w Bibliach greckich i hebrajskich, czy kopiowane wersety zawierają numery, oraz jeden werset w wierszu lub akapity.
- **[Biblie](app:settings#bibles)**: domyślny przekład, do trzech ulubionych, kolumny widoku [Porównaj](app:compare) i ile modułów jest czytanych.
- **[Podświetlenia](app:settings#highlights)**: nazwa dla każdego z ośmiu kolorów, np. motyw, który nim oznaczasz („Obietnice”).
- **[Słuchanie](app:settings#listening)**: głos, naturalne głosy offline do pobrania, głosy hebrajskie, greckie i łacińskie, wymowa, szybkość oraz to, co dzieje się podczas czytania na głos: podświetlanie każdego słowa, przechodzenie do następnego rozdziału lub wpisu w dzienniku, czytanie numerów wersetów. Także obrazy pokazywane podczas odtwarzania pieśni, z wersetem pod każdym i Biblią, z której pochodzi.
- **[Dziennik](app:settings#journal)**: gdzie zapisywane są wpisy, notatki obok wersetów i sprawdzanie gramatyki.
- **[Asystent AI](app:settings#ai-assistant)**: które narzędzia są zainstalowane, domyślny model, co Zapytaj może czytać i wysyłać, czy podpowiada kolejne pytanie, oraz Twoje rozmowy ([Zapytaj](ask.md)).
- **[Cichy czas](app:settings#quiet-time)**: codzienne przypomnienie i co robić, gdy masz zaległości.
- **[Telefony i tablety](app:settings#phones-and-tablets)**: parowanie telefonu i sparowane urządzenia, z czasem ostatniej synchronizacji każdego z nich ([Synchronizacja z telefonem](#sync-with-your-phone)).
- Na dole: wersja aplikacji, jej licencja, **Strona internetowa** i **Sprawdź aktualizacje…**.

## Synchronizacja z telefonem

Aplikacja na telefon, dla iPhone'a, iPada i Androida, utrzymuje te rzeczy takie same jak na tym komputerze:

- zakładki i podświetlenia
- dziennik: wpisy napisane lub zmienione na telefonie są zapisywane w Twoich plikach dziennika tutaj
- listę modlitewną
- plany czytania, odhaczone dni i kroki cichego czasu
- dodane przez Ciebie strony z rozważaniami
- listę Ostatnie i rozdział, na którym jesteś w każdej książce

Dzisiejsze pieśni uwielbienia i werset kończący, wybrane tutaj, są wysyłane na telefon do odtworzenia i przeczytania.

Aby sparować telefon lub tablet:

1. W [Ustawienia › Telefony i tablety](app:settings#phones-and-tablets) kliknij **Pokaż kod parowania**.
2. W aplikacji na telefon przejdź do ☰ › Ustawienia › Synchronizacja, stuknij **Sparuj z komputerem** i wpisz kod.

- Kod działa przez 2 minuty, dopóki Ustawienia są otwarte. Po pięciu błędnych próbach przestaje działać: pokaż nowy.
- Dopóki żadne urządzenie nie jest sparowane ani nie jest wyświetlany kod, ten komputer w ogóle nie nasłuchuje telefonów.
- Synchronizacja jest szyfrowana, więc nikt inny w sieci Wi-Fi nie może jej odczytać.

Potem synchronizacja odbywa się sama, gdy aplikacja na telefon jest otwarta w tej samej sieci Wi-Fi co ten komputer, a Two-edged Sword działa tutaj.

- Zmiana wprowadzona na jednym telefonie dociera do Twoich pozostałych telefonów przez ten komputer.
- Jeśli to samo zostało zmienione w dwóch miejscach, wygrywa późniejsza zmiana. Wpis w dzienniku zmieniony w dwóch miejscach jest zachowywany dwa razy: wersja z tego komputera i wersja z telefonu jako kopia zatytułowana „(from iPhone)”.
- Synchronizacja usuwa coś tylko wtedy, gdy zostało usunięte w aplikacji. Wpis w dzienniku usunięty w innej aplikacji do notatek wraca.
- Zanim synchronizacja zmieni pliki dziennika, zachowuje ich kopię.
- Jeśli folder dziennika zmieni się w Ustawieniach, wpisy z telefonów są zapisywane w nowym folderze.

Ustawienia › Telefony i tablety pokazują ostatnią synchronizację każdego urządzenia: „Zsynchronizowano 2 min temu · wysłano 3, odebrano 1” albo powód niepowodzenia. Gdy coś jest nie tak, na pozycji **Ustawienia** na pasku bocznym pojawia się kropka. Bursztynowa oznacza, że ostatnia synchronizacja urządzenia się nie udała lub że nie synchronizowało się ono od ponad tygodnia; czerwona oznacza, że potrzebna jest Twoja interwencja. Podpowiedź mówi, które to urządzenie; kliknięcie otwiera Telefony i tablety.

## Licencja i podziękowania

Two-edged Sword jest wolnym oprogramowaniem na licencji GNU General Public License w wersji 3 lub nowszej.

- Możesz go używać, udostępniać i zmieniać.
- Wszystko, co przekazujesz dalej, zmienione lub nie, musi pozostać wolne na tej samej licencji, wraz z kodem źródłowym.
- Jest dostarczany bez żadnej gwarancji.
- Licencja jest w pliku `LICENSE` w kodzie źródłowym oraz na [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Biblie i książki zachowują własne warunki:

| Co | Warunki |
|---|---|
| Moduły wbudowane | W większości domena publiczna. ⓘ każdego modułu na ekranie Biblioteka mówi, skąd pochodzi. Okładki narysowano dla aplikacji, czcionkami z Google Fonts (SIL Open Font License). Na otwartej licencji: miejsca, odsyłacze i miejsca na mapach z OpenBible.info (CC BY), angielski tekst słowo po słowie ze STEPBible (CC BY), formy wyrazów Septuaginty z GLAUx w LXX-Brenton+ (CC BY-SA), Hebrajska Biblia Ginsburga (Apache 2.0 i GPL 3), Miqra według Masory z hebrajskich Wikiźródeł (CC BY-SA). Tylko do użytku niekomercyjnego: Vulg-C+, którego oznaczenia pochodzą z modelu wytrenowanego na banku drzew PROIEL (CC BY-NC-SA), oraz Targum+ i Ps-Jon+, których tekst angielski pochodzi częściowo z digitalizacji słownika Jastrowa (CC BY-NC); nie umieszczaj żadnego z tych trzech w wersji sprzedawanej |
| Moduły budowane skryptami z kodu źródłowego | Zgodnie z opisem każdego skryptu: większość w domenie publicznej lub na CC BY (STEPBible, Open Scriptures), kilka do osobistego studium |
| Moduły e-Sword X | Licencja e-Sword: czytane tam, gdzie przechowuje je e-Sword, nigdy nie kopiowane |
| Naturalne głosy offline | Kokoro: Apache 2.0 (jego dane eSpeak NG: GPL 3). Hebrew (BlueTTS): MIT, dekoder dźwięku BigScience OpenRAIL-M, wokalizacja przez RenikudPlus (Apache 2.0), głosy z LibriTTS-R (CC BY 4.0). Greek (Pocket): CC BY 4.0, z Pocket TTS firmy Kyutai, głosy z Mozilla Common Voice (CC0). Nie wolno ich używać do podszywania się pod prawdziwą osobę ani do przedstawiania tego, co mówią, jako prawdziwego nagrania |

Czcionki aplikacji są na licencji SIL Open Font License.

Dziękujemy Rickowi Meyersowi za e-Sword ([Podziękowania dla e-Sword](library.md#thanks-to-e-sword)).

Dziękujemy Tony'emu Liu ([feitonyliu](https://github.com/feitonyliu)) za przetłumaczenie aplikacji na 55 języków i za jej naturalne głosy offline w dziesięciu językach.
