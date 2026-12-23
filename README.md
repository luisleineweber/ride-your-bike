# Ride Your Bike

Ride Your Bike ist eine mobile-first Expo-/TypeScript-App für Indoor-Cycling. Sie soll Trainer- und Herzfrequenzdaten übersichtlich anzeigen und den nächsten Trainingsschritt schnell erreichbar machen: verbinden, Zielwatt setzen oder ein Workout auswählen.

> Die Web-Version nutzt Web Bluetooth für FTMS-Trainer und Herzfrequenzsensoren. Ohne verbundene Geräte zeigt sie keine simulierten Live-Werte.

## Aktuelle Funktionen

- Tagesempfehlung nach verfügbarer Zeit, letzten Fahrten und Trainingsbelastung
- 306 Workouts mit Suche, Filtern, Favoriten und `.zwo`-Import
- Routen mit simulierter Steigung und berechnetem Tempo
- Programme nach Herzfrequenz: Die App regelt die Leistung auf den Zielpuls
- freie Fahrt mit einstellbaren Zielwatt
- FTMS-Trainer (ERG und Steigung) und Pulsgurt über Web Bluetooth, mit automatischer Wiederverbindung
- Pause, Überspringen und Intensität während der Fahrt; Tasten: Leertaste, →, ↑, ↓
- Wiederherstellung einer unterbrochenen Fahrt nach Absturz oder Neuladen
- Verlauf mit Kurven, Abschnitten, Bestwerten, FTP-Vorschlag, Fitness und Form
- Export einzelner Fahrten als TCX und aller Daten als JSON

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

### Private access from another device

Use the same Tailscale HTTPS URL on the PC and the other device. Build the web app and serve the static files on loopback.

```powershell
npx expo export --platform web --output-dir dist/taillink
py -m http.server 8081 --bind 127.0.0.1 --directory dist/taillink
```

After the tailnet administrator enables Tailscale Serve, run this command in a second terminal.

```powershell
tailscale serve --bg --https=8443 http://127.0.0.1:8081
```

For Strava, register the Serve hostname as the Strava callback domain. Set `EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL=/token` in `.env.local` and export the web app again. Set `STRAVA_WEB_ORIGIN` to the full HTTPS origin that Serve prints, including port `8443` and without a trailing slash. Start the token server with the server-side credentials in the Strava section below. Then add the token route.

```powershell
tailscale serve --bg --https=8443 --set-path=/token http://127.0.0.1:8787/token
```

Sign in on each device from the same HTTPS URL.

### Strava im Web

Strava benötigt eine registrierte Anwendung und einen serverseitigen Token-Tausch.
Kopiere `.env.example` nach `.env.local` und setze die Web-Variablen.

Starte den lokalen Token-Proxy mit den Server-Variablen:

```powershell
$env:STRAVA_CLIENT_ID="deine-client-id"
$env:STRAVA_CLIENT_SECRET="dein-client-secret"
$env:STRAVA_WEB_ORIGIN="http://localhost:8081"
npm run strava:server
```

Setze danach `EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL=http://127.0.0.1:8787/token`.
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
npm run typecheck
```

Fahrtlogik, Speicherung und Trainersteuerung testen (braucht Node.js 22.18 oder neuer):

```bash
npm test
```

## Architektur

Die App trennt plattformunabhängige Domänenlogik von den Trainer-Adaptern:

```text
App.tsx                  Navigation und Zusammenbau
src/domain/              Fahrt, Workouts, Kennzahlen, Empfehlung (ohne UI, getestet)
src/trainers/            Bluetooth-Verbindung und FTMS-Steuerung
src/state/               React-Hooks für Fahrt, Daten, Routen und Strava
src/features/            Bildschirme nach Bereich
src/ui/                  Bausteine, Diagramme und Dialoge
src/profile/             Einstellungen und Speicherung
src/theme/               Farb- und Design-Tokens
tests/                   Tests für Fahrtlogik, Speicherung und Trainersteuerung
assets/                  App-Icons und Splash-Assets
```

Der Web-Bluetooth-Adapter verbindet FTMS-Trainer und Herzfrequenzsensoren, ohne die Workout- und UI-Logik an eine konkrete Bluetooth-API zu binden.

## Roadmap

- automatischer Strava-Upload (bisher nur die Anmeldung)
- ein nativer BLE-Adapter für Expo Development Builds

Cloud-Sync, Accounts, Live Activities und automatische Strava-Uploads gehören derzeit nicht zum MVP.

## Design

Produkt- und UI-Leitplanken stehen in [PRODUCT.md](PRODUCT.md) und [design-guide.md](design-guide.md). Der Fokus liegt auf kurzen Blicken während des Trainings, großen Touch-Zielen, klarer Hierarchie und zugänglichen Statusanzeigen.

## Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).
