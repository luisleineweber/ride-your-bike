# Design Guide – **Ride Your Bike**

Das Dashboard hat bereits eine klare visuelle Identität: hell, sportlich, technisch und trotzdem nicht so überladen wie typische Fitness-Apps. Für das ganze Projekt darfst du dieses Design aber nicht einfach nur kopieren. Sonst besteht am Ende jede Seite aus zehn weißen Karten mit Schatten. Die folgenden Regeln machen daraus ein konsistentes Designsystem.

## Vor jeder UI-Änderung

Diese Vorlage ist die verbindliche visuelle und interaktionelle Grundlage. Vor dem Bauen kurz prüfen:

1. Welche Aufgabe ist auf diesem Screen die wichtigste?
2. Welche Daten müssen beim Fahren auf einen Blick sichtbar bleiben?
3. Welche Zustände gibt es neben dem Normalfall: Laden, Fehler, getrennt, deaktiviert, leer und ausgewählt?
4. Ist die Lösung auf `390 × 844` und `411 × 1038` ohne horizontales Scrollen und mit dem Daumen bedienbar?
5. Sind Farbe, Bewegung und Icons auch ohne Farbwahrnehmung verständlich?

Bei einem Konflikt zwischen einer lokalen Referenz und diesen Regeln gewinnt die konkrete Produktaufgabe. Die Abweichung muss dann als bewusste Entscheidung dokumentiert werden.

---

## 1. Design-DNA

Die App soll sich anfühlen wie:

**präzise + schnell + motivierend + unkompliziert**

### Leitprinzipien

1. **Wichtige Aktionen dominieren**

* Fahrt starten

* Workout beginnen

* Leistung verändern

* Geräte verbinden

2. **Live-Daten müssen sofort lesbar sein**

* Große Zahlen

* Kleine, klare Einheiten

* Keine unnötigen Beschreibungen

3. **Farbe hat immer eine Bedeutung**

* Lime = Hauptaktion und Leistungssteuerung

* Blau = Struktur, Kadenz und klassische Workouts

* Türkis = Geschwindigkeit und neutrale Leistungsdaten

* Rot = Herzfrequenz und körperliche Belastung

4. **Eine Seite braucht einen visuellen Schwerpunkt**

* Nicht drei gleich große Hauptaktionen nebeneinander

* Pro Screen maximal eine dominante Fläche

5. **Sportlich, aber nicht aggressiv**

* Keine schwarzen Vollflächen

* Keine Neonfarben auf jedem Element

* Keine futuristischen Gaming-Effekte

### Bereits festgelegte Produktentscheidungen

Diese Entscheidungen stammen aus den bisherigen UI-Slices und bleiben erhalten:

* Der schmale Home-Screen bleibt einspaltig und ohne horizontales Scrollen.
* Geräte sind schmal hinter dem Fahrrad-Icon erreichbar; auf breiten Ansichten dürfen Trainer und HF-Band eigene Status-Chips erhalten.
* Sparklines sind ruhige, geglättete Kurven mit dezenter Fläche darunter und ohne Punktmarker. Ein `LIVE`-Badge ist nicht nötig.
* Zielwatt lässt sich schnell in `±5 W` ändern. Eigene Intervalle kommen als `.zwo`-Datei in die App.
* Der Home-Screen beginnt mit einer Tagesempfehlung samt Begründung. Sie ersetzt die frühere Entscheidung gegen eine Plan-Karte, weil 306 Workouts ohne Vorschlag zu viel Auswahl vor jeder Fahrt bedeuten. Home darf dafür vertikal scrollen.
* Workouts werden über Filter statt über Kategorie-Ansichten gefunden. Einstellungen bleiben gruppierte, datenorientierte Listen statt großer Marketingkarten.

---

# 2. Farbpalette

Die Werte sind an deinem aktuellen Dashboard orientiert und können als feste Design-Tokens verwendet werden.

| Token               |     Farbe | Verwendung                               |

