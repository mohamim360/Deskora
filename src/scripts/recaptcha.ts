/* The Google reCAPTCHA Enterprise checkbox, with Wix's site key. Wix rejects signup without its token,
   and rejected the invisible kind on this site, so the box shows from the start. */

interface Enterprise {
  ready(callback: () => void): void;
  render(container: HTMLElement, options: Record<string, unknown>): number;
  reset(id: number): void;
  getResponse(id: number): string;
}
declare global {
  interface Window {
    grecaptcha?: { enterprise: Enterprise };
  }
}

function load(): Promise<Enterprise> {
  return new Promise((resolve, reject) => {
    const ready = () => window.grecaptcha!.enterprise.ready(() => resolve(window.grecaptcha!.enterprise));
    if (window.grecaptcha) return ready();
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/enterprise.js?render=explicit";
    script.async = true;
    script.onload = ready;
    script.onerror = () => {
      script.remove();
      reject(new Error("reCAPTCHA did not load"));
    };
    document.head.append(script);
  });
}

export function createCaptcha(host: HTMLElement) {
  let id: number | undefined;
  let pending: Promise<Enterprise> | undefined;

  /** Loads and draws the box once; a failed load can be tried again. */
  const box = () =>
    (pending ??= load().then(
      (enterprise) => {
        id = enterprise.render(host.appendChild(document.createElement("div")), { sitekey: host.dataset.siteKey });
        return enterprise;
      },
      (error) => {
        pending = undefined;
        throw error;
      },
    ));
  box().catch(() => {});

  return {
    /** The ticked box's token; empty when it isn't ticked or has expired. */
    async token() {
      return (await box()).getResponse(id!);
    },
    /** A token works once: clear the box after each attempt. */
    async reset() {
      (await box()).reset(id!);
    },
  };
}
