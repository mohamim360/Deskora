/* Outcomes for the sign in, create account and forgot password forms. */
import { loginMember, registerMember, verifyMemberEmail } from "../wix/members/auth";
import type { LoginResult } from "../wix/members/auth-core";
import { track } from "./analytics";
import { busy, note, notify, wire, type Notice } from "./form";
import { createCaptcha } from "./recaptcha";

const needsCaptcha = (code = "") => ["captchaRequired", "missingCaptchaToken", "invalidCaptchaToken"].includes(code);

const value = (form: HTMLFormElement, id: string) => form.querySelector<HTMLInputElement>(`#${id}`)!.value;

const main = document.querySelector<HTMLFormElement>("form[data-auth]");
if (main) {
  const signingUp = main.dataset.auth === "create-account";
  const returnTo = main.dataset.returnTo || "/account";
  const query = `?returnTo=${encodeURIComponent(returnTo)}`;
  const host = main.querySelector<HTMLElement>("[data-captcha]");
  const captcha = host ? createCaptcha(host) : null;
  const verify = document.querySelector<HTMLFormElement>("form[data-verify]")!;
  const step = verify.closest<HTMLElement>("[data-step]")!;
  const entry = document.querySelector<HTMLElement>("[data-entry]")!;

  const toStep = (verifying: boolean) => {
    step.hidden = !verifying;
    entry.hidden = verifying;
    window.scrollTo(0, 0);
  };

  const failure = (result: LoginResult): Notice => {
    switch (result.errorCode) {
      case "invalidCredentials":
      case "invalidEmail":
      case "invalidPassword":
        return { text: signingUp ? "We couldn't use that email or password. Try a different one." : "Wrong email or password." };
      case "emailAlreadyExists":
        return { text: "An account with this email already exists.", link: { label: "Sign in instead", href: `/sign-in${query}` } };
      case "resetPassword":
        return { text: "You need a new password to sign in.", link: { label: "Reset your password", href: `/forgot-password${query}` } };
      default:
        return { text: signingUp ? "We couldn't create your account. Try again." : "We couldn't sign you in. Try again." };
    }
  };

  /** True once the browser is on its way. */
  const settle = (form: HTMLFormElement, result: LoginResult) => {
    if (result.state === "SUCCESS" && result.redirectUrl) {
      track(signingUp ? "signed_up" : "signed_in", { method: "email" });
      window.location.assign(result.redirectUrl);
      return true;
    }
    if (result.errorCode === "ALREADY_LOGGED_IN") {
      window.location.assign(returnTo);
      return true;
    }
    if (result.state === "OWNER_APPROVAL_REQUIRED") {
      toStep(false);
      notify(main, { text: "Your account is waiting for approval. Sign in once it's approved.", tone: "info" });
    } else if (form === main) {
      notify(main, failure(result));
    }
    return false;
  };

  wire(main, async (done) => {
    const email = value(main, "email").trim();
    const password = value(main, "password");
    let recaptchaToken = "";
    if (captcha) {
      try {
        recaptchaToken = await captcha.token();
      } catch {
        done();
        notify(main, { text: "The robot check didn't load. Check your connection and try again." });
        return;
      }
      if (!recaptchaToken) {
        done();
        notify(main, { text: "Tick “I'm not a robot”, then try again." });
        return;
      }
    }
    if (signingUp) note.save({ email, firstName: value(main, "first-name").trim(), lastName: value(main, "last-name").trim() });
    const result = signingUp
      ? await registerMember(email, password, undefined, { returnTo, captcha: { recaptchaToken } })
      : await loginMember(email, password, { returnTo });
    // The token is spent, whatever the answer.
    captcha?.reset().catch(() => {});
    if (result.state === "EMAIL_VERIFICATION_REQUIRED") {
      done();
      step.querySelector("[data-email]")!.textContent = email;
      toStep(true);
      step.querySelector<HTMLInputElement>("#code")!.focus();
      return;
    }
    if (settle(main, result)) return;
    done();
    if (needsCaptcha(result.errorCode)) notify(main, { text: "We couldn't confirm you're not a robot. Tick the box again." });
  });

  wire(verify, async (done) => {
    const result = await verifyMemberEmail(value(verify, "code").trim());
    if (result.state !== "EMAIL_VERIFICATION_REQUIRED" && settle(verify, result)) return;
    done();
    if (result.errorCode === "VERIFICATION_STATE_EXPIRED") {
      toStep(false);
      notify(main, { text: "That code expired. Submit the form again to get a new one." });
    } else if (result.state === "EMAIL_VERIFICATION_REQUIRED" || result.errorCode === "VERIFICATION_FAILED") {
      notify(verify, { text: "That code didn't work. Check the email and try again." });
    } else if (result.state === "FAILURE") {
      notify(verify, { text: "We couldn't verify your email. Try again." });
    }
  });
  step.querySelector("[data-restart]")!.addEventListener("click", () => {
    toStep(false);
    main.querySelector<HTMLInputElement>("#email")!.focus();
  });

  const google = main.querySelector<HTMLButtonElement>("[data-google]")!;
  google.addEventListener("click", () => {
    const done = busy(main, google);
    track("google_sign_in_started");
    // Coming back with the Back button restores the page as it was left.
    window.addEventListener("pageshow", (event) => event.persisted && done());
    window.location.assign(`/api/auth/login?idp=google&returnToUrl=${encodeURIComponent(returnTo)}`);
  });
}

const forgot = document.querySelector<HTMLFormElement>("form[data-forgot]");
if (forgot) {
  wire(forgot, async (done) => {
    const response = await fetch("/api/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: value(forgot, "email").trim() }),
    });
    done();
    if (!response.ok) {
      notify(forgot, { text: "We couldn't send that. Try again." });
      return;
    }
    track("password_reset_requested");
    notify(forgot, { text: "If there's an account for that email, we've sent a link to reset the password. Check your spam folder too.", tone: "success" });
  });
}
