import crypto from "crypto";
import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import { orders, orderItems, products, vendorSubscriptions, notifications } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET ?? process.env.PAYSTACK_SECRET_KEY ?? "";

  if (secret && !secret.includes("replace_me")) {
    const expected = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
    if (signature !== expected) {
      return NextResponse.json({ error: "Invalid Paystack signature." }, { status: 401 });
    }
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      data?: { reference?: string; subscription_code?: string };
    };

    if (!isDatabaseConfigured()) {
      return NextResponse.json({ received: true, mode: "demo" });
    }

    if (event.event === "charge.success" && event.data?.reference) {
      const ref = event.data.reference;

      await db.transaction(async (tx) => {
        const [order] = await tx
          .select()
          .from(orders)
          .where(eq(orders.paystackReference, ref));

        if (!order || order.status === "paid") return;

        await tx
          .update(orders)
          .set({ status: "paid" })
          .where(eq(orders.id, order.id));

        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        for (const item of items) {
          await tx
            .update(products)
            .set({
              stockQty: sql`GREATEST(${products.stockQty} - ${item.quantity}, 0)`,
            })
            .where(eq(products.id, item.productId));
        }

        await tx.insert(notifications).values({
          userId: order.buyerId,
          type: "order_update",
          title: `Payment confirmed for ${ref}`,
          body: "Your Paystack payment was verified and the vendor has been notified to pack your order.",
          href: `/orders/${ref}`,
        });
      });
    }

    // Phase 3: Paystack Subscription Lifecycle Webhooks
    if (event.data?.subscription_code) {
      const subCode = event.data.subscription_code;
      if (event.event === "subscription.create") {
        await db
          .update(vendorSubscriptions)
          .set({ status: "active" })
          .where(eq(vendorSubscriptions.paystackSubscriptionCode, subCode));
      } else if (event.event === "invoice.payment_failed") {
        await db
          .update(vendorSubscriptions)
          .set({ status: "past_due" })
          .where(eq(vendorSubscriptions.paystackSubscriptionCode, subCode));
      } else if (event.event === "subscription.disable") {
        await db
          .update(vendorSubscriptions)
          .set({ status: "cancelled" })
          .where(eq(vendorSubscriptions.paystackSubscriptionCode, subCode));
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
}
