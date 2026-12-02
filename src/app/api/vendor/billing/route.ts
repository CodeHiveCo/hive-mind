import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  vendors,
  subscriptionPlans,
  vendorSubscriptions,
  addons,
  vendorAddons,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const billingActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("select_plan"), planCode: z.enum(["free", "basic", "pro"]) }),
  z.object({
    action: z.literal("toggle_addon"),
    addonCode: z.string(),
    active: z.boolean(),
    config: z.record(z.string(), z.unknown()).optional(),
  }),
  z.object({
    action: z.literal("update_addon_config"),
    addonCode: z.string(),
    config: z.record(z.string(), z.unknown()),
  }),
]);

const PLAN_RANK: Record<string, number> = { free: 0, basic: 1, pro: 2 };

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = billingActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid billing action." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          if (parsed.data.action === "select_plan") {
            const [plan] = await db
              .select()
              .from(subscriptionPlans)
              .where(eq(subscriptionPlans.code, parsed.data.planCode));

            if (plan) {
              const [existing] = await db
                .select()
                .from(vendorSubscriptions)
                .where(eq(vendorSubscriptions.vendorId, vendor.id));

              const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
              if (existing) {
                await db
                  .update(vendorSubscriptions)
                  .set({ planId: plan.id, status: "active", currentPeriodEnd: periodEnd })
                  .where(eq(vendorSubscriptions.id, existing.id));
              } else {
                await db.insert(vendorSubscriptions).values({
                  vendorId: vendor.id,
                  planId: plan.id,
                  status: "active",
                  currentPeriodEnd: periodEnd,
                });
              }

              // Initialize Paystack checkout for paid plans when live key is configured
              const paystackKey = process.env.PAYSTACK_SECRET_KEY;
              if (
                plan.priceKoboMonthly > 0 &&
                paystackKey &&
                !paystackKey.includes("replace_me")
              ) {
                const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
                const res = await fetch("https://api.paystack.co/transaction/initialize", {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${paystackKey}`,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    email: session.email,
                    amount: plan.priceKoboMonthly,
                    callback_url: `${appUrl}/vendor`,
                    metadata: { type: "subscription", vendorId: vendor.id, planCode: plan.code },
                  }),
                });
                const pData = await res.json();
                if (res.ok && pData.status) {
                  return NextResponse.json({
                    ok: true,
                    authorizationUrl: pData.data.authorization_url,
                  });
                }
              }
            }
          } else if (parsed.data.action === "toggle_addon") {
            const [addon] = await db
              .select()
              .from(addons)
              .where(eq(addons.code, parsed.data.addonCode));

            if (addon) {
              // Check compatibilityRules.minPlan
              if (parsed.data.active && addon.compatibilityRules?.minPlan) {
                const [sub] = await db
                  .select({ code: subscriptionPlans.code })
                  .from(vendorSubscriptions)
                  .innerJoin(subscriptionPlans, eq(vendorSubscriptions.planId, subscriptionPlans.id))
                  .where(eq(vendorSubscriptions.vendorId, vendor.id));

                const currentRank = PLAN_RANK[sub?.code ?? "free"] ?? 0;
                const reqRank = PLAN_RANK[addon.compatibilityRules.minPlan] ?? 0;
                if (currentRank < reqRank) {
                  return NextResponse.json(
                    { error: `Requires at least the ${addon.compatibilityRules.minPlan} plan.` },
                    { status: 403 }
                  );
                }
              }

              const [existing] = await db
                .select()
                .from(vendorAddons)
                .where(
                  and(
                    eq(vendorAddons.vendorId, vendor.id),
                    eq(vendorAddons.addonId, addon.id)
                  )
                );

              if (existing) {
                await db
                  .update(vendorAddons)
                  .set({
                    isActive: parsed.data.active,
                    config: parsed.data.config ?? existing.config,
                  })
                  .where(eq(vendorAddons.id, existing.id));
              } else if (parsed.data.active) {
                await db.insert(vendorAddons).values({
                  vendorId: vendor.id,
                  addonId: addon.id,
                  isActive: true,
                  config: parsed.data.config ?? {},
                });
              }
            }
          } else {
            const [addon] = await db
              .select()
              .from(addons)
              .where(eq(addons.code, parsed.data.addonCode));

            if (addon) {
              await db
                .update(vendorAddons)
                .set({ config: parsed.data.config })
                .where(
                  and(
                    eq(vendorAddons.vendorId, vendor.id),
                    eq(vendorAddons.addonId, addon.id)
                  )
                );
            }
          }

          return NextResponse.json({ ok: true });
        }
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Billing update failed." }, { status: 500 });
  }
}
