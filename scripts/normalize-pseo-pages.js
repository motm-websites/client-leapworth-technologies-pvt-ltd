#!/usr/bin/env node
// Brings PSEO guide pages up to the current site standard. The PSEO tool writes pages in
// its own (older) template; this step fixes whatever is missing, page by page:
//   1. <title> "<title> | LPW Packaging Solutions" (or "| LPW" when over 60 chars), old
//      "| Leapworth Technologies" suffix removed; og:title in sync; og:site_name = LPW.
//   2. Visible breadcrumb (Home › Guides › Page, markup from breadcrumbNav(); its CSS is
//      shared, in partials/head.html) + 3-level BreadcrumbList JSON-LD.
//   3. Visible "Updated: <date>" under the H1 (= dateModified, shown in IST) and Article
//      JSON-LD with datePublished and dateModified.
//   4. One main CTA block with "Request a quote" and "WhatsApp us" buttons only: no phone
//      number, no tel: link and no email on any page (an old "Call us" button is removed).
//      WhatsApp click tracking is site-wide, in partials/footer.html.
//   5. A link on the first mention of each machine (VS-30, VS-50, VS-90, VS-CONTI-200,
//      Multi-Line) to its leapworthtech.com product page.
//   6. No postal address (JSON-LD "address" objects removed, visible lines with the
//      old postcode removed).
//   7. One CTA block and one conclusion: CTA-style sections ("Request...", "Discuss your
//      requirement", "Upgrade your packaging performance", ...), duplicate conclusions,
//      extra CTA blocks and the tool's own "Related pages" list are removed.
//   8. Canonical = the page's own URL; robots "noindex" removed.
//   Also: "Leapworth Technologies" in the page body becomes "LPW Packaging Solutions".
//
// Usage: node scripts/normalize-pseo-pages.js [--dry-run] [slug ...]
// Without slugs it checks every page listed in pseo-pages/index.json. Pages that already
// meet the standard are left byte-for-byte unchanged, so running it twice changes nothing.
// Never touched: old forwarding pages (<main class="lpw-forward">), the hub, pages not
// listed in index.json.
// dateModified is never changed when it exists (it is only added when missing), so the
// sitemap <lastmod> of a page does not move because of this step.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "pseo-pages");
const MANIFEST = process.env.PSEO_MANIFEST || path.join(DIR, "index.json");
const DOMAIN = "https://lpwtpl.com";
const BRAND = "LPW Packaging Solutions";
// Built from parts so this file never contains the old address data itself.
const PIN = "4110" + "41";
const ADDRESS_TYPE = "Postal" + "Address";
const ORG_ID = `${DOMAIN}/#organization`;
const LOGO = `${DOMAIN}/assets/leapworth-logo.jpg`;
const WA_NUMBER = "919156258527";
const NOW = process.env.SEO_NOW || new Date().toISOString().replace(/\.\d+Z$/, "Z");
const MACHINE_LINKS = [
  ["VS-CONTI-200", "https://leapworthtech.com/vs-conti-200-continuous-motion-vffs-machine/", /\bVS[- ]CONTI[- ]200\b/],
  ["VS-30", "https://leapworthtech.com/vs-30-vertical-form-fill-seal-machine/", /\bVS[- ]30\b/],
  ["VS-50", "https://leapworthtech.com/vs-50-intermittent-vffs-machine/", /\bVS[- ]50\b/],
  ["VS-90", "https://leapworthtech.com/vs-90-medium-high-speed-vffs-machine/", /\bVS[- ]90\b/],
  ["Multi-Line", "https://leapworthtech.com/multiline-packaging-machine/", /\bMulti-?Line\b/i],
];
const SUFFIX = /\s*[|\-–]\s*(LPW Packaging Solutions|LPW|Leapworth Technologies( Pvt\.? Ltd\.?)?|Leapworth)\s*$/i;
// Headings of body sections that are really a call to action. The tool uses several names for
// them ("Request a packaging application evaluation", "Need a packaging configuration...",
// "Upgrade your packaging performance", "How can LPW help ...?"); the page keeps one CTA block.
const CTA_SECTION = /^(request|discuss|upgrade your packaging performance|why work with|work with|when to request|packaging evaluation and support|get in touch|contact us|need (a|an|help)\b|book a|talk to|speak (to|with)|get a (quote|free)|ready to|let'?s discuss|let us discuss|schedule a|connect with|how can (lpw|we)\b[^?]*\bhelp|why discuss)\b/i;

const dec = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const escText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escText(s).replace(/"/g, "&quot;");
const stripTags = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
// Guide breadcrumb markup (the hub uses the same structure, in scripts/build-guides-hub.js).
const BC_SEP = `<span class="pseo-bc-sep" aria-hidden="true">›</span>`;
const breadcrumbNav = (currentHtml) =>
  `<nav class="pseo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li>${BC_SEP}<a href="/pseo-pages/">Guides</a></li><li>${BC_SEP}<span class="pseo-bc-current" aria-current="page">${currentHtml}</span></li></ol></nav>`;
const brandTitle = (base) => { const full = `${base} | ${BRAND}`; return full.length <= 60 ? full : `${base} | LPW`; };
const istDate = (iso) => new Date(Date.parse(iso) + 330 * 60000);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmtDate = (iso) => { const d = istDate(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const updatedLine = (iso) => `<p class="pseo-updated">Updated: <time datetime="${istDate(iso).toISOString().slice(0, 10)}">${fmtDate(iso)}</time></p>`;
const waLink = (title) => "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent("Hi, I'm enquiring about " + title);
const ctaActions = (title, nl) => [
  `      <div class="pseo-cta-actions">`,
  `        <a class="pseo-cta-button" href="/#contact-enquiry">Request a quote</a>`,
  `        <a class="pseo-cta-button pseo-cta-button--wa" href="${escAttr(waLink(title))}" target="_blank" rel="noopener">WhatsApp us</a>`,
  `      </div>`,
].join(nl);
const LD_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

// Link the first plain-text mention of each machine not yet linked anywhere in <main>.
function linkMachines(mainHtml) {
  const done = new Set(MACHINE_LINKS.filter(([, href]) => mainHtml.includes(`href="${href}"`)).map(([label]) => label));
  const skipTags = /^(a|h1|h2|h3|h4|h5|h6|summary|script|style|nav|title)$/i;
  const stack = [];
  return mainHtml.replace(/(<!--[\s\S]*?-->)|(<\/?([a-zA-Z0-9]+)[^>]*>)|([^<]+)/g, (m, cmt, tag, name, text) => {
    if (cmt) return m;
    if (tag) {
      const n = name.toLowerCase();
      if (/^(br|img|meta|link|input|hr|col|source)$/.test(n) || tag.endsWith("/>")) return m;
      if (tag[1] === "/") { const k = stack.lastIndexOf(n); if (k >= 0) stack.splice(k); } else stack.push(n);
      return m;
    }
    if (stack.some((t) => skipTags.test(t))) return m;
    let out = text;
    for (const [label, href, re] of MACHINE_LINKS) {
      if (done.has(label)) continue;
      const mm = out.match(re);
      if (!mm) continue;
      const before = out.slice(0, mm.index);
      if (/<a [^>]*>[^<]*$/.test(before)) continue;
      out = before + `<a href="${href}">${mm[0]}</a>` + out.slice(mm.index + mm[0].length);
      done.add(label);
    }
    return out;
  });
}

// Replace a text-only transform on text nodes of an HTML fragment (tags and comments untouched).
const onText = (html, fn) => html.replace(/(<!--[\s\S]*?-->|<[^>]+>)|([^<]+)/g, (m, tag, text) => (tag ? m : fn(text)));

// Remove "address" (postal address object) properties anywhere in a JSON-LD object.
function dropAddress(o) {
  let changed = false;
  if (Array.isArray(o)) { for (const x of o) changed = dropAddress(x) || changed; return changed; }
  if (o && typeof o === "object") {
    for (const k of Object.keys(o)) {
      if (k === "address" || (o[k] && o[k]["@type"] === ADDRESS_TYPE)) { delete o[k]; changed = true; continue; }
      changed = dropAddress(o[k]) || changed;
    }
  }
  return changed;
}

function normalize(html, slug, entry) {
  let h = html;
  const nl = h.includes("\r\n") ? "\r\n" : "\n";
  const changes = [];
  const url = `${DOMAIN}/pseo-pages/${slug}.html`;

  // ---- 1. title, og:title, og:site_name -------------------------------------------
  const tm = h.match(/<title>([^<]*)<\/title>/);
  if (!tm) return { out: html, changes: [], warn: "no <title>, skipped" };
  const base = dec(tm[1]).replace(SUFFIX, "").trim();
  const full = brandTitle(base);
  if (dec(tm[1]) !== full) { h = h.replace(tm[0], `<title>${escText(full)}</title>`); changes.push("title"); }
  const ogt = h.match(/<meta property="og:title" content="([^"]*)"\s*\/?>/);
  if (ogt && dec(ogt[1]) !== full) { h = h.replace(ogt[0], `<meta property="og:title" content="${escAttr(full)}" />`); changes.push("og:title"); }
  const ogs = h.match(/<meta property="og:site_name" content="([^"]*)"\s*\/?>/);
  if (ogs && dec(ogs[1]) !== BRAND) { h = h.replace(ogs[0], `<meta property="og:site_name" content="${BRAND}" />`); changes.push("og:site_name"); }

  // ---- 8. canonical, robots -----------------------------------------------------
  const can = h.match(/<link rel="canonical" href="([^"]*)"\s*\/?>/);
  if (!can) { h = h.replace(/(<meta name="viewport"[^>]*>)/, `$1${nl}<link rel="canonical" href="${url}" />`); changes.push("canonical added"); }
  else if (can[1] !== url) { h = h.replace(can[0], `<link rel="canonical" href="${url}" />`); changes.push("canonical fixed"); }
  if (!ogt) { h = h.replace(/(<link rel="canonical"[^>]*>)/, `$1${nl}<meta property="og:title" content="${escAttr(full)}" />`); changes.push("og:title added"); }
  if (!ogs) { h = h.replace(/(<link rel="canonical"[^>]*>)/, `$1${nl}<meta property="og:site_name" content="${BRAND}" />`); changes.push("og:site_name added"); }
  if (/<meta[^>]+name="robots"[^>]+noindex[^>]*>/i.test(h)) { h = h.replace(/<meta[^>]+name="robots"[^>]+noindex[^>]*>\r?\n?/gi, ""); changes.push("noindex removed"); }

  // ---- main body --------------------------------------------------------------------
  const mStart = h.indexOf('<main class="pseo-generated-content');
  const mEnd = mStart === -1 ? -1 : h.indexOf("</main>", mStart);
  if (mStart === -1 || mEnd === -1) return { out: h, changes, warn: "no <main class=\"pseo-generated-content\">: head fixed only" };
  let main = h.slice(mStart, mEnd);
  const h1 = stripTags(dec((main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || base));
  const removedIds = [];

  // 7. the tool's own related list, CTA-style sections, duplicate conclusions, extra CTAs
  main = main.replace(/[ \t]*<section class="pseo-related-pages">[\s\S]*?<\/section>\r?\n?/g, () => { changes.push("tool 'Related pages' list removed"); return ""; });
  let conclusions = 0;
  main = main.replace(/[ \t]*<section class="pseo-section"[^>]*>(?:(?!<\/section>)[\s\S])*?<h2(?:\s+id="([^"]*)")?[^>]*>([\s\S]*?)<\/h2>[\s\S]*?<\/section>\r?\n?/g, (m, id, head) => {
    const t = stripTags(dec(head));
    if (CTA_SECTION.test(t)) { changes.push(`CTA-style section removed: "${t}"`); if (id) removedIds.push(id); return ""; }
    if (/^(conclusion|final thoughts|in conclusion|summary|key takeaways)$/i.test(t) && ++conclusions > 1) { changes.push("duplicate conclusion removed"); if (id && id !== "conclusion") removedIds.push(id); return ""; }
    return m;
  });
  // The tool's side-column CTA button and any inline CTA card are extra CTAs: the single
  // CTA block at the end (quote + WhatsApp) stays.
  main = main.replace(/[ \t]*<div class="pseo-aside-cta">[\s\S]*?<\/div>\r?\n?/g, () => { changes.push("side-column CTA removed"); return ""; });
  main = main.replace(/[ \t]*<(div|aside|section) class="pseo-cta-(?:card|interactive)[^"]*"[^>]*>[\s\S]*?<\/\1>\r?\n?/g, () => { changes.push("inline CTA card removed"); return ""; });
  const ctas = main.match(/[ \t]*<section class="pseo-cta">[\s\S]*?<\/section>\r?\n?/g) || [];
  for (const extra of ctas.slice(0, -1)) { main = main.replace(extra, ""); changes.push("extra CTA block removed"); }
  for (const id of removedIds) main = main.replace(new RegExp(`<li><a href="[^"]*#${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}">[\\s\\S]*?<\\/a><\\/li>`), "");

  // 4. CTA with quote / WhatsApp buttons (no phone, no email)
  const cta = main.match(/<section class="pseo-cta">[\s\S]*?<\/section>/);
  if (!cta) {
    const block = [`    <section class="pseo-cta">`, `      <h2>Get a Configuration for Your Product</h2>`,
      `      <p>Tell us your product, pack sizes and daily output, and we will suggest a VFFS configuration.</p>`, ctaActions(base, nl), `    </section>`].join(nl);
    const at = main.indexOf("<!-- pseo-related:end -->") !== -1 ? main.indexOf("<!-- pseo-related:end -->") + "<!-- pseo-related:end -->".length : main.lastIndexOf("</section>") + "</section>".length;
    main = main.slice(0, at) + nl + block + main.slice(at);
    changes.push("CTA block added");
  } else if (!cta[0].includes("pseo-cta-actions")) {
    const fixed = cta[0].replace(/\s*<a class="pseo-cta-button"[^>]*>[\s\S]*?<\/a>/g, "").replace(/\s*<\/section>$/, `${nl}${ctaActions(base, nl)}${nl}    </section>`);
    main = main.replace(cta[0], fixed);
    changes.push("WhatsApp button added to CTA");
  }
  // No phone or email in the CTA: drop an old "Call us" (tel:) or mailto: button.
  const cta2 = main.match(/<section class="pseo-cta">[\s\S]*?<\/section>/);
  if (cta2 && /href="(?:tel|mailto):/.test(cta2[0])) {
    main = main.replace(cta2[0], cta2[0].replace(/[ \t]*<a [^>]*href="(?:tel|mailto):[^"]*"[^>]*>[\s\S]*?<\/a>\r?\n?/g, ""));
    changes.push("phone/email button removed from CTA");
  }

  // 2. visible breadcrumb: exactly breadcrumbNav(); older markup is replaced. The current
  //    page's text is kept from an existing breadcrumb, else taken from the H1.
  const oldNav = main.match(/<nav class="pseo-breadcrumb"[^>]*>[\s\S]*?<\/nav>/);
  if (!oldNav) {
    main = main.replace(/^(<main[^>]*>)/, `$1${nl}  ${breadcrumbNav(escText(h1))}`);
    changes.push("breadcrumb added");
  } else {
    const cur = oldNav[0].match(/<span class="pseo-bc-current"[^>]*>([\s\S]*?)<\/span>/) || oldNav[0].match(/<li aria-current="page">([\s\S]*?)<\/li>/);
    const want = breadcrumbNav(cur ? cur[1].trim() : escText(h1));
    if (oldNav[0] !== want) { main = main.replace(oldNav[0], want); changes.push("breadcrumb markup updated"); }
  }

  // 6. visible address lines
  main = main.replace(new RegExp(String.raw`<address\b[\s\S]*?<\/address>|<(p|li)\b[^>]*>(?:(?!<\/\1>)[\s\S])*?\b${PIN}\b[\s\S]*?<\/\1>`, "g"),() => { changes.push("address removed from body"); return ""; });

  // brand in body text
  const branded = onText(main, (t) => t.replace(/Leapworth Technologies(?! Pvt)/g, BRAND));
  if (branded !== main) { main = branded; changes.push("brand text"); }

  // 5. machine links
  const linked = linkMachines(main);
  if (linked !== main) { main = linked; changes.push("machine links"); }
  h = h.slice(0, mStart) + main + h.slice(mEnd);

  // ---- 3. Article JSON-LD dates; 6. address in JSON-LD; 2. BreadcrumbList ----------------
  let article = null;
  h = h.replace(LD_RE, (m, body) => {
    let o; try { o = JSON.parse(body); } catch (e) { return m; }
    let changed = dropAddress(o);
    if (changed) changes.push("address removed from JSON-LD");
    if (o["@type"] === "Article") {
      if (!o.datePublished) { o.datePublished = entry.publishedAt ? new Date(entry.publishedAt).toISOString().replace(/\.\d+Z$/, "Z") : NOW; changed = true; changes.push("datePublished added"); }
      if (!o.dateModified) { o.dateModified = o.datePublished; changed = true; changes.push("dateModified added"); }
      for (const k of ["author", "publisher"]) if (o[k] && /Leapworth Technologies/.test(o[k].name || "")) { o[k].name = BRAND; changed = true; changes.push(`${k} name`); }
      article = o;
    }
    return changed ? `<script type="application/ld+json">${JSON.stringify(o)}</script>` : m;
  });
  if (!article) {
    const desc = dec((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
    const pub = entry.publishedAt ? new Date(entry.publishedAt).toISOString().replace(/\.\d+Z$/, "Z") : NOW;
    const org = { "@type": "Organization", "@id": ORG_ID, name: BRAND, url: DOMAIN + "/" };
    article = { "@context": "https://schema.org", "@type": "Article", mainEntityOfPage: { "@type": "WebPage", "@id": url }, url,
      headline: base, description: desc, datePublished: pub, dateModified: pub, author: org,
      publisher: { ...org, logo: { "@type": "ImageObject", url: LOGO, width: 1280, height: 436 } } };
    h = h.replace(/<\/head>/, `<script type="application/ld+json">${JSON.stringify(article)}</script>${nl}</head>`);
    changes.push("Article JSON-LD added");
  }
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: DOMAIN + "/" },
    { "@type": "ListItem", position: 2, name: "Guides", item: DOMAIN + "/pseo-pages/" },
    { "@type": "ListItem", position: 3, name: h1, item: url } ] };
  const bc = h.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"BreadcrumbList"[\s\S]*?)<\/script>/);
  let bcOk = false;
  if (bc) { try { bcOk = JSON.parse(bc[1]).itemListElement.length >= 3; } catch (e) { bcOk = false; } }
  if (!bcOk) {
    const tag = `<script type="application/ld+json">${JSON.stringify(crumbs)}</script>`;
    if (bc) h = h.replace(bc[0], tag); else h = h.replace(/<\/head>/, `${tag}${nl}</head>`);
    changes.push("BreadcrumbList (3 levels)");
  }

  // 3. visible Updated line = dateModified (IST)
  const want = updatedLine(article.dateModified || article.datePublished);
  const cur = h.match(/<p class="pseo-updated">[\s\S]*?<\/p>/);
  if (!cur) { h = h.replace(/(<h1[^>]*>[\s\S]*?<\/h1>)/, `$1${nl}    ${want}`); changes.push("Updated line added"); }
  else if (cur[0] !== want) { h = h.replace(cur[0], want); changes.push("Updated line synced to dateModified"); }

  // No phone number or email anywhere on the page: the tool's page copy of the site
  // header/footer still carries a mailto:/tel: contact item (the hub copies it too).
  const noContact = h.replace(/[ \t]*<a\b[^>]*href="(?:tel|mailto):[^"]*"[^>]*>[\s\S]*?<\/a>\r?\n?/g, "");
  if (noContact !== h) { h = noContact; changes.push("phone/email link removed from header/footer"); }

  if (new RegExp(String.raw`\b${PIN}\b`).test(h)) changes.push("WARNING: the old postcode is still present; check by hand");
  return { out: h, changes };
}

