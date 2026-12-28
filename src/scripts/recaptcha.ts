/* Google reCAPTCHA Enterprise with Wix's site keys. Invisible first; a checkbox once Wix asks for one. */
import type { CaptchaTokens } from "../wix/members/auth";

interface Enterprise {
  ready(callback: () => void): void;
  render(container: HTMLElement, options: Record<string, unknown>): number;
  execute(id: number): void;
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
  const loading = load();
  loading.catch(() => {});
  let invisible: number | undefined;
  let visible: number | undefined;
  let settle: (token: string) => void = () => {};

  const slot = () => host.appendChild(document.createElement("div"));

  return {
    /** Tokens for one submit; null when the visitor still has to tick the box. */
    async tokens(): Promise<CaptchaTokens | null> {
      const enterprise = await loading.catch(load);
      if (visible !== undefined) {
        const token = enterprise.getResponse(visible);
        return token ? { recaptchaToken: token } : null;
      }
      invisible ??= enterprise.render(slot(), {
        sitekey: host.dataset.invisibleKey,
        size: "invisible",
        callback: (token: string) => settle(token),
        "error-callback": () => settle(""),
      });
      enterprise.reset(invisible);
      const token = await new Promise<string>((resolve) => {
        const timer = window.setTimeout(() => resolve(""), 60_000);
        settle = (value) => {
          window.clearTimeout(timer);
          resolve(value);
        };
        enterprise.execute(invisible!);
      });
      if (!token) throw new Error("reCAPTCHA gave no token");
      return { invisibleRecaptchaToken: token };
    },
    /** Show the checkbox, or clear it for another try: a token works once. */
    async challenge() {
      const enterprise = await loading;
      if (visible === undefined) visible = enterprise.render(slot(), { sitekey: host.dataset.visibleKey });
      else enterprise.reset(visible);
    },
  };
}
