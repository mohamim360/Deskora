# 10 · Product page on Wix data, with view and add-to-cart tracking

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the product page from the attached design using real Wix data from the storefront part of the wix headless kit skill. Include the photo gallery, color and size pickers, add to cart, the detail sections and the recommendations. Show the 3D button and the 3D View thumbnail but keep them disabled for now. Track product views and adds to cart with the PostHog instrument product analytics skill." (with `prompts/prompt-assets/Product.png` and `ProductMobile.png`)

## Goal

At `/products/<slug>` a shopper sees a desk from the store, looks at its finish photos, picks finish and width, adds that variant to the cart, reads its details and moves on to another desk. PostHog records the view and the add.

## Out of scope

The 3D view and customizer (buttons shown, disabled), saved designs, design codes, reviews, ratings, wishlist, quantity picker (not in the design; the cart has one later), the cart page, new photos, changing Wix content, releasing.

## Decisions

- Gallery (answer): the desk's 2 finish photos, then a disabled "3D view" thumbnail. The design's 6 angles don't exist.
- Info cards (answer): only true claims.
  - "Choose your width" / "Desktops of 100, 120 or 140 cm." (ruler icon)
  - "Two finishes" / "Pick the one that suits your room." (palette icon; the title follows the desk's count)
  - "Secure checkout" / "Payment is handled by Wix." (bag icon)
- Related (answer): 4 desks, the same space first (A to Z), topped up from Popular, never the current one.
- SEO (answer): title, description, canonical and Open Graph tags built from the product. No new dependency.
- Reviews section, stars, "Sample" tags and the heart button are left out (AGENTS.md). "Add to cart" takes the full row.
- Start selection: first finish and 120 cm, as the design draws it (the kit starts empty; we select on load). A link with `?finish=` and `?width=` overrides it; unknown values are ignored. The address isn't rewritten as the shopper picks.
- Picking a finish shows its photo. Picking a photo (thumbnail or arrows) also picks its finish, so the picture and the cart agree.
- "3D view", the thumbnail and "Customize colors in 3D" are real disabled buttons. The width note reads "The 3D view will show the 120 cm desk." so it promises nothing that works today.
- "Which width fits?" is static copy from the design; its line reads "3D view at 120 cm".
- Sale badge: "N% off", computed from price and compare-at.
- Eyebrow above the name: "<Space> desk", from the product's main category, else its first space in the order Study, Gaming, Office, Kids.
- Text: description paragraph 1 in the buy column, the rest under "About this desk"; Features as the bulleted list (ruler icons); Materials and Care in "Product details" with Finishes and Widths from the options. A missing part is left out, and so is an empty section.
- "Design code" field isn't shown: there are no saved designs yet.
- Breadcrumb isn't drawn in the design: left out visually.
- Links that now have a target: home hero and cards, explore cards, and related cards go to `/products/<slug>`. Explore cards add `?finish=` and `?width=` so the chosen view carries over. "Customize" stays `/`.
- "View all" goes to `/explore?space=<space>`.

## Context

- Designs: `Product.png` (2880px = 1440 at 2×), `ProductMobile.png` (780px = 390 at 2×).
- Skill `wix-headless-kit`, storefront `INSTRUCTIONS.md`: `fetchProductBySlug`, `createProductDetailStore`, `useProductDetail`, `errors.ts`.
- PostHog skill `posthog:instrument-product-analytics` and `COMMANDMENTS.md`. SDK already set up.
- Plans 07 (data), 08 (cart notice, click events), 09 (`DeskCard`, `shop.ts`, island props masking).
- Read the Astro docs for the installed major before writing the page.

## Design

Values read from the images are estimates. Page background white, side margins 40 (phone 16), existing header and dark footer.

**Top, desktop:** three columns.
- Thumbnails: 96px squares, radius `lg`, 10px apart; selected has a 2px `primary` border.
- Main photo: square, about 776px, radius `2xl`; round 44px `surface` arrows at mid-height, 16px in; "3D view" outline pill with box icon, 52px, centered 20px above the bottom.
- Buy column (440px): eyebrow (`small`, `muted`); name (`text-h1`); price (about 32px, bold), struck old price, sale badge; description (`text-lead`, `muted`); "Finish: <name>" (bold); 32px swatches with the selected ring; "Width" (bold); three equal 52px buttons, radius `lg`, selected `primary-soft` with `primary` border; width note (`small`, `muted`); "Add to cart" (primary, 52px, full width); "Customize colors in 3D" (ink outline, 52px).

**Info cards:** three across, `cream`, radius `lg`, about 78px, icon + bold title + small muted text.

**About this desk:** two halves. Left: heading (`text-promo`) and lead. Right: feature rows with ruler icons.

**Product details:** two halves. Left: heading and rows (label `muted`, 200px column, 1px `border` lines). Right: `cream` panel, radius `xl`, "Which width fits?" (`text-h3`), text, dimension line.

**You might also like:** heading, "More desks in the range.", "View all" right; 4 cards like explore's (square photo, round bag button, name, price). No ratings.

About 100px between sections.

**Phone:** photo (square, arrows and 3D pill on it), thumbnails in a row below (about 52px, scrolls if needed), then buy column, cards stacked, About, details, width panel, related in 2 columns. The photo height is capped at `45vh` on short screens so name and price stay in view (kit default).

**Not in the design, chosen here:** adding shows the existing cart notice; button shows a busy state; out of stock disables it with the kit's reason; unknown slug gives the 404 page; a failed read gives the error page; related desks that fail or are empty hide the section; no JavaScript still shows the first photo, price and text.

**Tokens:** existing ones only. If a value has none, I'll stop and list it.

## Approach

**Server** (`src/pages/products/[slug].astro`, data in `src/wix/storefront/product.ts`): `fetchProductBySlug`; on error `readFailureResponse`; `fetchCategories` and the related lists in parallel (about 5 Wix calls, limit 20). Sends `private, no-store`.

**Island** `ProductView.tsx` (gallery + buy column) on `useProductDetail({ initial })`. The kit files aren't changed. Add: the store's `add()` opens the kit's drawer flag, which we close, then announce through a `deskora:cart-added` browser event that `shop.ts` turns into the existing cart notice.

Static sections are Astro. Related cards reuse `DeskCard`, rendered without hydration; `shop.ts` already handles their bag buttons and click events.

New primitives (React, with classes in `global.css`), shown on `/design-system`: gallery thumbnails, color swatch with ring, width buttons.

**Events** (typed in `analytics.ts`):

| Event | When | Properties |
|---|---|---|
| `product_viewed` (new) | Product page loads, once | `product_id`, `product_slug`, `price` (number), `currency`, `on_sale` |
| `product_added_to_cart` (existing) | Add succeeds | `product_id`, `product_slug`, `list: "product"`, `position: 1`, `quantity`, `finish`, `width` (catalog values) |
| `product_clicked` (existing) | Related card | `list: "related"` |

Existing quick-add events also gain `finish` and `width`, so every add reads the same. No personal or typed data. No server events: the page has no server action. No new dependency or secret.

## Steps

- [x] 1. Branch `plan-10-product-page`; `product.ts` (load, text split, related, discount) (check: a temporary route prints Ledger's data; related returns 4 without Ledger; route deleted).
- [x] 2. Page with buy column and gallery (check: `npm run check`; each finish and width changes photo, label and selection; bad slug is a 404).
- [x] 3. Detail sections, info cards, related, footer (check: Ledger and a desk with no sale both read right).
- [x] 4. Add to cart and notice; links from home and explore (check: cart line read back with the chosen finish and width, then removed).
- [x] 5. Events (check: `product_viewed` once and `product_added_to_cart` seen in what the browser sends).
- [x] 6. Compare at 1440 and 390, check 1024, force error and empty states (check: screenshots; `npm run check`, `npm run build`).

## Files

- Create: `src/pages/products/[slug].astro`, `src/components/shop/ProductView.tsx`, `src/wix/storefront/product.ts`
- Change: `src/components/ui/react/{shop,primitives}.tsx`, `src/components/ui/ProductTile.astro` (if needed), `src/pages/{index,design-system}.astro`, `src/scripts/{shop,analytics}.ts`, `src/styles/{global,site}.css`

## Acceptance criteria

- WHEN a desk's page opens THE SITE SHALL show its name, price, photos, finishes, widths and text from Wix.
- WHEN a finish is picked THE SITE SHALL show its photo and name.
- WHEN "Add to cart" is pressed THE SITE SHALL add exactly the shown finish and width.
- WHEN a 3D control is shown THE SITE SHALL keep it disabled.
- WHEN the slug matches no desk THE SITE SHALL answer 404.
- WHEN analytics is blocked THE SITE SHALL work the same.

## Verification

`npm run check`, `npm run build`; screenshots at 1440, 1024 and 390 beside the designs with differences and estimated values listed; cart line read back from Wix, then emptied; captured PostHog payloads for both events; a 404 status for a bad slug.

## Risks and open questions

- Untested: how Wix returns the description and info-section HTML (the split into paragraphs depends on it).
- Testing sends a few events to PostHog project 851837 and uses a test cart. No credits spent, no store content changed.

## Result

Shipped on branch `plan-10-product-page`, not released: `/products/<slug>` with the finish photo gallery, finish and width pickers, add to cart, detail sections and 4 related desks; 3D controls shown disabled; home and explore cards link to it.

Checked: `npm run build` with 0 errors; 1440, 1024 and 390 with no sideways scroll; finish, photo and width selection; `?finish=&width=`; cart lines read back (Ledger, Oak / Ink, 140 cm) and from a related card, then removed; unknown slug 404; forced read failure (500 page) and empty related list; `product_viewed`, `product_added_to_cart` and `product_clicked` found in PostHog.

Differed from the plan:
- No temporary route was left for step 1; steps 2 to 4 were built together and committed once.
- Cards open from their photo too (stretched name link), on home, explore and related.
- Extra files: `HeroCarousel.astro` ("Shop now" goes to the desk), `Base.astro` (head slot for the share tags).
- The browser event to the cart notice is `deskora:cart-notice` and carries the message, for success and failure.

Estimated from the images: column widths, gaps, thumbnail and button sizes.
Left different: the disabled 3D buttons are grey (the design draws them enabled); 2 photos; no ratings, reviews or heart; the info cards' copy; the existing header.
Not tested: out of stock, Firefox and Safari, a released build.

Lessons:
- `astro check` takes several minutes on this machine: run it and the build in the background.
- Python isn't installed; script edits with Node.
- React 18 types reject `fetchpriority`; spread it.

One prompt that would have done it: "Build /products/[slug] from these designs on the kit's product store: the 2 finish photos plus a disabled 3D tile, no reviews or wishlist, only true claims, related from the same space, own SEO tags, and track product_viewed and adds."
