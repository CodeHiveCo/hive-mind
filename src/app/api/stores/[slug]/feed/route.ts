import { NextResponse } from "next/server";
import { getStoreBySlug } from "@/lib/data/marketplace";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const data = await getStoreBySlug(slug);
  if (!data) {
    return NextResponse.json({ error: "Store not found." }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const catalog = data.products.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    availability: p.stockQty > 0 ? "in stock" : "out of stock",
    condition: "new",
    price: `${(p.priceKobo / 100).toFixed(2)} NGN`,
    link: `${baseUrl}/products/${p.slug}`,
    image_link: `${baseUrl}${p.images[0] || "/images/products/adire-set.jpg"}`,
    brand: data.store.name,
  }));

  return NextResponse.json({
    store: data.store.name,
    slug: data.store.slug,
    format: "meta_tiktok_catalog_v1",
    count: catalog.length,
    items: catalog,
  });
}