| ------------------- | --------: | ---------------------------------------- |

| `background`        | `#F7F8FA` | Haupthintergrund                         |

| `surface`           | `#FFFFFF` | Karten, Sheets, Navigation               |

| `text-primary`      | `#111D2D` | Überschriften, Zahlen                    |

| `text-secondary`    | `#697386` | Beschreibungen, Einheiten                |

| `text-muted`        | `#929AA8` | Deaktivierte oder nebensächliche Angaben |

| `border`            | `#E7EAF0` | Kartenränder und Divider                 |

| `primary-lime`      | `#A8ED00` | Hauptaktionen, Watt-Steuerung            |

| `primary-lime-dark` | `#76A800` | Akzenttext auf hellen Flächen; Kontrast prüfen |

| `primary-lime-soft` | `#F1FFD3` | Selektierte oder hervorgehobene Fläche   |

| `metric-blue`       | `#1764FF` | Kadenz, strukturierte Workouts           |

| `metric-blue-soft`  | `#EDF3FF` | Blaue Icon-Flächen                       |

| `metric-teal`       | `#00AE91` | Geschwindigkeit                          |

| `metric-teal-soft`  | `#E8FAF6` | Türkise Hintergründe                     |

| `heart-red`         | `#FF3155` | Herzfrequenz                             |

| `heart-red-soft`    | `#FFF0F3` | Herzfrequenz-Flächen                     |

| `success`           | `#28C76F` | Gerät verbunden                          |

| `warning`           | `#FFB020` | Verbindung instabil                      |

| `error`             | `#E5484D` | Fehler oder getrennt                     |

## Farbregeln

**Lime ist nicht einfach Dekoration.** Es markiert:

* Primäre CTA

* Aktuelles Leistungsziel

* Aktiven Zustand

* Positiven Fortschritt

Lime-Flächen verwenden dunkle Primärschrift (`text-primary`), niemals weißen Text. `primary-lime-dark` nicht automatisch auf Lime-Flächen einsetzen, sondern jede Text-Hintergrund-Kombination auf ausreichenden Kontrast prüfen.

Für Statuspunkte bei Geräten besser echtes `success`-Grün verwenden. So ist ein grüner Verbindungspunkt nicht mit der Lime-Hauptaktion identisch.

Rot nur einsetzen für:

* Herzfrequenz

* Kritische Warnungen

* Abbrechen oder Löschen

Ein normales Workout sollte nicht rot dargestellt werden, nur weil es schwierig ist.

---

# 3. Typografie

## Empfohlene Schrift

Für die App:

* **Inter**

* alternativ Systemschrift: **SF Pro** auf iOS und **Roboto** auf Android

Das Logo kann weiterhin eine eigene fette, kursive Display-Schrift verwenden. Diese Schrift darf aber nicht für normale UI-Texte genutzt werden.

## Typografie-Skala

| Stil        | Größe | Gewicht | Verwendung                          |

| ----------- | ----: | ------: | ----------------------------------- |

| Display     | 56–72, breit 80–104 | 800 | zentrale Live-Werte und Zielwatt |

| H1          | 30–34 | 750–800 | Hauptüberschrift                    |

| H2          | 24–28 | 700–750 | Seiten- und Abschnittsüberschriften |

| H3          | 18–20 |     700 | Kartentitel                         |

| Body        |    16 | 400–500 | Beschreibungen                      |

| Label       | 13–14 | 600–700 | Kategorien und Status               |

| Caption     |    12 | 500–600 | Zusatzinformationen                 |

| Metric unit | 14–18 |     600 | Watt, bpm, rpm, km/h                |

## Regeln

* Zahlen möglichst mit **tabellarischen Ziffern** darstellen.

* Einheiten immer kleiner als der Wert.

* Überschriften dürfen eng gesetzt sein.

* Fließtext braucht normale Laufweite.

* Keine kompletten Sätze in Großbuchstaben.

