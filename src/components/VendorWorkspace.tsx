"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Package,
  Layers,
  CreditCard,
  ExternalLink,
  Search,
  Plus,
  X,
  Star,
  Eye,
  ShoppingBag,
  LogOut,
  CheckCircle2,
  ArrowUpRight,
  Truck,
  Settings,
  Megaphone,
  ArrowUp,
  ArrowDown,
  Bell,
  TrendingUp,
  Users,
  BarChart3,
  Film,
  Heart,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEMO_ADDONS,
  DEMO_PLANS,
  DEMO_PRODUCTS,
  DEMO_STORES,
  type DemoProduct,
} from "@/lib/demo-data";
import { formatNaira } from "@/lib/format";
import type { CmsBlock } from "@/lib/cms/blocks";
import { HeroEntrance, RevealSection, StaggerGrid } from "@/components/MotionPrimitives";

type Tab = "overview" | "products" | "orders" | "reels" | "cms" | "marketing" | "settings" | "billing";

interface VendorStoryItem {
  id: string;
  vendorId: string;
  productId: string | null;
  mediaType: "image" | "video";
  mediaUrl: string;
  thumbnailUrl?: string | null;
  audioTitle?: string | null;
  hashtags?: string[];
  caption: string;
  durationSec: number;
  status?: "draft" | "published" | "removed";
  viewsCount: number;
  likesCount: number;
  savesCount?: number;
  commentsCount?: number;
  isActive: boolean;
  createdAt: string;
  productTitle?: string | null;
  productPriceKobo?: number | null;
}

interface VendorOrderItem {
  id: string;
  orderId: string;
  productTitle: string;
  quantity: number;
  unitPriceKobo: number;
  commissionKobo: number;
  fulfillmentStatus: "pending" | "packed" | "shipped" | "delivered";
  orderStatus: string;
  paystackReference: string;
}

