# 09 · Explore page on Wix data, with browsing and filter tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "@prompts/prompt-assets/Explore.png @prompts/prompt-assets/ExploreMobile.png Build the explore page from the attached design using real Wix data from the storefront part of the Wix headless kit skill. Include category list with counts, price and color filters, search and product grid, and keep the chosen filters in the page address so a filtered can view can be shared. Track browsing and filtering with the posthog instrument product analysis skill."

## Goal

At `/explore` a shopper browses the store's desks, narrows them by space, price, tabletop color and search, picks the width the bag button adds, shares the address to show the same view, and PostHog records how they browse.

## Out of scope

Product, cart and customize pages (their links still go to `/`), sorting (not in the design), ratings and reviews, the newsletter storing anything, changing Wix content, releasing.

## Decisions

- Footer (answer): the design's dark footer with the large wordmark replaces the shared `SiteFooter`, so `/` changes too.
- Width (answer): every desk has all 3 widths, so the picker sets what the bag button adds. Default 120, kept in the address.
- Category counts (answer): they follow search, price and color. "All desks" and each space say how many you'd see by picking it.
- Ratings, stars and "Sample" tags in the design are left out (AGENTS.md).
- Cards follow the design: no ribbons and no dimension line.
- With a color chosen, a card shows that color's photo and the bag button adds that finish, so the picture, the filter and the cart agree. With several colors chosen, the first one the desk has wins. Without a choice: first finish. If Wix's search doesn't return the photo per finish (step 2 checks), stop and ask.
- Tabletop colors group the Wix finish pairs by their first word ("Oak / Ink" is Oak). Swatch color comes from the Wix choice. Order: Oak, Walnut, Chalk, Graphite, then any new one.
- Several colors can be chosen (either one matches). Color and space and price and search combine (all must match).
- One space at a time. The space changes in place; header links load `/explore?space=…`.
- Address: `/explore?space=study&q=atlas&min=100&max=250&finish=oak,walnut&width=140`. Defaults are left out. Unknown or broken values are ignored. It is replaced, not pushed, so Back leaves the page (as the kit does).
- Readable names replace the kit's own address format (category and choice IDs), so the store runs with `syncUrl: false`.
- Search runs on Enter or the Search button, not while typing. It matches desk names, as the kit does.
- Links that now have a target: header Study/Gaming/Office/Kids, header search, home "View all", home category cards, footer Shop links. "Customize" stays `/`.
- Footer © year is the current year (the design says 2026; it is 2027 now).
- Footer follows the design's links: Shop gains Customize; "Size guide" and "Hear about new desks." go. The "newsletter isn't open yet" notice stays.
- `/explore` can be indexed, like `/`.

## Context

- Designs: `prompts/prompt-assets/Explore.png` (2880px = 1440 at 2×), `ExploreMobile.png` (780px = 390 at 2×).
- Skill `wix-headless-kit`; shipped code in `src/wix/storefront/` (`shop-store.ts`, `catalog.ts`, `catalog-core.ts`), `src/hooks/storefront/useShop.ts`.
- Docs: [Count Products](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/count-products.md) accepts `filter` and `search`; [Search Products](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/search-products.md).
- PostHog: `posthog:instrument-product-analytics` and its `COMMANDMENTS.md`. SDK already set up in `src/scripts/analytics.ts`.
- Plans 07 (data map), 08 (cart notice, click events).
- Read the Astro docs for the installed major before writing the island.

## Design

Canvas 1440 and 390. Values read from the images are estimates.

**Desktop header:** as today's `SiteHeader`, but 84px tall on this page, with search pill, account, bag.

**Sidebar** (x 0–300, 1px `border` line on the right, content 40–275):
- "Desks" heading (`text-h3`).
- Rows "All desks, Study, Gaming, Office, Kids", 35px pitch, bold body, count right-aligned in bold small `muted`. Chosen row: `primary` text and a 2px `primary` bar on the left.
- "Filter" heading (`text-h3`).
- "Price" (bold body); lowest and highest in small `muted`; a 2px `ink` track with two 16px `primary` thumbs.
- "Tabletop finish"; round 30px swatches, 12px apart, thin border. Chosen (not drawn): the existing swatch ring.
- "Width"; pill with border holding 100 / 120 cm / 140, chosen segment `ink` with white text, about 42px tall.

