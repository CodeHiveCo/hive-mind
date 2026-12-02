if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // .env may not exist if env vars are already injected
  }
}

import {
  users,
  vendors,
  stores,
  storePages,
  categories,
  products,
  subscriptionPlans,
  addons,
  supportTickets,
  ticketMessages,
} from "./schema";
import { hashPassword } from "../lib/auth/session";
import { DEMO_CATEGORIES, DEMO_PLANS, DEMO_ADDONS, DEMO_STORES, DEMO_PRODUCTS } from "../lib/demo-data";

async function seed() {
  const { db } = await import("./index");
  console.log("Seeding HiveMind Marketplace database...");

  const passwordHash = await hashPassword("demo1234");

  const seedUsers = [
    { email: "buyer@hivemind.ng", name: "Tunde Bakare", role: "buyer" as const, passwordHash },
    { email: "vendor@hivemind.ng", name: "Zuri Lagos Atelier", role: "vendor" as const, passwordHash },
    { email: "vendor2@hivemind.ng", name: "Abuja Tech Hub", role: "vendor" as const, passwordHash },
    { email: "admin@hivemind.ng", name: "Jesse (Admin)", role: "admin" as const, passwordHash },
    { email: "support@hivemind.ng", name: "Amaka (Support)", role: "support" as const, passwordHash },
  ];

  const insertedUsers = await db
    .insert(users)
    .values(seedUsers)
    .onConflictDoNothing({ target: users.email })
    .returning();

  const allUsers = insertedUsers.length > 0 ? insertedUsers : await db.select().from(users);
  const vendor1User = allUsers.find((u) => u.email === "vendor@hivemind.ng");
  const vendor2User = allUsers.find((u) => u.email === "vendor2@hivemind.ng");
  const buyerUser = allUsers.find((u) => u.email === "buyer@hivemind.ng");

  // Categories
  await db
    .insert(categories)
    .values(DEMO_CATEGORIES.map((c) => ({ name: c.name, slug: c.slug })))
    .onConflictDoNothing({ target: categories.slug });

  const dbCategories = await db.select().from(categories);
  const catByName = new Map(dbCategories.map((c) => [c.name, c.id]));

  // Subscription plans
  for (const plan of DEMO_PLANS) {
    await db
      .insert(subscriptionPlans)
      .values({
        code: plan.code,
        name: plan.name,
        priceKoboMonthly: plan.priceKoboMonthly,
        featureLimits: {
          maxProducts: plan.code === "free" ? 10 : plan.code === "basic" ? 100 : 10000,
          allowedBlocks:
            plan.code === "free"
              ? ["hero_banner", "featured_products"]
              : ["hero_banner", "featured_products", "rich_text_about", "contact_info", "custom_faq"],
          customSeo: plan.code === "pro",
          analyticsTier: plan.code === "pro" ? "pro" : "basic",
        },
      })
      .onConflictDoNothing({ target: subscriptionPlans.code });
  }

  // Add-ons
  for (const addon of DEMO_ADDONS) {
    await db
      .insert(addons)
      .values({
        code: addon.code,
        name: addon.name,
        description: addon.description,
        kind: addon.kind,
        priceKobo: addon.priceKobo,
        billingType: addon.billingType,
      })
      .onConflictDoNothing({ target: addons.code });
  }

  // Vendors, Stores, Pages, Products
  const vendorPairs = [
    { user: vendor1User, store: DEMO_STORES[0], businessName: "Zuri Lagos Atelier", city: "Lekki", state: "Lagos" },
    { user: vendor2User, store: DEMO_STORES[1], businessName: "Abuja Tech Hub", city: "Wuse II", state: "FCT Abuja" },
  ];

  for (const pair of vendorPairs) {
    if (!pair.user || !pair.store) continue;

    const existingStores = await db.select().from(stores);
    let dbStore = existingStores.find((s) => s.slug === pair.store.slug);

    if (!dbStore) {
      const [dbVendor] = await db
        .insert(vendors)
        .values({
          userId: pair.user.id,
          businessName: pair.businessName,
          status: "approved",
          kycData: { city: pair.city, state: pair.state },
          approvedAt: new Date(),
        })
        .returning();

      [dbStore] = await db
        .insert(stores)
        .values({
          vendorId: dbVendor.id,
          slug: pair.store.slug,
          name: pair.store.name,
          tagline: pair.store.tagline,
          themeConfig: pair.store.themeConfig,
          seoConfig: pair.store.seoConfig,
          isPublished: true,
        })
        .returning();

      await db
        .insert(storePages)
        .values({
          storeId: dbStore.id,
          slug: "home",
          title: "Home",
          sections: pair.store.sections as unknown as Record<string, unknown>[],
          isPublished: true,
        })
        .onConflictDoNothing();

      const matchingProducts = DEMO_PRODUCTS.filter((p) => p.storeSlug === pair.store.slug);
      for (const prod of matchingProducts) {
        await db
          .insert(products)
          .values({
            vendorId: dbVendor.id,
            categoryId: catByName.get(prod.categoryName) ?? null,
            title: prod.title,
            slug: prod.slug,
            description: prod.description,
            priceKobo: prod.priceKobo,
            stockQty: prod.stockQty,
            images: prod.images,
            status: "active",
          })
          .onConflictDoNothing({ target: products.slug });
      }
    }
  }

  // Sample support ticket
  if (buyerUser) {
    const existingTickets = await db.select().from(supportTickets);
    if (existingTickets.length === 0) {
      const [ticket] = await db
        .insert(supportTickets)
        .values({
          reporterId: buyerUser.id,
          subject: "Delivery ETA inquiry for recent order",
          status: "in_progress",
          priority: "medium",
        })
        .returning();

      await db.insert(ticketMessages).values({
        ticketId: ticket.id,
        authorId: buyerUser.id,
        isInternalNote: false,
        body: "Hi, when will my Lagos order be dispatched?",
      });
    }
  }

  console.log("Seed completed.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
