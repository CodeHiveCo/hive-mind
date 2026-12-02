import type { MetadataRoute } from "next";
import { getMarketplaceProducts, getPublishedStores } from "@/lib/data/marketplace";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const [products, stores] = await Promise.all([
    getMarketplaceProducts(),
    getPublishedStores(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/search`, changeFrequency: "daily", priority: 0.9 },
  ];

  const storeRoutes: MetadataRoute.Sitemap = stores.map((s) => ({
    url: `${baseUrl}/store/${s.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...storeRoutes, ...productRoutes];
}
