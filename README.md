# Linienwerk

Linienwerk ist ein Programm für Windows, macOS und Ubuntu zum Zeichnen von Liniennetzplänen, wie man sie von U-Bahn und S-Bahn kennt. Du legst Stationen und Linien an, ordnest sie einander zu und exportierst den fertigen Plan als Bild, Vektorgrafik oder PDF. Es eignet sich für echte Netze genauso wie für erfundene Städte.

![Beispielplan der erfundenen Stadt Falkenmünde](beispielplan.png)

## Funktionen

**Zeichnen**
- Linien im 45°-Schema oder in freien Winkeln, umschaltbar für den ganzen Plan oder einzelne Abschnitte
- Parallele Linien laufen automatisch nebeneinander, auch wenn sie an verschiedenen Stationen halten
- Stationsnamen suchen sich selbst einen freien Platz und lassen sich von Hand verschieben
- Linien an eine Strecke binden: Ein Expresszug läuft neben den anderen Linien, ohne überall zu halten
- Äste, Ringlinien und offene Enden mit Pfeil, wenn eine Linie den Plan verlässt
- Raster, Hilfslinien, Kopieren und Einfügen, Rückgängig

**Gestalten**
- Acht Verkehrsmittel, von der U-Bahn bis zur Seilbahn, mit eigener Farbe, Breite und Strichart je Linie
- Tarifzonen, Gewässer, Parks, Stadtgebiete, Flüsse und Verbundgrenzen
- 18 Symbole, zum Beispiel Aufzug, Flughafen und Krankenhaus
- Eigene Symbole: aus über 50.000 Icons von [Iconstack](https://iconstack.io) suchen, selbst zeichnen, als Kürzel wie P+R oder aus einer SVG-Datei
- Geplante und gesperrte Stationen in je vier Darstellungen, Farbe und Namensstil einstellbar
- Streckenabschnitte sperren, auch nur für einzelne Linien, mit Hinweis und Ersatzverkehr
- Tunnel, Fahrtrichtung, Kasten-Stationen, Hinweiskästen und Liniennummern entlang der Strecke
- Suchgitter mit Planquadraten
- Fußwege zwischen Stationen
- Legende, die sich aus dem Plan selbst ausfüllt

**Auswerten**
- Verbindungssuche mit Umstiegen und Fahrzeit, die Sperrungen berücksichtigt
- Linienverzeichnis mit Umstiegen, Takt, Sperrungen und Stationsregister

**Ausgeben**
- PNG mit bis zu 8000 Pixel Breite, auch mit durchsichtigem Hintergrund
- SVG zum Weiterbearbeiten
- PDF von A4 bis A0, auf Wunsch mit Linienverzeichnis
- CSV-Tabelle aller Linien und Stationen

## So sieht es aus

| Expresslinie an eine Strecke binden | Strecke sperren |
| --- | --- |
| ![Werkzeug Binden mit der Linie RE5](bilder/binden.png) | ![Werkzeug Sperren mit eingetragenen Abschnitten](bilder/sperren.png) |

| Eigene Symbole erstellen | Der ganze Plan im Überblick |
| --- | --- |
| ![Editor für eigene Symbole](bilder/symbole.png) | ![Programmfenster mit dem Beispielplan](bilder/uebersicht.png) |

## Installation

**Windows**

1. Lade unter **Releases** die aktuelle Datei `Linienwerk-1.0.2.exe` herunter.
2. Starte sie per Doppelklick. Eine Installation ist nicht nötig.

Das Programm ist nicht signiert, deshalb kann Windows beim ersten Start warnen. Klicke dann auf „Weitere Informationen“ und „Trotzdem ausführen“. Voraussetzung ist ein 64-Bit-Windows.

**macOS (Testversion)**

1. Lade beim [Mac-Release](https://github.com/tommybeier/linienwerk/releases/tag/v1.0.2-mac) die passende Datei herunter. Welchen Chip dein Mac hat, steht im Apple-Menü unter „Über diesen Mac“.
   - Apple-Chip (M1 und neuer): `Linienwerk-1.0.2-Mac-arm64.zip`
   - Intel: `Linienwerk-1.0.2-Mac-x64.zip`
2. Entpacke die Datei und ziehe `Linienwerk` in den Ordner „Programme“.
3. Starte Linienwerk. Beim ersten Mal blockiert macOS den Start. Öffne dann die Systemeinstellungen, gehe zu „Datenschutz & Sicherheit“ und klicke unten auf „Dennoch öffnen“.

Voraussetzung ist macOS 13 oder neuer. Statt `Strg` benutzt du am Mac die Taste `Cmd`.

**Ubuntu und Debian**

```bash
curl -fsSL https://raw.githubusercontent.com/tommybeier/linienwerk/main/install.sh | bash
```

Das Skript lädt das `.deb`-Paket aus dem neuesten Release und installiert es mit `apt`. Danach steht Linienwerk im Anwendungsmenü und öffnet `.netzplan`-Dateien per Doppelklick. Entfernen: `sudo apt remove linienwerk`.

## Erste Schritte

Beim ersten Start öffnet sich ein Beispielplan. Ein weiterer liegt unter [`beispiele/Falkenmuende.netzplan`](beispiele/Falkenmuende.netzplan), er zeigt auch Sperrungen, Ersatzverkehr und eigene Symbole. Für einen eigenen Plan:

1. Klicke auf **Neu** und wähle das Werkzeug **Linie**.
2. Klicke ins Raster. Jeder Klick legt eine Station an und verbindet sie mit der vorherigen.
3. Drücke die Eingabetaste, um die Linie zu beenden.
4. Doppelklicke auf eine Station, um sie umzubenennen.

Du kannst auch zuerst nur Stationen setzen und sie danach in der rechten Leiste den Linien zuordnen.

### Wichtige Tasten

Am Mac gilt `Cmd` statt `Strg`.

| Taste | Funktion |
| --- | --- |
| `V` | Auswahl |
| `S` | Station setzen |
| `L` | Linie zeichnen |
| `B` | Linie an eine Strecke binden |
| `X` | Strecke sperren |
| `F` | Fläche zeichnen |
| `W` | Fluss oder Grenze zeichnen |
| `Y` | Symbol setzen |
| `T` | Text setzen |
| `U` | Fußweg |
| `R` | Verbindung suchen |
| `Strg` + Klick | Beim Zeichnen: Strecke ohne Halt folgen, im Leeren mit Pfeil enden |
| `Strg` + `K` | Eigene Symbole |
| `Strg` + `D` | Auswahl oder Linie verdoppeln |
| `Strg` + `F` | Station suchen |
| `Strg` + `I` | Plan importieren |
| `Strg` + `E` | Exportieren |
| `F1` | Alle Tasten anzeigen |

## Dateiformat

Pläne werden als `.netzplan` gespeichert. Das sind lesbare JSON-Dateien. Version 1.0.2 öffnet auch Pläne aus 1.0.0 und 1.0.1 und legt vor dem ersten Überschreiben eine Sicherung an.

## Symbole aus dem Internet

Nur die Symbolsuche braucht eine Internetverbindung. Beim ersten Suchen lädt das Programm das Verzeichnis von Iconstack (etwa 8 MB) und behält es auf deinem Rechner. Jedes verwendete Symbol wird im Plan gespeichert, der Plan funktioniert danach auch offline. Übertragen wird nur dein Suchbegriff. Markenlogos findest du in der Sammlung „Marken“. Beachte dort die Rechte der Markeninhaber.

## Selbst bauen

Du brauchst [Node.js](https://nodejs.org). Gebaut wurde das Programm mit Version 22.

```bash
npm install
npm start            # Programm starten
npm run build        # Windows-Programm in dist/ erzeugen
npm run build:mac    # Mac-Programme (Apple-Chip und Intel) in dist/ erzeugen
npm run build:linux  # Linux-Programm in dist/ erzeugen
# (alternativ linux durch deb/rpm/pacman/apk/freebsd/AppImage ersetzen)
```

| Datei | Aufgabe |
| --- | --- |
| `src/core.js` | Datenmodell, Linienführung, Verbindungssuche |
| `src/render.js` | Zeichnen des Plans als SVG |
| `src/app.js` | Bedienung |
| `src/panels.js` | Seitenleisten |
| `src/export.js` | Exporte und Linienverzeichnis |
| `src/editor.js` | Editor für eigene Symbole |
| `src/iconstack.js` | Verbindung zu Iconstack |
| `src/main.js` | Fenster, Menü und Dateien |

Linienwerk basiert auf [Electron](https://www.electronjs.org).

## Änderungen

### 1.0.2
- Neu: Fassung für macOS mit Apple-Chip und Intel (Testversion)
- Neu: Linien an eine Strecke binden, damit Züge mit weniger Halten parallel verlaufen
- Neu: Offene Linienenden mit Pfeil und vier weiteren Formen
- Neu: Editor für eigene Symbole mit Suche bei Iconstack
- Neu: Streckenabschnitte sperren, als geplant oder mit weniger Fahrten markieren, mit Hinweis und Ersatzverkehr
- Neu: Suchgitter, Stationsregister, Tunnel, Fahrtrichtung, Verbundgrenzen, Kasten-Stationen, Hinweiskästen, Liniennummern entlang der Strecke, Takt, Stand und Herausgeber
- Besser: Geplante und gesperrte Stationen sind klarer erkennbar und lassen sich gestalten
- Behoben: Das Linienverzeichnis öffnete sich am unteren Ende

### 1.0.1
- Behoben: Parallele Linien mit unterschiedlichen Halten lagen übereinander
- Neu: Pläne importieren, Verbindungssuche, Fußwege, Stationsstatus, Zusatznamen, Kopieren und Verdoppeln, Ebenen, Hilfslinien, Liniennummern unterwegs, Stationssuche

### 1.0.0
- Erste Version

## Schriften

Die mitgelieferten Schriften Barlow und Overpass stehen unter der SIL Open Font License. Die Icons aus Iconstack stammen aus freien Sammlungen, laut Anbieter unter der MIT-Lizenz. Die vollständigen Lizenztexte stehen in [`DRITTLIZENZEN.txt`](DRITTLIZENZEN.txt).

## macOS

Die Mac-Fassung geht auf einen Beitrag von [Dangelmanu](https://github.com/Dangelmanu) zurück.

- Menü und Tastenkürzel verwenden `Cmd` statt `Strg`
- Eigenes Programm-Menü und Fenster-Menü wie am Mac üblich
- Kopieren, Einfügen und Rückgängig funktionieren auch in Textfeldern
- `.netzplan`-Dateien lassen sich per Doppelklick im Finder öffnen

Auf einem Mac liegen die Programme nach `npm run build:mac` als ZIP-Dateien unter `dist/`.
