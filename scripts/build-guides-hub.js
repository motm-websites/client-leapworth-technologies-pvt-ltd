#!/usr/bin/env node
// Builds the guides hub at pseo-pages/index.html (served as https://lpwtpl.com/pseo-pages/)
// from pseo-pages/index.json. Run: node scripts/build-guides-hub.js [--dry-run]
//
// - One list of every published guide (in index.json, page exists, not noindex), newest
//   first by datePublished (Article JSON-LD, else index.json publishedAt). One flat list.
// - Every guide is a card in the HTML itself (no pagination, nothing rendered by JS), so
//   search engines see every link. The search box only filters those cards; without JS it
//   stays hidden and the full list shows.
// - Card: title (the card's one link), one-line summary, "Updated <date>" (the guide's own
//   visible Updated date), "Read guide →".
// - Summary: SUMMARIES[slug] if set, else the page's meta description without questions
//   or call-to-action sentences, cut to 25 words at a word boundary.
// - Reuses the <head> styles and body chrome of an existing guide page, so the deploy
//   stamps the same partials (head/header/footer) into the hub as into every guide.
//   Breadcrumb CSS is shared, in partials/head.html.
// - The hub is not listed in index.json; generate-pseo-sitemap.sh adds it.
// - Writes the file only when its content changes.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "pseo-pages");
const OUT = process.env.PSEO_HUB_OUT || path.join(DIR, "index.html"); // overridable for tests
const MANIFEST = process.env.PSEO_MANIFEST || path.join(DIR, "index.json"); // overridable for tests
const DRY = process.argv.includes("--dry-run"); // print the list, write nothing
const DOMAIN = "https://lpwtpl.com";
const HUB_URL = `${DOMAIN}/pseo-pages/`;
const TITLE = "VFFS & Packaging Machine Guides | LPW Packaging Solutions";
const H1 = "VFFS &amp; Packaging Machine Guides";
const DESC = "Practical guides to VFFS and packaging machines: prices, buying checklists, fillers, spices, powders, snacks, liquids and troubleshooting. Browse all guides.";
const INTRO = "These guides from LPW Packaging Solutions explain how to choose, price, run and troubleshoot VFFS and pouch packaging machines. They cover machine basics, costs, fillers, products and regional supply, with the newest guides first.";
const SUFFIX = /\s*\|\s*(LPW Packaging Solutions|LPW|Leapworth Technologies)\s*$/;
const WA = "919156258527"; // WhatsApp only: no phone number or email on any page
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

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
// "2026-12-11" -> "11 December 2026" (long) or "11 Dec 2026" (short)
const fmtDate = (ymd, short) => { const [y, m, d] = ymd.split("-").map(Number); const mo = MONTHS[m - 1]; return `${d} ${short ? mo.slice(0, 3) : mo} ${y}`; };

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

function load() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const pages = [], seen = new Set();
  for (const e of manifest) {
    const slug = path.basename(e.path || `${e.slug}.html`, ".html");
    if (seen.has(slug)) { console.warn(`::warning::build-guides-hub: duplicate index.json entry ${slug} ignored`); continue; }
    const file = path.join(DIR, `${slug}.html`);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(text) || /<main class="lpw-forward"/.test(text)) continue;
    const title = (text.match(/<title>([^<]+)<\/title>/) || [])[1];
    if (!title) continue;
    seen.add(slug);
    const desc = dec((text.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
    const published = (text.match(/"datePublished":"([^"]+)"/) || [])[1] || e.publishedAt || "";
    const modified = (text.match(/"dateModified":"([^"]+)"/) || [])[1] || published;
    // The date the guide itself shows ("Updated: <time datetime=...>"), else dateModified's date.
    const updated = (text.match(/class="pseo-updated">[^<]*<time datetime="(\d{4}-\d{2}-\d{2})"/) || [])[1] || modified.slice(0, 10);
    pages.push({ slug, url: `/pseo-pages/${slug}.html`, text, title: dec(title).replace(SUFFIX, "").trim(),
      summary: SUMMARIES[slug] || summary(desc), published, updated });
  }
  // Newest first; ties by title so the order is stable.
  pages.sort((a, b) => (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0) || a.title.localeCompare(b.title));
  return pages;
}