**Main** (x 340–1400):
- "12 desks" (`text-promo`, singular "1 desk") on the left; search field on the right, 440×52, pill, `border`, search icon, placeholder "Search desks", primary "Search" button (44px) inside its right end.
- Grid: 3 columns, 24px column gap, 32px row gap. Card: square photo, radius `xl`; 44px round primary bag button 12px from the bottom right; name in bold body 8px below; price at 28px bold. A sale shows the struck old price (small, `muted`) before the new price in `error`.
- About 100px of space before the footer.

**Footer** (full width, `ink` background, no radius): columns Shop, Support, Company, and "Join our newsletter" (transparent pill input with `on-ink-line` border, primary "Join"); headings white bold, links `on-ink-muted`. Below, "Deskora" in `cream` at about 215px, left-aligned, then "© year Deskora" in small `on-ink-muted`.

**Phone (390):** header with wordmark, search, bag, menu. "12 desks" (about 32px). Full-width search with the button inside. A sideways-scrolling row of 44px pills: "Filters" (primary) then Study, Gaming, Office, Kids (`ink` outline; chosen one filled `ink`), scrollbar hidden. 2-column grid, 12px gap. Footer: two columns, Company below Shop, newsletter full width, wordmark fills the width.

**Not in the design, chosen here:**
- The "Filters" pill opens a bottom sheet (a `<dialog>`) with price, color, width, "Clear all" and "Show N desks". Pressing the chosen space pill again returns to all desks.
- No matches: "No desks match these filters." with "Clear filters".
- Wix read fails: "Desks aren't loading. Try again in a moment." with "Try again". A count that fails is left blank.
- While a shopper's change loads, the grid dims.
- "Load more" under the grid if there are more than 24.
- Between 640 and 1023px: phone controls with a 3-column grid. From 1024px: sidebar and 3 columns.

**New tokens:** `--text-price` (1.75rem), `--text-wordmark` (scales with the screen, up to about 13.5rem). Everything else uses existing tokens.

## Approach

**Data flow.** `explore.astro` reads the address, then on the server: `fetchCategories()`; unfiltered `fetchFacetData()` (price bounds, finishes); `searchCatalog()` with the filters; counts for the other spaces. About 11 Wix calls, in parallel where possible (limit 20). So a shared link renders filtered, with no flash. The React island `ExploreShop` takes this as props and continues with `useShop`. Page sends `private, no-store`.

**Kit changes, additive only:**
- `shop-store.ts`: options `initialFilters`, `initialSelected`, `initialTotal`; action `setSelected(choices)` so one color (several choice IDs) runs one query.
- `catalog.ts`: pass `search` to `countProducts` (today the count ignores it); add `countCatalog(options)` for the space counts.
- `catalog-core.ts`, `types.ts`: ask for choice media in list reads and put `finishPhotos: { name, imageUrl }[]` on `ProductSummary`. `mock.ts` gets the field.

**Our code:** `src/wix/storefront/explore.ts` (address ↔ selection, finish grouping, server load). React twins for the card and filter controls, shown on `/design-system`. The cart and click code in `src/scripts/home.ts` moves to `src/scripts/shop.ts`, used by both pages; the bag button carries its width and finish.

**Events** (typed in `analytics.ts`; no typed text, ever):

| Event | When | Properties |
|---|---|---|
| `product_list_viewed` | `/explore` loads | `list` (`explore`), `results`, `space`, `filtered` (arrived with filters) |
| `products_filtered` | A space, price, color or width change, or Clear, once results arrive | `filter` (`space`/`price`/`finish`/`width`/`clear`), `space`, `finishes`, `min_price`, `max_price`, `width`, `results` |
| `products_searched` | A search returns | `results`; not the words or their length |
| `product_clicked`, `product_added_to_cart` | Existing | `list: "explore"` |

**Privacy of `?q=`:** event addresses already lose their query string. Session replay records the address separately: step 5 reads the installed `posthog-js` source and masks it there too, and checks that an address change sends no extra `$pageview`. If it can't be masked, stop and ask (the likely choice is keeping search out of the address).

No server-side events: this page adds no server action. No new dependency or secret.

## Steps

