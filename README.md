# Linienwerk

Linienwerk ist ein Windows-Programm zum Zeichnen von Liniennetzplänen, wie man sie von U-Bahn und S-Bahn kennt. Du legst Stationen und Linien an, ordnest sie einander zu und exportierst den fertigen Plan als Bild, Vektorgrafik oder PDF. Es eignet sich für echte Netze genauso wie für erfundene Städte.

![Beispielplan der erfundenen Stadt Falkenmünde](beispielplan.png)

## Funktionen

**Zeichnen**
- Linien im 45°-Schema oder in freien Winkeln, umschaltbar für den ganzen Plan oder einzelne Abschnitte
- Parallele Linien laufen automatisch nebeneinander, auch wenn sie an verschiedenen Stationen halten
- Stationsnamen suchen sich selbst einen freien Platz und lassen sich von Hand verschieben
- Äste, Ringlinien und durchfahrende Linien
- Raster, Hilfslinien, Kopieren und Einfügen, Rückgängig

**Gestalten**
- Acht Verkehrsmittel, von der U-Bahn bis zur Seilbahn, mit eigener Farbe, Breite und Strichart je Linie
- Tarifzonen, Gewässer, Parks, Stadtgebiete und Flüsse
- 18 Symbole, zum Beispiel Aufzug, Flughafen und Krankenhaus
- Stationen als geplant oder geschlossen markieren
- Fußwege zwischen Stationen
- Legende, die sich aus dem Plan selbst ausfüllt

**Auswerten**
- Verbindungssuche mit Umstiegen und Fahrzeit
- Linienverzeichnis mit allen Stationen und Umstiegen

**Ausgeben**
- PNG mit bis zu 8000 Pixel Breite, auch mit durchsichtigem Hintergrund
- SVG zum Weiterbearbeiten
- PDF von A4 bis A0, auf Wunsch mit Linienverzeichnis
- CSV-Tabelle aller Linien und Stationen

## Installation

1. Lade unter **Releases** die aktuelle Datei `Linienwerk-1.0.1.exe` herunter.
2. Starte sie per Doppelklick. Eine Installation ist nicht nötig.

Das Programm ist nicht signiert, deshalb kann Windows beim ersten Start warnen. Klicke dann auf „Weitere Informationen“ und „Trotzdem ausführen“.

Voraussetzung ist ein 64-Bit-Windows.

## Erste Schritte

Beim ersten Start öffnet sich ein Beispielplan. Für einen eigenen Plan:

1. Klicke auf **Neu** und wähle das Werkzeug **Linie**.
2. Klicke ins Raster. Jeder Klick legt eine Station an und verbindet sie mit der vorherigen.
3. Drücke die Eingabetaste, um die Linie zu beenden.
4. Doppelklicke auf eine Station, um sie umzubenennen.

Du kannst auch zuerst nur Stationen setzen und sie danach in der rechten Leiste den Linien zuordnen.

### Wichtige Tasten

| Taste | Funktion |
| --- | --- |
| `V` | Auswahl |
| `S` | Station setzen |
| `L` | Linie zeichnen |
| `F` | Fläche zeichnen |
| `W` | Fluss zeichnen |
| `Y` | Symbol setzen |
| `T` | Text setzen |
| `U` | Fußweg |
| `R` | Verbindung suchen |
| `Strg` + `D` | Auswahl oder Linie verdoppeln |
| `Strg` + `F` | Station suchen |
| `Strg` + `I` | Plan importieren |
| `Strg` + `E` | Exportieren |
| `F1` | Alle Tasten anzeigen |

## Dateiformat

Pläne werden als `.netzplan` gespeichert. Das sind lesbare JSON-Dateien. Version 1.0.1 öffnet auch Pläne aus Version 1.0.0 und legt vor dem ersten Überschreiben eine Sicherung an.

## Selbst bauen

Du brauchst [Node.js](https://nodejs.org). Gebaut wurde das Programm mit Version 22.

```bash
npm install
npm start        # Programm starten
npm run build    # Windows-Programm in dist/ erzeugen
```

| Datei | Aufgabe |
| --- | --- |
| `src/core.js` | Datenmodell, Linienführung, Verbindungssuche |
| `src/render.js` | Zeichnen des Plans als SVG |
| `src/app.js` | Bedienung |
| `src/panels.js` | Seitenleisten |
| `src/export.js` | Exporte und Linienverzeichnis |
| `src/main.js` | Fenster, Menü und Dateien |

Linienwerk basiert auf [Electron](https://www.electronjs.org).

## Änderungen

### 1.0.1
- Behoben: Parallele Linien mit unterschiedlichen Halten lagen übereinander
- Neu: Pläne importieren, Verbindungssuche, Fußwege, Stationsstatus, Zusatznamen, Kopieren und Verdoppeln, Ebenen, Hilfslinien, Liniennummern unterwegs, Stationssuche

### 1.0.0
- Erste Version

## Schriften

Die mitgelieferten Schriften Barlow und Overpass stehen unter der SIL Open Font License.
