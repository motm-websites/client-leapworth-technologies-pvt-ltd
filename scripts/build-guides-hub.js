#!/usr/bin/env node
// Builds the guides hub at pseo-pages/index.html (served as https://lpwtpl.com/pseo-pages/)
// from pseo-pages/index.json. Run: node scripts/build-guides-hub.js [--dry-run]
//
// - Lists every published guide (in index.json, page exists, not noindex) exactly once.
// - Category: OVERRIDES[slug] if set, else the first rule in RULES whose patterns match
//   "slug + index.json keyword + page title" (lowercase, hyphens as spaces). Rules run in
//   order: Regions, Comparisons, Prices, then the specific topics, with the broad
//   "Machines" rule last. A page that matches nothing lands in "More guides" and the
//   script prints a GitHub Actions warning naming it, so a rule or override can be added.
// - Summary: SUMMARIES[slug] if set, else the page's meta description without questions
//   or call-to-action sentences, cut to 25 words at a word boundary.
// - Reuses the <head> styles and body chrome of an existing guide page, so the deploy
//   stamps the same partials (head/header/footer) into the hub as into every guide.
// - The hub is not listed in index.json; generate-pseo-sitemap.sh adds it.
// - Writes the file only when its content changes.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "pseo-pages");
const OUT = process.env.PSEO_HUB_OUT || path.join(DIR, "index.html"); // overridable for tests
const MANIFEST = process.env.PSEO_MANIFEST || path.join(DIR, "index.json"); // overridable for tests
const DRY = process.argv.includes("--dry-run"); // print categories, write nothing
const DOMAIN = "https://lpwtpl.com";
const HUB_URL = `${DOMAIN}/pseo-pages/`;
const TITLE = "VFFS & Packaging Machine Guides | LPW Packaging Solutions";
const H1 = "VFFS &amp; Packaging Machine Guides";
const DESC = "Practical guides to VFFS and packaging machines: prices, buying checklists, fillers, spices, powders, snacks, liquids and troubleshooting. Browse all guides.";
const SUFFIX = /\s*\|\s*(LPW Packaging Solutions|LPW|Leapworth Technologies)\s*$/;
const PHONE = "+919156258527", PHONE_SHOWN = "+91 91562 58527", WA = "919156258527";

// Indian states, union territories and major industrial cities / regions.
const REGIONS = [
  "andhra pradesh", "arunachal pradesh", "assam", "bihar", "chhattisgarh", "goa", "gujarat", "haryana",
  "himachal pradesh", "jharkhand", "karnataka", "kerala", "madhya pradesh", "maharashtra", "manipur",
  "meghalaya", "mizoram", "nagaland", "odisha", "orissa", "punjab", "rajasthan", "sikkim", "tamil nadu",
  "telangana", "tripura", "uttar pradesh", "uttarakhand", "west bengal", "delhi", "new delhi",
  "jammu", "kashmir", "ladakh", "puducherry", "pondicherry", "chandigarh", "andaman", "lakshadweep",
  "dadra", "daman", "diu",
  "mumbai", "navi mumbai", "thane", "pune", "pimpri chinchwad", "nashik", "nagpur", "aurangabad",
  "chhatrapati sambhajinagar", "kolhapur", "solapur", "satara", "sangli", "ahmednagar", "jalgaon",
  "ahmedabad", "surat", "vadodara", "baroda", "rajkot", "bhavnagar", "jamnagar", "gandhinagar", "anand",
  "morbi", "vapi", "ankleshwar", "saurashtra", "kutch", "bengaluru", "bangalore", "mysuru", "mysore",
  "hubli", "belgaum", "belagavi", "mangaluru", "mangalore", "chennai", "coimbatore", "madurai", "tiruppur",
  "salem", "erode", "trichy", "tiruchirappalli", "hosur", "hyderabad", "secunderabad", "warangal",
  "visakhapatnam", "vizag", "vijayawada", "guntur", "nellore", "kochi", "cochin", "thiruvananthapuram",
  "kozhikode", "thrissur", "kolkata", "howrah", "durgapur", "siliguri", "noida", "greater noida",
  "gurugram", "gurgaon", "faridabad", "ghaziabad", "sonipat", "panipat", "kanpur", "lucknow", "agra",
  "varanasi", "meerut", "aligarh", "jaipur", "jodhpur", "udaipur", "kota", "bhiwadi", "indore", "bhopal",
  "jabalpur", "gwalior", "pithampur", "ludhiana", "amritsar", "jalandhar", "mohali", "patna",
  "bhubaneswar", "cuttack", "raipur", "bhilai", "ranchi", "jamshedpur", "dehradun", "haridwar", "rudrapur",
  "baddi", "guwahati", "silvassa",
];
const words = (list) => new RegExp(`\\b(${list.join("|")})\\b`);

