import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { orders, orderItems, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getMarketplaceProducts } from "@/lib/data/marketplace";
import { getSession, hashPassword } from "@/lib/auth/session";
import { calculateCommissionKobo } from "@/lib/format";

const checkoutSchema = z.object({
  email: z.string().email(),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    phone: z.string().min(5),
    street: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(2),
  }),
  items: z
    .array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid checkout payload." }, { status: 400 });
    }

    const catalog = await getMarketplaceProducts();
    let totalKobo = 0;

    const lineItems = parsed.data.items.map((reqItem) => {
      const product = catalog.find((p) => p.id === reqItem.productId);
      if (!product) {
        throw new Error(`Product ${reqItem.productId} not found.`);
      }
      if (product.stockQty < reqItem.quantity) {
        throw new Error(`Insufficient stock for ${product.title}.`);
      }
      const lineTotal = product.priceKobo * reqItem.quantity;
      totalKobo += lineTotal;
      return {
        productId: product.id,
        vendorId: product.vendorId,
        quantity: reqItem.quantity,
        unitPriceKobo: product.priceKobo,
        commissionKobo: calculateCommissionKobo(lineTotal, 7.5),
      };
    });

    const reference = `HM-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    // Persist order in PostgreSQL when configured
    if (isDatabaseConfigured()) {
      try {
        const session = await getSession();
        let buyerId = session?.userId;

        if (!buyerId) {
          const email = parsed.data.email.toLowerCase().trim();
          const [existing] = await db.select().from(users).where(eq(users.email, email));
          if (existing) {
            buyerId = existing.id;
          } else {
            const [guest] = await db
              .insert(users)
              .values({
                email,
                name: parsed.data.shippingAddress.fullName,
                phone: parsed.data.shippingAddress.phone,
                passwordHash: await hashPassword(crypto.randomUUID()),
                role: "buyer",
              })
              .returning();
            buyerId = guest.id;
          }
        }

        await db.transaction(async (tx) => {
          const [createdOrder] = await tx
            .insert(orders)
            .values({
              buyerId,
              totalKobo,
              status: "pending_payment",
              shippingAddress: parsed.data.shippingAddress,
              paystackReference: reference,
            })
            .returning();

          await tx.insert(orderItems).values(
            lineItems.map((li) => ({
              orderId: createdOrder.id,
              vendorId: li.vendorId,
              productId: li.productId,
              quantity: li.quantity,
              unitPriceKobo: li.unitPriceKobo,
              commissionKobo: li.commissionKobo,
              fulfillmentStatus: "pending" as const,
            }))
          );
        });
      } catch (dbErr) {
        console.error("Order DB persistence warning:", dbErr);
      }
    }

    const paystackKey = process.env.PAYSTACK_SECRET_KEY;

    if (paystackKey && !paystackKey.includes("replace_me")) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: parsed.data.email,
          amount: totalKobo,
          reference,
          callback_url: `${appUrl}/orders/${reference}`,
          metadata: {
            lineItemsCount: lineItems.length,
            shippingAddress: parsed.data.shippingAddress,
          },
        }),
      });

      const paystackData = await paystackRes.json();
      if (!paystackRes.ok || !paystackData.status) {
        return NextResponse.json(
          { error: paystackData.message ?? "Paystack initialization failed." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        reference,
        totalKobo,
        authorizationUrl: paystackData.data.authorization_url,
      });
    }

    return NextResponse.json({
      reference,
      totalKobo,
      mode: "sandbox_simulated",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
