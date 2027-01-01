// What a product page reads from the store. Server only.
import { fetchCategories, fetchProductBySlug, fetchProductsByCategory } from "./catalog";
import { SPACES } from "./explore";
import type { ProductDetail, ProductSummary } from "./types";

const RELATED = 4;

export interface ProductPage {
  product: ProductDetail;
  /** The space the desk is listed under; null when it's in none or categories failed. */
  space: { slug: string; name: string } | null;
  /** Description paragraphs, as HTML. */
  paragraphs: string[];
  features: string[];
  materials: string;
  care: string;
  related: ProductSummary[];
}

/** The top-level blocks of Wix's HTML: paragraphs or list items. */
const blocks = (html: string) =>
  [...html.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((match) => match[2]).filter((text) => text.replace(/<[^>]*>|&nbsp;/g, "").trim());

/** Throws as fetchProductBySlug does: the page turns that into a 404 or 500. */
export async function loadProduct(slug: string): Promise<ProductPage> {
  // fetchCategories() never throws: without it there is no eyebrow and no related desks.
  const [product, categories] = await Promise.all([fetchProductBySlug(slug), fetchCategories()]);
  const spaces = SPACES.map((s) => categories.find((c) => c.slug === s)).filter((c) => c !== undefined);
  const main = product.breadcrumbs.at(-1)?.id;
  const space = spaces.find((c) => c.id === main) ?? spaces.find((c) => product.categoryIds.includes(c.id)) ?? null;

  const lists = await Promise.all(
    [space, categories.find((c) => c.slug === "popular")].map(async (category) => {
      if (!category) return [];
      try {
        const desks = await fetchProductsByCategory(category.id);
        return desks.sort((a, b) => a.name.localeCompare(b.name));
      } catch (error) {
        console.error(`product: could not load ${category.slug}`, error);
        return [];
      }
    }),
  );
  const related = new Map(lists.flat().filter((desk) => desk.id !== product.id).map((desk) => [desk.id, desk]));

  const section = (title: string) => product.infoSections.find((s) => s.title === title)?.html ?? "";
  return {
    product,
    space: space && { slug: space.slug, name: space.name },
    paragraphs: blocks(product.descriptionHtml),
    features: blocks(section("Features")),
    materials: blocks(section("Materials")).join(" "),
    care: blocks(section("Care")).join(" "),
    related: [...related.values()].slice(0, RELATED),
  };
}
