import type { CmsBlock } from "@/lib/cms/blocks";
import type { StoreThemeConfig, StoreSeoConfig } from "@/db/schema";

export interface DemoCategory {
  id: string;
  name: string;
  slug: string;
}

export interface DemoVendor {
  id: string;
  userId: string;
  businessName: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  city: string;
  state: string;
  verified: boolean;
}

export interface DemoStore {
  id: string;
  vendorId: string;
  slug: string;
  name: string;
  tagline: string;
  logoUrl?: string | null;
  themeConfig: StoreThemeConfig;
  seoConfig: StoreSeoConfig;
  isPublished: boolean;
  sections: CmsBlock[];
}

export interface DemoProduct {
  id: string;
  vendorId: string;
  categoryId: string;
  categoryName: string;
  storeSlug: string;
  storeName: string;
  title: string;
  slug: string;
  description: string;
  priceKobo: number;
  stockQty: number;
  images: string[];
  status: "draft" | "active" | "flagged" | "archived";
}

export interface DemoOrder {
  id: string;
  buyerName: string;
  buyerEmail: string;
  totalKobo: number;
  status: "pending_payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";
  paystackReference: string;
  createdAt: string;
  items: {
    productTitle: string;
    storeName: string;
    quantity: number;
    unitPriceKobo: number;
    commissionKobo: number;
    fulfillmentStatus: "pending" | "packed" | "shipped" | "delivered";
  }[];
}

export interface DemoTicket {
  id: string;
  subject: string;
  reporterName: string;
  reporterEmail: string;
  orderId?: string;
  vendorName?: string;
  status: "open" | "in_progress" | "escalated" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "urgent";
  updatedAt: string;
  messages: {
    id: string;
    authorName: string;
    isInternalNote: boolean;
    body: string;
    createdAt: string;
  }[];
}

export const DEMO_CATEGORIES: DemoCategory[] = [
  { id: "cat-1", name: "Fashion & Apparel", slug: "fashion-apparel" },
  { id: "cat-2", name: "Electronics & Gadgets", slug: "electronics-gadgets" },
  { id: "cat-3", name: "Beauty & Skincare", slug: "beauty-skincare" },
  { id: "cat-4", name: "Home & Living", slug: "home-living" },
  { id: "cat-5", name: "Food & Groceries", slug: "food-groceries" },
];

export const DEMO_VENDORS: DemoVendor[] = [
  {
    id: "ven-1",
    userId: "usr-vendor-1",
    businessName: "Zuri Lagos Atelier",
    status: "approved",
    city: "Lekki",
    state: "Lagos",
    verified: true,
  },
  {
    id: "ven-2",
    userId: "usr-vendor-2",
    businessName: "Abuja Tech Hub",
    status: "approved",
    city: "Wuse II",
    state: "FCT Abuja",
    verified: true,
  },
  {
    id: "ven-3",
    userId: "usr-vendor-3",
    businessName: "Kano Botanicals",
    status: "pending",
    city: "Nassarawa",
    state: "Kano",
    verified: false,
  },
];

