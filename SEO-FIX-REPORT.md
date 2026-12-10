# SEO fix report: lpwtpl.com → "LPW Packaging Solutions"

Date: 11 December 2026 · Branch: `main` · Rollback tag: `pre-seo-fix-2026-12` (commit 2f7ad98, pushed to GitHub before any change)

**Status: all 10 checks passed, pushed to `main` (2f7ad98 → 56ed02c) and verified live.** No rollback was needed.

> Note: the site is served from the repository root, so this file is publicly reachable at https://lpwtpl.com/SEO-FIX-REPORT.md until the server rule in `deploy/caddy-seo.conf` (which blocks it) is enabled. It contains no secrets, but delete it from the repo if you prefer it not to be public.

## 1. Commits and files per step

| Step | Commit | Files | What changed |
|---|---|---|---|
| 0 | none | none | Homepage already in sync with the live site (only the stamped partials differed). Phone/WhatsApp number confirmed by you: +91 91562 58527. |
| 1 | 26dbb75 | 3 | Contact form: `generate_lead` GA event (with gtag shim), honeypot, 15-second fetch timeout. Meta pixel `debug:false`. Delegated `whatsapp_click` / `phone_click` tracking in `partials/footer.html`. |
| 2 | 21431e5 | 96 | Floating WhatsApp button on every page (prefilled "Hi, I'm enquiring about <page title>"). Click-to-call in header (desktop + mobile) and footer. "WhatsApp us" + "Call us" buttons in every guide CTA. |
| 3 | 1268920 | 99 | Brand: titles `… \| LPW Packaging Solutions` (or `\| LPW` when long), `og:site_name`, new homepage title/H1/meta, Leapworth named once as the parent company, footer brand line + copyright, machine links on first mention, Organization JSON-LD (no address), `llms.txt` header. |
| 4 | 633a041 | 83 | One search intent per page: 21 pages re-angled, 16 duplicates merged into their KEEP pages and turned into forwarding pages, `index.json` 95 → 79 entries, links to merged pages rewritten site-wide. |
| 5 | 37c897a | 13 | 5 out-of-state pages now say "Supplier for <region>" with real regional context, a delivery/installation/service section and 5 out-of-state buying FAQs. 8 Maharashtra pages got a delivery/installation/service section. URLs unchanged. |
| 6 | e9ddeda | 81 | One conclusion + one CTA per page (8 CTA-style sections removed, conclusions trimmed, consult popup no longer auto-opens on guides). 53 new meta descriptions (140–155 chars, benefit + CTA). Titles ≤ 60 chars. H1 casing fixed. Keyword repetition limited on 34 pages. Visible "Updated" date + Article `datePublished`/`dateModified` on every guide. Homepage favicon fixed. |
| 7 | bb07c62 | 85 | Guides hub `/pseo-pages/` + `scripts/build-guides-hub.js`. "Guides" in header and footer. Homepage "Packaging guides" section (8 guides + hub). Related Guides rebuilt; every guide has ≥ 3 inbound links. `index.json` titles synced. |
| 8 | b93cebe | 28 | Related-guides script (incremental, extended topics), GA script (dateModified), SEO script, sitemap script (no git dates, UTC Z, hub), llms script (hub). The two workflows merged into one ordered pipeline. |
| 9 | 35d8c2a | 5 | `deploy/caddy-seo.conf` (commented, **not active**). Static forwarding pages `/r-d/`, `/product-v1/`, `/lpw200/`, `/news/`. |
| 10 | 56ed02c | 11 | Fixes found by the checks: hub `<body>` bug, forwarding-page titles synced, broken homepage CTA background image removed (it was also 404 on the live site). |
| report | this commit | 2 | This report; `deploy/caddy-seo.conf` also blocks `/SEO-FIX-REPORT.md`. |

### Step 10 checks (all pass)

