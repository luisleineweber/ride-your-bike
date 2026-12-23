# Current Slice - Expo SDK 54 compatibility

## Spec

- Downgrade the app from Expo SDK 57 to Expo SDK 54 so it can be opened in
  the currently available Expo Go release.

## Checklist

- [x] Align Expo, React Native, React, TypeScript, and Expo Status Bar versions
- [x] Refresh the npm lockfile and installed dependencies
- [x] Run Expo Doctor successfully

# Current Slice - Workout-Katalog aus externer Referenz neu kuratieren

## Spec

- Die bisherigen generischen strukturierten Workouts werden durch eine kleinere,
  abwechslungsreichere Auswahl ersetzt.
- Dauer, Belastungsprofil, Stresswerte und Kategorien orientieren sich an der
  öffentlich sichtbaren Workout-Auswahl von What's on Zwift?.
- Workout-Namen werden für Ride Your Bike neu formuliert und nicht übernommen.

## Checkliste

- [x] Referenzseite und relevante Workout-Gruppen prüfen
- [x] Strukturierten Katalog mit eigenen Namen und gemischten Profilen ersetzen
- [x] TypeScript prüfen und Diff auf versehentlich übernommene Namen kontrollieren
# Current Slice - Workout-Suche als eigener Screen

## Spec

- Die Workout-Uebersicht zeigt statt eines Suchfelds nur ein Lupen-Symbol oben rechts.
- Ein Tap auf die Lupe oeffnet einen eigenen Screen mit Suchleiste und allen Workouts als Liste.
- Der erste Plan-Block wird aus der Workout-Uebersicht entfernt; eigene Plaene bleiben im Tab erreichbar.

## Checkliste

- [x] Lupenbutton und Suchscreen umsetzen
- [x] Ersten Plan-Block entfernen
- [x] TypeScript und Web-Build pruefen

# Current Slice - Watt-Ziel als 0-bis-2000-W-Slider

## Spec

- Die Watt-Auswahl zeigt nur Leistungsstufen, ohne separate aktuelle Leistung oder doppelte Eingabe.
- Das Watt-Ziel lässt sich von 0 bis 2000 W in 5-W-Schritten über einen Slider einstellen.
- Die Slider-Leiste zeigt die FTP-Zonen als gleich breite farbliche Orientierungsbänder, während der Slider weiterhin den vollen Bereich abbildet.
- Die Wattzahl ist auf dem Home-Screen und im Freie-Fahrt-Dialog direkt anklickbar und öffnet eine Zahleneingabe.
- Die FTP lässt sich im Freie-Fahrt-Dialog schnell anpassen und aktualisiert die Zonen.
- Ein Press-Event darf nicht als Planname im Dialogtitel erscheinen.

## Checkliste

- [x] Fehlerhaften Dialogtitel beheben
- [x] Doppelte Leistungs- und aktuelle-Watt-Eingabe entfernen
- [x] 0-bis-2000-W-Slider mit 5-W-Schritten und Zonenfarben umsetzen
- [x] Direkte Watt-Eingabe und FTP-Schnellbearbeitung ergänzen
- [x] TypeScript, Web-Export und Diff-Prüfung ausführen

# Current Slice - Home-Interaktionen und Trainerstatus schärfen

## Spec

- Workout-Einstiege auf dem Home-Screen sind klickbar und führen in die passende Katalogansicht.
- Geräte- und Messwertstatus werden auch ohne Farbe eindeutig als verbunden, getrennt oder nicht verfügbar beschrieben.
- Die Watt-Steuerung unterstützt direkte Eingabe, Gedrückthalten und die Übernahme der aktuell getretenen Trainerleistung.
- Die Primäraktion bleibt ruhig und benennt klar, dass sie die freie Fahrt konfiguriert.

## Checkliste

- [x] Home-Navigation und klickbare Workout-Auswahl umsetzen
- [x] Offline-/Disconnected-Zustände und Screenreader-Zusammenfassungen ergänzen
- [x] Watt-Stepper, direkte Eingabe und aktuelle Trainerleistung ergänzen
- [x] TypeScript, Web-Export und Browser-Prüfung ausführen

# Current Slice - README und Repository-Metadaten

## Spec

- Eine README beschreibt den aktuellen Funktionsumfang, die lokale Einrichtung, die Architektur und die Roadmap.
- Das öffentliche GitHub-Repository erhält eine passende Kurzbeschreibung und Themen.

