# GeoGuessr Länder-Metas

Lern-App auf Deutsch: Woran erkennt man in GeoGuessr die 125 Länder mit Street View? 440 echte Straßenfotos und drehbare Rundblicke zeigen Leitpfosten, Kennzeichen, Strommasten, Fahrbahnlinien und Schilder so, wie man sie im Spiel sieht, jeweils beschriftet.

| Bereich | Wozu |
| --- | --- |
| Länder | Steckbrief je Land mit beschrifteten Fotos, typischen Merkmalen, Verwechslungsgefahr und Karte |
| Finder | Das passende Foto antippen oder ein Wort vom Schild eingeben, übrig bleiben die möglichen Länder |
| Training | Drei Übungen. Länder, die noch nicht sitzen, kommen öfter dran |
| Quiz | Wie im Spiel: fünf Straßenfotos, jedes Mal auf der Karte tippen, dazu sofort Entfernung, Punkte und die Merkmale, an denen man das Land erkannt hätte |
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
| `data/atlas.js` | Genauere Karte für das Quiz mit Orten, Seen und Bundesstaaten, erzeugt mit `tools/build-atlas.mjs`. Lädt erst nach dem Start der App |
| `clues.js` | Beschriftungen aller Werte, Suche und Erkennung von Wörtern (ohne Seite nutzbar) |
| `fotos/` | 440 Fotos, dazu Bögen mit Ausschnitten (`k/`, mehrere Länder je Bogen), Beispielbilder für den Finder (`o/`) und die Titelbilder (`alle.webp`). Als Artefakt darf die App höchstens 512 Dateien haben |
| `data/fotos.js`, `data/beispiele.js` | Urheber, Lizenz, Quelle, Aufnahmeort und die Stellen der Merkmale im Bild |
| `art.js` | Fotos, Ausschnitte, Nachweise, Flaggen und Karten |
| `blick.js`, `labels.js` | Bildbetrachter für Fotos und Rundblicke, Platzierung der Beschriftungen |
| `app.js` | Zustand, Adressen, Auswahlfenster, Länderansicht |
| `finder.js`, `training.js`, `lists.js` | Finder, Training, Vergleich und Spickzettel |
| `karte.js`, `quiz.js` | Karte zum Ziehen, Zoomen und Tippen; das Quiz „Wo ist das?“ |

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
| `line.c`, `line.e` | Mittellinie und Randlinie: `white yellow dashed` |
| `bollard` | Leitpfosten, benannt nach dem Land, für das er typisch ist. `no` steht für Norwegen |
| `pole`, `polemark`, `polebase` | Bauart des Strommasts, Markierung, gestrichener Fuß |
| `warn` | Warnschild: `tw` rotes Dreieck, innen weiß, `ty` rotes Dreieck, innen gelb, `dy` gelbe Raute, `cn` gelbes Dreieck mit schwarzem Rand |
| `chev` | Kurvenpfeil, erst Grundfarbe, dann Pfeilfarbe (`w` weiß, `r` rot, `y` gelb, `k` schwarz, `b` blau): `wr` ist weiß mit rotem Pfeil. `#` steht für ein Schild mit mehreren Pfeilen |
| `stop` | Text auf dem Stoppschild, `\|` trennt Zeilen. `-` heißt ohne Text, `hand` zeigt eine Hand |
| `dir` | Farbe der Wegweiser auf Landstraßen |
| `car`, `gen` | Sichtbare Teile des Google-Autos; Kamerageneration und Besonderheiten |
| `feat` | Landschaftsmerkmale |
| `tips` | Drei oder mehr Merkmale, das beste zuerst. Der Ländername darf nicht vorkommen. Ein `!` am Anfang heißt: verrät das Land und taucht im Training nicht als Hinweis auf |
| `zone` | Hinweise auf die Region im Land |
| `mix` | Verwechslungsgefahr: Ländercode und woran man das andere Land erkennt |

Nach jeder Änderung prüfen:

```bash
node geoguessr-metas/check.mjs
```

Das Skript findet unbekannte Werte, fehlende Flaggen und Kartenformen, zu lange Texte und Länder, die der Finder mit ihren eigenen Merkmalen nicht finden würde. Bei den Fotos prüft es, ob jede Datei da ist, die Maße stimmen, jede Markierung im Bild liegt und Urheber, Quelle und Lizenz eingetragen sind. Außerdem muss jeder Aufnahmeort im angegebenen Land liegen, sonst wäre die Lösung im Quiz falsch.

## Fotos

Googles Street-View-Bilder dürfen nicht kopiert werden. Die Fotos stammen deshalb von Freiwilligen, die ihre Aufnahmen unter freien Lizenzen teilen. Unter jedem Foto stehen Urheber und Lizenz, bei Fotos mit bekanntem Ort führt ein Link zur gleichen Stelle in Google Street View. Alle Nachweise stehen in der App unter „Alle Bildnachweise“.