- [x] 1. Branch `plan-09-explore`; `explore.ts` address parsing and finish grouping (check: a throwaway script round-trips the example address and drops broken values).
- [x] 2. Kit changes (check: `npm run check`; a temporary route shows each desk's 2 finish photos, and a search count that matches its list).
- [x] 3. `/explore` with sidebar, search, grid, states, phone layout and sheet (check: counts 12/5/3/4/3 with no filters; each filter and a shared address show the right desks).
- [x] 4. Bag button with width and finish; links point to `/explore`; dark footer (check: a cart line read back with the chosen finish and width; `/` still works).
- [x] 5. Events and replay masking (check: each event seen in PostHog; searched text appears in no event or replay).
- [x] 6. Compare with the design at 1440 and 390, check crops at 1024, force empty and error states (check: screenshots; `npm run check`, `npm run build`).

## Files

- Create: `src/pages/explore.astro`, `src/components/shop/ExploreShop.tsx`, `src/wix/storefront/explore.ts`, `src/scripts/shop.ts`
- Change: `src/wix/storefront/{shop-store,catalog,catalog-core,types}.ts`, `src/components/ui/{SiteFooter,SiteHeader,CategoryCard,SectionHeader}.astro`, `src/components/ui/react/primitives.tsx`, `src/pages/{index,design-system}.astro`, `src/scripts/{home,analytics}.ts`, `src/data/{nav,mock}.ts`, `src/styles/{global,site}.css`

## Acceptance criteria

- WHEN `/explore` loads THE SITE SHALL show desks, prices, photos and counts read from Wix.
- WHEN a filter or search changes THE SITE SHALL update the grid, the heading, the counts and the address.
- WHEN a shared address is opened THE SITE SHALL render that view from the first paint, with the controls set to match.
- WHEN a color is chosen THE SITE SHALL show only desks offering that tabletop, in that color.
- WHEN the bag button is pressed THE SITE SHALL add the shown finish at the chosen width.
- WHEN Wix reads fail or nothing matches THE SITE SHALL say so and offer a way out.
- WHEN analytics is blocked THE SITE SHALL work the same.

## Verification

`npm run check`, `npm run build`; screenshots at 1440, 1024, 390 beside the designs with differences listed and estimated values named; a shared address opened fresh; cart line read back from Wix, then emptied; PostHog query showing the events and their properties, and no search text.

## Risks and open questions

- Untested: whether product search returns each finish's photo, and how replay masks the address.
- Counts cost up to 6 Wix reads per filter change in the browser.
- The kit changes would be lost if the kit's files were ever copied in again.
- Testing sends a few real events to PostHog project 851837 and uses a test cart. No credits spent, no store content changed.

## Result

Shipped on branch `plan-09-explore`, not released: `/explore` reads desks, prices, photos, spaces and counts from Wix; space, price, tabletop color, search and width filters live in the address; the phone has a filter sheet; the dark footer is on `/` and `/explore`; header and home links point to `/explore`.

Checked: build with 0 errors; 1440, 1024, 700 and 390 with no sideways scroll; counts 12/5/3/4/3; each filter, a shared address, empty and error states and Retry; a cart line read back (Walnut / Ink, 100 cm), then removed; all new events decoded from what the browser sent to PostHog; the searched words in no event or replay payload.

Differed from the plan:
- The kit's shop store reported `loading: false` while a changed query ran, so filter events, dimming and the heading broke. Fixed with a `busy` flag in `shop-store.ts`.
- Desks are listed A to Z, as the design does (`initialSort` added to the store).
- Search text could also leave through the island's `props` attribute (autocapture and replay) and through links: both are masked in `analytics.ts`.
- Extra files: `explore-url.ts`, `price.ts` (shared with home), `ui/react/shop.tsx`.
- A wedged `npm run dev` from earlier the same day held port 4321 and was stopped.

Estimated from the images: sidebar and card spacing, type sizes, the footer wordmark size.
Left different: no ratings; the header is the existing one; the © year is 2027.
Not tested: "Load more" (12 desks fit one page), Firefox and Safari range sliders, a released build, the PostHog dashboard itself.

Lessons:
- `mask_personal_data_properties` and URL scrubbing don't cover replay addresses or element attributes: decode the sent payloads (replay compresses twice) to prove privacy.
- An Astro island's props are readable in the page and captured by analytics.

One prompt that would have done it: "Build /explore from these designs on the kit's shop store, no ratings, dark footer everywhere, width picker sets add-to-cart, counts follow filters, readable shareable address, and prove search text never reaches PostHog."