## Checkliste

- [x] README erstellen
- [x] TypeScript prüfen
- [x] GitHub-Metadaten mit `gh` aktualisieren und kontrollieren

# Current Slice - Workout-Detailansicht

## Spec

- Ein Tap auf ein Workout in einer Kategorie öffnet eine eigene Detailseite.
- Die Detailseite zeigt Titel, große Intervallvorschau, Startaktion, Workout-Fakten und eine ausgeschriebene Segmentliste.
- Der Autor wird für den lokalen Katalog als `Ride Your Bike` angezeigt.

## Akzeptanzkriterien

- [x] Jede Workout-Zeile in der Kategorieansicht öffnet das passende Workout.
- [x] Die Detailseite ist auf schmalen und breiten Ansichten lesbar und ohne horizontales Scrollen bedienbar.
- [x] Dauer, Segmentanzahl, Autor, große Vorschau und Segmenttypen mit Sekunden sind sichtbar.
- [x] TypeScript-Check und Web-Build sind erfolgreich.

## Checkliste

- [x] Navigation und Workout-Daten erweitern
- [x] Detailansicht umsetzen
- [x] TypeScript und Web-Build prüfen

# Current Slice - Gezielt eingesetztes Motion-Feedback

## Spec

- Interaktive Hauptaktionen geben beim Drücken unmittelbar, aber zurückhaltend Feedback.
- Bestehende Screen- und Bottom-Sheet-Übergänge bleiben räumlich klar und schnell.
- Häufige Live-Daten und Navigation erhalten keine dekorative Animation.

## Akzeptanzkriterien

- Watt-Stepper, Freie Fahrt, Watt-Presets und Geräteaktionen skalieren beim Pressen subtil.
- Die Bewegung respektiert `prefers-reduced-motion` beziehungsweise die System-Einstellung.
- TypeScript und Web-Export sind erfolgreich.

## Checkliste

- [x] Wiederverwendbares Press-Feedback umsetzen
- [x] Hauptaktionen damit versehen
- [x] TypeScript und Web-Export prüfen

# Ride Your Bike – Aufbauplan

## Aktueller Slice - FTP- und Herzfrequenzprofil

### Spec

- Trainingsleistung wird im UI als Prozentsatz der persönlichen FTP angezeigt.
- Der Nutzer kann FTP und maximale Herzfrequenz im persönlichen Bereich ändern.
- Die Einstellungen werden im Browser lokal gespeichert und ohne Storage-API
  zumindest für die laufende Sitzung verwendet.

### Akzeptanzkriterien

- [x] FTP und maximale Herzfrequenz lassen sich in More > Personal settings
  bearbeiten und speichern.
- [x] Ziel- und Ist-Leistung, Zonen, Presets und Trainerziel verwenden die
  gespeicherte FTP als Grundlage.
- [x] Der Herzfrequenz-KPI verwendet die gespeicherte maximale Herzfrequenz.
- [x] TypeScript-Check und Web-Build sind erfolgreich.

## Produktziel

Eine Expo-/TypeScript-App für strukturierte Indoor-Bike-Workouts. Sie soll
vollständig mit simulierten Sensordaten entwickelbar sein und einen
austauschbaren Traineradapter besitzen. Die erste echte Traineranbindung läuft
kostenlos im Chrome/Edge-Browser unter Windows über Bluetooth FTMS; natives iOS
BLE ist ein späteres Auslieferungsziel.

## Akzeptanzkriterien für den ersten nutzbaren Schnitt

- Ein Workout kann aus einer lokalen `.zwo`-Datei geladen, gestartet,
  pausiert, fortgesetzt und beendet werden.
- Der Trainingsbildschirm zeigt aktuelle und Ziel-Leistung, Kadenz,
  Geschwindigkeit, verbleibende Intervallzeit und Workout-Fortschritt.
- `MockTrainer` liefert realistische, einstellbare Daten in Expo Go und im Web.
- Die App speichert abgeschlossene Trainings lokal und zeigt sie in einer
  Historie an.
- Die Benutzeroberfläche ist ohne Bluetooth nutzbar und funktioniert auf
  iPhone sowie im Desktop-Browser.
- Eine FTMS-fähige Trainerverbindung kann in Chrome/Edge unter Windows gelesen
  werden, ohne dass Workout- oder UI-Code angepasst werden muss.

