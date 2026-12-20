#!/usr/bin/env node
// Live-Feed-Generator FREE DATA Solutions — baut public/daten/feed.json.
// NUR öffentliche RSS/Atom-Quellen. Keine internen Hosts, Tokens oder Radar-Daten.
// Nur Node-Standardbibliothek (Node >= 20), keine Abhängigkeiten.
// Aufruf: node tools/feed/build_feed.mjs
import { createHash } from 'node:crypto';
import { mkdir, writeFile, access, readdir, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_JSON = join(ROOT, 'public', 'daten', 'feed.json');
const IMG_DIR = join(ROOT, 'public', 'daten', 'feed', 'img');

const PRO_RUBRIK = 10;
const FEED_TIMEOUT = 15000;
const IMG_TIMEOUT = 10000;
const MAX_IMG_BYTES = 800_000;
const MAX_HTML_BYTES = 300_000;
const MAX_ALTER_TAGE = 365;
const MAX_ALTER_TAGE_FEST = 540; // Spezialquellen posten selten -> längeres Fenster
const RESERVE_MAX = 6; // Plätze je Rubrik, die Spezialquellen vorbehalten sind (1 Eintrag je Quelle)
const UA = 'FreeDataSolutions-FeedBot/1.0 (+https://www.f3-data-solutions.com)';

// Öffentliche Quellen; "std" = Standard-Rubrik bei Gleichstand der Keyword-Wertung.
const QUELLEN = [
  { name: 'Embrace The Red', url: 'https://embracethered.com/blog/index.xml', std: 'ki-durchbrueche' },
  { name: 'rez0 (Joseph Thacker)', url: 'https://josephthacker.com/feed.xml', std: 'ki-durchbrueche' },
  { name: 'Simon Willison', url: 'https://simonwillison.net/atom/everything-but-beats/', std: 'ki-durchbrueche' },
  { name: 'Trail of Bits', url: 'https://blog.trailofbits.com/index.xml', std: 'news' },
  { name: 'PortSwigger Research', url: 'https://portswigger.net/research/rss', std: 'schwachstellen' },
  { name: 'Google Project Zero', url: 'https://googleprojectzero.blogspot.com/feeds/posts/default', std: 'schwachstellen' },
  { name: 'Bitsight', url: 'https://www.bitsight.com/blog/rss.xml', std: 'angriffe' },
  { name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', std: 'angriffe' },
  { name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', std: 'news' },
  { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', std: 'angriffe' },
  { name: 'Schneier on Security', url: 'https://www.schneier.com/feed/atom/', std: 'news' },
  { name: 'heise Security', url: 'https://www.heise.de/security/rss/news-atom.xml', std: 'news' },
  { name: 'Cisco Talos', url: 'https://blog.talosintelligence.com/rss/', std: 'angriffe' },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', std: 'ki-durchbrueche' },
  // Spezialquellen (unter dem Radar): feste Default-Rubrik, nur bei sehr starkem Keyword-Signal überschrieben.
  { name: 'Cryptography Engineering', url: 'https://blog.cryptographyengineering.com/feed/', std: 'news', fest: true },
  { name: 'SicuraNext', url: 'https://sicuranext.com/feed/', std: 'news', fest: true },
  { name: 'Praetorian', url: 'https://www.praetorian.com/blog/feed/', std: 'news', fest: true },
  { name: 'xpnsec (Adam Chester)', url: 'https://blog.xpnsec.com/rss/', std: 'angriffe', fest: true },
  { name: 'Connor McGarr', url: 'https://connormcgarr.github.io/feed.xml', std: 'angriffe', fest: true },
  { name: 'Doyensec', url: 'https://blog.doyensec.com/atom.xml', std: 'angriffe', fest: true },
  { name: 'Include Security', url: 'https://blog.includesecurity.com/feed/', std: 'angriffe', fest: true },
  { name: 'SpecterOps', url: 'https://specterops.io/feed/', std: 'angriffe', fest: true },
  { name: 'Alexander Popov', url: 'https://a13xp0p0v.github.io/feed.xml', std: 'schwachstellen', fest: true },
  { name: 'Exodus Intelligence', url: 'https://blog.exodusintel.com/feed/', std: 'schwachstellen', fest: true },
  { name: 'Orange Tsai', url: 'https://blog.orange.tw/atom.xml', std: 'schwachstellen', fest: true },
  { name: 'Quarkslab', url: 'https://blog.quarkslab.com/feeds/all.atom.xml', std: 'schwachstellen', fest: true },
  { name: 'Zero Day Initiative', url: 'https://www.zerodayinitiative.com/blog/?format=rss', std: 'schwachstellen', fest: true },
  { name: 'Interconnects (Nathan Lambert)', url: 'https://www.interconnects.ai/feed', std: 'ki-durchbrueche', fest: true },
  { name: 'Import AI (Jack Clark)', url: 'https://importai.substack.com/feed', std: 'ki-durchbrueche', fest: true },
];

// Keyword-Regeln je Rubrik (Treffer = +Gewicht). Wertung über Titel (x2) + Teaser.
const REGELN = {
  schwachstellen: [
    [/\bCVE-\d{4}-\d+/i, 4], [/vulnerabilit|schwachstelle|sicherheitslücke|sicherheitsluecke/i, 3],
    [/\bpatch(es|ed|day)?\b|security update|sicherheitsupdate|advisory/i, 2],
    [/\b(RCE|XSS|SQL ?injection|SSRF|CSRF|IDOR|buffer overflow|use-after-free|privilege escalation|race condition|deserializ)/i, 2],
    [/zero-day|0-day|\bexploit(s|ation)?\b|bug bounty|\bCVSS\b|\bKEV\b/i, 1],
  ],
  angriffe: [
    [/ransomware|erpress/i, 4], [/data breach|\bbreach(ed)?\b|datenleck|leaked|hacked|\bhack(er|ers)?\b/i, 3],
    [/\bphishing\b|malware|botnet|backdoor|spyware|infostealer|trojan|\bAPT\d*\b|threat actor|cyber ?attack|cyberangriff|\bDDoS\b|campaign|supply[- ]chain attack/i, 3],
    [/actively exploited|in the wild|compromis|takedown|arrest|sanction/i, 2],
  ],
  'ki-durchbrueche': [
    [/\b(LLM|LLMs|GPT|Claude|Gemini|Llama|Mistral|DeepSeek|Qwen|transformer)\b/i, 3],
    [/\bAI\b|\bKI\b|artificial intelligence|künstliche intelligenz|machine learning|neural|\bagent(s|ic)?\b|\bMCP\b|prompt injection|jailbreak|\bmodel(s)?\b|benchmark/i, 2],
    [/breakthrough|state[- ]of[- ]the[- ]art|\bSOTA\b|open[- ]weights?|reasoning|multimodal|fine-?tun/i, 2],
  ],
  news: [
    [/announce|release[sd]?|launch|report|study|survey|regulation|\bNIS2\b|\bGDPR\b|\bDSGVO\b|policy|conference|interview|podcast/i, 1],
  ],
};

const RUBRIKEN = ['news', 'angriffe', 'schwachstellen', 'ki-durchbrueche'];

// ---------- Hilfsfunktionen ----------
const log = (obj) => console.log(JSON.stringify({ t: new Date().toISOString(), ...obj }));

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChr(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChr(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}
function safeChr(n) { try { return String.fromCodePoint(n); } catch { return ''; } }
const unCdata = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
function textOnly(html) {
  // Reihenfolge wichtig: zuerst CDATA aufloesen und Entities dekodieren, damit
  // entity-kodierte Tags (&lt;p&gt;) zu echten Tags werden, DANN Tags strippen,
  // sonst ueberleben sie als haesslicher Roh-Text. Zum Schluss Rest-Entities (&amp;).
  let s = decodeEntities(unCdata(html));
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
}
function kuerzen(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 40)).replace(/[\s,.;:–-]+$/, '') + '…';
}

// SSRF-Schutz: nur https, keine privaten/internen Ziele.
function istOeffentlicheHttpsUrl(u) {
  let x;
  try { x = new URL(u); } catch { return false; }
  if (x.protocol !== 'https:') return false;
  const h = x.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return false;
  if (/^\[/.test(h)) return false;
  const m = h.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);
  if (m) return false; // keine IP-Literale
  return true;
}

async function holen(url, { timeout, accept }) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    redirect: 'follow',
    headers: { 'user-agent': UA, accept: accept ?? '*/*' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (res.url && !istOeffentlicheHttpsUrl(res.url)) throw new Error('Weiterleitung auf unzulässiges Ziel');
  return res;
}

async function leseBytes(res, max) {
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { await reader.cancel(); return { buf: Buffer.concat(chunks), abgeschnitten: true }; }
    chunks.push(value);
  }
  return { buf: Buffer.concat(chunks), abgeschnitten: false };
}

// ---------- Mini-RSS/Atom-Parser (DOM-frei) ----------
function tagInhalt(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? unCdata(m[1]).trim() : '';
}
function attr(tagStr, name) {
  const m = tagStr.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[2] ?? m[3]) : '';
}
function parseFeed(xml, basis) {
  const out = [];
  const bloecke = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? [];
  for (const b of bloecke) {
    const titel = textOnly(tagInhalt(b, 'title'));
    // Link: Atom (<link href> bevorzugt rel=alternate) oder RSS (<link>Text</link>)
    let link = '';
    const linkTags = b.match(/<link\b[^>]*>/gi) ?? [];
    const alt = linkTags.find((t) => /rel\s*=\s*["']alternate["']/i.test(t)) ?? linkTags.find((t) => !/rel\s*=/i.test(t) && /href/i.test(t));
    if (alt) link = attr(alt, 'href');
    if (!link) link = textOnly(tagInhalt(b, 'link'));
    if (!link) link = textOnly(tagInhalt(b, 'guid'));
    try { link = new URL(link, basis).href.replace(/^http:\/\//, 'https://'); } catch { link = ''; }
    const datumRoh = textOnly(tagInhalt(b, 'pubDate') || tagInhalt(b, 'published') || tagInhalt(b, 'updated') || tagInhalt(b, 'dc:date'));
    const d = new Date(datumRoh);
    const inhaltHtml = decodeEntities(unCdata(tagInhalt(b, 'content:encoded') || tagInhalt(b, 'content') || tagInhalt(b, 'description') || tagInhalt(b, 'summary')));
    const teaser = textOnly(tagInhalt(b, 'description') || tagInhalt(b, 'summary') || tagInhalt(b, 'content:encoded') || tagInhalt(b, 'content'));
    // Bild aus dem Feed: media:content / media:thumbnail / enclosure(image) / erstes <img> im Inhalt
    let bild = '';
    for (const t of b.match(/<(media:content|media:thumbnail|enclosure)\b[^>]*>/gi) ?? []) {
      const typ = attr(t, 'type'), medium = attr(t, 'medium'), u = attr(t, 'url');
      if (u && (/^image\//i.test(typ) || medium === 'image' || /^<media:thumbnail/i.test(t) || (!typ && /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(u)))) { bild = u; break; }
    }
    if (!bild) {
      const im = inhaltHtml.match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
      if (im) bild = decodeEntities(im[1]);
    }
    if (bild) { try { bild = new URL(bild, link || basis).href; } catch { bild = ''; } }
    if (!titel || !link || Number.isNaN(d.getTime())) continue;
    out.push({ titel, url: link, datum: d, teaser, feedBild: bild });
  }
  return out;
}

// ---------- Klassifikation ----------
function klassifiziere(e, std, fest = false) {
  const wert = Object.fromEntries(RUBRIKEN.map((r) => [r, 0]));
  for (const r of RUBRIKEN) {
    for (const [re, w] of REGELN[r]) {
      if (re.test(e.titel)) wert[r] += w * 2;
      if (re.test(e.teaser)) wert[r] += w;
    }
  }
  wert[std] += fest ? 12 : 1.5; // sanfter Quellen-Bonus, entscheidet nur bei knapper Lage
  return RUBRIKEN.reduce((a, b) => (wert[b] > wert[a] ? b : a));
}

// ---------- Bilder ----------
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
function istRasterbild(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(0, 3).toString('latin1') === 'GIF') return 'gif';
  if (buf.subarray(4, 12).toString('latin1') === 'ftypavif') return 'avif';
  return null; // SVG und Unbekanntes bewusst abgelehnt (Skript-Risiko)
}
async function ogBild(artikelUrl) {
  const res = await holen(artikelUrl, { timeout: IMG_TIMEOUT, accept: 'text/html' });
  const { buf } = await leseBytes(res, MAX_HTML_BYTES);
  const html = buf.toString('utf8');
  for (const t of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const k = attr(t, 'property') || attr(t, 'name');
    if (/^(og:image|og:image:url|og:image:secure_url|twitter:image)$/i.test(k)) {
      const c = attr(t, 'content');
      if (c) { try { return new URL(c, res.url || artikelUrl).href; } catch { /* weiter */ } }
    }
  }
  return '';
}
async function ladeBild(bildUrl) {
  if (!istOeffentlicheHttpsUrl(bildUrl)) throw new Error('keine https-URL');
  const hash = createHash('sha1').update(bildUrl).digest('hex').slice(0, 16);
  for (const ext of Object.values(EXT)) {
    const p = join(IMG_DIR, `${hash}.${ext}`);
    try { await access(p); return { pfad: `/daten/feed/img/${hash}.${ext}`, datei: `${hash}.${ext}` }; } catch { /* nicht da */ }
  }
  const res = await holen(bildUrl, { timeout: IMG_TIMEOUT, accept: 'image/*' });
  const { buf, abgeschnitten } = await leseBytes(res, MAX_IMG_BYTES);
  if (abgeschnitten) throw new Error('Bild zu groß');
  const ext = istRasterbild(buf);
  if (!ext) throw new Error('kein erlaubtes Rasterbild');
  const datei = `${hash}.${ext}`;
  await writeFile(join(IMG_DIR, datei), buf);
  return { pfad: `/daten/feed/img/${datei}`, datei };
}

// Begrenzte Parallelität
async function pool(items, n, fn) {
  const res = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k], k); }
  }));
  return res;
}

