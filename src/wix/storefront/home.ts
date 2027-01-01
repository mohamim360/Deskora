// Everything the home page reads from the store. Server only.
import { imgSrc } from "../media";
import { fetchCategories, fetchProductsByCategory } from "./catalog";
import type { Category, ProductSummary } from "./types";

const SPACES = ["study", "gaming", "office", "kids"];

/**
 * Wix sends "$199.00" to the site and "199.00$" to admin reads: show "$199". A range or anything
 * unexpected stays as Wix sent it.
 */
export function displayPrice(price: string): string {
  const match = price.match(/^([$€£¥₪]?)\s*(\d[\d,]*(?:\.\d+)?)\s*([$€£¥₪]?)$/);
  const symbol = match?.[1] || match?.[3];
  return match && symbol ? `${symbol}${match[2].replace(/\.00$/, "")}` : price;
}

const forDisplay = (product: ProductSummary): ProductSummary => ({
  ...product,
  price: displayPrice(product.price),
  maxPrice: displayPrice(product.maxPrice),
  compareAtPrice: product.compareAtPrice && displayPrice(product.compareAtPrice),
});

/** null means the read failed; [] means the store has nothing there. */
async function list(category: Category | undefined): Promise<ProductSummary[] | null> {
  if (!category) return [];
  try {
    return (await fetchProductsByCategory(category.id)).map(forDisplay);
  } catch (error) {
    console.error(`home: could not load ${category.slug}`, error);
    return null;
  }
}

export async function loadHome() {
  // fetchCategories() never throws: an empty result is how a failure shows.
  const all = await fetchCategories();
  const bySlug = (slug: string) => all.find((category) => category.slug === slug);
  const failed = all.length === 0;
  const [newArrivals, popular] = failed
    ? [null, null]
    : await Promise.all([list(bySlug("new-arrivals")), list(bySlug("popular"))]);
  const categories = failed
    ? null
    : SPACES.map(bySlug)
        .filter((category) => category !== undefined)
        // Crop to the card's shape from the original, not from the square the kit asks for.
        .map((category) => ({ ...category, imageUrl: imgSrc(category.imageUrl, 650, 520) }));
  return { categories, newArrivals, popular };
}