## Architekturentscheidungen

### Technische Basis

- Expo + TypeScript als ein gemeinsames Projekt für iPhone und Web.
- Domänenlogik ist plattformunabhängig und darf weder Web-Bluetooth noch
  React-Native-BLE direkt importieren.
- Der aktive Adapter wird über eine kleine Factory beziehungsweise einen
  Provider gewählt: `mock` in Expo Go, `web-ftms` im unterstützten Browser,
  später `native-ftms` im Development Build.
- Workout- und Ergebnisdaten bleiben zunächst lokal auf dem Gerät. Cloud-Sync,
  Accounts, Live Activities und soziale Funktionen gehören nicht zum MVP.

### Vorgesehene Modulgrenzen

```text
src/
  domain/
    trainer.ts          # Adapter-Vertrag und Messwerte
    workout.ts          # Workout-, Intervall- und Ergebnis-Typen
    workout-engine.ts   # Zeitsteuerung, Ziele, Pause/Fortsetzen
  trainers/
    mock-trainer.ts
    web-ftms-trainer.ts
    native-ftms-trainer.ts  # erst in Phase 5
  workouts/
    zwo-parser.ts
    workout-repository.ts
  history/
    history-repository.ts
  features/
    workout-player/
    trainer-connection/
    workout-library/
    history/
  app/
    providers/
```

### Trainer-Vertrag

```ts
export type TrainerMetrics = {
  power: number;
  cadence: number;
  speed: number;
  heartRate?: number;
};

export interface TrainerAdapter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  setTargetPower(watts: number): Promise<void>;
  setResistance(percent: number): Promise<void>;
  onMetrics(callback: (metrics: TrainerMetrics) => void): () => void;
}
```

`setTargetPower` und `setResistance` müssen Adapter-spezifisch eine klare,
benutzerfreundliche Fehlermeldung liefern, wenn der Trainer das Kommando nicht
unterstützt. Der Workout-Player bleibt dabei weiterhin funktionsfähig.

## Reihenfolge der Umsetzung

### Phase 0 – Gerätefähigkeit prüfen

- [ ] Trainer einschalten und durch Treten aktiv halten.
- [ ] In nRF Connect oder LightBlue nach `Fitness Machine Service` (`0x1826`)
  suchen.
- [ ] Vorhandene Characteristics dokumentieren, insbesondere `0x2AD2`,
  `0x2AD9` und `0x2ADA`.
- [ ] Ergebnis festhalten: FTMS vorhanden / nur Lesen möglich / keine FTMS-
  Unterstützung. Bei fehlendem FTMS vor weiterer BLE-Implementierung das
  Herstellerprotokoll identifizieren.

### Phase 1 – App-Grundgerüst und simuliertes Training

- [x] Expo-/TypeScript-Projekt anhand der vorhandenen Projektvorgaben
  initialisieren; vor der Wahl zusätzlicher Bibliotheken Rücksprache halten.
- [ ] Navigation für Start, Workout-Bibliothek, Workout-Player, Verbindung und
  Historie erstellen.
- [x] Domänentypen, `TrainerAdapter` und `MockTrainer` implementieren.
- [x] `MockTrainer` mit reproduzierbaren Watt-, Kadenz- und Geschwindigkeits-
  daten sowie Reglern für Testzustände ausstatten.
- [x] Workout-Engine mit Countdown, Intervallwechsel, Pause/Fortsetzen und
  sauberem Abschluss implementieren.
- [ ] Auf iPhone in Expo Go und im Desktop-Browser manuell prüfen.

### Phase 2 – Workouts und `.zwo`-Import

- [ ] Unterstützten `.zwo`-Teilumfang definieren und mit kleinen Beispiel-
  dateien absichern: Metadaten, Warmup, Cooldown, SteadyState, Ramp und
  Intervalle.
- [ ] Parser in ein neutrales internes Intervallmodell überführen.
- [ ] Lokalen Dateiimport und Workout-Bibliothek mit verständlichen
  Parserfehlern implementieren.
- [ ] Zielwatt pro Intervall im Player anzeigen und an den aktiven Adapter
  übergeben, wenn Steuerung verfügbar ist.
- [ ] Parser und Workout-Engine mit automatisierten Unit-Tests prüfen.

### Phase 3 – Aufzeichnung und Trainingshistorie

