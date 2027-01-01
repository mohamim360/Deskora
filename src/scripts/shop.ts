/* Shop pages (home, explore, product): click tracking, quick add to the Wix cart and the cart notice. */
import { track, type ProductPlace } from "./analytics";

const DEFAULT_WIDTH = "120 cm";
const notice = document.querySelector<HTMLElement>("[data-cart-notice]");
const bag = document.querySelector<HTMLElement>("[data-cart-button]");

// The cart code is loaded apart, so the page doesn't wait for it.
const loadStore = () => import("../wix/storefront/cart-store");
let items = 0;

function showCount(count: number) {
  items = count;
  const badge = bag?.querySelector<HTMLElement>("[data-cart-count]");
  if (badge) {
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }
  bag?.setAttribute("aria-label", count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart");
  const total = notice?.querySelector("[data-cart-total]");
  if (total) total.textContent = count ? `${count} ${count === 1 ? "item" : "items"} in your cart` : "";
}

function showNotice(message: string) {
  if (!notice) return;
  notice.querySelector<HTMLElement>("[data-cart-checkout]")!.hidden = items === 0;
  if (!notice.matches(":popover-open")) notice.showPopover();
  // Written once visible, so screen readers announce it.
  notice.querySelector("[data-cart-message]")!.textContent = message;
}

const ready = loadStore()
  .then((store) => {
    store.subscribeCart((state) => showCount(state.cart?.itemCount ?? 0));
    return store;
  })
  .catch(() => null);

function placeOf(element: HTMLElement): ProductPlace {
  const { trackProduct, slug, list, position } = element.dataset;
  return { product_id: trackProduct!, product_slug: slug!, list: list!, position: Number(position) };
}

async function quickAdd(button: HTMLButtonElement) {
  const name = button.dataset.quickAdd!;
  const place = placeOf(button);
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    const store = await ready;
    const { fetchProductBySlug, resolveVariant } = await import("../wix/storefront/catalog");
    const product = await fetchProductBySlug(place.product_slug);
    // Add what the card shows: its finish (the first unless a color filter picked one) at the chosen width.
    const width = button.dataset.width ?? DEFAULT_WIDTH;
    const finish = button.dataset.finish;
    const selected: Record<string, string> = {};
    for (const option of product.options) {
      const choice = option.choices.find((c) => c.name === width || c.name === finish) ?? option.choices[0];
      if (choice) selected[option.id] = choice.choiceId;
    }
    const variant = resolveVariant(product, selected);
    if (!store || !variant) throw new Error("unavailable");
    await store.addLine(product.id, variant.variantId, 1);
    // The kit's drawer flag: nothing here renders a drawer.
    store.setCartOpen(false);
    const chosen = product.options.map((option) => option.choices.find((c) => c.choiceId === selected[option.id])?.name);
    const colored = product.options.findIndex((option) => option.isColor);
    const sized = product.options.findIndex((option) => !option.isColor);
    track("product_added_to_cart", { ...place, quantity: 1, finish: chosen[colored] ?? "", width: chosen[sized] ?? "" });
    showNotice(`Added: ${name}, ${chosen.filter(Boolean).join(", ")}`);
  } catch (error) {
    console.error("add to cart failed", error);
    showNotice(`${name} couldn't be added. Try again.`);
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

// The product page adds through the kit's own store and reports here.
document.addEventListener("deskora:cart-notice", (event) => showNotice((event as CustomEvent<string>).detail));

document.addEventListener("click", (event) => {
  const target = event.target as Element;

  const product = target.closest<HTMLElement>("[data-track-product]");
  if (product) {
    track("product_clicked", { ...placeOf(product), target: product.dataset.target as "name" | "add_to_cart" });
  }

  const promo = target.closest<HTMLElement>("[data-track-promo]");
  if (promo) {
    const { trackPromo, slot, position, cta } = promo.dataset;
    track("promotion_clicked", { promotion_id: trackPromo!, slot: slot!, position: Number(position), cta: cta! });
  }

  const add = target.closest<HTMLButtonElement>("[data-quick-add]");
  if (add) void quickAdd(add);

  if (target.closest("[data-cart-close]")) notice?.hidePopover();

  // With items in the cart the bag opens the notice; empty, it follows its link.
  if (items > 0 && target.closest("[data-cart-button]")) {
    event.preventDefault();
    showNotice("Your cart");
  }
});

// A manual popover stays through outside clicks, so Escape is wired here.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && notice?.matches(":popover-open")) notice.hidePopover();
});

notice?.querySelector<HTMLButtonElement>("[data-cart-checkout]")?.addEventListener("click", async (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  button.disabled = true;
  try {
    const store = await ready;
    await store!.goToCheckout();
  } catch (error) {
    console.error("checkout failed", error);
    showNotice("Checkout couldn't start. Try again.");
    button.disabled = false;
  }
});

// Coming back with the browser's Back button restores the page with Checkout still disabled.
window.addEventListener("pageshow", () => {
  const button = notice?.querySelector<HTMLButtonElement>("[data-cart-checkout]");
  if (button) button.disabled = false;
});
