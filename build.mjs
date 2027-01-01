// Setzt die Quelltexte zu einer einzigen HTML-Datei zusammen.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = f => readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
const page = read('page.html'), core = read('core.js'), motifs = read('motifs.js'), i18n = read('i18n.js'), app = read('app.js');
for (const [n, s] of [['core', core], ['motifs', motifs], ['i18n', i18n], ['app', app]]) if (/<\/script/i.test(s)) throw new Error(n + ' enthält </script');
const scripts = `<script id="core-src">\n${core}\n</script>\n<script>\n${motifs}\n</script>\n<script>\n${i18n}\n</script>\n<script>\n${app}\n</script>`;
const fragment = page.replace('<!--SCRIPTS-->', () => scripts);
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/motivvasen-generator.html', import.meta.url), fragment);
// Eigenständige Fassung: dieselbe Seite im Grundgerüst, das auch die Veröffentlichung verwendet
const shell = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>\n${fragment}\n</body></html>`;
writeFileSync(new URL('./dist/standalone.html', import.meta.url), shell);
// Fassung für das eigene Hosting (GitHub Pages): keine Schriften von Google, eigener Kopf, Verweise zum Ausfüllen
const head = `<title>Motivvasen-Generator – STL-Vasen mit eigenem Bildmotiv</title>
<meta name="description" content="Kostenloser Generator für Vasen im Mehrfarbdruck: Bild hochladen, als umlaufendes Motiv auf die Vase legen, je Farbe eine STL-Datei herunterladen. Rechnet vollständig im Browser.">
<script>
  // Hier die eigenen Adressen eintragen. Leere Einträge werden nicht angezeigt.
  window.VASE_LINKS = {
    spenden: '',    // z. B. https://ko-fi.com/deinname oder https://paypal.me/deinname
    quelltext: 'https://github.com/Faeslich8/motivvasen-generator',
    beispiele: '',  // z. B. https://www.printables.com/@deinname
    impressum: ''   // z. B. ./impressum.html
  };
</script>`;
const local = fragment.replace(/<title>[^<]*<\/title>\n<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>\n/, '');
if (local === fragment || /googleapis|gstatic/.test(local)) throw new Error('Google-Schriften nicht entfernt');
mkdirSync(new URL('./dist/github/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/github/index.html', import.meta.url), `<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n${head}\n<style>html,body{height:100%}body{margin:0}[hidden]{display:none!important}</style>\n</head>\n<body>\n${local}\n</body>\n</html>\n`);
console.log('gebaut:', (fragment.length / 1024).toFixed(0) + ' kB');