- [ ] Während eines Workouts Messwerte in einem begrenzten Intervall erfassen;
  keine ungebremste Speicherung pro Render-Zyklus.
- [ ] Ergebnis mit Dauer, Durchschnittsleistung, maximaler Leistung, Kadenz
  und Zeitreihe lokal speichern.
- [ ] Historie sowie Detailansicht mit Leistungsdiagramm erstellen.
- [ ] Verhalten bei App-Wechsel, Abbruch und unvollständigem Workout festlegen
  und testen.

### Phase 4 – Web Bluetooth / FTMS auf Windows

- [ ] Browser-Fähigkeit und sichere Ausführungskontext prüfen; bei fehlender
  Unterstützung wird nur `MockTrainer` angeboten.
- [ ] `WebFtmsTrainer` implementieren: Gerät auswählen, FTMS-Dienst anfordern,
  Verbindung aufbauen und trennen.
- [ ] Benachrichtigungen von `Indoor Bike Data` in `TrainerMetrics` parsen.
- [ ] Unterstützte Features über FTMS Machine Feature erkennen und im UI
  sichtbar machen.
- [ ] Steuerung in sicherer Reihenfolge implementieren: Control anfordern,
  Zielwatt/Resistance senden, Status und Fehler anzeigen.
- [ ] Mit dem echten Trainer in Chrome oder Edge unter Windows testen: Lesen
  zuerst, danach Zielwatt. Messwerte und Steuerbefehle gegen nRF Connect
  plausibilisieren.

### Phase 5 – Native BLE erst nach stabilem Web-FTMS

- [ ] `NativeFtmsTrainer` mit derselben Schnittstelle planen und die benötigte
  Native-BLE-Bibliothek vor Installation abstimmen.
- [ ] Zunächst auf Android in einem Expo Development Build umsetzen und den
  Adaptervertrag erneut verwenden.
- [ ] iOS erst mit verfügbarer macOS-Build-Möglichkeit einplanen; Development
  Build, Berechtigungen, Hintergrundverhalten und Signierung separat testen.
- [ ] Die Auswahl des Adapters pro Plattform zentral halten; keine FTMS-Logik
  in Screens duplizieren.

## Nicht Teil des MVP

- Dauerhaft installierte iOS-Version mit nativer Bluetooth-Verbindung
- Live Activities
- Cloud-Synchronisierung, Accounts und Mehrgeräte-Sync
- Herstellerprotokolle ohne FTMS
- Automatische Trainings-Uploads zu Drittanbietern

## Risiken und Leitplanken

- FTMS ist nicht gleichbedeutend mit ERG-Steuerung: Die tatsächlichen
  unterstützten Machine Features bestimmen, ob Zielwatt oder nur Resistance
  verfügbar ist.
- Web Bluetooth braucht einen kompatiblen Desktop-/Android-Browser und eine
  Nutzeraktion für die Geräteauswahl.
- Der Browser darf niemals als einzige Quelle für verlässliche Langzeit-
  Aufzeichnung angenommen werden; Unterbrechungen müssen sichtbar und sicher
  behandelbar sein.
- Zuerst Lesedaten stabilisieren; Steuerbefehle erst nach sichtbarer
  Verbindungs- und Fehlerbehandlung aktivieren.

## Definition der Phasenabschlüsse

- Phase 1 ist abgeschlossen, wenn ein simuliertes Workout auf iPhone und Web
  vollständig durchgespielt werden kann.
- Phase 2 ist abgeschlossen, wenn gültige `.zwo`-Dateien korrekt importiert
  und fehlerhafte Dateien erklärbar abgelehnt werden.
- Phase 3 ist abgeschlossen, wenn abgeschlossene Workouts nach einem App-
  Neustart in der Historie sichtbar bleiben.
- Phase 4 ist abgeschlossen, wenn ein konkret getesteter FTMS-Trainer unter
  Windows Messwerte liefert und – soweit unterstützt – Zielwatt annimmt.
- Phase 5 ist abgeschlossen, wenn derselbe Workout-Player einen nativen
  Adapter ohne fachliche Sonderpfade verwenden kann.

## Aktueller UI-Slice - mobile-first Home

### UI-Politur - kompakter Startscreen

#### Spec

- Das aktuelle Ziel bekommt mehr visuelle Struktur, der Übergang zur grünen
  Zielwatt-Aktion wird diagonal.
