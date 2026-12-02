import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { products, vendors, stores, vendorSubscriptions, subscriptionPlans } from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_PRODUCTS } from "@/lib/demo-data";
import { slugify } from "@/lib/format";

const createProductSchema = z.object({
  title: z.string().min(2).max(140),
  description: z.string().min(4).max(2000).default("Added from Vendor Workspace."),
  priceNaira: z.number().positive(),
  stockQty: z.number().int().min(0).default(10),
  imageUrl: z.string().optional(),
});

const updateProductSchema = z.object({
  productId: z.string(),
  title: z.string().min(2).max(140).optional(),
  description: z.string().min(4).max(2000).optional(),
  priceNaira: z.number().positive().optional(),
  stockQty: z.number().int().min(0).optional(),
  status: z.enum(["draft", "active", "archived"]).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isDatabaseConfigured()) {
    try {
      const [vendor] = await db
        .select()
        .from(vendors)
        .where(eq(vendors.userId, session.userId));

      if (vendor) {
        const rows = await db
          .select()
          .from(products)
          .where(eq(products.vendorId, vendor.id))
          .orderBy(desc(products.createdAt));
        return NextResponse.json({ products: rows });
      }
    } catch {
      // Fallback below
    }
  }

  return NextResponse.json({
    products: DEMO_PRODUCTS.filter((p) => p.vendorId === "ven-1"),
    mode: "demo",
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid product data." }, { status: 400 });
    }

    const priceKobo = Math.round(parsed.data.priceNaira * 100);
    const images = [parsed.data.imageUrl || "/images/products/adire-set.jpg"];
    const slug = `${slugify(parsed.data.title)}-${Date.now().toString().slice(-4)}`;

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          // Enforce subscription maxProducts limit
          const [sub] = await db
            .select({ maxProducts: subscriptionPlans.featureLimits })
            .from(vendorSubscriptions)
            .innerJoin(subscriptionPlans, eq(vendorSubscriptions.planId, subscriptionPlans.id))
            .where(eq(vendorSubscriptions.vendorId, vendor.id));

          const existing = await db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.vendorId, vendor.id));

          const maxAllowed = sub?.maxProducts?.maxProducts ?? 100;
          if (existing.length >= maxAllowed) {
            return NextResponse.json(
              { error: `Plan limit reached (${maxAllowed} products). Upgrade your plan to add more.` },
              { status: 403 }
            );
          }

          const [store] = await db
            .select()
            .from(stores)
            .where(eq(stores.vendorId, vendor.id));

          const [created] = await db
            .insert(products)
            .values({
              vendorId: vendor.id,
              title: parsed.data.title,
              slug,
              description: parsed.data.description,
              priceKobo,
              stockQty: parsed.data.stockQty,
              images,
              status: "active",
            })
            .returning();

          return NextResponse.json(
            {
              product: {
                ...created,
                storeName: store?.name ?? vendor.businessName,
                storeSlug: store?.slug ?? "store",
                categoryName: "General",
              },
            },
            { status: 201 }
          );
        }
      } catch {
        // Fallback below
      }
    }

    return NextResponse.json(
      {
        product: {
          id: `prod-${Date.now()}`,
          vendorId: "ven-1",
          categoryId: "cat-1",
          categoryName: "Fashion & Apparel",
          storeSlug: "zuri-lagos",
          storeName: "Zuri Lagos Atelier",
          title: parsed.data.title,
          slug,
          description: parsed.data.description,
          priceKobo,
          stockQty: parsed.data.stockQty,
          images,
          status: "active",
        },
        mode: "demo",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid product update." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          const updates: Partial<typeof products.$inferInsert> = {};
          if (parsed.data.title !== undefined) updates.title = parsed.data.title;
          if (parsed.data.description !== undefined) updates.description = parsed.data.description;
          if (parsed.data.priceNaira !== undefined) {
            updates.priceKobo = Math.round(parsed.data.priceNaira * 100);
          }
          if (parsed.data.stockQty !== undefined) updates.stockQty = parsed.data.stockQty;
          if (parsed.data.status !== undefined) updates.status = parsed.data.status;

          const [updated] = await db
            .update(products)
            .set(updates)
            .where(and(eq(products.id, parsed.data.productId), eq(products.vendorId, vendor.id)))
            .returning();

          return NextResponse.json({ product: updated });
        }
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "Missing productId." }, { status: 400 });
  }

  if (isDatabaseConfigured()) {
    try {
      const [vendor] = await db
        .select()
        .from(vendors)
        .where(eq(vendors.userId, session.userId));

      if (vendor) {
        await db
          .delete(products)
          .where(and(eq(products.id, productId), eq(products.vendorId, vendor.id)));
        return NextResponse.json({ ok: true });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({ ok: true, mode: "demo" });
}
