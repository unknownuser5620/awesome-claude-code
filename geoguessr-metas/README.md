# GeoGuessr Länder-Metas

Lern-App auf Deutsch: Woran erkennt man in GeoGuessr die 125 Länder mit Street View? Gezeichnete Straßenszenen zeigen Leitpfosten, Kennzeichen, Strommasten, Fahrbahnlinien, Schilder und das Google-Auto, jeweils beschriftet.

| Bereich | Wozu |
| --- | --- |
| Länder | Steckbrief je Land mit beschrifteter Szene, typischen Merkmalen, Verwechslungsgefahr und Karte |
| Finder | Hinweise antippen oder ein Wort vom Schild eingeben, übrig bleiben die passenden Länder |
| Training | Drei Übungen. Länder, die noch nicht sitzen, kommen öfter dran |
| Vergleich | Zwei oder drei Länder nebeneinander, Unterschiede zuerst |
| Spickzettel | Ein Merkmal in allen Ländern, dazu Sprachen, Buchstaben, Internet-Endungen und Vorwahlen |

**Fair spielen:** Die App ist zum Lernen und für die Analyse nach der Runde gedacht. In laufenden Runden verbieten die [GeoGuessr-Regeln](https://www.geoguessr.com/community-rules) Hilfe von außen, also auch diese Seite.

## Starten

`index.html` im Browser öffnen, mehr ist nicht nötig. Alternativ über einen kleinen Webserver:

```bash
python3 -m http.server 8000 --directory geoguessr-metas
```

Danach läuft die App unter <http://localhost:8000>. Nur die Schriften kommen von Google Fonts, ohne Netz springt eine Systemschrift ein. Der Lernstand liegt im Browser. Als Artefakt auf claude.ai wird er zusätzlich privat je Person gespeichert und gilt dann auf allen Geräten.

## Aufbau

Reines HTML, CSS und JavaScript ohne Build-Schritt.

| Datei | Inhalt |
| --- | --- |
| `data/europe.js` bis `data/oceania.js` | Länderdaten je Region |
| `data/extras.js` | Sondergebiete mit sehr wenigen Aufnahmen, Sprachen mit Buchstaben und Schilderwörtern |
| `data/world.js`, `flags.webp` | Karte und Flaggen, erzeugt mit `tools/build-assets.mjs` |
| `clues.js` | Beschriftungen aller Werte, Suche und Erkennung von Wörtern (ohne Seite nutzbar) |
| `parts.js`, `scene.js`, `art.js` | Zeichnungen: Einzelteile, Straßenszene, kleine Bilder |
| `labels.js` | Platzierung der Beschriftungen in der Szene |
| `app.js` | Zustand, Adressen, Auswahlfenster, Länderansicht |
| `finder.js`, `training.js`, `lists.js` | Die übrigen Bereiche |

## Datenfelder

Ein Land ist ein Objekt in `window.COUNTRIES`. Mehrere Werte stehen durch Leerzeichen getrennt, der typischste zuerst. Ein `?` dahinter heißt: kommt vor, ist aber nicht typisch. Der Finder wertet solche Treffer schwächer. Welche Werte es gibt und wie sie heißen, steht in `clues.js`.

| Feld | Bedeutung |
| --- | --- |
| `id`, `name`, `alt` | Ländercode (ISO 3166, klein), deutscher Name, weitere Namen für die Suche |
| `region`, `lat` | `eu af as na sa oc`; südlichster und nördlichster Breitengrad (für den Sonnenstand) |
| `cov: 'uncommon'` | Nur wenige Aufnahmen |
| `side` | `r` Rechtsverkehr, `l` Linksverkehr |
| `lang`, `tld`, `tel` | Sprachen (Schlüssel aus `LANGS`), Internet-Endungen, Vorwahl |
| `plate.f`, `plate.r` | Kennzeichenfarbe vorn und hinten, `none` heißt: vorn keins |
| `plate.strip`, `plate.shape`, `plate.mark` | Farbstreifen, Format (`long mid short`), Besonderheit wie Wappen oder Plaketten |
| `plate.text`, `code`, `fg`, `top`, `sub`, `right` | Nur für die Zeichnung: Beispieltext, Länderkürzel, Schriftfarbe, Text oben, unten und rechts |
| `line.c`, `line.e` | Mittellinie und Randlinie: `white yellow dashed` |
| `bollard` | Leitpfosten, benannt nach dem Land, für das er typisch ist. `no` steht für Norwegen |
| `pole`, `polemark`, `polebase` | Bauart des Strommasts, Markierung, gestrichener Fuß |
| `warn` | Warnschild: `tw` rotes Dreieck, innen weiß, `ty` rotes Dreieck, innen gelb, `dy` gelbe Raute, `cn` gelbes Dreieck mit schwarzem Rand |
| `chev` | Kurvenpfeil, erst Grundfarbe, dann Pfeilfarbe (`w` weiß, `r` rot, `y` gelb, `k` schwarz, `b` blau): `wr` ist weiß mit rotem Pfeil. `#` steht für ein Schild mit mehreren Pfeilen |
| `stop` | Text auf dem Stoppschild, `\|` trennt Zeilen. `-` heißt ohne Text, `hand` zeigt eine Hand |
| `dir`, `sign`, `road` | Farbe der Wegweiser auf Landstraßen, Beispielorte (`;` trennt Ziele, `\|` trennt Schriften), Straßennummer |
| `car`, `gen` | Sichtbare Teile des Google-Autos; Kamerageneration und Besonderheiten |
| `land`, `feat` | Landschaft der Zeichnung; Landschaftsmerkmale für Finder und Steckbrief |
| `tips` | Drei oder mehr Merkmale, das beste zuerst. Der Ländername darf nicht vorkommen. Ein `!` am Anfang heißt: verrät das Land und taucht im Training nicht als Hinweis auf |
| `zone` | Hinweise auf die Region im Land |
| `mix` | Verwechslungsgefahr: Ländercode und woran man das andere Land erkennt |

Nach jeder Änderung prüfen:

```bash
node geoguessr-metas/check.mjs
```

Das Skript findet unbekannte Werte, fehlende Flaggen und Kartenformen, zu lange Texte und Länder, die der Finder mit ihren eigenen Merkmalen nicht finden würde.

## Karte und Flaggen neu erzeugen

Nur nötig, wenn Länder dazukommen. Die Pakete landen außerhalb des Repos:

```bash
npm install --prefix /tmp/karte world-atlas@2.0.2 topojson-client topojson-simplify d3-geo flag-icons@7.9.0 playwright
MODULE_DIR=/tmp/karte node geoguessr-metas/tools/build-assets.mjs
```

## Quellen

Die Angaben wurden im Dezember 2026 zusammengetragen und in eigenen Worten beschrieben, alle Bilder sind selbst gezeichnet.

- [GeoHints](https://geohints.com/) und [GeoTips](https://geotips.net/)
- Wikipedia: [Verkehrszeichen in Europa](https://en.wikipedia.org/wiki/Comparison_of_European_road_signs), [Stoppschild](https://en.wikipedia.org/wiki/Stop_sign), [Warnschild](https://en.wikipedia.org/wiki/Warning_sign), [Fahrbahnmarkierung](https://en.wikipedia.org/wiki/Road_surface_marking), [Street-View-Abdeckung](https://en.wikipedia.org/wiki/Google_Street_View_coverage)
- [Virtual Streets](https://virtualstreets.org/) zu den Neuerungen in Street View
- Karte: [Natural Earth](https://www.naturalearthdata.com/) über [world-atlas](https://github.com/topojson/world-atlas) (ISC)
- Flaggen: [flag-icons](https://github.com/lipis/flag-icons) (MIT)

Die Lizenztexte zu Karte und Flaggen stehen am Anfang von `data/world.js`. Zum Weiterlernen mit echten Fotos: [Plonk It](https://www.plonkit.net/).

Die Zeichnungen zeigen den typischen Fall, einzelne Regionen und neue Aufnahmen weichen ab. Was nicht sicher belegt war, fehlt: die Warnschilder in vier Ländern, darunter die Mongolei, und die Farbe der Wegweiser in 23 Ländern, die deshalb grau gezeichnet sind. Das Projekt ist inoffiziell und gehört nicht zu GeoGuessr oder Google.