* Großbuchstaben nur für kurze Labels wie `AKTUELLES ZIEL`.

* Für Produkt-UI feste Größen und explizite kompakte/breite Varianten verwenden, keine fluiden `clamp()`-Skalen. Die große Zielwattzahl ist eine Ausnahme für die Live-Hierarchie, keine allgemeine Überschrift.

Beispiel:

```text

180

WATT

```
Nicht:

```text

Aktuelle Leistung: 180 Watt

```

---

# 4. Spacing und Layout

Verwende ein **4-Pixel-Grundraster**, hauptsächlich aber Schritte von 8 Pixeln.

```text

4    Mikroabstand

8    Abstand innerhalb kleiner Elemente

12   Icon zu Text

16   Standardabstand

20   Seitenrand

24   Karteninnenabstand

32   Abstand zwischen Bereichen

40   Große Abschnittstrennung

```

## Seitenaufbau

* Horizontaler Seitenrand: `20–24 px`

* Abstand unter Header: `28–32 px`

* Abstand zwischen Sektionen: `28–36 px`

* Abstand zwischen Karten: `12–16 px`

* App-Inhalt auf breiten Ansichten: maximal `960 px`; längere Textblöcke bleiben bei `65–75 ch` beziehungsweise ungefähr `720 px`.

* Breite Screens nicht einfach komplett ausfüllen

## Mobile Breakpoints

### Unter 360 px

* Kein horizontales Scrollen im primären Inhalt; Metrik-Karten einspaltig oder zweispaltig, wenn Werte und Touch-Ziele lesbar bleiben

* Gerätestatus kompakt über das Fahrrad-Icon, aber immer mit zugänglichem Textstatus

* Hero-Bereich untereinander statt nebeneinander

### Ab 390 px

* Drei Metrik-Karten nebeneinander nur, wenn Wert, Einheit und Chart ausreichend groß bleiben

* Kompakter Gerätebereich mit Text

* Hero-Karte kann zweigeteilt sein

### Tablet

* Inhalte zentriert

* Navigation kann seitlich statt unten erscheinen

* Live-Ansicht darf zwei Hauptspalten nutzen

---

# 5. Formen und Oberflächen

## Eckenradien

| Element           |   Radius |

| ----------------- | -------: |

| Kleine Chips      | 12 px |

| Buttons           | 16 px |

| Listeneinträge    | 16 px |

| Normale Karten    |    16 px |

| Große Hero-Karten | 24–26 px |

| Bottom Sheet oben | 24 px |

| Runde Icon-Fläche |     50 % |

Nicht jede Fläche braucht denselben Radius. Große, wirklich dominante Elemente dürfen größer werden, aber `32 px` ist kein Standard für Karten, Reihen oder Eingabefelder.

## Schatten

Die Schatten im Dashboard funktionieren, sind aber bereits relativ präsent. Für das ganze Projekt sollten sie sparsamer eingesetzt werden.

### Standardkarte

```css

box-shadow:

0 4px 12px rgba(17, 29, 45, 0.06);

```

### Schwebendes Element

```css

box-shadow:

0 8px 24px rgba(17, 29, 45, 0.10);

```

### Regeln

* Nicht jede Listenzeile braucht Schatten.

* Zusammengehörige Inhalte lieber über Hintergrundflächen gruppieren.

* Divider sind häufig sauberer als fünf übereinanderliegende Karten.

* Schatten nicht zur Darstellung eines aktiven Zustands verwenden.

* Eine dekorative Karte nutzt entweder einen feinen Rand oder einen Schatten, nicht beides mit starkem Blur. Gruppierte Inhalte bevorzugen Fläche und Divider.

---

# 6. Icons

## Stil

* Einfarbige Outline-Icons

* Strichstärke etwa `1.8–2.2 px`

* Abgerundete Linienenden

* Möglichst eine einzige Icon-Bibliothek verwenden

Geeignet:

* Lucide

* Phosphor Icons

