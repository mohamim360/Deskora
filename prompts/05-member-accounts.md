# 05 · Member accounts

Status: done

**Request:** Connect my project from this folder to wix business solutions using
wix.com/headless/skill.md. Start with member accounts for the sign in and create account pages we built, including Google sign in, email verification and
forgot password. Also add an account menu in the header and a simple account
page.

## Goal

A shopper can create an account (with email verification), sign in with email or Google, reset a forgotten password, see who they are in the header, and view and edit their name on `/account`.

## Out of scope

Stores, cart, orders, saved designs, Facebook, changing email or password on `/account`, Terms and Privacy pages, releasing the site.

## Decisions

- The project is already connected (`wix.config.json`, site "Trikx"): no init, no seeding.
- Decision: every new account verifies its email (answer). The owner turns it on in the dashboard; the code screen also covers the cases Wix requires on its own.
- Decision: keep reCAPTCHA on signup (answer). A test signup was rejected with `missingCaptchaToken` (no member created); sign in is not challenged. Load Google reCAPTCHA Enterprise with Wix's site key on `/create-account` only, no npm package. Invisible first; show the checkbox if Wix asks for it.
- Decision: `/account` shows name, email and join date, edits first and last name, and signs out (answer).
- Decision: forgot password is a new `/forgot-password` page. It answers the same whether or not the email exists. The reset page itself is Wix-hosted.
- Decision: verification is a code step inside the same card on `/create-account` and `/sign-in`. A new code means submitting the form again (the route cannot resend).
- Decision: header and `/account` are server-rendered, so no "Sign in" flash. Signed out: the account icon links to `/sign-in`, as now. Signed in: it opens a menu with the name, "My account" and "Sign out"; the phone menu gets the same.
- Decision: signup takes only email and password, so names wait in `sessionStorage` and are saved with `updateMember` on the first `/account` load.
- Decision: signed-in visitors to the three auth pages go to `/account`; signed-out visitors to `/account` go to `/sign-in?returnTo=/account` (same-site paths only).
- Decision: Google does not require the terms checkbox (as built now).

## Context

- Skills: wix-headless (iterate), wix-headless-kit members playbook and data layer.
- Docs: https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/add-custom-login-with-the-astro-integration, .../re-captcha/add-re-captcha-to-a-custom-login-page-js-sdk, .../re-captcha/enable-re-captcha-for-member-login, https://dev.wix.com/docs/api-reference/business-management/headless/recovery/send-recovery-email
- Source read: `@wix/astro` 3.2.1 auth routes. It has login, signup, verify-email, logout, callback and no password reset (the kit playbook says otherwise).
- Checked: `/api/auth/login?idp=google` reaches Google's sign-in screen. The Wix Members Area app is not installed. The site is published. `/sign-in` is not yet an allowed redirect URI.

## Approach

- Copy by hand from the kit into `src/wix/`: `sdk.ts`, `config.ts`, `media.ts`, `members/{client,auth,auth-core,members,members-core,types}.ts`. No kit pages, layout or React store.
- New dependency: `@wix/members`.
- `src/scripts/auth-form.ts`: replace the fake loading with `loginMember`, `registerMember`, `verifyMemberEmail`; show each outcome in the existing Alert and field errors. `auth.ts` gains the reCAPTCHA token fields.
- Google: navigate to `/api/auth/login?idp=google&returnToUrl=/account`.
- Reset: a server route calls the SDK's `sendPasswordResetEmail` with `/sign-in` as the return address.
- A server helper reads the current member only when `auth.loggedIn()`; pages pass it to `SiteHeader`. Pages with the header send `Cache-Control: private, no-store`.
- Site changes: install the Wix Members Area app (profile data needs it); add `/sign-in` (localhost and live) to the OAuth app's allowed redirect URIs.
- No new tokens expected; no secrets; nothing typed is logged.

## Steps

- [x] 1. Install the Members Area app and add the redirect URIs (check: read both back by API).
- [x] 2. Add `@wix/members` and the kit data layer (check: `npm run check`).
- [x] 3. Sign in, verification step and Google (check: wrong password shows the error; Google reaches Google).
- [x] 4. Create account with reCAPTCHA (check: widget loads, request carries a token).
- [x] 5. Forgot password page and route (check: same message for any email).
- [x] 6. Header account menu and `/account`, added to `/design-system` (check: signed-out redirect; signed-in view after you sign in).
- [x] 7. Build, compare at 1440, 1024 and 390 (check: `npm run build`, screenshots; auth pages still fit a 1536x736 window).

## Files

- Create: `src/wix/{sdk,config,media}.ts`, `src/wix/members/*`, `src/pages/{account,forgot-password}.astro`, `src/pages/api/forgot-password.ts`, `src/components/ui/AccountMenu.astro`
- Change: `src/scripts/auth-form.ts`, `src/pages/{sign-in,create-account,index,design-system}.astro`, `src/components/ui/SiteHeader.astro`, `src/styles/{global,site}.css`, `package.json`

## Acceptance criteria

- WHEN valid credentials are submitted THE SITE SHALL sign the member in and open `/account` (or `returnTo`).
- WHEN Wix asks for verification THE SITE SHALL show a code field and sign in on a correct code.
- WHEN Google is chosen THE SITE SHALL go to Google and return signed in.
- WHEN a reset is requested THE SITE SHALL confirm without revealing whether the account exists.
- WHEN signed in THE SITE SHALL show the account menu on every page with the header.

## Verification

`npm run check`, `npm run build`, screenshots at 1440 and 390, members list in the dashboard. You must do the parts I cannot: pass reCAPTCHA and create an account, read the emailed code, sign in with Google, and follow the reset email.

## Risks and open questions

- reCAPTCHA mode is unknown until a real submit; Google's script adds a third party to `/create-account`.
- Terms and Privacy links still go to the home page while accounts become real: add those pages before release.
- Google sign-in shows "Wix.com" as the app name.
- The site has no Wix Stores app, which the later catalog work needs.
- No Wix AI credits or money.

## Result

Built and tested locally; not released. The owner reported that signup, sign in and the rest work.

Differences from the plan:

- reCAPTCHA is the checkbox from the start. The invisible attempt was rejected on this site, so the shopper had to verify twice. The checkbox made create account the tallest form; short desktop windows got tighter spacing.
- Added after the first build, on request: a redesigned `/account` with icons, as `AccountPanel.astro` (also on `/design-system`).
- Added `src/wix/members/session.ts`, `src/scripts/{account,recaptcha}.ts` and `VerifyStep.astro`.
- The new account panel was compared on `/design-system` with sample data, because a signed-in view needs a real account.

Lessons:

- Probe signup early: the site required reCAPTCHA, which the kit does not send.
- `@wix/astro` 3.2.1 has no password reset route, whatever the kit playbook says.
- A signed-in layout needs a component that takes plain props, or it can only be checked by signing in.

Before release: Terms and Privacy pages.
