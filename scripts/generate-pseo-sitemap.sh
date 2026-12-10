#!/usr/bin/env bash
# Builds pseo-sitemap.xml from the HTML files in pseo-pages/.
# Run from anywhere: bash scripts/generate-pseo-sitemap.sh
# (The homepage is listed in sitemap.xml; robots.txt points at both files.)
#
# First entry: the guides hub, DOMAIN/pseo-pages/ (pseo-pages/index.html), with the
# newest <lastmod> of the guides it lists.
# Then, for each guide:
#   <loc>     = the page's <link rel="canonical">, or DOMAIN/pseo-pages/<file> if missing
#   <lastmod> = JSON-LD dateModified, else JSON-LD datePublished. Never the git commit
#               date: a commit that only touches markup must not move <lastmod>.
#               Always written as UTC, YYYY-MM-DDThh:mm:ssZ.
# Skipped: pages not listed in pseo-pages/index.json (drafts), pages without
# <html>/<title>, "noindex" pages (the forwarding pages of merged guides),
# canonicals pointing outside /pseo-pages/, and duplicate URLs.

set -euo pipefail

DOMAIN="${SITE_DOMAIN:-https://lpwtpl.com}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PAGES_DIR="pseo-pages"
MANIFEST="$PAGES_DIR/index.json"
OUT="$ROOT/pseo-sitemap.xml"

cd "$ROOT"

xml_escape() {
  sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' -e "s/'/\&apos;/g" -e 's/"/\&quot;/g'
}

# First value of a JSON-LD string field, e.g. json_field datePublished file.html
json_field() {
  grep -o "\"$1\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" "$2" | head -n 1 | sed 's/.*:[[:space:]]*"\([^"]*\)"/\1/' || true
}

# Any ISO 8601 date/time -> UTC "YYYY-MM-DDThh:mm:ssZ" (empty if unparseable).
to_utc() {
  [ -n "$1" ] || return 0
  date -u -d "$1" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || true
}

entries="$(mktemp)"
seen=" "
count=0
newest=""

shopt -s nullglob
for file in "$PAGES_DIR"/*.html; do
  name="$(basename "$file")"
  [ "$name" = "index.html" ] && continue # the hub, added below

  # Published pages are listed in index.json by the PSEO publisher;
  # anything else (drafts, stray files) is left out.
  if [ -f "$MANIFEST" ] && ! grep -qF "\"/$PAGES_DIR/$name\"" "$MANIFEST"; then
    echo "skip (not in index.json): $name" >&2; continue
  fi

  # Skip empty/broken pages: must be an HTML document with a title.
  if ! grep -qi '<html' "$file" || ! grep -qi '<title>[^<]' "$file"; then
    echo "skip (invalid page): $name" >&2; continue
  fi

  # Skip pages that ask not to be indexed.
  if grep -qiE '<meta[^>]+name="robots"[^>]+noindex' "$file"; then
    echo "skip (noindex): $name" >&2; continue
  fi

  loc="$(grep -oiE '<link[^>]+rel="canonical"[^>]*>' "$file" | head -n 1 \
    | sed -n 's/.*href="\([^"]*\)".*/\1/p' || true)"
  case "$loc" in
    "$DOMAIN/$PAGES_DIR/"*.html) ;;                 # canonical PSEO URL
    "") loc="$DOMAIN/$PAGES_DIR/$name" ;;           # no canonical: use file URL
    *) echo "skip (canonical points elsewhere): $name" >&2; continue ;;
  esac

  # Skip duplicates (two files pointing at the same canonical).
  case "$seen" in *" $loc "*) continue ;; esac
  seen="$seen$loc "

  lastmod="$(to_utc "$(json_field dateModified "$file")")"
  if [ -z "$lastmod" ]; then
    lastmod="$(to_utc "$(json_field datePublished "$file")")"
  fi
  if [ -n "$lastmod" ] && [[ "$lastmod" > "$newest" ]]; then newest="$lastmod"; fi

  {
    echo '  <url>'
    echo "    <loc>$(printf '%s' "$loc" | xml_escape)</loc>"
    if [ -n "$lastmod" ]; then
      echo "    <lastmod>$lastmod</lastmod>"
    else
      echo "no dateModified/datePublished, <lastmod> omitted: $name" >&2
    fi
    echo '  </url>'
  } >> "$entries"
  count=$((count + 1))
done

tmp="$(mktemp)"
{
  echo '<?xml version="1.0" encoding="UTF-8"?>'
  echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  if [ -f "$PAGES_DIR/index.html" ]; then
    echo '  <url>'
    echo "    <loc>$DOMAIN/$PAGES_DIR/</loc>"
    [ -n "$newest" ] && echo "    <lastmod>$newest</lastmod>"
    echo '  </url>'
  fi
  cat "$entries"
  echo '</urlset>'
} > "$tmp"
rm -f "$entries"

mv "$tmp" "$OUT"
echo "Wrote $count guide URL(s) + hub to pseo-sitemap.xml"
