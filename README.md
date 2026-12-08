# Handball Scoring App

Torwart-Statistik fürs iPad. Pro Wurf erfasst du die Abwurfposition auf dem Feld, die Werferin, die Torzone und ob der Ball gehalten wurde, ins Tor ging oder vorbei. Die Auswertung zeigt eine Gesamtübersicht und das Wurfbild jeder einzelnen Spielerin.

Die App ist eine reine Web-App ohne Server. Sie läuft auf GitHub Pages, lässt sich auf dem iPad zum Home-Bildschirm hinzufügen und funktioniert danach auch offline.

## Neu in Version 1.5

- **1.5.1:** „Sicherung laden“ funktioniert wieder, wenn die Sicherung andere Torhüterinnen enthält als die App. Vorher blieb die Anzeige danach bis zum Neustart hängen.
- **Nachbereitung (am Laptop):** Neuer Bereich neben Erfassen und Auswertung. Du wählst den Ordner mit den Clips eines Spiels, und die App ordnet sie automatisch den Würfen zu. „Meier_3.mp4“ ist der 3. Wurf von Meier, die Namen kommen aus dem Kader. Du kannst nach Werferin, Torhüterin, Position und Ergebnis filtern. Die Clips spielst du in ¼×, ½× oder 1× ab, auf Wunsch in Schleife oder automatisch weiter zum nächsten Wurf. Mit Tasten: ↑ ↓ wechselt den Wurf, die Leertaste startet und pausiert, Komma und Punkt gehen ein Einzelbild weiter oder zurück. Die Videos bleiben auf dem Rechner, nichts wird hochgeladen.
- **Clip-Ordner merken:** In Chrome und Edge merkt sich die App den Ordner für jedes Spiel. Nach einem Neustart öffnet er sich von selbst oder mit einem Klick auf „Ordner öffnen“. Safari und Firefox können das nicht, dort wählst du den Ordner nach einem Neustart neu.
- **Zuordnung korrigieren:** Stimmt ein Clip nicht, wählst du über dem Video bei „Clip“ die richtige Datei oder „Kein Clip – beim Zählen überspringen“. Dann rücken die späteren Clips dieser Spielerin einen Wurf weiter. Ein überzähliger Clip lässt sich unter „Zuordnung prüfen“ ignorieren. Alle Korrekturen werden mit dem Spiel gespeichert und abgeglichen, und dort kannst du sie auch wieder zurücknehmen.
- **Abgleich über GitHub:** Die Spiele werden automatisch zwischen iPad und Laptop abgeglichen, sobald Internet da ist. Sie liegen dann als Dateien in einem privaten Repository. Haben beide Geräte dasselbe Spiel geändert, bleiben beide Änderungen erhalten. Die Einrichtung findest du unter Spiele & Team → „Abgleich über GitHub“: Repository und Zugangsschlüssel eintragen. Der Schlüssel bleibt nur auf dem jeweiligen Gerät.

## Neu in Version 1.4

- **Kader der Gegnerinnen:** Zu jeder Rückennummer lassen sich Nachname und Vorname eintragen. Den Kader öffnest du beim Erfassen über „Kader“ (neben „+ Nr.“) oder unter Spiele & Team → Aktuelles Spiel → „Kader bearbeiten“. Spielerinnen kannst du einzeln eintragen oder als Liste einfügen, eine Zeile pro Spielerin: „8 Meier Anna“, „8 Meier, Anna“ oder aus Excel kopiert. Bei einem Rückspiel übernimmst du den Kader aus dem früheren Spiel. Die Namen erscheinen beim Erfassen, unter „Pro Spielerin“, im Bild-Export und als Spalte „Name“ im Excel- und CSV-Export.
- **Hinweis bei Torserien gegen eine Torhüterin:** Beim 6. Tor in Folge ohne Parade erscheint ein roter Hinweis mit dem Zeitpunkt ihrer letzten Parade. Ein Knopf wechselt direkt zur anderen Torhüterin.
- **Hinweis bei Torserien einer Werferin:** Beim 3. Tor derselben Spielerin ohne Parade erscheint ein oranger Hinweis, der zeigt, woher ihre Tore kamen. Ein Knopf führt zu ihrem Wurfbild.
- **So wird gezählt:** seit der letzten Parade, über das ganze Spiel. Ein Wurf vorbei beendet die Serie nicht. Die Hinweise liegen über der Kopfleiste, das Spielfeld bleibt frei. Sie verschwinden nach 30 Sekunden oder mit „OK“. Solange eine Serie läuft, zeigt ein roter Punkt mit der Torzahl an der Torhüterin oder an der Rückennummer, wie viele Tore es sind. Wird das Tor zurückgenommen, verschwindet auch der Hinweis.
- **Einstellungen:** Unter Spiele & Team → „Hinweise im Spiel“ kannst du beide Grenzen ändern oder die Hinweise ganz ausschalten.