const CSS = `<style>
/* Guides hub (built by scripts/build-guides-hub.js). Breadcrumb CSS: partials/head.html. */
.lpw-guides{display:block;background:#fff;color:#111;font-family:Inter,system-ui,sans-serif;font-size:16px;line-height:1.6}
.lpw-guides *,.lpw-guides *::before,.lpw-guides *::after{box-sizing:border-box}
.lpw-guides [hidden]{display:none !important}
.lpw-guides-wrap{max-width:1200px;margin:0 auto;padding:0 24px}
.lpw-guides-hero{padding:calc(69px + 16px) 0 48px;background:linear-gradient(180deg,#fdf3ea 0%,#fffaf5 100%);border-bottom:1px solid #f2e2d2}
.lpw-guides-hero h1{margin:0 0 14px;font-family:Manrope,system-ui,sans-serif;font-weight:800;font-size:clamp(1.9rem,4.2vw,2.85rem);line-height:1.15;letter-spacing:-.02em;color:#111}
.lpw-guides-intro{max-width:46rem;margin:0 0 12px;font-size:1.0625rem;line-height:1.7;color:#374151}
.lpw-guides-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:0 0 26px;font-size:.875rem;color:#6b7280}
.lpw-guides-meta strong{font-weight:600;color:#374151}
.lpw-guides-meta .lpw-dot{width:4px;height:4px;border-radius:50%;background:#e67817}
.lpw-guides-search{position:relative;max-width:560px;margin:0}
.lpw-guides-search svg{position:absolute;left:16px;top:50%;width:20px;height:20px;transform:translateY(-50%);color:#9ca3af;pointer-events:none}
.lpw-guides-search input{display:block;width:100%;height:52px;margin:0;padding:0 16px 0 46px;border:1px solid #d1d5db;border-radius:12px;background:#fff;color:#111;font:inherit;font-size:1rem;box-shadow:0 1px 2px rgba(16,24,40,.05);-webkit-appearance:none;appearance:none;transition:border-color .15s ease,box-shadow .15s ease}
.lpw-guides-search input::placeholder{color:#9ca3af}
.lpw-guides-search input:focus{outline:none;border-color:#e67817;box-shadow:0 0 0 4px rgba(230,120,23,.18)}
.lpw-guides-list{padding:40px 0 64px}
.lpw-guides-grid{display:grid;grid-template-columns:1fr;gap:20px;margin:0;padding:0;list-style:none}
@media (min-width:640px){.lpw-guides-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:1024px){.lpw-guides-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}}
.lpw-guide-card{position:relative;display:flex;flex-direction:column;height:100%;margin:0;padding:22px 22px 20px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;list-style:none;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
.lpw-guide-card:hover{transform:translateY(-3px);border-color:#f0c9a3;box-shadow:0 12px 28px rgba(17,24,39,.09)}
.lpw-guide-card:focus-within{outline:3px solid #e67817;outline-offset:2px}
.lpw-guide-title{margin:0 0 8px;font-family:Manrope,system-ui,sans-serif;font-weight:700;font-size:1.0625rem;line-height:1.4;color:#111;overflow-wrap:anywhere}
.lpw-guide-title a{color:inherit;text-decoration:none}
.lpw-guide-title a:focus{outline:none}
.lpw-guide-title a::after{content:"";position:absolute;inset:0;border-radius:12px}
.lpw-guide-card:hover .lpw-guide-title{color:#c96210}
.lpw-guide-sum{margin:0 0 18px;font-size:.9375rem;line-height:1.6;color:#4b5563;overflow-wrap:anywhere}
.lpw-guide-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;font-size:.8125rem}
.lpw-guide-date{color:#6b7280}
.lpw-guide-more{color:#e67817;font-weight:600;white-space:nowrap;transition:transform .2s ease}
.lpw-guide-card:hover .lpw-guide-more{transform:translateX(3px)}
.lpw-guides-empty{margin:8px 0 0;padding:28px 20px;border:1px dashed #d1d5db;border-radius:12px;text-align:center;color:#4b5563}
.lpw-sr{position:absolute !important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.lpw-guides-cta{padding:56px 0;background:#fdf3ea;border-top:1px solid #f2e2d2;text-align:center}
.lpw-guides-cta h2{margin:0 0 10px;font-family:Manrope,system-ui,sans-serif;font-weight:800;font-size:clamp(1.5rem,3vw,2rem);line-height:1.2;color:#111}
.lpw-guides-cta p{max-width:40rem;margin:0 auto 24px;color:#374151}
.lpw-guides-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.lpw-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;border:1px solid transparent;border-radius:8px;font:600 .9375rem/1.2 Inter,system-ui,sans-serif;text-decoration:none !important;transition:background .15s ease,border-color .15s ease,color .15s ease}
.lpw-btn:focus-visible{outline:3px solid #0093dd;outline-offset:2px}
.lpw-btn--quote{background:#e67817;color:#fff !important}
.lpw-btn--quote:hover{background:#c96210}
.lpw-btn--wa{background:#1a7f45;color:#fff !important}
.lpw-btn--wa:hover{background:#12643a}
@media (max-width:639px){.lpw-guides-hero{padding-bottom:36px}.lpw-guides-list{padding:28px 0 48px}.lpw-guides-actions .lpw-btn{width:100%}}
@media (prefers-reduced-motion:reduce){.lpw-guide-card,.lpw-guide-more{transition:none}.lpw-guide-card:hover{transform:none}}
</style>`;

