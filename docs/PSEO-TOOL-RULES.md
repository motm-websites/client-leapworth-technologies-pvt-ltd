# PSEO tool rules for lpwtpl.com

Rules for anyone (person or tool) publishing guide pages to `pseo-pages/`.
This file is internal. `deploy/caddy-seo.conf` returns 404 for `/docs/*` once the
server applies that config.

## 1. Never overwrite, never bulk re-publish

- Never bulk re-publish the guides. Never regenerate or overwrite an existing page.
  Existing pages have been edited by hand (merged intents, internal links, dates).
  A re-publish would undo that work.
- To improve an existing page, edit it in place. Do not publish it again.

## 2. Check `pseo-pages/index.json` first

Before writing a new page, open the guides hub (https://lpwtpl.com/pseo-pages/) and search it
for your topic. If a guide already covers it, improve that guide instead. Then check the
manifest:

- **Same or near-same keyword already listed:** do not publish. Improve the existing page instead.
- **Slug already listed:** do not publish. Every listed blog is a live page with its own
  topic. Never publish over it.

The publish pipeline checks this (`scripts/guard-pseo-duplicates.js`). It never removes a
new blog and never turns a blog into a forwarding page. A new blog that repeats an existing
keyword stays live, gets `<!-- DUPLICATE-KEYWORD: <other slug> -->` and a loud warning in
the workflow log; a person must then give it its own topic or delete it. A slug published
again keeps the page that was live before. A new blog whose title or keyword shares 60% or more of its
meaningful words with an existing blog (common words such as "packaging", "machine" and
"India" are ignored) stays live but gets `<!-- DUPLICATE-TOPIC: <other slug> -->` and a
loud warning. Treat both markers as a failed check: fix the page the same day.

## 3. Pace and topics

- Publish at most **1–2 pages a day**.
- **Primary keywords must be searches Indian buyers actually make**: a product plus a use,
  industry or city ("masala pouch packing machine", "VFFS machine supplier in Pune"), a price
  in India, or a supplier or manufacturer search. One primary keyword per page, never one
  that another blog already uses.
- Pick topics with **Indian buyer intent**: a machine for a product, a price in India,
  choosing or buying, a comparison a buyer makes, or a city or state.
- No generic global topics (industry statistics, UK/US/global markets, textbook theory).
- Do **not** publish global informational topics, such as HFFS, end-of-line packaging
  or OEE theory, unless the client confirms they want them.

## 4. City and state pages

- Write "VFFS packaging machine **supplier for** <place>", not "manufacturer in <place>".
  The only exception is a place where the client is actually based.
- Each page needs a regional section: the industries and products typical of that place.
- Each page needs a **delivery, installation and service** section. Do not invent lead
  times, distances, service engineers or local offices. Leave a
  `<!-- TODO-CLIENT: ... -->` comment where a client fact is needed.

## 5. Brand and contact

- **Titles are at most 60 characters**, suffix included. The normalizer warns loudly when a
  new blog's title is longer; it does not shorten it, so write a short title.
- Every title ends with **"| LPW Packaging Solutions"**. Use "| LPW" when the full title
  would be over 60 characters. `og:site_name` is "LPW Packaging Solutions".
  LPW Packaging Solutions is a brand of Leapworth Technologies Pvt. Ltd.
- **No address anywhere**: no street, no PIN code, no postal-address object in JSON-LD.
- **No phone number and no email address on any page**: no `tel:` or `mailto:` links,
  no number or address in the text, and no `telephone` or `email` in JSON-LD. Visitors
  contact LPW only through the enquiry form (`/#contact-enquiry`) and WhatsApp
  (`https://wa.me/919156258527`).
- Never invent facts: no customer names, prices, capacities, lead times, certifications
  or addresses. Leave a `<!-- TODO-CLIENT: ... -->` comment instead.
  These comments must never appear as visible text.

## 6. Page structure (current template)

Each page has, in this order:

1. A breadcrumb (Home › Guides › page) and a BreadcrumbList in JSON-LD.
2. An H1, then an "Updated: <date>" line. The Article JSON-LD carries `datePublished`
   and `dateModified`.
3. The body sections. On first mention, the machine models link to leapworthtech.com.
4. **One** FAQ section, with FAQPage JSON-LD that matches the visible questions.
5. **One** Conclusion.
6. **One** CTA block with Request a quote and WhatsApp buttons (no Call button). Do not add extra
   "Discuss your requirement" or "Contact us" sections.
7. Links to **2–3 related existing guides**. The pipeline adds the "Related guides"
   section. The tool must not add its own "Related pages" list.

- The canonical is the page's own URL. Never use `noindex` on a published guide.
- The pipeline runs `scripts/normalize-pseo-pages.js`, which fixes most of the items
  above on new pages. It is a safety net. Publish pages that already follow the template.

## 7. After publishing

The **PSEO publish pipeline** GitHub Action runs these steps in order:

1. Guard
2. GA tag
3. SEO metadata
4. Normalize
5. Related guides
6. Guides hub
7. Sitemap
8. llms.txt

Then it commits the result. The guides hub (`/pseo-pages/`) is one list, newest first, so a
new page appears at the top automatically. Its card summary comes from the page's meta
description (cut to 25 words), so write a meta description that reads as one plain sentence.
