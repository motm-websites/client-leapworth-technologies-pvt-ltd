#!/usr/bin/env node
// Duplicate guard for the PSEO publisher. Runs FIRST in the publish pipeline, before
// any other script reads pseo-pages/index.json.
//
//  1. Forwarding slugs. The 16 pages in scripts/pseo-forward-map.json were merged into
//     another guide and now only forward to it. If index.json lists one of them again
//     (the tool re-published it), the entry is removed and a warning names both pages.
//     If the file was overwritten, the forwarding page is put back: from the last git
//     version that was still a forwarding page (needs full history, fetch-depth: 0),
//     else rebuilt from the forwarding template.
//  2. Keyword duplicates. If two index.json entries share a primary keyword (compared
//     lower-case, punctuation and extra spaces ignored), the NEWER entry (later
//     publishedAt) is the duplicate: it is removed from index.json and its file is
//     marked noindex with a canonical to the existing page. The existing page is not
//     touched.
// The sitemap, hub, llms.txt and Related Guides are all built from index.json, so a
// removed entry drops out of all of them.
//
// Usage: node scripts/guard-pseo-duplicates.js [--dry-run]
// Env:   PSEO_MANIFEST (index.json path, for tests)
"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PAGES_DIR = "pseo-pages";
const DOMAIN = "https://lpwtpl.com";
const MANIFEST = process.env.PSEO_MANIFEST || path.join(ROOT, PAGES_DIR, "index.json");
const FORWARD_MAP = JSON.parse(fs.readFileSync(path.join(__dirname, "pseo-forward-map.json"), "utf8"));
const DRY = process.argv.includes("--dry-run");

const warn = (msg) => console.log(`::warning::${msg}`);
const fileOf = (slug) => path.join(ROOT, PAGES_DIR, `${slug}.html`);
const urlOf = (slug) => `${DOMAIN}/${PAGES_DIR}/${slug}.html`;
const normKw = (k) => String(k || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const esc = (s) => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/gi, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function isForwarding(file) {
  return fs.existsSync(file) && /<main class="lpw-forward"/.test(fs.readFileSync(file, "utf8"));
}

// The newest committed version of the file that was still a forwarding page.
function forwardingFromGit(slug) {
  const rel = `${PAGES_DIR}/${slug}.html`;
  let shas = [];
  try {
    shas = execFileSync("git", ["log", "--format=%H", "--", rel], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean);
  } catch (_) { return null; }
  for (const sha of shas) {
    try {
      const html = execFileSync("git", ["show", `${sha}:${rel}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 24, stdio: ["ignore", "pipe", "ignore"] });
      if (/<main class="lpw-forward"/.test(html)) return html;
    } catch (_) { /* file absent in that commit */ }
  }
  return null;
}

function forwardingTemplate(keepSlug, keepTitle) {
  const url = urlOf(keepSlug);
  const t = esc(keepTitle);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Moved: ${t} | LPW</title>
<meta name="robots" content="noindex, follow" />
<link rel="canonical" href="${url}" />
<meta http-equiv="refresh" content="0; url=${url}" />
<!-- Forwarding page: merged into ${keepSlug}.html. Restored by scripts/guard-pseo-duplicates.js. -->
</head>
<body>
<main class="lpw-forward" style="max-width:40rem;margin:8rem auto 4rem;padding:0 1.25rem;font-family:system-ui,sans-serif;font-size:1.1rem;line-height:1.6">
  <p>This guide has moved: <a href="${url}">${t}</a></p>
</main>
</body>
</html>
`;
}

// Keep the duplicate's file out of search results: noindex + canonical to the original.
function markDuplicate(dupSlug, keepSlug) {
  const file = fileOf(dupSlug);
  if (!fs.existsSync(file)) return false;
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  const canon = `<link rel="canonical" href="${urlOf(keepSlug)}" />`;
  html = html.replace(/<meta\s+name=["']robots["'][^>]*>\s*/gi, "");
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, canon);
  else html = html.replace(/<\/title>/i, `</title>\n${canon}`);
  html = html.replace(/(<link rel="canonical"[^>]*>)/, `<meta name="robots" content="noindex, follow" />\n$1`);
  if (html === before) return false;
  if (!DRY) fs.writeFileSync(file, html);
  return true;
}

const entries = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const titleOf = Object.fromEntries(entries.map((e) => [e.slug, e.title]));
const remove = new Set();
let fixes = 0;

// 1. Forwarding slugs listed again.
entries.forEach((e, i) => {
  const keep = FORWARD_MAP[e.slug];
  if (!keep) return;
  remove.add(i);
  warn(`"${e.slug}" is a forwarding page (merged into "${keep}"). The new entry was removed from index.json; "${keep}" is unchanged.`);
  const file = fileOf(e.slug);
  if (isForwarding(file)) return;
  const html = forwardingFromGit(e.slug) || forwardingTemplate(keep, titleOf[keep] || keep);
  warn(`"${e.slug}.html" had been overwritten; the forwarding page to "${keep}" was restored.`);
  if (!DRY) fs.writeFileSync(file, html);
  fixes++;
});

// 2. Same primary keyword: the newer entry is the duplicate.
const order = entries
  .map((e, i) => ({ e, i, t: Date.parse(e.publishedAt) || 0 }))
  .filter(({ i }) => !remove.has(i))
  .sort((a, b) => a.t - b.t || a.i - b.i);
const firstByKw = new Map();
for (const { e, i } of order) {
  const kw = normKw(e.keyword);
  if (!kw) continue;
  const keep = firstByKw.get(kw);
  if (!keep) { firstByKw.set(kw, e); continue; }
  if (e.slug === keep.slug) {
    remove.add(i);
    warn(`"${e.slug}" is listed twice in index.json; the later entry was removed.`);
    continue;
  }
  remove.add(i);
  warn(`"${e.slug}" has the same keyword ("${e.keyword}") as the existing page "${keep.slug}". "${e.slug}" was removed from index.json and the sitemap and set to noindex with a canonical to "${keep.slug}"; "${keep.slug}" is unchanged.`);
  if (markDuplicate(e.slug, keep.slug)) fixes++;
}

if (remove.size) {
  const kept = entries.filter((_, i) => !remove.has(i));
  if (!DRY) fs.writeFileSync(MANIFEST, JSON.stringify(kept, null, 2) + "\n");
  console.log(`${DRY ? "[dry run] " : ""}Removed ${remove.size} duplicate entr${remove.size === 1 ? "y" : "ies"} from index.json; ${fixes} file(s) fixed.`);
} else {
  console.log(`No duplicates: ${entries.length} index.json entries checked.`);
}