- Kadenz, Speed und Herzfrequenz werden als quadratische Karten mit einer
  kleinen Verlaufslinie dargestellt.
- Der Startscreen bleibt ohne Scrollen vollständig sichtbar.

#### Akzeptanzkriterien

- [x] Zielkarte zeigt eine klar lesbare, diagonal getrennte grüne Aktion.
- [x] Alle drei Live-Kennzahlen sind quadratisch und enthalten keine Balken.
- [x] Der Home-Tab verwendet keinen Scroll-Container und passt in den
  verfügbaren Viewport.

#### Checkliste

- [x] Home-Komponenten und Styles anpassen
- [x] TypeScript prüfen
- [x] Web-Build und Browser-Screenshot prüfen

### UI-Politur II - Watt-Auswahl und Live-Kurven

#### Spec

- Branding und Begrüßung werden auf eine kompakte Zeile reduziert.
- Das Watt-Ziel öffnet eine einfache Leistungsstufen-Auswahl mit Easy-Preset.
- Kadenz, Geschwindigkeit und Herzfrequenz erhalten weichere Verlaufskurven
  mit dezenter Flächenbetonung.
- Die Workout-Auswahl hält Überschrift und Karten als einen zusammenhängenden
  Block.

#### Akzeptanzkriterien

- [x] Kein LIVE-Badge und keine zweizeilige Begrüßungsüberschrift im Home.
- [x] Popup bietet Easy sowie auswählbare Watt-Stufen und übernimmt das Ziel.
- [x] Live-Karten zeigen eine ruhige Kurve statt Balken oder harter Zickzack-
  Segmente.
- [x] Home bleibt auf 390×844 und 411×1038 ohne Scrollen sichtbar.

#### Checkliste

- [x] Home-Copy und Watt-Popup anpassen
- [x] Verlaufskurven und Workout-Abstände überarbeiten
- [x] TypeScript und Web-Export prüfen

## Current Slice - Home an Designvorlage angleichen

### Spec

- Der Home-Screen übernimmt die großzügigere Hierarchie der aktuellen Designvorlage.
- Trainer und HF-Band erscheinen auf breiten Ansichten als eigene Status-Chips.
- Die Zielkarte nutzt die Aktion „Freie Fahrt“; Kennzahlen und Workout-Auswahl erhalten die größeren, ruhigeren Proportionen der Vorlage.
- Die Sparklines werden deutlich höher und bleiben als geglättete Flächenkurven ausgeführt.

### Checklist

- [x] Header, Begrüßung und Zielkarte an die Vorlage anpassen
- [x] KPI- und Workout-Karten skalieren
- [x] Höhere Sparklines visuell prüfen
- [x] TypeScript, Web-Export und Browser-Screenshots prüfen

### UI-Politur III - kompakter Header und ruhige Charts

#### Spec

- Header und Begrüßung stehen enger zusammen, das Verbindungs-Icon bleibt
  sichtbar, nimmt aber weniger Raum ein.
- Sparklines zeigen nur eine ruhige Kurve ohne Punktmarker.
- Der nächste Plan wird vorerst nicht auf dem Home-Screen angezeigt.

#### Checkliste

- [x] Header gruppieren und Fahrrad-/Verbindungs-Element kompakt setzen
- [x] Punktmarker aus den Sparklines entfernen und Kurven glätten
- [x] Nächsten-Plan-Karte aus dem Home entfernen
- [x] TypeScript und Browser-Snapshot prüfen

### Spec

- Die Geräteauswahl ist hinter dem Fahrrad-Icon im Header verborgen.
- Live-Kennzahlen laufen auch ohne gestartetes Workout über den Mock-Trainer.
- Zielwatt lässt sich schnell per +/- ändern oder in einem Detail-Popup mit bis
  zu fünf Intervallen planen.
- Die erste Navigation enthält Home, Workouts, Verlauf und Mehr.

### Akzeptanzkriterien

- [x] Home ist auf schmalen Screens einspaltig und ohne horizontales Scrollen.
- [x] Fahrrad-Icon öffnet eine Geräteauswahl mit Trainer und Herzfrequenzband.
- [x] Zielwatt +/- aktualisiert Anzeige und Mock-Trainerziel.
- [x] Zielwatt-Popup zeigt fünf editierbare Intervall-Slots und speichert die
  Planung sichtbar auf der Startseite.
