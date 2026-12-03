#!/usr/bin/env node
// Adds a "Related Guides" block (3-5 topic-relevant links) to every published PSEO page.
// Run from anywhere: node scripts/add-related-guides-to-pseo-pages.js
//
// Pages follow the same rules as scripts/generate-pseo-sitemap.sh: listed in
// pseo-pages/index.json, a valid HTML page with a <title>, not "noindex".
//
// Relevance: shared topic tags (rules below) score their weight, shared distinctive
// slug words score 1 each. Only pairs scoring >= MIN_SCORE are ever linked.
// Each page links to its best MAX_BASE matches; then pages with fewer than 2
// incoming links are added (up to MAX_LINKS) to relevant pages that do not link to
// them yet. Pages that still lack relevant links are reported, never padded.
//
// Safe to run repeatedly: the block between the pseo-related markers is rebuilt,
// files are written only when it changes, and nothing outside it is touched.
// dateModified is not changed, so pseo-sitemap.xml <lastmod> stays the same.

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const ROOT = path.resolve(__dirname, "..");
const PAGES_DIR = "pseo-pages";
const MANIFEST = path.join(ROOT, PAGES_DIR, "index.json");
const START = "<!-- pseo-related:start -->";
const END = "<!-- pseo-related:end -->";
const MIN_SCORE = 4; // one narrow topic, or a broad topic plus one more signal
const MAX_BASE = 4;
const MAX_LINKS = 5;
const MIN_LINKS = 3;
const MIN_INBOUND = 2;

// Topic tags, matched against "slug keyword title" (lowercase), with their weight.
// Narrow topics (a product niche or one focused subject) weigh 4: sharing one is
// enough to be relevant. Broad facets weigh 3 and need a second shared signal.
const TOPICS = {
  spice: [/spice|masala/, 4],
  dairy: [/milk/, 4],
  nutra: [/nutraceutical|nutrition/, 4],
  pharma: [/pharma/, 4],
  snack: [/snack/, 4],
  grain: [/grain|pulse|flour/, 4],
  dryfruit: [/dry[- ]fruit/, 4],
  petfood: [/pet[- ]food/, 4],
  vffsbasics: [/how does|working principle|hffs|^vffs packaging machines /, 4],
  buyguide: [/^(how to choose|what to check before buying|[a-z ]*buying guide)/, 4], // slug only
  pricing: [/price|cost|\broi\b|refurbished|budget/, 4],
  operations: [/\boee\b|efficien|static|accuracy|seals? fail/, 4],
  filling: [/filler|filling|weigher|dosing|auger/, 4],
  automation: [/automation|end of line|semi[- ]automatic|packaging line/, 4],
  powder: [/powder|flour|auger/, 3],
  food: [/\bfood\b|snack|dry[- ]fruit|grain|pulse|flour/, 3],
  compare: [/\bvs\b|difference/, 3],
  buying: [/buying|choose|check before|\bbest\b|startup|small food|shortlist|select/, 3],
  pouch: [/pouch|sachet|side seal|premade/, 3],
  // Supplier pages only: not "how should manufacturers plan..." in a title.
  manufacturer: [/manufacturers? (in|and|&|for food)\b|supplier|exporter|^packaging machine manufacturer\b/, 3],
  maharashtra: [/pune|mumbai|maharashtra/, 3],
  region: [/ahmedabad|rajkot|tamil nadu|andhra|gujarat/, 3],
  india: [/manufacturers? in india|^packaging machine manufacturer\b/, 1],
};
// Generic words every page shares; they say nothing about the topic.
const STOP = new Set(
  ("a an and the for of in to on is it are you your how what which why vs with from right best top " +
    "packaging packing package machine machines india indian manufacturer manufacturers supplier suppliers " +
    "vffs automatic solutions solution guide").split(" ")
);

const html = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function loadPages() {
  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : null;
  const keywords = new Map((manifest || []).map((e) => [e.path, e.keyword || ""]));
  const pages = [];
  for (const name of fs.readdirSync(path.join(ROOT, PAGES_DIR)).sort()) {
    if (!name.endsWith(".html")) continue;
    const url = `/${PAGES_DIR}/${name}`;
    if (manifest && !keywords.has(url)) continue; // draft / not published
    const file = path.join(ROOT, PAGES_DIR, name);
    const text = fs.readFileSync(file, "utf8");
    const title = (text.match(/<title>([^<]+)<\/title>/) || [])[1];
    if (!/<html/i.test(text) || !title) continue;
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(text)) continue;
    const slug = name.slice(0, -5);
    const hay = `${slug.replace(/-/g, " ")} ${keywords.get(url) || ""} ${html(title)}`.toLowerCase();
    pages.push({
      slug, url, file, text,
      title: html(title).trim(),
      topics: new Set(Object.keys(TOPICS).filter((t) => TOPICS[t][0].test(hay))),
      words: new Set(slug.split("-").filter((w) => !STOP.has(w))),
    });
  }
  return pages;
}