* Material Symbols Rounded

## Größen

| Kontext              |    Größe |

| -------------------- | -------: |

| Kleine Statusanzeige | 16–18 px |

| Navigation           | 22–24 px |

| Kartenicon           | 24–28 px |

| Große Hauptaktion    | 30–36 px |

Ein Icon darf Farbe übernehmen, aber nicht gleichzeitig fünf verschiedene Effekte, Verläufe und Schatten erhalten.

---

# 7. Zentrale Komponenten

## 7.1 App-Header

Der Header besteht je nach Seite aus:

* Logo oder Seitentitel

* Geräteverbindung

* Optional Zurück-Button oder Kontextaktion

### Home-Screen

Die Geräteanzeige sollte kompakter als im aktuellen Entwurf werden:

```text

● Trainer     ● HF-Band

```

oder:

```text

Geräte

Trainer ●   HF-Band ●

```

Status:

* Grün: verbunden

* Orange: Verbindung wird aufgebaut

* Rot: getrennt

* Grau: nicht eingerichtet

Der gesamte Container ist anklickbar und öffnet die Geräteverwaltung.

---

## 7.2 Hero-Steuerung

Die große Fläche auf dem Home-Screen bleibt das wichtigste Element.

### Aufbau

Linke Seite:

* kleines Label

* große Wattzahl

* Einheit

* Minus-/Plus-Steuerung

Rechte Seite:

* Lime-Fläche

* `Freie Fahrt`

* Pfeil oder Startsymbol

### Verhalten

Ein Tap auf `Freie Fahrt` öffnet zuerst ein Bottom Sheet:

* Zielwatt

* ERG-Modus an/aus

* Dauer optional

* Warm-up optional

* Fahrt starten

Damit bleibt der Home-Screen schnell, ohne alle Einstellungen dauerhaft zu zeigen.

### Watt-Stepper

* Standardänderung: `±5 W`

* Gedrückt halten: fortlaufende Änderung

* Haptisches Feedback bei jedem relevanten Schritt

* Direkte Eingabe durch Tap auf die Zahl

* Touchfläche mindestens `48 × 48 px`

---

## 7.3 Metrik-Karte

Jede Live-Metrik folgt demselben Aufbau:

```text

[Icon] LABEL

85

rpm

Mini-Chart

```

### Eigenschaften

* Gleiche Kartenhöhe

* Wert immer an derselben Position

* Einheit direkt darunter

* Chart am unteren Rand

* Farbe nur passend zur Metrik

### Farben

* Kadenz: Blau

* Geschwindigkeit: Türkis

* Herzfrequenz: Rot

* Leistung: Lime oder Navy

* Trainingszeit: Navy

* Distanz: Türkis

* Kalorien: Orange

Mini-Charts zeigen höchstens die letzten `30–60 Sekunden`. Sie sind keine vollständigen Analysecharts.

---

## 7.4 Auswahlzeile

Beispiel: `Nach Struktur` und `Nach Herzfrequenz`.

### Aufbau

* Farbige Icon-Fläche links

* Titel

* kurze Beschreibung

* Chevron rechts

* Optional farbiger Akzent unten

Der farbige Strich am unteren Kartenrand ist auffällig. Er sollte nur für zentrale Auswahlkategorien genutzt werden, nicht für jede normale Einstellungszeile.

### Varianten

* Standard

* Aktiv

* Gesperrt

* Mit Fortschritt

* Mit Status oder Anzahl

---

## 7.5 Buttons

### Primary

* Lime-Hintergrund

* Dunkler Text

* Mindesthöhe `52 px`

* Breite möglichst vollständig

* Einsatz: `Fahrt starten`, `Workout beginnen`

### Secondary

* Weiß oder sehr helles Grau

* Dünner Rand

* Dunkler Text

* Einsatz: `Bearbeiten`, `Geräte auswählen`

### Tertiary

* Kein Container

* Text oder Icon

