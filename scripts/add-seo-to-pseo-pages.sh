#!/usr/bin/env bash
# Adds GEO/AEO metadata to PSEO pages. Head-only changes; visible content is untouched.
# Run from anywhere: bash scripts/add-seo-to-pseo-pages.sh
#
# For each page in pseo-pages/:
#   - Open Graph + Twitter card tags after <link rel="canonical"> (if og:url is missing)
#   - Article JSON-LD: author/publisher point to the homepage Organization (@id),
#     plus mainEntityOfPage and url
#   - BreadcrumbList JSON-LD (Home > page) after the Article JSON-LD (if missing)
#   - FAQPage JSON-LD: drops the stray " ." left behind by link text in answers
#
# Safe to run repeatedly: each change is skipped once it is present.
# dateModified is not changed, so pseo-sitemap.xml <lastmod> stays the same.

set -euo pipefail

DOMAIN="${SITE_DOMAIN:-https://lpwtpl.com}"
ORG_ID="$DOMAIN/#organization"
ORG_NAME="LPW Packaging Solutions"
LOGO_URL="$DOMAIN/assets/leapworth-logo.jpg"
OG_IMAGE="$DOMAIN/assets/Advanced-Packaging-Machinery-%26-Automation-Description.webp"
OG_IMAGE_ALT="LPW VFFS packaging machine with branded pouches and sachets"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Turn HTML text into a JSON string body (decode common entities, escape \ and ").
json_text() {
  sed -e 's/&quot;/"/g' -e "s/&#39;/'/g" -e "s/&#039;/'/g" -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&amp;/\&/g' \
      -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

count=0
shopt -s nullglob
for file in pseo-pages/*.html; do
  # The guides hub has its own head (scripts/build-guides-hub.js); forwarding pages of
  # merged guides are noindex and must stay minimal.
  [ "$(basename "$file")" = "index.html" ] && continue
  if grep -qiE '<meta[^>]+name="robots"[^>]+noindex' "$file"; then continue; fi
  canon="$(grep -oiE '<link[^>]+rel="canonical"[^>]*>' "$file" | head -n 1 | sed -n 's/.*href="\([^"]*\)".*/\1/p' | tr -d '\r' || true)"
  title="$(grep -o '<title>[^<]*</title>' "$file" | head -n 1 | sed -e 's/<title>//' -e 's#</title>##' | tr -d '\r' || true)"
  desc="$(grep -oiE '<meta[^>]+name="description"[^>]*>' "$file" | head -n 1 | sed -n 's/.*content="\([^"]*\)".*/\1/p' | tr -d '\r' || true)"
  if [ -z "$canon" ] || [ -z "$title" ]; then
    echo "skip (no canonical or title): $file" >&2; continue
  fi
  title_json="$(printf '%s' "$title" | json_text)"

  has_og=0;    grep -q 'property="og:url"' "$file" && has_og=1
  has_bc=0;    grep -q '"BreadcrumbList"' "$file" && has_bc=1

  tmp="$(mktemp)"
  # BINMODE keeps CRLF line endings intact on Windows (gawk).
  # Page text goes through the environment: awk -v would interpret backslashes.
  P_CANON="$canon" P_TITLE="$title" P_TITLE_JSON="$title_json" P_DESC="$desc" \
  awk -v BINMODE=3 \
      -v org_id="$ORG_ID" -v org_name="$ORG_NAME" -v logo="$LOGO_URL" -v home="$DOMAIN/" \
      -v og_img="$OG_IMAGE" -v og_alt="$OG_IMAGE_ALT" -v has_og="$has_og" -v has_bc="$has_bc" '
    BEGIN { canon = ENVIRON["P_CANON"]; title = ENVIRON["P_TITLE"]; title_json = ENVIRON["P_TITLE_JSON"]; desc = ENVIRON["P_DESC"] }
    function replace_all(s, from, to,   out, i) {
      out = ""
      while ((i = index(s, from)) > 0) { out = out substr(s, 1, i - 1) to; s = substr(s, i + length(from)) }
      return out s
    }
    {
      cr = (substr($0, length($0)) == "\r") ? "\r" : ""
      line = $0

      if (index(line, "\"@type\":\"Article\"") && index(line, "application/ld+json")) {
        author = "\"author\":{\"@type\":\"Organization\",\"@id\":\"" org_id "\",\"name\":\"" org_name "\",\"url\":\"" home "\"}"
        publisher = "\"publisher\":{\"@type\":\"Organization\",\"@id\":\"" org_id "\",\"name\":\"" org_name "\",\"url\":\"" home "\",\"logo\":{\"@type\":\"ImageObject\",\"url\":\"" logo "\",\"width\":1280,\"height\":436}}"
        # Only plain {"@type":"Organization","name":"..."} objects are replaced (no @id yet).
        if (match(line, /"author":[{]"@type":"Organization","name":"[^"]*"[}]/))
          line = substr(line, 1, RSTART - 1) author substr(line, RSTART + RLENGTH)
        if (match(line, /"publisher":[{]"@type":"Organization","name":"[^"]*"[}]/))
          line = substr(line, 1, RSTART - 1) publisher substr(line, RSTART + RLENGTH)
        if (!index(line, "\"mainEntityOfPage\""))
          line = replace_all(line, "\"@type\":\"Article\",", "\"@type\":\"Article\",\"mainEntityOfPage\":{\"@type\":\"WebPage\",\"@id\":\"" canon "\"},\"url\":\"" canon "\",")
        print line
        if (!has_bc && !bc_done) {
          print "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"BreadcrumbList\",\"itemListElement\":[{\"@type\":\"ListItem\",\"position\":1,\"name\":\"Home\",\"item\":\"" home "\"},{\"@type\":\"ListItem\",\"position\":2,\"name\":\"" title_json "\",\"item\":\"" canon "\"}]}</script>" cr
          bc_done = 1
        }
        next
      }

      if (index(line, "\"@type\":\"FAQPage\"") && index(line, "application/ld+json")) {
        # Link text copied into answers ends as "... solutions ." - drop a trailing
        # stand-alone "Explore ..." call to action, then close any remaining " ." gap.
        gsub(/ Explore Leapworth( Technologies)? packaging solutions \."/, "\"", line)
        line = replace_all(line, " .\"", ".\"")
        print line
        next
      }

      print line

      if (!has_og && !og_done && tolower(line) ~ /<link[^>]+rel="canonical"/) {
        print "<meta property=\"og:type\" content=\"article\" />" cr
        print "<meta property=\"og:site_name\" content=\"LPW Packaging Solutions\" />" cr
        print "<meta property=\"og:title\" content=\"" title "\" />" cr
        if (desc != "") print "<meta property=\"og:description\" content=\"" desc "\" />" cr
        print "<meta property=\"og:url\" content=\"" canon "\" />" cr
        print "<meta property=\"og:image\" content=\"" og_img "\" />" cr
        print "<meta property=\"og:image:alt\" content=\"" og_alt "\" />" cr
        print "<meta name=\"twitter:card\" content=\"summary_large_image\" />" cr
        og_done = 1
      }
    }
  ' "$file" > "$tmp"

  # awk always ends with a newline; drop it if the original had none.
  out="$(mktemp)"
  if [ -n "$(tail -c 1 "$file")" ]; then
    head -c -1 "$tmp" > "$out"
  else
    cat "$tmp" > "$out"
  fi
  rm -f "$tmp"
  if cmp -s "$out" "$file"; then
    rm -f "$out"; continue
  fi
  cat "$out" > "$file"
  rm -f "$out"
  echo "updated: $file"
  count=$((count + 1))
done

echo "Updated SEO metadata on $count page(s)"
