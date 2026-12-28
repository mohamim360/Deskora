/* Saves the member's name, as the member, from the browser. */
import { members } from "@wix/members";
import { track } from "./analytics";

const NEW_MEMBER = "deskora:new-member";

const form = document.querySelector<HTMLFormElement>("form[data-profile]");
if (form) {
  const input = (id: string) => form.querySelector<HTMLInputElement>(`#${id}`)!;
  const first = input("first-name");
  const last = input("last-name");
  const notice = form.querySelector<HTMLElement>("[data-notice]")!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const label = button.querySelector<HTMLElement>("[data-label]")!;
  const controls = form.querySelector("fieldset")!;

  const save = async (saved: string) => {
    const idle = label.textContent;
    controls.disabled = true;
    button.setAttribute("aria-busy", "true");
    label.textContent = button.dataset.busyLabel!;
    notice.hidden = true;
    const firstName = first.value.trim();
    const lastName = last.value.trim();
    try {
      await members.updateMember(form.dataset.id!, { contact: { firstName, lastName } });
      document.querySelector("[data-name]")!.textContent = `${firstName} ${lastName}`;
      document.querySelector("[data-initials]")!.textContent = (firstName[0] + lastName[0]).toUpperCase();
      document.querySelectorAll(".account-menu-name").forEach((name) => (name.textContent = `${firstName} ${lastName}`));
      notice.textContent = saved;
      notice.dataset.tone = "info";
      sessionStorage.removeItem(NEW_MEMBER);
      track("profile_saved");
    } catch {
      notice.textContent = "We couldn't save your name. Try again.";
      delete notice.dataset.tone;
    }
    notice.hidden = false;
    controls.disabled = false;
    button.removeAttribute("aria-busy");
    label.textContent = idle;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!first.value.trim() || !last.value.trim()) {
      notice.textContent = "Enter your first and last name.";
      delete notice.dataset.tone;
      notice.hidden = false;
      return;
    }
    void save("Name saved.");
  });

  // Names typed on create account, for the same person, on a profile that has none yet.
  const pending = JSON.parse(sessionStorage.getItem(NEW_MEMBER) ?? "null") as { email: string; firstName: string; lastName: string } | null;
  if (pending && !first.value && !last.value && pending.email.toLowerCase() === form.dataset.email!.toLowerCase()) {
    first.value = pending.firstName;
    last.value = pending.lastName;
    void save("Your account is ready.");
  }
}
