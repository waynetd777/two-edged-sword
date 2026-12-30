<!-- source: features.md 7fce9297767f -->

# Fonctionnalités

Une application d'étude biblique pour macOS et Windows, pour lire des Bibles, des commentaires, des dictionnaires et des livres à côté de vos propres notes. Elle est livrée avec sa propre bibliothèque et fonctionne donc sans rien installer d'autre : le [guide de la Bibliothèque](library.md#built-in-modules) en donne la liste. Elle lit aussi les modules aux formats d'e-Sword X : ceux que vous ajoutez vous-même et, sur Mac, la bibliothèque d'e-Sword X si vous l'avez. Elle ne les modifie jamais : votre journal, vos surlignages et vos plans sont conservés à part.

<!-- github -->
**Sommaire :** [Premier lancement](#first-run) · [Mises à jour](#updates) · [Sous Windows](#on-windows) · [Se déplacer](#getting-around) · [Langues](#languages) · [Aider à vérifier une traduction](#help-check-a-translation) · [Réglages](#settings) · [Synchroniser avec votre téléphone](#sync-with-your-phone) · [Licence et remerciements](#licence-and-credits)
<!-- /github -->

| Page | Contenu |
|---|---|
| [Premiers pas](getting-started.md) | Des visites guidées, étape par étape, de tout ce que fait l'application |
| [Tutoriels](https://two-edged-sword.davies.co.za/tutorials/) | Sur le site : cinq tutoriels, chacun une vraie tâche, avec une image pour chaque étape |
| [Lecture](reading.md) | Lire avec le volet d'étude, livres et méditations, Écouter, chants pour le chapitre |
| [Étude](study.md) | Comparer des traductions, Rechercher, Étude de mots |
| [Traductions et manuscrits](manuscripts.md) | Différences avec la KJV, grec et hébreu, Histoire de la KJV, les Targums et le Talmud |
| [Journal](journal.md) | Des entrées liées à des versets, tenues à jour avec les applications de notes Markdown comme [Brainstead](https://brainstead.davies.co.za/), et imprimées en PDF |
| [Temps avec Dieu](quiet-time.md) | Plans de lecture, musique d'adoration, le rappel, la barre des menus |
| [Prière](prayer.md) | Votre liste de prière : catégories, sujets, prières exaucées, prier pour tout |
| [Demander](ask.md) | L'assistant IA et ce qu'il envoie |
| [Bibliothèque](library.md) | Vos modules, en ajouter et en construire d'autres |

## Premier lancement

<!-- mac -->
L'application est notariée par Apple, si bien qu'elle s'ouvre comme n'importe quelle autre application Mac.

Ensuite, macOS demande une seule fois l'autorisation pour chaque chose que l'application utilise :

| Demande | Quand | Pour |
|---|---|---|
| Accéder aux données d'autres apps | Premier lancement, si e-Sword X est installé | Lire la bibliothèque d'e-Sword X |
| Dossier Documents | Premier enregistrement du journal | Le journal, dans Documents › Two-edged Sword |
| Notifications | Activation du rappel quotidien | Le [rappel](quiet-time.md#daily-reminder) |
| Contrôler Music | Premier chant d'adoration | La [musique d'adoration](quiet-time.md#worship-music) |

Ce qui a été refusé par erreur peut être autorisé dans Réglages Système › Confidentialité et sécurité.
<!-- /mac -->

<!-- windows -->
L'application n'est pas signée. Si Windows indique avoir protégé votre PC quand vous lancez le programme d'installation, cliquez sur **Informations complémentaires**, puis sur **Exécuter quand même**. Elle s'installe pour votre compte seulement, ne demande aucun mot de passe d'administrateur et aucune autre autorisation.
<!-- /windows -->

## Mises à jour

- L'application vérifie une fois par jour s'il existe une nouvelle version, ainsi que peu après son ouverture.
- Quand il y en a une, elle indique les nouveautés la prochaine fois que sa fenêtre est au premier plan, et propose **Installer et redémarrer**, **Plus tard** (redemandé le lendemain) ou **Ignorer cette version**. Échap équivaut à Plus tard.
- L'installation affiche la progression du téléchargement, enregistre votre travail et redémarre l'application.
- **Rechercher des mises à jour…** vérifie tout de suite. La commande se trouve en bas des Réglages, et dans le <!-- mac -->menu de l'application<!-- /mac --><!-- github --> sur Mac ou le <!-- /github --><!-- windows -->menu de la zone de notification<!-- /windows --><!-- github --> sous Windows<!-- /github -->.<!-- windows --> Une mise à jour s'installe avec une fenêtre de progression et rouvre l'application.<!-- /windows -->
- Une mise à jour attend pendant que Demander répond ou que l'index de recherche est en cours de construction.

<!-- windows -->
## Sous Windows

Tout fonctionne de la même façon sous Windows, sauf :

| | Sous Windows |
|---|---|
| Raccourcis | Ctrl au lieu de ⌘, comme l'indiquent les menus et l'aide |
| e-Sword | Les modules d'e-Sword pour Windows ne peuvent pas être lus : leur texte est chiffré. Les modules aux formats d'e-Sword X fonctionnent, dans votre dossier de modules ([Ajouter des modules](library.md#adding-modules)) |
| Vos données | Dans `%APPDATA%\Two-edged Sword`. Les désinstaller en cochant **Supprimer les données de l'application** les efface ; votre journal dans Documents reste |
| Voix | Celles de Windows : ajoutez-en d'autres, hébreu et grec compris, comme l'explique [De meilleures voix](reading.md#better-voices) |
| Orthographe | Le correcteur orthographique de Windows. La grammaire est vérifiée par Harper, comme sur Mac |
| Chants d'adoration | Les fichiers musicaux de votre dossier Musique, lus par l'application ([Musique d'adoration](quiet-time.md#worship-music)) |
| La fenêtre | Pas de barre de titre : réduire, agrandir et fermer sont en haut à droite. Faites glisser la partie vide de la barre du haut pour déplacer la fenêtre, et double-cliquez dessus pour l'agrandir. Survolez le bouton Agrandir pour les dispositions d'ancrage de Windows 11 |
| L'icône de la barre des menus | Dans la zone de notification, près de l'horloge, avec Aide et Rechercher des mises à jour… |
| Demander | Chaque outil d'IA est installé dans votre compte Windows ([Demander](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Se déplacer

| Touches | Action |
|---|---|
| ⌘1 à ⌘9 | Changer d'écran |
| ⌘K | Aller à une référence, un mot, un numéro Strong's ou une commande |
| ⌘[ et ⌘] | Retour et avance, là où vous étiez |
| ⌘, | Réglages |
| ⌘+ et ⌘− | Agrandir ou réduire le texte de lecture : la Bible, les livres, le journal et le volet d'étude |
| ⌘P | Lancer ou mettre en pause la lecture à voix haute ([Écouter](reading.md#listen)) |
| ? ou ⌘? | L'aide de l'écran où vous êtes |

- **Retour et avance** se trouvent en haut à gauche.
- La **barre latérale** liste vos favoris et vos chapitres récents. Survolez-en un pour un aperçu ; × le retire. Un chapitre récent s'ouvre dans la Bible où il a été lu.
- Survolez n'importe quelle commande pour voir ce qu'elle fait.
- Le **?** en haut à droite ouvre l'aide à côté de l'écran, à la partie qui le concerne. Tapez pour chercher dans tous les guides. **Premiers pas** et **Tous les sujets** ouvrent les autres guides. **Poser une question sur Two-edged Sword**, en bas, interroge plutôt l'assistant. Échap la ferme.
<!-- mac -->
- Le menu **Aide** propose aussi **Site web de Two-edged Sword**. **À propos de Two-edged Sword**, dans le menu de l'application, affiche la version.
<!-- /mac -->

## Langues

- **Langue**, dans les [Réglages](app:settings#appearance), fait passer l'interface de l'anglais à l'une de cinquante-quatre autres langues. Chacune est écrite dans sa propre écriture : Español, 简体中文, العربية, עברית.
- Toutes sont entièrement traduites, mais la plupart n'ont pas encore été relues par une personne qui parle la langue : certaines formulations peuvent donc être étranges ou fausses. Le menu les marque « pas encore vérifiée ».
- Les noms des livres dans la barre latérale, le lecteur et les sélecteurs s'affichent dans la langue de l'interface : 創世記 en japonais, Бытие en russe.
- Changer de langue fait aussi passer la traduction par défaut à la Bible la plus utilisée dans cette langue, si votre bibliothèque en contient une.
- العربية (arabe), עברית (hébreu) et ܣܘܪܝܝܐ (syriaque) se lisent de droite à gauche : toute la mise en page s'inverse, tandis que chaque Bible garde son propre sens.
- En dehors de la Bible par défaut, la langue de l'interface ne change rien d'autre. Les Bibles, les commentaires et votre journal restent dans leur propre langue, et ce que vous écrivez n'est jamais traduit.
- Les guides d'aide et l'application pour téléphone s'affichent eux aussi dans la langue de l'interface ; l'application pour téléphone suit la langue du téléphone jusqu'à ce que vous en choisissiez une autre dans ses Réglages. Le menu de l'application sur Mac est en anglais pour l'instant.

## Aider à vérifier une traduction

Si vous parlez l'une de ces langues, vous pouvez aider d'autres personnes à lire l'application dans cette langue.

- Parcourez l'application dans votre langue et notez ce qui est faux, peu clair ou peu naturel.
- Vérifiez et modifiez la traduction sur la [page de traduction](https://translate.two-edged-sword.workers.dev), dans votre navigateur web. Elle montre l'application en anglais et dans votre langue côte à côte, et vous dit quoi faire.
- Votre nom figure dans les notes de version lorsqu'une nouvelle version sort avec vos modifications.
- Une fois qu'une personne a relu toute une langue, sa mention « pas encore vérifiée » disparaît, avec son nom si elle le souhaite.

## Réglages

Les sections des Réglages, dans l'ordre :

- **[Apparence](app:settings#appearance)** : thème, [langue](#languages), police et taille de lecture, paroles de Jésus en rouge, l'anglais sous chaque mot dans les Bibles grecques et hébraïques, inclusion ou non des numéros dans les versets copiés, et un verset par ligne ou des paragraphes.
- **[Bibles](app:settings#bibles)** : la traduction par défaut, jusqu'à trois favorites, les colonnes de [Comparer](app:compare), et le nombre de modules lus.
- **[Surlignages](app:settings#highlights)** : un nom pour chacune des huit couleurs, comme le thème que vous marquez avec elle (« Promesses »).
- **[Écoute](app:settings#listening)** : la voix, les voix naturelles hors ligne à télécharger, les voix hébraïque, grecque et latine, les prononciations, la vitesse, et pendant la lecture à voix haute : surligner chaque mot, continuer dans le chapitre ou l'entrée de journal suivants, lire les numéros de versets. Aussi les images affichées pendant qu'un chant est joué, avec un verset sous chacune et la Bible dont il est tiré.
- **[Journal](app:settings#journal)** : l'emplacement où les entrées sont enregistrées, les notes à côté des versets et la vérification grammaticale.
- **[Assistant IA](app:settings#ai-assistant)** : les outils installés, le modèle par défaut, ce que Demander peut lire et envoyer, s'il suggère une question suivante, et vos conversations ([Demander](ask.md)).
- **[Temps avec Dieu](app:settings#quiet-time)** : le rappel quotidien, et ce qu'il faut faire quand vous prenez du retard.
- **[Téléphones et tablettes](app:settings#phones-and-tablets)** : associer un téléphone, et les appareils associés, avec la date de leur dernière synchronisation ([Synchroniser avec votre téléphone](#sync-with-your-phone)).
- En bas : la version de l'application, sa licence, **Site web** et **Rechercher des mises à jour…**.

## Synchroniser avec votre téléphone

L'application pour téléphone, sur iPhone, iPad et Android, garde ces éléments identiques à ceux de cet ordinateur :

- les favoris et les surlignages
- le journal : les entrées écrites ou modifiées sur un téléphone sont enregistrées dans vos fichiers de journal ici
- la liste de prière
- les plans de lecture, les jours cochés et les étapes du Temps avec Dieu
- les sites de méditations que vous avez ajoutés
- Récents, et le chapitre où vous en êtes dans chaque livre

Les chants d'adoration et le verset de clôture du jour, choisis ici, sont envoyés au téléphone pour y être écoutés et lus.

Pour associer un téléphone ou une tablette :

1. Dans [Réglages › Téléphones et tablettes](app:settings#phones-and-tablets), cliquez sur **Afficher un code d'association**.
2. Dans l'application du téléphone, allez dans ☰ › Réglages › Synchronisation, touchez **Associer à votre ordinateur** et saisissez le code.

- Le code fonctionne pendant 2 minutes, tant que les Réglages sont ouverts. Après cinq saisies erronées, il ne fonctionne plus : affichez-en un nouveau.
- Tant qu'aucun appareil n'est associé et qu'aucun code n'est affiché, cet ordinateur n'écoute pas du tout les téléphones.
- La synchronisation est chiffrée : personne d'autre sur le Wi-Fi ne peut la lire.

Ensuite, la synchronisation se fait d'elle-même chaque fois que l'application du téléphone est ouverte sur le même Wi-Fi que cet ordinateur, avec Two-edged Sword en marche ici.

- Une modification faite sur un téléphone atteint vos autres téléphones par cet ordinateur.
- Si la même chose a été modifiée à deux endroits, la modification la plus récente l'emporte. Une entrée de journal modifiée à deux endroits est conservée en double : celle de cet ordinateur, et celle du téléphone sous forme de copie intitulée « (from iPhone) ».
- La synchronisation ne supprime quelque chose que si cela a été supprimé dans l'application. Une entrée de journal supprimée dans une autre application de notes revient.
- Avant qu'une synchronisation modifie les fichiers du journal, elle en garde une copie.
- Si le dossier du journal change dans les Réglages, les entrées des téléphones sont enregistrées dans le nouveau dossier.

Réglages › Téléphones et tablettes affiche la dernière synchronisation de chaque appareil : « Synchronisé il y a 2 min · 3 envoyés, 1 reçus », ou la raison de l'échec. Quand quelque chose ne va pas, un point apparaît sur **Réglages** dans la barre latérale. Orange signifie que la dernière synchronisation d'un appareil a échoué ou qu'il ne s'est pas synchronisé depuis plus d'une semaine ; rouge signifie qu'il a besoin de vous. Son info-bulle indique quel appareil ; un clic ouvre Téléphones et tablettes.

## Licence et remerciements

Two-edged Sword est un logiciel libre distribué sous la Licence publique générale GNU, version 3 ou ultérieure.

- Vous pouvez l'utiliser, le partager et le modifier.
- Tout ce que vous transmettez, modifié ou non, doit rester libre sous la même licence, avec son code source.
- Il est fourni sans aucune garantie.
- La licence se trouve dans `LICENSE` dans le code source, et sur [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Les Bibles et les livres gardent leurs propres conditions :

| Quoi | Conditions |
|---|---|
| Les modules intégrés | Domaine public pour la plupart. Le ⓘ de chaque module sur l'écran Bibliothèque indique sa provenance. Les couvertures sont dessinées pour l'application, avec des polices de Google Fonts (SIL Open Font License). Sous licence ouverte : les lieux, les références croisées et les lieux des cartes d'OpenBible.info (CC BY), l'anglais mot à mot de STEPBible (CC BY), les formes des mots de la Septante de GLAUx dans LXX-Brenton+ (CC BY-SA), la Bible hébraïque de Ginsburg (Apache 2.0 et GPL 3), Miqra selon la Massore, de la Wikisource hébraïque (CC BY-SA). Usage non commercial seulement : Vulg-C+, dont l'étiquetage vient d'un modèle entraîné sur le treebank PROIEL (CC BY-NC-SA), ainsi que Targum+ et Ps-Jon+, dont l'anglais vient en partie d'une numérisation du dictionnaire de Jastrow (CC BY-NC) ; laissez ces trois modules hors de toute version vendue |
| Les modules construits avec les scripts du code source | Comme l'indique chaque script : la plupart dans le domaine public ou sous CC BY (STEPBible, Open Scriptures), quelques-uns pour l'étude personnelle |
| Les modules d'e-Sword X | La licence d'e-Sword : lus là où e-Sword les conserve, jamais copiés |
| Les voix naturelles hors ligne | Kokoro : Apache 2.0 (ses données eSpeak NG sous GPL 3). Hébreu (BlueTTS) : MIT, son décodeur audio sous BigScience OpenRAIL-M, vocalisation par RenikudPlus (Apache 2.0), voix issues de LibriTTS-R (CC BY 4.0). Grec (Pocket) : CC BY 4.0, d'après Pocket TTS de Kyutai, voix issues de Mozilla Common Voice (CC0). Elles ne doivent pas servir à se faire passer pour une personne réelle, ni à faire passer ce qu'elles disent pour un véritable enregistrement |

Les polices de l'application sont sous SIL Open Font License.

Merci à Rick Meyers pour e-Sword ([Merci à e-Sword](library.md#thanks-to-e-sword)).

Merci à Tony Liu ([feitonyliu](https://github.com/feitonyliu)) pour les traductions de l'application en 55 langues et pour ses voix naturelles hors ligne en dix langues.