| Check | Result |
|---|---|
| Every served HTML file parses (102 files, tag balance) | PASS |
| Internal links resolve, none point to a forwarding page (4,280 links) | PASS |
| `index.json` lists exactly the 79 guides | PASS |
| Unique titles, H1s, meta descriptions and keywords (79 guides + hub + homepage) | PASS |
| Canonicals correct; 16 guide + 4 WordPress forwarding pages have noindex, canonical to KEEP and meta refresh | PASS |
| Sitemaps: `pseo-sitemap.xml` = 79 guides + hub, `sitemap.xml` = homepage (81 URLs); lastmod = dateModified, UTC Z | PASS |
| No postal code, `PostalAddress` schema or street address anywhere (122 files) | PASS |
| No visible TODO-CLIENT (82 TODO-CLIENT comments, all inside `<!-- -->`) | PASS |
| WhatsApp button, call link, click tracking, GA and one footer on every stamped page (81 pages via the deploy's stamping logic) | PASS |
| No JS / JSON-LD syntax errors (436 inline scripts and JSON-LD blocks + `scripts/*.js`) | PASS |

## 2. Pages before / after

| | Before | After |
|---|---|---|
| Guide files in `/pseo-pages/` | 94 (95 `index.json` entries, one duplicated) | 95 files: **79 indexable guides + 16 noindex forwarding pages**, plus the hub |
| Indexable guides | 94 | **79** |
| Guides hub | none | `/pseo-pages/` (79 guides, 10 categories) |
| `pseo-sitemap.xml` URLs | 94 | 80 (79 + hub); homepage stays in `sitemap.xml` |

You expected 15 forwarding pages; there are **16**. The four "top / generic manufacturer" duplicates, including `top-10-vffs-machine-manufacturers-in-india`, all forward to `vffs-packaging-machine-manufacturer-in-india`.

**Forward map (merged page → KEEP page):**

| Merged (now noindex + refresh) | KEEP |
|---|---|
| what-factors-affect-the-cost-of-a-vffs-packaging-machine | vffs-packaging-machine-price-in-india |
| vffs-packaging-machine-buying-guide | how-to-choose-the-right-vffs-packaging-machine |
| masala-packing-machine-manufacturers-and-suppliers | masala-packing-machines-in-india |
| spice-powder-packaging-machine-manufacturer-in-india | masala-packing-machines-in-india |
| vffs-packaging-machine-for-nutraceutical-powder | nutraceutical-powder-packaging-machine-manufacturer-in-india |
| vffs-machine-for-nutraceutical-powder | nutraceutical-powder-packaging-machine-manufacturer-in-india |
| how-to-choose-between-premade-pouch-filling-and-vffs-packaging | premade-pouch-vs-vffs-packaging |
| vffs-vs-hffs-which-packaging-machine-is-right-for-you | the-differences-between-vffs-and-hffs |
| what-is-end-of-line-packaging-automation-complete-industry-guide | end-of-line-packaging-automation |
| top-packaging-machine-manufacturer-in-india | vffs-packaging-machine-manufacturer-in-india |
| packaging-machine-manufacturer | vffs-packaging-machine-manufacturer-in-india |
| automatic-vffs-packaging-machine-in-india | vffs-packaging-machine-manufacturer-in-india |
| top-10-vffs-machine-manufacturers-in-india | vffs-packaging-machine-manufacturer-in-india |
| automatic-food-packaging-machine-manufacturers-in-india | food-packaging-machine-manufacturer-in-india |
| vffs-packaging-machine-manufacturer-in-pune | vffs-machine-manufacturers-suppliers-in-pune |
| packaging-machine-manufacturer-in-pune-maharashtra | vffs-machine-manufacturers-suppliers-in-pune |

### Similarity (mean pairwise 5-word-shingle Jaccard of the visible main text)

**Correction to the earlier analysis:** the "0.40" figure I reported before was wrong. My script matched the word `<main>` inside a CSS comment and compared mostly shared boilerplate. Measured correctly, the guides were never near-copies of each other at the shingle level. The duplication was in search intent: the same topic and keyword targeted by several pages. Steps 4 and 6 fixed that.

| | Pages | Mean | Max pair |
|---|---|---|---|
| Before | 94 | 0.0059 | 0.060 |
| After | 79 | **0.0049** | 0.055 |

Target < 0.25: met before and after.

Top 10 pairs before:
1. 0.060 packaging-machine-manufacturer ↔ vffs-packaging-machine-manufacturer-for-food-and-pharma-industry
2. 0.052 automatic-food-packaging-machine-manufacturers-in-india ↔ packaging-machine-manufacturer-and-supplier-for-startups-…
3. 0.049 packaging-machine-manufacturer ↔ vffs-packaging-machine-manufacturer-in-mumbai
4. 0.049 automatic-food-packaging-machine-manufacturers-in-india ↔ food-packaging-machine-manufacturer-in-pune
5. 0.046 automatic-food-packaging-machine-manufacturers-in-india ↔ food-packaging-machine-manufacturer-in-india
6. 0.046 vffs-packaging-machine-manufacturer-for-food-and-pharma-industry ↔ vffs-packaging-machine-manufacturer-in-mumbai
7. 0.044 food-packaging-machine-manufacturer-in-pune ↔ packaging-machine-manufacturer-in-mumbai-and-pune
8. 0.042 packaging-machine-manufacturer-in-mumbai-and-pune ↔ vffs-packaging-machine-manufacturer-for-food-and-pharma-industry
9. 0.042 food-packaging-machine-manufacturer-in-india ↔ food-packaging-machine-manufacturer-in-pune
10. 0.040 food-packaging-machine-manufacturer-in-pune ↔ packaging-machine-manufacturer-and-supplier-for-startups-…

Top 10 pairs after:
1. 0.055 dry-fruit-packaging-machine-in-tamil-nadu ↔ grain-and-pulse-packaging-machine-in-andhra-pradesh
2. 0.052 dry-fruit-packaging-machine-in-tamil-nadu ↔ snack-packaging-machine-manufacturer-in-rajkot
3. 0.049 food-packaging-machine-manufacturer-in-pune ↔ packaging-machine-manufacturer-in-mumbai-and-pune
4. 0.047 packaging-machine-manufacturer-in-mumbai-and-pune ↔ vffs-packaging-machine-manufacturer-in-mumbai
5. 0.043 vffs-packaging-machine-manufacturer-in-maharashtra ↔ vffs-packaging-machine-manufacturer-in-mumbai
6. 0.042 packaging-machine-manufacturer-in-mumbai-and-pune ↔ vffs-packaging-machine-manufacturer-in-maharashtra
7. 0.040 packaging-machine-manufacturer-in-navi-mumbai ↔ vffs-packaging-machine-manufacturer-in-maharashtra
8. 0.039 packaging-machine-manufacturer-in-navi-mumbai ↔ vffs-packaging-machine-manufacturer-in-mumbai
9. 0.039 vffs-machine-manufacturers-suppliers-in-pune ↔ vffs-packaging-machine-manufacturer-in-mumbai
10. 0.039 food-packaging-machine-manufacturer-in-india ↔ food-packaging-machine-manufacturer-in-pune

The five out-of-state pages share **no** identical sentences with each other. The remaining overlap is their shared structure (the same section types and FAQ topics, worded differently).

### Inbound internal links per guide

Distinct pages linking to each guide (homepage, hub and other guides; self links excluded). Minimum **3**, median 7, maximum 19. sugar-packing-machine went from 0 to 3.

| Inbound | Guides |
|---|---|
| 3 | pharmaceutical-granule-packaging-machine, sugar-packing-machine, viscous-liquid-packing-machine |
| 4 | automatic-pouch-packing-machine, continuous-motion-vffs-machine, how-much-does-a-packing-machine-cost, how-to-improve-vffs-packing-efficiency, milk-powder-packaging-machine, new-vs-refurbished-vffs-packaging-machine, nutraceutical-powder-packaging-machine, packaging-machine-for-grain-and-pulse-processors-in-maharashtra, packaging-machine-roi-factors-for-nutrition-powder-manufacturers, pouch-packaging-machines-in-pune-maharashtra, servo-piston-filler, snacks-packaging-machine-in-pune, spices-packing-machine, spices-packing-machine-in-pune-maharashtra, vffs-machine-manufacturers-suppliers-in-pune, vffs-packaging-machine-manufacturer-for-food-and-pharma-industry, vffs-packaging-machine-manufacturer-in-india, vffs-packaging-machine-manufacturer-in-kolkata, vffs-packaging-machine-manufacturer-in-maharashtra, what-to-check-before-buying-a-vffs-packaging-machine, why-packaging-seals-fail-how-to-prevent-them |
| 5 | automatic-powder-packaging-machine, best-packing-machine-for-food-products, dry-fruit-packaging-machine-in-tamil-nadu, how-to-choose-the-best-food-packaging-machine, masala-packing-machine-for-export-spices, milk-powder-packaging-machine-manufacturers-in-ahmedabad, multilane-sachet-packing-machine, snack-packing-machine-with-multihead-weigher, the-differences-between-vffs-and-hffs, vffs-packaging-machine-manufacturer-in-mumbai |
| 6 | grain-and-pulse-packaging-machine-in-andhra-pradesh, packaging-machine-manufacturer-in-mumbai-and-pune, pet-food-packing-machine-manufacturers-in-india, vffs-packaging-machine-price-in-india |
| 7 | 3-side-vs-4-side-seal-pouches-packaging-machines-guide, dry-fruit-packaging-machine-manufacturer-in-india, how-does-a-vffs-packaging-machine-work, how-to-solve-common-static-problems-in-the-packaging-industry, liquid-pouch-packing-machine, masala-packing-machines-in-india, multihead-weigher-vs-linear-weigher, packaging-machine-manufacturer-in-navi-mumbai, pharmaceutical-powder-filling-machine-manufacturers-in-india, snack-packaging-machine-manufacturer-in-rajkot, vffs-packaging-machine-cost-in-india, vffs-packaging-solutions-for-spice-powder-manufacturers-in-navi-mumbai, what-is-a-vffs-packing-machine |
| 8 | auger-filler-vs-volumetric-cup-filler, automatic-vs-semi-automatic-packing-machine, continuous-motion-vffs-vs-intermittent-motion-vffs-which-is-better, end-of-line-packaging-automation, flour-packing-machine-exporter-manufacturer-in-india, flow-meter-filling-machine, food-packaging-machine-manufacturer-in-india, nutraceutical-powder-packaging-machine-manufacturer-in-india, tea-pouch-packing-machine |
| 9 | four-side-seal-pouch-machine, packaging-machine-manufacturer-and-supplier-for-startups-and-small-food-businesses-in-india, vffs-packaging-machines |
| 10 | how-to-calculate-oee-for-a-packaging-line, how-to-choose-the-right-vffs-packaging-machine, how-to-select-packaging-film-for-vffs-machines, packaging-line-automation-solutions, premade-pouch-vs-vffs-packaging, single-lane-vs-multi-lane-sachet-packaging-for-spice-powder, vffs-machine-sealing-problems |
| 11 | food-packaging-machine-manufacturer-in-pune, fully-automatic-masala-packing-machine-price-in-india, pouch-packing-machine-price-for-small-food-business-in-india, powder-packing-machine-price-in-india, vffs-packaging-machine-working-principle |
| 12 | automatic-pouch-packing-machine-price-in-india, how-to-choose-the-right-spice-powder-vffs-machine |
| 14 | how-to-improve-powder-filling-accuracy-in-pouch-packaging |
| 19 | ffs-packaging-machine-price-in-india |

## 3. Keyword table (Step 4d)

One main keyword per page. The check confirms: no two pages share a main keyword, no duplicate titles, H1s or meta descriptions, and every keyword is covered by its own page title or H1.

| # | Page | Main keyword | Title | H1 |
|---|---|---|---|---|
| 1 | sugar-packing-machine | sugar packing machine | Sugar Packing Machine for Granulated Sugar Pouches \| LPW | Sugar Packing Machine |
| 2 | tea-pouch-packing-machine | tea pouch packing machine | Tea Pouch Packing Machine: Fillers, Film & Formats \| LPW | Tea Pouch Packing Machine |
| 3 | snack-packing-machine-with-multihead-weigher | snack packing machine with multihead weigher | Snack Packing Machine With Multihead Weigher \| LPW | Snack Packing Machine With Multihead Weigher |
| 4 | flow-meter-filling-machine | flow meter filling machine | Flow Meter Filling Machine for Liquid Pouch Lines \| LPW | Flow Meter Filling Machine |
| 5 | servo-piston-filler | servo piston filler | Servo Piston Filler for Liquid & Paste Pouches \| LPW | Servo Piston Filler |
| 6 | viscous-liquid-packing-machine | viscous liquid packing machine | Viscous Liquid Packing Machine for Pouches \| LPW | Viscous Liquid Packing Machine |
| 7 | liquid-pouch-packing-machine | liquid pouch packing machine | Liquid Pouch Packing Machine With VFFS Filling \| LPW | Liquid Pouch Packing Machine |
| 8 | four-side-seal-pouch-machine | four side seal pouch machine | Four Side Seal Pouch Machine for Sachets \| LPW | Four Side Seal Pouch Machine |
| 9 | multilane-sachet-packing-machine | multilane sachet packing machine | Multilane Sachet Packing Machine for Small Packs \| LPW | Multilane Sachet Packing Machine |
| 10 | continuous-motion-vffs-machine | continuous motion vffs machine | Continuous Motion VFFS Machine for High-Speed Lines \| LPW | Continuous Motion VFFS Machine |
| 11 | how-to-select-packaging-film-for-vffs-machines | packaging film for vffs | How to Select Packaging Film for VFFS Machines \| LPW | How to Select Packaging Film for VFFS Machines |
| 12 | continuous-motion-vffs-vs-intermittent-motion-vffs-which-is-better | continuous vs intermittent vffs | Continuous vs Intermittent VFFS: Which Fits Your Line? \| LPW | Continuous Motion VFFS vs Intermittent Motion VFFS: Which Is Better? |
| 13 | vffs-machine-sealing-problems | vffs sealing troubleshooting | VFFS Machine Sealing Problems: Troubleshooting Table \| LPW | VFFS Machine Sealing Problems: Symptom, Cause and Fix |
| 14 | vffs-packaging-machine-manufacturer-in-kolkata | vffs machine supplier kolkata | VFFS Machine Supplier for Kolkata & West Bengal \| LPW | VFFS Packaging Machine Supplier for Kolkata & West Bengal |
| 15 | what-is-a-vffs-packing-machine | what is a vffs packing machine | What Is a VFFS Packing Machine? A Beginner's Definition \| LPW | What Is a VFFS Packing Machine? |
| 16 | spices-packing-machine-in-pune-maharashtra | spices packing machine pune | Spices Packing Machine in Pune, Maharashtra \| LPW | Spices Packing Machine in Pune, Maharashtra |
| 17 | auger-filler-vs-volumetric-cup-filler | auger filler vs cup filler | Auger vs Volumetric Cup Filler: Which Is Better? \| LPW | Auger Filler vs Volumetric Cup Filler |
| 18 | how-to-calculate-oee-for-a-packaging-line | oee for vffs packaging line | How to Calculate OEE for a VFFS Packaging Line \| LPW | How to Calculate OEE for a VFFS Packaging Line |
| 19 | multihead-weigher-vs-linear-weigher | multihead vs linear weigher | Multihead vs Linear Weigher: Which Suits Your Product? \| LPW | Multihead Weigher vs Linear Weigher |
| 20 | end-of-line-packaging-automation | end of line packaging automation | End of Line Packaging Automation: What It Includes \| LPW | End of Line Packaging Automation |
| 21 | packaging-line-automation-solutions | packaging line automation with vffs | Integrating a VFFS Machine Into a Full Packaging Line \| LPW | Packaging Line Automation Solutions: Integrating a VFFS Machine Into a Full Line |
| 22 | automatic-pouch-packing-machine | automatic pouch packing machine | Automatic Pouch Packing Machine: Types & How to Choose \| LPW | Automatic Pouch Packing Machine |
| 23 | fully-automatic-masala-packing-machine-price-in-india | masala packing machine price | Fully Automatic Masala Packing Machine Price in India \| LPW | Fully Automatic Masala Packing Machine Price in India: Sachet vs Pouch and What a Quote Includes |
| 24 | ffs-packaging-machine-price-in-india | ffs machine price india | FFS Machine Price in India: VFFS vs HFFS vs Sachet \| LPW | FFS Packaging Machine Price in India: Comparing VFFS, HFFS, Sachet and Premade Pouch Machines |
| 25 | best-packing-machine-for-food-products | best packing machine for food products | Best Packing Machine for Food Products, by Food Type \| LPW | Best Packing Machine for Food Products: A Food-Type to Machine Matrix |
| 26 | masala-packing-machine-for-export-spices | masala packing for export | Masala Packing Machine for Export Spices: Barrier Packs \| LPW | Masala Packing Machine for Export Spices: Barrier Film, Pack Integrity and Consistency |
| 27 | pouch-packaging-machines-in-pune-maharashtra | pouch packaging machines pune | Pouch Packaging Machines in Pune, Maharashtra \| LPW | Pouch Packaging Machines in Pune, Maharashtra |
| 28 | automatic-pouch-packing-machine-price-in-india | automatic pouch packing machine price | Automatic Pouch Packing Machine Price: What Drives It \| LPW | Automatic Pouch Packing Machine Price in India: Speed, Lanes, Filler and Automation |
| 29 | vffs-packaging-machine-manufacturer-for-food-and-pharma-industry | hygienic vffs design food pharma | Hygienic VFFS Design for Food and Pharma Packaging \| LPW | VFFS Packaging Machine Manufacturer for Food and Pharma: Hygiene and Compliance Design |
| 30 | vffs-packaging-machine-working-principle | vffs working principle engineering | VFFS Working Principle: Engineering Deep Dive \| LPW | VFFS Packaging Machine Working Principle: An Engineering Deep Dive |
| 31 | packaging-machine-for-grain-and-pulse-processors-in-maharashtra | grain and pulse packaging machine maharashtra | Grain & Pulse Packaging Machine for Maharashtra Mills \| LPW | Packaging Machine for Grain and Pulse Processors in Maharashtra |
| 32 | single-lane-vs-multi-lane-sachet-packaging-for-spice-powder | single vs multi-lane sachet packaging | Single vs Multi-Lane Sachet Packing for Spice Powder \| LPW | Single-Lane vs Multi-Lane Sachet Packaging for Spice Powder |
| 33 | how-to-improve-powder-filling-accuracy-in-pouch-packaging | powder filling accuracy | How to Improve Powder Filling Accuracy in Pouches \| LPW | How to Improve Powder Filling Accuracy in Pouch Packaging |
| 34 | snack-packaging-machine-manufacturer-in-rajkot | snack packaging machine supplier rajkot | Snack Packaging Machine Supplier for Rajkot & Saurashtra \| LPW | Snack Packaging Machine Supplier for Rajkot & Saurashtra |
| 35 | packaging-machine-roi-factors-for-nutrition-powder-manufacturers | packaging machine roi nutrition powder | Packaging Machine ROI for Nutrition Powder Makers \| LPW | Packaging Machine ROI and Payback for Nutrition Powder Manufacturers |
| 36 | pharmaceutical-granule-packaging-machine | pharmaceutical granule packaging machine | Pharma Granule Packaging Machine: How to Select \| LPW | Pharmaceutical Granule Packaging Machine |
| 37 | grain-and-pulse-packaging-machine-in-andhra-pradesh | grain and pulse packaging machine supplier andhra pradesh | Grain & Pulse Packing Machine Supplier, Andhra Pradesh \| LPW | Grain and Pulse Packaging Machine Supplier for Andhra Pradesh |
| 38 | vffs-packaging-machine-manufacturer-in-india | vffs packaging machine manufacturer india | VFFS Packaging Machine Manufacturer in India \| LPW | VFFS Packaging Machine Manufacturer in India |
| 39 | food-packaging-machine-manufacturer-in-india | food packaging machine manufacturer india | Food Packaging Machine Manufacturer in India \| LPW | Food Packaging Machine Manufacturer in India |
| 40 | vffs-packaging-machines | vffs packaging machines | VFFS Packaging Machines: Formats, Fillers & Speeds \| LPW | VFFS Packaging Machines |
| 41 | dry-fruit-packaging-machine-in-tamil-nadu | dry fruit packaging machine supplier tamil nadu | Dry Fruit Packaging Machine Supplier for Tamil Nadu \| LPW | Dry Fruit Packaging Machine Supplier for Tamil Nadu |
| 42 | how-much-does-a-packing-machine-cost | packing machine cost by machine type | How Much Does a Packing Machine Cost, by Type? \| LPW | How Much Does a Packing Machine Cost? How Costs Differ Across Machine Types |
| 43 | new-vs-refurbished-vffs-packaging-machine | new vs refurbished vffs machine | New or Refurbished VFFS Machine: Which to Buy? \| LPW | New vs Refurbished VFFS Packaging Machine |
| 44 | milk-powder-packaging-machine-manufacturers-in-ahmedabad | milk powder packaging machine supplier ahmedabad | Milk Powder Packaging Machine Supplier for Ahmedabad \| LPW | Milk Powder Packaging Machine Supplier for Ahmedabad & Gujarat |
| 45 | how-to-choose-the-right-vffs-packaging-machine | how to choose vffs machine | How to Choose the Right VFFS Packaging Machine \| LPW | How to Choose the Right VFFS Packaging Machine |
| 46 | pouch-packing-machine-price-for-small-food-business-in-india | pouch packing machine for small food businesses | Pouch Packing Machine for Small Food Businesses \| LPW | Pouch Packing Machine Price for Small Food Businesses and Startups in India |
| 47 | how-to-choose-the-right-spice-powder-vffs-machine | spice powder vffs machine | How to Choose a Spice Powder VFFS Machine \| LPW | How to Choose the Right Spice Powder VFFS Machine |
| 48 | dry-fruit-packaging-machine-manufacturer-in-india | dry fruit packaging machine manufacturer india | Dry Fruit Packaging Machine Manufacturer in India \| LPW | Dry Fruit Packaging Machine Manufacturer in India |
| 49 | spices-packing-machine | whole spices packing machine | Spices Packing Machine for Whole Spices and Seeds \| LPW | Spices Packing Machine for Whole Spices and Seeds |
| 50 | how-to-choose-the-best-food-packaging-machine | how to choose food packaging machine | How to Choose the Best Food Packaging Machine \| LPW | How to Choose the Best Food Packaging Machine |
| 51 | packaging-machine-manufacturer-in-mumbai-and-pune | packaging machine manufacturer mumbai and pune | Packaging Machine Manufacturer in Mumbai and Pune \| LPW | Packaging Machine Manufacturer in Mumbai and Pune |
| 52 | vffs-packaging-machine-cost-in-india | vffs machine total cost of ownership | VFFS Machine Cost in India: Running Costs & TCO \| LPW | VFFS Packaging Machine Cost in India: Total Cost of Ownership After Purchase |
| 53 | premade-pouch-vs-vffs-packaging | premade pouch vs vffs | Premade Pouch vs VFFS Packaging: Which Is Right? \| LPW | Premade Pouch vs VFFS Packaging |
| 54 | vffs-packaging-solutions-for-spice-powder-manufacturers-in-navi-mumbai | spice powder packaging navi mumbai | Spice Powder VFFS Packaging in Navi Mumbai & Thane \| LPW | VFFS Packaging Solutions for Spice Powder Manufacturers in Navi Mumbai |
| 55 | milk-powder-packaging-machine | milk powder packaging machine | Milk Powder Packaging Machine: How to Choose \| LPW | Milk Powder Packaging Machine |
| 56 | automatic-powder-packaging-machine | automatic powder packaging machine | Automatic Powder Packaging Machine Options \| LPW | Automatic Powder Packaging Machine |
| 57 | nutraceutical-powder-packaging-machine-manufacturer-in-india | nutraceutical powder packaging machine manufacturer india | Nutraceutical Powder Packaging Machines in India \| LPW | Nutraceutical Powder Packaging Machine Manufacturer in India |
| 58 | nutraceutical-powder-packaging-machine | protein and supplement powder packaging | Protein & Supplement Powder Packaging Machines \| LPW | Nutraceutical Powder Packaging Machine for Protein and Supplement Powders |
| 59 | vffs-packaging-machine-price-in-india | vffs packaging machine price india | VFFS Packaging Machine Price in India: Cost Drivers \| LPW | VFFS Packaging Machine Price in India |
| 60 | why-packaging-seals-fail-how-to-prevent-them | why packaging seals fail | Why Packaging Seals Fail and How to Prevent Them \| LPW | Why Packaging Seals Fail & How to Prevent Them |
| 61 | the-differences-between-vffs-and-hffs | vffs vs hffs | VFFS vs HFFS: Key Differences in Packaging Machines \| LPW | The Differences Between VFFS and HFFS |
| 62 | masala-packing-machines-in-india | masala packing machine india | Masala & Spice Powder Packing Machines in India \| LPW | Masala & Spice Powder Packing Machines in India |
| 63 | what-to-check-before-buying-a-vffs-packaging-machine | vffs machine acceptance checklist | VFFS Machine Trial & Acceptance Checklist Before Buying \| LPW | What to Check Before Buying a VFFS Packaging Machine: Trial and Acceptance Checklist |
| 64 | vffs-packaging-machine-manufacturer-in-maharashtra | vffs packaging machine manufacturer maharashtra | VFFS Packaging Machine Manufacturer in Maharashtra \| LPW | VFFS Packaging Machine Manufacturer in Maharashtra |
| 65 | food-packaging-machine-manufacturer-in-pune | food packaging machine manufacturer pune | Food Packaging Machine Manufacturer in Pune \| LPW | Food Packaging Machine Manufacturer in Pune |
| 66 | pet-food-packing-machine-manufacturers-in-india | pet food packing machine india | Pet Food Packing Machines in India: How to Choose \| LPW | Pet Food Packing Machine Manufacturers in India |
| 67 | how-does-a-vffs-packaging-machine-work | how does a vffs packaging machine work | How Does a VFFS Packaging Machine Work? Step by Step \| LPW | How Does a VFFS Packaging Machine Work? |
| 68 | packaging-machine-manufacturer-in-navi-mumbai | packaging machine manufacturer navi mumbai | Packaging Machine Manufacturer in Navi Mumbai \| LPW | Packaging Machine Manufacturer in Navi Mumbai |
| 69 | how-to-solve-common-static-problems-in-the-packaging-industry | static problems in packaging | How to Solve Static Problems in Packaging Lines \| LPW | How to Solve Common Static Problems in the Packaging Industry |
| 70 | vffs-machine-manufacturers-suppliers-in-pune | vffs machine manufacturers pune | VFFS Machine Manufacturers & Suppliers in Pune \| LPW | VFFS Machine Manufacturers & Suppliers in Pune |
| 71 | 3-side-vs-4-side-seal-pouches-packaging-machines-guide | 3 side vs 4 side seal pouches | 3 Side vs 4 Side Seal Pouches: Which Machine Fits? \| LPW | 3 Side vs 4 Side Seal Pouches: Packaging Machines Guide |
| 72 | how-to-improve-vffs-packing-efficiency | improve vffs packing efficiency | How to Improve VFFS Packing Efficiency \| LPW | How to Improve VFFS Packing Efficiency |
| 73 | pharmaceutical-powder-filling-machine-manufacturers-in-india | pharmaceutical powder filling machine | Pharma Powder Filling Machine Manufacturers in India \| LPW | Pharmaceutical Powder Filling Machine Manufacturers in India |
| 74 | snacks-packaging-machine-in-pune | snacks packaging machine pune | Snacks Packaging Machine In Pune \| LPW Packaging Solutions | Snacks Packaging Machine in Pune |
| 75 | flour-packing-machine-exporter-manufacturer-in-india | flour packing machine | Flour Packing Machine Manufacturer & Exporter in India \| LPW | Flour Packing Machine Exporter & Manufacturer in India |
| 76 | packaging-machine-manufacturer-and-supplier-for-startups-and-small-food-businesses-in-india | packaging machine for startups | Packaging Machines for Startups & Small Food Units \| LPW | Packaging Machine Manufacturer and Supplier for Startups and Small Food Businesses in India |
| 77 | vffs-packaging-machine-manufacturer-in-mumbai | vffs packaging machine manufacturer mumbai | VFFS Packaging Machine Manufacturer in Mumbai \| LPW | VFFS Packaging Machine Manufacturer in Mumbai |
| 78 | automatic-vs-semi-automatic-packing-machine | automatic vs semi-automatic packing machine | Automatic vs Semi-Automatic Packing Machines Compared \| LPW | Automatic vs Semi-Automatic Packing Machine |
| 79 | powder-packing-machine-price-in-india | powder packing machine price | Powder Packing Machine Price: Auger vs Cup Filler \| LPW | Powder Packing Machine Price in India: How the Filler, Dust Control and Accuracy Change It |

## 4. Questions for the client (TODO-CLIENT), grouped by page

Each question is an HTML comment in the page, invisible to visitors. When you have an answer, the text can be added where the comment sits. 82 questions on 27 pages, plus the site-wide ones below.

**Site-wide**
- Multi-Line (AMAC) pouch width: the homepage says 40–100 mm, the old llms.txt said 40–120 mm. Which is correct? (llms.txt now says 40–100 mm.)
- Logo: please supply an "LPW Packaging Solutions" logo file.
- deploy/caddy-seo.conf: /lpw200/ currently forwards to the VFFS machines overview; is there a closer current model?

**lpw200/**
- /lpw200/ was the LPW 200 product page. Is there a closer current equivalent it should point to?

**dry-fruit-packaging-machine-in-tamil-nadu**
- Are installation and commissioning in Tamil Nadu done by your engineers on site, and is travel included?
- Confirm whether you want to mention specific nut-processing clusters in Tamil Nadu (for example cashew processing) and any customers there.
- Do you have dry fruit or nut customers in Tamil Nadu that can be mentioned (with permission)?
- How are spares supplied to Tamil Nadu, typical service response time, and is remote support offered?
- How is operator training delivered for Tamil Nadu customers?
- Typical dispatch lead time and transport to Tamil Nadu? Can delivery be planned ahead of festival peaks?

**end-of-line-packaging-automation**
- Do you supply end-of-line automation (case packers, palletisers, checkweighers), or only integrate with partners' equipment?

**ffs-packaging-machine-price-in-india**
- Do you want indicative price bands per machine type on this page? If yes, please provide the ranges you are comfortable publishing.

**food-packaging-machine-manufacturer-in-pune**
- Any customers in Pune (food units) that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Pune (food units)?
- Typical dispatch lead time to Pune (food units)?
- Typical service-visit response time in Pune (food units), and is remote support offered?

**fully-automatic-masala-packing-machine-price-in-india**
- Do you want to state which items are standard in your masala machine scope (for example dust extraction or a screw elevator)?

**grain-and-pulse-packaging-machine-in-andhra-pradesh**
- Are installation and commissioning in Andhra Pradesh done by your engineers on site, and is travel included?
- Do you have grain or pulse customers in Andhra Pradesh that can be mentioned (with permission)?
- How are spares supplied to Andhra Pradesh, typical service response time, and is remote support offered?
- How is operator training delivered for Andhra Pradesh customers?
- Packs above 1,000 g (for example 5 kg or 10 kg rice bags) are outside the VS platforms' published fill range. Do you offer a solution for larger bags?
- Typical dispatch lead time and transport to Andhra Pradesh?

**how-much-does-a-packing-machine-cost**
- If you are willing to publish indicative budget bands for these machine types, please share them. Until then the page explains drivers only.

**masala-packing-machine-for-export-spices**
- Do LPW machines support specific coders or label applicators for export packs? Confirm before naming any.

**milk-powder-packaging-machine-manufacturers-in-ahmedabad**
- Are installation and commissioning in Gujarat done by your engineers on site, and is travel included?
- Do LPW machines offer nitrogen flushing for milk powder, and which contact-part material is standard?
- Do you have dairy or milk powder customers in Gujarat that can be mentioned (with permission)?
- How are spares supplied to Gujarat, typical service response time, and is remote support offered?
- How is operator training delivered for Gujarat customers?
- Typical dispatch lead time and transport to Ahmedabad?

**nutraceutical-powder-packaging-machine**
- The ISO certificate scope mentions stick pack machines. Please confirm the stick pack model name and specifications so it can be listed here.

**packaging-line-automation-solutions**
- Which of these stations does LPW supply or integrate itself (feeding, checkweighers, coders, case packing), and which come from partners?

**packaging-machine-for-grain-and-pulse-processors-in-maharashtra**
- Any customers in Maharashtra (grain and pulse units) that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Maharashtra (grain and pulse units)?
- Typical dispatch lead time to Maharashtra (grain and pulse units)?
- Typical service-visit response time in Maharashtra (grain and pulse units), and is remote support offered?

**packaging-machine-manufacturer-in-mumbai-and-pune**
- Any customers in Mumbai and Pune that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Mumbai and Pune?
- Typical dispatch lead time to Mumbai and Pune?
- Typical service-visit response time in Mumbai and Pune, and is remote support offered?

**packaging-machine-manufacturer-in-navi-mumbai**
- Any customers in Navi Mumbai that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Navi Mumbai?
- Typical dispatch lead time to Navi Mumbai?
- Typical service-visit response time in Navi Mumbai, and is remote support offered?

**packaging-machine-roi-factors-for-nutrition-powder-manufacturers**
- If you have an anonymised real example from a nutrition powder customer (with permission), please share the figures so the example can show numbers.

**pouch-packing-machine-price-for-small-food-business-in-india**
- Please confirm the footprint, height, power and compressed-air requirement of the VS-30 with typical fillers so small buyers can check their site.

**snack-packaging-machine-manufacturer-in-rajkot**
- Do you have snack customers in Rajkot or Gujarat that can be mentioned (with permission)?
- How are spares supplied to Gujarat, typical service response time, and is remote support offered?
- How is operator training delivered for Gujarat customers?
- Is installation and commissioning in Gujarat done by your engineers on site, and is travel included?
- Typical dispatch lead time and transport to Rajkot / Saurashtra?

**snacks-packaging-machine-in-pune**
- Any customers in Pune (snack units) that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Pune (snack units)?
- Typical dispatch lead time to Pune (snack units)?
- Typical service-visit response time in Pune (snack units), and is remote support offered?

**vffs-machine-manufacturers-suppliers-in-pune**
- Any customers in Pune that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Pune?
- Typical dispatch lead time to Pune?
- Typical service-visit response time in Pune, and is remote support offered?

**vffs-packaging-machine-cost-in-india**
- Can you share typical power (kW) and compressed-air consumption for VS-30, VS-50, VS-90 and VS-CONTI-200 so this table can show real figures?
- Confirm spares availability, typical response time for service visits and whether remote support is offered, so these can be stated on the page.

**vffs-packaging-machine-manufacturer-for-food-and-pharma-industry**
- Please confirm the material grade used for product contact parts (for example SS 304 or SS 316) and surface finishes available, before this page names them.
- Which documents do you supply as standard (material certificates, IQ/OQ support, FAT/SAT reports)? Do you hold any other certifications relevant to food or pharma?

**vffs-packaging-machine-manufacturer-in-kolkata**
- Do you have customers in Kolkata or West Bengal that can be mentioned (with permission)?
- Do your engineers travel to West Bengal for installation and commissioning, and is travel included in the price?
- How are spares supplied to West Bengal, and what is the expected response time for a service visit? Is remote support available?
- How is operator training delivered for out-of-state customers (on site, at your works, or online)?
- Rice packs of 5 kg and above are outside the 1,000 g fill range of the VS platforms. Do you supply a solution for larger rice bags?
- Typical dispatch lead time and transport arrangement to Kolkata / West Bengal?

**vffs-packaging-machine-manufacturer-in-maharashtra**
- Any customers in Maharashtra that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Maharashtra?
- Typical dispatch lead time to Maharashtra?
- Typical service-visit response time in Maharashtra, and is remote support offered?

**vffs-packaging-machine-manufacturer-in-mumbai**
- Any customers in Mumbai that can be mentioned (with permission)?
- How are spares stocked or supplied for customers in Mumbai?
- Typical dispatch lead time to Mumbai?
- Typical service-visit response time in Mumbai, and is remote support offered?

**vffs-packaging-solutions-for-spice-powder-manufacturers-in-navi-mumbai**
- Are spares stocked locally, and what is the typical response time for service visits in this area? Is remote support available?
- Dispatch lead time to Navi Mumbai / Thane units?
- Do you have spice customers in Navi Mumbai or Thane that can be mentioned (with permission)?
- How long is operator training and where is it held?
- Is installation and commissioning done on site by your engineers, and is it included in the price?

**what-to-check-before-buying-a-vffs-packaging-machine**
- Do you offer product trials before order? If yes, how should customers send product and film, and is there a charge?
- Please confirm standard warranty period, spares kit contents and training duration so they can be stated here.


## 5. Live checks (about 2 minutes after the push, 11 Dec 2026)

| URL | Result |
|---|---|
| https://lpwtpl.com/ | 200. New title "VFFS Packaging Solutions for Food, Spice & Pharma \| LPW Packaging Solutions"; WhatsApp button, tel link, click tracking and the "Packaging guides" section present. |
| https://lpwtpl.com/pseo-pages/ | 200. Hub live, "VFFS & Packaging Machine Guides \| LPW Packaging Solutions", all 79 guides listed, one footer. |
| https://lpwtpl.com/pseo-pages/vffs-packaging-machine-manufacturer-in-kolkata.html | 200. Title "VFFS Machine Supplier for Kolkata & West Bengal \| LPW", new H1, WhatsApp button. The 6 TODO-CLIENT notes are HTML comments only, with 0 visible. |
| https://lpwtpl.com/pseo-pages/vffs-packaging-machine-buying-guide.html | 200 forwarding page. `noindex, follow`, canonical and 0-second refresh to how-to-choose-the-right-vffs-packaging-machine.html. **Not a 301 yet:** that needs the server config (section 6). |
| https://lpwtpl.com/pseo-sitemap.xml | 200, 80 URLs (hub first, then the 79 guides), UTC Z lastmod. |

The site was not broken, so no rollback was needed. To roll back anyway: `git push --force origin pre-seo-fix-2026-12:main`. A force-push needs your OK. Alternatively revert the step commits in reverse order. Later steps build on earlier ones, so reverting a single middle step will usually conflict.

**Not verified:** whether the GitHub Actions pipeline run after the push succeeded. The repo is private and the `gh` CLI isn't installed here. No bot commit appeared, which is expected because the pipeline found nothing to change. Please glance at the Actions tab once: the workflow is now called **"PSEO publish pipeline"**.

## 6. Steps needed outside the repo

**Server (Caddy). Whoever manages the server must do this:**
1. Enable `deploy/caddy-seo.conf` (instructions at the top of the file), then `caddy validate` and reload. Until then:
   - The 16 merged guides and `/r-d/`, `/product-v1/`, `/lpw200/`, `/news/` forward with meta refresh, not 301.
   - `/category/*`, the 410 rules and the extensionless `/pseo-pages/<name>` → `.html` redirect are not active.
   - `/scripts/`, `/partials/`, `/deploy/`, `/.github/` and this report stay publicly readable.
2. Keep the existing www → apex and http → https redirects.
3. I did not move `scripts/` and `partials/` out of the served root. The site is served from the repo root and the deploy service reads `partials/` from there, so moving them would break page stamping. The 404 rules in the Caddy file cover this instead.

**Google Analytics 4:**
- Mark `generate_lead` as a key event (conversion).
- Optionally register custom dimensions `form_id`, `page_path` and `link_url` (event scope) for `generate_lead`, `whatsapp_click` and `phone_click`.
- Check DebugView once: submit the form, tap WhatsApp, tap the phone link.

**Google Search Console:**
- Resubmit `https://lpwtpl.com/pseo-sitemap.xml` and `https://lpwtpl.com/sitemap.xml`.
- Request indexing for `/`, `/pseo-pages/` and the 5 regional pages.
- Use URL Inspection on 2–3 merged URLs after the Caddy 301s are live.
- Watch Pages → "Excluded by noindex" (16 forwarding pages, expected) and "Not found (404)" for old WordPress URLs.

**pSEO tool (fropel). Important:**
- **Do not let it re-publish or regenerate the 16 merged slugs.** If it re-adds them to `index.json`, they return to the sitemap and hub as duplicates.
- **Do not let it overwrite the 79 rewritten guides.** Regenerating a page would undo its new title, meta, H1 casing, regional content and CTA cleanup.
- Disable "related pages" output in the tool if possible. The repo script now manages the Related Guides block.
- New pages it publishes are handled automatically by the pipeline:
  - GA tag and dates;
  - Related Guides, changing the new page plus at most 3 existing pages;
  - hub, sitemap and llms.txt.
  - New pages still need a unique title and meta written for them.

**Brand assets:**
- The header/footer logo image (`assets/leapworth-logo-320.jpg`) and the social profiles still show **Leapworth Technologies**. Please supply an "LPW Packaging Solutions" logo (SVG or PNG, ~320×64) and decide whether to rename the social profiles.
- The ISO certificate is issued to Leapworth Technologies Pvt. Ltd. That is correct, since LPW is a brand of that company.
- The footer email is `Uddhav@lpwtpl.com`. Check it's the address you want on every page.

## 7. What couldn't be done, and why

- **Python wasn't available.** All analysis and checks ran with Perl and Node (Node v24 via VS Code's Electron runtime). The check scripts live in the session scratchpad, not in the repo.
- **True 301 redirects and 410/404 status codes** need server access, which we don't have. The repo has static forwarding pages and a ready-to-use Caddy config (section 6).
- **Moving `scripts/` and `partials/` out of the served root:** not safe, as explained in section 6.
- **Client facts:** lead times, prices, service response times, customer names, warranty, contact-part materials and machine utilities were not invented. They are TODO-CLIENT comments (section 4), and the text around them is written so it reads correctly without them.
- **The 4c pages** (food-Pune, VFFS-Mumbai, Mumbai & Pune, snacks-Pune, masala-India) kept their H1, title wording and opening paragraph.
  - They got the brand suffix, CTAs, links and the service section.
  - Because Step 6 applies to all pages, they also got new meta descriptions, a trimmed conclusion and limited keyword repetition. Snacks-Pune also lost its "Discuss your snack packaging requirements" CTA section.
  - Their H1s still say "Manufacturer", as allowed for Maharashtra.
- **Maharashtra pages still share a few generator-written lines** (e.g. the FAQ "How does a VFFS packaging machine work?" on 5 pages). Rewriting them would have meant rewriting the 4c pages. Similarity is still far below target.
- **Homepage title is 75 characters.** It's the exact title you specified, so it is exempt from the 60-character rule.
- **Removed homepage image:** the CTA band's background image pointed to a file that doesn't exist (`assets/cta-industrial-bg.jpg`, 404 live). I removed the broken `<img>`. Add a real image there if you want one.
- **Live 301 check for the buying guide:** it returns 200 with a meta refresh, not a 301, until the Caddy config is enabled.
