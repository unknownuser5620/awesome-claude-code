// Prüft die Länderdaten: node geoguessr-metas/check.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const dir = new URL('.', import.meta.url);
globalThis.window = globalThis;
for (const f of ['data/europe.js', 'data/africa.js', 'data/asia.js', 'data/americas.js', 'data/oceania.js', 'data/extras.js', 'data/world.js', 'parts.js', 'clues.js']) vm.runInThisContext(fs.readFileSync(new URL(f, dir), 'utf8'), { filename: f });
const { COUNTRIES, SPECIALS, LANGS, WORLD, FLAGS, Clues, Parts } = globalThis;
const errors = [];
const say = (c, text) => errors.push(`${c.id}: ${text}`);
const ids = new Set(COUNTRIES.map((c) => c.id));
if (ids.size !== COUNTRIES.length) errors.push('Kürzel doppelt vergeben');
for (const c of COUNTRIES) {
  for (const k of ['name', 'region', 'lat', 'side', 'lang', 'tld', 'tel', 'plate', 'line', 'pole', 'warn', 'chev', 'stop', 'dir', 'sign', 'car', 'gen', 'land', 'feat', 'tips', 'mix']) if (c[k] === undefined) say(c, `Feld ${k} fehlt`);
  if (!Clues.REGIONS[c.region]) say(c, `Region ${c.region} unbekannt`);
  for (const t of Clues.tokens(c.lang)) if (!LANGS[t.v]) say(c, `Sprache ${t.v} unbekannt`);
  for (const clue of Clues.CLUES) for (const t of clue.of(c)) if (!clue.o[t.v]) say(c, `${clue.name}: Wert „${t.v}“ hat keine Beschriftung`);
  if (c.plate.mark && !Clues.tokens(c.plate.mark).every((t) => Clues.MARKS[t.v] || t.v === 'dubai')) say(c, `Kennzeichen-Zeichen ${c.plate.mark} hat keine Beschriftung`);
  for (const t of Clues.tokens(c.bollard)) if (!Parts.BOLLARDS[t.v]) say(c, `Leitpfosten ${t.v} hat keine Zeichnung`);
  if (c.tips.length < 3) say(c, 'weniger als drei Merkmale');
  for (const t of c.tips) {
    if (t.length > 140) say(c, `Text zu lang (${t.length}): ${t}`);
    if (!t.startsWith('!') && t.toLowerCase().includes(c.name.toLowerCase())) say(c, `Text nennt das Land: ${t}`);
  }
  for (const id of Object.keys(c.mix)) if (!ids.has(id)) say(c, `Verwechslung mit unbekanntem Land ${id}`);
  if (!WORLD.shapes[c.id] && !WORLD.points[c.id]) say(c, 'fehlt auf der Karte');
  // Wer die typischen Werte eines Landes auswählt, muss dieses Land finden
  const picks = Object.fromEntries(Clues.CLUES.map((k) => [k.id, k.of(c).filter((t) => !t.maybe).slice(0, 1).map((t) => t.v)]));
  const hit = Clues.search(picks).find((r) => r.c === c);
  if (hit.off.length) say(c, `Finder schließt das Land bei eigenen Merkmalen aus: ${hit.off}`);
}
for (const c of [...COUNTRIES, ...SPECIALS]) if (!FLAGS.order.includes(c.id)) say(c, 'Flagge fehlt');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${COUNTRIES.length} Länder, ${SPECIALS.length} Sondergebiete und ${Object.keys(LANGS).length} Sprachen geprüft: alles in Ordnung.`);
