#!/usr/bin/env bash
# Adds the Google Analytics (GA4) tag to every PSEO page that doesn't have it yet.
# Run from anywhere: bash scripts/add-ga-to-pseo-pages.sh
#
# Safe to run repeatedly: pages that already load this GA ID are left alone.
#
# pseo-sitemap.xml uses a page's last git commit date as <lastmod> when the
# page has no JSON-LD dateModified, so committing this edit would move that
# date. To keep <lastmod> unchanged, the page's current last-commit date is
# also recorded as dateModified next to its datePublished.

set -euo pipefail

GA_ID="G-FPK1XSPR6M"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

count=0
shopt -s nullglob
for file in pseo-pages/*.html; do
  if grep -qF "googletagmanager.com/gtag/js?id=$GA_ID" "$file"; then
    continue
  fi
  if ! grep -qiE '<head[ >]' "$file"; then
    echo "skip (no <head>): $file" >&2; continue
  fi

  modified=""
  if ! grep -q '"dateModified"' "$file"; then
    modified="$(git log -1 --format=%cI -- "$file" 2>/dev/null || true)"
  fi
  has_charset=0
  grep -qiE '<meta[^>]+charset' "$file" && has_charset=1
  has_published=0
  grep -qE '"datePublished"[ 	]*:[ 	]*"' "$file" && has_published=1

  tmp="$(mktemp)"
  # BINMODE keeps CRLF line endings intact on Windows (gawk).
  awk -v BINMODE=3 -v id="$GA_ID" -v mod="$modified" -v has_charset="$has_charset" -v has_published="$has_published" '
    {
      cr = (substr($0, length($0)) == "\r") ? "\r" : ""
      line = tolower($0)

      # Record dateModified right after the first datePublished.
      if (mod != "" && !dated && match($0, /"datePublished"[ \t]*:[ \t]*"[^"]*"/)) {
        $0 = substr($0, 1, RSTART + RLENGTH - 1) ",\"dateModified\":\"" mod "\"" substr($0, RSTART + RLENGTH)
        dated = 1
      }
      print

      # Insert the tag right after <meta charset> (or <head> if there is none).
      if (!done && ((has_charset && line ~ /<meta[^>]+charset/) || (!has_charset && line ~ /<head[ >]/))) {
        print "<!-- Google tag (gtag.js) -->" cr
        print "<script async src=\"https://www.googletagmanager.com/gtag/js?id=" id "\"></script>" cr
        print "<script>" cr
        print "  window.dataLayer = window.dataLayer || [];" cr
        print "  function gtag(){dataLayer.push(arguments);}" cr
        print "  gtag(\x27js\x27, new Date());" cr
        print "" cr
        print "  gtag(\x27config\x27, \x27" id "\x27);" cr
        print "</script>" cr
        if (mod != "" && !has_published) {
          # No datePublished to sit next to: add a minimal JSON-LD block instead.
          print "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"WebPage\",\"dateModified\":\"" mod "\"}</script>" cr
          dated = 1
        }
        done = 1
      }
    }
  ' "$file" > "$tmp"
  # awk always ends with a newline; drop it if the original had none.
  if [ -n "$(tail -c 1 "$file")" ]; then
    head -c -1 "$tmp" > "$file"
  else
    cat "$tmp" > "$file"
  fi
  rm -f "$tmp"

  echo "added GA tag: $file"
  count=$((count + 1))
done

echo "Added GA tag to $count page(s)"