// Live filter over the cards already in the HTML (title + summary, case-insensitive,
// every word must match). Without JS the search form stays hidden.
const SEARCH_JS = `<script>
(function () {
  var form = document.getElementById('lpw-guides-search');
  if (!form) return;
  var input = form.querySelector('input');
  var cards = [].slice.call(document.querySelectorAll('.lpw-guide-card'));
  var empty = document.getElementById('lpw-guides-empty');
  var status = document.getElementById('lpw-guides-status');
  var text = cards.map(function (c) {
    return (c.querySelector('.lpw-guide-title').textContent + ' ' + c.querySelector('.lpw-guide-sum').textContent).toLowerCase();
  });
  form.hidden = false;
  function run() {
    var term = input.value.trim();
    var words = term.toLowerCase().split(/\\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function (c, i) {
      var ok = words.every(function (w) { return text[i].indexOf(w) !== -1; });
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
    if (!shown) empty.textContent = 'No guides match \\u201c' + term + '\\u201d';
    status.textContent = words.length ? shown + ' of ' + cards.length + ' guides shown' : '';
  }
  input.addEventListener('input', run);
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  if (input.value) run();
})();
</script>`;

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

  const latest = pages.map((p) => p.updated).filter(Boolean).sort().pop();
  const ld = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: dec(H1), description: DESC, url: HUB_URL,
      publisher: { "@type": "Organization", name: "LPW Packaging Solutions", url: `${DOMAIN}/` },
      mainEntity: { "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderDescending", numberOfItems: pages.length,
        itemListElement: pages.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: DOMAIN + p.url, name: p.title })) } },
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

  const waText = encodeURIComponent("Hi, I'm enquiring about your packaging machine guides");
  const sep = `<span class="pseo-bc-sep" aria-hidden="true">›</span>`;
  const main = [
    `<main class="lpw-guides">`,
    `  <section class="lpw-guides-hero">`,
    `    <div class="lpw-guides-wrap">`,
    `      <nav class="pseo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li>${sep}<span class="pseo-bc-current" aria-current="page">Guides</span></li></ol></nav>`,
    `      <h1>${H1}</h1>`,
    `      <p class="lpw-guides-intro">${esc(INTRO)}</p>`,
    `      <p class="lpw-guides-meta"><strong>${pages.length} guides</strong><span class="lpw-dot" aria-hidden="true"></span><span>Updated <time datetime="${latest}">${fmtDate(latest)}</time></span></p>`,
    `      <form id="lpw-guides-search" class="lpw-guides-search" role="search" action="#" hidden>`,
    `        <label class="lpw-sr" for="lpw-guides-q">Search guides</label>`,
    `        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>`,
    `        <input id="lpw-guides-q" type="search" placeholder="Search guides…" autocomplete="off" spellcheck="false" aria-controls="lpw-guides-grid">`,
    `      </form>`,
    `    </div>`,
    `  </section>`,
    `  <section class="lpw-guides-list" aria-label="All guides">`,
    `    <div class="lpw-guides-wrap">`,
    `      <p id="lpw-guides-status" class="lpw-sr" aria-live="polite"></p>`,
    `      <ul id="lpw-guides-grid" class="lpw-guides-grid">`,
    ...pages.map((p) => [
      `        <li class="lpw-guide-card">`,
      `          <h2 class="lpw-guide-title"><a href="${p.url}">${esc(p.title)}</a></h2>`,
      `          <p class="lpw-guide-sum">${esc(p.summary)}</p>`,
      `          <p class="lpw-guide-foot"><span class="lpw-guide-date">Updated <time datetime="${p.updated}">${fmtDate(p.updated, true)}</time></span><span class="lpw-guide-more" aria-hidden="true">Read guide →</span></p>`,
      `        </li>`,
    ].join("\n")),
    `      </ul>`,
    `      <p id="lpw-guides-empty" class="lpw-guides-empty" hidden></p>`,
    `    </div>`,
    `  </section>`,
    `  <section class="lpw-guides-cta" aria-labelledby="lpw-guides-cta-h">`,
    `    <div class="lpw-guides-wrap">`,
    `      <h2 id="lpw-guides-cta-h">Need help choosing the right machine?</h2>`,
    `      <p>Tell us your product, pack sizes and daily output, and we will suggest a VFFS configuration.</p>`,
    `      <div class="lpw-guides-actions">`,
    `        <a class="lpw-btn lpw-btn--quote" href="/#contact-enquiry">Request a quote</a>`,
    `        <a class="lpw-btn lpw-btn--wa" href="https://wa.me/${WA}?text=${waText}" target="_blank" rel="noopener">WhatsApp us</a>`,
    `      </div>`,
    `    </div>`,
    `  </section>`,
    SEARCH_JS,
    `</main>`,
  ].join("\n");
  return head + CSS + "\n" + bodyStart + main + bodyEnd;
}