* Einsatz: `Alle anzeigen`, `Überspringen`

### Destructive

* Roter Text

* Erst bei besonders wichtigen Aktionen rote Fläche

* Einsatz: `Workout löschen`, `Fahrt verwerfen`

Nicht zwei Primary-Buttons direkt nebeneinander anzeigen.

## Zustände für interaktive Komponenten

Jede interaktive Komponente braucht mindestens definierte Zustände für `default`, `pressed`, `focus`, `disabled`, `loading`, `error` und, falls relevant, `selected`.

* Fokus muss sichtbar sein und darf nicht nur über Farbe kommuniziert werden.
* Loading ersetzt die Aktion nicht durch einen endlosen Spinner; Inhalt und erwarteter Abschluss bleiben verständlich.
* Fehler erklären Ursache und nächsten Schritt in normaler Sprache.
* Gleiche Aktion, gleicher Button- und Kontrollstil auf allen Screens.

---

## 7.6 Bottom Sheets

Bottom Sheets eignen sich für:

* Freie Fahrt konfigurieren

* Workout-Filter

* Zielwatt eingeben

* Geräte auswählen

* Workout während der Fahrt verändern

### Aufbau

* Drag Handle

* klarer Titel

* optional kurze Erklärung

* Inhalte

* fixierter Hauptbutton unten

Auf Mobilgeräten keine kleinen modalen Fenster mitten auf dem Screen verwenden. Ein Bottom Sheet ist für eine klar abgegrenzte, temporäre Aufgabe gedacht und darf die Live-Daten nicht unnötig verdecken. Inline-Disclosure bleibt die erste Wahl, wenn kein Fokuswechsel nötig ist.

---

# 8. Navigation

## Bottom Navigation

Empfohlene Struktur:

1. **Start**

2. **Workouts**

3. **Verlauf**

4. **Mehr**

`Mehr` enthält:

* Geräte

* FTP und Trainingszonen

* Benutzerprofil

* App-Einstellungen

* Daten und Integrationen

* Hilfe

## Zustände

Aktiv:

* farbiges Icon

* farbiger Text

* optional sehr dezente Hintergrundfläche

Inaktiv:

* graues Icon

* grauer Text

Keine ausgefüllten, schweren Navigationsbuttons. Die Navigation soll im Hintergrund bleiben.

---

# 9. Workout-Darstellung

## Workout-Karte

Eine einheitliche Workout-Karte enthält:

* Name

* Gesamtdauer

* Schwierigkeit

* TSS

* Trainingsziel

* farbliche Intervallvorschau

* optional FTP-Linie

* Favoritenaktion

Beispiel:

```text

Sweet Spot Builder

60 min · ★★★☆☆ · 72 TSS

[Intervallvisualisierung]

Sweet Spot · FTP verbessern

```

## Intervallfarben

Die Farben müssen den Leistungszonen entsprechen und überall identisch sein.

| Zone             |        Bereich | Farbe     |

| ---------------- | -------------: | --------- |

| Z1 Recovery      | unter 55 % FTP | Grau      |

| Z2 Endurance     |        56–75 % | Blau      |

| Z3 Tempo         |        76–90 % | Türkis    |

| Z4 Threshold     |       91–105 % | Lime      |

| Z5 VO₂max        |      106–120 % | Orange    |

| Z6 Anaerobic     |      121–150 % | Rot       |

| Z7 Neuromuscular |     über 150 % | Dunkelrot |

Die App darf nicht auf jeder Seite neue Zonenfarben erfinden.

## FTP-Linie

* Dünne horizontale Linie

* Dunkles Navy oder gestricheltes Grau

* Label nur einmal: `FTP 250 W`

* Nicht über jeden Intervallblock erneut schreiben

---

# 10. Aktive Fahrt

Die Live-Fahrt darf optisch dichter sein als der Home-Screen.

## Informationshierarchie

### Ebene 1

* Aktuelle Leistung

* Zielwatt

