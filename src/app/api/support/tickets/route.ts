import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { supportTickets, ticketMessages, users, orders, vendors, notifications } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_ORDERS, DEMO_TICKETS, DEMO_VENDORS } from "@/lib/demo-data";

const addMessageSchema = z.object({
  ticketId: z.string(),
  body: z.string().min(1).max(2000),
  isInternalNote: z.boolean().default(true),
});

const createTicketSchema = z.object({
  subject: z.string().min(3).max(160),
  body: z.string().min(5).max(2000),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

const updateStatusSchema = z.object({
  ticketId: z.string(),
  status: z.enum(["open", "in_progress", "escalated", "resolved", "closed"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "support" && session.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isDatabaseConfigured()) {
    try {
      const tickets = await db
        .select({
          id: supportTickets.id,
          subject: supportTickets.subject,
          status: supportTickets.status,
          priority: supportTickets.priority,
          orderId: supportTickets.orderId,
          updatedAt: supportTickets.updatedAt,
          reporterName: users.name,
          reporterEmail: users.email,
        })
        .from(supportTickets)
        .innerJoin(users, eq(supportTickets.reporterId, users.id))
        .orderBy(desc(supportTickets.updatedAt));

      if (tickets.length > 0) {
        const allMsgs = await db
          .select({
            id: ticketMessages.id,
            ticketId: ticketMessages.ticketId,
            isInternalNote: ticketMessages.isInternalNote,
            body: ticketMessages.body,
            createdAt: ticketMessages.createdAt,
            authorName: users.name,
          })
          .from(ticketMessages)
          .innerJoin(users, eq(ticketMessages.authorId, users.id));

        const [allOrders, allVendors] = await Promise.all([
          db.select().from(orders).orderBy(desc(orders.createdAt)),
          db.select().from(vendors),
        ]);

        return NextResponse.json({
          tickets: tickets.map((t) => ({
            ...t,
            orderId: t.orderId ?? undefined,
            updatedAt: t.updatedAt.toISOString(),
            messages: allMsgs
              .filter((m) => m.ticketId === t.id)
              .map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
          })),
          orders: allOrders.slice(0, 20),
          vendors: allVendors.map((v) => ({
            id: v.id,
            businessName: v.businessName,
            status: v.status,
          })),
        });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({
    tickets: DEMO_TICKETS,
    orders: DEMO_ORDERS,
    vendors: DEMO_VENDORS,
    mode: "demo",
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Create new ticket (any authenticated user)
    if ("subject" in body) {
      const parsed = createTicketSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid ticket details." }, { status: 400 });
      }
      if (isDatabaseConfigured()) {
        const [ticket] = await db
          .insert(supportTickets)
          .values({
            reporterId: session.userId,
            subject: parsed.data.subject,
            priority: parsed.data.priority,
            status: "open",
          })
          .returning();

        await db.insert(ticketMessages).values({
          ticketId: ticket.id,
          authorId: session.userId,
          isInternalNote: false,
          body: parsed.data.body,
        });

        return NextResponse.json({ ticket }, { status: 201 });
      }
      return NextResponse.json({ ok: true, mode: "demo" }, { status: 201 });
    }

    // Post reply / internal note (support or admin)
    if (session.role !== "support" && session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const parsed = addMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        await db.insert(ticketMessages).values({
          ticketId: parsed.data.ticketId,
          authorId: session.userId,
          isInternalNote: parsed.data.isInternalNote,
          body: parsed.data.body,
        });

        if (!parsed.data.isInternalNote) {
          const [ticket] = await db
            .select({ reporterId: supportTickets.reporterId, subject: supportTickets.subject })
            .from(supportTickets)
            .where(eq(supportTickets.id, parsed.data.ticketId));

          if (ticket) {
            await db.insert(notifications).values({
              userId: ticket.reporterId,
              type: "support_reply",
              title: `Support replied: ${ticket.subject}`,
              body: parsed.data.body.slice(0, 140),
              href: "/orders",
            });
          }
        }
        return NextResponse.json({ ok: true });
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to process ticket request." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "support" && session.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status update." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        await db
          .update(supportTickets)
          .set({ status: parsed.data.status, updatedAt: new Date() })
          .where(eq(supportTickets.id, parsed.data.ticketId));
        return NextResponse.json({ ok: true });
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to update ticket." }, { status: 500 });
  }
}
