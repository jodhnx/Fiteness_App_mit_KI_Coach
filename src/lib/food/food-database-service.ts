import type { FoodCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { FoodProduct } from "@/lib/food/food-product-types";
import { fetchOffProductByCode } from "@/lib/food/open-food-facts-client";
import { safePrisma } from "@/lib/prisma-safe";
import { normalizeCatalogText } from "@/lib/catalog-search";
import { expandFoodSearchTerms } from "@/lib/food/food-synonyms";

const foodSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  category: true,
  calories: true,
  proteinG: true,
  carbsG: true,
  fatG: true,
  fiberG: true,
  servingG: true,
  barcode: true,
  offCode: true,
  imageUrl: true,
  dataSource: true,
} as const;

function slugify(parts: string[]) {
  return parts
    .join("-")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 110);
}

function offCategoryToEnum(cat?: string): FoodCategory {
  const c = (cat ?? "").toLowerCase();
  if (c.includes("meat") || c.includes("fleisch")) return "MEAT";
  if (c.includes("fish") || c.includes("fisch")) return "FISH";
  if (c.includes("milk") || c.includes("dairy") || c.includes("milch")) return "DAIRY";
  if (c.includes("fruit") || c.includes("obst")) return "FRUIT";
  if (c.includes("vegetable") || c.includes("gemuse")) return "VEGETABLES";
  if (c.includes("beverage") || c.includes("drink")) return "DRINKS";
  if (c.includes("snack") || c.includes("sweet")) return "SWEETS";
  return "OTHER";
}

export function mapDbFoodToProduct(row: {
  id: string;
  name: string;
  brand: string | null;
  category: FoodCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  servingG: number;
  barcode: string | null;
  offCode: string | null;
  imageUrl: string | null;
  dataSource: string;
}): FoodProduct {
  return {
    id: row.id,
    offCode: row.offCode ?? undefined,
    barcode: row.barcode,
    name: row.name,
    brand: row.brand,
    calories: row.calories,
    proteinG: row.proteinG,
    carbsG: row.carbsG,
    fatG: row.fatG,
    fiberG: row.fiberG,
    servingG: row.servingG,
    imageUrl: row.imageUrl,
    category: row.category,
    source: row.dataSource === "openfoodfacts" ? "openfoodfacts" : "local",
  };
}

const foodSelectMinimal = {
  id: true,
  name: true,
  brand: true,
  category: true,
  calories: true,
  proteinG: true,
  carbsG: true,
  fatG: true,
  fiberG: true,
  servingG: true,
  barcode: true,
  offCode: true,
} as const;

export async function searchLocalFoods(
  userId: string,
  query: string,
  limit = 15
): Promise<FoodProduct[]> {
  const q = query.trim();
  if (!q) return [];
  const terms = expandFoodSearchTerms(q, "AT").slice(0, 6);
  const termClauses = terms.map((term) => {
    const normalized = normalizeCatalogText(term);
    return {
      OR: [
        { name: { contains: term, mode: "insensitive" as const } },
        { brand: { contains: term, mode: "insensitive" as const } },
        { barcode: term },
        { catalogMeta: { searchText: { contains: normalized } } },
      ],
    };
  });
  const where = {
    AND: [{ OR: [{ userId: null }, { userId }] }, { OR: termClauses }],
  };

  try {
    const rows = await prisma.foodItem.findMany({
      where,
      select: foodSelectMinimal,
      take: Math.min(Math.max(limit * 3, limit), 80),
      orderBy: { name: "asc" },
    });
    const needle = normalizeCatalogText(q);
    return rows
      .map((row) =>
        mapDbFoodToProduct({
          ...row,
          imageUrl: null,
          dataSource: "local",
        })
      )
      .sort((a, b) => {
        const an = normalizeCatalogText(a.name);
        const bn = normalizeCatalogText(b.name);
        const as = an === needle ? 0 : an.startsWith(needle) ? 1 : 2;
        const bs = bn === needle ? 0 : bn.startsWith(needle) ? 1 : 2;
        return as - bs || a.name.localeCompare(b.name, "de");
      })
      .slice(0, limit);
  } catch (e) {
    console.error("[food-database] search failed", e);
    return [];
  }
}

/**
 * Own private copy for the caller, used when the barcode/offCode is already
 * held by another user's private row. `barcode` and `offCode` are globally
 * unique, so the copy is stored without them. The slug is deterministic so
 * repeated scans update the same row instead of creating duplicates.
 */
