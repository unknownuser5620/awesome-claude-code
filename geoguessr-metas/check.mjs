// Prüft die Länderdaten und die Fotos: node geoguessr-metas/check.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const dir = new URL('.', import.meta.url);
globalThis.window = globalThis;
for (const f of ['data/europe.js', 'data/africa.js', 'data/asia.js', 'data/americas.js', 'data/oceania.js', 'data/extras.js', 'data/world.js', 'data/fotos.js', 'data/beispiele.js', 'data/atlas.js', 'clues.js', 'art.js']) vm.runInThisContext(fs.readFileSync(new URL(f, dir), 'utf8'), { filename: f });
const { COUNTRIES, SPECIALS, LANGS, WORLD, ATLAS, FLAGS, FOTOS, KACHELN, BEISPIELE, LAENDERBOGEN, Clues, Art } = globalThis;
const errors = [];
const say = (c, text) => errors.push(`${c.id}: ${text}`);
const ids = new Set(COUNTRIES.map((c) => c.id));
if (ids.size !== COUNTRIES.length) errors.push('Kürzel doppelt vergeben');
for (const c of COUNTRIES) {
  for (const k of ['name', 'region', 'lat', 'side', 'lang', 'tld', 'tel', 'plate', 'line', 'pole', 'warn', 'chev', 'stop', 'dir', 'car', 'gen', 'feat', 'tips', 'mix']) if (c[k] === undefined) say(c, `Feld ${k} fehlt`);
  if (!Clues.REGIONS[c.region]) say(c, `Region ${c.region} unbekannt`);
  for (const t of Clues.tokens(c.lang)) if (!LANGS[t.v]) say(c, `Sprache ${t.v} unbekannt`);
  for (const clue of Clues.CLUES) for (const t of clue.of(c)) if (!clue.o[t.v]) say(c, `${clue.name}: Wert „${t.v}“ hat keine Beschriftung`);
  if (c.plate.mark && !Clues.tokens(c.plate.mark).every((t) => Clues.MARKS[t.v] || t.v === 'dubai')) say(c, `Kennzeichen-Zeichen ${c.plate.mark} hat keine Beschriftung`);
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
for (const c of COUNTRIES) for (const m of (c.plate.mark || '').split(' ').filter(Boolean)) if (!Clues.MARKS[m]) say(c, `Besonderheit ${m} am Kennzeichen hat keinen Text`);

// ------------------------------------------------------------ Fotos
const da = new Set(fs.readdirSync(new URL('fotos/', dir), { recursive: true }).filter((f) => f.endsWith('.webp')).map((f) => f.replaceAll('\\', '/')));
const genutzt = new Set(['alle.webp']);
// Breite und Höhe aus dem Dateikopf eines WebP-Bilds
function mass(datei) {
  const b = fs.readFileSync(new URL(`fotos/${datei}`, dir)), art = b.toString('latin1', 12, 16);
  if (art === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (art === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
}
const bild = (datei, wo, w, h) => {
  genutzt.add(datei);
  if (!da.has(datei)) return errors.push(`${wo}: fotos/${datei} fehlt`);
  const [x, y] = mass(datei); if (x !== w || y !== h) errors.push(`${wo}: fotos/${datei} ist ${x}×${y} groß, erwartet ${w}×${h}`);
};
const herkunft = (wo, f) => { if (!f.von || !/^https:\/\//.test(f.url || '') || !Art.LIZ[f.liz]) errors.push(`${wo}: Urheber, Quelle oder Lizenz unvollständig`); };
const MARKEN = new Set(['bollard', 'pole', 'polemark', 'line', 'edge', 'dir', 'chev', 'warn', 'stop', 'plate', 'script', 'x']);
let zahl = 0, teile = 0;
for (const id of Object.keys(FOTOS)) if (![...COUNTRIES, ...SPECIALS].some((c) => c.id === id)) errors.push(`Fotos zu unbekanntem Land ${id}`);
for (const c of COUNTRIES) {
  const F = FOTOS[c.id] || [], K = KACHELN[c.id] || [];
  if (!F.length) say(c, 'hat kein Foto');
  if (!LAENDERBOGEN.includes(c.id)) say(c, 'fehlt im Bogen der Titelbilder');
  zahl += F.length; teile += K.length;
  for (const f of F) {
    bild(`${f.id}.webp`, c.id, f.w, f.h); herkunft(`${c.id} ${f.id}`, f);
    for (const [k, x, y, b, eigen] of f.marken) {
      if (!MARKEN.has(k) || !(x >= 0 && x <= 100 && y >= 0 && y <= 100 && b > 0)) errors.push(`${f.id}: Markierung ${k} liegt außerhalb oder ist unbekannt`);
      if (k === 'x' && !eigen) errors.push(`${f.id}: Markierung ohne Text`);
      if (Art.stelle(c, [k, x, y, b, eigen]).t.includes('undefined')) errors.push(`${f.id}: Markierung ${k} ohne Beschriftung`);
    }
  }
  for (const [k, foto, spot, text] of K) {
    if (foto < 0) { herkunft(`${c.id} Ausschnitt ${k}`, spot); if (k === 'x' && !text) say(c, 'Ausschnitt ohne Text'); }
    else if (!F[foto]?.marken[spot]) say(c, `Ausschnitt ${k} zeigt auf ein fehlendes Foto`);
  }
}
for (const c of [...COUNTRIES, ...SPECIALS]) if (BOEGEN.flat().filter((id) => id === c.id).length !== (Art.zellen(c.id) ? 1 : 0)) say(c, 'steht nicht genau einmal in den Bögen der Ausschnitte');
BOEGEN.forEach((ids, nr) => bild(`k/${nr + 1}.webp`, `Bogen ${nr + 1}`, 1680, Math.ceil(ids.reduce((n, id) => n + Art.zellen(id), 0) / 4) * 315));
bild('alle.webp', 'Titelbilder', 2400, Math.ceil(LAENDERBOGEN.length / 10) * 160);
let wahl = 0;
for (const [id, w] of Object.entries(BEISPIELE)) {
  const clue = Clues.BY_ID[id];
  if (!clue) { errors.push(`Beispielbilder zu unbekanntem Merkmal ${id}`); continue; }
  wahl += w.werte.length; genutzt.add(`o/${id}.webp`);
  if (!da.has(`o/${id}.webp`)) errors.push(`fotos/o/${id}.webp fehlt`);
  if (w.quellen.length !== w.werte.length) errors.push(`${id}: Nachweise der Beispielbilder unvollständig`);
  w.werte.forEach((v, i) => { if (!clue.o[v]) errors.push(`${id}: Beispielbild zu unbekanntem Wert ${v}`); (w.quellen[i] || []).forEach((q) => herkunft(`${id} ${v}`, q)); });
}
for (const f of da) if (!genutzt.has(f)) errors.push(`fotos/${f} wird nirgends benutzt`);
if (da.size > 485) errors.push(`${da.size} Bilddateien: Ein Artefakt auf claude.ai fasst höchstens 512 Dateien, etwa 20 davon braucht der Code`);

// ------------------------------------------------------------ Quiz: Jedes Foto muss in seinem Land liegen, sonst wäre die Lösung falsch
const ringe = (d) => d.split('M').filter(Boolean).map((r) => { const n = r.match(/-?\d+/g).map(Number), p = [[n[0], n[1]]]; for (let i = 2; i < n.length; i += 2) p.push([p.at(-1)[0] + n[i], p.at(-1)[1] + n[i + 1]]); return p; });
// Abstand zur Landesfläche in Karteneinheiten (eine sind etwa vier Kilometer), innen 0
function abstand(id, lat, lng) {
  const p = Art.spot(lat, lng), k = ATLAS.k;
  if (!ATLAS.land[id]) { const q = WORLD.points[id]; return q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : Infinity; }
  const x = p[0] * k, y = p[1] * k; let innen = false, nah = Infinity;
  for (const r of ringe(ATLAS.land[id])) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i], [c, d] = r[j], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
    if (b > y !== d > y && x < (u * (y - b)) / v + a) innen = !innen;
    nah = Math.min(nah, Math.hypot(x - a - t * u, y - b - t * v) / k);
  }
  return innen ? 0 : nah;
}
let orte = 0, grob = 0;
for (const c of COUNTRIES) {
  if (!ATLAS.name[c.id] && !WORLD.points[c.id]) say(c, 'fehlt auf der Karte im Quiz');
  let da2 = 0;
  for (const f of FOTOS[c.id] || []) {
    const [lat, lng, r = 0, wo] = f.lat !== undefined ? [f.lat, f.lng] : f.ort || [];
    if (lat === undefined) continue;
    da2++; orte++; if (r) grob++;
    if (f.ort && (f.lat !== undefined || !(r > 0 && r <= 50) || !/^(in|im|bei|auf|an|am|zwischen|südlich) /.test(wo || ''))) errors.push(`${f.id}: ungefährer Ort unvollständig`);
    const weit = abstand(c.id, lat, lng);
    if (weit > 4) errors.push(`${f.id}: Aufnahmeort ${lat}, ${lng} liegt etwa ${Math.round(weit * 4)} km außerhalb von ${c.name}`);
  }
  if (!da2 && c.cov !== 'uncommon') say(c, 'hat kein Foto mit bekanntem Ort und kommt im Quiz nie vor');
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${COUNTRIES.length} Länder, ${SPECIALS.length} Sondergebiete und ${Object.keys(LANGS).length} Sprachen geprüft, dazu ${zahl} Fotos, ${teile} Ausschnitte, ${wahl} Beispielbilder und ${orte} Aufnahmeorte (${grob} ungefähr): alles in Ordnung.`);
