#!/usr/bin/env bash
# Rebuilds the guide list in llms.txt from the published PSEO pages.
# Run from anywhere: bash scripts/generate-llms-txt.sh
#
# Only the section under "## Guides and application pages" is generated; it
# runs until the next "## " heading. Everything else in llms.txt is edited by hand.
#
# Pages follow the same rules as scripts/generate-pseo-sitemap.sh: listed in
# pseo-pages/index.json, a valid HTML page with a <title>, not "noindex".
# Each entry: - [<title>](<canonical URL>): <meta description>

set -euo pipefail

DOMAIN="${SITE_DOMAIN:-https://lpwtpl.com}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PAGES_DIR="pseo-pages"
MANIFEST="$PAGES_DIR/index.json"
OUT="$ROOT/llms.txt"
HEADING="## Guides and application pages"

cd "$ROOT"

if ! grep -qxF "$HEADING" <(tr -d '\r' < "$OUT"); then
  echo "llms.txt has no \"$HEADING\" heading; nothing to update." >&2
  exit 1
fi

html_text() {
  sed -e 's/&quot;/"/g' -e "s/&#39;/'/g" -e "s/&#039;/'/g" -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&amp;/\&/g'
}

list="$(mktemp)"
count=0
# The guides hub (scripts/build-guides-hub.js) comes first.
if [ -f "$PAGES_DIR/index.html" ]; then
  printf -- '- [VFFS & Packaging Machine Guides](%s): Every guide, grouped by topic.\n' "$DOMAIN/$PAGES_DIR/" >> "$list"
fi
shopt -s nullglob
for file in "$PAGES_DIR"/*.html; do
  name="$(basename "$file")"
  [ "$name" = "index.html" ] && continue
  if [ -f "$MANIFEST" ] && ! grep -qF "\"/$PAGES_DIR/$name\"" "$MANIFEST"; then continue; fi
  if ! grep -qi '<html' "$file" || ! grep -qi '<title>[^<]' "$file"; then continue; fi
  if grep -qiE '<meta[^>]+name="robots"[^>]+noindex' "$file"; then continue; fi

  title="$(grep -o '<title>[^<]*</title>' "$file" | head -n 1 | sed -e 's/<title>//' -e 's#</title>##' | tr -d '\r' | html_text \
    | sed -E 's/[[:space:]]*\|[[:space:]]*(LPW Packaging Solutions|LPW)[[:space:]]*$//')"
  loc="$(grep -oiE '<link[^>]+rel="canonical"[^>]*>' "$file" | head -n 1 | sed -n 's/.*href="\([^"]*\)".*/\1/p' | tr -d '\r' || true)"
  [ -n "$loc" ] || loc="$DOMAIN/$PAGES_DIR/$name"
  desc="$(grep -oiE '<meta[^>]+name="description"[^>]*>' "$file" | head -n 1 | sed -n 's/.*content="\([^"]*\)".*/\1/p' | tr -d '\r' | html_text || true)"

  if [ -n "$desc" ]; then
    printf -- '- [%s](%s): %s\n' "$title" "$loc" "$desc" >> "$list"
  else
    printf -- '- [%s](%s)\n' "$title" "$loc" >> "$list"
  fi
  count=$((count + 1))
done

tmp="$(mktemp)"
# Keep everything outside the generated section; replace the section body.
tr -d '\r' < "$OUT" | awk -v heading="$HEADING" -v listfile="$list" '
  $0 == heading {
    print; print ""
    while ((getline l < listfile) > 0) print l
    print ""
    skip = 1; next
  }
  skip && /^## / { skip = 0 }
  !skip { print }
' > "$tmp"

mv "$tmp" "$OUT"
rm -f "$list"
echo "Wrote $count guide link(s) to llms.txt"
