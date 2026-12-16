"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Heart,
  Eye,
  Volume2,
  VolumeX,
  Share2,
  ShoppingBag,
  ChevronUp,
  ChevronDown,
  Play,
  Pause,
  RotateCcw,
  Store,
  Check,
  Film,
  Loader2,
  Bookmark,
  MessageCircle,
  Flag,
  Music2,
  Search,
  Send,
  X,
  UserPlus,
  UserCheck,
  AlertTriangle,
  MoreVertical,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { AfricanLoader } from "@/components/AfricanLoader";
import { formatNaira } from "@/lib/format";
import type { StoryFeedItem } from "@/app/api/stories/route";

type FeedTab = "recommended" | "following" | "trending" | "saved";

interface TrayVendor {
  vendorId: string;
  storeName: string;
  storeSlug: string;
  thumbnailUrl: string;
  mediaType: "image" | "video";
}

interface ReelCommentItem {
  id: string;
  storyId: string;
  userId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  authorName: string;
  authorRole: string;
}

const PAGE_SIZE = 4;

export function ReelsFeed({ initialStoreSlug }: { initialStoreSlug?: string }) {
  const router = useRouter();
  const { addItem } = useCart();

  const [stories, setStories] = useState<StoryFeedItem[]>([]);
  const [trayVendors, setTrayVendors] = useState<TrayVendor[]>([]);
  const [feedTab, setFeedTab] = useState<FeedTab>("recommended");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialStoreSlug ?? null
  );
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replaySeed, setReplaySeed] = useState(0);
  const [videoErrorIds, setVideoErrorIds] = useState<Record<string, boolean>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Comments drawer state
  const [commentStory, setCommentStory] = useState<StoryFeedItem | null>(null);
  const [comments, setComments] = useState<ReelCommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [replyTo, setReplyTo] = useState<ReelCommentItem | null>(null);
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Report modal state
  const [reportStory, setReportStory] = useState<StoryFeedItem | null>(null);
  const [reportReason, setReportReason] = useState<
    "spam" | "misleading" | "inappropriate" | "copyright" | "other"
  >("misleading");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [discoverMenuOpen, setDiscoverMenuOpen] = useState(false);
  const [cardMenuStory, setCardMenuStory] = useState<StoryFeedItem | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const watchStartRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }, []);

  // Initial & filter-switch AJAX fetch (setState only inside async callbacks)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      offset: "0",
      limit: String(PAGE_SIZE),
      tab: feedTab,
    });
    if (selectedSlug) params.set("storeSlug", selectedSlug);
    if (activeHashtag) params.set("hashtag", activeHashtag);
    if (searchQuery) params.set("q", searchQuery);

    fetch(`/api/stories?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const incoming: StoryFeedItem[] = Array.isArray(data.stories)
          ? data.stories
          : [];
        setStories(incoming);
        setActiveIndex(0);
        setProgress(0);
        setIsPaused(false);
        if (containerRef.current) {
          containerRef.current.scrollTo({ top: 0 });
        }
        if (Array.isArray(data.vendors) && !selectedSlug) {
          setTrayVendors(data.vendors);
        } else if (Array.isArray(data.vendors)) {
          setTrayVendors((prev) => (prev.length === 0 ? data.vendors : prev));
        }
        setHasMore(Boolean(data.hasMore));
        setNextOffset(
          typeof data.nextOffset === "number" ? data.nextOffset : incoming.length
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [feedTab, selectedSlug, activeHashtag, searchQuery]);

  const applyFilter = (updater: () => void) => {
    setLoading(true);
    updater();
  };

  // AJAX infinite prefetch
  const loadMoreStories = useCallback(
    (
      tab: FeedTab,
      slug: string | null,
      hashtag: string | null,
      q: string,
      offset: number
    ) => {
      setLoadingMore(true);
      const params = new URLSearchParams({
        offset: String(offset),
        limit: String(PAGE_SIZE),
        tab,
      });
      if (slug) params.set("storeSlug", slug);
      if (hashtag) params.set("hashtag", hashtag);
      if (q) params.set("q", q);

      fetch(`/api/stories?${params.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) return;
          const incoming: StoryFeedItem[] = Array.isArray(data.stories)
            ? data.stories
            : [];
          setStories((prev) => {
            const seen = new Set(prev.map((s) => s.id));
            return [...prev, ...incoming.filter((s) => !seen.has(s.id))];
          });
          setHasMore(Boolean(data.hasMore));
          setNextOffset(
            typeof data.nextOffset === "number"
              ? data.nextOffset
              : offset + incoming.length
          );
        })
        .catch(() => {})
        .finally(() => setLoadingMore(false));
    },
    []
  );

  const scrollToSlide = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, stories.length - 1));
      const el = slideRefs.current[clamped];
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [stories.length]
  );

  // IntersectionObserver to track active slide & prefetch next page
  useEffect(() => {
    const root = containerRef.current;
    if (!root || stories.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute("data-index"));
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              setIsPaused(false);
              setProgress(0);
              watchStartRef.current = Date.now();
              if (hasMore && !loadingMore && idx >= stories.length - 2) {
                loadMoreStories(
                  feedTab,
                  selectedSlug,
                  activeHashtag,
                  searchQuery,
                  nextOffset
                );
              }
            }
          }
        }
      },
      { root, threshold: [0.6] }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [
    stories,
    hasMore,
    loadingMore,
    feedTab,
    selectedSlug,
    activeHashtag,
    searchQuery,
    nextOffset,
    loadMoreStories,
  ]);

  // Video playback lifecycle: play active, pause inactive
  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      vid.muted = isMuted;
      if (idx === activeIndex && !isPaused) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, isPaused, isMuted]);

  // Replayable progress bar for pictorial (image) stories — loops in place
  useEffect(() => {
    const current = stories[activeIndex];
    if (!current || current.mediaType !== "image" || isPaused) return;

    const durationMs = Math.max(3, current.durationSec || 7) * 1000;
    const stepMs = 80;
    let elapsed = 0;

    const timer = setInterval(() => {
      elapsed += stepMs;
      if (elapsed >= durationMs) {
        elapsed = 0;
        setProgress(0);
      } else {
        setProgress(Math.min(100, (elapsed / durationMs) * 100));
      }
    }, stepMs);

    return () => clearInterval(timer);
  }, [activeIndex, isPaused, stories, replaySeed]);

  // Record view + watch telemetry after 1.2s on active story
  useEffect(() => {
    const current = stories[activeIndex];
    if (!current || viewedIdsRef.current.has(current.id)) return;

    const timer = setTimeout(() => {
      viewedIdsRef.current.add(current.id);
      const watchSec = Math.max(
        1,
        Math.round((Date.now() - (watchStartRef.current || Date.now())) / 1000)
      );
      fetch(`/api/stories/${encodeURIComponent(current.id)}/engage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "view",
          watchSec,
          completed: watchSec >= Math.min(current.durationSec, 5),
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && typeof data.viewsCount === "number") {
            setStories((prev) =>
              prev.map((s) =>
                s.id === current.id ? { ...s, viewsCount: data.viewsCount } : s
              )
            );
          }
        })
        .catch(() => {});
    }, 1200);

    return () => clearTimeout(timer);
  }, [activeIndex, stories]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commentStory || reportStory) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if (e.key === " ") {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "BUTTON") {
          e.preventDefault();
          setIsPaused((p) => !p);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, scrollToSlide, commentStory, reportStory]);

  const handleReplay = () => {
    const current = stories[activeIndex];
    if (!current) return;
    setIsPaused(false);
    setProgress(0);
    if (current.mediaType === "video") {
      const vid = videoRefs.current[activeIndex];
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {});
      }
    } else {
      setReplaySeed((s) => s + 1);
    }
  };

  const handleToggleLike = async (story: StoryFeedItem) => {
    const optimisticLiked = !story.likedByMe;
    const optimisticCount = Math.max(0, story.likesCount + (optimisticLiked ? 1 : -1));

    setStories((prev) =>
      prev.map((s) =>
        s.id === story.id
          ? { ...s, likedByMe: optimisticLiked, likesCount: optimisticCount }
          : s
      )
    );

    const res = await fetch(
      `/api/stories/${encodeURIComponent(story.id)}/engage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like" }),
      }
    );

    if (res.status === 401) {
      setStories((prev) =>
        prev.map((s) =>
          s.id === story.id
            ? { ...s, likedByMe: story.likedByMe, likesCount: story.likesCount }
            : s
        )
      );
      router.push("/login?next=/reels");
      return;
    }

    if (res.ok) {
      const data = await res.json();
      if (typeof data.likesCount === "number") {
        setStories((prev) =>
          prev.map((s) =>
            s.id === story.id
              ? {
                  ...s,
                  likedByMe: Boolean(data.likedByMe),
                  likesCount: data.likesCount,
                }
              : s
          )
        );
      }
    }
  };

  const handleToggleSave = async (story: StoryFeedItem) => {
    const optimisticSaved = !story.savedByMe;
    const optimisticCount = Math.max(0, story.savesCount + (optimisticSaved ? 1 : -1));

    setStories((prev) =>
      prev.map((s) =>
        s.id === story.id
          ? { ...s, savedByMe: optimisticSaved, savesCount: optimisticCount }
          : s
      )
    );

    const res = await fetch(
      `/api/stories/${encodeURIComponent(story.id)}/engage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save" }),
      }
    );

    if (res.status === 401) {
      setStories((prev) =>
        prev.map((s) =>
          s.id === story.id
            ? { ...s, savedByMe: story.savedByMe, savesCount: story.savesCount }
            : s
        )
      );
      router.push("/login?next=/reels");
      return;
    }

    if (res.ok) {
      const data = await res.json();
      if (typeof data.savesCount === "number") {
        setStories((prev) =>
          prev.map((s) =>
            s.id === story.id
              ? {
                  ...s,
                  savedByMe: Boolean(data.savedByMe),
                  savesCount: data.savesCount,
                }
              : s
          )
        );
      }
      showToast(optimisticSaved ? "Saved to your Reels." : "Removed from Saved.");
    }
  };

  const handleToggleFollow = async (story: StoryFeedItem) => {
    const res = await fetch(
      `/api/vendors/${encodeURIComponent(story.vendorId)}/follow`,
      { method: "POST" }
    );
    if (res.status === 401) {
      router.push("/login?next=/reels");
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setStories((prev) =>
        prev.map((s) =>
          s.vendorId === story.vendorId
            ? { ...s, followingVendor: Boolean(data.following) }
            : s
        )
      );
      showToast(
        data.following
          ? `Following ${story.storeName}`
          : `Unfollowed ${story.storeName}`
      );
    }
  };

  const openComments = async (story: StoryFeedItem) => {
    setCommentStory(story);
    setReplyTo(null);
    setCommentBody("");
    setCommentsLoading(true);
    try {
      const res = await fetch(
        `/api/stories/${encodeURIComponent(story.id)}/comments`
      );
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data.comments) ? data.comments : []);
      }
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentStory || !commentBody.trim()) return;
    setCommentSubmitting(true);
    try {
      const res = await fetch(
        `/api/stories/${encodeURIComponent(commentStory.id)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: commentBody.trim(),
            parentId: replyTo?.id ?? null,
          }),
        }
      );
      if (res.status === 401) {
        router.push("/login?next=/reels");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not post comment.");
        return;
      }
      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
      }
      if (typeof data.commentsCount === "number") {
        setStories((prev) =>
          prev.map((s) =>
            s.id === commentStory.id
              ? { ...s, commentsCount: data.commentsCount }
              : s
          )
        );
      }
      setCommentBody("");
      setReplyTo(null);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportStory) return;
    setReportSubmitting(true);
    try {
      const res = await fetch(
        `/api/stories/${encodeURIComponent(reportStory.id)}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason,
            details: reportDetails.trim() || undefined,
          }),
        }
      );
      if (res.status === 401) {
        router.push("/login?next=/reels");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Report failed.");
        return;
      }
      showToast(data.message || "Report submitted.");
      setReportStory(null);
      setReportDetails("");
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleShare = async (story: StoryFeedItem) => {
    const shareUrl = `${window.location.origin}/reels?storeSlug=${encodeURIComponent(
      story.storeSlug
    )}`;
    fetch(`/api/stories/${encodeURIComponent(story.id)}/engage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "share" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.sharesCount === "number") {
          setStories((prev) =>
            prev.map((s) =>
              s.id === story.id ? { ...s, sharesCount: data.sharesCount } : s
            )
          );
        }
      })
      .catch(() => {});

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Reel link copied to clipboard.");
    } catch {
      showToast("Copy failed — share URL from address bar.");
    }
  };

  const handleAddProduct = (story: StoryFeedItem) => {
    if (!story.product) return;
    addItem(
      {
        productId: story.product.id,
        vendorId: story.vendorId,
        storeName: story.storeName,
        storeSlug: story.storeSlug,
        title: story.product.title,
        slug: story.product.slug,
        priceKobo: story.product.priceKobo,
      },
      1
    );
    setAddedId(story.id);
    showToast(`Added ${story.product.title} to bag.`);
    setTimeout(() => setAddedId(null), 1600);
  };

  const topLevelComments = comments.filter((c) => !c.parentId);
  const repliesByParent = comments.reduce<Record<string, ReelCommentItem[]>>(
    (acc, c) => {
      if (c.parentId) {
        acc[c.parentId] = acc[c.parentId] || [];
        acc[c.parentId].push(c);
      }
      return acc;
    },
    {}
  );

  return (
    <div className="relative flex h-full flex-col bg-african-roots-dark text-white overflow-hidden">
      {/* Toast */}
      {toast && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-lg border border-[#B17C27]/40 bg-[#090E1A]/95 px-4 py-2 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Compact Top Bar: Feed Tabs + 3-Dot Discover Popup */}
      <div className="shrink-0 border-b border-[#B17C27]/25 bg-african-roots-dark px-4 py-2">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "recommended", label: "For You" },
                { id: "following", label: "Following" },
                { id: "trending", label: "Trending" },
              ] as { id: FeedTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyFilter(() => setFeedTab(t.id))}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  feedTab === t.id
                    ? "bg-[#B17C27] text-[#090E1A]"
                    : "text-neutral-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}

            {feedTab === "saved" && (
              <button
                type="button"
                onClick={() => applyFilter(() => setFeedTab("recommended"))}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#B17C27] px-2.5 py-1.5 text-xs font-semibold text-[#090E1A]"
              >
                Saved
                <X className="h-3 w-3" />
              </button>
            )}

            {selectedSlug && (
              <button
                type="button"
                onClick={() => applyFilter(() => setSelectedSlug(null))}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#B17C27] bg-[#B17C27]/15 px-2.5 py-1.5 text-xs font-semibold text-[#B17C27]"
              >
                {trayVendors.find((v) => v.storeSlug === selectedSlug)?.storeName ??
                  selectedSlug}
                <X className="h-3 w-3" />
              </button>
            )}

            {activeHashtag && (
              <button
                type="button"
                onClick={() => applyFilter(() => setActiveHashtag(null))}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#B17C27] bg-[#B17C27]/15 px-2.5 py-1.5 text-xs font-semibold text-[#B17C27]"
              >
                #{activeHashtag}
                <X className="h-3 w-3" />
              </button>
            )}

            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  applyFilter(() => setSearchQuery(""));
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                &ldquo;{searchQuery}&rdquo;
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDiscoverMenuOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white hover:border-[#B17C27]"
            aria-label="Reels menu"
            title="Search, Vendors & Saved Reels"
          >
            <MoreVertical className="h-4 w-4 text-[#B17C27]" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Main Feed Area */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="flex h-[min(620px,calc(100%-1.5rem))] w-full max-w-[420px] items-center justify-center rounded-2xl border border-[#B17C27]/25 bg-[#090E1A]/80">
            <AfricanLoader
              variant="dark"
              size="lg"
              label="Loading live vendor reels..."
            />
          </div>
        </div>
      ) : stories.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <Film className="h-10 w-10 text-[#B17C27]" />
          <h1 className="mt-4 text-lg font-bold">
            {feedTab === "following"
              ? "Follow stores to see their Reels here"
              : feedTab === "saved"
              ? "No saved Reels yet"
              : "No Reels Found"}
          </h1>
          <p className="mt-2 max-w-md text-xs text-neutral-400">
            Switch to For You or clear your active filters to explore live vendor product stories.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                applyFilter(() => {
                  setFeedTab("recommended");
                  setSelectedSlug(null);
                  setActiveHashtag(null);
                  setSearchQuery("");
                  setSearchInput("");
                })
              }
              className="rounded-lg bg-[#B17C27] px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#c88f32]"
            >
              Explore For You
            </button>
            <Link
              href="/search"
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Browse Marketplace
            </Link>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="relative flex-1 overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
        >
          {stories.map((story, idx) => {
            const isActive = idx === activeIndex;
            const shouldPreload = idx === activeIndex || idx === activeIndex + 1;
            const hasVideoError = Boolean(videoErrorIds[story.id]);

            return (
              <div
                key={story.id}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                data-index={idx}
                className="mx-auto flex h-full w-full max-w-[440px] snap-start items-center justify-center px-3 py-2.5"
              >
                <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
                  {/* Top Progress Bar */}
                  <div className="absolute left-3 right-3 top-3 z-20 h-1 overflow-hidden rounded-sm bg-white/25">
                    <div
                      className="h-full bg-[#B17C27] transition-all duration-100"
                      style={{ width: `${isActive ? progress : 0}%` }}
                    />
                  </div>

                  {/* Media Canvas */}
                  <div
                    onClick={() => setIsPaused((p) => !p)}
                    className="relative h-full w-full cursor-pointer select-none"
                  >
                    {story.mediaType === "video" && !hasVideoError ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        src={story.mediaUrl}
                        poster={story.thumbnailUrl ?? undefined}
                        preload={shouldPreload ? "auto" : "metadata"}
                        loop
                        playsInline
                        muted={isMuted}
                        onError={() =>
                          setVideoErrorIds((prev) => ({
                            ...prev,
                            [story.id]: true,
                          }))
                        }
                        onTimeUpdate={(e) => {
                          if (!isActive) return;
                          const vid = e.currentTarget;
                          if (vid.duration > 0) {
                            setProgress((vid.currentTime / vid.duration) * 100);
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    ) : story.mediaType === "video" && hasVideoError ? (
                      <div className="flex h-full flex-col items-center justify-center bg-[#090E1A] p-6 text-center">
                        <AlertTriangle className="h-8 w-8 text-[#B17C27]" />
                        <p className="mt-2 text-xs font-semibold text-white">
                          Video failed to load
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVideoErrorIds((prev) => ({
                              ...prev,
                              [story.id]: false,
                            }));
                          }}
                          className="mt-3 rounded-lg bg-[#B17C27] px-3 py-1.5 text-xs font-semibold text-[#090E1A]"
                        >
                          Retry
                        </button>
                      </div>
                    ) : (
                      <Image
                        src={story.mediaUrl}
                        alt={story.caption}
                        fill
                        priority={idx < 2}
                        className="object-cover"
                      />
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#090E1A] via-[#090E1A]/75 to-transparent" />

                    {isActive && isPaused && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#090E1A]/85 text-[#B17C27]">
                          <Play className="h-7 w-7 fill-current" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Top-Right Compact Controls: Mute + 3-Dot Reel Options */}
                  <div className="absolute right-3 top-6 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="rounded-lg bg-[#090E1A]/75 p-2 text-white backdrop-blur hover:bg-[#090E1A]"
                      aria-label={isMuted ? "Unmute" : "Mute"}
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#B17C27]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardMenuStory(story)}
                      className="rounded-lg bg-[#090E1A]/75 p-2 text-white backdrop-blur hover:bg-[#090E1A]"
                      aria-label="More reel options"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Clean Right-Side Social Action Rail */}
                  <div className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(story)}
                      className="flex flex-col items-center gap-1 text-white"
                      aria-label="Like reel"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-lg backdrop-blur transition ${
                          story.likedByMe
                            ? "bg-[#B17C27] text-[#090E1A]"
                            : "bg-[#090E1A]/75 text-white hover:bg-[#090E1A]"
                        }`}
                      >
                        <Heart
                          className={`h-5 w-5 ${story.likedByMe ? "fill-current" : ""}`}
                        />
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.likesCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openComments(story)}
                      className="flex flex-col items-center gap-1 text-white"
                      aria-label="Comments"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090E1A]/75 backdrop-blur hover:bg-[#090E1A]">
                        <MessageCircle className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.commentsCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(story)}
                      className="flex flex-col items-center gap-1 text-white"
                      aria-label="Share reel"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090E1A]/75 backdrop-blur hover:bg-[#090E1A]">
                        <Share2 className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.sharesCount}
                      </span>
                    </button>
                  </div>

                  {/* Bottom-Left Creator, Hashtags, Audio & Shoppable Card */}
                  <div className="absolute bottom-3.5 left-3 right-16 z-20 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/store/${story.storeSlug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#B17C27]"
                      >
                        <Store className="h-3.5 w-3.5 text-[#B17C27]" />
                        {story.storeName}
                      </Link>
                      {!story.id.startsWith("demo-story-") && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(story)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                            story.followingVendor
                              ? "border border-white/25 bg-white/10 text-white"
                              : "bg-[#B17C27] text-[#090E1A] hover:bg-[#c88f32]"
                          }`}
                        >
                          {story.followingVendor ? (
                            <>
                              <UserCheck className="h-3 w-3" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" />
                              Follow
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-neutral-200">
                      {story.caption}
                    </p>

                    {story.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {story.hashtags.slice(0, 4).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => applyFilter(() => setActiveHashtag(tag))}
                            className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#B17C27] hover:bg-white/20"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}

                    {story.audioTitle && (
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-300">
                        <Music2 className="h-3 w-3 shrink-0 text-[#B17C27]" />
                        <span className="truncate">{story.audioTitle}</span>
                      </div>
                    )}

                    {story.product && (
                      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-[#090E1A]/90 p-2 backdrop-blur">
                        <Link
                          href={`/products/${story.product.slug}`}
                          className="flex min-w-0 flex-1 items-center gap-2.5"
                        >
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
                            <Image
                              src={story.product.imageUrl || story.mediaUrl}
                              alt={story.product.title}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {story.product.title}
                            </p>
                            <p className="text-xs font-bold text-[#B17C27]">
                              {formatNaira(story.product.priceKobo)}
                            </p>
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleAddProduct(story)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#B17C27] px-3 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#c88f32]"
                        >
                          {addedId === story.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Added
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="h-3.5 w-3.5" />
                              Buy
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {loadingMore && (
            <div className="flex items-center justify-center py-4 text-xs text-neutral-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B17C27]" />
              Loading more reels...
            </div>
          )}
        </div>
      )}

      {/* Desktop Up/Down Navigation Controls */}
      {stories.length > 0 && (
        <div className="fixed bottom-6 right-6 z-30 hidden flex-col gap-2 md:flex">
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#090E1A]/90 text-white hover:border-[#B17C27] disabled:opacity-35"
            aria-label="Previous reel"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex + 1)}
            disabled={activeIndex >= stories.length - 1}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#090E1A]/90 text-white hover:border-[#B17C27] disabled:opacity-35"
            aria-label="Next reel"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Comments Drawer */}
      {commentStory && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
          <div className="flex max-h-[80vh] w-full max-w-md flex-col rounded-t-2xl border border-white/15 bg-[#090E1A] text-white sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold">
                  Comments ({commentStory.commentsCount})
                </h3>
                <p className="text-[11px] text-neutral-400 truncate max-w-[260px]">
                  {commentStory.storeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommentStory(null)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {commentsLoading ? (
                <div className="flex items-center justify-center py-8 text-xs text-neutral-400">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B17C27]" />
                  Loading comments...
                </div>
              ) : topLevelComments.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  No comments yet. Be the first to ask about this product.
                </p>
              ) : (
                topLevelComments.map((c) => (
                  <div key={c.id} className="space-y-2">
                    <div className="rounded-lg bg-white/5 p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white">{c.authorName}</span>
                        <button
                          type="button"
                          onClick={() => setReplyTo(c)}
                          className="font-semibold text-[#B17C27] hover:underline"
                        >
                          Reply
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-neutral-200">{c.body}</p>
                    </div>
                    {(repliesByParent[c.id] ?? []).map((r) => (
                      <div
                        key={r.id}
                        className="ml-5 rounded-lg border-l-2 border-[#B17C27]/50 bg-white/5 p-2.5"
                      >
                        <p className="text-[11px] font-bold text-white">
                          {r.authorName}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-300">{r.body}</p>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmitComment}
              className="border-t border-white/10 p-3 space-y-2"
            >
              {replyTo && (
                <div className="flex items-center justify-between rounded-md bg-white/5 px-2.5 py-1 text-[11px] text-neutral-300">
                  <span>Replying to {replyTo.authorName}</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-[#B17C27]"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  maxLength={400}
                  placeholder="Write a comment..."
                  className="flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-neutral-400 focus:border-[#B17C27] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentBody.trim() || commentSubmitting}
                  className="inline-flex items-center justify-center rounded-lg bg-[#B17C27] px-3 py-2 text-xs font-semibold text-[#090E1A] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Top 3-Dot Discover & Filter Popup */}
      {discoverMenuOpen && (
        <div
          onClick={() => setDiscoverMenuOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-2xl border border-white/15 bg-[#090E1A] p-5 text-white sm:rounded-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold">Discover &amp; Filter Reels</h3>
              <button
                type="button"
                onClick={() => setDiscoverMenuOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setDiscoverMenuOpen(false);
                applyFilter(() => setSearchQuery(searchInput.trim()));
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search reels, stores, or #tags..."
                  className="w-full rounded-lg border border-white/15 bg-white/5 py-2 pl-9 pr-3 text-xs text-white placeholder:text-neutral-400 focus:border-[#B17C27] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#B17C27] px-3.5 py-2 text-xs font-semibold text-[#090E1A]"
              >
                Search
              </button>
            </form>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Collections
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDiscoverMenuOpen(false);
                    applyFilter(() => setFeedTab("saved"));
                  }}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    feedTab === "saved"
                      ? "border-[#B17C27] bg-[#B17C27]/15 text-[#B17C27]"
                      : "border-white/10 bg-white/5 text-neutral-200 hover:border-[#B17C27]/50"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#B17C27]" />
                  Saved Reels
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiscoverMenuOpen(false);
                    setSearchInput("");
                    applyFilter(() => {
                      setFeedTab("recommended");
                      setSelectedSlug(null);
                      setActiveHashtag(null);
                      setSearchQuery("");
                    });
                  }}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-neutral-200 hover:border-[#B17C27]/50"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#B17C27]" />
                  Reset Filters
                </button>
              </div>
            </div>

            {trayVendors.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Vendor Stories
                </p>
                <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto">
                  {trayVendors.map((v) => {
                    const isSelected = selectedSlug === v.storeSlug;
                    return (
                      <button
                        key={v.vendorId}
                        type="button"
                        onClick={() => {
                          setDiscoverMenuOpen(false);
                          applyFilter(() => setSelectedSlug(v.storeSlug));
                        }}
                        className={`flex items-center gap-2 rounded-lg border p-2 text-left transition ${
                          isSelected
                            ? "border-[#B17C27] bg-[#B17C27]/15"
                            : "border-white/10 bg-white/5 hover:border-[#B17C27]/60"
                        }`}
                      >
                        <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/20">
                          <Image
                            src={v.thumbnailUrl}
                            alt={v.storeName}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <span className="truncate text-xs font-medium text-white">
                          {v.storeName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Card 3-Dot Reel Options Popup */}
      {cardMenuStory && (
        <div
          onClick={() => setCardMenuStory(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-t-2xl border border-white/15 bg-[#090E1A] p-4 text-white sm:rounded-2xl space-y-2"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">{cardMenuStory.storeName}</p>
                <p className="text-[11px] text-neutral-400 flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {cardMenuStory.viewsCount} views
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCardMenuStory(null)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setCardMenuStory(null);
                handleReplay();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4 text-[#B17C27]" />
              Replay from start
            </button>

            <button
              type="button"
              onClick={() => {
                setCardMenuStory(null);
                setIsPaused((p) => !p);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              {isPaused ? (
                <Play className="h-4 w-4 text-[#B17C27]" />
              ) : (
                <Pause className="h-4 w-4 text-[#B17C27]" />
              )}
              {isPaused ? "Resume playback" : "Pause playback"}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = cardMenuStory;
                setCardMenuStory(null);
                handleToggleSave(target);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              <Bookmark
                className={`h-4 w-4 text-[#B17C27] ${
                  cardMenuStory.savedByMe ? "fill-current" : ""
                }`}
              />
              {cardMenuStory.savedByMe
                ? `Saved (${cardMenuStory.savesCount})`
                : `Save Reel (${cardMenuStory.savesCount})`}
            </button>

            <Link
              href={`/store/${cardMenuStory.storeSlug}`}
              onClick={() => setCardMenuStory(null)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
            >
              <Store className="h-4 w-4 text-[#B17C27]" />
              Visit {cardMenuStory.storeName}
            </Link>

            <button
              type="button"
              onClick={() => {
                const target = cardMenuStory;
                setCardMenuStory(null);
                setReportStory(target);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/10"
            >
              <Flag className="h-4 w-4" />
              Report inappropriate content
            </button>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#090E1A] p-5 text-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Report Reel</h3>
              <button
                type="button"
                onClick={() => setReportStory(null)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300">
                Reason
              </label>
              <select
                value={reportReason}
                onChange={(e) =>
                  setReportReason(
                    e.target.value as
                      | "spam"
                      | "misleading"
                      | "inappropriate"
                      | "copyright"
                      | "other"
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#090E1A] px-3 py-2 text-xs text-white"
              >
                <option value="misleading">Misleading product claim</option>
                <option value="spam">Spam or repetitive</option>
                <option value="inappropriate">Inappropriate content</option>
                <option value="copyright">Copyright / IP issue</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300">
                Additional details (optional)
              </label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                maxLength={400}
                placeholder="Describe what is wrong with this reel..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-neutral-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportStory(null)}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportSubmitting}
                className="rounded-lg bg-[#B17C27] px-4 py-2 text-xs font-semibold text-[#090E1A] disabled:opacity-50"
              >
                {reportSubmitting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
