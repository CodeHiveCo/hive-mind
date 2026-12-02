"use client";

import { useEffect } from "react";

export function TrackEvent({
  storeSlug,
  productId,
  eventType,
}: {
  storeSlug: string;
  productId?: string;
  eventType: "store_view" | "product_view";
}) {
  useEffect(() => {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeSlug, productId, eventType }),
    }).catch(() => {});
  }, [storeSlug, productId, eventType]);

  return null;
}
