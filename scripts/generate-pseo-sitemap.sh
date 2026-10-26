#!/usr/bin/env bash
# Builds pseo-sitemap.xml from the HTML files in pseo-pages/.
# Run from anywhere: bash scripts/generate-pseo-sitemap.sh
#
# For each page:
#   <loc>     = the page's <link rel="canonical">, or DOMAIN/pseo-pages/<file> if missing
#   <lastmod> = JSON-LD dateModified, else last git commit date, else JSON-LD datePublished
# Skipped: pages not listed in pseo-pages/index.json (drafts), pages without
# <html>/<title>, "noindex" pages, canonicals pointing outside /pseo-pages/,
# and duplicate URLs. Only *.html files are considered (index.json is not a page).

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

tmp="$(mktemp)"
seen=" "
count=0

{
  echo '<?xml version="1.0" encoding="UTF-8"?>'
  echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'

  shopt -s nullglob
  for file in "$PAGES_DIR"/*.html; do
    name="$(basename "$file")"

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

    lastmod="$(json_field dateModified "$file")"
    if [ -z "$lastmod" ]; then
      lastmod="$(git log -1 --format=%cI -- "$file" 2>/dev/null || true)"
    fi
    if [ -z "$lastmod" ]; then
      lastmod="$(json_field datePublished "$file")"
    fi

    echo '  <url>'
    echo "    <loc>$(printf '%s' "$loc" | xml_escape)</loc>"
    if [ -n "$lastmod" ]; then
      echo "    <lastmod>$(printf '%s' "$lastmod" | xml_escape)</lastmod>"
    fi
    echo '  </url>'
    count=$((count + 1))
  done

  echo '</urlset>'
} > "$tmp"

mv "$tmp" "$OUT"
echo "Wrote $count URL(s) to pseo-sitemap.xml"
