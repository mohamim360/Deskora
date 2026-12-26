# 01 · Upgrade to Astro 7 and Wix Astro 3

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Check that this project matches AGENTS.md, using the wix headless kit and wix docs skills. If the installed Astro or Wix Astro versions are older than what the kit's code needs, upgrade them and make sure the site still runs and builds. Show me any changes to AGENTS.md before you save them."

## Goal

The project runs on the versions the `wix-headless-kit` templates use, so later plans can deploy the kit's code. The site still looks and behaves the same.

## Out of scope

No kit code deployed, nothing seeded, no new pages or design work, no release, no React 19, no TypeScript 6 or 7.

## Decisions

- Versions: the ranges in the kit's `blank/project/package.json`, not the newest of everything, because that set is what the kit ships and locks.
- Node: run Wix commands with fnm's 26.14.0 on `PATH`. The shell's 22.13.0 is refused by the CLI (needs 24.22.1). No global Node change.
- `tsconfig.json` `include` becomes `src/**/*`, matching the template.
- `npm run check`: AGENTS.md requires it and it is missing. Adding it needs the dev dependency `@astrojs/check` (asked at approval).

## Context

- Skills: `wix-headless-kit`, `wix-docs`.
- Kit: `SKILL.md` step 1 (`@wix/astro` 3 requires Astro 7), `wix-headless-templates/blank/project`.
- Installed: astro 5.18.2, @wix/astro 2.75.5, @wix/astro-pages 2.0.9, adapter 2.0.5, @astrojs/react 4.4.2, @wix/cli 1.2.22.
- Docs: https://docs.astro.build/en/guides/upgrade-to/v6/ , https://docs.astro.build/en/guides/upgrade-to/v7/ , https://dev.wix.com/docs/go-headless/wix-managed-headless/full-integration-astro/get-started/connect-an-existing-astro-project (Astro 6 is not supported, so go from 5 to 7).
- Baseline: `wix build` passes on the current versions with Node 26.14.0.

## Approach

Set these ranges, install, then fix whatever check, build or dev report.

| Package | Now | Target |
|---|---|---|
| astro | ^5.8.0 | ^7.3.2 |
| @wix/astro | ^2.39.0 | ^3.0.1 |
| @wix/astro-pages | ^2.0.4 | ^3.0.1 |
| @wix/astro-wix-hosting-adapter | ^2.0.0 | ^3.0.2 |
| @astrojs/react | ^4.3.0 | ^6.0.6 |

The repo's only pages are the blank starter, which uses none of the APIs removed in Astro 6. Astro 7 changes HTML whitespace handling, so compare screenshots before and after.

## Steps

- [x] 1. Screenshot `/` on the current versions at 1440px and 390px (check: two images).
- [x] 2. Upgrade the five packages and `tsconfig.json` (check: `npm ls` shows the targets, no peer errors).
- [x] 3. Add `check` script and `@astrojs/check`, if approved (check: `npm run check` passes).
- [x] 4. Build (check: `npm run build` passes).
- [x] 5. Run (check: `npm run dev` serves `/` with 200 on port 4321; screenshots match step 1).
- [x] 6. Show the proposed AGENTS.md edits and save only what is approved (check: the diff).

## Files

- Create: none
- Change: `package.json`, `package-lock.json`, `tsconfig.json`, `AGENTS.md` (after approval)

## Acceptance criteria

- WHEN `npm run build` runs on Node 24.22.1 or newer THE SITE SHALL build without errors.
- WHEN `/` is opened in dev THE SITE SHALL look as it did before the upgrade.

## Verification

`npm ls --depth=0`, `npm run check`, `npm run build`, a request to `http://localhost:4321/`, screenshots at 1440px and 390px before and after.

## Risks and open questions

- A release is not part of this plan, so the live hosting of the new build is untested.
- No credits or money spent.

## Result


Shipped: astro 7.5.3, @wix/astro 3.2.1, @wix/astro-pages 3.1.0, adapter 3.0.5, @astrojs/react 6.0.6, `npm run check`. Check and build pass; `/` screenshots are byte-identical before and after at 1440px and 390px.

Differences from the plan:
- npm rejected the in-place upgrade (peer conflict), so `node_modules` and the lockfile were rebuilt. Other packages moved within their ranges too (@wix/cli 1.2.22 → 1.2.30).
- `.gitignore` gained `.wrangler/`, which the new dev server creates.

Open:
- The dev server logs `AppId 196175ca-… does not expose function correctly, error code: Client 404` on page requests. Source not found; pages return 200 with no browser console errors.
- It also warns that `@wix/stores` can't be resolved; expected to stop once the kit's store code adds it (untested).

Prompt that would have done this in one pass: "Upgrade Astro and the Wix Astro packages to the versions in the kit's blank template, add `npm run check`, verify build and screenshots, show AGENTS.md edits first."
