/* Saves the member's name, as the member, from the browser. */
import { members } from "@wix/members";
import { track } from "./analytics";
import { busy, note, notify, wire } from "./form";

const form = document.querySelector<HTMLFormElement>("form[data-profile]");
if (form) {
  const first = form.querySelector<HTMLInputElement>("#first-name")!;
  const last = form.querySelector<HTMLInputElement>("#last-name")!;

  const save = async (done: () => void, saved: string) => {
    const firstName = first.value.trim();
    const lastName = last.value.trim();
    const name = `${firstName} ${lastName}`;
    try {
      await members.updateMember(form.dataset.id!, { contact: { firstName, lastName } });
    } catch {
      done();
      notify(form, { text: "We couldn't save your name. Try again." });
      return;
    }
    done();
    document.querySelector("[data-name]")!.textContent = name;
    document.querySelector("[data-initials]")!.textContent = ([...firstName][0] + [...lastName][0]).toUpperCase();
    document.querySelectorAll(".account-menu-name").forEach((element) => (element.textContent = name));
    notify(form, { text: saved, tone: "success" });
    note.clear();
    track("profile_saved");
  };

  wire(form, (done) => save(done, "Name saved."));

  // Names typed on create account, for the same person, on a profile that has none yet.
  const pending = note.read<{ email: string; firstName: string; lastName: string }>();
  if (pending && !first.value && !last.value && pending.email.toLowerCase() === form.dataset.email!.toLowerCase()) {
    first.value = pending.firstName;
    last.value = pending.lastName;
    void save(busy(form, form.querySelector<HTMLButtonElement>('button[type="submit"]')!), "Your account is ready.");
  }
}
