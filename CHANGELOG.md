# Änderungen an LeDoK

Hier steht zu jeder Version, was neu ist, was sich geändert hat und was behoben wurde.
Den Abschnitt einer Version kopierst du beim Erzeugen des Update-Pakets in das Feld **Hinweise**.
Die Lehrkräfte sehen ihn dann vor dem Einspielen. Denselben Text kannst du für den Release auf GitHub verwenden.

Schreibe für Lehrkräfte, nicht für Entwickler: kurz, in ganzen Sätzen und mit den Namen, die in der App stehen.
Neue Einträge kommen zuerst unter **Unveröffentlicht** und wandern beim Release unter die neue Versionsnummer.

## Unveröffentlicht

## 1.2.0 (Beta)

**Neu**
- **Notenbuch:** Unter **Erfassen → Notenbuch** führst du ab Jahrgangsstufe 2 schriftliche und mündliche Noten je Fach. LeDoK rechnet die Durchschnitte und einen Gesamtwert aus, voreingestellt zählen schriftliche Noten doppelt (je Fach änderbar). Die Zeugnisnote schlägt LeDoK vor, festlegen kannst du sie selbst.
- **Probennoten:** In der Auswertung einer Probe legst du den Notenschlüssel fest, siehst den Notenspiegel und übernimmst die Noten mit einem Klick ins Notenbuch.
- **Übertritt Jgst. 4:** Das Notenbuch zeigt für Kinder der 4. Klasse den Schnitt aus Deutsch, Mathematik und HSU und ob er für Gymnasium (bis 2,33) oder Realschule (bis 2,66) reicht. Die Übersicht lässt sich drucken.
- **Papierkorb:** Gelöschte Kinder, Notizen und Proben holst du unter **Einstellungen → Daten & Sicherheit → Papierkorb** 30 Tage lang zurück, ein Kind samt Bewertungen, Notizen, Texten, Förderplan und Fehltagen. Danach löscht LeDoK sie endgültig.
- **Klassenliste einlesen:** Unter **Einstellungen → Klasse** und im Schuljahres-Assistenten übernimmst du die ganze Klasse aus einer Liste der Schulverwaltung: aus Excel kopieren und einfügen oder eine CSV-Datei wählen. LeDoK erkennt die Spalten, zeigt eine Vorschau und überspringt Kinder, die es schon gibt. Nachnamen und Geburtsdaten übernimmt es nur auf Wunsch.
- **Auskunft für Eltern:** Unter **Kind → Übergabe** druckt **Auskunft drucken** alle zu einem Kind gespeicherten Daten auf einer Seite, zum Beispiel wenn Eltern nach Art. 15 DSGVO fragen.
- **Geburtstage:** Auf **Heute** zeigt die Karte **Geburtstage**, wer in den nächsten sieben Tagen Geburtstag hat. Sie erscheint, wenn in der Klassenliste Geburtsdaten eingetragen sind, und lässt sich unter **Ansicht** ausblenden.
- **Hausaufgaben drucken:** Im **Klassenbuch** druckst du die Hausaufgaben einer Woche als Blatt für Eltern oder die Hausaufgabenbetreuung, ohne Schülernamen.
- **Aufbewahrung:** Unter **Einstellungen → Daten & Sicherheit** siehst du, welche Daten aus früheren Schuljahren noch gespeichert sind, und löschst ein ganzes Schuljahr mit einem Klick, wenn die Aufbewahrungsfrist abgelaufen ist. Das aktuelle Schuljahr bleibt immer erhalten.
- **Kopie prüfen:** LeDoK öffnet eine Sicherungskopie zur Probe und meldet, ob sie sich wiederherstellen lässt. An deinen Daten ändert sich dabei nichts.
- **Zeugnisse:** Ein Assistent im **Sammelexport** führt in acht Schritten zu den Zeugnisunterlagen: Datenlage, Rückmeldungen der Fachlehrkräfte, Berichte überarbeiten (mit allen Kindern, deren Bericht noch offen ist), Bemerkungen zum Arbeits- und Sozialverhalten, Fehltage, Notenvorschläge, Druck und Sicherung. Im 2. Halbjahr erinnert **Heute** ab sechs Wochen vor dem letzten Schultag mit der Karte **Zeugnisse**.
- **Erste Schritte:** Eine neue Klasse zeigt auf **Heute** die Karte **Erste Schritte**: Kinder und Jahrgangsstufen, Schulschlüssel, Stundenplan, Fokustage, erste Beobachtung und erste Sicherung. Erledigtes hakt LeDoK selbst ab.
- **Datenschutz-Steckbrief:** Unter **Einstellungen → Daten & Sicherheit** druckst du eine Seite für Schulleitung und Datenschutzbeauftragte: wozu LeDoK dient, welche Daten wo und wie geschützt liegen, wer etwas bekommt und wann gelöscht wird. LeDoK füllt sie aus deinen Einstellungen aus, Schülerdaten stehen nicht darin.
- **Elterngespräche:** Unter **Kind → Freitext-Journal** hältst du mit **＋ Elterngespräch …** ein Gespräch mit den Eltern fest, mit Anlass, Teilnehmenden, Inhalt, Vereinbarungen (was, wer, bis wann) und nächstem Termin. Das **Gesprächsprotokoll** druckst du mit Unterschriftszeilen. Fällige Vereinbarungen zeigt **Heute** in der Karte **Vereinbarungen**; offene Vereinbarungen übernimmst du mit einem Klick in den **Förderplan**.
- **LEG-Phase:** Ein neuer Assistent führt in neun Schritten durch die Zeit der Lernentwicklungsgespräche: Datenlage prüfen (mit allen Kindern, bei denen Beobachtungen fehlen), Arbeits- und Sozialverhalten, Rückmeldungen der Fachlehrkräfte, Termine, Einladungen, LEG-Bögen, Gespräche abhaken, Vereinbarungen im Förderplan und Sicherung. Du öffnest ihn im **Sammelexport** über dem LEG-Planer. Ab sieben Wochen vor den Frühjahrsferien erinnert auf **Heute** die Karte **LEG-Phase** an die verbleibenden Schultage und Termine.
- **Kompetenzen im Detail nach Ebenen:** Unter **Kind → Kompetenzen im Detail** wählst du mit **Überblick bis**, wie weit der Kompetenzbaum aufgeklappt ist. **Bewertungsebene** (Voreinstellung) klappt jedes Fach bis zu der Ebene auf, die du unter **Einstellungen → Fächer & Raster** bei „Bewertungsebene in …“ eingestellt hast. **LB**, **K** und **KE** zeigen alle Fächer bis zu den Lernbereichen, Kompetenzen oder Kompetenzerwartungen mit den zusammengefassten Werten (Σ), **alles** klappt alles auf. Einzelne Bereiche klappst du mit ▸ und ▾ auf und zu.
- Mit **Zeilen zeigen** blendest du alle Zeilen einer Ebene aus, zum Beispiel die Teilbereiche oder die Lernbereiche. LeDoK merkt sich die Auswahl für alle Kinder. Bereiche, die du als Ganzes bewertest, sind mit ◎ markiert.
- **Passwortstärke:** Wo du ein neues Passwort festlegst, zeigt LeDoK unter dem Feld, wie stark es ist: sehr schwach, schwach, mittel, stark oder sehr stark. Das gilt beim Einrichten, beim Ändern des Passworts, für Fachpakete, Übergabedateien und das Masterkennwort.
- **Sichtschutz:** Der Knopf 🙈 oben oder Strg+Umschalt+S verdeckt sofort den ganzen Bildschirm, zum Beispiel am Beamer. Ein Klick hebt ihn wieder auf. Mit **Strg+L** sperrst du LeDoK sofort.
- **Sicherungen verwalten (Desktop-App):** Unter **Einstellungen → Daten & Sicherheit → Sicherungen** siehst du, wo deine Sicherungen liegen und wie viele es sind. Du kannst einen eigenen Ordner wählen, etwa einen verschlüsselten USB-Stick, und mit **Ältere Sicherungen löschen …** alle alten Stände entfernen. Vorher legt LeDoK eine frische Sicherung an.

