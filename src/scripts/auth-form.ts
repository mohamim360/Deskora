/* Validation, loading and outcomes for the sign in, create account and forgot password forms. */
import { loginMember, registerMember, verifyMemberEmail } from "../wix/members/auth";
import type { LoginResult } from "../wix/members/auth-core";
import { track } from "./analytics";
import { createCaptcha } from "./recaptcha";

type Input = HTMLInputElement;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNREACHABLE = "We couldn't reach the server. Check your connection and try again.";
/** Read by /account, which saves the names: the signup route takes only email and password. */
const NEW_MEMBER = "deskora:new-member";

function problem(input: Input, form: HTMLFormElement): string {
  const value = input.type === "checkbox" ? "" : input.value;
  switch (input.dataset.rule) {
    case "first-name":
      return value.trim() ? "" : "Enter your first name.";
    case "last-name":
      return value.trim() ? "" : "Enter your last name.";
    case "email":
      if (!value.trim()) return "Enter your email.";
      return EMAIL.test(value.trim()) ? "" : "Enter a valid email, like name@example.com.";
    case "password":
      return value ? "" : "Enter your password.";
    case "new-password":
      return value.length >= 8 ? "" : "Use 8 characters or more.";
    case "confirm-password":
      if (!value) return "Type your password again.";
      return value === form.querySelector<Input>('[data-rule="new-password"]')!.value ? "" : "The passwords don't match.";
    case "terms":
      return input.checked ? "" : "Accept the terms to continue.";
    case "code":
      return value.trim() ? "" : "Enter the code from the email.";
    default:
      return "";
  }
}

function show(input: Input, message: string) {
  const error = document.getElementById(`${input.id}-error`)!;
  error.textContent = message;
  error.hidden = !message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

function notify(form: HTMLFormElement, message: string, tone: "error" | "info" = "error") {
  const notice = form.querySelector<HTMLElement>("[data-notice]")!;
  notice.textContent = message;
  notice.hidden = !message;
  notice.dataset.tone = tone;
}

/** Disable the form and spin one button; returns the way back. */
function busy(form: HTMLFormElement, button: HTMLButtonElement) {
  const controls = form.querySelector("fieldset")!;
  const label = button.querySelector<HTMLElement>("[data-label]")!;
  const idle = label.textContent;
  notify(form, "");
  controls.disabled = true;
  button.setAttribute("aria-busy", "true");
  label.textContent = button.dataset.busyLabel!;
  return () => {
    controls.disabled = false;
    button.removeAttribute("aria-busy");
    label.textContent = idle;
  };
}

/** Validate on submit, then live; `send` runs only for a valid form. */
function wire(form: HTMLFormElement, send: (done: () => void) => Promise<void>) {
  const fields = [...form.querySelectorAll<Input>("[data-rule]")];
  form.noValidate = true;
  const recheck = () => fields.filter((field) => field.hasAttribute("aria-invalid")).forEach((field) => show(field, problem(field, form)));
  form.addEventListener("input", recheck);
  form.addEventListener("change", recheck);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => {
      const message = problem(field, form);
      show(field, message);
      return message;
    });
    if (invalid.length) {
      notify(form, "");
      invalid[0].focus();
      return;
    }
    const done = busy(form, form.querySelector<HTMLButtonElement>('button[type="submit"]')!);
    try {
      await send(done);
    } catch {
      done();
      notify(form, UNREACHABLE);
    }
  });
}

function failureMessage(result: LoginResult, signingUp: boolean) {
  switch (result.errorCode) {
    case "invalidCredentials":
    case "invalidEmail":
    case "invalidPassword":
      return signingUp ? "Wix didn't accept that email or password. Try a different one." : "Wrong email or password.";
    case "emailAlreadyExists":
      return "An account with this email already exists. Sign in instead.";
    case "resetPassword":
      return "Reset your password before signing in. Use “Forgot password?”.";
    default:
      return signingUp ? "We couldn't create your account. Try signing in, or try again." : "We couldn't sign you in. Try again.";
  }
}

const needsCaptcha = (code = "") => ["captchaRequired", "missingCaptchaToken", "invalidCaptchaToken"].includes(code);

const value = (form: HTMLFormElement, id: string) => form.querySelector<Input>(`#${id}`)!.value;

const main = document.querySelector<HTMLFormElement>("form[data-auth]");
if (main) {
  const signingUp = main.dataset.auth === "create-account";
  const returnTo = main.dataset.returnTo || "/account";
  const host = main.querySelector<HTMLElement>("[data-captcha]");
  const captcha = host ? createCaptcha(host) : null;
  const verify = document.querySelector<HTMLFormElement>("form[data-verify]")!;
  const step = verify.closest<HTMLElement>("[data-step]")!;
  const entry = document.querySelector<HTMLElement>("[data-entry]")!;

  const toStep = (verifying: boolean) => {
    step.hidden = !verifying;
    entry.hidden = verifying;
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
      notify(main, "Your account is waiting for approval. Sign in once it's approved.", "info");
    } else if (form === main) {
      notify(main, failureMessage(result, signingUp));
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
        notify(main, "The robot check didn't load. Check your connection and try again.");
        return;
      }
      if (!recaptchaToken) {
        done();
        notify(main, "Tick “I'm not a robot”, then try again.");
        return;
      }
    }
    if (signingUp) {
      const names = { email, firstName: value(main, "first-name").trim(), lastName: value(main, "last-name").trim() };
      sessionStorage.setItem(NEW_MEMBER, JSON.stringify(names));
    }
    const result = signingUp
      ? await registerMember(email, password, undefined, { returnTo, captcha: { recaptchaToken } })
      : await loginMember(email, password, { returnTo });
    // The token is spent, whatever the answer.
    captcha?.reset().catch(() => {});
    if (result.state === "EMAIL_VERIFICATION_REQUIRED") {
      done();
      toStep(true);
      step.querySelector<Input>("#code")!.focus();
      return;
    }
    if (settle(main, result)) return;
    done();
    if (needsCaptcha(result.errorCode)) notify(main, "We couldn't confirm you're not a robot. Tick the box again.");
  });

  wire(verify, async (done) => {
    const result = await verifyMemberEmail(value(verify, "code").trim());
    if (result.state !== "EMAIL_VERIFICATION_REQUIRED" && settle(verify, result)) return;
    done();
    if (result.errorCode === "VERIFICATION_STATE_EXPIRED") {
      toStep(false);
      notify(main, "That code expired. Submit the form again to get a new one.");
    } else if (result.state === "EMAIL_VERIFICATION_REQUIRED" || result.errorCode === "VERIFICATION_FAILED") {
      notify(verify, "That code didn't work. Check the email and try again.");
    } else if (result.state === "FAILURE") {
      notify(verify, "We couldn't verify your email. Try again.");
    }
  });
  step.querySelector("[data-restart]")!.addEventListener("click", () => toStep(false));

  const google = main.querySelector<HTMLButtonElement>("[data-google]")!;
  google.addEventListener("click", () => {
    const done = busy(main, google);
    track("google_sign_in_started");
    // Coming back with the Back button restores the page as it was left.
    window.addEventListener("pageshow", done, { once: true });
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
    if (response.ok) track("password_reset_requested");
    notify(
      forgot,
      response.ok ? "If there's an account for that email, we've sent a link to reset the password." : "We couldn't send that. Try again.",
      response.ok ? "info" : "error",
    );
  });
}
