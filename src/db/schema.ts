import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const userRoleEnum = pgEnum("user_role", ["buyer", "vendor", "admin", "support"]);
export const vendorStatusEnum = pgEnum("vendor_status", ["pending", "approved", "rejected", "suspended"]);
export const productStatusEnum = pgEnum("product_status", ["draft", "active", "flagged", "archived"]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);
export const fulfillmentStatusEnum = pgEnum("fulfillment_status", [
  "pending",
  "packed",
  "shipped",
  "delivered",
]);
export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "past_due", "cancelled"]);
export const addonKindEnum = pgEnum("addon_kind", ["addon", "extension"]);
export const billingTypeEnum = pgEnum("billing_type", ["one_time", "recurring"]);
export const ticketStatusEnum = pgEnum("ticket_status", [
  "open",
  "in_progress",
  "escalated",
  "resolved",
  "closed",
]);
export const ticketPriorityEnum = pgEnum("ticket_priority", ["low", "medium", "high", "urgent"]);

// 1. Identity & Access
export interface UserPreferences {
  shippingAddress?: {
    street?: string;
    city?: string;
    state?: string;
    landmark?: string;
    postalCode?: string;
  };
  notifications?: {
    orderUpdates?: boolean;
    supportReplies?: boolean;
    vendorDrops?: boolean;
    promotions?: boolean;
  };
  marketplace?: {
    defaultCity?: string;
    saveCartAcrossSessions?: boolean;
  };
  privacy?: {
    showActivityOnReels?: boolean;
    personalizedFeed?: boolean;
  };
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    role: userRoleEnum("role").default("buyer").notNull(),
    preferences: jsonb("preferences").$type<UserPreferences>().default({}).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)]
);

// 2. Vendors & Multi-Tenant CMS Stores
export const vendors = pgTable("vendors", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name").notNull(),
  status: vendorStatusEnum("status").default("pending").notNull(),
  paystackSubaccountCode: text("paystack_subaccount_code"),
  kycData: jsonb("kyc_data").$type<{
    rcNumber?: string;
    bankName?: string;
    accountNumber?: string;
    city?: string;
    state?: string;
  }>(),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export interface StoreThemeConfig {
  primaryColor: string;
  accentColor: string;
  layout: "grid" | "editorial";
}

export interface StoreSeoConfig {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
}

export const stores = pgTable(
  "stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    tagline: text("tagline"),
    logoUrl: text("logo_url"),
    bannerUrl: text("banner_url"),
    themeConfig: jsonb("theme_config")
      .$type<StoreThemeConfig>()
      .default({ primaryColor: "#0f766e", accentColor: "#f59e0b", layout: "grid" })
      .notNull(),
    seoConfig: jsonb("seo_config").$type<StoreSeoConfig>().default({}).notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("stores_slug_idx").on(table.slug)]
);

export const storePages = pgTable(
  "store_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    sections: jsonb("sections").$type<Record<string, unknown>[]>().default([]).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("store_pages_store_slug_idx").on(table.storeId, table.slug)]
);

// 3. Catalog & Discovery
export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentId: uuid("parent_id"),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
  },
  (table) => [uniqueIndex("categories_slug_idx").on(table.slug)]
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull(),
    priceKobo: integer("price_kobo").notNull(),
    stockQty: integer("stock_qty").default(0).notNull(),
    images: jsonb("images").$type<string[]>().default([]).notNull(),
    status: productStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("products_slug_idx").on(table.slug),
    index("products_vendor_idx").on(table.vendorId),
    index("products_category_idx").on(table.categoryId),
  ]
);

// 4. Orders & Payments
export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  notes?: string;
}

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    totalKobo: integer("total_kobo").notNull(),
    status: orderStatusEnum("status").default("pending_payment").notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    paystackReference: text("paystack_reference").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("orders_paystack_ref_idx").on(table.paystackReference)]
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  vendorId: uuid("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "restrict" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "restrict" }),
  quantity: integer("quantity").notNull(),
  unitPriceKobo: integer("unit_price_kobo").notNull(),
  commissionKobo: integer("commission_kobo").notNull(),
  fulfillmentStatus: fulfillmentStatusEnum("fulfillment_status").default("pending").notNull(),
});

// 5. Subscriptions, Add-ons & Extensions (Phase 3 Ready)
export const subscriptionPlans = pgTable(
  "subscription_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(), // free | basic | pro
    name: text("name").notNull(),
    priceKoboMonthly: integer("price_kobo_monthly").notNull(),
    paystackPlanCode: text("paystack_plan_code"),
    featureLimits: jsonb("feature_limits")
      .$type<{
        maxProducts: number;
        allowedBlocks: string[];
        customSeo: boolean;
        analyticsTier: "basic" | "pro";
      }>()
      .notNull(),
  },
  (table) => [uniqueIndex("subscription_plans_code_idx").on(table.code)]
);