**Geändert**
- **Hilfe passend zur Seite:** Die Taste **?** und der Knopf **?** öffnen die Hilfe jetzt gleich bei dem Kapitel, das zu deiner Seite passt, zum Beispiel aus **Listen** heraus bei den Listen. Mit **← zurück zu …** kommst du wieder dorthin.
- **Hilfe auf dem neuesten Stand:** Die Kurzhilfe in der App beschreibt jetzt auch **Lern-App**, **LEG-Planer**, **Förderplan**, **Sichtschutz**, **Datenprüfung**, die einstellbare Sperre mit **Strg+L** und in der Desktop-App das Verwalten der Sicherungen. Neu unter „Wenn etwas nicht klappt“: warum LeDoK beim Bildschirmteilen schwarz ist und was hilft, wenn ein Update nicht gefunden wird.
- **Einstellungen übersichtlicher:** Die zehn Bereiche der Einstellungen stehen jetzt links in einer Seitenleiste, geordnet in vier Gruppen: **Klasse & Team**, **Schuljahr & Zeit**, **Bewerten & Dokumente** und **Programm**. Der Bereich, in dem du gerade bist, ist farbig markiert und zeigt eine kurze Beschreibung. Die Leiste bleibt beim Scrollen stehen, so wechselst du auch von weit unten mit einem Klick, etwa vom Raster zu den Textbausteinen. Auf schmalen Bildschirmen stehen die Gruppen nebeneinander über dem Inhalt. Alle Einstellungen sind unverändert.
- **Keine Sicherungen in der Cloud:** Wird der Ordner „Dokumente“ mit OneDrive oder iCloud abgeglichen, legt die Desktop-App ihre Sicherungen jetzt im eigenen Programmordner auf deinem Rechner ab. Sicherungen aus dem alten Ordner holst du mit **Hierher verschieben** aus der Cloud.
- **Sicherungen werden ausgedünnt:** Sicherungen vor einem Update bleiben nur noch die drei neuesten (höchstens ein halbes Jahr), Sicherungen vor dem Löschen, vor dem Schuljahreswechsel und Notfallkopien höchstens 90 Tage. Bisher blieben manche für immer liegen, auch mit Daten gelöschter Kinder. Nach dem Löschen von Kindern weist LeDoK darauf hin, dass ältere Sicherungen diese Daten noch enthalten.
- **Sperre:** Die Zeit bis zur automatischen Sperre wählst du unter **Passwort & Sperre** (5, 10, 15 oder 30 Minuten). Die Desktop-App sperrt sich außerdem sofort bei Bildschirmsperre, Ruhezustand oder zugeklapptem Deckel.
- **Schutz vor Bildschirmaufnahmen (Desktop-App):** Screenshot-Programme, Windows Recall und „Bildschirm teilen“ sehen das LeDoK-Fenster nicht mehr. Ein per Kabel angeschlossener Beamer zeigt es weiterhin. Unter **Passwort & Sperre** kannst du Aufnahmen bei Bedarf erlauben.
- **Beispielklasse:** Ihre Bewertungen, Notizen, Fehltage, Listen und der Klassenrat liegen jetzt immer in den letzten Schulwochen. So zeigt **Heute** auch Wochen nach dem Installieren Schwierigkeiten und Trends an.
- **Schneller bei vielen Daten:** **Heute**, **Übersicht** und **Kind** bauen sich nach einem Schuljahr mit vielen Bewertungen deutlich schneller auf.
- **Problem melden:** Namen aus deiner Klasse in deiner Beschreibung ersetzt LeDoK automatisch durch Kürzel.
- Die Browser-Fassung weist in Chrome und Edge darauf hin, dass für echte Schülerdaten die Desktop-App oder Firefox besser geeignet ist.
- Beim Ausschalten des Hersteller-Supports erklärt LeDoK, dass bereits angelegte Sicherungen und Dateien bis zum Löschen freigegeben bleiben.