// ---------- Hauptlauf ----------
async function main() {
  await mkdir(IMG_DIR, { recursive: true });
  const jetzt = new Date();
  const grenze = new Date(jetzt.getTime() - MAX_ALTER_TAGE * 864e5);
  const grenzeFest = new Date(jetzt.getTime() - MAX_ALTER_TAGE_FEST * 864e5);
  let alle = [];

  await Promise.all(QUELLEN.map(async (q) => {
    try {
      const res = await holen(q.url, { timeout: FEED_TIMEOUT, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' });
      const { buf } = await leseBytes(res, 5_000_000);
      const eintraege = parseFeed(buf.toString('utf8'), q.url)
        .filter((e) => e.datum <= new Date(jetzt.getTime() + 864e5) && e.datum >= (q.fest ? grenzeFest : grenze) && istOeffentlicheHttpsUrl(e.url));
      log({ ebene: 'quelle', quelle: q.name, status: 'ok', eintraege: eintraege.length });
      for (const e of eintraege) alle.push({ ...e, quelle: q.name, fest: !!q.fest, rubrik: klassifiziere(e, q.std, q.fest) });
    } catch (err) {
      log({ ebene: 'quelle', quelle: q.name, status: 'fehler', grund: String(err.message ?? err) });
    }
  }));

  // Dedupe nach URL (ohne Query/Fragment, ohne trailing slash) und normalisiertem Titel
  const gesehen = new Set();
  alle.sort((a, b) => b.datum - a.datum);
  alle = alle.filter((e) => {
    let u; try { const x = new URL(e.url); u = x.host + x.pathname.replace(/\/$/, ''); } catch { u = e.url; }
    const t = e.titel.toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
    if (gesehen.has('u:' + u) || gesehen.has('t:' + t)) return false;
    gesehen.add('u:' + u); gesehen.add('t:' + t);
    return true;
  });

  // Top je Rubrik
  const auswahl = [];
  // Reservierung: Spezialquellen (fest) bekommen garantierte Plätze — je Quelle der frischeste Eintrag,
  // höchstens RESERVE_MAX je Rubrik. Der Rest wird mit den frischesten Einträgen gesamt aufgefüllt.
  // Zusätzlich gilt: höchstens 2 Einträge je Quelle und Rubrik.
  for (const r of RUBRIKEN) {
    const inR = alle.filter((e) => e.rubrik === r); // bereits nach Datum absteigend
    const gewaehlt = new Set();
    const je = {};
    const nimm = (e) => { gewaehlt.add(e); je[e.quelle] = (je[e.quelle] ?? 0) + 1; };
    for (const e of inR) {
      if (gewaehlt.size >= RESERVE_MAX) break;
      if (e.fest && !je[e.quelle]) nimm(e);
    }
    for (const e of inR) {
      if (gewaehlt.size >= PRO_RUBRIK) break;
      if (!gewaehlt.has(e) && (je[e.quelle] ?? 0) < 2) nimm(e);
    }
    auswahl.push(...inR.filter((e) => gewaehlt.has(e)));
  }
  log({ ebene: 'auswahl', je_rubrik: Object.fromEntries(RUBRIKEN.map((r) => [r, auswahl.filter((e) => e.rubrik === r).length])) });

  if (auswahl.length === 0) {
    log({ ebene: 'abbruch', grund: 'keine Einträge geholt — bestehendes feed.json und Bilder bleiben unverändert' });
    process.exit(0);
  }

  // Bilder: Feed-Bild -> og:image -> Rubrik-Cover
  const stat = { feed: 0, og: 0, fallback: 0 };
  const benutzt = new Set();
  await pool(auswahl, 6, async (e) => {
    e.bildPfad = `/daten/feed/cover-${e.rubrik}.svg`;
    let quelle = 'fallback';
    if (e.feedBild) {
      try { const r = await ladeBild(e.feedBild); e.bildPfad = r.pfad; benutzt.add(r.datei); quelle = 'feed'; }
      catch (err) { log({ ebene: 'bild', schritt: 'feed', url: e.url, status: 'fehler', grund: String(err.message ?? err) }); }
    }
    if (quelle === 'fallback') {
      try {
        const og = await ogBild(e.url);
        if (og) { const r = await ladeBild(og); e.bildPfad = r.pfad; benutzt.add(r.datei); quelle = 'og'; }
      } catch (err) { log({ ebene: 'bild', schritt: 'og', url: e.url, status: 'fehler', grund: String(err.message ?? err) }); }
    }
    stat[quelle]++;
  });
  log({ ebene: 'bilder', statistik: stat, lokal: stat.feed + stat.og });

  // Verwaiste Bilder aufräumen (nur was nicht mehr referenziert wird)
  try {
    for (const f of await readdir(IMG_DIR)) if (!benutzt.has(f) && /^[0-9a-f]{16}\.\w+$/.test(f)) await unlink(join(IMG_DIR, f));
  } catch { /* unkritisch */ }

  const eintraege = auswahl.map((e) => ({
    rubrik: e.rubrik,
    titel: kuerzen(e.titel, 160),
    quelle: e.quelle,
    datum: e.datum.toISOString(),
    url: e.url,
    bild: e.bildPfad,
    teaser: kuerzen(e.teaser, 220),
  }));

  await writeFile(OUT_JSON, JSON.stringify({ erzeugt: jetzt.toISOString(), eintraege }, null, 2) + '\n');
  log({ ebene: 'fertig', datei: 'public/daten/feed.json', eintraege: eintraege.length });
}

main().catch((e) => { log({ ebene: 'fatal', grund: String(e.stack ?? e) }); process.exit(1); });
