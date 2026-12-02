# weddingcakes.ae: site identity and indexing

## International customers and languages — December 2026

The business serves weddings and celebrations in the UAE and accepts enquiries from customers worldwide. UAE delivery coverage, AED prices and the +971 contact remain factual. Language URLs use generic `en`, `ar`, `ru`, and `de` hreflang values plus English `x-default`, so these pages are not limited to visitors in one country. No IP-based language redirect or country restriction is added. The `.ae` domain remains a UAE destination signal, not an access restriction.

English is at `/`; Arabic, Russian and German are at `/ar/`, `/ru/` and `/de/`. Each public page renders translated content and metadata in its initial HTML, its own canonical, reciprocal language alternates and localized schema. Arabic uses RTL layout. The language selector preserves the current path, query, fragment and shared cart. Dynamic labels use saved, same-origin dictionaries; customer text and form values are never sent to a translation service. Translations are machine-assisted and should receive native-speaker editorial review.

Submit `/sitemap.xml`, `/sitemap-ar.xml`, `/sitemap-ru.xml`, and `/sitemap-de.xml` in the existing Search Console property. Each contains the 204 public canonical pages for its language. Robots.txt is deliberately removed: a genuine HTTP 404 means no robots crawl restrictions. Public pages retain `index, follow`; private checkout/cart/search pages retain `noindex`. Access control and private-file protection remain independent of robots.txt.

`/llms.txt` provides factual business, delivery, policy, catalog and language links for AI tools. It is informational; neither llms.txt nor a JavaScript allow script forces Google indexing or ranking. No number-one ranking is promised. Check country-filtered Search Console performance over time for searches about Dubai/UAE weddings; country targeting is not a Cloudflare or Vercel SEO switch.

Validation commands: `npm test` and `npx playwright test tests/localization.spec.js`. Coverage includes reciprocal canonicals/hreflang across all 816 public language URLs, Arabic direction, metadata uniqueness/length, form-value preservation, escaped translations, mobile navigation/cart, and no-JavaScript language links. The main suite also checks request validation, private-file exclusion and the independent Vercel bundle. No dependency or credential is added; these checks are not a comprehensive security audit.

Pre-deployment results: all 61 Node tests pass, including the independent 27.5 MiB Vercel bundle. All four new language browser tests pass. The broader existing browser suite passes 69 of 79 tests; its 10 failures reproduce on the unchanged `b218b1b` commit in a separate worktree (image expectations, old product/variant fixtures and interaction expectations). They remain outside this SEO/localization change. The production-dependency audit reports zero known vulnerabilities; no runtime dependency was added. All 2,537 extracted strings have saved translations in each language, with no missing entries or translated metadata above 60-character titles / 160-character descriptions. Numeric review identified and corrected a design-reference code and tier-label error; reference IDs, ISO amounts and dynamic placeholders now have regression checks. Native-speaker editorial review remains advisable.

## Site configuration

- Preferred origin: `https://www.weddingcakes.ae`.
- Non-www requests receive a permanent 308 redirect to the preferred origin, preserving the path and query. The redirect is included in both the Node server and Vercel's CDN routing, ahead of static file handling.
- Vercel supplies HTTP-to-HTTPS redirects. Both domain names must remain attached to the correct Vercel project, with working DNS and TLS certificates. The live redirect chains and certificates passed the September 15, 2026 checks.
- Localhost and preview domains are not redirected. Redirect destinations use the configured owned domain, not forwarded request headers. `PUBLIC_SITE_URL`, if configured, must match the chosen preferred origin at build time and runtime.
- Canonical links and sitemaps use the preferred origin. Public pages allow indexing; cart, checkout, search and wishlist retain page-level noindex. Robots.txt is intentionally absent (HTTP 404), with no Disallow directives.
- Browser icons now include SVG, ICO (16/32/48), PNG (48/192/512), and an Apple touch icon (180). The page head references the browser and Apple icons with an updated cache version.
- `assets/brand/site-logo.svg` and `.png` export the existing Maison Zavi wordmark. All public pages supply Organization and WebSite structured data, UAE service coverage and an appropriate page type. The homepage supplies the social logo image. Priced cakes use Product/Offer markup; quote-only designs use Service markup. Collections, breadcrumbs and the visible FAQ have matching schema. The header and footer retain their existing typography.

Run `npm.cmd run build:identity` after editing the SVG artwork. The Vercel build also regenerates the raster assets. The optional `python scripts/build-brand-logo.py` command regenerates the outlined wordmark using locally installed fontTools and the repository's existing fonts; deployment does not require Python.

## Search Console setup still requiring account access

1. Add or inspect the **Domain property** `weddingcakes.ae`. Verify ownership using the exact DNS TXT record Google supplies. This single property covers HTTP, HTTPS, www and non-www.
2. If separate reporting is wanted, add these four **URL-prefix properties** as well:
   - `http://weddingcakes.ae/`
   - `https://weddingcakes.ae/`
   - `http://www.weddingcakes.ae/`
   - `https://www.weddingcakes.ae/`