**Behoben**
- Der KI-Export schrieb in die Überschrift immer „kombinierte Klasse 1/2“. Jetzt stehen dort die Jahrgangsstufen der ausgewählten Kinder.
- Übergabedateien und Fachpakete werden beim Einlesen gleich geprüft: Einträge ohne gültiges Datum oder mit ungültigem Wert werden nicht übernommen.

## 1.1.5 (Beta)

**Neu**
- **Bewertungsebene pauschal festlegen:** Unter **Einstellungen → Fächer & Raster** legst du mit **Bewertungsebene in …** für ein ganzes Fach fest, ob du auf der Ebene der Lernbereiche (**LB**), Kompetenzen (**K**) oder Kompetenzerwartungen (**KE**) bewertest oder **einzeln** bis zu den Teilbereichen. Klickst du einen Bereich an, stellst du dort unter **Bewertungsebene für alle Unterbereiche** nur diesen Bereich anders ein, zum Beispiel einen Lernbereich feiner als den Rest des Fachs. Die feineren Bereiche erscheinen beim Bewerten als Hinweise „Worauf achten“. Bisherige Bewertungen bleiben erhalten und fließen weiter in Übersicht, Bericht und LEG-Bogen ein. Ist ein Fach unterschiedlich eingestellt, steht dort „gemischt“.
- **LEG-Planer:** Bei „Termine fortlaufend vergeben“ legst du fest, wie viele Gespräche höchstens an einem Tag stattfinden und wann das letzte Gespräch spätestens endet (vorgeschlagen: 8 Termine, bis 18:00 Uhr). Ist ein Tag voll, plant LeDoK am nächsten Schultag weiter und überspringt dabei Wochenenden, Ferien und Feiertage. Im Fenster siehst du vorab, auf wie viele Tage sich die Termine verteilen und wann der letzte ist. LeDoK merkt sich deine Angaben für das nächste Mal.