- [x] Tab-Leiste wechselt zwischen Home, Workouts, Verlauf und Mehr.

### Checkliste

- [x] Produktkontext anlegen
- [x] Home-Screen implementieren
- [x] Geräte- und Watt-Interaktionen implementieren
- [x] Expo-Web-Build und Browser-Screenshot prüfen

## Current Slice - Home spacing and curves

### Spec

- Keep the greeting, target card, live metrics, and workout choices in a compact vertical rhythm.
- Center the large values in the three live metric cards.
- Render mini charts as smooth curves with the fill limited to the area below each curve.
- Give the workout choices a little more touch and reading space.

### Checklist

- [x] Remove distributed Home spacing and verify the rhythm
- [x] Center KPI values and enlarge workout cards
- [x] Replace chart segments with smooth SVG curves and area fills
- [x] Verify TypeScript and browser screenshot

## Current Slice - Workout catalog hierarchy

### Spec

- Workout-Katalog auf die Überschrift „Workouts“ reduzieren.
- Eigene Pläne und der spätere Archiv-Einstieg stehen vor den Katalogen.
- Collections für Alle, Structured Workouts und Herzfrequenz-Trainings anbieten.
- Structured Workouts über Kategorien filterbar machen; ein Workout darf mehrere Kategorien tragen.
- Collection-Switch auf Structured, Herzfrequenz und Deine Pläne reduzieren; Inhalte ohne doppelte Bereichsüberschriften zeigen.

### Checklist

- [x] Workout-Katalog strukturell neu aufbauen
- [x] Collection-Switch und Kategorie-Ordner mit Counts ergänzen
- [x] Browser-Darstellung und Ordner-Aufklappen verifizieren
- [x] TypeScript prüfen, sobald die parallel bearbeitete Geräteverwaltung wieder vollständig typisiert ist

## Current Slice - Kategorieansicht für Workouts

### Spec

- Kategorie-Ordner im Workout-Katalog sind eigenständige Touch-Ziele.
- Ein Ordner öffnet eine eigene Ansicht mit den passenden Intervallen statt sie im Katalog aufzuklappen.
- Jede Einheit zeigt Dauer, Belastung und eine kompakte Intervall-Vorschau.

### Checkliste

- [x] Ordnernavigation und Zurück-Aktion implementieren
- [x] Intervall-Auswahlliste mit Vorschauen gestalten
- [x] TypeScript und Web-Export prüfen

### Nacharbeit nach visueller Referenz

- [x] Intervallbalken als transparente, farbig umrandete Zonen ausführen
- [x] FTP-Linie direkt über der Vorschau ausrichten und Darstellung verdichten
- [x] TypeScript und Web-Export erneut prüfen

## Previous Slice - Settings und Geräteverwaltung

### Spec

- Geräteverwaltung als eigene, seitenartige Ansicht mit aktiven und zuletzt verwendeten Verbindungen anbieten.
- FTP und maximale Herzfrequenz direkt auf der Mehr-Seite über Slider bearbeiten und lokal speichern.
- Personalisierung mit Entfernung, Zeitformat, Standort und Display-Verhalten sichtbar machen.
- Apple Health und Strava als Export-Verbindungen am Ende der Seite vorbereiten.

### Checklist

- [x] Settings-Seite mit Training, Personalisierung und App-Verbindungen umsetzen
- [x] FTP-/Herzfrequenz-Regler mit bestehendem User-Settings-Storage verbinden
- [x] Geräteansicht mit aktiven und zuletzt verwendeten Verbindungen ergänzen
- [x] TypeScript und Web-Export prüfen

## Current Slice - Design Guide als Projektstandard

### Spec

- Designentscheidungen aus den bisherigen UI-Slices konsolidieren, Widersprüche bei Radien, Schatten, Touch-Zielen und responsivem Verhalten entfernen und den Guide in `AGENTS.md` verankern.

### Akzeptanzkriterien

- [x] Guide gegen `PRODUCT.md`, den aktuellen UI-Code und die abgeschlossenen UI-Slices geprüft
- [x] Verbindliche Mobile-, Zustands- und Accessibility-Regeln ergänzt
- [x] `AGENTS.md` verweist vor UI-Arbeiten auf `design-guide.md`
- [x] Markdown-Darstellung und betroffene Dateien geprüft
# Current Slice - Workout-Katalog nach ride-guides.md erweitern

