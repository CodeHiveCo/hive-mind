"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  User,
  MapPin,
  Bell,
  Sliders,
  Shield,
  Store,
  ShoppingBag,
  Bookmark,
  Eye,
  EyeOff,
  Check,
  LogOut,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { AfricanRootDivider } from "@/components/AfricanRootsPattern";
import type { UserPreferences } from "@/db/schema";

type SettingsSection =
  | "account"
  | "shipping"
  | "notifications"
  | "preferences"
  | "security"
  | "following";

interface ProfileData {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  preferences: UserPreferences;
  createdAt: string;
}

interface FollowedStore {
  vendorId: string;
  storeName: string;
  storeSlug: string;
  logoUrl: string | null;
  tagline: string;
}

const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Kano",
  "Ogun",
  "Enugu",
  "Delta",
  "Kaduna",
  "Edo",
  "Anambra",
  "Akwa Ibom",
];

export function ProfileSettingsClient() {
  const router = useRouter();
  const [section, setSection] = useState<SettingsSection>("account");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stats, setStats] = useState({
    ordersCount: 0,
    followingCount: 0,
    savedReelsCount: 0,
  });
  const [followedStores, setFollowedStores] = useState<FollowedStore[]>([]);

  // Form fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Lagos");
  const [landmark, setLandmark] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [orderUpdates, setOrderUpdates] = useState(true);
  const [supportReplies, setSupportReplies] = useState(true);
  const [vendorDrops, setVendorDrops] = useState(true);
  const [promotions, setPromotions] = useState(false);

  const [defaultCity, setDefaultCity] = useState("Lagos");
  const [saveCartAcrossSessions, setSaveCartAcrossSessions] = useState(true);
  const [personalizedFeed, setPersonalizedFeed] = useState(true);
  const [showActivityOnReels, setShowActivityOnReels] = useState(true);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const flash = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 3200);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then((res) => {
        if (res.status === 401) {
          router.push("/login?next=/profile");
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!active || !data?.profile) return;
        const p: ProfileData = data.profile;
        setProfile(p);
        setName(p.name || "");
        setPhone(p.phone || "");

        const prefs = p.preferences ?? {};
        setStreet(prefs.shippingAddress?.street || "");
        setCity(prefs.shippingAddress?.city || "");
        setStateName(prefs.shippingAddress?.state || "Lagos");
        setLandmark(prefs.shippingAddress?.landmark || "");
        setPostalCode(prefs.shippingAddress?.postalCode || "");

        setOrderUpdates(prefs.notifications?.orderUpdates ?? true);
        setSupportReplies(prefs.notifications?.supportReplies ?? true);
        setVendorDrops(prefs.notifications?.vendorDrops ?? true);
        setPromotions(prefs.notifications?.promotions ?? false);

        setDefaultCity(prefs.marketplace?.defaultCity || "Lagos");
        setSaveCartAcrossSessions(
          prefs.marketplace?.saveCartAcrossSessions ?? true
        );
        setPersonalizedFeed(prefs.privacy?.personalizedFeed ?? true);
        setShowActivityOnReels(prefs.privacy?.showActivityOnReels ?? true);

        if (data.stats) setStats(data.stats);
        if (Array.isArray(data.followedStores)) {
          setFollowedStores(data.followedStores);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          name: name.trim(),
          phone: phone.trim() || null,
          preferences: {
            shippingAddress: {
              street: street.trim(),
              city: city.trim(),
              state: stateName,
              landmark: landmark.trim(),
              postalCode: postalCode.trim(),
            },
            notifications: {
              orderUpdates,
              supportReplies,
              vendorDrops,
              promotions,
            },
            marketplace: {
              defaultCity: defaultCity.trim() || "Lagos",
              saveCartAcrossSessions,
            },
            privacy: {
              personalizedFeed,
              showActivityOnReels,
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error || "Could not save settings.");
        return;
      }
      if (data.profile) setProfile(data.profile);
      flash("ok", "Marketplace settings saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      flash("err", "New passwords do not match.");
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error || "Failed to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      flash("ok", "Password updated.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#B17C27]" />
          Loading profile settings...
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const navItems: {
    id: SettingsSection;
    label: string;
    group: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "account", label: "Account & Identity", group: "General", icon: User },
    { id: "shipping", label: "Shipping & Delivery", group: "General", icon: MapPin },
    { id: "notifications", label: "Notifications & Alerts", group: "Marketplace", icon: Bell },
    { id: "preferences", label: "Marketplace & Privacy", group: "Marketplace", icon: Sliders },
    { id: "following", label: "Followed Stores", group: "Activity", icon: Store },
    { id: "security", label: "Security & Password", group: "Security", icon: Shield },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B17C27]">
            Account Settings
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#090E1A]">
            {profile.name}
          </h1>
          <p className="text-xs text-neutral-500">
            {profile.email} • Role:{" "}
            <span className="font-semibold capitalize text-[#090E1A]">
              {profile.role}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#B17C27]" />
            Orders ({stats.ordersCount})
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <AfricanRootDivider />

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
            notice.type === "ok"
              ? "border-[#B17C27]/40 bg-[#FDF8EE] text-[#090E1A]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {notice.type === "ok" && <Check className="h-4 w-4 text-[#B17C27]" />}
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Grouped Left Settings Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-[#B17C27]/25 bg-african-roots-stone p-5 space-y-5">
            {["General", "Marketplace", "Activity", "Security"].map((group) => (
              <div key={group} className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  {group}
                </p>
                {navItems
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                          active
                            ? "bg-[#090E1A] text-white"
                            : "text-neutral-700 hover:bg-white hover:text-[#090E1A]"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${active ? "text-[#B17C27]" : "text-neutral-500"}`}
                        />
                        {item.label}
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </aside>

        {/* Right Settings Content */}
        <div className="lg:col-span-8 space-y-6">
          {/* Quick Stats Row */}
          <div className="grid grid-cols-3 gap-4">
            <Link
              href="/orders"
              className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-[#090E1A]"
            >
              <p className="text-[11px] font-medium text-neutral-500">Total Orders</p>
              <p className="mt-1 text-xl font-bold text-[#090E1A]">{stats.ordersCount}</p>
            </Link>
            <button
              type="button"
              onClick={() => setSection("following")}
              className="rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-[#090E1A]"
            >
              <p className="text-[11px] font-medium text-neutral-500">Followed Stores</p>
              <p className="mt-1 text-xl font-bold text-[#090E1A]">
                {stats.followingCount}
              </p>
            </button>
            <Link
              href="/reels"
              className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-[#090E1A]"
            >
              <p className="text-[11px] font-medium text-neutral-500">Saved Reels</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-[#090E1A]">
                {stats.savedReelsCount}
                <Bookmark className="h-4 w-4 text-[#B17C27]" />
              </p>
            </Link>
          </div>

          {section === "account" && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
            >
              <div className="border-b border-neutral-200 pb-4">
                <h2 className="text-base font-bold text-[#090E1A]">
                  Account &amp; Identity
                </h2>
                <p className="text-xs text-neutral-500">
                  Manage your marketplace profile name, contact phone, and role details.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] px-3.5 py-2.5 text-xs text-neutral-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Member Since
                  </label>
                  <input
                    type="text"
                    disabled
                    value={new Date(profile.createdAt).toLocaleDateString("en-NG", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] px-3.5 py-2.5 text-xs text-neutral-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Identity"}
                </button>
              </div>
            </form>
          )}

          {section === "shipping" && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
            >
              <div className="border-b border-neutral-200 pb-4">
                <h2 className="text-base font-bold text-[#090E1A]">
                  Shipping &amp; Delivery Address
                </h2>
                <p className="text-xs text-neutral-500">
                  Your default Nigerian delivery destination for faster Paystack checkout.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="14 Admiralty Way, Lekki Phase 1"
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Lagos"
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      State
                    </label>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                    >
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      Nearest Landmark (optional)
                    </label>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Opposite Circle Mall"
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#090E1A]">
                      Postal Code (optional)
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="105102"
                      className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Shipping Address"}
                </button>
              </div>
            </form>
          )}

          {section === "notifications" && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
            >
              <div className="border-b border-neutral-200 pb-4">
                <h2 className="text-base font-bold text-[#090E1A]">
                  Notifications &amp; Alerts
                </h2>
                <p className="text-xs text-neutral-500">
                  Control which order, support, and vendor updates appear in your inbox.
                </p>
              </div>

              <div className="divide-y divide-neutral-200">
                {[
                  {
                    label: "Order & Fulfillment Updates",
                    desc: "Receive alerts when orders are packed, shipped, or delivered.",
                    checked: orderUpdates,
                    onChange: setOrderUpdates,
                  },
                  {
                    label: "Support Staff Replies",
                    desc: "Get notified immediately when support responds to your tickets.",
                    checked: supportReplies,
                    onChange: setSupportReplies,
                  },
                  {
                    label: "Followed Store Drops & Reels",
                    desc: "Updates when vendors you follow publish new products or reels.",
                    checked: vendorDrops,
                    onChange: setVendorDrops,
                  },
                  {
                    label: "Marketplace Promotions",
                    desc: "Seasonal campaigns, deal-of-the-day highlights, and curated picks.",
                    checked: promotions,
                    onChange: setPromotions,
                  },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex cursor-pointer items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#090E1A]">{item.label}</p>
                      <p className="text-[11px] text-neutral-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.onChange(e.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 accent-[#090E1A]"
                    />
                  </label>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Alert Preferences"}
                </button>
              </div>
            </form>
          )}

          {section === "preferences" && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
            >
              <div className="border-b border-neutral-200 pb-4">
                <h2 className="text-base font-bold text-[#090E1A]">
                  Marketplace &amp; Privacy Preferences
                </h2>
                <p className="text-xs text-neutral-500">
                  Customize your browsing location, persistent bag, and Reels feed behavior.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Default Marketplace City
                  </label>
                  <input
                    type="text"
                    value={defaultCity}
                    onChange={(e) => setDefaultCity(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Currency Display
                  </label>
                  <input
                    type="text"
                    disabled
                    value="NGN (₦) — Nigerian Naira"
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] px-3.5 py-2.5 text-xs text-neutral-500"
                  />
                </div>
              </div>

              <div className="divide-y divide-neutral-200 pt-2">
                {[
                  {
                    label: "Personalized Reels Discovery",
                    desc: "Rank Reels using your followed stores and engagement history.",
                    checked: personalizedFeed,
                    onChange: setPersonalizedFeed,
                  },
                  {
                    label: "Show Reel Activity",
                    desc: "Allow vendors to see aggregate watch & like engagement on their reels.",
                    checked: showActivityOnReels,
                    onChange: setShowActivityOnReels,
                  },
                  {
                    label: "Persist Shopping Bag",
                    desc: "Keep items in your bag across browser sessions.",
                    checked: saveCartAcrossSessions,
                    onChange: setSaveCartAcrossSessions,
                  },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex cursor-pointer items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#090E1A]">{item.label}</p>
                      <p className="text-[11px] text-neutral-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.onChange(e.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 accent-[#090E1A]"
                    />
                  </label>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </form>
          )}

          {section === "following" && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#090E1A]">
                    Followed Stores ({followedStores.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Stores you follow appear in your Following Reels feed.
                  </p>
                </div>
                <Link
                  href="/reels"
                  className="text-xs font-semibold text-[#B17C27] hover:underline"
                >
                  Open Reels →
                </Link>
              </div>

              {followedStores.length === 0 ? (
                <div className="rounded-xl bg-[#F4F4F5] p-8 text-center">
                  <Store className="mx-auto h-7 w-7 text-neutral-400" />
                  <p className="mt-2 text-xs font-semibold text-[#090E1A]">
                    You are not following any stores yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Follow verified vendors while watching Reels to track their latest drops.
                  </p>
                  <Link
                    href="/reels"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Explore Reels
                    <ArrowRight className="h-3.5 w-3.5 text-[#B17C27]" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {followedStores.map((st) => (
                    <div
                      key={st.vendorId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {st.logoUrl ? (
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-neutral-200">
                            <Image
                              src={st.logoUrl}
                              alt={st.storeName}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#090E1A] text-sm font-bold text-[#B17C27]">
                            {st.storeName[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#090E1A]">
                            {st.storeName}
                          </p>
                          <p className="truncate text-[11px] text-neutral-500">
                            {st.tagline}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/store/${st.storeSlug}`}
                        className="shrink-0 rounded-lg border border-neutral-200 px-3 py-1.5 text-[11px] font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
                      >
                        Visit
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === "security" && (
            <form
              onSubmit={handleChangePassword}
              className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#090E1A]">
                    Security &amp; Password
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Update your password to keep your account and orders secure.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-[#F4F4F5]"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Show
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Current Password
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    New Password (min 8 characters)
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#090E1A]">
                    Confirm New Password
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3.5 py-2.5 text-xs text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="rounded-lg bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
                >
                  {updatingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