## 1.1.4 (Beta)

**Neu**
- **Ferien und Feiertage:** LeDoK kennt jetzt die Schulferien in Bayern bis zu den Sommerferien 2030 (nach der Ferienordnung des Kultusministeriums) und alle Feiertage, auch ohne Internet. Unter **Einstellungen → Ferien & Feiertage** siehst du für jedes Schuljahr den ersten und letzten Schultag, die Zahl der Schultage, alle Ferien und freien Tage und einen Kalender von September bis August. **Drucken** gibt den Ferienkalender auf einer Seite aus.
- Unter **Freie Tage deiner Schule** trägst du zusätzliche schulfreie Tage ein, zum Beispiel einen pädagogischen Tag. Sie zählen in LeDoK wie Ferien.
- Auf **Heute** zeigt die Karte **Ferien**, wie viele Schultage es noch bis zu den nächsten Ferien sind und welche Feiertage bald kommen. In den Ferien und an Feiertagen steht dort „Heute ist schulfrei“ mit dem nächsten Schultag, und die Karten für Fehltage, Stundenplan, Dienste und Klassenbuch sowie der Tagesfortschritt entfallen.
- **Dienste** pausieren in den Ferien und an Feiertagen: Nach den Ferien machen die Kinder weiter, die als Nächstes dran wären. Du kannst das unter **Listen → Dienste** abschalten. Bestehende Pläne behalten die laufende Runde.
- Im **Klassenbuch** stehen an schulfreien Tagen keine Stunden aus dem Stundenplan; neben dem Datum steht, warum frei ist, auch in der gedruckten Woche.
- Unter **Listen → Fehltage** trägst du mit **bis** mehrere Tage auf einmal ein. LeDoK zählt dabei nur Schultage, ohne Wochenenden, Ferien und Feiertage.
- Im **LEG-Planer**, bei der Frist einer **Sammelliste** und beim Datum in **Erfassen** weist LeDoK auf schulfreie Tage hin. „Termine fortlaufend vergeben“ schlägt einen Schultag vor.
- **Lern-App:** Unter **Erfassen → Lern-App** überträgst du Ergebnisse aus einer Lern-App wie ANTON. Du trägst den Namen der App und auf Wunsch die Übung ein und gibst je Kind den Prozentwert aus der App ein oder gleich einen Wert von 1 bis 9. Die Werte zählen wie Beobachtungen und tragen die Quelle „Lern-App“, in der Notiz stehen App, Übung und Prozent. LeDoK verbindet sich dabei nicht mit der App.
- **Ansicht:** Unter **Einstellungen → Ansicht** blendest du aus, was du nicht brauchst: einzelne Reiter (außer Heute), Arten zu erfassen wie **Probe** oder **Fokuswoche**, die Bereiche im Reiter **Listen** und einzelne Karten auf **Heute**. Deine Daten bleiben erhalten, und **Alles wieder einblenden** holt alles zurück.