function score(a, b) {
  let s = 0;
  for (const t of a.topics) if (b.topics.has(t)) s += TOPICS[t][1];
  for (const w of a.words) if (b.words.has(w)) s += 1;
  return s;
}

function pickLinks(pages) {
  const scores = new Map();
  const ranked = new Map(); // slug -> relevant others, best first (ties: by slug)
  for (const a of pages) {
    const list = [];
    for (const b of pages) {
      if (a === b) continue;
      const s = score(a, b);
      scores.set(`${a.slug}|${b.slug}`, s);
      if (s >= MIN_SCORE) list.push(b);
    }
    list.sort((x, y) => scores.get(`${a.slug}|${y.slug}`) - scores.get(`${a.slug}|${x.slug}`) || (x.slug < y.slug ? -1 : 1));
    ranked.set(a.slug, list);
  }
  const links = new Map(pages.map((p) => [p.slug, ranked.get(p.slug).slice(0, MAX_BASE)]));

  // Give under-linked pages incoming links from pages that find them relevant.
  const inbound = (p) => pages.filter((q) => links.get(q.slug).includes(p)).length;
  for (const p of pages) {
    const donors = pages
      .filter((q) => q !== p && ranked.get(q.slug).includes(p) && !links.get(q.slug).includes(p))
      .sort((x, y) => scores.get(`${y.slug}|${p.slug}`) - scores.get(`${x.slug}|${p.slug}`) || (x.slug < y.slug ? -1 : 1));
    for (const q of donors) {
      if (inbound(p) >= MIN_INBOUND) break;
      if (links.get(q.slug).length < MAX_LINKS) links.get(q.slug).push(p);
    }
  }
  return { links, inbound };
}

function block(targets, cr) {
  const items = targets.map((t) => `        <li><a href="${t.url}">${esc(t.title)}</a></li>`);
  return [
    START,
    '    <section class="pseo-section pseo-related" aria-labelledby="related-guides">',
    '      <h2 id="related-guides">Related Guides</h2>',
    "      <ul>",
    ...items,
    "      </ul>",
    "    </section>",
    END,
  ].join(cr + "\n");
}

function apply(page, targets) {
  const { text } = page;
  const cr = text.includes("\r\n") ? "\r" : "";
  const s = text.indexOf(START);
  if (s !== -1) {
    const e = text.indexOf(END, s);
    assert.ok(e !== -1, `${page.slug}: start marker without end marker`);
    return text.slice(0, s) + block(targets, cr) + text.slice(e + END.length);
  }
  // First run on this page: insert whole lines before the closing CTA's line, else before </main>'s.
  let at = text.indexOf('<section class="pseo-cta">');
  if (at === -1) at = text.indexOf("</main>");
  if (at === -1) return null;
  const lineStart = text.lastIndexOf("\n", at) + 1;
  return text.slice(0, lineStart) + block(targets, cr) + cr + "\n" + cr + "\n" + text.slice(lineStart);
}

const DRY = process.argv.includes("--dry-run"); // print the picks, write nothing
const pages = loadPages();
const { links, inbound } = pickLinks(pages);

let updated = 0, added = 0;
const report = [];
for (const p of pages) {
  const targets = links.get(p.slug);
  // Self-check: no self links, no duplicates, never more than MAX_LINKS.
  assert.ok(!targets.includes(p), `${p.slug} links to itself`);
  assert.equal(new Set(targets).size, targets.length, `${p.slug} has duplicate links`);
  assert.ok(targets.length <= MAX_LINKS, `${p.slug} has ${targets.length} links`);
  if (targets.length < MIN_LINKS) report.push(`only ${targets.length} relevant outgoing link(s): ${p.slug}`);
  if (inbound(p) < MIN_INBOUND) report.push(`only ${inbound(p)} relevant incoming link(s): ${p.slug}`);
  if (targets.length === 0) continue;

  const out = apply(p, targets);
  if (out === null) { report.push(`skip (no CTA or </main>): ${p.slug}`); continue; }
  assert.equal(out.split(START).length, 2, `${p.slug}: duplicate Related Guides block`);
  added += targets.length;
  if (DRY) {
    console.log(`${p.slug} [${[...p.topics]}]\n${targets.map((t) => `   -> ${t.slug} (${score(p, t)}) [${[...t.topics]}]`).join("\n")}`);
    continue;
  }
  if (out !== p.text) {
    fs.writeFileSync(p.file, out);
    updated++;
    console.log(`updated: ${PAGES_DIR}/${p.slug}.html (${targets.length} links)`);
  }
}
for (const line of report) console.warn(line);
console.log(`Related Guides: ${pages.length} page(s), ${added} link(s) in total, ${updated} file(s) changed`);
