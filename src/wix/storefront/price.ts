import type { ProductSummary } from "./types";

/**
 * Wix sends "$199.00" to the site and "199.00$" to admin reads: show "$199". A range or anything
 * unexpected stays as Wix sent it.
 */
export function displayPrice(price: string): string {
  const match = price.match(/^([$€£¥₪]?)\s*(\d[\d,]*(?:\.\d+)?)\s*([$€£¥₪]?)$/);
  const symbol = match?.[1] || match?.[3];
  return match && symbol ? `${symbol}${match[2].replace(/\.00$/, "")}` : price;
}

/** What a card says a desk costs; "" when Wix sent no amount, so it isn't sold. */
export function priceLabel(product: ProductSummary): string {
  if (!product.price) return "";
  const price = displayPrice(product.price);
  if (product.fromPrice) return `From ${price}`;
  return product.price === product.maxPrice ? price : `${price} – ${displayPrice(product.maxPrice)}`;
}
