<!-- source: features.md 7fce9297767f -->

# Funzionalità

Un'app di studio biblico per macOS e Windows, per leggere Bibbie, commenti, dizionari e libri accanto ai tuoi appunti. Include già una libreria di questi testi, quindi funziona senza installare altro: la [guida alla Libreria](library.md#built-in-modules) li elenca. Legge anche i moduli nei formati di e-Sword X: quelli che aggiungi tu e, su Mac, la libreria di e-Sword X se ce l'hai. Non li modifica mai: il diario, le evidenziazioni e i piani sono conservati a parte.

<!-- github -->
**Indice:** [Primo avvio](#first-run) · [Aggiornamenti](#updates) · [Su Windows](#on-windows) · [Come muoversi](#getting-around) · [Lingue](#languages) · [Aiuta a controllare una traduzione](#help-check-a-translation) · [Impostazioni](#settings) · [Sincronizzazione con il telefono](#sync-with-your-phone) · [Licenza e ringraziamenti](#licence-and-credits)
<!-- /github -->

| Pagina | Contenuto |
|---|---|
| [Per iniziare](getting-started.md) | Percorsi passo passo attraverso tutto ciò che fa l'app |
| [Tutorial](https://two-edged-sword.davies.co.za/tutorials/) | Sul sito web: cinque tutorial, ognuno un compito reale con un'immagine per ogni passo |
| [Lettura](reading.md) | Leggere con il riquadro di studio, libri e meditazioni, Ascolta, canti per il capitolo |
| [Studio](study.md) | Confrontare traduzioni, Cerca, Studio della parola |
| [Traduzioni e manoscritti](manuscripts.md) | Differenze dalla KJV, greco ed ebraico, Storia della KJV, i Targum e il Talmud |
| [Diario](journal.md) | Voci collegate ai versetti, sincronizzate con app di appunti in Markdown come [Brainstead](https://brainstead.davies.co.za/), e stampate in PDF |
| [Tempo di quiete](quiet-time.md) | Piani di lettura, musica di adorazione, il promemoria, la barra dei menu |
| [Preghiera](prayer.md) | La tua lista di preghiera: categorie, motivi di preghiera, preghiere esaudite, pregare su tutto |
| [Chiedi](ask.md) | L'assistente AI e ciò che invia |
| [Libreria](library.md) | I tuoi moduli, come aggiungerne e crearne altri |

## Primo avvio

<!-- mac -->
L'app è autenticata da Apple, quindi si apre come qualsiasi altra app per Mac.

Dopo di che macOS chiede una volta il permesso per ogni cosa che l'app usa:

| Richiesta | Quando | Per |
|---|---|---|
| Accedere ai dati di altre app | Al primo avvio, se e-Sword X è installato | Leggere la libreria di e-Sword X |
| Cartella Documenti | Al primo salvataggio del diario | Il diario, in Documenti › Two-edged Sword |
| Notifiche | Quando attivi il promemoria quotidiano | Il [promemoria](quiet-time.md#daily-reminder) |
| Controllare Musica | Al primo canto di adorazione | [Musica di adorazione](quiet-time.md#worship-music) |

Ciò che hai rifiutato per errore si può consentire in Impostazioni di Sistema › Privacy e sicurezza.
<!-- /mac -->

<!-- windows -->
L'app non ha una firma digitale. Se all'avvio del programma di installazione Windows dice di aver protetto il PC, fai clic su **Ulteriori informazioni**, poi su **Esegui comunque**. Si installa solo per il tuo account, non richiede la password di amministratore e non chiede altri permessi.
<!-- /windows -->

## Aggiornamenti

- L'app controlla se c'è una nuova versione una volta al giorno, e poco dopo l'apertura.
- Quando ce n'è una, la volta successiva che la finestra è in primo piano mostra le novità e propone **Installa e riavvia**, **Più tardi** (te lo richiede il giorno dopo) o **Salta questa versione**. Esc equivale a Più tardi.
- L'installazione mostra l'avanzamento del download, salva il tuo lavoro e riavvia l'app.
- **Controlla gli aggiornamenti…** controlla subito. Si trova in fondo alle Impostazioni e nel <!-- mac -->menu dell'app (lì in inglese: **Check for Updates…**)<!-- /mac --><!-- github --> su Mac o nel <!-- /github --><!-- windows -->menu dell'area di notifica<!-- /windows --><!-- github --> su Windows<!-- /github -->.<!-- windows --> Un aggiornamento si installa con una finestra di avanzamento e riapre l'app.<!-- /windows -->
- Un aggiornamento attende mentre Chiedi sta rispondendo o mentre si crea l'indice di ricerca.

<!-- windows -->
## Su Windows

Su Windows funziona allo stesso modo, tranne che:

| | Su Windows |
|---|---|
| Scorciatoie | Ctrl al posto di ⌘, come mostrano i menu e la guida |
| e-Sword | I moduli di e-Sword per Windows non si possono leggere: il loro testo è cifrato. I moduli nei formati di e-Sword X funzionano, nella tua cartella dei moduli ([Aggiungere moduli](library.md#adding-modules)) |
| I tuoi dati | In `%APPDATA%\Two-edged Sword`. Disinstallando con **Elimina i dati dell'applicazione** spuntato vengono rimossi; il diario in Documenti resta |
| Voci | Quelle di Windows: aggiungine altre, anche ebraiche e greche, come spiega [Voci migliori](reading.md#better-voices) |
| Ortografia | Il correttore ortografico di Windows. La grammatica la controlla Harper, come su Mac |
| Canti di adorazione | I file musicali nella cartella Musica, riprodotti dall'app ([Musica di adorazione](quiet-time.md#worship-music)) |
| La finestra | Nessuna barra del titolo: riduci a icona, ingrandisci e chiudi sono in alto a destra. Trascina la parte vuota della barra in alto per spostare la finestra e fai doppio clic per ingrandirla. Passa il puntatore su ingrandisci per i layout di ancoraggio di Windows 11 |
| L'icona della barra dei menu | Nell'area di notifica, vicino all'orologio, con Guida e Controlla gli aggiornamenti… |
| Chiedi | Ogni strumento AI si installa nel tuo account di Windows ([Chiedi](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Come muoversi

| Tasti | Funzione |
|---|---|
| Da ⌘1 a ⌘9 | Cambia schermata |
| ⌘K | Vai a un riferimento, una parola, un numero di Strong o un comando |
| ⌘[ e ⌘] | Indietro e avanti, dove eri prima |
| ⌘, | Impostazioni |
| ⌘+ e ⌘− | Testo di lettura più grande o più piccolo: la Bibbia, i libri, il diario e il Riquadro di studio |
| ⌘P | Avvia o metti in pausa la lettura ad alta voce ([Ascolta](reading.md#listen)) |
| ? o ⌘? | La guida della schermata in cui ti trovi |

- **Indietro e avanti** sono in alto a sinistra.
- La **barra laterale** elenca i tuoi segnalibri e i capitoli recenti. Passa il puntatore su uno per un'anteprima; × lo rimuove. Un capitolo recente si apre nella Bibbia in cui era stato letto.
- Passa il puntatore su un controllo qualsiasi per vedere cosa fa.
- Il **?** in alto a destra apre la guida accanto alla schermata, alla parte che la riguarda. Scrivi per cercare in tutte le guide. **Per iniziare** e **Tutti gli argomenti** aprono le altre guide. **Chiedi di Two-edged Sword**, in fondo, interroga invece l'assistente. Esc la chiude.
<!-- mac -->
- Il menu **Help** (in inglese, come tutto il menu dell'app) ha anche **Two-edged Sword Website**. **About Two-edged Sword**, nel menu dell'app, mostra la versione.
<!-- /mac -->

## Lingue

- **Lingua**, nelle [Impostazioni](app:settings#appearance), passa l'interfaccia dall'inglese a una di altre cinquantaquattro lingue. Ognuna è elencata nella propria scrittura: Español, 简体中文, العربية, עברית.
- Sono tutte tradotte per intero, ma la maggior parte non è ancora stata riletta da chi parla la lingua, quindi alcune espressioni possono suonare strane o essere sbagliate. Il menu le segna come "non ancora verificate".
- I nomi dei libri nella barra laterale, nel lettore e nei selettori appaiono nella lingua dell'interfaccia: 創世記 in giapponese, Бытие in russo.
- Cambiare lingua imposta anche come traduzione predefinita la Bibbia più usata in quella lingua, se la tua libreria ne ha una.
- العربية (arabo), עברית (ebraico) e ܣܘܪܝܝܐ (siriaco) si leggono da destra a sinistra: tutto il layout si rispecchia, mentre ogni Bibbia mantiene la propria direzione.
- Oltre alla Bibbia predefinita, la lingua dell'interfaccia non cambia nient'altro. Le Bibbie, i commenti e il diario restano nelle loro lingue, e ciò che scrivi non viene mai tradotto.
- Anche le guide e l'app per telefono appaiono nella lingua dell'interfaccia; l'app per telefono segue la lingua del telefono finché non ne scegli un'altra nelle sue Impostazioni. Il menu dell'app su Mac per ora è in inglese.

## Aiuta a controllare una traduzione

Se parli una di queste lingue, puoi aiutare altri a usare l'app nella loro lingua.

- Percorri l'app nella tua lingua e annota tutto ciò che è sbagliato, poco chiaro o innaturale.
- Controlla e modifica la traduzione nella [pagina di traduzione](https://translate.two-edged-sword.workers.dev), nel tuo browser. Mostra l'app in inglese e nella tua lingua fianco a fianco e ti dice cosa fare.
- Il tuo nome compare nelle note di rilascio quando esce una nuova versione con le tue modifiche.
- Quando qualcuno ha riletto per intero una lingua, il segno "non ancora verificate" viene tolto, con il suo nome se lo desidera.

## Impostazioni

Le sezioni delle Impostazioni, in ordine:

- **[Aspetto](app:settings#appearance)**: tema, [lingua](#languages), carattere e dimensione del testo, parole di Gesù in rosso, l'inglese sotto ogni parola nelle Bibbie greche ed ebraiche, se i versetti copiati includono i numeri, e un versetto per riga o paragrafi.
- **[Bibbie](app:settings#bibles)**: la traduzione predefinita, fino a tre preferite, le colonne di [Confronta](app:compare) e quanti moduli vengono letti.
- **[Evidenziazioni](app:settings#highlights)**: un nome per ciascuno degli otto colori, come il tema che segni con esso ("Promesse").
- **[Ascolto](app:settings#listening)**: la voce, le voci naturali offline da scaricare, le voci ebraica, greca e latina, le pronunce, la velocità e, durante la lettura ad alta voce: evidenziare ogni parola, proseguire nel capitolo o nella voce di diario successivi, leggere i numeri dei versetti. Inoltre le immagini mostrate mentre viene riprodotto un canto, con un versetto sotto ciascuna e la Bibbia da cui è tratto.
- **[Diario](app:settings#journal)**: dove vengono salvate le voci, le note accanto ai versetti e il controllo grammaticale.
- **[Assistente AI](app:settings#ai-assistant)**: quali strumenti sono installati, il modello predefinito, cosa Chiedi può leggere e inviare, se suggerisce una domanda successiva e le tue chat ([Chiedi](ask.md)).
- **[Tempo di quiete](app:settings#quiet-time)**: il promemoria quotidiano e cosa fare quando resti indietro.
- **[Telefoni e tablet](app:settings#phones-and-tablets)**: l'abbinamento di un telefono e i dispositivi abbinati, con l'ultima sincronizzazione di ciascuno ([Sincronizzazione con il telefono](#sync-with-your-phone)).
- In fondo: la versione dell'app, la sua licenza, **Sito web** e **Controlla gli aggiornamenti…**.

## Sincronizzazione con il telefono

L'app per telefono, per iPhone, iPad e Android, mantiene uguali a questo computer:

- segnalibri ed evidenziazioni
- il diario: le voci scritte o modificate su un telefono vengono salvate nei file del diario qui
- la lista di preghiera
- i piani di lettura, i giorni spuntati e i passi del Tempo di quiete
- i siti di meditazioni che hai aggiunto
- Recenti e il capitolo a cui sei arrivato in ogni libro

I canti di adorazione e il versetto finale di oggi, scelti qui, vengono inviati al telefono per ascoltarli e leggerli.

Per abbinare un telefono o un tablet:

1. In [Impostazioni › Telefoni e tablet](app:settings#phones-and-tablets), fai clic su **Mostra un codice di abbinamento**.
2. Nell'app per telefono, vai in ☰ › Impostazioni › Sincronizzazione, tocca **Abbina al tuo computer** e inserisci il codice.

- Il codice vale 2 minuti, finché le Impostazioni restano aperte. Se viene inserito male cinque volte smette di funzionare: mostrane uno nuovo.
- Finché nessun dispositivo è abbinato e nessun codice è visualizzato, questo computer non si mette affatto in ascolto dei telefoni.
- La sincronizzazione è cifrata, quindi nessun altro sulla stessa Wi-Fi può leggerla.

Da quel momento si sincronizza da sola ogni volta che l'app per telefono è aperta sulla stessa Wi-Fi di questo computer, con Two-edged Sword in esecuzione qui.

- Una modifica fatta su un telefono raggiunge gli altri telefoni tramite questo computer.
- Se la stessa cosa è stata modificata in due posti, vince la modifica più recente. Una voce di diario modificata in due posti viene conservata due volte: quella di questo computer e quella del telefono come copia intitolata "(from iPhone)".
- La sincronizzazione rimuove qualcosa solo se è stato eliminato nell'app. Una voce di diario eliminata in un'altra app di appunti ricompare.
- Prima che una sincronizzazione modifichi i file del diario, ne conserva una copia.
- Se nelle Impostazioni cambia la cartella del diario, le voci dei telefoni vengono salvate nella nuova cartella.

Impostazioni › Telefoni e tablet mostra l'ultima sincronizzazione di ogni dispositivo: "Sincronizzato 2 min fa · 3 inviati, 1 ricevuti", oppure perché non è riuscita. Quando qualcosa non va, un punto appare su **Impostazioni** nella barra laterale. Ambra significa che l'ultima sincronizzazione di un dispositivo non è riuscita o che non si sincronizza da più di una settimana; rosso significa che serve un tuo intervento. Il suo suggerimento indica quale dispositivo; un clic apre Telefoni e tablet.

## Licenza e ringraziamenti

Two-edged Sword è software libero sotto la GNU General Public License, versione 3 o successiva.

- Puoi usarlo, condividerlo e modificarlo.
- Tutto ciò che distribuisci, modificato o no, deve restare libero sotto la stessa licenza, con il suo codice sorgente.
- Non è fornito con alcuna garanzia.
- La licenza si trova in `LICENSE` nel codice sorgente e su [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Le Bibbie e i libri mantengono le proprie condizioni:

| Cosa | Condizioni |
|---|---|
| I moduli integrati | Di pubblico dominio, quasi tutti. La ⓘ di ogni modulo nella schermata Libreria dice da dove proviene. Le copertine sono disegnate per l'app, con caratteri di Google Fonts (SIL Open Font License). Con licenza aperta: i luoghi, i riferimenti paralleli e i luoghi sulle mappe di OpenBible.info (CC BY), l'inglese parola per parola di STEPBible (CC BY), le forme delle parole della Settanta di GLAUx in LXX-Brenton+ (CC BY-SA), la Bibbia ebraica di Ginsburg (Apache 2.0 e GPL 3), Miqra secondo la Masora da Wikisource ebraico (CC BY-SA). Solo per uso non commerciale: Vulg-C+, la cui annotazione viene da un modello addestrato sul treebank PROIEL (CC BY-NC-SA), e Targum+ e Ps-Jon+, il cui inglese viene in parte da una digitalizzazione del dizionario di Jastrow (CC BY-NC); escludi tutti e tre da qualsiasi build venduta |
| I moduli creati con gli script del codice sorgente | Come dice ciascuno script: per lo più di pubblico dominio o CC BY (STEPBible, Open Scriptures), alcuni per lo studio personale |
| I moduli di e-Sword X | La licenza di e-Sword: letti dove e-Sword li conserva, mai copiati |
| Le voci naturali offline | Kokoro: Apache 2.0 (i suoi dati eSpeak NG GPL 3). Hebrew (BlueTTS): MIT, il suo decodificatore audio BigScience OpenRAIL-M, la vocalizzazione di RenikudPlus (Apache 2.0), voci da LibriTTS-R (CC BY 4.0). Greek (Pocket): CC BY 4.0, da Pocket TTS di Kyutai, voci da Mozilla Common Voice (CC0). Non devono essere usate per impersonare una persona reale né per far passare ciò che dicono per una registrazione reale |

I caratteri dell'app sono sotto la SIL Open Font License.

Grazie a Rick Meyers per e-Sword ([Grazie a e-Sword](library.md#thanks-to-e-sword)).

Grazie a Tony Liu ([feitonyliu](https://github.com/feitonyliu)) per le traduzioni dell'app in 55 lingue e per le sue voci naturali offline in dieci lingue.
