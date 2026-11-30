
# Vokabeln Französisch

Persönliche Lern-App (PWA) für Französisch-Vokabeln. Läuft komplett im Browser,
speichert alles lokal (IndexedDB) und funktioniert nach dem ersten Laden offline.

## Dateien
- `index.html`, `css/`, `js/`: die App
- `sw.js`: Offline-Funktion
- `beispiel/unite-1.json`: Beispielliste zum Testen

## Update der App
Wenn du Dateien änderst, erhöhe in `sw.js` die Zeile `const VERSION = 'v1';`
(z. B. auf `'v2'`). Sonst zeigt das iPad weiter die alte Version.
Deine Vokabeln und dein Lernstand bleiben bei Updates erhalten.

## Importformat
```json
{
  "version": 1,
  "liste": "Unité 1",
  "vokabeln": [
    { "fr": "la maison", "genus": "f", "fr_alternativen": [], "de": ["das Haus"],
      "satz_fr": "Nous habitons dans une grande maison.", "satz_de": "Wir wohnen in einem großen Haus.",
      "satz_quelle": "ki", "luecke": "maison", "hinweis": "" }
  ],
  "unsicher": []
}
```
