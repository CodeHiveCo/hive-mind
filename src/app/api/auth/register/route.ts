import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { users, vendors, stores } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, setSessionCookie } from "@/lib/auth/session";
import { slugify } from "@/lib/format";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["buyer", "vendor"]).default("buyer"),
  businessName: z.string().min(2).max(100).optional(),
  logoUrl: z.string().url().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please check your registration details." }, { status: 400 });
    }

    const { name, password, role, businessName, logoUrl } = parsed.data;
    const email = parsed.data.email.toLowerCase().trim();

    if (isDatabaseConfigured()) {
      const [existing] = await db.select().from(users).where(eq(users.email, email));
      if (existing) {
        return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      }

      const passwordHash = await hashPassword(password);
      const [created] = await db
        .insert(users)
        .values({ name, email, passwordHash, role })
        .returning();

      if (role === "vendor") {
        const biz = businessName || `${name} Store`;
        const [vendor] = await db
          .insert(vendors)
          .values({ userId: created.id, businessName: biz, status: "pending" })
          .returning();

        await db.insert(stores).values({
          vendorId: vendor.id,
          slug: `${slugify(biz)}-${vendor.id.slice(0, 6)}`,
          name: biz,
          tagline: "New HiveMind store",
          logoUrl: logoUrl ?? null,
          isPublished: false,
        });
      }

      const sessionUser = {
        userId: created.id,
        email: created.email,
        name: created.name,
        role: created.role,
      };
      await setSessionCookie(sessionUser);
      return NextResponse.json({ user: sessionUser }, { status: 201 });
    }

    // Demo mode fallback when no Postgres DB is attached
    const sessionUser = {
      userId: `demo-${Date.now()}`,
      email,
      name,
      role,
    };
    await setSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