// Ordered: the first rule that matches wins. [id, heading, pattern]
const RULES = [
  ["regions", "Regions", words(REGIONS)],
  ["comparisons", "Comparisons", /\b(vs|versus|difference|differences|compare|comparison)\b/],
  ["prices", "Prices & costs", /\b(price|prices|cost|costs|roi|budget|quote|quotation)\b/],
  ["efficiency", "Efficiency & troubleshooting", /\b(oee|efficiency|accuracy|seal|seals|static|problem|problems|fail|fails|failure|downtime|film|troubleshoot\w*)\b/],
  ["spice", "Spice & masala", /\b(spice|spices|masala|chilli|chili|turmeric|pepper|cumin|haldi|jeera)\b/],
  ["powder", "Powder, nutraceutical & pharma", /\b(powder|powders|nutraceutical|nutrition|protein|supplement|supplements|pharma|pharmaceutical|granule|granules)\b/],
  ["liquids", "Liquids & fillers", /\b(liquid|liquids|viscous|piston|flow meter|flowmeter|auger|cup filler|filler|fillers|oil|paste)\b/],
  ["food", "Food, snacks, grains, dry fruit, tea & sugar", /\b(food|snack|snacks|namkeen|grain|grains|pulse|pulses|rice|dry fruit|tea|sugar|jaggery|flour|atta)\b/],
  ["buying", "Buying & checklists", /\b(buy|buying|choose|choosing|checklist|guide|select|selecting|before|startup|startups)\b/],
  ["machines", "Machines & how they work", /\b(what is|how does|working|principle|parts|vffs machine|vffs machines|vffs packaging machine|vffs packaging machines|continuous|intermittent|multilane|multi lane|sachet|servo|pouch|automation|packing machine|packaging machine)\b/],
];
const MORE = ["more", "More guides"];
// Hub display order of the categories (independent of the matching order above).
const DISPLAY = ["machines", "prices", "buying", "spice", "powder", "food", "liquids", "comparisons", "efficiency", "regions", "more"];

// Manual category choices: win over RULES. Use for pages the rules place badly.
const OVERRIDES = {
  "ffs-packaging-machine-price-in-india": "prices",          // title says "VFFS vs HFFS vs Sachet"
  "powder-packing-machine-price-in-india": "prices",         // title compares machine types
  "four-side-seal-pouch-machine": "machines",                // "seal" would make it troubleshooting
  "tea-pouch-packing-machine": "food",                       // "Film" in its title
  "vffs-packaging-machines": "machines",                     // "Fillers" in its title
  "automatic-pouch-packing-machine": "machines",             // explains machine types first
  "how-to-choose-the-best-food-packaging-machine": "buying", // a buying guide, not a food niche
  "packaging-machine-manufacturer-and-supplier-for-startups-and-small-food-businesses-in-india": "buying",
};

// Hand-written summaries where the meta description does not make a good one-line summary.
const SUMMARIES = {
  "continuous-motion-vffs-vs-intermittent-motion-vffs-which-is-better":
    "How continuous and intermittent motion VFFS machines differ in speed, seal control, changeovers and cost, and which suits your output.",
  "auger-filler-vs-volumetric-cup-filler":
    "Auger fillers suit fine and dusty powders while volumetric cup fillers suit free-flowing granules; compare their accuracy, speed and changeovers.",
  "best-packing-machine-for-food-products":
    "A food-type matrix that matches snacks, grains, sugar, spices, dry fruit, powders and liquids to a suitable packing machine and filler.",
  "vffs-packaging-machine-manufacturer-for-food-and-pharma-industry":
    "What hygienic VFFS design means for food and pharma lines: GMP-friendly build, contact parts, cleaning, changeovers, allergen control and audit documents.",
};

const dec = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CTA = /\b(ask|request|tell us|share your|talk to|contact|get a quote|speak|let us know|browse)\b/i;

// Meta description -> one-line summary of at most 25 words.
function summary(desc) {
  const sents = (desc.match(/[^.!?]+[.!?]+/g) || [desc]).map((s) => s.trim());
  let keep = sents.filter((s) => !s.endsWith("?") && !CTA.test(s));
  if (!keep.length) keep = sents.filter((s) => !s.endsWith("?"));
  if (!keep.length) keep = sents;
  const w = keep.join(" ").split(/\s+/).filter(Boolean);
  if (w.length <= 25) return w.join(" ");
  return w.slice(0, 25).join(" ").replace(/[,;:\-–—]+$/, "") + "…";
}

function categorise(slug, keyword, title) {
  if (OVERRIDES[slug]) return OVERRIDES[slug];
  const hay = `${slug} ${keyword} ${title}`.toLowerCase().replace(/[-_]+/g, " ").replace(/&/g, " and ");
  const rule = RULES.find((r) => r[2].test(hay));
  return rule ? rule[0] : MORE[0];
}