## Neu in Version 1.3

- **3D-Tor beim Erfassen für alle Positionen:** Das Tor steht zuerst frontal da und dreht sich nach dem Antippen der Wurfposition in Richtung der Werferin, auch bei Kreis und 7-Meter. Aus der Mitte entspricht die Drehung dem echten Winkel. Zu den Außen hin dreht es weniger stark, damit alle Zonen gut antippbar bleiben. Das Tor nutzt den freien Platz rechts und ist größer als vorher. Die Zonen neben dem Tor sind mit „drüber“ und „vorbei“ beschriftet. „Flach“ schaltet auf das normale Raster um.
- **Torwinkel auf dem Feld für jede Position:** Ein Keil vom Wurfpunkt zu den Pfosten zeigt den sichtbaren Torwinkel in Grad.
- **Auswertung „Außen & Rückraum in 3D“:** Die 3D-Karte gibt es jetzt auch für Rückraum links, Mitte und rechts. Bei RL und RR zeigt die Tabelle kurze und lange Ecke, bei RM links, Mitte und rechts. Unter „Pro Spielerin“ zeigt ein Tipp auf RL, RM oder RR ihr Wurfbild in 3D. „Als Bild“ übernimmt die gewählte Position.
- **Wurftrail in allen Ansichten:** Die Flugbahnen sind jetzt auch in „Sicht Werferin“ zu sehen. Sie beginnen blass an der Hand und werden bis ins Ziel kräftig.
- **Excel:** Die Spalten „Tore kurze Ecke“ und „Tore lange Ecke“ gibt es jetzt auch für Rückraum links und rechts.

## Neu in Version 1.2

- **3D-Tor für Außenwürfe:** Bei Linksaußen und Rechtsaußen zeigt die Erfassung das Tor schräg aus Sicht der Werferin, mit kurzer und langer Ecke. Auf dem Feld erscheint der sichtbare Torwinkel in Grad. Die Auswertung hat die Karte „Außenwürfe in 3D“ mit den Ansichten „Sicht Werferin“, „Schräg“ und „Von oben“ (seitlich ziehen dreht das Tor) und eine Tabelle Tore je Ecke und Höhe.
- **Neue Situationen:** „1vs1“ und „Schlag-Hüftwurf“ unter dem Feld, kombinierbar mit jeder Position.
- **Rückgängig in Schritten:** Jeder Tap auf „Rückgängig“ nimmt nur den letzten Schritt zurück. Nach dem Speichern holt er den Wurf mit allen Eingaben zurück, danach Torzone, Werferin, Situation und Position einzeln.
- **Grafik als Bild:** „Als Bild“ in der Auswertung erstellt ein PNG mit Feld, Wurfbild, 3D-Tor und Kennzahlen. „Bild speichern“ öffnet auf dem iPad das Teilen-Menü mit „Bild sichern“ (Fotos).
- **Excel pro Position:** „Excel“ erstellt eine .xlsx-Datei mit den Blättern Positionen, Werferinnen je Position, Torzonen und Alle Würfe. Bild und Excel folgen den Filtern der Auswertung.

