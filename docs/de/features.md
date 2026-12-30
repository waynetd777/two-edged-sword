<!-- source: features.md 7fce9297767f -->

# Funktionen

Eine Bibelstudien-App für macOS und Windows, zum Lesen von Bibeln, Kommentaren, Wörterbüchern und Büchern neben Ihren eigenen Notizen. Sie bringt eine eigene Bibliothek davon mit und funktioniert daher ohne weitere Installation: Die [Anleitung zur Bibliothek](library.md#built-in-modules) listet sie auf. Außerdem liest sie Module in den Formaten von e-Sword X: solche, die Sie selbst hinzufügen, und auf dem Mac die Bibliothek von e-Sword X, falls Sie sie haben. Sie verändert diese nie: Ihr Tagebuch, Ihre Markierungen und Pläne werden getrennt gespeichert.

<!-- github -->
**Inhalt:** [Erster Start](#first-run) · [Updates](#updates) · [Unter Windows](#on-windows) · [Sich zurechtfinden](#getting-around) · [Sprachen](#languages) · [Bei einer Übersetzung helfen](#help-check-a-translation) · [Einstellungen](#settings) · [Mit dem Handy synchronisieren](#sync-with-your-phone) · [Lizenz und Danksagung](#licence-and-credits)
<!-- /github -->

| Seite | Inhalt |
|---|---|
| [Erste Schritte](getting-started.md) | Schritt-für-Schritt-Rundgänge durch alles, was die App kann |
| [Tutorials](https://two-edged-sword.davies.co.za/tutorials/) | Auf der Website: fünf Tutorials, jedes eine echte Aufgabe mit einem Bild zu jedem Schritt |
| [Lesen](reading.md) | Lesen mit dem Studienbereich, Bücher und Andachten, Anhören, Lieder zum Kapitel |
| [Studium](study.md) | Übersetzungen vergleichen, Suche, Wortstudium |
| [Übersetzungen und Handschriften](manuscripts.md) | Unterschiede zur KJV, Griechisch und Hebräisch, Geschichte der KJV, die Targume und der Talmud |
| [Tagebuch](journal.md) | Einträge, mit Versen verknüpft, abgeglichen mit Markdown-Notiz-Apps wie [Brainstead](https://brainstead.davies.co.za/) und als PDF gedruckt |
| [Stille Zeit](quiet-time.md) | Lesepläne, Anbetungsmusik, die Erinnerung, die Menüleiste |
| [Gebet](prayer.md) | Ihre Gebetsliste: Kategorien, Anliegen, erhörte Gebete, Durchbeten |
| [Fragen](ask.md) | Der AI-Assistent und was er sendet |
| [Bibliothek](library.md) | Ihre Module, weitere hinzufügen und erstellen |

## Erster Start

<!-- mac -->
Die App ist von Apple notarisiert und öffnet sich deshalb wie jede andere Mac-App.

Danach fragt macOS einmal für jede Sache, die die App nutzt:

| Abfrage | Wann | Wofür |
|---|---|---|
| Zugriff auf Daten anderer Apps | Erster Start, wenn e-Sword X installiert ist | Lesen der Bibliothek von e-Sword X |
| Ordner „Dokumente“ | Erstes Speichern im Tagebuch | Das Tagebuch, in Dokumente › Two-edged Sword |
| Mitteilungen | Einschalten der täglichen Erinnerung | Die [Erinnerung](quiet-time.md#daily-reminder) |
| Musik steuern | Erstes Anbetungslied | [Anbetungsmusik](quiet-time.md#worship-music) |

Was Sie versehentlich abgelehnt haben, können Sie unter Systemeinstellungen › Datenschutz & Sicherheit erlauben.
<!-- /mac -->

<!-- windows -->
Die App ist nicht codesigniert. Wenn Windows beim Ausführen des Installationsprogramms meldet, dass es Ihren PC geschützt hat, klicken Sie auf **Weitere Informationen** und dann auf **Trotzdem ausführen**. Sie wird nur für Ihr Benutzerkonto installiert, braucht kein Administratorkennwort und fragt nach keinen weiteren Berechtigungen.
<!-- /windows -->

## Updates

- Die App sucht einmal am Tag nach einer neuen Version, und kurz nachdem sie geöffnet wurde.
- Gibt es eine, zeigt sie die Neuerungen, sobald ihr Fenster das nächste Mal im Vordergrund ist, und bietet **Installieren und neu starten**, **Später** (am nächsten Tag wird erneut gefragt) oder **Diese Version überspringen** an. Esc bedeutet Später.
- Beim Installieren wird der Fortschritt des Downloads angezeigt, Ihre Arbeit gespeichert und die App neu gestartet.
- **Nach Updates suchen…** sucht sofort. Sie finden es unten in den Einstellungen und im <!-- mac -->App-Menü (dort englisch: **Check for Updates…**)<!-- /mac --><!-- github --> auf dem Mac bzw. im <!-- /github --><!-- windows -->Menü im Benachrichtigungsbereich<!-- /windows --><!-- github --> unter Windows<!-- /github -->.<!-- windows --> Ein Update wird mit einem Fortschrittsfenster installiert und öffnet die App danach wieder.<!-- /windows -->
- Ein Update wartet, solange Fragen gerade antwortet oder der Suchindex erstellt wird.

<!-- windows -->
## Unter Windows

Unter Windows funktioniert alles gleich, mit diesen Ausnahmen:

| | Unter Windows |
|---|---|
| Tastenkürzel | Strg statt ⌘, so wie Menüs und Hilfe sie anzeigen |
| e-Sword | Die Module von e-Sword für Windows können nicht gelesen werden: Ihr Text ist verschlüsselt. Module in den Formaten von e-Sword X funktionieren, in Ihrem Module-Ordner ([Module hinzufügen](library.md#adding-modules)) |
| Ihre Daten | In `%APPDATA%\Two-edged Sword`. Eine Deinstallation mit angehakter Option **Anwendungsdaten löschen** entfernt sie; Ihr Tagebuch in „Dokumente“ bleibt erhalten |
| Stimmen | Die von Windows: Fügen Sie weitere hinzu, auch Hebräisch und Griechisch, wie unter [Bessere Stimmen](reading.md#better-voices) beschrieben |
| Rechtschreibung | Die Rechtschreibprüfung von Windows. Die Grammatik prüft Harper, wie auf dem Mac |
| Anbetungslieder | Die Musikdateien in Ihrem Ordner „Musik“, von der App abgespielt ([Anbetungsmusik](quiet-time.md#worship-music)) |
| Das Fenster | Keine Titelleiste: Minimieren, Maximieren und Schließen sind oben rechts. Ziehen Sie den leeren Teil der oberen Leiste, um das Fenster zu verschieben, und doppelklicken Sie darauf, um es zu maximieren. Fahren Sie mit der Maus über Maximieren, um die Andocklayouts von Windows 11 zu sehen |
| Das Menüleistensymbol | Im Benachrichtigungsbereich neben der Uhr, mit Hilfe und Nach Updates suchen… |
| Fragen | Jedes AI-Werkzeug wird in Ihrem Windows-Benutzerkonto installiert ([Fragen](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Sich zurechtfinden

| Tasten | Wirkung |
|---|---|
| ⌘1 bis ⌘9 | Bildschirm wechseln |
| ⌘K | Zu einer Stelle, einem Wort, einer Strong's-Nummer oder einem Befehl gehen |
| ⌘[ und ⌘] | Zurück und vor, dorthin, wo Sie waren |
| ⌘, | Einstellungen |
| ⌘+ und ⌘− | Lesetext größer oder kleiner: die Bibel, Bücher, das Tagebuch und der Studienbereich |
| ⌘P | Vorlesen starten oder pausieren ([Anhören](reading.md#listen)) |
| ? oder ⌘? | Hilfe zum aktuellen Bildschirm |

- **Zurück** und **Vor** sind oben links.
- Die **Seitenleiste** listet Ihre Lesezeichen und zuletzt gelesenen Kapitel. Fahren Sie mit der Maus über einen Eintrag für eine Vorschau; × entfernt ihn. Ein zuletzt gelesenes Kapitel öffnet sich in der Bibel, in der es gelesen wurde.
- Fahren Sie mit der Maus über ein Bedienelement, um zu sehen, was es tut.
- Das **?** oben rechts öffnet die Hilfe neben dem Bildschirm, an der Stelle für diesen Bildschirm. Tippen Sie, um alle Anleitungen zu durchsuchen. **Erste Schritte** und **Alle Themen** öffnen die anderen Anleitungen. **Fragen zu Two-edged Sword** ganz unten fragt stattdessen den Assistenten. Esc schließt die Hilfe.
<!-- mac -->
- Das Menü **Help** (die Menüs von macOS sind englisch) enthält außerdem **Two-edged Sword Website**. **About Two-edged Sword** im App-Menü zeigt die Version.
<!-- /mac -->

## Sprachen

- **Sprache** in den [Einstellungen](app:settings#appearance) stellt die Oberfläche auf Englisch oder eine von vierundfünfzig weiteren Sprachen um. Jede ist in ihrer eigenen Schrift aufgeführt: Español, 简体中文, العربية, עברית.
- Alle sind vollständig übersetzt, aber die meisten wurden noch nicht von jemandem durchgesehen, der die Sprache spricht; manche Formulierungen können daher seltsam oder falsch sein. Das Menü kennzeichnet diese mit „noch nicht geprüft“.
- Die Namen der biblischen Bücher in der Seitenleiste, im Lesebereich und in den Auswahllisten erscheinen in der Sprache der Oberfläche: 創世記 auf Japanisch, Бытие auf Russisch.
- Ein Sprachwechsel stellt auch die Standardübersetzung auf die meistgenutzte Bibel dieser Sprache um, wenn Ihre Bibliothek eine hat.
- العربية (Arabisch), עברית (Hebräisch) und ܣܘܪܝܝܐ (Syrisch) werden von rechts nach links gelesen: Das ganze Layout wird gespiegelt, während jede Bibel ihre eigene Richtung behält.
- Außer der Standardbibel ändert die Sprache der Oberfläche nichts. Bibeln, Kommentare und Ihr Tagebuch bleiben in ihren eigenen Sprachen, und was Sie schreiben, wird nie übersetzt.
- Auch die Hilfe und die Handy-App erscheinen in der Sprache der Oberfläche; die Handy-App folgt der Sprache des Telefons, bis Sie in ihren Einstellungen eine andere wählen. Das App-Menü auf dem Mac ist vorerst englisch.

## Bei einer Übersetzung helfen

Wenn Sie eine der Sprachen sprechen, können Sie anderen helfen, die App darin zu lesen.

- Gehen Sie die App in Ihrer Sprache durch und notieren Sie alles, was falsch, unklar oder unnatürlich ist.
- Prüfe und ändere die Übersetzung auf der [Übersetzungsseite](https://translate.two-edged-sword.workers.dev) in deinem Webbrowser. Sie zeigt die App auf Englisch und in deiner Sprache nebeneinander und sagt dir, was zu tun ist.
- Dein Name steht in den Versionshinweisen, wenn eine neue Version mit deinen Änderungen erscheint.
- Sobald jemand eine Sprache vollständig durchgesehen hat, entfällt ihre Kennzeichnung „noch nicht geprüft“, auf Wunsch mit dem Namen der Person.

## Einstellungen

Die Abschnitte der Einstellungen, der Reihe nach:

- **[Darstellung](app:settings#appearance)**: Thema, [Sprache](#languages), Leseschrift und -größe, Jesusworte in Rot, Englisch unter jedem Wort in den griechischen und hebräischen Bibeln, ob kopierte Verse ihre Nummern enthalten, und ein Vers pro Zeile oder Absätze.
- **[Bibeln](app:settings#bibles)**: die Standardübersetzung, bis zu drei Favoriten, die Spalten von [Vergleich](app:compare) und wie viele Module gelesen werden.
- **[Markierungen](app:settings#highlights)**: ein Name für jede der acht Farben, etwa das Thema, das Sie damit markieren („Verheißungen“).
- **[Hören](app:settings#listening)**: die Stimme, die natürlichen Offline-Stimmen zum Herunterladen, die Stimmen für Hebräisch, Griechisch und Latein, Aussprachen, Tempo und beim Vorlesen: jedes Wort hervorheben, im nächsten Kapitel oder Tagebucheintrag weiterlesen, Versnummern vorlesen. Außerdem die Bilder, die gezeigt werden, während ein Lied läuft, jeweils mit einem Vers darunter und der Bibel, aus der er stammt.
- **[Tagebuch](app:settings#journal)**: wo Einträge gespeichert werden, Notizen neben Versen und Grammatikprüfung.
- **[AI-Assistent](app:settings#ai-assistant)**: welche Werkzeuge installiert sind, das Standardmodell, was Fragen lesen und senden darf, ob eine nächste Frage vorgeschlagen wird, und Ihre Chats ([Fragen](ask.md)).
- **[Stille Zeit](app:settings#quiet-time)**: die tägliche Erinnerung und was geschehen soll, wenn Sie in Rückstand geraten.
- **[Handys und Tablets](app:settings#phones-and-tablets)**: ein Handy koppeln und die gekoppelten Geräte, jeweils mit der letzten Synchronisierung ([Mit dem Handy synchronisieren](#sync-with-your-phone)).
- Ganz unten: die Version der App, ihre Lizenz, **Website** und **Nach Updates suchen…**.

## Mit dem Handy synchronisieren

Die Handy-App für iPhone, iPad und Android hält Folgendes auf demselben Stand wie auf diesem Computer:

- Lesezeichen und Markierungen
- das Tagebuch: Einträge, die auf einem Handy geschrieben oder geändert wurden, werden hier in Ihren Tagebuchdateien gespeichert
- die Gebetsliste
- Lesepläne, die abgehakten Tage und die Schritte der Stillen Zeit
- die Andachts-Websites, die Sie hinzugefügt haben
- Letzte und das Kapitel, bei dem Sie in jedem Buch sind

Die heutigen Anbetungslieder und der Schlussvers, hier ausgewählt, werden zum Abspielen und Lesen an das Handy gesendet.

So koppeln Sie ein Handy oder Tablet:

1. Klicken Sie unter [Einstellungen › Handys und Tablets](app:settings#phones-and-tablets) auf **Kopplungscode anzeigen**.
2. Gehen Sie in der Handy-App zu ☰ › Einstellungen › Sync, tippen Sie auf **Mit Ihrem Computer koppeln** und geben Sie den Code ein.

- Der Code gilt 2 Minuten lang, solange die Einstellungen geöffnet sind. Wird er fünfmal falsch eingegeben, funktioniert er nicht mehr: Lassen Sie einen neuen anzeigen.
- Solange kein Gerät gekoppelt ist und kein Code angezeigt wird, horcht dieser Computer gar nicht auf Handys.
- Die Synchronisierung ist verschlüsselt, sodass niemand sonst im WLAN sie lesen kann.

Danach synchronisiert es sich von selbst, sobald die Handy-App im selben WLAN wie dieser Computer geöffnet ist und Two-edged Sword hier läuft.

- Eine Änderung auf einem Handy erreicht Ihre anderen Handys über diesen Computer.
- Wurde dasselbe an zwei Stellen geändert, gilt die spätere Änderung. Ein Tagebucheintrag, der an zwei Stellen geändert wurde, wird zweimal behalten: der dieses Computers und der des Handys als Kopie mit dem Titel „(from iPhone)“.
- Die Synchronisierung entfernt etwas nur, wenn es in der App gelöscht wurde. Ein Tagebucheintrag, der in einer anderen Notiz-App gelöscht wurde, kommt zurück.
- Bevor eine Synchronisierung die Dateien des Tagebuchs ändert, behält sie eine Kopie davon.
- Wenn sich der Ordner des Tagebuchs in den Einstellungen ändert, werden die Einträge der Handys im neuen Ordner gespeichert.

Einstellungen › Handys und Tablets zeigt für jedes Gerät die letzte Synchronisierung: „Synchronisiert vor 2 Min. · 3 gesendet, 1 empfangen“ oder warum sie fehlgeschlagen ist. Wenn etwas nicht stimmt, erscheint in der Seitenleiste ein Punkt an **Einstellungen**. Gelb bedeutet, dass die letzte Synchronisierung eines Geräts fehlgeschlagen ist oder es seit über einer Woche nicht synchronisiert hat; Rot bedeutet, dass es Sie braucht. Sein Tooltip nennt das Gerät; ein Klick darauf öffnet Handys und Tablets.

## Lizenz und Danksagung

Two-edged Sword ist freie Software unter der GNU General Public License, Version 3 oder später.

- Sie dürfen sie benutzen, weitergeben und verändern.
- Alles, was Sie weitergeben, ob verändert oder nicht, muss unter derselben Lizenz frei bleiben, mit seinem Quellcode.
- Sie wird ohne jede Gewährleistung bereitgestellt.
- Die Lizenz steht in `LICENSE` im Quellcode und auf [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Die Bibeln und Bücher behalten ihre eigenen Bedingungen:

| Was | Bedingungen |
|---|---|
| Die integrierten Module | Die meisten gemeinfrei. Das ⓘ jedes Moduls auf dem Bildschirm Bibliothek nennt seine Herkunft. Die Cover sind für die App gestaltet, in Schriften von Google Fonts (SIL Open Font License). Offen lizenziert: die Orte, Parallelstellen und die Orte auf den Karten von OpenBible.info (CC BY), das Wort-für-Wort-Englisch von STEPBible (CC BY), die Wortformen der Septuaginta von GLAUx in LXX-Brenton+ (CC BY-SA), Ginsburgs hebräische Bibel (Apache 2.0 und GPL 3), Miqra nach der Masora aus dem hebräischen Wikisource (CC BY-SA). Nur nichtkommerziell: Vulg-C+, dessen Annotation von einem auf der PROIEL-Baumbank trainierten Modell stammt (CC BY-NC-SA), sowie Targum+ und Ps-Jon+, deren Englisch teilweise aus einer Digitalisierung von Jastrows Wörterbuch stammt (CC BY-NC); lassen Sie alle drei in jedem verkauften Build weg |
| Module, die mit den Skripten des Quellcodes erstellt werden | Wie jedes Skript angibt: die meisten gemeinfrei oder CC BY (STEPBible, Open Scriptures), einige nur für das persönliche Studium |
| Die Module von e-Sword X | Die Lizenz von e-Sword: dort gelesen, wo e-Sword sie aufbewahrt, nie kopiert |
| Die natürlichen Offline-Stimmen | Kokoro: Apache 2.0 (seine eSpeak-NG-Daten GPL 3). Hebräisch (BlueTTS): MIT, sein Audiodecoder BigScience OpenRAIL-M, Vokalisierung durch RenikudPlus (Apache 2.0), Stimmen aus LibriTTS-R (CC BY 4.0). Griechisch (Pocket): CC BY 4.0, aus Pocket TTS von Kyutai, Stimmen aus Mozilla Common Voice (CC0). Sie dürfen nicht benutzt werden, um eine echte Person nachzuahmen oder das Gesagte als echte Aufnahme auszugeben |

Die Schriften der App stehen unter der SIL Open Font License.

Dank an Rick Meyers für e-Sword ([Dank an e-Sword](library.md#thanks-to-e-sword)).

Dank an Tony Liu ([feitonyliu](https://github.com/feitonyliu)) für die Übersetzungen der App in 55 Sprachen und ihre natürlichen Offline-Stimmen in zehn Sprachen.
