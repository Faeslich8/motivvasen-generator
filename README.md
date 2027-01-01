# Motivvasen-Generator

Erzeugt Vasen für den Mehrfarb-3D-Druck: Bild hochladen, als umlaufendes Motiv auf die Vase legen, je Farbe eine STL-Datei herunterladen.

*Generates vases for multi-colour 3D printing: upload an image, wrap it around the vase as a repeating motif, download one STL per colour. The interface is available in English and German; the source comments are in German.*

**Im Browser öffnen:** https://faeslich8.github.io/motivvasen-generator/

## Was er kann

- Vasenform frei einstellbar: Vorlagen, Höhe, Durchmesser, Profil über Stützpunkte
- Eigene Bilder (PNG, JPG, SVG) oder Text als Motiv, beliebig oft am Umfang wiederholt
- Zierbänder: Punkte, Ring, Zickzack, Welle, Mäander
- Bänder dürfen sich überschneiden: gleiche Farben verschmelzen zu einem Teil, bei verschiedenen Farben liegt die höhere Ebene oben
- Motive bündig eingelegt oder als Relief
- Körper und Einlagen sind geschlossene Volumenkörper, die exakt ineinander passen
- Oberfläche auf Deutsch und Englisch: richtet sich nach dem Browser, Umschalter oben rechts, fest wählbar mit `?lang=de` oder `?lang=en`
- Export als ZIP mit einer STL-Datei je Farbe, für Bambu Studio, OrcaSlicer und PrusaSlicer

Alles wird im Browser berechnet. Hochgeladene Bilder verlassen das Gerät nicht, und die Seite lädt nichts von fremden Servern nach.

## Benutzen

1. Seite öffnen, im Reiter **Motiv** ein Bild hochladen.
2. Im Reiter **Form** die Vase anpassen, im Reiter **Druck** Wandstärke und Auflösung.
3. Im Reiter **Export** die ZIP-Datei laden, entpacken und alle STL-Dateien gemeinsam in den Slicer ziehen. Die Rückfrage, ob sie als ein Objekt mit mehreren Teilen geladen werden sollen, mit Ja beantworten und jedem Teil ein Filament zuweisen.

Die Datei `index.html` läuft auch ohne Internet: herunterladen und im Browser öffnen.

## Verweise anpassen

Oben in `index.html` stehen bei `window.VASE_LINKS` die Adressen für Spenden, Quelltext, Beispiele und Impressum. Leere Einträge werden nicht angezeigt; die Verweise erscheinen im Reiter **Export**.

## Aus den Quellen bauen

`index.html` wird aus den Dateien in `src/` zusammengesetzt und braucht dafür nur Node.js:

```
node build.mjs
```

Das Ergebnis liegt danach in `dist/github/index.html`. Einträge in `window.VASE_LINKS` stehen in `build.mjs`, damit sie beim nächsten Bauen erhalten bleiben.

| Datei | Inhalt |
| --- | --- |
| `src/core.js` | Geometrie: Profil, Bildaufbereitung, Vernetzung, STL- und ZIP-Ausgabe |
| `src/motifs.js` | Mitgelieferte Beispielmotive |
| `src/i18n.js` | Englische Übersetzung und Sprachwahl |
| `src/app.js` | Oberfläche, 3D-Vorschau, Profileditor, Export |
| `src/page.html` | Seitengerüst und Gestaltung |

## Unterstützen

Der Generator ist kostenlos. Wer mag, kann die Arbeit mit einer Spende unterstützen (der Link folgt).
