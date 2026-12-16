import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  users,
  orders,
  vendorFollows,
  reelSaves,
  vendors,
  stores,
  type UserPreferences,
} from "@/db/schema";
import { count, desc, eq } from "drizzle-orm";
import {
  getSession,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth/session";
import { sanitizeText } from "@/lib/rate-limit";

const updateProfileSchema = z.object({
  action: z.literal("update_profile"),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z.string().trim().max(24).optional().nullable(),
  preferences: z
    .object({
      shippingAddress: z
        .object({
          street: z.string().max(180).optional(),
          city: z.string().max(80).optional(),
          state: z.string().max(80).optional(),
          landmark: z.string().max(120).optional(),
          postalCode: z.string().max(20).optional(),
        })
        .optional(),
      notifications: z
        .object({
          orderUpdates: z.boolean().optional(),
          supportReplies: z.boolean().optional(),
          vendorDrops: z.boolean().optional(),
          promotions: z.boolean().optional(),
        })
        .optional(),
      marketplace: z
        .object({
          defaultCity: z.string().max(80).optional(),
          saveCartAcrossSessions: z.boolean().optional(),
        })
        .optional(),
      privacy: z
        .object({
          showActivityOnReels: z.boolean().optional(),
          personalizedFeed: z.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
});

const changePasswordSchema = z.object({
  action: z.literal("change_password"),
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      profile: {
        id: session.userId,
        email: session.email,
        name: session.name,
        phone: "",
        role: session.role,
        preferences: {},
        createdAt: new Date().toISOString(),
      },
      stats: { ordersCount: 0, followingCount: 0, savedReelsCount: 0 },
      followedStores: [],
    });
  }

  try {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        role: users.role,
        preferences: users.preferences,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, session.userId));

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const [[ordersAgg], [followsAgg], [savesAgg], followedStores] =
      await Promise.all([
        db
          .select({ total: count() })
          .from(orders)
          .where(eq(orders.buyerId, session.userId)),
        db
          .select({ total: count() })
          .from(vendorFollows)
          .where(eq(vendorFollows.userId, session.userId)),
        db
          .select({ total: count() })
          .from(reelSaves)
          .where(eq(reelSaves.userId, session.userId)),
        db
          .select({
            vendorId: vendors.id,
            storeName: stores.name,
            storeSlug: stores.slug,
            logoUrl: stores.logoUrl,
            tagline: stores.tagline,
          })
          .from(vendorFollows)
          .innerJoin(vendors, eq(vendorFollows.vendorId, vendors.id))
          .innerJoin(stores, eq(stores.vendorId, vendors.id))
          .where(eq(vendorFollows.userId, session.userId))
          .orderBy(desc(vendorFollows.createdAt))
          .limit(12),
      ]);

    return NextResponse.json({
      profile: user,
      stats: {
        ordersCount: Number(ordersAgg?.total ?? 0),
        followingCount: Number(followsAgg?.total ?? 0),
        savedReelsCount: Number(savesAgg?.total ?? 0),
      },
      followedStores,
    });
  } catch (error) {
    console.error("[profile GET]", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedProfile = updateProfileSchema.safeParse(body);
  if (parsedProfile.success) {
    const cleanName = sanitizeText(parsedProfile.data.name);
    const cleanPhone = parsedProfile.data.phone
      ? sanitizeText(parsedProfile.data.phone)
      : null;

    const incomingPrefs = parsedProfile.data.preferences;
    const sanitizedPrefs: UserPreferences = {
      shippingAddress: {
        street: incomingPrefs?.shippingAddress?.street
          ? sanitizeText(incomingPrefs.shippingAddress.street)
          : "",
        city: incomingPrefs?.shippingAddress?.city
          ? sanitizeText(incomingPrefs.shippingAddress.city)
          : "",
        state: incomingPrefs?.shippingAddress?.state
          ? sanitizeText(incomingPrefs.shippingAddress.state)
          : "",
        landmark: incomingPrefs?.shippingAddress?.landmark
          ? sanitizeText(incomingPrefs.shippingAddress.landmark)
          : "",
        postalCode: incomingPrefs?.shippingAddress?.postalCode
          ? sanitizeText(incomingPrefs.shippingAddress.postalCode)
          : "",
      },
      notifications: {
        orderUpdates: incomingPrefs?.notifications?.orderUpdates ?? true,
        supportReplies: incomingPrefs?.notifications?.supportReplies ?? true,
        vendorDrops: incomingPrefs?.notifications?.vendorDrops ?? true,
        promotions: incomingPrefs?.notifications?.promotions ?? false,
      },
      marketplace: {
        defaultCity: incomingPrefs?.marketplace?.defaultCity
          ? sanitizeText(incomingPrefs.marketplace.defaultCity)
          : "Lagos",
        saveCartAcrossSessions:
          incomingPrefs?.marketplace?.saveCartAcrossSessions ?? true,
      },
      privacy: {
        showActivityOnReels:
          incomingPrefs?.privacy?.showActivityOnReels ?? true,
        personalizedFeed: incomingPrefs?.privacy?.personalizedFeed ?? true,
      },
    };

    try {
      const [updated] = await db
        .update(users)
        .set({
          name: cleanName,
          phone: cleanPhone,
          preferences: sanitizedPrefs,
        })
        .where(eq(users.id, session.userId))
        .returning({
          id: users.id,
          email: users.email,
          name: users.name,
          phone: users.phone,
          role: users.role,
          preferences: users.preferences,
          createdAt: users.createdAt,
        });

      if (!updated) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      if (cleanName !== session.name) {
        await setSessionCookie({
          userId: session.userId,
          email: session.email,
          name: cleanName,
          role: session.role,
        });
      }

      return NextResponse.json({ ok: true, profile: updated });
    } catch (error) {
      console.error("[profile PATCH update]", error);
      return NextResponse.json(
        { error: "Failed to save settings" },
        { status: 500 }
      );
    }
  }

  const parsedPassword = changePasswordSchema.safeParse(body);
  if (parsedPassword.success) {
    try {
      const [user] = await db
        .select({ id: users.id, passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.id, session.userId));

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const valid = await verifyPassword(
        parsedPassword.data.currentPassword,
        user.passwordHash
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }

      const nextHash = await hashPassword(parsedPassword.data.newPassword);
      await db
        .update(users)
        .set({ passwordHash: nextHash })
        .where(eq(users.id, session.userId));

      return NextResponse.json({
        ok: true,
        message: "Password updated successfully.",
      });
    } catch (error) {
      console.error("[profile PATCH password]", error);
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    {
      error:
        parsedProfile.error?.issues[0]?.message ??
        parsedPassword.error?.issues[0]?.message ??
        "Invalid request",
    },
    { status: 400 }
  );
}
