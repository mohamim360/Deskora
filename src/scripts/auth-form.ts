/* Validation and states for the sign in and create account forms. Nothing is sent: real sign in isn't connected yet. */
type Input = HTMLInputElement;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

document.querySelectorAll<HTMLFormElement>("form[data-auth]").forEach((form) => {
  const fields = [...form.querySelectorAll<Input>("[data-rule]")];
  const controls = form.querySelector("fieldset")!;
  const notice = form.querySelector<HTMLElement>("[data-notice]")!;
  form.noValidate = true;

  /** Loading, then the honest answer. */
  function attempt(button: HTMLButtonElement) {
    const label = button.querySelector<HTMLElement>("[data-label]")!;
    const idle = label.textContent;
    notice.hidden = true;
    controls.disabled = true;
    button.setAttribute("aria-busy", "true");
    label.textContent = button.dataset.busyLabel!;
    window.setTimeout(() => {
      controls.disabled = false;
      button.removeAttribute("aria-busy");
      label.textContent = idle;
      notice.textContent = form.dataset.auth!;
      notice.hidden = false;
      button.focus();
    }, 1000);
  }

  // Once a field has shown an error, keep its message current while typing.
  const recheck = () => fields.filter((field) => field.hasAttribute("aria-invalid")).forEach((field) => show(field, problem(field, form)));
  form.addEventListener("input", recheck);
  form.addEventListener("change", recheck);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => {
      const message = problem(field, form);
      show(field, message);
      return message;
    });
    if (invalid.length) {
      notice.hidden = true;
      invalid[0].focus();
      return;
    }
    attempt(form.querySelector<HTMLButtonElement>('button[type="submit"]')!);
  });

  const google = form.querySelector<HTMLButtonElement>("[data-google]")!;
  google.addEventListener("click", () => attempt(google));
});