**Geändert**
- **Heute** ist übersichtlicher: Die Karten stehen jetzt in drei Bereichen, **Jetzt im Unterricht**, **Lernstand im Blick** und **Organisation**. Mit einem Klick auf die Überschrift klappst du einen Bereich zu; LeDoK merkt sich das. **Größte Schwierigkeiten** zeigt zuerst vier Kinder, **mehr anzeigen** bis zu acht. Die Erklärungen zu Schwierigkeiten und fallendem Trend stehen unter **Wie wird das berechnet?**. Die Karte **Sicherung** ist einem Hinweis ganz oben gewichen, der nur erscheint, wenn eine Sicherungskopie fällig ist.

## 1.1.3 (Beta)

**Neu**
- In einer Sammelliste legst du mit **Kinder auswählen** fest, wer auf der Liste steht. Filter nach **Name**, **Klasse** (z. B. 1a, 1b) und **Jahrgangsstufe** helfen dabei, mit „Angezeigte auswählen“ hakst du alle gefilterten Kinder auf einmal an. So sammelst du zum Beispiel nur bei der 1. Jahrgangsstufe Geld für einen Ausflug ein. Sind alle Kinder angehakt, kommen später neu angelegte Kinder automatisch dazu.
- Bei **Zahlungsbriefe drucken** wählst du jetzt zwischen einem **personalisierten** Brief für jedes Kind, das noch offen ist, und einem **allgemeinen** Brief ohne Namen zum Kopieren und Austeilen. Außerdem entscheidest du, ob der Brief einen **GiroCode** bekommt oder nur die Überweisungsdaten. LeDoK merkt sich deine Wahl je Liste.
- **Dienste:** Unter **Listen → Dienste** verteilst du Klassendienste wie Tafeldienst, Austeildienst oder Blumendienst reihum an alle Kinder, jede Woche, alle zwei Wochen oder jeden Schultag. LeDoK rechnet selbst aus, wer dran ist, und lässt die Dienste nach jedem Durchlauf weiterrücken, damit jedes Kind mal jeden Dienst hat. Du kannst die Reihenfolge auslosen, einzelne Kinder pausieren lassen und für eine Runde Kinder tauschen. **Aushang drucken** druckt den Plan in großer Schrift für die Klasse. Auf **Heute** zeigt die Karte **Dienste**, wer dran ist, und nennt für fehlende Kinder eine Vertretung.
- Im neuen Reiter **Klassenbuch** führst du das Klassenbuch deiner Klasse. Die Woche zeigt Montag bis Freitag mit den Stunden aus deinem Stundenplan. Zu jeder Stunde trägst du Fach, Thema, Hausaufgabe und eine Bemerkung ein, zu jedem Tag eine Bemerkung wie „Wandertag“. Wer gefehlt hat, übernimmt LeDoK aus den Fehltagen. Mit **Woche drucken** bekommst du die Klassenbuchseite zum Abheften.
- Jede Stunde verknüpfst du mit den passenden **Lernzielen aus dem LehrplanPLUS**: anklicken, suchen oder mit „wie letzte Stunde“ übernehmen. Auf Wunsch werden sie gleich ★ aktuelles Unterrichtsthema und erscheinen in der Beobachtung.
- Unter **Klassenbuch → Lernziele** siehst du je Fach, welche Kompetenzerwartungen im Schuljahr oder Halbjahr schon behandelt wurden, wie oft und wann zuletzt, was noch offen ist und bei wie vielen Kindern du dazu schon etwas bewertet hast. Die Übersicht kannst du drucken.
- Auf **Heute** zeigt die Karte **Klassenbuch** die Stunden des Tages. Ein Klick öffnet den Eintrag.
- **Auslosen:** Unter **Listen → Auslosen** ziehst du mit einem Klick ein oder mehrere Kinder, bildest zufällige **Gruppen** (eine Anzahl Gruppen oder Kinder je Gruppe) oder lost eine **Reihenfolge** aus. Mit „gerecht ziehen“ kommt jedes Kind einmal dran, bevor eine neue Runde beginnt, und wer heute fehlt, wird übersprungen. Eigene Los-Listen enthalten die ganze Klasse, ausgewählte Kinder oder eigene Lose wie Stationen und Aufgaben. Die **Großanzeige** zeigt den Namen groß für Beamer oder Tafel, die Leertaste zieht. Schnell erreichbar über **🎲 Auslosen** auf **Heute** oder die Schnellsuche.
- Unter **Hilfe → Über LeDoK** gibt es nach einem Update den Knopf **Zur vorherigen Version zurück**. Hat ein Update einen Fehler, kehrst du damit zur Version davor zurück; deine Daten bleiben erhalten und werden vorher gesichert. Die fehlerhafte Version bietet LeDoK dann nicht mehr an, erst die nächste. Der Knopf erscheint, sobald dein Rechner einen neuen Installer bekommen hat.
- Unter **Listen → Klassenrat** begleitet LeDoK euren **Klassenrat**. Im **Briefkasten** sammelst du die Anliegen der Kinder („Ich lobe …“, „Mich stört …“, „Ich wünsche mir …“), auf Wunsch mit gedruckten Zetteln zum Ausfüllen. **Neue Sitzung** übernimmt sie als Tagesordnung und verteilt Leitung, Protokoll, Zeitwache und Regelwache reihum an die Kinder, die da sind. Die Sitzung führt durch positive Runde, Rückblick auf frühere Beschlüsse, Anliegen mit Beschluss, Zuständigen und Frist, Abstimmungen und ein Blitzlicht. Das **Protokoll** druckst du mit Unterschriftsfeldern, die Beschlüsse als **Aushang** für die Klassenzimmerwand.
- **Umfragen:** Die Klasse stimmt per Handzeichen, jedes Kind einzeln oder geheim mit gedruckten **Stimmzetteln** ab, wahlweise mit Ja oder nein, Daumen, Stimmungsbarometer oder eigenen Möglichkeiten. **Groß zeigen** zeigt das Ergebnis ohne Namen an Tafel oder Beamer, und du kannst dort direkt mitzählen. Das Ergebnis einer Abstimmung übernimmst du mit einem Klick als Beschluss.
- Auf **Heute** erinnert die Karte **Klassenrat** an eine Sitzung am selben Tag, an Anliegen im Briefkasten und an fällige Beschlüsse.