function AreaSparkline({ id, color = "#B17C27" }: { id: string; color?: string }) {
  return (
    <svg viewBox="0 0 90 32" className="h-8 w-24 shrink-0" fill="none">
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M2 28 C16 24, 24 26, 36 16 C48 8, 56 18, 68 10 C76 4, 82 7, 88 3 L88 32 L2 32 Z"
        fill={`url(#grad-${id})`}
      />
      <path
        d="M2 28 C16 24, 24 26, 36 16 C48 8, 56 18, 68 10 C76 4, 82 7, 88 3"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VendorWorkspace({ vendorName }: { vendorName: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const defaultStore = DEMO_STORES[0];

  const [storeName, setStoreName] = useState(vendorName);
  const [storeSlug, setStoreSlug] = useState(defaultStore.slug);
  const [storeTagline, setStoreTagline] = useState(defaultStore.tagline);
  const [storeLogoUrl, setStoreLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState(defaultStore.themeConfig.primaryColor);
  const [metaTitle, setMetaTitle] = useState(defaultStore.seoConfig.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    defaultStore.seoConfig.metaDescription ?? ""
  );
  const [isPublished, setIsPublished] = useState(true);

  const [products, setProducts] = useState<DemoProduct[]>(
    DEMO_PRODUCTS.filter((p) => p.vendorId === defaultStore.vendorId)
  );
  const [orders, setOrders] = useState<VendorOrderItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<DemoProduct | null>(
    DEMO_PRODUCTS[0] ?? null
  );
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sections, setSections] = useState<CmsBlock[]>(defaultStore.sections);
  const [activePlan, setActivePlan] = useState("basic");
  const [activeAddons, setActiveAddons] = useState<string[]>(["meta-pixel-sync"]);
  const [savedNotice, setSavedNotice] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newPriceNaira, setNewPriceNaira] = useState("");
  const [newStock] = useState("12");
  const [newImageUrl, setNewImageUrl] = useState("/images/products/adire-set.jpg");
  const [savingCms, setSavingCms] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editPriceNaira, setEditPriceNaira] = useState("");
  const [editStock, setEditStock] = useState("");
  const [analytics, setAnalytics] = useState({
    storeViews: 0,
    productViews: 0,
    totalOrders: 0,
    conversionRate: 0,
  });
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");
  const [stories, setStories] = useState<VendorStoryItem[]>([]);
  const [storyMediaUrl, setStoryMediaUrl] = useState("");
  const [storyMediaType, setStoryMediaType] = useState<"image" | "video">("image");
  const [storyCaption, setStoryCaption] = useState("");
  const [storyProductId, setStoryProductId] = useState("");
  const [storyHashtags, setStoryHashtags] = useState("");
  const [storyAudioTitle, setStoryAudioTitle] = useState("");
  const [storyStatus, setStoryStatus] = useState<"published" | "draft">("published");
  const [storyUploading, setStoryUploading] = useState(false);
  const [storyPublishing, setStoryPublishing] = useState(false);

  useEffect(() => {
    fetch("/api/vendor/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
          setSelectedProduct(data.products[0]);
        }
      })
      .catch(() => {});

    fetch("/api/vendor/store")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.store) {
          setStoreName(data.store.name);
          setStoreSlug(data.store.slug);
          setStoreTagline(data.store.tagline ?? "");
          setStoreLogoUrl(data.store.logoUrl ?? "");
          setIsPublished(Boolean(data.store.isPublished));
          if (data.store.themeConfig?.primaryColor) {
            setPrimaryColor(data.store.themeConfig.primaryColor);
          }
          if (data.store.seoConfig?.metaTitle) setMetaTitle(data.store.seoConfig.metaTitle);
          if (data.store.seoConfig?.metaDescription) {
            setMetaDescription(data.store.seoConfig.metaDescription);
          }
        }
        if (Array.isArray(data.sections) && data.sections.length > 0) {
          setSections(data.sections);
        }
        if (data.activePlan) setActivePlan(data.activePlan);
        if (Array.isArray(data.activeAddons)) setActiveAddons(data.activeAddons);
      })
      .catch(() => {});

    fetch("/api/vendor/orders")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.items)) setOrders(data.items);
      })
      .catch(() => {});

    fetch("/api/vendor/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.storeViews === "number") setAnalytics(data);
      })
      .catch(() => {});

    fetch("/api/vendor/stories")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.stories)) setStories(data.stories);
      })
      .catch(() => {});
  }, []);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(""), 2500);
  };

  const selectProductForEdit = (p: DemoProduct) => {
    setSelectedProduct(p);
    setEditTitle(p.title);
    setEditPriceNaira(String(Math.round(p.priceKobo / 100)));
    setEditStock(String(p.stockQty));
  };

  const handleSaveProductEdit = async () => {
    if (!selectedProduct) return;
    const priceNaira = Number(editPriceNaira) || Math.round(selectedProduct.priceKobo / 100);
    const stockQty = Number(editStock);
    const res = await fetch("/api/vendor/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: selectedProduct.id,
        title: editTitle || selectedProduct.title,
        priceNaira,
        stockQty: Number.isFinite(stockQty) ? stockQty : selectedProduct.stockQty,
      }),
    });
    if (res.ok) {
      const updated: DemoProduct = {
        ...selectedProduct,
        title: editTitle || selectedProduct.title,
        priceKobo: Math.round(priceNaira * 100),
        stockQty: Number.isFinite(stockQty) ? stockQty : selectedProduct.stockQty,
      };
      setSelectedProduct(updated);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      flashNotice("Product updated.");
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const res = await fetch(`/api/vendor/products?productId=${encodeURIComponent(productId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setSelectedProduct(null);
      flashNotice("Product removed.");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      setNewImageUrl(data.url);
      flashNotice("Image uploaded.");
    }
  };

  const handleStoryMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStoryUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        flashNotice(data.error || "Upload failed.");
        return;
      }
      setStoryMediaUrl(data.url);
      setStoryMediaType(data.mediaType === "video" ? "video" : "image");
      flashNotice(data.mediaType === "video" ? "Video uploaded." : "Photo uploaded.");
    } finally {
      setStoryUploading(false);
    }
  };

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyMediaUrl || !storyCaption.trim()) return;
    setStoryPublishing(true);
    try {
      const res = await fetch("/api/vendor/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: storyMediaType,
          mediaUrl: storyMediaUrl,
          caption: storyCaption.trim(),
          productId: storyProductId || null,
          hashtags: storyHashtags.trim() || undefined,
          audioTitle: storyAudioTitle.trim() || null,
          status: storyStatus,
          durationSec: storyMediaType === "video" ? 15 : 8,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flashNotice(data.error || "Could not publish story.");
        return;
      }
      const linked = products.find((p) => p.id === storyProductId);
      setStories((prev) => [
        {
          ...data.story,
          productTitle: linked?.title ?? null,
          productPriceKobo: linked?.priceKobo ?? null,
        },
        ...prev,
      ]);
      setStoryMediaUrl("");
      setStoryCaption("");
      setStoryProductId("");
      setStoryHashtags("");
      setStoryAudioTitle("");
      setStoryStatus("published");
      flashNotice(
        storyStatus === "draft" ? "Saved as draft." : "Story published to Reels feed."
      );
    } finally {
      setStoryPublishing(false);
    }
  };

  const handleToggleStoryStatus = async (story: VendorStoryItem) => {
    const nextStatus = story.status === "draft" ? "published" : "draft";
    const res = await fetch("/api/vendor/stories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: story.id, status: nextStatus }),
    });
    if (res.ok) {
      setStories((prev) =>
        prev.map((s) => (s.id === story.id ? { ...s, status: nextStatus } : s))
      );
      flashNotice(nextStatus === "published" ? "Reel published." : "Moved to drafts.");
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    const res = await fetch(`/api/vendor/stories?id=${encodeURIComponent(storyId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setStories((prev) => prev.filter((s) => s.id !== storyId));
      flashNotice("Story deleted.");
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newPriceNaira) return;
    const res = await fetch("/api/vendor/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        priceNaira: Number(newPriceNaira),
        stockQty: Number(newStock) || 10,
        imageUrl: newImageUrl,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const item: DemoProduct = data.product;
      setProducts((prev) => [item, ...prev]);
      setSelectedProduct(item);
      setNewTitle("");
      setNewPriceNaira("");
      setShowNewModal(false);
      flashNotice("Product published to store.");
    }
  };

  const handleSaveCms = async () => {
    setSavingCms(true);
    try {
      const res = await fetch("/api/vendor/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections }),
      });
      if (res.ok) flashNotice("CMS storefront layout saved.");
    } finally {
      setSavingCms(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      const data = await res.json();
      setStoreLogoUrl(data.url);
      flashNotice("Store logo uploaded.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vendor/store", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: storeName,
        tagline: storeTagline,
        logoUrl: storeLogoUrl,
        primaryColor,
        metaTitle,
        metaDescription,
        isPublished,
      }),
    });
    if (res.ok) flashNotice("Store settings & SEO saved.");
  };

  const handleUpdateFulfillment = async (
    orderItemId: string,
    fulfillmentStatus: VendorOrderItem["fulfillmentStatus"]
  ) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderItemId ? { ...o, fulfillmentStatus } : o))
    );
    await fetch("/api/vendor/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderItemId, fulfillmentStatus }),
    });
    flashNotice("Fulfillment status updated.");
  };

  const handleSelectPlan = async (planCode: string, planName: string) => {
    setActivePlan(planCode);
    const res = await fetch("/api/vendor/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "select_plan", planCode }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.authorizationUrl) {
        window.location.assign(data.authorizationUrl);
        return;
      }
    }
    flashNotice(`Switched to ${planName} plan.`);
  };

  const handleToggleAddon = async (addonCode: string) => {
    const enabled = activeAddons.includes(addonCode);
    const nextActive = !enabled;
    setActiveAddons((prev) =>
      nextActive ? [...prev, addonCode] : prev.filter((c) => c !== addonCode)
    );
    await fetch("/api/vendor/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_addon", addonCode, active: nextActive }),
    });
    flashNotice(nextActive ? "Add-on activated." : "Add-on deactivated.");
  };

  const handleSavePixels = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vendor/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_addon_config",
        addonCode: "meta-pixel-sync",
        config: { metaPixelId, tiktokPixelId },
      }),
    });
    if (res.ok) flashNotice("Ad pixel configuration saved.");
  };

  const moveCmsBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const filteredProducts = products.filter((p) => {
    if (stockFilter === "low_stock" && p.stockQty > 15) return false;
    if (stockFilter === "in_stock" && p.stockQty <= 0) return false;
    if (searchQuery && !p.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const addCmsBlock = (type: CmsBlock["type"]) => {
    const id = `blk-${Date.now()}`;
    let block: CmsBlock;
    if (type === "hero_banner") {
      block = {
        id,
        type: "hero_banner",
        headline: "New Season Drop",
        subheadline: "Handcrafted essentials ready for nationwide delivery.",
        ctaLabel: "Shop Now",
        ctaHref: "#products",
      };
    } else if (type === "rich_text_about") {
      block = {
        id,
        type: "rich_text_about",
        title: "Our Story",
        body: "Crafted with precision and shipped across Nigeria.",
      };
    } else {
      block = {
        id,
        type: "featured_products",
        title: "Featured Collection",
        limit: 4,
      };
    }
    setSections((prev) => [...prev, block]);
  };

  const totalRevenueKobo = orders.reduce((s, o) => s + o.unitPriceKobo * o.quantity, 0);
  const pendingOrdersCount = orders.filter((o) => o.fulfillmentStatus === "pending").length;

  return (
    <div className="flex min-h-screen bg-african-roots-light text-[#090E1A]">
      {/* Warm Stone Sidebar with African Root Lines */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#B17C27]/20 bg-african-roots-stone p-6 lg:flex">
        <div>
          <Link href="/" className="block px-2">
            <span className="text-xl font-bold tracking-tight text-[#090E1A]">
              {storeName}
            </span>
            <span className="block text-[11px] font-medium text-[#B17C27]">
              HiveMind Vendor Studio
            </span>
          </Link>

          <nav className="mt-7 space-y-1">
            {[
              { id: "overview", label: "Dashboard", icon: LayoutDashboard },
              { id: "products", label: "Products", icon: Package },
              {
                id: "orders",
                label: "Orders",
                icon: Truck,
                badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
              },
              { id: "reels", label: "Stories & Reels", icon: Film },
              { id: "cms", label: "CMS Builder", icon: Layers },
              { id: "marketing", label: "Marketing", icon: Megaphone },
              { id: "settings", label: "Settings", icon: Settings },
              { id: "billing", label: "Plans & Add-ons", icon: CreditCard },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as Tab)}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#090E1A] text-white"
                      : "text-neutral-600 hover:bg-white hover:text-[#090E1A]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? "text-[#B17C27]" : ""}`} />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span className="text-[11px] font-bold text-[#B17C27]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4">
          {/* Narciso Upgrade Card */}
          <div className="rounded-2xl border border-[#B17C27]/20 bg-[#F1ECE2] p-4 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#090E1A] text-[#B17C27]">
              <Star className="h-5 w-5 fill-current" />
            </div>
            <p className="text-xs font-bold text-[#090E1A]">Upgrade to Pro</p>
            <p className="mt-1 text-[11px] leading-snug text-neutral-600">
              Unlock advanced features for your store.
            </p>
            <button
              type="button"
              onClick={() => setTab("billing")}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#090E1A] py-2 text-[11px] font-semibold text-white hover:bg-[#141c30]"
            >
              Upgrade Plan
              <ArrowUpRight className="h-3 w-3 text-[#B17C27]" />
            </button>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-500 hover:text-[#090E1A]"
          >
            <LogOut className="h-4 w-4" />
            Back to Marketplace
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 overflow-x-hidden">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 bg-white px-6 py-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search anything..."
              className="w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] py-2 pl-10 pr-4 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
            />
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="rounded-lg bg-[#B17C27] px-3 py-1.5 text-xs font-semibold text-white">
                {savedNotice}
              </span>
            )}
            <Link
              href={`/store/${storeSlug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
            >
              Preview Store
              <ExternalLink className="h-3.5 w-3.5 text-[#B17C27]" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setTab("products");
                setShowNewModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
            >
              <Plus className="h-3.5 w-3.5 text-[#B17C27]" />
              New Product
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className="relative rounded-lg border border-neutral-200 p-2 text-neutral-600 hover:bg-[#F4F4F5]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {pendingOrdersCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B17C27]" />
              )}
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#090E1A] text-xs font-bold text-[#B17C27]">
                {storeName[0]}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-[#090E1A]">{storeName}</p>
                <p className="text-[10px] text-neutral-500 capitalize">{activePlan} Tier</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-neutral-200 bg-white px-4 py-2.5 lg:hidden">
          {(["overview", "products", "orders", "reels", "cms", "marketing", "settings", "billing"] as Tab[]).map(
            (t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  tab === t ? "bg-[#090E1A] text-white" : "bg-[#F4F4F5] text-neutral-600"
                }`}
              >
                {t}
              </button>
            )
          )}
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {tab === "overview" && (
            <>
              {/* Row 1: Editorial Hero Welcome Banner */}
              <HeroEntrance>
                <div
                  data-hero-item
                  className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-2xl bg-[#090E1A] p-7 text-white lg:grid-cols-12"
                >
                  <div className="lg:col-span-8">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#B17C27]">
                      Vendor Studio
                    </p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                      Welcome back, {storeName}
                    </h1>
                    <p className="mt-2 max-w-lg text-xs leading-relaxed text-neutral-300 sm:text-sm">
                      Here&apos;s what&apos;s happening with your storefront, inventory, and sales
                      performance today.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setTab("products")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#B17C27] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#996a1f]"
                      >
                        View Inventory →
                      </button>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B17C27]">
                        <TrendingUp className="h-4 w-4" />
                        +18.2% vs last week
                      </span>
                    </div>
                  </div>
                  <div className="relative hidden h-40 overflow-hidden rounded-xl lg:block lg:col-span-4">
                    <Image
                      src="/images/hero-interior.jpg"
                      alt="Vendor showcase"
                      fill
                      sizes="300px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </HeroEntrance>

              {/* Row 2: 4 KPI Cards with Area Sparklines */}
              <StaggerGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    id: "sales",
                    label: "Total Sales",
                    value: formatNaira(totalRevenueKobo || 124000000),
                    delta: "+18.2%",
                    icon: ShoppingBag,
                    color: "#B17C27",
                  },
                  {
                    id: "orders",
                    label: "Total Orders",
                    value: String(orders.length || 12),
                    delta: "+14.7%",
                    icon: Package,
                    color: "#090E1A",
                  },
                  {
                    id: "views",
                    label: "Storefront Views",
                    value: String(analytics.storeViews),
                    delta: `${analytics.productViews} product views`,
                    icon: Users,
                    color: "#B17C27",
                  },
                  {
                    id: "conv",
                    label: "Conversion Rate",
                    value: `${analytics.conversionRate}%`,
                    delta: "+0.4%",
                    icon: BarChart3,
                    color: "#090E1A",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.id}
                      className="flex items-end justify-between rounded-2xl bg-[#F4F4F5] p-5"
                    >
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                          <Icon className="h-3.5 w-3.5 text-[#090E1A]" />
                          {kpi.label}
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#090E1A]">{kpi.value}</p>
                        <p className="mt-1 text-xs font-semibold text-[#B17C27]">{kpi.delta}</p>
                      </div>
                      <AreaSparkline id={kpi.id} color={kpi.color} />
                    </div>
                  );
                })}
              </StaggerGrid>

              {/* Row 3: Sales Overview + Top Products + Recent Orders */}
              <RevealSection className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Sales Overview Area Chart */}
                <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 xl:col-span-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-[#090E1A]">Sales Overview</h2>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-[#090E1A]">
                          {formatNaira(totalRevenueKobo || 124000000)}
                        </span>
                        <span className="text-xs font-semibold text-[#B17C27]">+20.1%</span>
                      </div>
                      <p className="text-[11px] text-neutral-400">Total Revenue</p>
                    </div>
                    <span className="rounded-full border border-neutral-200 px-3 py-1 text-[11px] font-medium text-neutral-600">
                      Last 30 Days
                    </span>
                  </div>

                  <div className="relative mt-6">
                    <div className="mb-1 flex justify-end pr-8">
                      <span className="rounded-lg bg-[#090E1A] px-2.5 py-1 text-[11px] font-semibold text-white">
                        {formatNaira(totalRevenueKobo || 78500000)}
                      </span>
                    </div>
                    <svg viewBox="0 0 420 140" className="h-40 w-full" fill="none">
                      <defs>
                        <linearGradient id="salesArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#B17C27" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#B17C27" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 115 C50 100, 90 78, 140 88 C190 98, 230 48, 285 52 C335 56, 375 24, 420 28 L420 140 L0 140 Z"
                        fill="url(#salesArea)"
                      />
                      <path
                        d="M0 115 C50 100, 90 78, 140 88 C190 98, 230 48, 285 52 C335 56, 375 24, 420 28"
                        stroke="#090E1A"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="348" cy="36" r="4.5" fill="#B17C27" stroke="#090E1A" strokeWidth="2" />
                    </svg>
                    <div className="mt-1 flex justify-between text-[10px] text-neutral-400">
                      <span>Week 1</span>
                      <span>Week 2</span>
                      <span>Week 3</span>
                      <span>Week 4</span>
                    </div>
                  </div>
                </div>

                {/* Top Products */}
                <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 xl:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#090E1A]">Top Products</h2>
                    <button
                      type="button"
                      onClick={() => setTab("products")}
                      className="text-xs font-semibold text-[#B17C27] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="space-y-4">
                    {products.slice(0, 3).map((p, idx) => {
                      const pct = [36, 28, 22][idx] ?? 18;
                      return (
                        <div key={p.id} className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F7F6F3]">
                            <Image
                              src={p.images?.[0] || "/images/products/adire-set.jpg"}
                              alt={p.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#090E1A]">
                              {p.title}
                            </p>
                            <p className="text-xs font-bold text-[#090E1A]">
                              {formatNaira(p.priceKobo)}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F7F6F3]">
                                <div
                                  className="h-full rounded-full bg-[#B17C27]"
                                  style={{ width: `${pct * 2}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-semibold text-neutral-500">
                                {pct}%
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Orders */}
                <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 xl:col-span-3">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#090E1A]">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setTab("orders")}
                      className="text-xs font-semibold text-[#B17C27] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="text-xs text-neutral-500">No recent orders yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 4).map((o) => (
                        <div
                          key={o.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 bg-[#FAF9F7] p-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-[11px] font-semibold text-[#090E1A]">
                              {o.paystackReference.slice(0, 12)}
                            </p>
                            <p className="truncate text-[10px] text-neutral-500">
                              {o.productTitle}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold capitalize text-[#090E1A] border border-neutral-200">
                              {o.fulfillmentStatus}
                            </span>
                            <p className="mt-0.5 text-[11px] font-bold text-[#090E1A]">
                              {formatNaira(o.unitPriceKobo * o.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </RevealSection>

              {/* Row 4: Promo Card + Store Traffic + Quick Actions */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="flex flex-col justify-between rounded-2xl bg-[#090E1A] p-6 text-white xl:col-span-5">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B17C27]">
                      CMS Storefront
                    </span>
                    <h3 className="mt-1 text-lg font-bold">
                      New Collection Now Available
                    </h3>
                    <p className="mt-1 text-xs text-neutral-300">
                      Customize your storefront blocks and share your public link.
                    </p>
                  </div>
                  <div className="mt-4">
                    <Link
                      href={`/store/${storeSlug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-neutral-100"
                    >
                      Open Storefront →
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 xl:col-span-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#090E1A]">Store Traffic</h3>
                    <button
                      type="button"
                      onClick={() => setTab("marketing")}
                      className="text-xs font-semibold text-[#B17C27] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="my-2 flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-[#090E1A]">
                        {analytics.storeViews + analytics.productViews}
                      </p>
                      <p className="text-[11px] text-[#B17C27] font-semibold">Live views</p>
                    </div>
                    <AreaSparkline id="traffic" color="#B17C27" />
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Connect Meta & TikTok pixels to boost retargeting.
                  </p>
                </div>

                <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 xl:col-span-3">
                  <h3 className="mb-3 text-sm font-bold text-[#090E1A]">Quick Actions</h3>
                  <div className="grid grid-cols-2 gap-2.5 text-center text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setTab("products");
                        setShowNewModal(true);
                      }}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#FAF9F7] p-3 text-[#090E1A] hover:bg-[#F1ECE2]"
                    >
                      <Plus className="h-4 w-4 text-[#B17C27]" />
                      Add Product
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("cms")}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#FAF9F7] p-3 text-[#090E1A] hover:bg-[#F1ECE2]"
                    >
                      <Layers className="h-4 w-4 text-[#B17C27]" />
                      CMS Builder
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("marketing")}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#FAF9F7] p-3 text-[#090E1A] hover:bg-[#F1ECE2]"
                    >
                      <Megaphone className="h-4 w-4 text-[#B17C27]" />
                      Social Ads
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("orders")}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-[#FAF9F7] p-3 text-[#090E1A] hover:bg-[#F1ECE2]"
                    >
                      <Truck className="h-4 w-4 text-[#B17C27]" />
                      Manage Orders
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "products" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-3.5">
                <div className="flex items-center gap-4 text-xs font-semibold">
                  {[
                    { id: "all", label: `All Products (${products.length})` },
                    {
                      id: "in_stock",
                      label: `In Stock (${products.filter((p) => p.stockQty > 0).length})`,
                    },
                    {
                      id: "low_stock",
                      label: `Low Stock (${products.filter((p) => p.stockQty <= 15).length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStockFilter(f.id as typeof stockFilter)}
                      className={`pb-1 transition ${
                        stockFilter === f.id
                          ? "border-b-2 border-[#090E1A] text-[#090E1A]"
                          : "text-neutral-500 hover:text-[#090E1A]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {showNewModal && (
                <form
                  onSubmit={handleAddProduct}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-5"
                >
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Product title"
                    className="rounded-lg bg-[#F7F6F3] px-3 py-2 text-xs text-[#090E1A] sm:col-span-2 focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                  />
                  <input
                    type="number"
                    required
                    value={newPriceNaira}
                    onChange={(e) => setNewPriceNaira(e.target.value)}
                    placeholder="Price (₦)"
                    className="rounded-lg bg-[#F7F6F3] px-3 py-2 text-xs text-[#090E1A] focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                  />
                  <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-300 px-3 py-2 text-[11px] font-medium text-neutral-600 hover:border-[#090E1A]">
                    Upload Image
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewModal(false)}
                      className="rounded-lg border border-neutral-200 px-3 py-2 text-xs text-neutral-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-2">
                  {filteredProducts.map((p) => {
                    const isSelected = selectedProduct?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectProductForEdit(p)}
                        className={`flex flex-col rounded-2xl border bg-white p-3.5 text-left transition ${
                          isSelected
                            ? "border-[#090E1A] ring-1 ring-[#090E1A]"
                            : "border-neutral-200 hover:border-neutral-300"
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F7F6F3]">
                          <Image
                            src={p.images?.[0] || "/images/products/adire-set.jpg"}
                            alt={p.title}
                            fill
                            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                            className="object-cover"
                          />
                        </div>
                        <p className="mt-3 text-sm font-semibold text-[#090E1A]">{p.title}</p>
                        <div className="mt-1 flex w-full items-center justify-between text-xs">
                          <span className="font-bold text-[#090E1A]">
                            {formatNaira(p.priceKobo)}
                          </span>
                          <span
                            className={`font-medium ${
                              p.stockQty <= 15 ? "text-[#B17C27]" : "text-neutral-500"
                            }`}
                          >
                            {p.stockQty <= 15
                              ? `Low Stock (${p.stockQty})`
                              : `In Stock (${p.stockQty})`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedProduct && (
                  <div className="h-fit rounded-2xl border border-neutral-200 bg-white p-5">
                    <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                      <h3 className="text-sm font-bold text-[#090E1A]">Product Details</h3>
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(null)}
                        className="text-neutral-400 hover:text-[#090E1A]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-bold text-[#090E1A]">{selectedProduct.title}</p>
                      <p className="text-xs text-neutral-500">{selectedProduct.categoryName}</p>
                      <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-[#F7F6F3]">
                        <Image
                          src={selectedProduct.images?.[0] || "/images/products/adire-set.jpg"}
                          alt={selectedProduct.title}
                          fill
                          sizes="(min-width: 1280px) 25vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-y border-neutral-200 py-3 text-center text-xs">
                      <div>
                        <Star className="mx-auto h-3.5 w-3.5 text-[#B17C27]" />
                        <p className="mt-1 font-bold">4.8</p>
                        <p className="text-[10px] text-neutral-500">Rating</p>
                      </div>
                      <div>
                        <Eye className="mx-auto h-3.5 w-3.5 text-[#090E1A]" />
                        <p className="mt-1 font-bold">1.4K</p>
                        <p className="text-[10px] text-neutral-500">Views</p>
                      </div>
                      <div>
                        <ShoppingBag className="mx-auto h-3.5 w-3.5 text-[#090E1A]" />
                        <p className="mt-1 font-bold">{selectedProduct.stockQty}</p>
                        <p className="text-[10px] text-neutral-500">Stock</p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-neutral-600">
                      {selectedProduct.description}
                    </p>

                    <div className="mt-4 space-y-2.5 border-t border-neutral-200 pt-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                          Title
                        </label>
                        <input
                          value={editTitle || selectedProduct.title}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg bg-[#F7F6F3] px-3 py-1.5 text-xs text-[#090E1A]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                            Price (₦)
                          </label>
                          <input
                            type="number"
                            value={editPriceNaira || String(Math.round(selectedProduct.priceKobo / 100))}
                            onChange={(e) => setEditPriceNaira(e.target.value)}
                            className="w-full rounded-lg bg-[#F7F6F3] px-3 py-1.5 text-xs text-[#090E1A]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-neutral-600">
                            Stock
                          </label>
                          <input
                            type="number"
                            value={editStock || String(selectedProduct.stockQty)}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="w-full rounded-lg bg-[#F7F6F3] px-3 py-1.5 text-xs text-[#090E1A]"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleSaveProductEdit}
                          className="flex-1 rounded-full bg-[#B17C27] py-2 text-xs font-semibold text-white hover:bg-[#996a1f]"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(selectedProduct.id)}
                          className="rounded-full border border-neutral-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "orders" && (
            <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 px-6 py-4">
                <h2 className="text-sm font-bold text-[#090E1A]">Orders & Fulfillment</h2>
              </div>
              {orders.length === 0 ? (
                <p className="p-6 text-xs text-neutral-500">No orders yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-[#F7F6F3] text-neutral-500">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Reference</th>
                        <th className="px-6 py-3 font-semibold">Product</th>
                        <th className="px-6 py-3 font-semibold">Qty</th>
                        <th className="px-6 py-3 font-semibold">Amount</th>
                        <th className="px-6 py-3 font-semibold">Fulfillment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {orders.map((item) => (
                        <tr key={item.id}>
                          <td className="px-6 py-4 font-mono text-[11px]">{item.paystackReference}</td>
                          <td className="px-6 py-4 font-semibold">{item.productTitle}</td>
                          <td className="px-6 py-4">{item.quantity}</td>
                          <td className="px-6 py-4 font-semibold">
                            {formatNaira(item.unitPriceKobo * item.quantity)}
                          </td>
                          <td className="px-6 py-4">
                            <select
                              value={item.fulfillmentStatus}
                              onChange={(e) =>
                                handleUpdateFulfillment(
                                  item.id,
                                  e.target.value as VendorOrderItem["fulfillmentStatus"]
                                )
                              }
                              className="rounded-full border border-neutral-200 bg-[#F7F6F3] px-3 py-1 text-xs font-semibold text-[#090E1A]"
                            >
                              <option value="pending">Pending</option>
                              <option value="packed">Packed</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === "cms" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="h-fit space-y-2.5 rounded-2xl border border-neutral-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#090E1A]">Add CMS Section</h2>
                <button
                  type="button"
                  onClick={() => addCmsBlock("hero_banner")}
                  className="w-full rounded-xl bg-[#F7F6F3] px-3.5 py-2.5 text-left text-xs font-semibold text-[#090E1A] hover:bg-neutral-200"
                >
                  + Hero Banner Block
                </button>
                <button
                  type="button"
                  onClick={() => addCmsBlock("featured_products")}
                  className="w-full rounded-xl bg-[#F7F6F3] px-3.5 py-2.5 text-left text-xs font-semibold text-[#090E1A] hover:bg-neutral-200"
                >
                  + Featured Products Grid
                </button>
                <button
                  type="button"
                  onClick={() => addCmsBlock("rich_text_about")}
                  className="w-full rounded-xl bg-[#F7F6F3] px-3.5 py-2.5 text-left text-xs font-semibold text-[#090E1A] hover:bg-neutral-200"
                >
                  + Brand Story Block
                </button>
                <button
                  type="button"
                  disabled={savingCms}
                  onClick={handleSaveCms}
                  className="mt-2 w-full rounded-full bg-[#090E1A] py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {savingCms ? "Saving..." : "Publish Layout"}
                </button>
              </div>

              <div className="space-y-3 lg:col-span-2">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-4"
                  >
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B17C27]">
                        Section {idx + 1} • {sec.type.replace(/_/g, " ")}
                      </span>
                      <p className="text-sm font-semibold text-[#090E1A]">
                        {"headline" in sec
                          ? sec.headline
                          : "title" in sec
                          ? sec.title
                          : "Contact Info"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moveCmsBlock(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:text-[#090E1A] disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCmsBlock(idx, 1)}
                        disabled={idx === sections.length - 1}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:text-[#090E1A] disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSections((prev) => prev.filter((s) => s.id !== sec.id))}
                        className="ml-2 text-xs font-semibold text-neutral-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "marketing" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleSavePixels}
                className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <h2 className="text-base font-bold text-[#090E1A]">
                  Social Ad Pixels (FB / IG / TikTok)
                </h2>
                <p className="text-xs text-neutral-500">
                  Connect your ad pixels to track storefront conversions and retarget buyers.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                    Meta (Facebook / Instagram) Pixel ID
                  </label>
                  <input
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value)}
                    placeholder="e.g. 123456789012345"
                    className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                    TikTok Pixel ID
                  </label>
                  <input
                    value={tiktokPixelId}
                    onChange={(e) => setTiktokPixelId(e.target.value)}
                    placeholder="e.g. C9ABCDEF12345"
                    className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-[#090E1A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30]"
                >
                  Save Pixel Configuration
                </button>
              </form>

              <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6">
                <h2 className="text-base font-bold text-[#090E1A]">
                  Dynamic Product Catalog Feed
                </h2>
                <p className="text-xs text-neutral-500">
                  Use this live JSON feed URL in Meta Commerce Manager or TikTok Ads Manager to
                  sync your products automatically.
                </p>
                <div className="break-all rounded-xl bg-[#F7F6F3] p-3 font-mono text-xs text-[#090E1A]">
                  /api/stores/{storeSlug}/feed
                </div>
                <Link
                  href={`/api/stores/${storeSlug}/feed`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F7F6F3]"
                >
                  Open Live Feed
                  <ExternalLink className="h-3.5 w-3.5 text-[#B17C27]" />
                </Link>
              </div>
            </div>
          )}

          {tab === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-2xl space-y-5 rounded-2xl border border-neutral-200 bg-white p-6"
            >
              <h2 className="text-base font-bold text-[#090E1A]">Store Branding & SEO</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                    Store Name
                  </label>
                  <input
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                    Theme Primary Color
                  </label>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                  Store Logo (optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={storeLogoUrl}
                    onChange={(e) => setStoreLogoUrl(e.target.value)}
                    placeholder="https://... or upload an image"
                    className="flex-1 rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                  />
                  <label className="cursor-pointer rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F7F6F3]">
                    Upload Logo
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#090E1A]">Tagline</label>
                <input
                  value={storeTagline}
                  onChange={(e) => setStoreTagline(e.target.value)}
                  className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                  SEO Meta Title
                </label>
                <input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#090E1A]">
                  SEO Meta Description
                </label>
                <textarea
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm text-[#090E1A]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#090E1A]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Publish CMS Storefront publicly
              </label>
              <div>
                <button
                  type="submit"
                  className="rounded-full bg-[#090E1A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30]"
                >
                  Save Store Settings
                </button>
              </div>
            </form>
          )}

          {tab === "billing" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {DEMO_PLANS.map((plan) => {
                  const isCurrent = activePlan === plan.code;
                  return (
                    <div
                      key={plan.code}
                      className={`flex flex-col rounded-2xl border p-6 ${
                        isCurrent
                          ? "border-[#090E1A] bg-white ring-1 ring-[#090E1A]"
                          : "border-neutral-200 bg-white"
                      }`}
                    >
                      <h3 className="text-base font-bold text-[#090E1A]">{plan.name}</h3>
                      <p className="mt-1 text-2xl font-bold text-[#090E1A]">
                        {plan.priceKoboMonthly === 0
                          ? "Free"
                          : `${formatNaira(plan.priceKoboMonthly)}/mo`}
                      </p>
                      <p className="mt-2 text-xs text-neutral-500">{plan.description}</p>
                      <ul className="mt-4 space-y-2 text-xs text-[#090E1A]">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B17C27]" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => handleSelectPlan(plan.code, plan.name)}
                        className={`mt-auto w-full rounded-full py-2.5 text-xs font-semibold ${
                          isCurrent
                            ? "mt-6 bg-[#F7F6F3] text-neutral-500"
                            : "mt-6 bg-[#090E1A] text-white hover:bg-[#141c30]"
                        }`}
                      >
                        {isCurrent ? "Current Plan" : "Select Plan"}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {DEMO_ADDONS.map((addon) => {
                  const enabled = activeAddons.includes(addon.code);
                  return (
                    <div
                      key={addon.code}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5"
                    >
                      <div>
                        <span className="text-[11px] font-semibold uppercase text-[#B17C27]">
                          {addon.kind}
                        </span>
                        <h3 className="mt-1 text-sm font-bold text-[#090E1A]">{addon.name}</h3>
                        <p className="mt-1 text-xs text-neutral-500">{addon.description}</p>
                        <p className="mt-2 text-sm font-bold text-[#090E1A]">
                          {formatNaira(addon.priceKobo)}{" "}
                          <span className="text-xs font-normal text-neutral-500">
                            {addon.billingType === "one_time" ? "one-time" : "/ month"}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleAddon(addon.code)}
                        className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
                          enabled
                            ? "border border-[#090E1A] text-[#090E1A]"
                            : "bg-[#090E1A] text-white hover:bg-[#141c30]"
                        }`}
                      >
                        {enabled ? "Active" : "Activate"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {tab === "reels" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#090E1A]">Stories &amp; Product Reels</h2>
                  <p className="text-xs text-neutral-500">
                    Upload short product videos (MP4/WebM up to 30MB) or editorial photos (JPG/PNG/WebP up to 5MB) to appear in the live Reels feed.
                  </p>
                </div>
                <Link
                  href="/reels"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
                >
                  Open Live Reels
                  <ExternalLink className="h-3.5 w-3.5 text-[#B17C27]" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Upload & Publish Form */}
                <form
                  onSubmit={handlePublishStory}
                  className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-5 space-y-4"
                >
                  <h3 className="text-sm font-bold text-[#090E1A]">Create New Story / Reel</h3>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-200 bg-[#F4F4F5] p-6 text-center transition hover:border-[#B17C27]">
                    <Upload className="h-6 w-6 text-[#B17C27]" />
                    <span className="mt-2 text-xs font-semibold text-[#090E1A]">
                      {storyUploading ? "Uploading media..." : "Click to upload Video or Photo"}
                    </span>
                    <span className="mt-1 text-[11px] text-neutral-500">
                      MP4, WebM (max 30MB) or JPG, PNG, WebP (max 5MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      onChange={handleStoryMediaUpload}
                      className="sr-only"
                    />
                  </label>

                  {storyMediaUrl && (
                    <div className="relative overflow-hidden rounded-lg border border-neutral-200 bg-[#090E1A]">
                      {storyMediaType === "video" ? (
                        <video
                          src={storyMediaUrl}
                          controls
                          playsInline
                          className="aspect-[9/16] max-h-72 w-full object-cover"
                        />
                      ) : (
                        <div className="relative aspect-[9/16] max-h-72 w-full">
                          <Image
                            src={storyMediaUrl}
                            alt="Story preview"
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setStoryMediaUrl("")}
                        className="absolute right-2 top-2 rounded-lg bg-[#090E1A]/80 p-1.5 text-white hover:bg-[#090E1A]"
                        aria-label="Clear media"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      Caption
                    </label>
                    <textarea
                      rows={3}
                      value={storyCaption}
                      onChange={(e) => setStoryCaption(e.target.value)}
                      maxLength={300}
                      placeholder="Show off the details, sizing, or limited-stock drop..."
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      Tag a Product (optional)
                    </label>
                    <select
                      value={storyProductId}
                      onChange={(e) => setStoryProductId(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                    >
                      <option value="">No linked product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatNaira(p.priceKobo)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#090E1A]">
                        Hashtags (optional)
                      </label>
                      <input
                        type="text"
                        value={storyHashtags}
                        onChange={(e) => setStoryHashtags(e.target.value)}
                        placeholder="#fashion #lagos #newdrop"
                        className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#090E1A]">
                        Audio Attribution (optional)
                      </label>
                      <input
                        type="text"
                        value={storyAudioTitle}
                        onChange={(e) => setStoryAudioTitle(e.target.value)}
                        placeholder="Original Sound - Your Store"
                        className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStoryStatus("published")}
                      className={`rounded-lg border py-2 text-xs font-semibold ${
                        storyStatus === "published"
                          ? "border-[#090E1A] bg-[#090E1A] text-white"
                          : "border-neutral-200 bg-white text-neutral-600"
                      }`}
                    >
                      Publish Live
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoryStatus("draft")}
                      className={`rounded-lg border py-2 text-xs font-semibold ${
                        storyStatus === "draft"
                          ? "border-[#B17C27] bg-[#B17C27]/15 text-[#090E1A]"
                          : "border-neutral-200 bg-white text-neutral-600"
                      }`}
                    >
                      Save as Draft
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={!storyMediaUrl || !storyCaption.trim() || storyPublishing || storyUploading}
                    className="w-full rounded-lg bg-[#090E1A] py-2.5 text-xs font-semibold text-white transition hover:bg-[#141c30] disabled:opacity-50"
                  >
                    {storyPublishing
                      ? "Saving..."
                      : storyStatus === "draft"
                      ? "Save Reel Draft"
                      : "Publish to Reels Feed"}
                  </button>
                </form>

                {/* Published Stories List */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#090E1A]">
                      Your Published Stories ({stories.length})
                    </h3>
                  </div>

                  {stories.length === 0 ? (
                    <div className="rounded-xl border border-neutral-200 bg-[#F4F4F5] p-8 text-center">
                      <Film className="mx-auto h-7 w-7 text-neutral-400" />
                      <p className="mt-2 text-xs font-semibold text-[#090E1A]">
                        No stories published yet
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Upload a quick product video or photo on the left to reach shoppers in the Reels feed.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {stories.map((story) => (
                        <div
                          key={story.id}
                          className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
                        >
                          <div className="relative aspect-[9/14] bg-[#090E1A]">
                            {story.mediaType === "video" ? (
                              <video
                                src={story.mediaUrl}
                                muted
                                playsInline
                                controls
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Image
                                src={story.mediaUrl}
                                alt={story.caption}
                                fill
                                className="object-cover"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteStory(story.id)}
                              className="absolute right-2 top-2 rounded-lg bg-[#090E1A]/80 p-1.5 text-white hover:bg-red-600"
                              aria-label="Delete story"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="p-3.5 space-y-2">
                            <p className="line-clamp-2 text-xs font-medium text-[#090E1A]">
                              {story.caption}
                            </p>
                            {story.productTitle && (
                              <p className="truncate text-[11px] font-semibold text-[#B17C27]">
                                Linked: {story.productTitle}
                              </p>
                            )}
                            <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-500">
                              <span className="inline-flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" />
                                {story.viewsCount}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Heart className="h-3.5 w-3.5 text-[#B17C27]" />
                                {story.likesCount}
                              </span>
                              <span>{story.savesCount ?? 0} saves</span>
                              <button
                                type="button"
                                onClick={() => handleToggleStoryStatus(story)}
                                className="rounded-md border border-neutral-200 px-2 py-0.5 text-[10px] font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
                              >
                                {story.status === "draft" ? "Publish" : "Draft"}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