## Spec

- Der strukturierte Katalog enthält für jeden der sieben Trainingstypen fünf
  passende Einheiten nach `ride-guides.md`.
- `Intervalle` bleibt ein zusätzlicher Filter; `Aerobic` wird als eigener Typ
  geführt und `Anaerobic` nicht als separater Katalogtyp verwendet.
- Dauer- und Intensitätsangaben sowie die Vorschauen passen zum beschriebenen
  Aufbau der Einheiten.

## Checkliste

- [x] Katalogkategorien und Einheiten ergänzen
- [x] TypeScript prüfen
- [x] Datenzählung und Web-Build prüfen
# Current Slice - Verlauf als echte Trainingshistorie

### Spec

- Abgeschlossene Trainings werden aus einer gemeinsamen Ergebnisquelle gelesen und nach Monaten gruppiert.
- Der aktuelle Monat ist geöffnet, ältere Monate sind standardmäßig eingeklappt.
- Monats- und Alltime-Summaries enthalten Zeit, Distanz, Fahrten und Durchschnittsleistung.
- Jede Trainingszeile öffnet eine Abschlussansicht mit Herzfrequenz-, Leistungs- und Intervall-Diagramm.
- Abgebrochene, unvollständige und fehlerhafte Ergebnisse werden nicht angezeigt; neue Nutzer sehen einen erklärenden Empty State.

### Checkliste

- [x] Ergebnisdomain und Filter für abgeschlossene Trainings ergänzen
- [x] History-Liste, Monatsgruppen und Summaries implementieren
- [x] Trainingsabschluss mit Linien- und Säulendiagrammen ergänzen
- [ ] TypeScript, Web-Build und Browser-Snapshot prüfen

# Current Slice - Einstellungen ZustÃ¤nde und Datenkontrolle

### Spec

- FTP direkt als Zahl eingeben und Slider mit sichtbaren Fokus-, Pressed- und Disabled-ZustÃ¤nden bedienen.
- Die lokale Standort-Demo entfernen.
- Apple Health und Strava mit Autorisierungs-, Lade- und Fehlertexten sowie erklÃ¤rter Datensynchronisation darstellen.
- Hilfe, Datenschutz, Datenexport und das ZurÃ¼cksetzen persÃ¶nlicher Daten anbieten.
- Interaktive Controls auf mobilen TouchflÃ¤chen von mindestens 44 bis 48 px prÃ¼fen.

### Checklist

- [x] Settings-Modell und Standort-Demo bereinigen
- [x] Slider-, Integrations- und Datenaktionen implementieren
- [x] TypeScript, Web-Build und mobile Darstellung prÃ¼fen

# Current Slice - Workout-Detailseite startbar machen

## Spec

- Der Button „Workout starten“ startet das ausgewählte Workout und bleibt mobil fixiert erreichbar.
- Die Detailseite zeigt Zielwatt auf Basis der persönlichen FTP, FTP-Basis, Intensitätsbeschreibung und benötigte Geräte.
- Vor dem Start werden Laden, fehlende Verbindung, nicht unterstützte Steuerung und Startfehler im Button verständlich angezeigt und blockieren die Aktion.
- Segmenttypen erscheinen auf Deutsch.

## Akzeptanzkriterien

- [x] Startaktion öffnet den laufenden Workout-Bildschirm mit Intervall-Timer.
- [x] Startbutton bleibt auf Mobilgeräten außerhalb des Scrollbereichs sichtbar.
- [x] Zielwatt, FTP, Intensität und Geräte-Status sind auf der Detailseite sichtbar.
- [x] Ungültige Startzustände deaktivieren den Button mit passender Meldung.
- [x] TypeScript und Web-Build sind erfolgreich.

## Checkliste

- [x] Detaildaten und Startzustände ergänzen
- [x] Startfluss und Workout-Player implementieren
- [x] Sticky-Aktion und Styles ergänzen
- [x] TypeScript und Web-Build prüfen

# Current Slice - Workout-Katalog Interaktion und Konsistenz

## Spec

