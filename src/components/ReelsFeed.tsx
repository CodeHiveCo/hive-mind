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
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatNaira } from "@/lib/format";
import type { StoryFeedItem } from "@/app/api/stories/route";

interface TrayVendor {
  vendorId: string;
  storeName: string;
  storeSlug: string;
  thumbnailUrl: string;
  mediaType: "image" | "video";
}

const PAGE_SIZE = 4;

export function ReelsFeed({ initialStoreSlug }: { initialStoreSlug?: string }) {
  const router = useRouter();
  const { addItem } = useCart();

  const [stories, setStories] = useState<StoryFeedItem[]>([]);
  const [trayVendors, setTrayVendors] = useState<TrayVendor[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialStoreSlug ?? null
  );
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replaySeed, setReplaySeed] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }, []);

  // Initial & filter-switch AJAX fetch (only sets state inside async callbacks)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      offset: "0",
      limit: String(PAGE_SIZE),
    });
    if (selectedSlug) params.set("storeSlug", selectedSlug);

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
  }, [selectedSlug]);

  const handleSelectVendor = (slug: string | null) => {
    if (slug === selectedSlug) return;
    setLoading(true);
    setSelectedSlug(slug);
  };

  // AJAX infinite prefetch when approaching end of loaded stories
  const loadMoreStories = useCallback(
    (slug: string | null, offset: number) => {
      setLoadingMore(true);
      const params = new URLSearchParams({
        offset: String(offset),
        limit: String(PAGE_SIZE),
      });
      if (slug) params.set("storeSlug", slug);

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

  // IntersectionObserver to track active slide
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
              if (hasMore && !loadingMore && idx >= stories.length - 2) {
                loadMoreStories(selectedSlug, nextOffset);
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
  }, [stories, hasMore, loadingMore, selectedSlug, nextOffset, loadMoreStories]);

  // Video play/pause sync with activeIndex & isPaused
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

  // Replayable progress bar for pictorial (image) stories — loops in place without skipping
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

  // Record a single view after 1.2s of watching active story
  useEffect(() => {
    const current = stories[activeIndex];
    if (!current || viewedIdsRef.current.has(current.id)) return;

    const timer = setTimeout(() => {
      viewedIdsRef.current.add(current.id);
      fetch(`/api/stories/${encodeURIComponent(current.id)}/engage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "view" }),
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
  }, [activeIndex, scrollToSlide]);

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
    const optimisticCount = Math.max(
      0,
      story.likesCount + (optimisticLiked ? 1 : -1)
    );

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
      showToast("Sign in to like vendor stories.");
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

  const handleShare = async (story: StoryFeedItem) => {
    const shareUrl = `${window.location.origin}/reels?storeSlug=${encodeURIComponent(
      story.storeSlug
    )}`;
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

  return (
    <div className="relative flex h-full flex-col bg-[#090E1A] text-white overflow-hidden">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-lg border border-[#B17C27]/40 bg-[#090E1A]/95 px-4 py-2 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Top Horizontal Story Tray (AJAX Filter) */}
      <div className="shrink-0 border-b border-white/10 bg-[#090E1A] px-4 py-2.5">
        <div className="mx-auto flex max-w-4xl items-center gap-2.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleSelectVendor(null)}
            className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              selectedSlug === null
                ? "border-[#B17C27] bg-[#B17C27] text-[#090E1A]"
                : "border-white/10 bg-white/5 text-neutral-300 hover:border-[#B17C27]/60"
            }`}
          >
            All Reels
          </button>

          {trayVendors.map((v) => {
            const isSelected = selectedSlug === v.storeSlug;
            const isCurrentVendor = stories[activeIndex]?.vendorId === v.vendorId;
            return (
              <button
                key={v.vendorId}
                type="button"
                onClick={() => handleSelectVendor(v.storeSlug)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left transition ${
                  isSelected
                    ? "border-[#B17C27] bg-[#B17C27]/15"
                    : "border-white/10 bg-white/5 hover:border-[#B17C27]/60"
                }`}
              >
                <div
                  className={`relative h-7 w-7 overflow-hidden rounded-lg border-2 ${
                    isSelected || isCurrentVendor
                      ? "border-[#B17C27]"
                      : "border-white/25"
                  }`}
                >
                  <Image
                    src={v.thumbnailUrl}
                    alt={v.storeName}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="max-w-[130px]">
                  <p className="truncate text-xs font-semibold text-white">
                    {v.storeName}
                  </p>
                  <p className="text-[10px] text-[#B17C27]">
                    {v.mediaType === "video" ? "Video Reel" : "Story"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="h-[min(640px,calc(100%-1.5rem))] w-full max-w-[420px] animate-pulse rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-7 w-7 animate-spin text-[#B17C27]" />
            <p className="text-xs font-semibold text-neutral-300">
              Loading live vendor reels...
            </p>
          </div>
        </div>
      ) : stories.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <Film className="h-10 w-10 text-[#B17C27]" />
          <h1 className="mt-4 text-xl font-bold">No Reels Available</h1>
          <p className="mt-2 max-w-md text-xs text-neutral-400">
            No vendor stories matched this filter. Switch back to all reels or explore the marketplace.
          </p>
          <div className="mt-5 flex items-center gap-3">
            {selectedSlug && (
              <button
                type="button"
                onClick={() => handleSelectVendor(null)}
                className="rounded-lg bg-[#B17C27] px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#c88f32]"
              >
                Show All Reels
              </button>
            )}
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
            return (
              <div
                key={story.id}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                data-index={idx}
                className="mx-auto flex h-full w-full max-w-[440px] snap-start items-center justify-center px-3 py-3"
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
                    {story.mediaType === "video" ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        src={story.mediaUrl}
                        loop
                        playsInline
                        muted={isMuted}
                        onTimeUpdate={(e) => {
                          if (!isActive) return;
                          const vid = e.currentTarget;
                          if (vid.duration > 0) {
                            setProgress((vid.currentTime / vid.duration) * 100);
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={story.mediaUrl}
                        alt={story.caption}
                        fill
                        priority={idx < 2}
                        className="object-cover"
                      />
                    )}

                    {/* Bottom gradient for text legibility */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#090E1A] via-[#090E1A]/70 to-transparent" />

                    {/* Play/Pause Center Indicator */}
                    {isActive && isPaused && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#090E1A]/85 text-[#B17C27]">
                          <Play className="h-7 w-7 fill-current" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Top-Right Controls: Replay, Pause/Play, Mute */}
                  <div className="absolute right-3 top-6 z-20 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReplay}
                      className="rounded-lg bg-[#090E1A]/75 p-2 text-white backdrop-blur hover:bg-[#090E1A]"
                      aria-label="Replay"
                      title="Replay"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      className="rounded-lg bg-[#090E1A]/75 p-2 text-white backdrop-blur hover:bg-[#090E1A]"
                      aria-label={isPaused ? "Play" : "Pause"}
                    >
                      {isPaused ? (
                        <Play className="h-4 w-4" />
                      ) : (
                        <Pause className="h-4 w-4" />
                      )}
                    </button>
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
                  </div>

                  {/* Right-Side Action Rail */}
                  <div className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(story)}
                      className="flex flex-col items-center gap-1 text-white"
                      aria-label="Like story"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-lg backdrop-blur transition ${
                          story.likedByMe
                            ? "bg-[#B17C27] text-[#090E1A]"
                            : "bg-[#090E1A]/75 text-white hover:bg-[#090E1A]"
                        }`}
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            story.likedByMe ? "fill-current" : ""
                          }`}
                        />
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.likesCount}
                      </span>
                    </button>

                    <div className="flex flex-col items-center gap-1 text-white">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090E1A]/75 backdrop-blur">
                        <Eye className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold">
                        {story.viewsCount}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShare(story)}
                      className="flex flex-col items-center gap-1 text-white"
                      aria-label="Share reel"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#090E1A]/75 backdrop-blur hover:bg-[#090E1A]">
                        <Share2 className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold">Share</span>
                    </button>
                  </div>

                  {/* Bottom-Left Storefront & Shoppable Product Card */}
                  <div className="absolute bottom-3.5 left-3 right-16 z-20 space-y-2.5">
                    <div>
                      <Link
                        href={`/store/${story.storeSlug}`}
                        className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-[#B17C27]"
                      >
                        <Store className="h-3.5 w-3.5 text-[#B17C27]" />
                        {story.storeName}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-200">
                        {story.caption}
                      </p>
                    </div>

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
    </div>
  );
}
