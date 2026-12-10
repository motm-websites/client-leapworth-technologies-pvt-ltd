#!/usr/bin/env node
// Builds the guides hub at pseo-pages/index.html (served as https://lpwtpl.com/pseo-pages/)
// from pseo-pages/index.json. Run: node scripts/build-guides-hub.js
//
// - Lists every published guide (in index.json, valid page, not noindex) once, grouped by
//   category (first matching rule below; "More guides" catches the rest), with a one-line
//   summary taken from the page's meta description (its closing call-to-action dropped).
// - Reuses the <head> styles and the body chrome of an existing guide page, so the deploy
//   stamps the same partials (head/header/footer) into the hub as into every guide.
// - The hub itself is not listed in index.json; generate-pseo-sitemap.sh adds it.
// - Writes the file only when its content changes.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "pseo-pages");
const OUT = path.join(DIR, "index.html");
const DOMAIN = "https://lpwtpl.com";
const HUB_URL = `${DOMAIN}/pseo-pages/`;
const TITLE = "VFFS & Packaging Machine Guides | LPW Packaging Solutions";
const H1 = "VFFS &amp; Packaging Machine Guides";
const DESC = "Practical guides to VFFS and packaging machines: prices, buying checklists, fillers, spices, powders, snacks, liquids and troubleshooting. Browse all guides.";
const SUFFIX = /\s*\|\s*(LPW Packaging Solutions|LPW|Leapworth Technologies)\s*$/;

// Ordered: the first rule that matches the slug wins.
const CATEGORIES = [
  ["regions", "Regions", /-in-(pune|mumbai|navi-mumbai|maharashtra|kolkata|rajkot|ahmedabad|tamil-nadu|andhra-pradesh)\b|mumbai-and-pune|pune-maharashtra|in-maharashtra$/],
  ["prices", "Prices & costs", /price|cost|roi|how-much/],
  ["comparisons", "Comparisons", /-vs-|differences-between/],
  ["efficiency", "Efficiency & troubleshooting", /efficiency|oee|problems|seals-fail|static|accuracy/],
  ["buying", "Buying & checklists", /how-to-choose|buying|what-to-check|best-packing|checklist|startups/],
  ["liquids", "Liquids & fillers", /liquid|piston|flow-meter|filler|viscous/],
  ["spice", "Spice & masala", /spice|masala/],
  ["powder", "Powder, nutraceutical & pharma", /powder|nutraceutical|pharma|granule/],
  ["food", "Food, snacks, grains, dry fruit, tea & sugar", /food|snack|grain|pulse|dry-fruit|tea|sugar|flour/],
  ["machines", "Machines & how they work", /vffs|machine|automation|pouch|sachet|film|work/],
];
const MORE = ["more", "More guides"];

const dec = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CTA = /\b(ask|request|tell us|share your|talk to|contact|get a quote|speak|let us know|browse)\b/i;

// Hand-written summaries where the meta description does not make a good one-line summary.
const SUMMARIES = {
  "continuous-motion-vffs-vs-intermittent-motion-vffs-which-is-better":
    "How continuous and intermittent motion VFFS machines differ in speed, seal control, changeovers and cost, and which suits your output.",
};

function summary(desc) {
  const sents = desc.match(/[^.!?]+[.!?]+/g) || [desc];
  while (sents.length > 1 && CTA.test(sents[sents.length - 1])) sents.pop();
  return sents.join("").trim();
}

