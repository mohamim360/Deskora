# 02 · Design system

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build our design system from the attached image. Turn every color, font and size into tokens, and every element on the sheet into a reusable component with all its states. Then add a design system page that shows them all, so we can compare it with the image on desktop and phone."

## Goal

Every later page is composed from tokens and components that match the Deskora design system sheet. `/design-system` shows all of them for comparison at 1440px and 390px.

## Out of scope

Real pages (the starter home page stays as it is), Wix data, mock catalog, cart logic, the 3D view, analytics, the kit's storefront code and its token aliases.

## Decisions

- Styling: Tailwind 4 through `@tailwindcss/vite`. AGENTS.md and the kit both assume it.
- Fonts: Astro's built-in Fonts API with the Fontsource provider (Bricolage Grotesque, Instrument Sans). Fonts are downloaded at build and self-hosted; no new package.
- Icons: Lucide, as the sheet says (24px, 1.75 stroke): `@lucide/astro`, plus `lucide-react` for twins. All four new packages approved.
- Components: Astro in `src/components/ui/`. React twins (`.tsx`, same classes) only for what an island needs: Button, IconButton, Chip, SwatchPicker, WidthPicker, Field, Select, Stepper, Badge, Price, DimensionLine.
- Selection controls use native radios and buttons, so keyboard and screen readers work without extra script.
- New `src/layouts/Base.astro` loads fonts and styles; `Layout.astro` is untouched.
- Wordmark: a marked placeholder SVG (two-leg desk glyph + "Deskora").
- Desk pictures (user's choice): stock photos, license checked, source and credit recorded in `src/assets/design-system/CREDITS.md`. Photos can't recolor, so the customizer shows its controls and selected states over a fixed photo. No `DeskArt` drawing.
- Ratings, reviews and wishlist (user's choice): left out until there is a data source. No Stars or heart component, no Ratings section, no rating lines in hero or cards. The heart icon stays in the icon list.
- Page visibility (user's choice): `/design-system` answers 404 in production builds (dev only), with `noindex`.
- Phone: all sections stack in sheet order; product cards go 1 per row; swatches, chips and buttons wrap; thumbnails 2 per row.

## Context

- Design: one attached image, 2880×5560, a 1440px page at 2× (values below are CSS px). If it's needed again, ask the user to attach it.
- Skills: none beyond this repo's files; no Wix API is involved.
- Docs: https://docs.astro.build/en/guides/fonts/ (read). Read Tailwind 4 (`@theme`) and Lucide Astro docs for the installed versions before code.
- Builds on plan 01 (Astro 7).

## Design

### Color tokens

Labelled on the sheet: primary #3552F2, ink #17211D, paper #EEF1EE, surface #FFFFFF, muted #4F5B56, border #D3D9D4, highlight #F2C94C, success #1F7A4D, error #B3261E, oak #C7955A.

Sampled from pixels (new tokens): page #ECEEE9, primary-hover #2A43D6, primary-pressed #1F32A8, primary-soft #E8EBFE, success-soft #DCEBE2, clay-soft #EFE1D3, clay-ink (Customizable text, sample at build), surface-sunken #F2F4F1, star #D98900, field-border (mid gray, sample at build), on-ink muted and line colors for the hero (sample at build). Product tiles: study #E3E8FD, gaming #F8EDC8, office #DDEDE3, kids #F3E4D6. Finishes: oak #C7955A, walnut #6B4530, chalk #F4F4EF, graphite #34393B, pine #2F5D4A.

### Type

Headings Bricolage Grotesque bold, sentence case; text Instrument Sans. Scale (size/line): display 56/60, h1 40/44, h2 32/38, h3 24/30, body 16/24, small 14/20, caption 12/16. Extra sizes on the sheet, estimated: hero headline 64/68, specimen "Aa" about 88, card headings about 22, rating number about 56. Buttons and labels are semibold.

### Space, radius, size

Spacing 4, 8, 12, 16, 24, 32, 48, 64. Radius 4, 8, 16, pill. Estimated extras (new tokens): card radius 24, field radius 12, card padding 28, section gap 20. Product tile radius about 16. Controls 44 high, icon button 40, swatch 48, badge about 24.

### Layout at 1440

Page background `page`, 40 margins, 1360 content, 20 gaps, white cards. Rows: hero; Color 670 + Type 670; Buttons, Fields, Selectors 440 each; Product cards full; Customizer 520 + (Navigation) 820; Thumbnails 720 + Badges and Icons 320 + Space and radius 280. Total height about 2780.

### Sections, elements, states

1. **Hero** (ink card): wordmark, "Make room / to focus", "Design system for a 3D desk store", primary "Shop desks", outline-on-ink "Customize yours", 5 stars "4.8 sample rating", desk art, 120 cm dimension line.
2. **Color**: 10 swatches, 5 per row, each name, hex, token.
3. **Type**: "Aa", font note, three samples, table of the 7 steps.
4. **Buttons**: primary "Add to cart", outline "Shop desks", "Save design"; states default, hover, pressed, focus (white gap + primary ring), disabled (border fill, muted text).
5. **Fields**: search input; select "120 cm"; stepper − 1 +; email with error border and message "Enter an email like name@example.com."; password with "Show"/"Hide" button. States: default, hover, focus, error, disabled.
6. **Selectors**: width pills 100 (default), 120 (selected: primary border, primary-soft fill), 140 (sold out: dashed border, struck through, not selectable); dimension line "120 cm selected, 140 cm sold out"; finish swatches with names, selected has a primary ring.
7. **Product cards** (4): pastel tile with desk art, badge (New, none, 16% off, none), heart button (off and on states), 120 cm dimension line, name, stars with score and count or "No reviews yet", price (sale: error color price + struck old price), "Add to cart".
   Samples from the sheet: Atlas study desk $229, 4.8 (128); Arcade gaming desk $289, 4.6 (94); Ledger office desk $210, was $250, 4.5 (61); Sprout kids desk $129, no reviews.
8. **Customizer**: paper stage with desk art and dimension line; part chips Tabletop (selected: ink fill), Legs, Drawer, Handles; finish swatches; full-width "Save design". Picking a part and finish recolors the art (React island).
9. **Ratings**: left out (see Decisions). Navigation takes the right column beside the Customizer.
10. **Navigation**: header bar (wordmark; search, account, bag icon buttons); tabs Study (active: primary underline), Gaming, Office, Kids, Customize; breadcrumb "Home / Study / Atlas study desk"; filter chips All (selected), Study, Gaming, Office, Kids.
11. **Thumbnails**: Front (selected: primary border), Side, Angle, Top, Drawer, 3D view (rotate icon), each captioned.
12. **Badges**: New, Bestseller, 16% off, In stock, Customizable, Sold out. **Icons**: search, user, shopping-bag, heart, rotate-cw, ruler; caption "Lucide, 24px, 1.75 stroke".
13. **Space and radius**: 8 bars with values; 4 radius boxes (4, 8, 16, Pill).

Half stars must render (4.5, 4.6). States not drawn on the sheet (hover and focus for chips, swatches, tabs, thumbnails, icon buttons) follow the button's: darker on hover, same focus ring.

## Approach

`src/styles/global.css` holds `@theme` tokens and primitive classes (base rules before variants). `src/styles/site.css` holds the page grid only. Components pass layout classes only. State demos on the page use a modifier class that shares the real pseudo-class rule, so the shown state can't drift from the real one.

## Steps

- [x] 1. Install Tailwind and Lucide; configure fonts and Tailwind (check: build passes, fonts served locally).
- [x] 2. Tokens in `global.css` (check: no hex values outside it, except desk finish data).
- [x] 3. Brand, buttons, fields, selectors, badges (check: `npm run check`).
- [x] 4. Cards, ratings, navigation, thumbnails, desk photos, dimension line (check: `npm run check`).
- [x] 5. React twins and the customizer island (check: part and finish selection works, no console errors).
- [x] 6. `/design-system` page (check: 200 in dev; production 404 confirmed in the compiled page).
- [x] 7. Compare at 1440 and 390, fix differences, repeat (check: screenshots).

## Files

- Create: `src/styles/{global,site}.css`, `src/layouts/Base.astro`, `src/components/ui/*`, `src/pages/design-system.astro`
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`

## Acceptance criteria

- WHEN `/design-system` is opened at 1440px THE SITE SHALL show every section except Ratings in the sheet's layout.
- WHEN it is opened at 390px THE SITE SHALL stack them with no horizontal scroll.
- WHEN a control is used by keyboard THE SITE SHALL show the focus ring and change state.

## Verification

`npm run check`, `npm run build`, dev server on 4321, screenshots at 1440 and 390 compared section by section with the sheet, keyboard pass on the controls, production 404 check. The report lists remaining differences and which values were estimated.

## Risks and open questions

- Estimated sizes and unlabelled colors may need a second pass.
- Stock photos won't match the sheet's drawings, and views of one desk (front, side, top) may come from different desks.
- No credits or money spent.

## Result

Shipped: tokens in global.css, 17 Astro components, React twins, the customizer island and /design-system (dev only). Check and build pass; 1440px and 390px screenshots compared.

Differences from the plan:
- Added a "More states" panel below the sheet's sections.
- Product photos sit inset in the tile so the pastel stays visible.
- Production 404 was checked in the compiled page: astro preview finds no build output with this adapter.

Lessons:
- Tailwind drops theme variables no class uses; declare colors with @theme static.
- wix dev hangs any request that arrives before @wix/astro finishes starting. Wait, and give requests a time limit.

Open: photos are still copied into the production client bundle although the page answers 404.

Prompt that would have done this in one pass: "Build the design system from the sheet with stock photos, no ratings, a dev-only /design-system page showing every state."
