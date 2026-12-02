import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { products, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const moderateProductSchema = z.object({
  productId: z.string(),
  status: z.enum(["active", "flagged", "archived"]),
});

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = moderateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        await db.transaction(async (tx) => {
          await tx
            .update(products)
            .set({ status: parsed.data.status })
            .where(eq(products.id, parsed.data.productId));

          await tx.insert(auditLogs).values({
            actorId: session.userId,
            action: `product.${parsed.data.status}`,
            targetType: "product",
            targetId: parsed.data.productId,
            metadata: { status: parsed.data.status },
          });
        });
        return NextResponse.json({ ok: true });
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Moderation failed." }, { status: 500 });
  }
}