* verbleibende Intervallzeit

### Ebene 2

* Herzfrequenz

* Kadenz

* Geschwindigkeit

### Ebene 3

* Gesamtdauer

* Distanz

* Kalorien

* TSS oder Trainingsbelastung

## Empfohlener Aufbau

```text

Aktuelles Intervall · 02:14

180 W

Ziel: 190 W

[Intervall-Timeline]

HF        Kadenz      Speed

142       87          31.4

[Pause]              [Beenden]

```

Während der Fahrt keine große Bottom Navigation zeigen. Sie kostet Platz und ist funktional unnötig.

---

# 11. Verlauf und Analyse

Die Verlaufsseite sollte weniger wie der Home-Screen und mehr wie eine Datenansicht aufgebaut sein.

## Struktur

* Zeitraumfilter

* Zusammenfassung

* Trainingsliste

* Entwicklungscharts

### Zusammenfassung

* Trainingszeit

* Distanz

* TSS

* Durchschnittsleistung

* Anzahl Workouts

### Trainingszeile

```text

Sweet Spot Builder

Heute · 58 min

Ø 178 W     Ø 142 bpm     69 TSS

```

Nicht jede Einheit als riesige Karte darstellen. Eine kompakte Liste ist hier sinnvoller.

---

# 12. Gerätezustände

Geräteverbindungen sind ein zentraler Teil der App und brauchen feste Zustände.

| Zustand          | Darstellung                       |

| ---------------- | --------------------------------- |

| Verbunden        | Grüner Punkt, Gerätename normal   |

| Verbindet        | Orangener Punkt, kleine Animation |

| Getrennt         | Roter Punkt                       |

| Nicht gefunden   | Grauer Punkt, erneute Suche       |

| Batterie schwach | Batteriesymbol in Orange          |

| Fehler           | Kurze konkrete Meldung            |

Gute Meldung:

```text

Trainer getrennt

Bluetooth-Verbindung wurde unterbrochen.

```

Schlechte Meldung:

```text

Fehler 0x382: Connection failed

```

---

# 13. Animation und Feedback

Die App soll schnell reagieren, nicht verspielt wirken.

## Dauer

* Button Feedback: `100–150 ms`

* Kartenwechsel: `180–240 ms`

* Bottom Sheet: `250–320 ms`

* Zahlenänderung: maximal `150 ms`

## Geeignete Animationen

* Statuspunkt pulsiert beim Verbinden

* Zahl verändert sich leicht vertikal

* Button wird beim Drücken minimal kleiner

* Neue Intervalle gleiten in die Timeline

* Fortschrittsbalken bewegt sich kontinuierlich

Keine:

* springenden Karten

* großen Glow-Effekte

* konfettiartigen Animationen

* langen Ladeanimationen vor einer Fahrt

---

# 14. Sprache und Microcopy

Die Texte sollen direkt und kurz sein.

## Gute Beispiele

* `Bereit für die nächste Runde?`

* `Freie Fahrt`

* `Workout auswählen`

* `Trainer verbunden`

* `Ziel auf 180 W setzen`

* `Noch 2:14`

* `Nächstes Intervall`

* `Fahrt beenden`

## Vermeiden

* `Klicke hier, um eine neue freie Fahrt zu starten`

* `Dein Gerät wurde erfolgreich verbunden`

* `Bitte warte, während wir versuchen, eine Verbindung herzustellen`

Besser:

```text

Trainer wird verbunden …

```

Die App darf motivieren, aber sollte nicht ständig pseudo-motivierende Sprüche anzeigen.

---

# 15. Barrierefreiheit

* Textkontrast mindestens `4.5:1`

* Lime nie mit weißem Text kombinieren

* Touchflächen mindestens `44 × 44 px`

* Status nicht nur durch Farbe darstellen

* Werte und Einheiten für Screenreader verbinden

* Charts zusätzlich textlich zusammenfassen

* Dynamische Schriftgrößen berücksichtigen

