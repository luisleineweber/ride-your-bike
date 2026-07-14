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
