/* Shared by every form: field checks, notices, and the loading button. */
type Input = HTMLInputElement;

/** Read by /account, which saves the names: the signup route takes only email and password. */
const NEW_MEMBER = "deskora:new-member";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNREACHABLE = "We couldn't reach the server. Check your connection and try again.";

export interface Notice {
  text: string;
  tone?: "error" | "success" | "info";
  /** What to do next, shown after the text. */
  link?: { label: string; href: string };
}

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

/** Show a message in the form's alert; without one, hide it. */
export function notify(form: HTMLFormElement, notice?: Notice) {
  const alert = form.querySelector<HTMLElement>("[data-notice]")!;
  const text = alert.querySelector<HTMLElement>("[data-alert-text]")!;
  text.textContent = notice?.text ?? "";
  if (notice?.link) {
    const link = document.createElement("a");
    link.href = notice.link.href;
    link.textContent = notice.link.label;
    text.append(" ", link);
  }
  alert.dataset.tone = notice?.tone ?? "error";
  alert.hidden = !notice;
}

/** Disable the form and spin one button; returns the way back. */
export function busy(form: HTMLFormElement, button: HTMLButtonElement) {
  const controls = form.querySelector("fieldset")!;
  const label = button.querySelector<HTMLElement>("[data-label]")!;
  const idle = label.textContent;
  // A disabled button drops the keyboard focus.
  const focused = document.activeElement === button;
  notify(form);
  controls.disabled = true;
  button.setAttribute("aria-busy", "true");
  label.textContent = button.dataset.busyLabel!;
  return () => {
    controls.disabled = false;
    button.removeAttribute("aria-busy");
    label.textContent = idle;
    if (focused) button.focus();
  };
}

/** Validate on submit, then live; `send` runs only for a valid form. */
export function wire(form: HTMLFormElement, send: (done: () => void) => Promise<void>) {
  const fields = [...form.querySelectorAll<Input>("[data-rule]")];
  form.noValidate = true;
  const recheck = () => {
    fields.filter((field) => field.hasAttribute("aria-invalid")).forEach((field) => show(field, problem(field, form)));
    // "Saved" stops being true once something changes.
    if (form.querySelector<HTMLElement>("[data-notice]")!.dataset.tone === "success") notify(form);
  };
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
      notify(form);
      invalid[0].focus();
      return;
    }
    const done = busy(form, form.querySelector<HTMLButtonElement>('button[type="submit"]')!);
    try {
      await send(done);
    } catch {
      done();
      notify(form, { text: UNREACHABLE });
    }
  });
}

/** Session storage can be blocked or full; losing the note is better than failing the form. */
export const note = {
  save(value: unknown) {
    try {
      sessionStorage.setItem(NEW_MEMBER, JSON.stringify(value));
    } catch {}
  },
  read<T>(): T | null {
    try {
      return JSON.parse(sessionStorage.getItem(NEW_MEMBER) ?? "null") as T | null;
    } catch {
      return null;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(NEW_MEMBER);
    } catch {}
  },
};