export const DEMO_STORES: DemoStore[] = [
  {
    id: "store-1",
    vendorId: "ven-1",
    slug: "zuri-lagos",
    name: "Zuri Lagos Atelier",
    tagline: "Contemporary African fashion crafted in Lagos.",
    themeConfig: { primaryColor: "#0f766e", accentColor: "#d97706", layout: "editorial" },
    seoConfig: {
      metaTitle: "Zuri Lagos Atelier | HiveMind Marketplace",
      metaDescription: "Shop handcrafted Adire, Ankara, and modern Lagos tailoring.",
    },
    isPublished: true,
    sections: [
      {
        id: "blk-1",
        type: "hero_banner",
        headline: "Modern Lagos Tailoring, Delivered Nationwide",
        subheadline: "Hand-dyed Adire silhouettes and breathable linen staples for everyday wear.",
        ctaLabel: "Explore Collection",
        ctaHref: "#products",
      },
      {
        id: "blk-2",
        type: "featured_products",
        title: "Signature Pieces",
        limit: 4,
      },
      {
        id: "blk-3",
        type: "rich_text_about",
        title: "Our Craft",
        body: "Every piece at Zuri Lagos is cut and finished by local artisans in Lekki using ethically sourced cotton and traditional indigo dye techniques.",
      },
      {
        id: "blk-4",
        type: "contact_info",
        email: "hello@zurilagos.ng",
        phone: "+234 803 000 1122",
        location: "Admiralty Way, Lekki Phase 1, Lagos",
        whatsapp: "+2348030001122",
      },
    ],
  },
  {
    id: "store-2",
    vendorId: "ven-2",
    slug: "abuja-tech-hub",
    name: "Abuja Tech Hub",
    tagline: "Verified gadgets, audio gear, and power solutions.",
    themeConfig: { primaryColor: "#1d4ed8", accentColor: "#10b981", layout: "grid" },
    seoConfig: {
      metaTitle: "Abuja Tech Hub | HiveMind Marketplace",
      metaDescription: "Genuine laptops, power banks, and accessories with warranty.",
    },
    isPublished: true,
    sections: [
      {
        id: "blk-5",
        type: "hero_banner",
        headline: "Reliable Tech & Backup Power",
        subheadline: "100% authentic accessories with 12-month local warranty.",
        ctaLabel: "Browse Gadgets",
        ctaHref: "#products",
      },
      {
        id: "blk-6",
        type: "featured_products",
        title: "Top Rated Gear",
        limit: 4,
      },
      {
        id: "blk-7",
        type: "custom_faq",
        title: "Warranty & Delivery FAQ",
        items: [
          {
            question: "Do items come with a warranty?",
            answer: "Yes, all power stations and audio devices include a 12-month manufacturer warranty.",
          },
          {
            question: "How fast is delivery?",
            answer: "Same-day within Abuja; 24–48 hours to Lagos, Port Harcourt, and major cities.",
          },
        ],
      },
    ],
  },
];

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: "prod-1",
    vendorId: "ven-1",
    categoryId: "cat-1",
    categoryName: "Fashion & Apparel",
    storeSlug: "zuri-lagos",
    storeName: "Zuri Lagos Atelier",
    title: "Lekki Indigo Adire Two-Piece",
    slug: "lekki-indigo-adire-two-piece",
    description: "Breathable 100% cotton two-piece set with hand-dyed indigo Adire patterns. Tailored for warm weather comfort.",
    priceKobo: 3850000, // ₦38,500
    stockQty: 18,
    images: ["/images/products/adire-set.jpg"],
    status: "active",
  },
  {
    id: "prod-2",
    vendorId: "ven-1",
    categoryId: "cat-1",
    categoryName: "Fashion & Apparel",
    storeSlug: "zuri-lagos",
    storeName: "Zuri Lagos Atelier",
    title: "Eko Structured Linen Boubou",
    slug: "eko-structured-linen-boubou",
    description: "Relaxed-fit linen boubou with subtle embroidery along the neckline and deep side pockets.",
    priceKobo: 4500000, // ₦45,000
    stockQty: 10,
    images: ["/images/products/boubou.jpg"],
    status: "active",
  },
  {
    id: "prod-3",
    vendorId: "ven-2",
    categoryId: "cat-2",
    categoryName: "Electronics & Gadgets",
    storeSlug: "abuja-tech-hub",
    storeName: "Abuja Tech Hub",
    title: "Oraimo 30,000mAh Fast-Charge Power Bank",
    slug: "oraimo-30000mah-power-bank",
    description: "High-capacity 65W PD power bank capable of charging laptops and phones simultaneously.",
    priceKobo: 4200000, // ₦42,000
    stockQty: 35,
    images: ["/images/products/powerbank.jpg"],
    status: "active",
  },
  {
    id: "prod-4",
    vendorId: "ven-2",
    categoryId: "cat-2",
    categoryName: "Electronics & Gadgets",
    storeSlug: "abuja-tech-hub",
    storeName: "Abuja Tech Hub",
    title: "Sony WH-CH720N Wireless ANC Headphones",
    slug: "sony-wh-ch720n-anc-headphones",
    description: "Lightweight noise-cancelling over-ear headphones with up to 35 hours of battery life.",
    priceKobo: 14500000, // ₦145,000
    stockQty: 7,
    images: ["/images/products/headphones.jpg"],
    status: "active",
  },
  {
    id: "prod-5",
    vendorId: "ven-1",
    categoryId: "cat-3",
    categoryName: "Beauty & Skincare",
    storeSlug: "zuri-lagos",
    storeName: "Zuri Lagos Atelier",
    title: "Whipped Shea & Hibiscus Body Butter",
    slug: "whipped-shea-hibiscus-body-butter",
    description: "Unrefined Nigerian shea butter whipped with hibiscus extract and sweet almond oil.",
    priceKobo: 950000, // ₦9,500
    stockQty: 42,
    images: ["/images/products/body-butter.jpg"],
    status: "active",
  },
  {
    id: "prod-6",
    vendorId: "ven-2",
    categoryId: "cat-4",
    categoryName: "Home & Living",
    storeSlug: "abuja-tech-hub",
    storeName: "Abuja Tech Hub",
    title: "Smart Wi-Fi Surge Protector Strip (4-Way + USB-C)",
    slug: "smart-wifi-surge-protector",
    description: "Protect home electronics from voltage spikes and control outlets remotely via mobile app.",
    priceKobo: 2600000, // ₦26,000
    stockQty: 24,
    images: ["/images/products/powerbank.jpg"],
    status: "active",
  },
];