## 1.1.2 (Beta)

**Neu**
- Im neuen Reiter **Listen** sammelst du **Geld** ein oder hakst Rückmeldezettel und Unterschriften ab. Bei Geldlisten trägst du je Kind „bar“, „überwiesen“ oder „erlassen“ ein und siehst, wie viel schon da ist und wer noch fehlt. Für alle, die noch nicht bezahlt haben, druckst du **Zahlungsbriefe** an die Eltern. Ist unter **Klassenkasse** eine Bankverbindung eingetragen, steht auf dem Brief ein **GiroCode**: Die Eltern scannen ihn mit der Banking-App, Betrag und Verwendungszweck sind dann schon ausgefüllt.
- Unter **Listen → Klassenkasse** führst du das **Kassenbuch** der Klasse mit Einnahmen, Ausgaben und Belegnummern. Das Geld aus den Sammellisten wird automatisch gebucht, der Kassenstand läuft mit. Das Kassenbuch kannst du für den Elternbeirat drucken.
- **Fehltage:** Auf **Heute** tippst du unter „Wer fehlt heute?“ die Kinder an, die fehlen. Ein zweiter Klick ändert die Angaben (teilweise, unentschuldigt, Bemerkung). Wer fehlt, zählt beim Fokustag nicht mit und ist in Erfassen und auf der Kind-Seite markiert. Unter **Listen → Fehltage** siehst du die Summen je Kind für das Halbjahr, zum Beispiel für das Zeugnis, und kannst sie drucken.
- **Stundenplan:** Unter **Einstellungen → Stundenplan** trägst du die Fächer je Stunde ein, auf Wunsch mit Uhrzeiten. Auf **Heute** zeigt LeDoK dann die Stunden des Tages, hebt die laufende Stunde hervor und schlägt passende ★-Themen zum Beobachten vor. „beobachten“ öffnet das Fach direkt in der Beobachtung.

