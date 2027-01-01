/* Motivvasen-Generator – Sprachen. Ausgangssprache ist Deutsch; EN ordnet jedem deutschen Text den englischen zu. */
(function () {
  'use strict';
  const EN = {
    // Kopf, Vorschau, Kennwerte
    'Motivvasen-Generator': 'Motif Vase Generator',
    'Bild hochladen, Vase formen, je Farbe eine STL-Datei für den Mehrfarbdruck.': 'Upload an image, shape the vase, get one STL per colour for multi-colour printing.',
    'STL herunterladen': 'Download STL',
    '3D-Vorschau der Vase': '3D preview of the vase',
    'Automatisch drehen': 'Rotate automatically',
    'Ansicht zurücksetzen': 'Reset view',
    'Ziehen dreht · Mausrad zoomt': 'Drag to rotate · Scroll to zoom',
    'rechnet …': 'computing …',
    'Kennwerte': 'Key figures',
    'Abmessungen': 'Dimensions', 'Öffnung': 'Opening', 'Wand / Boden': 'Wall / floor', 'Inhalt': 'Capacity', 'Masse': 'Mass', 'Überhang max.': 'Max. overhang',
    'Einstellungen': 'Settings', 'Motiv': 'Motif', 'Form': 'Shape', 'Druck': 'Print', 'Export': 'Export',
    'mm innen': 'mm inside', 'g massiv': 'g solid', 'bei {0} mm': 'at {0} mm',
    // Auswahllisten
    'Entwurf · 0,6 mm': 'Draft · 0.6 mm', 'Normal · 0,4 mm': 'Normal · 0.4 mm', 'Fein · 0,28 mm': 'Fine · 0.28 mm',
    'Punkte': 'Dots', 'Ring': 'Ring', 'Zickzack': 'Zigzag', 'Welle': 'Wave', 'Mäander': 'Meander',
    'Bauchvase': 'Belly vase', 'Zylinder': 'Cylinder', 'Flasche': 'Bottle', 'Kelch': 'Goblet', 'Amphore': 'Amphora', 'Kugel': 'Sphere', 'Schale': 'Bowl',
    'Serif': 'Serif', 'Grotesk': 'Sans serif', 'Schmal': 'Condensed', 'Schreibschrift': 'Script',
    'Blüte': 'Blossom', 'Fisch': 'Fish', 'Lotus': 'Lotus', 'Ginkgo': 'Ginkgo', 'Zweig': 'Twig', 'Wellen': 'Waves',
    // Form
    'Halbschnitt der Vase. Stützpunkte ziehen; mit den Pfeiltasten wird der gewählte Punkt verschoben.': 'Half section of the vase. Drag the control points; the arrow keys move the selected point.',
    'Höhe': 'Height', 'Durchmesser': 'Diameter', 'Farbe des Körpers': 'Body colour', 'Grundform': 'Basic shape', 'Halbschnitt': 'Half section',
    'Punkte ziehen formt die Kontur. Doppelklick auf die Kontur setzt einen Punkt, Doppelklick auf einen Punkt löscht ihn.': 'Drag the points to shape the outline. Double-click the outline to add a point, double-click a point to delete it.',
    'Stützpunkte': 'Control points', 'Punkt hinzufügen': 'Add point', 'Körper': 'Body',
    'Farbe in der Vorschau. Das Filament weist du im Slicer zu.': 'Preview colour only. You assign the filament in the slicer.',
    'Höhe des Stützpunkts': 'Height of the control point', 'Durchmesser am Stützpunkt': 'Diameter at the control point', 'Punkt löschen': 'Delete point',
    'Rand': 'Rim', 'Fuß': 'Foot', 'Ø außen': 'Outer ⌀',
    // Bänder
    'kein Bild': 'no image', '1 Bild': '1 image', '{0} Bilder': '{0} images',
    '{0} · {1}× · {2} mm hoch · Mitte {3}': '{0} · {1}× · {2} mm high · centre {3}',
    '{0} Stück · {1} × {2} mm · Mitte {3}': '{0} pcs · {1} × {2} mm · centre {3}',
    '{0} mm breit · Mitte {1}': '{0} mm wide · centre {1}',
    '{0} mm hoch · Linie {1} mm · Mitte {2}': '{0} mm high · line {1} mm · centre {2}',
    '{0}× · {1} mm hoch · Mitte {2}': '{0}× · {1} mm high · centre {2}',
    'Ebene': 'Layer', '{0} (Ebene {1})': '{0} (layer {1})',
    'Überschneidet sich mit {0}: gleiche Farbe, die Flächen verschmelzen zu einem Teil.': 'Overlaps {0}: same colour, so the areas merge into one part.',
    'Überschneidet sich mit {0}: wo sich verschiedene Farben decken, liegt die höhere Ebene oben.': 'Overlaps {0}: where different colours meet, the higher layer is on top.',
    'Bild': 'Image', 'Text': 'Text', 'an': 'on',
    'Ein Bild konnte der Browser nicht lesen. PNG, JPG, WebP und SVG funktionieren.': 'The browser could not read one image. PNG, JPG, WebP and SVG work.',
    '{0} Bilder konnte der Browser nicht lesen. PNG, JPG, WebP und SVG funktionieren.': 'The browser could not read {0} images. PNG, JPG, WebP and SVG work.',
    'Das Beispiel konnte nicht geladen werden.': 'The example could not be loaded.', 'Der Schriftzug konnte nicht gezeichnet werden.': 'The lettering could not be drawn.',
    'Farbe für {0}': 'Colour of {0}', 'Band entfernen': 'Remove band', '{0} entfernen': 'Remove {0}', 'Bild {0} wählen': 'Select image {0}', 'Bild {0} entfernen': 'Remove image {0}',
    'Noch kein Band. Füge unten ein Motiv oder ein Muster hinzu.': 'No band yet. Add a motif or a pattern below.', 'Band hinzufügen': 'Add band',
    'Jedes Band läuft einmal um die Vase. Bänder gleicher Farbe landen in derselben STL-Datei, jede weitere Farbe bekommt eine eigene. Bänder dürfen sich überschneiden: So lassen sich Ringe, Punkte und Motive verbinden. Bilder lassen sich auch auf die Seite ziehen oder einfügen.': 'Each band runs once around the vase. Bands of the same colour go into the same STL file, every other colour gets its own. Bands may overlap, so you can combine rings, dots and motifs. You can also drag images onto the page or paste them.',
    'Mitte auf Höhe': 'Centre at height', 'Verdrehen': 'Rotate', 'Beispiel': 'Example', 'Beispiele': 'Examples', 'Bild entfernen': 'Remove image', 'Bild hochladen': 'Upload image',
    'Keine Dateiauswahl erschienen? Dann blockiert Firefox sie. Das passiert, wenn für Firefox die Berechtigungen Kamera, Mikrofon oder „Musik und Audio“ abgelehnt wurden. Erlaube sie in den Android-Einstellungen unter Apps → Firefox → Berechtigungen, oder kopiere das Bild und füge es in das Feld darunter ein.': 'No file picker? Then Firefox is blocking it. This happens when the camera, microphone or “Music and audio” permission was denied for Firefox. Allow them in the Android settings under Apps → Firefox → Permissions, or copy the image and paste it into the field below.',
    'Keine Dateiauswahl erschienen? Dann blockiert der Browser sie. Kopiere das Bild und füge es in das Feld darunter ein, oder öffne die Seite in einem anderen Browser.': 'No file picker? Then the browser is blocking it. Copy the image and paste it into the field below, or open the page in another browser.',
    'Bild aus der Zwischenablage einfügen': 'Paste image from the clipboard', 'Oder Bild kopieren, hier lange drücken und einfügen': 'Or copy an image, long-press here and paste', 'Oder Bild kopieren und hier einfügen (Strg+V)': 'Or copy an image and paste it here (Ctrl+V)',
    'In der Zwischenablage liegt kein Bild. Im Bildprogramm oder Browser „Bild kopieren“ wählen und noch einmal einfügen.': 'There is no image on the clipboard. Choose “Copy image” in your image editor or browser and paste again.',
    'Eingefügt': 'Pasted', 'Bilder wechseln sich reihum ab': 'Images take turns', 'Schriftzug als Motiv': 'Lettering as motif', 'Schriftart': 'Font',
    'Alles, was im Bild nicht durchsichtig ist, wird Motiv.': 'Everything in the image that is not transparent becomes the motif.',
    'Motiv wird alles, was sich vom Hintergrund abhebt. Der Hintergrund wird am Bildrand abgelesen.': 'Everything that stands out from the background becomes the motif. The background is read from the image edge.',
    'Dunkle Flächen werden Motiv.': 'Dark areas become the motif.', 'Helle Flächen werden Motiv.': 'Light areas become the motif.', 'Erkannt: ': 'Detected: ', ' Die Schwelle verschiebt die Grenze.': ' The threshold moves the boundary.',
    'Schwelle': 'Threshold', 'Motiv ist': 'Motif is', 'Woran das Motiv erkannt wird': 'How the motif is detected', 'Auto': 'Auto', 'dunkel': 'dark', 'hell': 'light', 'deckend': 'opaque',
    'Lade ein Bild hoch oder nimm ein Beispiel. Dunkle Flächen werden zum Motiv; bei durchsichtigem Hintergrund zählt alles Deckende.': 'Upload an image or pick an example. Dark areas become the motif; with a transparent background, everything opaque counts.',
    'Wiederholungen': 'Repeats', 'Bandhöhe': 'Band height', 'Einpassung': 'Fit', 'Proportional': 'Proportional', 'Füllen (nahtlos)': 'Fill (seamless)', 'Größe': 'Size', 'Kontur verstärken': 'Thicken outline', 'Glätten': 'Smooth',
    'Jedes zweite Motiv spiegeln': 'Mirror every other motif', 'Negativ: Band füllen, Motiv aussparen': 'Negative: fill the band, cut out the motif',
    'Punkte je Reihe': 'Dots per row', 'Reihen': 'Rows', 'Breite': 'Width', 'Reihenabstand': 'Row spacing', 'Reihen versetzen': 'Stagger rows', 'Linienstärke': 'Line width',
    'Die Anzahl der Mäander ergibt sich aus der Bandhöhe, damit die Felder quadratisch bleiben.': 'The number of meanders follows from the band height, so the cells stay square.',
    // Druck
    'Einlegetiefe': 'Inlay depth', 'Auflösung': 'Resolution', 'Material': 'Material', 'Wand': 'Wall', 'Wandstärke': 'Wall thickness', 'Bodenstärke': 'Floor thickness',
    'Die Wand ist überall mindestens so dick, senkrecht zur Oberfläche gemessen. An schrägen Stellen fällt sie waagrecht entsprechend breiter aus.': 'The wall is at least this thick everywhere, measured perpendicular to the surface. On slopes it is correspondingly wider horizontally.',
    'Überstand': 'Relief height', 'Kleinteile entfernen': 'Remove small bits',
    '<b>Bündig eingelegt</b> (Überstand 0) entspricht dem Mehrfarbdruck. 0,8 mm Tiefe sind zwei Wandlinien einer 0,4-mm-Düse und decken auch dunkel auf hell. <b>Mit Überstand</b> steht das Motiv als Relief vor – für den einfarbigen Druck beiden Teilen dasselbe Filament geben.': '<b>Flush inlay</b> (relief height 0) is what you want for multi-colour printing. A depth of 0.8 mm equals two wall lines of a 0.4 mm nozzle and also covers dark on light. <b>With relief height</b> the motif stands out from the surface – for single-colour prints, give both parts the same filament.',
    'Netz': 'Mesh', 'Die Zahl ist die kleinste Kantenlänge am Motiv. „Normal“ passt zur 0,4-mm-Düse.': 'The number is the smallest edge length along the motif. “Normal” suits a 0.4 mm nozzle.', 'Dichte für die Masse': 'Density for the mass',
    // Export
    'teil': 'part', 'Alle STL-Dateien als ZIP': 'All STL files as ZIP', 'Dateien': 'Files', 'Im Slicer': 'In the slicer',
    'ZIP entpacken und alle STL-Dateien gemeinsam in den Slicer ziehen.': 'Unpack the ZIP and drag all STL files into the slicer together.',
    'Die Rückfrage, ob die Dateien als ein Objekt mit mehreren Teilen geladen werden sollen, mit Ja beantworten. So bleiben die Teile exakt ineinander.': 'When asked whether to load the files as one object with multiple parts, answer Yes. This keeps the parts exactly aligned.',
    'In der Objektliste jedem Teil sein Filament zuweisen.': 'Assign a filament to each part in the object list.',
    'So funktioniert es in Bambu Studio, OrcaSlicer und PrusaSlicer. Maße in Millimetern, die Vase steht auf z = 0. Die Dateien sind geschlossene Volumenkörper; Füllung und Wandlinien bestimmt der Slicer.': 'This works in Bambu Studio, OrcaSlicer and PrusaSlicer. Dimensions are in millimetres, the vase stands on z = 0. The files are closed solids; infill and wall lines are up to the slicer.',
    'Spenden': 'Donate', 'Quelltext auf GitHub': 'Source on GitHub', 'Impressum': 'Legal notice', 'Über das Projekt': 'About this project',
    'Der Generator ist kostenlos und rechnet vollständig in deinem Browser. Wenn er dir Arbeit abnimmt, freue ich mich über eine kleine Spende.': 'The generator is free and runs entirely in your browser. If it saves you some work, a small donation is appreciated.',
    'Einzeln speichern': 'Save separately', 'Zusammen {0} Dreiecke bei {1} Segmenten am Umfang.': '{0} triangles in total, {1} segments around the circumference.',
    'Dateien werden gepackt …': 'Packing files …', 'motivvase.zip': 'motif-vase.zip', 'LIESMICH.txt': 'README.txt',
    '{0} gespeichert ({1}, {2} STL-Dateien).': '{0} saved ({1}, {2} STL files).', '{0} erzeugt ({1}, {2} STL-Dateien).': '{0} created ({1}, {2} STL files).',
    'Diese Ansicht erlaubt kein Speichern von Dateien.': 'This view does not allow saving files.', 'Speichern abgebrochen.': 'Saving cancelled.',
    'Es ist noch ein Speichern-Dialog offen. Kurz warten und erneut versuchen.': 'Another save dialog is still open. Wait a moment and try again.',
    'Die Datei ist zu groß für dieses Ziel. Wähle unter „Druck“ die Auflösung „Entwurf“.': 'The file is too large for this destination. Choose the “Draft” resolution under “Print”.',
    'ZIP-Dateien lassen sich in dieser Ansicht gerade nicht speichern.': 'ZIP files cannot be saved in this view right now.', 'Speichern hat nicht geklappt': 'Saving failed',
    'Motivvase': 'Motif vase', 'Maße: Durchmesser {0} mm, Höhe {1} mm': 'Size: diameter {0} mm, height {1} mm',
    'Wand {0} mm, Boden {1} mm, Einlegetiefe {2} mm': 'Wall {0} mm, floor {1} mm, inlay depth {2} mm', ', Überstand {0} mm': ', relief height {0} mm',
    'Dateien (je Farbe eine):': 'Files (one per colour):', '  {0}  –  {1}, Vorschaufarbe {2}, {3} Dreiecke': '  {0}  –  {1}, preview colour {2}, {3} triangles',
    'Im Slicer (Bambu Studio, OrcaSlicer, PrusaSlicer):': 'In the slicer (Bambu Studio, OrcaSlicer, PrusaSlicer):', '  1. Alle STL-Dateien gemeinsam in den Slicer ziehen.': '  1. Drag all STL files into the slicer together.',
    '  2. Die Rückfrage, ob sie als ein Objekt mit mehreren Teilen geladen werden sollen, mit Ja beantworten.': '  2. When asked whether to load them as one object with multiple parts, answer Yes.',
    '  3. In der Objektliste jedem Teil sein Filament zuweisen.': '  3. Assign a filament to each part in the object list.',
    'Einheit Millimeter, die Vase steht auf z = 0. Alle Teile sind geschlossene Volumenkörper und passen exakt ineinander.': 'Units are millimetres, the vase stands on z = 0. All parts are closed solids and fit together exactly.',
    // Hinweise
    'Die Geometrie konnte nicht berechnet werden: ': 'The geometry could not be computed: ',
    'Überhang bis {0}° auf {1} mm Höhe. Das braucht Stützen oder eine flachere Kontur.': 'Overhang of up to {0}° at a height of {1} mm. This needs supports or a gentler outline.',
    '{0} ist zu schmal und wird weggelassen.': '{0} is too narrow and is left out.', '{0}: noch kein Bild gewählt.': '{0}: no image selected yet.',
    '{0} ergibt keine druckbare Fläche. Schwelle, Größe oder Linienstärke prüfen.': '{0} has no printable area. Check threshold, size or line width.',
    'Ein weiterer Hinweis.': 'One more note.', '{0} weitere Hinweise.': '{0} more notes.',
    'Die 3D-Vorschau braucht WebGL 2. Die Zeichnung im Reiter „Form“ und der Export funktionieren trotzdem.': 'The 3D preview needs WebGL 2. The drawing in the “Shape” tab and the export still work.',
    'Motivvasen-Generator – STL-Vasen mit eigenem Bildmotiv': 'Motif Vase Generator – STL vases with your own image',
  };
  const missing = new Set();
  let lang = 'de';
  function t(s, ...v) {
    let r = s;
    if (lang === 'en') { if (Object.prototype.hasOwnProperty.call(EN, s)) r = EN[s]; else missing.add(s); }
    return v.length ? r.replace(/\{(\d)\}/g, (m, i) => String(v[i])) : r;
  }
  // Reihenfolge: ?lang=… in der Adresse, frühere Wahl, Browsersprache
  function detect() {
    const q = /[?&]lang=(de|en)\b/.exec(location.search); if (q) return q[1];
    try { const s = localStorage.getItem('vase-lang'); if (s === 'de' || s === 'en') return s; } catch (e) { /* Speicher gesperrt */ }
    return /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
  }
  // Feste Texte des Seitengerüsts: deutsche Fassung merken, dann je Sprache einsetzen
  const fixed = [];
  function collect(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { const s = n.data.trim(); if (EN[s]) fixed.push(x => { n.data = n.data.replace(n.data.trim(), x(s)); }); }
    root.querySelectorAll('[title],[aria-label]').forEach(el => ['title', 'aria-label'].forEach(a => { const s = el.getAttribute(a); if (EN[s]) fixed.push(x => el.setAttribute(a, x(s))); }));
  }
  function set(l, keep) {
    lang = l === 'en' ? 'en' : 'de';
    document.documentElement.lang = lang;
    document.title = t('Motivvasen-Generator – STL-Vasen mit eigenem Bildmotiv');
    fixed.forEach(f => f(t));
    if (keep) try { localStorage.setItem('vase-lang', lang); } catch (e) { /* Speicher gesperrt */ }
  }
  window.VaseText = { t, set, detect, collect, EN, missing, get lang() { return lang; } };
})();