- [Panoramax](https://panoramax.fr/) und [KartaView](https://kartaview.org/): Aufnahmen aus dem Auto, darunter die drehbaren Rundblicke
- [Wikimedia Commons](https://commons.wikimedia.org/): Straßenfotos und Nahaufnahmen von Schildern und Leitpfosten

Die Bilder wurden zugeschnitten, verkleinert und zum Teil aufgehellt, lesbare Kennzeichen und Gesichter sind unkenntlich. Bei Lizenzen mit „Weitergabe unter gleichen Bedingungen“ (BY-SA) gilt für das bearbeitete Bild dieselbe Lizenz wie für das Original.

| Eintrag in `data/fotos.js` | Bedeutung |
| --- | --- |
| `art` | `foto` oder `pano` (Rundblick über 360°, 60° nach oben bis 50° nach unten) |
| `w`, `h` | Größe in Pixeln |
| `start`, `nord` | Nur Rundblicke: Blickrichtung beim Öffnen und Norden, in Prozent der Bildbreite |
| `von`, `liz`, `url`, `qu` | Urheber, Kürzel der Lizenz (Liste in `art.js`), Seite des Originals, Herkunft |
| `lat`, `lng`, `zeit` | Aufnahmeort und Monat, soweit bekannt |
| `ort` | Ersatz für `lat` und `lng`, wenn nur die Gegend bekannt ist: `[Breite, Länge, Umkreis in km, Ortsangabe]`, aus Bildbeschreibung, Wikipedia und Wikidata. Fotos ganz ohne Ort kommen im Quiz nicht vor |
| `marken` | `[Merkmal, x, y, Breite, eigener Text]` in Prozent des Bilds. Der eigene Text steht dabei, wenn das Bild nicht den typischen Fall zeigt |

Für einige Antworten im Finder gab es kein freies Foto, das sie sicher zeigt. Sie stehen dort als Text unter „Ohne Foto“.

## Karte und Flaggen neu erzeugen

Nur nötig, wenn Länder dazukommen. Die Pakete landen außerhalb des Repos:

```bash
npm install --prefix /tmp/karte world-atlas@2.0.2 topojson-client topojson-simplify d3-geo flag-icons@7.9.0 playwright
MODULE_DIR=/tmp/karte node geoguessr-metas/tools/build-assets.mjs
```

Die Karte im Quiz entsteht aus den Originaldaten von Natural Earth. Welche Dateien nötig sind, steht am Anfang des Skripts:

```bash
npm install --prefix /tmp/karte shapefile topojson-server topojson-client topojson-simplify
MODULE_DIR=/tmp/karte NE_DIR=/tmp/natural-earth node geoguessr-metas/tools/build-atlas.mjs
```

## Punkte im Quiz

`5000 · e^(−10 · Entfernung / 14.917 km)`, also ungefähr wie auf der Weltkarte im Spiel: 500 km daneben bringen etwa 3.580 Punkte, 2.000 km noch 1.310. Bei Fotos mit ungefährem Ort zählt die Entfernung ab dem Rand des Umkreises. Die beste Punktzahl je Gebiet und ob das Land stimmte, landen beim Lernstand.

## Quellen

Die Angaben wurden im Dezember 2026 zusammengetragen und in eigenen Worten beschrieben. Woher die Fotos stammen, steht oben unter „Fotos“.

- [GeoHints](https://geohints.com/) und [GeoTips](https://geotips.net/)
- Wikipedia: [Verkehrszeichen in Europa](https://en.wikipedia.org/wiki/Comparison_of_European_road_signs), [Stoppschild](https://en.wikipedia.org/wiki/Stop_sign), [Warnschild](https://en.wikipedia.org/wiki/Warning_sign), [Fahrbahnmarkierung](https://en.wikipedia.org/wiki/Road_surface_marking), [Street-View-Abdeckung](https://en.wikipedia.org/wiki/Google_Street_View_coverage)
- [Virtual Streets](https://virtualstreets.org/) zu den Neuerungen in Street View
- Karte: [Natural Earth](https://www.naturalearthdata.com/) über [world-atlas](https://github.com/topojson/world-atlas) (ISC)
- Flaggen: [flag-icons](https://github.com/lipis/flag-icons) (MIT)

Die Lizenztexte zu Karte und Flaggen stehen am Anfang von `data/world.js`. Zum Weiterlernen: [Plonk It](https://www.plonkit.net/).

Die Angaben beschreiben den typischen Fall, einzelne Regionen und neue Aufnahmen weichen ab. Was nicht sicher belegt war, fehlt, etwa die Warnschilder in einigen Ländern und die Farbe der Wegweiser in gut 20 Ländern. Das Projekt ist inoffiziell und gehört nicht zu GeoGuessr oder Google.
