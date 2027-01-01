// What a product page reads from the store. Server only.
import { wixFetch } from "../sdk";
import { posthogServer } from "../../lib/posthog-server";
import { fetchCategories, fetchProductBySlug, fetchProductsByCategory } from "./catalog";
import { SPACES } from "./explore";
import type { ProductDetail, ProductSummary } from "./types";

const RELATED = 4;

/** A desk's 3D model, from the ProductModels collection. */
export interface DeskModel {
  url: string;
  /** Each mesh to recolor, by node name, and the zone it belongs to. */
  parts: { node: string; zone: string }[];
  /** One color per zone for each finish choice. */
  presets: { choiceId: string; zones: Record<string, string> }[];
}

export interface ProductPage {
  /** null when the desk has no model or it couldn't be read: the page keeps its photos. */
  model: DeskModel | null;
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

async function fetchModel(productId: string, slug: string): Promise<DeskModel | null> {
  try {
    const response = await wixFetch("/wix-data/v2/items/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataCollectionId: "ProductModels", query: { filter: { productId }, paging: { limit: 1 } } }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`ProductModels query answered ${response.status}`);
    const { dataItems } = (await response.json()) as { dataItems?: { data?: { modelUrl?: string; parts?: DeskModel["parts"]; presets?: DeskModel["presets"] } }[] };
    const data = dataItems?.[0]?.data;
    return data?.modelUrl && data.parts?.length && data.presets?.length ? { url: data.modelUrl, parts: data.parts, presets: data.presets } : null;
  } catch (error) {
    console.error(`product: could not load the 3D model of ${slug}`, error);
    await posthogServer?.captureExceptionImmediate(error, { properties: { area: "3d", reason: "model_data", product_slug: slug } }).catch(() => {});
    return null;
  }
}

/** Throws as fetchProductBySlug does: the page turns that into a 404 or 500. */
export async function loadProduct(slug: string): Promise<ProductPage> {
  // fetchCategories() never throws: without it there is no eyebrow and no related desks.
  const [product, categories] = await Promise.all([fetchProductBySlug(slug), fetchCategories()]);
  const spaces = SPACES.map((s) => categories.find((c) => c.slug === s)).filter((c) => c !== undefined);
  const main = product.breadcrumbs.at(-1)?.id;
  const space = spaces.find((c) => c.id === main) ?? spaces.find((c) => product.categoryIds.includes(c.id)) ?? null;

  const [model, ...lists] = await Promise.all([
    fetchModel(product.id, slug),
    ...[space, categories.find((c) => c.slug === "popular")].map(async (category) => {
      if (!category) return [];
      try {
        const desks = await fetchProductsByCategory(category.id);
        return desks.sort((a, b) => a.name.localeCompare(b.name));
      } catch (error) {
        console.error(`product: could not load ${category.slug}`, error);
        return [];
      }
    }),
  ]);
  const related = new Map(lists.flat().filter((desk) => desk.id !== product.id).map((desk) => [desk.id, desk]));

  const section = (title: string) => product.infoSections.find((s) => s.title === title)?.html ?? "";
  return {
    product,
    model,
    space: space && { slug: space.slug, name: space.name },
    paragraphs: blocks(product.descriptionHtml),
    features: blocks(section("Features")),
    materials: blocks(section("Materials")).join(" "),
    care: blocks(section("Care")).join(" "),
    related: [...related.values()].slice(0, RELATED),
  };
}