export const DEMO_ORDERS: DemoOrder[] = [
  {
    id: "ord-1001",
    buyerName: "Tunde Bakare",
    buyerEmail: "tunde@example.ng",
    totalKobo: 8050000,
    status: "paid",
    paystackReference: "HM-REF-892341",
    createdAt: "2026-11-24T10:30:00Z",
    items: [
      {
        productTitle: "Lekki Indigo Adire Two-Piece",
        storeName: "Zuri Lagos Atelier",
        quantity: 1,
        unitPriceKobo: 3850000,
        commissionKobo: 288750,
        fulfillmentStatus: "packed",
      },
      {
        productTitle: "Oraimo 30,000mAh Fast-Charge Power Bank",
        storeName: "Abuja Tech Hub",
        quantity: 1,
        unitPriceKobo: 4200000,
        commissionKobo: 315000,
        fulfillmentStatus: "shipped",
      },
    ],
  },
];

export const DEMO_TICKETS: DemoTicket[] = [
  {
    id: "tkt-201",
    subject: "Delivery ETA inquiry for order #ord-1001",
    reporterName: "Tunde Bakare",
    reporterEmail: "tunde@example.ng",
    orderId: "ord-1001",
    vendorName: "Zuri Lagos Atelier",
    status: "in_progress",
    priority: "medium",
    updatedAt: "2026-11-24T14:15:00Z",
    messages: [
      {
        id: "msg-1",
        authorName: "Tunde Bakare",
        isInternalNote: false,
        body: "Hi, I received my power bank from Abuja Tech Hub, when will the Adire two-piece arrive in Ikeja?",
        createdAt: "2026-11-24T13:00:00Z",
      },
      {
        id: "msg-2",
        authorName: "Amaka (Support)",
        isInternalNote: true,
        body: "Checked vendor fulfillment: item is packed and scheduled for dispatch rider pickup today.",
        createdAt: "2026-11-24T14:15:00Z",
      },
    ],
  },
];

export const DEMO_PLANS = [
  {
    code: "free",
    name: "Starter",
    priceKoboMonthly: 0,
    description: "Launch in the marketplace with up to 10 products and a standard profile.",
    features: ["Up to 10 products", "Marketplace discovery", "7.5% platform commission", "Basic order tracking"],
  },
  {
    code: "basic",
    name: "Basic CMS",
    priceKoboMonthly: 500000, // ₦5,000/mo
    description: "Unlock your own CMS-powered store with custom sections and branding.",
    features: ["Up to 100 products", "CMS Store Builder (5 blocks)", "Custom store branding", "Basic store analytics"],
  },
  {
    code: "pro",
    name: "Pro Growth",
    priceKoboMonthly: 2000000, // ₦20,000/mo
    description: "Scale with advanced SEO, analytics, social ad tools, and unlimited products.",
    features: ["Unlimited products", "Full CMS blocks + FAQ", "Advanced SEO & metadata", "FB/IG/TikTok Ad Pixel hooks"],
  },
];

export const DEMO_ADDONS = [
  {
    code: "meta-pixel-sync",
    name: "Meta & TikTok Ad Sync",
    kind: "extension" as const,
    priceKobo: 1000000, // ₦10,000 one-time
    billingType: "one_time" as const,
    description: "Auto-sync your product catalog and conversion events to Facebook, Instagram, and TikTok.",
  },
  {
    code: "gokada-dispatch",
    name: "Lagos Same-Day Dispatch Hook",
    kind: "addon" as const,
    priceKobo: 350000, // ₦3,500/mo
    billingType: "recurring" as const,
    description: "Automated dispatch rider booking and live tracking links for Lagos orders.",
  },
];