async function upsertPrivateFoodCopy(
  product: FoodProduct,
  ownerUserId: string,
  offCode: string | null
): Promise<FoodProduct> {
  const slug = slugify([
    "user",
    ownerUserId,
    offCode ?? product.name,
    product.brand ?? "",
  ]);
  const row = await prisma.foodItem.upsert({
    where: { slug },
    create: {
      slug,
      name: product.name,
      brand: product.brand,
      category: offCategoryToEnum(product.category),
      calories: product.calories,
      proteinG: product.proteinG,
      carbsG: product.carbsG,
      fatG: product.fatG,
      fiberG: product.fiberG,
      servingG: product.servingG,
      barcode: null,
      offCode: null,
      imageUrl: product.imageUrl,
      dataSource: "user",
      userId: ownerUserId,
    },
    update: {
      name: product.name,
      brand: product.brand,
      calories: product.calories,
      proteinG: product.proteinG,
      carbsG: product.carbsG,
      fatG: product.fatG,
      fiberG: product.fiberG,
      servingG: product.servingG,
      imageUrl: product.imageUrl,
    },
    select: foodSelect,
  });
  return mapDbFoodToProduct(row);
}

export async function upsertFoodFromProduct(
  product: FoodProduct,
  ownerUserId: string
): Promise<FoodProduct> {
  const offCode = product.offCode ?? product.barcode ?? null;
  if (offCode) {
    const existing = await prisma.foodItem.findFirst({
      where: { OR: [{ offCode }, { barcode: offCode }] },
      select: { id: true, userId: true },
    });
    if (existing) {
      // Never overwrite another user's private food item.
      if (existing.userId !== null && existing.userId !== ownerUserId) {
        return upsertPrivateFoodCopy(product, ownerUserId, offCode);
      }
      const updated = await prisma.foodItem.update({
        where: { id: existing.id },
        data: {
          name: product.name,
          brand: product.brand,
          calories: product.calories,
          proteinG: product.proteinG,
          carbsG: product.carbsG,
          fatG: product.fatG,
          fiberG: product.fiberG,
          servingG: product.servingG,
          imageUrl: product.imageUrl,
          dataSource: "openfoodfacts",
        },
        select: foodSelect,
      });
      return mapDbFoodToProduct(updated);
    }
  }

  const slug = slugify([
    "off",
    offCode ?? product.name,
    product.brand ?? "",
  ]);
  const created = await prisma.foodItem.upsert({
    where: { slug },
    create: {
      slug,
      name: product.name,
      brand: product.brand,
      category: offCategoryToEnum(product.category),
      calories: product.calories,
      proteinG: product.proteinG,
      carbsG: product.carbsG,
      fatG: product.fatG,
      fiberG: product.fiberG,
      servingG: product.servingG,
      barcode: offCode,
      offCode,
      imageUrl: product.imageUrl,
      dataSource: product.source === "openfoodfacts" ? "openfoodfacts" : "local",
    },
    update: {
      name: product.name,
      brand: product.brand,
      calories: product.calories,
      proteinG: product.proteinG,
      carbsG: product.carbsG,
      fatG: product.fatG,
      fiberG: product.fiberG,
      servingG: product.servingG,
      imageUrl: product.imageUrl,
      offCode,
      barcode: offCode,
      dataSource:
        product.source === "openfoodfacts" && offCode ? "openfoodfacts" : "local",
    },
    select: foodSelect,
  });
  return mapDbFoodToProduct(created);
}

export async function importOffProductByCode(
  code: string,
  ownerUserId: string
): Promise<{
  product: FoodProduct | null;
  error?: string;
}> {
  const normalized = code.replace(/\D/g, "");

  // Local DB first — avoid OFF round-trip for known barcodes
  try {
    const existing = await prisma.foodItem.findFirst({
      where: {
        AND: [
          { OR: [{ barcode: normalized }, { offCode: normalized }] },
          { OR: [{ userId: null }, { userId: ownerUserId }] },
        ],
      },
      select: foodSelect,
    });
    if (existing) {
      return { product: mapDbFoodToProduct(existing) };
    }
  } catch {
    /* fall through to OFF */
  }

  const { product, error } = await fetchOffProductByCode(normalized);
  if (!product) return { product: null, error };
  const saved = await upsertFoodFromProduct(product, ownerUserId);
  return { product: saved };
}

export async function recordSearchQuery(userId: string, query: string) {
  const q = query.trim().slice(0, 120);
  if (q.length < 2) return;
  await safePrisma(
    async () => {
      await prisma.foodSearchHistory.create({
        data: { userId, query: q },
      });
      const old = await prisma.foodSearchHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip: 30,
        select: { id: true },
      });
      if (old.length > 0) {
        await prisma.foodSearchHistory.deleteMany({
          where: { id: { in: old.map((o) => o.id) } },
        });
      }
    },
    undefined,
    { logLabel: "recordSearchQuery" }
  );
}

export async function getRecentSearchQueries(userId: string, limit = 8): Promise<string[]> {
  try {
    const rows = await prisma.foodSearchHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit * 3,
      select: { query: true },
    });
    const seen = new Set<string>();
    const out: string[] = [];
    for (const r of rows) {
      const key = r.query.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r.query);
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}
