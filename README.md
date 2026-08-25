# Ride Your Bike

Ride Your Bike ist eine mobile-first Expo-/TypeScript-App für Indoor-Cycling. Sie soll Trainer- und Herzfrequenzdaten übersichtlich anzeigen und den nächsten Trainingsschritt schnell erreichbar machen: verbinden, Zielwatt setzen oder ein Workout auswählen.

> Die Web-Version nutzt Web Bluetooth für FTMS-Trainer und Herzfrequenzsensoren. Ohne verbundene Geräte zeigt sie keine simulierten Live-Werte.

## Aktuelle Funktionen

- Home-Dashboard mit Leistung, Kadenz, Geschwindigkeit und Herzfrequenz
- Zielwatt-Anpassung per +/- und über eine Intervallplanung
- echte Web-Bluetooth-Verbindung für FTMS-Trainer und Herzfrequenzsensoren
- Geräteansicht für Trainer und Herzfrequenzband
- Workout-Katalog mit strukturierten Kategorien und Herzfrequenz-Workouts
- Kategorieansicht mit Dauer, Intensität, TSS und Intervallvorschau
- Verlauf als vorbereitete Trainingsansicht
- persönliche FTP- und Maximalpuls-Werte mit lokaler Speicherung im Browser
- responsive Oberfläche für Smartphone und Desktop-Web
- pausierbarer Workout-Player mit Abschluss und Verlaufseintrag

## Voraussetzungen

- Node.js mit npm
- für die mobile Entwicklung: Expo Go oder ein passendes Expo-Setup
- für Bluetooth im Web: Chrome oder Edge über `https://` oder `localhost`

## Starten

Abhängigkeiten installieren:

```bash
npm install
```

Web-Version starten:

```bash
npm run web
```

### Strava im Web

Strava benötigt eine registrierte Anwendung und einen serverseitigen Token-Tausch.
Kopiere `.env.example` nach `.env` und setze die Web-Variablen.

Starte den lokalen Token-Proxy mit den Server-Variablen:

```powershell
$env:STRAVA_CLIENT_ID="deine-client-id"
$env:STRAVA_CLIENT_SECRET="dein-client-secret"
$env:STRAVA_WEB_ORIGIN="http://localhost:8081"
npm run strava:server
```

Setze danach `EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL=http://localhost:8787/token`.
Das Strava-Secret bleibt im Proxy und wird nicht in den Web-Bundle geschrieben.

Der Client verarbeitet den OAuth-Callback. Der Client-Secret bleibt auf dem Server.
Ohne diese Variablen zeigt die App den fehlenden Konfigurationsschritt an.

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
src/trainers/            Web-Bluetooth-Adapter
src/profile/             FTP-/Herzfrequenzprofil und Speicherung
src/theme/               Farb- und Design-Tokens
assets/                  App-Icons und Splash-Assets
```

Der Web-Bluetooth-Adapter verbindet FTMS-Trainer und Herzfrequenzsensoren, ohne die Workout- und UI-Logik an eine konkrete Bluetooth-API zu binden.

## Roadmap

- `.zwo`-Import und vollständiger Workout-Player
- persistente Aufzeichnung abgeschlossener Workouts und echte Historie
- Web-Bluetooth-/FTMS-Adapter für Chrome/Edge unter Windows
- Steuerung von Zielwatt und Resistance, abhängig von den Fähigkeiten des Trainers
- später ein nativer BLE-Adapter für Expo Development Builds

Cloud-Sync, Accounts, Live Activities und automatische Strava-Uploads gehören derzeit nicht zum MVP.

## Design

Produkt- und UI-Leitplanken stehen in [PRODUCT.md](PRODUCT.md) und [design-guide.md](design-guide.md). Der Fokus liegt auf kurzen Blicken während des Trainings, großen Touch-Zielen, klarer Hierarchie und zugänglichen Statusanzeigen.

## Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).