function load() {
  const manifest = JSON.parse(fs.readFileSync(path.join(DIR, "index.json"), "utf8"));
  const pages = [];
  for (const e of manifest) {
    const file = path.join(ROOT, e.path.replace(/^\//, ""));
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(text)) continue;
    const title = (text.match(/<title>([^<]+)<\/title>/) || [])[1];
    if (!title) continue;
    const desc = dec((text.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
    const slug = path.basename(e.path, ".html");
    const cat = CATEGORIES.find((c) => c[2].test(slug)) || MORE;
    pages.push({ slug, url: e.path, text, title: dec(title).replace(SUFFIX, "").trim(), summary: SUMMARIES[slug] || summary(desc), cat: cat[0] });
  }
  return pages;
}

function build(pages) {
  const tpl = pages[0].text.replace(/\r\n/g, "\n");
  const mainStart = tpl.indexOf("<main class=");
  const mainEnd = tpl.indexOf("</main>") + "</main>".length;
  let head = tpl.slice(0, tpl.indexOf("</head>"));
  const bodyStart = tpl.slice(tpl.indexOf("</head>"), mainStart);
  const bodyEnd = tpl.slice(mainEnd).replace(/<script>document\.querySelectorAll\('\.pseo-toc-nav[\s\S]*?<\/script>\n?/, "");

  // Strip the template page's own metadata; keep charset, viewport, styles, GA and favicon.
  head = head
    .replace(/<title>[^<]*<\/title>\n?/, "")
    .replace(/<meta (name="description"|name="robots"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\n?/g, "")
    .replace(/<link rel="canonical"[^>]*>\n?/g, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, "");
  const groups = [...CATEGORIES.map((c) => [c[0], c[1]]), MORE]
    .map(([id, name]) => ({ id, name, items: pages.filter((p) => p.cat === id).sort((a, b) => a.title.localeCompare(b.title)) }))
    .filter((g) => g.items.length);

  const ld = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: dec(H1), description: DESC, url: HUB_URL,
      publisher: { "@type": "Organization", name: "LPW Packaging Solutions", url: `${DOMAIN}/` },
      mainEntity: { "@type": "ItemList", numberOfItems: pages.length,
        itemListElement: groups.flatMap((g) => g.items).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: DOMAIN + p.url, name: p.title })) } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${DOMAIN}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: HUB_URL } ] },
  ];
  const meta = [
    `<title>${esc(TITLE)}</title>`,
    `<meta name="description" content="${esc(DESC)}" />`,
    `<link rel="canonical" href="${HUB_URL}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="LPW Packaging Solutions" />`,
    `<meta property="og:title" content="${esc(TITLE)}" />`,
    `<meta property="og:description" content="${esc(DESC)}" />`,
    `<meta property="og:url" content="${HUB_URL}" />`,
    `<meta name="twitter:card" content="summary" />`,
    ...ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`),
  ].join("\n");
  head = head.replace(/(<meta name="viewport"[^>]*>\n)/, `$1${meta}\n`);

  const css = `<style>
.pseo-hub .pseo-hub-intro{max-width:46rem}
.pseo-hub .pseo-hub-cats{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;padding:0;margin:1.25rem 0 2rem}
.pseo-hub .pseo-hub-cats a{display:inline-block;padding:.35rem .8rem;border:1px solid #d7dde4;border-radius:999px;font-size:.9rem;text-decoration:none}
.pseo-hub .pseo-hub-list{list-style:none;padding:0;margin:0 0 2.25rem;display:grid;gap:1rem}
.pseo-hub .pseo-hub-list a{font-weight:600}
.pseo-hub .pseo-hub-list p{margin:.2rem 0 0;font-size:.95rem;color:#4a5563}
</style>`;
  const main = [
    `<main class="pseo-generated-content prose pseo-hub">`,
    `  <div class="pseo-hero">`,
    `  <nav class="pseo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Guides</li></ol></nav>`,
    `    <h1>${H1}</h1>`,
    `  </div>`,
    `  <div class="pseo-hub-body">`,
    `    <p class="pseo-hub-intro">Guides from LPW Packaging Solutions on choosing, pricing and running VFFS and pouch packaging machines, grouped by topic. ${pages.length} guides.</p>`,
    `    <ul class="pseo-hub-cats">${groups.map((g) => `<li><a href="#${g.id}">${esc(g.name)}</a></li>`).join("")}</ul>`,
    ...groups.map((g) => [
      `    <section class="pseo-section" aria-labelledby="${g.id}">`,
      `      <h2 id="${g.id}">${esc(g.name)}</h2>`,
      `      <ul class="pseo-hub-list">`,
      ...g.items.map((p) => `        <li><a href="${p.url}">${esc(p.title)}</a><p>${esc(p.summary)}</p></li>`),
      `      </ul>`,
      `    </section>`,
    ].join("\n")),
    `  </div>`,
    `</main>`,
  ].join("\n");
  return head + css + "\n" + bodyStart + main + bodyEnd;
}

const pages = load();
if (!pages.length) { console.error("build-guides-hub: no published guides found"); process.exit(1); }
const out = build(pages);
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
if (out !== prev) { fs.writeFileSync(OUT, out); console.log(`build-guides-hub: wrote pseo-pages/index.html (${pages.length} guides)`); }
else console.log(`build-guides-hub: unchanged (${pages.length} guides)`);