**Geändert**
- Auf kleineren Bildschirmen stehen die Reiter jetzt in einer eigenen Zeile unter dem Logo, damit keiner abgeschnitten wird.
- Findet „Jetzt suchen“ kein Update, nennt LeDoK jetzt die durchsuchten Ordner und den Grund, warum eine Datei abgelehnt wurde oder ein Ordner nicht lesbar war. Auf dem Mac fragt LeDoK beim ersten Mal um Erlaubnis für den Download-Ordner (ab dem nächsten Installer).

## 1.1.1 (Beta)

**Neu**
- Auf der Seite **Heute** zeigt oben der Balken **Dein Tag**, wie viele Kinder von Fokustag und Fokuswoche du heute schon erfasst hast. Ist alles erledigt, wird er grün. Wer ihn nicht möchte, blendet ihn mit „ausblenden“ aus und holt ihn oben rechts mit „Tagesfortschritt einblenden“ zurück.
- In der **Hilfe** lädst du mit **Bedienungsanleitung (Word)** die ausführliche Bedienungsanleitung mit Bildern als Word-Datei herunter. Sie passt immer zu deiner LeDoK-Version und kommt mit jedem Update neu mit. Du findest sie auch über die Schnellsuche.

## 1.1.0 (Beta)

**Neu**
- Unter **Einstellungen → Daten & Sicherheit** gibt es die **Datenprüfung**. Sie findet Bewertungen, Notizen, Texte und Förderpläne, die zu keinem Kind oder Thema mehr gehören, und räumt sie auf Wunsch auf. Vorher legt LeDoK automatisch eine Sicherung an.
- Unter **Einstellungen → Dokumente → Druckbild** stellst du für alle Ausdrucke die **Schriftgröße** (klein bis sehr groß) und die **Schriftart** (mit oder ohne Serifen) ein. Auf Wunsch druckt LeDoK Logo und Diagramme in **Graustufen**, das spart Farbe am Schulkopierer.
- **Schnellsuche:** Mit Strg+K (Mac: ⌘K) oder dem Knopf ⌕ oben findest du ein Kind, ein Thema oder eine Einstellung und springst direkt hin.
- **Druckvorschau:** Vor jedem Druck zeigt LeDoK eine Vorschau der Seiten. Erst mit „Drucken …“ öffnet sich der Druckdialog.
- **Förderpläne:** Unter **Kind → Förderplan** hältst du Ausgangslage, Ziele, Maßnahmen, Zuständige, Termine und den Stand der Überprüfung fest. Mit einem Klick übernimmst du Übungsfelder und Ziele aus dem LEG-Bogen. Der Plan wird mit Briefkopf gedruckt, alle Förderpläne der Klasse druckst du unter **Export** auf einmal.
- Im **Sammelexport** gibt es den **LEG-Planer**. Dort trägst du für jedes Kind Datum und Uhrzeit des Gesprächs ein oder lässt die Termine fortlaufend vergeben, zum Beispiel alle 20 Minuten mit 5 Minuten Pause. Daraus druckst du **Einladungen für die Eltern** mit Abschnitt zum Zurückgeben und eine **Terminliste**. Das Datum steht auch auf dem LEG-Bogen. Ein Haken zeigt, welche Gespräche schon geführt sind.
- Den Text der Einladung passt du unter **Einstellungen → Dokumente** an, mit Vorschau. Der neue Platzhalter {Termin} gilt auch in Freitext-Abschnitten des LEG-Bogens.
- Unter **Einstellungen → Dokumente** gibt es einen **Briefkopf der Schule**: Logo, Anschrift und eine Fußzeile. Du legst fest, ob er auf LEG-Bögen, Berichten oder Listen erscheint.
- Den **LEG-Bogen** baust du dort aus Abschnitten zusammen. Du schaltest Abschnitte ein und aus, benennst sie um und änderst ihre Reihenfolge. Eigene **Freitext-Abschnitte** können Platzhalter wie {Vorname}, {Datum} oder {Stärken} enthalten und Schreiblinien bekommen. Eine Vorschau zeigt sofort, wie der Bogen aussieht.
- Für den LEG-Bogen kannst du **mehrere Vorlagen** anlegen, zum Beispiel eine kindgerechte für Jahrgangsstufe 1. Jede Vorlage gilt für die Jahrgangsstufen, die du auswählst, für alle anderen Kinder gilt die Standardvorlage. Beim Drucken kannst du auch eine andere Vorlage wählen.
- Vorlagen lassen sich als Datei (**.ledok-vorlage**) **exportieren und importieren**, auf Wunsch mit dem Briefkopf der Schule. So druckt das ganze Kollegium den gleichen LEG-Bogen. Schülerdaten sind in der Datei nicht enthalten.
- Arbeiten Klassenlehrkraft und Fachlehrkraft am selben Rechner mit je einem eigenen LeDoK, braucht es für die Rückmeldung keinen USB-Stick mehr. Das LeDoK der Fachlehrkraft legt ihre Bewertungen verschlüsselt bereit, und dein LeDoK bietet sie beim Öffnen zum Übernehmen an. Deine eigenen Bewertungen bleiben unberührt.
- Werte, in denen Bewertungen einer Fachlehrkraft stecken, tragen ein kleines Kürzel mit ihrem Namen.
- Bevor LeDoK Daten löscht, eine Sicherungskopie einspielt oder ein neues Schuljahr beginnt, legt es automatisch eine Sicherung an. Zum Löschen tippst du zur Bestätigung „LÖSCHEN“ ein.
- Die Desktop-App speichert deine Daten in einer eigenen Datei auf dem Rechner. Beim Schließen legt sie einmal am Tag eine Sicherung im Ordner **LeDoK-Sicherungen** an.
- Die Beispielklasse ist beim Anlegen nicht mehr vorausgewählt. Solange sie da ist, zeigt ein Hinweis oben, wie du sie mit einem Klick wieder entfernst.
- Die Desktop-App sucht selbst nach neuen Versionen: beim Start, nach der Anmeldung und stündlich im Download-Ordner und in einem Update-Ordner, den du unter **Version … → Update-Ordner wählen …** festlegst (z. B. Schulserver oder Stick). Findet sie eine neuere Update-Datei, fragt sie „Update … verfügbar – jetzt einspielen?“. Eingespielt wird nur, wenn du zustimmst.
- Der LeDoK-Admin kann unter **LeDoK-Admin → Online nach Updates suchen** erlauben, dass die Desktop-App höchstens zweimal am Tag bei GitHub nach einer neuen Version fragt. Das ist ausgeschaltet, bis die Schule es einschaltet. Alle Lehrkräfte sehen den Status unter **Daten & Sicherheit**.

