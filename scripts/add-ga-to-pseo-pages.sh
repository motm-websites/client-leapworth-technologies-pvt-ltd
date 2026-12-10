#!/usr/bin/env bash
# 1. Adds the Google Analytics (GA4) tag to every PSEO page that doesn't have it yet.
# 2. Adds a JSON-LD dateModified to every published guide that has none, whether or not
#    the page already had the GA tag. An existing dateModified is never changed.
# Run from anywhere: bash scripts/add-ga-to-pseo-pages.sh
#
# Safe to run repeatedly: pages that already load this GA ID and already have a
# dateModified are left alone.
#
# The added dateModified is the page's datePublished (a page without a dateModified has
# not been edited since it was published), or the current UTC time when the page has no
# datePublished either. It is never the git commit date: pseo-sitemap.xml uses
# dateModified (else datePublished) for <lastmod>, and a bot commit must not move it.
# noindex pages (forwarding pages of merged guides) and the guides hub get no date.

set -euo pipefail

GA_ID="G-FPK1XSPR6M"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Rewrites $1 with the awk program in $2 (extra awk args follow), keeping CRLF line
# endings (BINMODE, gawk) and a missing final newline intact.
rewrite() {
  local file="$1" prog="$2"; shift 2
  local tmp; tmp="$(mktemp)"
  awk -v BINMODE=3 "$@" "$prog" "$file" > "$tmp"
  if [ -n "$(tail -c 1 "$file")" ]; then head -c -1 "$tmp" > "$file"; else cat "$tmp" > "$file"; fi
  rm -f "$tmp"
}

ga_count=0
date_count=0
shopt -s nullglob
for file in pseo-pages/*.html; do
  if ! grep -qiE '<head[ >]' "$file"; then
    echo "skip (no <head>): $file" >&2; continue
  fi

  # --- 1. GA tag ---------------------------------------------------------------
  if ! grep -qF "googletagmanager.com/gtag/js?id=$GA_ID" "$file"; then
    has_charset=0
    grep -qiE '<meta[^>]+charset' "$file" && has_charset=1
    rewrite "$file" '
      {
        cr = (substr($0, length($0)) == "\r") ? "\r" : ""
        line = tolower($0)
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
          done = 1
        }
      }' -v id="$GA_ID" -v has_charset="$has_charset"
    echo "added GA tag: $file"
    ga_count=$((ga_count + 1))
  fi

  # --- 2. dateModified -----------------------------------------------------------
  [ "$(basename "$file")" = "index.html" ] && continue
  grep -qiE '<meta[^>]+name="robots"[^>]+noindex' "$file" && continue
  grep -q '"dateModified"' "$file" && continue

  published="$(grep -oE '"datePublished"[ 	]*:[ 	]*"[^"]*"' "$file" | head -n 1 | sed 's/.*:[ 	]*"\([^"]*\)"/\1/' || true)"
  if [ -n "$published" ]; then
    rewrite "$file" '
      {
        # Record dateModified right after the first datePublished.
        if (!dated && match($0, /"datePublished"[ \t]*:[ \t]*"[^"]*"/)) {
          $0 = substr($0, 1, RSTART + RLENGTH - 1) ",\"dateModified\":\"" mod "\"" substr($0, RSTART + RLENGTH)
          dated = 1
        }
        print
      }' -v mod="$published"
  else
    now="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    rewrite "$file" '
      {
        cr = (substr($0, length($0)) == "\r") ? "\r" : ""
        # No datePublished to sit next to: add a minimal JSON-LD block before </head>.
        if (!dated && tolower($0) ~ /<\/head>/) {
          print "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"WebPage\",\"dateModified\":\"" mod "\"}</script>" cr
          dated = 1
        }
        print
      }' -v mod="$now"
  fi
  echo "added dateModified: $file"
  date_count=$((date_count + 1))
done

echo "Added GA tag to $ga_count page(s), dateModified to $date_count page(s)"