export const vendorSubscriptions = pgTable("vendor_subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  vendorId: uuid("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  planId: uuid("plan_id")
    .notNull()
    .references(() => subscriptionPlans.id, { onDelete: "restrict" }),
  status: subscriptionStatusEnum("status").default("active").notNull(),
  paystackSubscriptionCode: text("paystack_subscription_code"),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
});

export const addons = pgTable(
  "addons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    kind: addonKindEnum("kind").default("addon").notNull(),
    priceKobo: integer("price_kobo").notNull(),
    billingType: billingTypeEnum("billing_type").default("one_time").notNull(),
    compatibilityRules: jsonb("compatibility_rules")
      .$type<{ minPlan?: string; conflictsWith?: string[] }>()
      .default({})
      .notNull(),
  },
  (table) => [uniqueIndex("addons_code_idx").on(table.code)]
);

export const vendorAddons = pgTable("vendor_addons", {
  id: uuid("id").defaultRandom().primaryKey(),
  vendorId: uuid("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  addonId: uuid("addon_id")
    .notNull()
    .references(() => addons.id, { onDelete: "restrict" }),
  isActive: boolean("is_active").default(true).notNull(),
  config: jsonb("config").$type<Record<string, unknown>>().default({}).notNull(),
  activatedAt: timestamp("activated_at").defaultNow().notNull(),
});

// 6. Support & Moderation
export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterId: uuid("reporter_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  vendorId: uuid("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
  subject: text("subject").notNull(),
  status: ticketStatusEnum("status").default("open").notNull(),
  priority: ticketPriorityEnum("priority").default("medium").notNull(),
  assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const ticketMessages = pgTable("ticket_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketId: uuid("ticket_id")
    .notNull()
    .references(() => supportTickets.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  isInternalNote: boolean("is_internal_note").default(false).notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 7. Storefront Analytics (Phase 3)
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull(), // store_view | product_view | add_to_cart | checkout_start
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("analytics_store_idx").on(table.storeId)]
);

// 8. Customer Notifications
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // order_update | support_reply
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href").default("/orders").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("notifications_user_idx").on(table.userId)]
);

// 9. Vendor Social Stories & Reels
export const vendorStories = pgTable(
  "vendor_stories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    mediaType: text("media_type").notNull(), // image | video
    mediaUrl: text("media_url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    audioTitle: text("audio_title"),
    hashtags: jsonb("hashtags").$type<string[]>().default([]).notNull(),
    caption: text("caption").notNull(),
    durationSec: integer("duration_sec").default(6).notNull(),
    status: text("status").default("published").notNull(), // draft | published | removed
    viewsCount: integer("views_count").default(0).notNull(),
    likesCount: integer("likes_count").default(0).notNull(),
    savesCount: integer("saves_count").default(0).notNull(),
    commentsCount: integer("comments_count").default(0).notNull(),
    sharesCount: integer("shares_count").default(0).notNull(),
    totalWatchSec: integer("total_watch_sec").default(0).notNull(),
    completionsCount: integer("completions_count").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("vendor_stories_vendor_idx").on(table.vendorId),
    index("vendor_stories_status_created_idx").on(table.status, table.createdAt),
  ]
);

export const storyLikes = pgTable(
  "story_likes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => vendorStories.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("story_likes_unique_idx").on(table.storyId, table.userId)]
);

export const reelSaves = pgTable(
  "reel_saves",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => vendorStories.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("reel_saves_unique_idx").on(table.storyId, table.userId)]
);

export const reelComments = pgTable(
  "reel_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => vendorStories.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id"),
    body: text("body").notNull(),
    isDeleted: boolean("is_deleted").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("reel_comments_story_idx").on(table.storyId, table.createdAt)]
);

export const vendorFollows = pgTable(
  "vendor_follows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("vendor_follows_unique_idx").on(table.vendorId, table.userId)]
);

export const reelReports = pgTable(
  "reel_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => vendorStories.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(), // spam | misleading | inappropriate | copyright | other
    details: text("details"),
    status: text("status").default("open").notNull(), // open | dismissed | actioned
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("reel_reports_status_idx").on(table.status, table.createdAt),
    uniqueIndex("reel_reports_unique_idx").on(table.storyId, table.reporterId),
  ]
);

export const reelViews = pgTable(
  "reel_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => vendorStories.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    watchSec: integer("watch_sec").default(0).notNull(),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("reel_views_story_idx").on(table.storyId, table.createdAt)]
);

// Relations
export const vendorsRelations = relations(vendors, ({ one, many }) => ({
  user: one(users, { fields: [vendors.userId], references: [users.id] }),
  store: one(stores, { fields: [vendors.id], references: [stores.vendorId] }),
  products: many(products),
}));

export const storesRelations = relations(stores, ({ one, many }) => ({
  vendor: one(vendors, { fields: [stores.vendorId], references: [vendors.id] }),
  pages: many(storePages),
}));

export const productsRelations = relations(products, ({ one }) => ({
  vendor: one(vendors, { fields: [products.vendorId], references: [vendors.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, { fields: [orders.buyerId], references: [users.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  vendor: one(vendors, { fields: [orderItems.vendorId], references: [vendors.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));