**Geändert**
- Der Aufbau des LEG-Bogens ist von **Textbausteine** nach **Dokumente** umgezogen. Deine bisherigen Überschriften und Einstellungen werden übernommen.
- Fragen und Hinweise erscheinen in LeDoK-eigenen Fenstern statt in Browser-Meldungen.
- Gespeicherte Daten sind deutlich kleiner. Ältere LeDoK-Versionen können neue Sicherungskopien deshalb nicht öffnen.
- Wenn du dein Passwort änderst, verschlüsselt LeDoK die Daten mit einem neuen Schlüssel.

**Behoben**
- Wenn sich LeDoK automatisch sperrt, geht ein angefangener Text (Notiz, Bericht, LEG) nicht mehr verloren.
- Ist LeDoK in zwei Fenstern offen, überschreibt ein Fenster nicht mehr still die Arbeit des anderen.
- Dateien von Kolleginnen und Kollegen (Fachpakete, Rückmeldungen) werden vor dem Übernehmen geprüft. Fehlerhafte Einträge werden übersprungen.
- Ein fremder Schulschlüssel kann den Schulschlüssel deiner Schule nicht mehr unbemerkt ersetzen.

## 1.0.0 (Beta)

Erste Testversion für den Einsatz im Kollegium.

**Neu**
- Neben der Versionsnummer steht „Beta“. So ist sichtbar, dass es sich um eine Testversion handelt.
- Über „Version …“ unten rechts, im Menü **Hilfe** und in der Hilfe unter „Wenn etwas nicht klappt“ gibt es jetzt **Problem melden …**. Du beschreibst kurz, was passiert ist, und speicherst den Bericht als Datei oder kopierst ihn in eine Mail. Der Bericht enthält Version, Betriebssystem und die letzten Fehlermeldungen, aber keine Schülerdaten. LeDoK selbst versendet nichts.