## Überblick

Die App bekommt eine eigene Adresse auf GitHub Pages. Auf dem iPad startest du sie dann wie eine normale App vom Home-Bildschirm, auch ohne Internet in der Halle. Die Einrichtung dauert etwa 20 Minuten und geht am einfachsten an einem Computer.

| Datei oder Ordner | Wofür |
| --- | --- |
| `index.html` | Startseite der App |
| `app.js`, `app.css` | Programm und Gestaltung |
| `sw.js` | macht die App offline nutzbar |
| `manifest.webmanifest`, `icons/` | Name und Symbol auf dem Home-Bildschirm |
| `fonts/` | Schriften, lokal mitgeliefert, ohne Verbindung zu Google |
| `README.md` | diese Anleitung |

Die Spieldaten liegen in der Web-App nur auf dem iPad, nicht auf GitHub und nicht in einer Cloud. Einen Abgleich zwischen mehreren Geräten gibt es in dieser Version nicht. Deshalb hat die App eine Datensicherung.

## Schritt 1–3: Auf GitHub hochladen

Die Oberfläche von GitHub ist englisch, die Knopfnamen stehen deshalb im Original.

1. **Konto anlegen:** Auf [github.com](https://github.com) mit **Sign up** ein kostenloses Konto erstellen.
2. **Repository anlegen:** Oben rechts auf **+** und dann **New repository**.
    - Repository name: zum Beispiel `handball-scoring`
    - **Public** wählen. Mit dem kostenlosen Konto funktioniert GitHub Pages nur für öffentliche Repositories. Darin liegt nur der Programmcode, keine Spieldaten.
    - „Add a README file“ nicht anhaken.
    - **Create repository** klicken.
3. **Dateien hochladen:**
    - Das ZIP auf dem Computer entpacken. Es entsteht der Ordner `handball-scoring-app`.
    - Im Repository auf **Add file** und dann **Upload files** klicken. Bei einem leeren Repository steht dort der Link „uploading an existing file“.
    - Den Ordner öffnen, **alles darin markieren** (Dateien und die Ordner `fonts` und `icons`) und ins Browserfenster ziehen. Nicht den Ordner selbst hineinziehen.
    - „Commit directly to the main branch“ ausgewählt lassen und **Commit changes** klicken.

Zur Kontrolle: Auf der Projektseite stehen `index.html`, `app.js` und die Ordner `fonts` und `icons` direkt in der Liste.

## Schritt 4: GitHub Pages einschalten

1. Im Repository oben auf **Settings** klicken.
2. Links unter „Code, planning, and automation“ auf **Pages** klicken.
3. Unter „Build and deployment“ bei **Source** die Option **Deploy from a branch** wählen.
4. Bei **Branch** `main` auswählen, daneben `/ (root)` stehen lassen, dann **Save**.
5. Ein bis zwei Minuten warten und die Seite neu laden. Oben erscheint „Your site is live at …“ mit dem Knopf **Visit site**.

Die Adresse lautet `https://BENUTZERNAME.github.io/handball-scoring/`.

## Schritt 5: Auf dem iPad installieren

1. Auf dem iPad **Safari** öffnen und die Adresse aus Schritt 4 aufrufen.
2. Auf das Teilen-Symbol tippen (Quadrat mit Pfeil nach oben). Ist es nicht zu sehen, über die drei Punkte „…“ neben der Adresse und dann **Teilen**.
3. **Zum Home-Bildschirm** wählen.
4. Falls der Schalter **Als Web-App öffnen** erscheint, eingeschaltet lassen. Dann **Hinzufügen**.
5. Die App einmal mit Internet vom Home-Bildschirm starten. Danach liegt sie komplett auf dem iPad.

Starte die App ab jetzt immer über das Symbol. Die installierte App und ein Safari-Tab mit derselben Adresse haben getrennte Speicher.

## Schritt 6: Spiele aus der Claude-Version übernehmen

Die Web-App startet leer. Bisherige Spiele holst du mit einer Sicherungsdatei herüber.

1. Die Sicherungsdatei aufs iPad legen, zum Beispiel per AirDrop oder in iCloud Drive in der Dateien-App.
2. Die Web-App vom Home-Bildschirm öffnen und auf dem Startbildschirm **Sicherung laden** tippen. Später findest du den Knopf oben links im Spielnamen ▾ unter **Datensicherung**.
3. Die Datei auswählen. Die App meldet zum Beispiel „Sicherung geladen: 1 neues Spiel, 0 aktualisiert, 0 schon vorhanden.“

Spiele, die du noch in der Claude-Version erfasst, holst du genauso: dort unter Spiele & Team → Datensicherung → **Sicherung speichern**, dann in der Web-App laden. Doppelte Spiele entstehen nicht. Ein vorhandenes Spiel wird nur ersetzt, wenn die Sicherung eine neuere Fassung enthält.

Spiele aus der Testversion (https://surri8.github.io/Wurfbild-Test/) holst du genauso: dort **Sicherung speichern**, hier **Sicherung laden**. Die Testversion gleicht in einen eigenen Ordner `test/` ab, ihre Spiele erscheinen in der App deshalb nicht von selbst.

## Im Alltag

**Datensicherung:** Löschst du das App-Symbol vom Home-Bildschirm, sind die Spiele weg. Speichere deshalb nach jedem Spiel eine Sicherung: Spielname ▾ → Datensicherung → **Sicherung speichern** → im Teilen-Fenster **In Dateien sichern**, am besten in iCloud Drive. Die App zeigt das Datum der letzten Sicherung an.

**Updates:** Eine neue Version bekommst du als neues ZIP. Alle Dateien daraus wie in Schritt 3 hochladen und die vorhandenen überschreiben. Danach die App auf dem iPad mit Internet öffnen, ganz schließen und noch einmal starten. Die Versionsnummer steht unten im Fenster „Spiele & Team“. Deine Spiele bleiben bei Updates erhalten.

**Adresse beibehalten:** Die Spiele hängen an der Adresse der App. Benenne das Repository und deinen GitHub-Namen deshalb nicht um. Sonst startet die App leer und du musst die letzte Sicherung laden.

**Datenschutz:** Die App lädt nichts von fremden Servern, auch keine Schriften oder Statistik-Dienste. Spieldaten verlassen das Gerät nur, wenn du selbst eine Sicherung oder einen CSV-Export teilst, oder wenn du den Abgleich über GitHub einrichtest. Dann gehen sie nur in dein eigenes privates Repository. Videos werden nie hochgeladen.

## Wenn etwas nicht klappt

| Problem | Lösung |
| --- | --- |
| Die Adresse zeigt „404“ | Pages braucht nach dem Einschalten bis zu 10 Minuten. Prüfen, dass `index.html` direkt im Repository liegt und unter Settings → Pages `main` und `/ (root)` gespeichert sind. |
| Die Seite hat keine Gestaltung oder kein Symbol | Die Ordner `fonts` oder `icons` fehlen im Repository. Nachträglich hochladen. |
| Die App zeigt keine Spiele | Sie wurde in einem Safari-Tab statt über das Home-Symbol geöffnet, oder die Adresse hat sich geändert. Über das Symbol starten, sonst die letzte Sicherung laden. |
| Eine neue Version erscheint nicht | App mit Internet öffnen, ganz schließen und neu starten. Versionsnummer im Fenster „Spiele & Team“ prüfen. |
| Kein Teilen-Fenster bei „Sicherung speichern“ | iPadOS aktualisieren. Am Computer landet die Datei im Download-Ordner. |
| Der Bildschirm geht im Spiel aus | Die App hält den Bildschirm wach, wo iPadOS das erlaubt. Sonst unter Einstellungen → Anzeige & Helligkeit → Automatische Sperre auf „Nie“ stellen. |

Schriften: Barlow und Saira Condensed, SIL Open Font License 1.1 (siehe `fonts/OFL.txt`).