- Die Workout-Bibliothek bietet eine kompakte Suche sowie klare Filter- und Sortieraktionen.
- Structured wird durchgehend als Strukturiert angezeigt; Kategorien, Counts und Schwierigkeit sind verständlich beschriftet.
- Workout-Zeilen öffnen die Detailansicht, Favoriten und zuletzt verwendete Workouts sind echte Zustände.
- Eigene Pläne und Archiv reagieren auf Taps; ungenutzte Parallelvarianten des Katalogs werden entfernt.

## Checkliste

- [x] Suche, Filter und Sortierung ergänzen
- [x] Workout-Auswahl, Favoriten, zuletzt verwendet und Schwierigkeit verbinden
- [x] Eigene Pläne, Archiv und deutsche Beschriftungen funktional machen
- [x] Unbenutzte Katalogvarianten entfernen
- [x] TypeScript und Web-Export prüfen

# Current Slice - Geräteverwaltung mit echtem Verbindungsfeedback

## Spec

- Eine neue Geräteaktion startet eine Bluetooth-Auswahl und verbindet nicht still den vorhandenen Trainer erneut.
- Aktive Geräte und zuletzt verwendete Geräte sind getrennt dargestellt.
- Suche, nicht gefunden, Fehler, Erfolg und schwache Batterie werden als konkrete Meldungen gezeigt.
- Wiederverbindungen zeigen eine laufende Aktion und die Startseite markiert Trainer-Metriken bei Trennung als nicht verfügbar.
- Unterstützte Funktionen und konsistente Icons werden sichtbar gemacht.

## Checkliste

- [x] Bluetooth-Auswahl mit Web-Bluetooth und lokalem Fallback ergänzen
- [x] Verbindungszustände, Wiederverbindung und Gerätefunktionen ergänzen
- [x] Gerätesymbole und getrennte Live-Metriken prüfen
- [x] TypeScript und Web-Export prüfen
- [ ] Browser-Snapshot nach Preview-Reparatur prüfen

# Current Slice - Hauptnavigation und Workout-Player-Einstieg

## Spec

- Die Bottom-Navigation verwendet ein konsistentes Outline-Icon-Set, einen sichtbaren Auswahlzustand und gut lesbare Labels.
- Während einer aktiven Fahrt nimmt die Navigation keinen Platz ein.
- Der Workout-Player ist als eigener Navigationspunkt erreichbar und wird beim Start eines Workouts direkt geöffnet.

## Checkliste

- [x] Navigation-Icons, aktiven Zustand und Touch-Ziele überarbeiten
- [x] Fahrt-Navigation und aktiven Player-Flow verbinden
- [x] TypeScript, Web-Export prüfen; Browser-Snapshot wegen Preview-Endpoint-Fehler nicht verfügbar

# Current Slice - Aktive Fahrt

## Spec

- Freie Fahrten und strukturierte Workouts öffnen einen gemeinsamen Live-Screen.
- Aktuelle Leistung, Zielwatt, Intervallzeit, Timeline, Herzfrequenz, Kadenz, Geschwindigkeit und Fortschritt sind sichtbar.
- Pause/Fortsetzen, bestätigtes Beenden sowie sichtbare Verbindungs- und Steuerungsfehler sind erreichbar.
- App-Wechsel pausiert die Fahrt sicher; nach Wiederverbindung kann sie fortgesetzt werden.

## Checkliste

- [x] Gemeinsamen ActiveRide-State und Freifahrt-Start verifizieren
- [ ] Live-Screen und Fehlerzustände manuell prüfen
- [x] TypeScript und Web-App prüfen

# Current Slice - Neuaufbau von Fahrtlogik, Bluetooth und Oberfläche

## Spec

- Kennzahlen, Fahrtablauf und Empfehlung liegen als getestete Logik in `src/domain`.
- Dialoge funktionieren auch im Web; abgebrochene Fahrten lassen sich speichern.
- Der Trainer erhält Befehle einzeln und nacheinander. Er verbindet sich selbst neu.
- Alle Bildschirme nutzen dieselben Bausteine aus `src/ui`.

## Checkliste

- [x] Fahrtlogik, Bluetooth-Schicht und Bildschirme neu aufbauen
- [x] Domänentests und Browser-Abläufe mit simuliertem Trainer prüfen
- [ ] Mit echtem Trainer und Pulsgurt fahren
- [x] Nicht mehr verwendete Dateien der alten Oberfläche entfernen
- [x] 15 Befunde aus dem Review beheben (Trainersteuerung, Speicherung, Kennzahlen)
- [ ] Automatischer Strava-Upload