* Bewegungen reduzierbar machen

* Sekundär- und Platzhaltertext nicht für essenzielle Informationen verwenden; jede verwendete Farb-Kombination gegen ihren tatsächlichen Hintergrund prüfen.

* Für häufige oder primäre Touch-Ziele `48 × 48 px` bevorzugen, `44 × 44 px` ist die absolute Untergrenze für kompakte Controls.

Beispiel Gerätestatus:

```text

● Trainer

Verbunden

```

Nicht nur ein grüner Punkt ohne Erklärung.

---

# 16. Regeln für einzelne Screens

## Home

* Eine dominante Startaktion

* Geräte kompakt oben

* Drei wichtigste Live-Werte

* Maximal zwei direkte Workout-Einstiege

## Workout-Bibliothek

* Suche und Filter

* Kategorien

* Kompaktere Karten

* Intervallvorschau als wichtigstes visuelles Element

## Workout-Detail

* Titel, Dauer, TSS und Schwierigkeit

* große Intervallgrafik

* Zielbeschreibung

* benötigte Geräte

* fixierter Startbutton

## Live-Fahrt

* Maximale Informationsdichte

* große Zahlen

* keine dekorativen Inhalte

* kritische Bedienung immer erreichbar

## Verlauf

* Datenorientiert

* weniger Schatten

* mehr Listen und Diagramme

* klare Zeitfilter

## Einstellungen

* Klassische gruppierte Liste

* keine großen Marketingkarten

* Divider statt starker Schatten

---

# 17. Was konsequent vermieden werden sollte

* Auf jeder Seite riesige weiße Karten

* Mehrere verschiedene Grüntöne ohne Bedeutung

* Limefarbener Text auf weißem Hintergrund in kleiner Schrift

* Unterschiedliche Radien für identische Komponenten

* Unterschiedliche Icon-Stile

* Überschriften komplett in Großbuchstaben

* Schatten auf jeder einzelnen Zeile

* Zu viele Mini-Charts ohne echten Informationswert

* Drei oder mehr gleichwertige Hauptaktionen

* Herzfrequenz-Rot als allgemeine Akzentfarbe

* Text direkt über komplexen Farbverläufen

* Gradient-Text, dekorative Glaseffekte, farbige Seitenstreifen und diagonale Streifenmuster als Standard

* Eine Karte gleichzeitig mit sichtbarem Rand und großem, weichem Schatten dekorieren

---

# 18. Design-Tokens für die Umsetzung

```ts

export const colors = {

background: "#F7F8FA",

surface: "#FFFFFF",

textPrimary: "#111D2D",

textSecondary: "#697386",

textMuted: "#929AA8",

border: "#E7EAF0",

primary: "#A8ED00",

primaryDark: "#76A800",

primarySoft: "#F1FFD3",

blue: "#1764FF",

blueSoft: "#EDF3FF",

teal: "#00AE91",

tealSoft: "#E8FAF6",

heart: "#FF3155",

heartSoft: "#FFF0F3",

success: "#28C76F",

warning: "#FFB020",

error: "#E5484D",

};

export const spacing = {

xs: 4,

sm: 8,

md: 12,

base: 16,

lg: 20,

xl: 24,

section: 32,

page: 40,

};

export const radius = {

chip: 12,

button: 16,

row: 16,

card: 16,

hero: 24,

sheet: 24,

};

export const typography = {

display: {

fontSize: 52,

fontWeight: "800",

lineHeight: 56,

},

h1: {

fontSize: 32,

fontWeight: "800",

lineHeight: 38,

},

h2: {

fontSize: 26,

fontWeight: "750",

lineHeight: 32,

},

h3: {

fontSize: 19,

fontWeight: "700",

lineHeight: 24,

},

body: {

fontSize: 16,

fontWeight: "400",

lineHeight: 23,

},

label: {

fontSize: 13,

fontWeight: "700",

lineHeight: 18,

},

};

```
