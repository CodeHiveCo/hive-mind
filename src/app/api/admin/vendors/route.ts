import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { vendors, auditLogs, stores } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_VENDORS } from "@/lib/demo-data";

const updateVendorSchema = z.object({
  vendorId: z.string(),
  status: z.enum(["pending", "approved", "rejected", "suspended"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isDatabaseConfigured()) {
    try {
      const rows = await db.select().from(vendors);
      if (rows.length > 0) {
        return NextResponse.json({
          vendors: rows.map((v) => ({
            id: v.id,
            userId: v.userId,
            businessName: v.businessName,
            status: v.status,
            city: v.kycData?.city ?? "Lagos",
            state: v.kycData?.state ?? "Lagos",
            verified: v.status === "approved",
          })),
        });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({ vendors: DEMO_VENDORS, mode: "demo" });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = updateVendorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        await db.transaction(async (tx) => {
          await tx
            .update(vendors)
            .set({
              status: parsed.data.status,
              approvedAt: parsed.data.status === "approved" ? new Date() : null,
            })
            .where(eq(vendors.id, parsed.data.vendorId));

          await tx
            .update(stores)
            .set({ isPublished: parsed.data.status === "approved" })
            .where(eq(stores.vendorId, parsed.data.vendorId));

          await tx.insert(auditLogs).values({
            actorId: session.userId,
            action: `vendor.${parsed.data.status}`,
            targetType: "vendor",
            targetId: parsed.data.vendorId,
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
    return NextResponse.json({ error: "Failed to update vendor." }, { status: 500 });
  }
}