const pages = load();
if (!pages.length) { console.error("build-guides-hub: no published guides found"); process.exit(1); }
if (DRY) {
  for (const p of pages) console.log(`${p.published.slice(0, 10)}  ${p.slug}  |  ${p.summary}`);
  process.exit(0);
}
const out = build(pages);
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
if (out !== prev) { fs.writeFileSync(OUT, out); console.log(`build-guides-hub: wrote ${path.relative(ROOT, OUT)} (${pages.length} guides)`); }
else console.log(`build-guides-hub: unchanged (${pages.length} guides)`);

// "Latest guides" on the homepage, under the guides section (#packaging-guides): the 6
// newest guides, newest first, written between the latest-guides markers in index.html.
// Plain links in the HTML, so search engines find new guides from the homepage.
const HOME = process.env.PSEO_HOME || path.join(ROOT, "index.html");
const LATEST = 6;
if (fs.existsSync(HOME)) {
  const home = fs.readFileSync(HOME, "utf8");
  const nl = home.includes("\r\n") ? "\r\n" : "\n";
  const mark = /([ \t]*)<!-- latest-guides:start -->[\s\S]*?<!-- latest-guides:end -->/;
  const m = home.match(mark);
  if (!m) console.warn("::warning::build-guides-hub: no latest-guides markers in index.html");
  else {
    const ind = m[1];
    const items = pages.slice(0, LATEST).map((p) => {
      const ymd = p.published.slice(0, 10);
      return `${ind}    <li><a href="${p.url}">${esc(p.title)}<time datetime="${ymd}">${fmtDate(ymd)}</time></a></li>`;
    });
    const block = [
      `${ind}<!-- latest-guides:start -->`,
      `${ind}<div class="guides-latest">`,
      `${ind}  <h3>Latest guides</h3>`,
      `${ind}  <ul class="guides-list">`,
      ...items,
      `${ind}  </ul>`,
      `${ind}</div>`,
      `${ind}<!-- latest-guides:end -->`,
    ].join(nl);
    const next = home.replace(mark, () => block);
    if (next !== home) { fs.writeFileSync(HOME, next); console.log(`build-guides-hub: homepage Latest guides updated (${items.length})`); }
    else console.log("build-guides-hub: homepage Latest guides unchanged");
  }
}