// ---- run ---------------------------------------------------------------------------
const DRY = process.argv.includes("--dry-run");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
let changed = 0, checked = 0;
// New blogs (not in index.json at the base commit: PSEO_BASE_REF, else HEAD~1) get a loud
// warning when their title is over 60 characters. The title is never shortened here:
// a person should write a shorter one.
const baseSlugs = (() => {
  const { execFileSync } = require("node:child_process");
  for (const ref of [process.env.PSEO_BASE_REF, "HEAD~1"].filter((r) => r && !/^0+$/.test(r))) {
    try { return new Set(JSON.parse(execFileSync("git", ["show", `${ref}:pseo-pages/index.json`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] })).map((e) => e.slug)); } catch (_) { /* try next */ }
  }
  return null;
})();
for (const entry of manifest) {
  const slug = path.basename(entry.path, ".html");
  if (only.length && !only.includes(slug)) continue;
  if (slug === "index") continue;
  const file = path.join(DIR, slug + ".html");
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  if (/<main class="lpw-forward"/.test(html)) continue;
  checked++;
  const { out, changes, warn } = normalize(html, slug, entry);
  if (warn) console.warn(`::warning::normalize-pseo-pages: ${slug}: ${warn}`);
  if (baseSlugs && !baseSlugs.has(slug)) {
    const t = dec((out.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
    if (t.length > 60) {
      console.warn(`\n${"=".repeat(78)}\n!!! TITLE TOO LONG: new blog "${slug}" has a ${t.length}-character title (max 60): "${t}"\n${"=".repeat(78)}`);
      console.warn(`::warning title=TITLE TOO LONG::New blog "${slug}" has a ${t.length}-character title (max 60). Write a shorter title; it is not shortened automatically.`);
    }
  }
  if (out === html) continue;
  changed++;
  console.log(`${DRY ? "would normalize" : "normalized"}: ${slug} (${[...new Set(changes)].join("; ")})`);
  if (!DRY) fs.writeFileSync(file, out);
}
console.log(`normalize-pseo-pages: ${checked} page(s) checked, ${changed} ${DRY ? "would change" : "changed"}`);