3. Keep the existing Google verification meta tag. Its presence in source is not proof of verified ownership, and it does not replace DNS verification for the Domain property. Use Google's offered verification method for each additional URL-prefix property.
4. Submit `https://www.weddingcakes.ae/sitemap.xml` to the Domain property and/or the preferred HTTPS www URL-prefix property.
5. Inspect the preferred homepage and a representative cake URL. Check the live test, Google's selected canonical, crawl permissions and the exact Page indexing exclusion reason. Request indexing for the preferred URLs when the live test passes.
6. Redirected HTTP/non-www URLs normally appear as **Page with redirect**. They should consolidate into the preferred HTTPS www URLs; they are not intended to be indexed separately.

Creating properties does not itself fix crawling or guarantee indexing. Actual Search Console exclusion reasons, property verification and Google's selected canonical remain unverified until the Google account is connected.

## Live verification — September 15, 2026

- All four HTTP/HTTPS and www/non-www variants resolve to the preferred HTTPS www URL; nested paths and query strings are preserved.
- Both hostnames have valid HTTPS certificates. The Google HTML verification tag is present.
- All 204 unique sitemap URLs return HTTP 200, allow indexing and have matching canonical URLs. Following 52 collection/pagination pages confirms that every sitemap URL can be reached through links from the homepage.
- Robots.txt and the sitemap are public. Representative requests with a Googlebot user agent return HTTP 200 and no `X-Robots-Tag: noindex`; these synthetic requests do not prove access from Google's actual crawler infrastructure.
- Published icon/PNG assets and mobile checkout CSS match the committed files. The SVG favicon differs only in its line ending. Cart and checkout render correctly at 320, 390 and 430 pixels, with 12px field text under 13px labels and 16px radio controls. Pickup and delivery fees update correctly, with no JavaScript errors in the checked flows; no order was submitted.
- Probes for server source, environment files, Git configuration, internal image metadata and private orders return HTTP 404. This limited public-file check is not a complete security audit.
- A Windows DNS TXT lookup returned no Google verification record. Domain-property DNS verification therefore needs checking in Search Console; the existing HTML tag can support URL-prefix verification. The initial Node DNS resolver failed, so its result was not used to determine record presence.
- GSC Wizard installation/authorization, actual indexed-page inspection, sitemap submission and manual indexing requests remain pending. No indexing request has been submitted by this task.

Detailed local results and screenshots are stored under `artifacts/live-verification.json` and `artifacts/live-compact-*.png` (not committed).

## Deployment checks

After deployment, check all four origins, including a nested cake URL and a query string. Each should end at the corresponding HTTPS www URL without loops. Check that `/favicon.ico`, `/favicon-48.png`, `/favicon.svg`, `/apple-touch-icon.png`, `/assets/brand/site-logo.png`, `/llms.txt` and all four sitemaps return 200. `/robots.txt` must return 404. Confirm that no hosting-level `X-Robots-Tag: noindex` or authentication wall blocks production public pages.

Local automated checks cover asset dimensions, icon links, structured-data escaping, redirect destination restrictions, private-file exclusions, canonical/sitemap consistency and the deployment bundle. They do not audit Google account access, DNS, hosting controls or the live site. No new dependencies or credentials are added.

The existing README records that Runethia is personal-use-only unless commercial permission has been obtained. This also applies to the exported logo. Confirm the existing commercial licence before publishing these assets, or supply commercially licensed replacement artwork.

## Product URL consistency - November 8, 2026

The live audit checked all 204 sitemap URLs, including 185 cake pages. Every sitemap URL returned HTTP 200, declared its own HTTPS www canonical in the original HTML, and allowed indexing. Robots.txt advertises the same sitemap. A representative product and the sitemap also responded successfully to a Googlebot user-agent request; that does not verify access from Google's actual crawler infrastructure.

Collection cards unnecessarily linked to `?variant=...` even for the default selection. Those parameter URLs correctly canonicalize to the clean cake URL, but are intentionally absent from the sitemap. Cards now link directly to the clean URL when the selection is the product page's default. A non-default option selected by a filter retains its variant parameter, and Add to quote retains the selected variant ID. Existing URLs, sitemap entries, canonical tags, prices and visuals are unchanged.

The full test suite passes (58 tests), including coverage of links to all 185 canonical cake URLs, non-default variant navigation, metadata, the deployment bundle, private-file exclusions and request validation. No dependency was added. These checks do not establish Google's indexing decisions or amount to a complete security audit.

If URL Inspection still reports no referring sitemap or no canonical, inspect the exact clean `https://www.weddingcakes.ae/cakes/...` URL and check the Page indexing reason, Last crawl, User-declared canonical, Google-selected canonical and Sitemaps fields. Compare the indexed report with Test live URL. An absent canonical in an uncrawled/indexed report is not evidence that the current HTML lacks one. Check that `https://www.weddingcakes.ae/sitemap.xml` has a successful last read in the Domain property or HTTPS www URL-prefix property. Account access is still needed to verify or correct submission and request indexing; this code change does not submit URLs to Google or guarantee indexing.

The read-only crawl report is stored locally at `../Projects/weddingcakes-seo-audit/audit.json`. Its variant-traversal list excludes parameter pages and must not be interpreted as an orphan-page count. HTTP-origin probes failed in the local curl/Schannel connection; HTTPS canonical and non-www redirect probes succeeded.
