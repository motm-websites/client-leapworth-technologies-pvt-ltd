#!/usr/bin/env node
// Duplicate guard for the PSEO publisher. Runs FIRST in the publish pipeline, before
// any other script reads pseo-pages/index.json. It never removes a new blog from the
// site and never creates forwarding pages: every blog stays live. It only marks and warns.
//
//  1. Re-publish protection. If index.json lists the same slug twice (the tool published
//     an existing URL again), the later entry is removed and the page that was live before
//     this push is put back from git, so an existing blog is never overwritten silently.
//  2. Same keyword. A NEW blog whose primary keyword equals an existing blog's keyword
//     (lower-case, punctuation and extra spaces ignored) stays live but gets
//     <!-- DUPLICATE-KEYWORD: <other slug> --> in its <head> and a loud warning.
//  3. Same topic. A NEW blog whose title or keyword shares >= 60% of its meaningful words
//     (stop words and the site's generic words removed, simple plurals folded) with an
//     existing blog's title or keyword gets <!-- DUPLICATE-TOPIC: <other slug> --> and a
//     loud warning. Not blocked.
// A blog is NEW when its slug is not in index.json at the base commit: PSEO_BASE_REF (the
// workflow passes the commit before the push), else HEAD~1. Markers are added once, so the
// guard can run any number of times. A person should review every marked blog: change its
// topic and keyword, or delete it.
//
// Usage: node scripts/guard-pseo-duplicates.js [--dry-run]
// Env:   PSEO_MANIFEST (index.json path, for tests), PSEO_BASE_REF (git commit)
"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PAGES_DIR = "pseo-pages";
const MANIFEST = process.env.PSEO_MANIFEST || path.join(ROOT, PAGES_DIR, "index.json");
const DRY = process.argv.includes("--dry-run");
const TOPIC_SHARE = 0.6;

const STOP = new Set((
  // common English words
  "a an and are as at be best by can do does for from guide guides how i in into is it its of on or our " +
  "right the their them this to use used using vs versus what when where which who why with without your you " +
  // words on almost every page of this site, so they say nothing about the topic
  "lpw leapworth india indian packaging packing package machine machines manufacturer manufacturers supplier suppliers"
).split(" "));

const git = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
const fileOf = (slug) => path.join(ROOT, PAGES_DIR, `${slug}.html`);
const normKw = (k) => String(k || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const words = (s) => new Set(normKw(s).split(" ").filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)));

const summary = [];
function loud(kind, msg) {
  console.log("");
  console.log("=".repeat(78));
  console.log(`!!! ${kind}: ${msg}`);
  console.log("=".repeat(78));
  console.log(`::warning title=${kind}::${msg}`);
  summary.push(`- **${kind}**: ${msg}`);
}

// index.json at the base commit; null when it cannot be read (then nothing counts as new).
function baseSlugs() {
  const refs = [process.env.PSEO_BASE_REF, "HEAD~1"].filter((r) => r && !/^0+$/.test(r));
  for (const ref of refs) {
    try { return { ref, slugs: new Set(JSON.parse(git(["show", `${ref}:${PAGES_DIR}/index.json`])).map((e) => e.slug)) }; } catch (_) { /* try next */ }
  }
  return null;
}

function addMarker(slug, marker) {
  const file = fileOf(slug);
  if (!fs.existsSync(file)) return false;
  const html = fs.readFileSync(file, "utf8");
  if (html.includes(marker)) return false;
  const nl = html.includes("\r\n") ? "\r\n" : "\n";
  const out = html.replace(/<\/head>/i, `${marker}${nl}</head>`);
  if (out === html) return false;
  if (!DRY) fs.writeFileSync(file, out);
  return true;
}

const entries = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const base = baseSlugs();
let changed = 0;

// 1. Re-publish protection.
const seen = new Set();
const remove = new Set();
entries
  .map((e, i) => ({ e, i, t: Date.parse(e.publishedAt) || 0 }))
  .sort((a, b) => a.t - b.t || a.i - b.i)
  .forEach(({ e, i }) => {
    if (!seen.has(e.slug)) { seen.add(e.slug); return; }
    remove.add(i);
    let restored = false;
    if (base && base.slugs.has(e.slug)) {
      try {
        const old = git(["show", `${base.ref}:${PAGES_DIR}/${e.slug}.html`]);
        if (fs.readFileSync(fileOf(e.slug), "utf8") !== old) { if (!DRY) fs.writeFileSync(fileOf(e.slug), old); restored = true; changed++; }
      } catch (_) { /* no older version */ }
    }
    loud("RE-PUBLISHED SLUG", `"${e.slug}" was published again. The second index.json entry was removed${restored ? " and the page that was live before was put back" : ""}. Publish new content under a new slug.`);
  });
const live = entries.filter((_, i) => !remove.has(i));
if (remove.size && !DRY) fs.writeFileSync(MANIFEST, JSON.stringify(live, null, 2) + "\n");

// 2 + 3. Duplicate keyword / topic for new blogs.
const fresh = base ? live.filter((e) => !base.slugs.has(e.slug)) : [];
const time = (e) => Date.parse(e.publishedAt) || 0;
for (const n of fresh) {
  // Compare with every blog that was live before it: older blogs, and new blogs published earlier.
  const others = live.filter((o) => o.slug !== n.slug && (!fresh.includes(o) || time(o) < time(n)));
  const kw = normKw(n.keyword);
  const sameKw = kw && others.find((o) => normKw(o.keyword) === kw);
  if (sameKw) {
    if (addMarker(n.slug, `<!-- DUPLICATE-KEYWORD: ${sameKw.slug} -->`)) changed++;
    loud("DUPLICATE KEYWORD", `New blog "${n.slug}" uses the keyword "${n.keyword}", already used by "${sameKw.slug}". It is live but competes with that page: give it its own keyword and topic, or delete it.`);
    continue;
  }
  let best = null;
  for (const mine of [n.title, n.keyword]) {
    const a = words(mine);
    if (a.size < 2) continue;
    for (const o of others) for (const theirs of [o.title, o.keyword]) {
      const b = words(theirs);
      let shared = 0;
      for (const w of a) if (b.has(w)) shared++;
      const share = shared / a.size;
      if (share >= TOPIC_SHARE && (!best || share > best.share)) best = { o, share, mine, theirs };
    }
  }
  if (best) {
    if (addMarker(n.slug, `<!-- DUPLICATE-TOPIC: ${best.o.slug} -->`)) changed++;
    loud("DUPLICATE TOPIC", `New blog "${n.slug}" ("${best.mine}") shares ${Math.round(best.share * 100)}% of its meaningful words with "${best.o.slug}" ("${best.theirs}"). It is live; check that the topics really differ, or change or delete it.`);
  }
}

if (summary.length && process.env.GITHUB_STEP_SUMMARY && !DRY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## PSEO duplicate guard\n\n${summary.join("\n")}\n`);
}
console.log(`${DRY ? "[dry run] " : ""}Duplicate guard: ${live.length} blog(s), ${fresh.length} new since ${base ? base.ref : "(no base)"}, ${summary.length} warning(s), ${changed} file(s) changed.`);
