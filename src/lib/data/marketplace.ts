import { db, isDatabaseConfigured } from "@/db";
import { categories, products, stores, vendors, storePages } from "@/db/schema";
import { eq, ilike, and, gte, lte, desc } from "drizzle-orm";
import {
  DEMO_CATEGORIES,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_STORES,
  DEMO_TICKETS,
  DEMO_VENDORS,
  type DemoCategory,
  type DemoProduct,
  type DemoStore,
} from "@/lib/demo-data";

export interface ProductFilter {
  q?: string;
  category?: string;
  vendor?: string;
  minPriceNaira?: number;
  maxPriceNaira?: number;
}

function hasDatabaseUrl(): boolean {
  return isDatabaseConfigured();
}

export async function getCategories(): Promise<DemoCategory[]> {
  if (!hasDatabaseUrl()) return DEMO_CATEGORIES;
  try {
    const rows = await db.select().from(categories);
    return rows.length > 0 ? rows : DEMO_CATEGORIES;
  } catch {
    return DEMO_CATEGORIES;
  }
}

export async function getMarketplaceProducts(filter: ProductFilter = {}): Promise<DemoProduct[]> {
  if (hasDatabaseUrl()) {
    try {
      const conditions = [
        eq(products.status, "active"),
        eq(vendors.status, "approved"),
        eq(stores.isPublished, true),
      ];
      if (filter.q) conditions.push(ilike(products.title, `%${filter.q}%`));
      if (filter.minPriceNaira !== undefined) conditions.push(gte(products.priceKobo, filter.minPriceNaira * 100));
      if (filter.maxPriceNaira !== undefined) conditions.push(lte(products.priceKobo, filter.maxPriceNaira * 100));

      const rows = await db
        .select({
          id: products.id,
          vendorId: products.vendorId,
          categoryId: products.categoryId,
          title: products.title,
          slug: products.slug,
          description: products.description,
          priceKobo: products.priceKobo,
          stockQty: products.stockQty,
          images: products.images,
          status: products.status,
          storeName: stores.name,
          storeSlug: stores.slug,
          categoryName: categories.name,
          categorySlug: categories.slug,
        })
        .from(products)
        .innerJoin(vendors, eq(products.vendorId, vendors.id))
        .innerJoin(stores, eq(stores.vendorId, vendors.id))
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .where(and(...conditions))
        .orderBy(desc(products.createdAt));

      if (rows.length > 0) {
        return rows
          .filter((r) => (!filter.category || r.categorySlug === filter.category) && (!filter.vendor || r.storeSlug === filter.vendor))
          .map((r) => ({
            id: r.id,
            vendorId: r.vendorId,
            categoryId: r.categoryId ?? "",
            categoryName: r.categoryName ?? "General",
            storeSlug: r.storeSlug,
            storeName: r.storeName,
            title: r.title,
            slug: r.slug,
            description: r.description,
            priceKobo: r.priceKobo,
            stockQty: r.stockQty,
            images: r.images ?? [],
            status: r.status,
          }));
      }
    } catch {
      // Fall back to demo catalog when DB is not yet migrated
    }
  }

  return DEMO_PRODUCTS.filter((p) => {
    if (p.status !== "active") return false;
    const vendor = DEMO_VENDORS.find((v) => v.id === p.vendorId);
    const store = DEMO_STORES.find((s) => s.vendorId === p.vendorId);
    if (!vendor || vendor.status !== "approved" || !store?.isPublished) return false;
    if (filter.q) {
      const q = filter.q.toLowerCase();
      if (!p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q) && !p.storeName.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (filter.category) {
      const cat = DEMO_CATEGORIES.find((c) => c.slug === filter.category);
      if (cat && p.categoryId !== cat.id) return false;
    }
    if (filter.vendor && p.storeSlug !== filter.vendor) return false;
    if (filter.minPriceNaira !== undefined && p.priceKobo < filter.minPriceNaira * 100) return false;
    if (filter.maxPriceNaira !== undefined && p.priceKobo > filter.maxPriceNaira * 100) return false;
    return true;
  });
}

export async function getProductBySlug(slug: string): Promise<DemoProduct | null> {
  const all = await getMarketplaceProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getStoreBySlug(slug: string): Promise<{
  store: DemoStore;
  products: DemoProduct[];
  vendorVerified: boolean;
} | null> {
  if (hasDatabaseUrl()) {
    try {
      const [row] = await db
        .select()
        .from(stores)
        .innerJoin(vendors, eq(stores.vendorId, vendors.id))
        .where(
          and(
            eq(stores.slug, slug),
            eq(vendors.status, "approved"),
            eq(stores.isPublished, true)
          )
        );

      if (row) {
        const [homePage] = await db
          .select()
          .from(storePages)
          .where(and(eq(storePages.storeId, row.stores.id), eq(storePages.slug, "home")));

        const storeProducts = await getMarketplaceProducts({ vendor: slug });
        return {
          store: {
            id: row.stores.id,
            vendorId: row.stores.vendorId,
            slug: row.stores.slug,
            name: row.stores.name,
            tagline: row.stores.tagline ?? "",
            logoUrl: row.stores.logoUrl,
            themeConfig: row.stores.themeConfig,
            seoConfig: row.stores.seoConfig,
            isPublished: row.stores.isPublished,
            sections: (homePage?.sections ?? []) as DemoStore["sections"],
          },
          products: storeProducts,
          vendorVerified: row.vendors.status === "approved",
        };
      }
    } catch {
      // Fallback
    }
  }

  const store = DEMO_STORES.find((s) => s.slug === slug);
  if (!store || !store.isPublished) return null;
  const vendor = DEMO_VENDORS.find((v) => v.id === store.vendorId);
  if (!vendor || vendor.status !== "approved") return null;
  const storeProducts = DEMO_PRODUCTS.filter((p) => p.storeSlug === slug && p.status === "active");
  return {
    store,
    products: storeProducts,
    vendorVerified: vendor?.verified ?? false,
  };
}

export async function getPublishedStores(): Promise<DemoStore[]> {
  if (hasDatabaseUrl()) {
    try {
      const rows = await db
        .select({ store: stores })
        .from(stores)
        .innerJoin(vendors, eq(stores.vendorId, vendors.id))
        .where(and(eq(stores.isPublished, true), eq(vendors.status, "approved")));

      if (rows.length > 0) {
        return rows.map(({ store: s }) => ({
          id: s.id,
          vendorId: s.vendorId,
          slug: s.slug,
          name: s.name,
          tagline: s.tagline ?? "",
          logoUrl: s.logoUrl,
          themeConfig: s.themeConfig,
          seoConfig: s.seoConfig,
          isPublished: s.isPublished,
          sections: [],
        }));
      }
    } catch {
      // Fallback
    }
  }
  return DEMO_STORES.filter((s) => s.isPublished);
}

export function getDemoAdminData() {
  return {
    vendors: DEMO_VENDORS,
    products: DEMO_PRODUCTS,
    orders: DEMO_ORDERS,
  };
}

export function getDemoSupportData() {
  return {
    tickets: DEMO_TICKETS,
    orders: DEMO_ORDERS,
    vendors: DEMO_VENDORS,
  };
}
