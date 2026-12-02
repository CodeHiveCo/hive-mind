import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { setSessionCookie, verifyPassword, type UserRole } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const DEMO_ACCOUNTS: Record<string, { userId: string; name: string; role: UserRole }> = {
  "buyer@hivemind.ng": { userId: "usr-buyer-1", name: "Tunde Bakare", role: "buyer" },
  "vendor@hivemind.ng": { userId: "usr-vendor-1", name: "Zuri Lagos Atelier", role: "vendor" },
  "admin@hivemind.ng": { userId: "usr-admin-1", name: "Jesse (Admin)", role: "admin" },
  "support@hivemind.ng": { userId: "usr-support-1", name: "Amaka (Support)", role: "support" },
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();

    if (isDatabaseConfigured()) {
      try {
        const [user] = await db.select().from(users).where(eq(users.email, email));
        if (user) {
          const valid = await verifyPassword(parsed.data.password, user.passwordHash);
          if (!valid) {
            return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
          }
          const sessionUser = {
            userId: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          };
          await setSessionCookie(sessionUser);
          return NextResponse.json({ user: sessionUser });
        }
      } catch {
        // Fall through to demo accounts if DB is not reachable
      }
    }

    const demo = DEMO_ACCOUNTS[email];
    if (demo && parsed.data.password === "demo1234") {
      const sessionUser = { ...demo, email };
      await setSessionCookie(sessionUser);
      return NextResponse.json({ user: sessionUser });
    }

    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Failed to sign in." }, { status: 500 });
  }
}