function load() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const pages = [], seen = new Set();
  for (const e of manifest) {
    const slug = path.basename(e.path, ".html");
    if (seen.has(slug)) { console.warn(`::warning::build-guides-hub: duplicate index.json entry ${slug} ignored`); continue; }
    const file = path.join(ROOT, e.path.replace(/^\//, ""));
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(text)) continue;
    const title = (text.match(/<title>([^<]+)<\/title>/) || [])[1];
    if (!title) continue;
    seen.add(slug);
    const desc = dec((text.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
    const clean = dec(title).replace(SUFFIX, "").trim();
    pages.push({ slug, url: e.path, text, title: clean, summary: SUMMARIES[slug] || summary(desc), cat: categorise(slug, e.keyword || "", clean) });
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
  const names = Object.fromEntries([...RULES.map((r) => [r[0], r[1]]), MORE]);
  const groups = DISPLAY
    .map((id) => ({ id, name: names[id], items: pages.filter((p) => p.cat === id).sort((a, b) => a.title.localeCompare(b.title)) }))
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
.pseo-hub .pseo-hub-cats li{margin:0}
.pseo-hub .pseo-hub-cats a{display:inline-block;padding:.35rem .8rem;border:1px solid #d7dde4;border-radius:999px;font-size:.9rem;text-decoration:none;line-height:1.4}
.pseo-hub .pseo-hub-list{list-style:none;padding:0;margin:0 0 2.25rem;display:grid;gap:1rem}
.pseo-hub .pseo-hub-list li{margin:0}
.pseo-hub .pseo-hub-list a{font-weight:600;overflow-wrap:anywhere}
.pseo-hub .pseo-hub-list p{margin:.2rem 0 0;font-size:.95rem;color:#4a5563;overflow-wrap:anywhere}
.pseo-hub h2{scroll-margin-top:6rem}
</style>`;
  const waText = encodeURIComponent("Hi, I'm enquiring about your packaging machine guides");
  const main = [
    `<main class="pseo-generated-content prose pseo-hub">`,
    `  <div class="pseo-hero">`,
    `  <nav class="pseo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Guides</li></ol></nav>`,
    `    <h1>${H1}</h1>`,
    `  </div>`,
    `  <div class="pseo-hub-body">`,
    `    <p class="pseo-hub-intro">These guides from LPW Packaging Solutions explain how to choose, price, run and troubleshoot VFFS and pouch packaging machines. They are grouped by topic, from machine basics and costs to products, fillers and regional supply, ${pages.length} guides in total. Pick a topic below to jump to it.</p>`,
    `    <ul class="pseo-hub-cats">${groups.map((g) => `<li><a href="#${g.id}">${esc(g.name)}</a></li>`).join("")}</ul>`,
    ...groups.map((g) => [
      `    <section class="pseo-section" aria-labelledby="${g.id}">`,
      `      <h2 id="${g.id}">${esc(g.name)}</h2>`,
      `      <ul class="pseo-hub-list">`,
      ...g.items.map((p) => `        <li><a href="${p.url}">${esc(p.title)}</a><p>${esc(p.summary)}</p></li>`),
      `      </ul>`,
      `    </section>`,
    ].join("\n")),
    `    <section class="pseo-cta">`,
    `      <h2>Not sure which machine fits your product?</h2>`,
    `      <p>Tell us your product, pack sizes and daily output, and we will suggest a VFFS configuration.</p>`,
    `      <div class="pseo-cta-actions">`,
    `        <a class="pseo-cta-button" href="/#contact-enquiry">Request a quote</a>`,
    `        <a class="pseo-cta-button pseo-cta-button--wa" href="https://wa.me/${WA}?text=${waText}" target="_blank" rel="noopener">WhatsApp us</a>`,
    `        <a class="pseo-cta-button pseo-cta-button--call" href="tel:${PHONE}">Call us: ${PHONE_SHOWN}</a>`,
    `      </div>`,
    `    </section>`,
    `  </div>`,
    `</main>`,
  ].join("\n");
  return head + css + "\n" + bodyStart + main + bodyEnd;
}

const pages = load();
if (!pages.length) { console.error("build-guides-hub: no published guides found"); process.exit(1); }
for (const p of pages.filter((p) => p.cat === MORE[0])) {
  console.warn(`::warning::build-guides-hub: "${p.slug}" matched no category rule and is listed under "More guides". Add a rule or an OVERRIDES entry in scripts/build-guides-hub.js.`);
}
if (DRY) {
  for (const p of pages) console.log(`${p.cat.padEnd(12)} ${p.slug}  |  ${p.summary}`);
  process.exit(0);
}
const out = build(pages);
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
if (out !== prev) { fs.writeFileSync(OUT, out); console.log(`build-guides-hub: wrote ${path.relative(ROOT, OUT)} (${pages.length} guides)`); }
else console.log(`build-guides-hub: unchanged (${pages.length} guides)`);
