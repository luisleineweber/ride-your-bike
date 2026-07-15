# Ride Your Bike

Ride Your Bike ist eine mobile-first Expo-/TypeScript-App für Indoor-Cycling. Sie soll Trainer- und Herzfrequenzdaten übersichtlich anzeigen und den nächsten Trainingsschritt schnell erreichbar machen: verbinden, Zielwatt setzen oder ein Workout auswählen.

> Aktueller Stand: früher MVP-/UI-Prototyp. Die Live-Daten kommen derzeit vom `MockTrainer`; eine echte Bluetooth-FTMS-Verbindung und der vollständige Workout-Player sind noch in Arbeit.

## Aktuelle Funktionen

- Home-Dashboard mit Leistung, Kadenz, Geschwindigkeit und Herzfrequenz
- Zielwatt-Anpassung per +/- und über eine Intervallplanung
- simulierte, reproduzierbare Sensordaten mit `MockTrainer`
- Geräteansicht für Trainer und Herzfrequenzband
- Workout-Katalog mit eigenen Plänen, strukturierten Kategorien und Herzfrequenz-Workouts
- Kategorieansicht mit Dauer, Intensität, TSS und Intervallvorschau
- Verlauf als vorbereitete Trainingsansicht
- persönliche FTP- und Maximalpuls-Werte mit lokaler Speicherung im Browser
- responsive Oberfläche für Smartphone und Desktop-Web

## Voraussetzungen

- Node.js mit npm
- für die mobile Entwicklung: Expo Go oder ein passendes Expo-Setup

## Starten

Abhängigkeiten installieren:

```bash
npm install
```

Web-Version starten:

```bash
npm run web
```

Expo-Entwicklungsserver starten:

```bash
npm start
```

Weitere Targets:

```bash
npm run android
npm run ios
```

## Prüfen

TypeScript ohne Ausgabe prüfen:

```bash
npx tsc --noEmit
```

Die Expo-Plattformen können über die jeweiligen Befehle oben gestartet und manuell geprüft werden. Das Projekt enthält aktuell keinen separaten Lint- oder Test-Script-Eintrag.

## Architektur

Die App trennt plattformunabhängige Domänenlogik von den Trainer-Adaptern:

```text
App.tsx                  Screens und UI-Komponenten
src/domain/              Trainer-, Workout- und Zeitlogik
src/trainers/            TrainerAdapter und MockTrainer
src/profile/             FTP-/Herzfrequenzprofil und Speicherung
src/theme/               Farb- und Design-Tokens
assets/                  App-Icons und Splash-Assets
```

Der zentrale Vertrag für Trainer ist `TrainerAdapter`. Dadurch kann der Mock-Trainer später durch Web-Bluetooth/FTMS oder einen nativen Adapter ersetzt werden, ohne die Workout- und UI-Logik an ein konkretes Bluetooth-API zu binden.

## Roadmap

- `.zwo`-Import und vollständiger Workout-Player
- persistente Aufzeichnung abgeschlossener Workouts und echte Historie
- Web-Bluetooth-/FTMS-Adapter für Chrome/Edge unter Windows
- Steuerung von Zielwatt und Resistance, abhängig von den Fähigkeiten des Trainers
- später ein nativer BLE-Adapter für Expo Development Builds

Cloud-Sync, Accounts, Live Activities und automatische Uploads zu Drittanbietern gehören derzeit nicht zum MVP.

## Design

Produkt- und UI-Leitplanken stehen in [PRODUCT.md](PRODUCT.md) und [design-guide.md](design-guide.md). Der Fokus liegt auf kurzen Blicken während des Trainings, großen Touch-Zielen, klarer Hierarchie und zugänglichen Statusanzeigen.

## Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).
