"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface AfricanLoaderProps {
  label?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  fullHeight?: boolean;
}

/**
 * Smooth African-inspired animated loader combining GSAP stroke-drawings,
 * Adinkra concentric geometry, mudcloth chevrons, and branching root veins.
 */
export function AfricanLoader({
  label = "Loading HiveMind...",
  variant = "light",
  size = "md",
  fullHeight = false,
}: AfricanLoaderProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Smooth continuous rotation of outer Adinkra compass ring
      gsap.to(".african-loader-ring", {
        rotation: 360,
        duration: 9,
        repeat: -1,
        ease: "none",
        transformOrigin: "50% 50%",
      });

      // Counter-rotation of inner mudcloth diamond ring
      gsap.to(".african-loader-inner-ring", {
        rotation: -360,
        duration: 14,
        repeat: -1,
        ease: "none",
        transformOrigin: "50% 50%",
      });

      // Smooth hand-drawn stroke-dashoffset pulse on the central root-tree & drum emblem
      gsap.fromTo(
        ".african-loader-draw",
        { strokeDashoffset: 120, opacity: 0.45 },
        {
          strokeDashoffset: 0,
          opacity: 1,
          duration: 1.6,
          repeat: -1,
          yoyo: true,
          ease: "power2.inOut",
          stagger: 0.12,
        }
      );

      // Gentle rhythmic pulse on cardinal cowrie/diamond nodes
      gsap.to(".african-loader-node", {
        scale: 1.25,
        opacity: 1,
        duration: 0.85,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.18,
        transformOrigin: "50% 50%",
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const dims =
    size === "sm" ? "h-12 w-12" : size === "lg" ? "h-24 w-24" : "h-16 w-16";
  const isDark = variant === "dark";
  const primaryStroke = "#B17C27";
  const secondaryStroke = isDark ? "#FFFFFF" : "#090E1A";

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3.5 ${
        fullHeight ? "min-h-[60vh] w-full" : ""
      }`}
    >
      <div className={`relative ${dims}`}>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-full w-full overflow-visible"
        >
          {/* Outer Adinkra Compass Ring */}
          <g className="african-loader-ring">
            <circle
              cx="60"
              cy="60"
              r="52"
              stroke={primaryStroke}
              strokeWidth="1.5"
              strokeDasharray="10 6 3 6"
              strokeOpacity="0.85"
            />
            {/* Cardinal Mudcloth Chevrons */}
            <path
              d="M54 6 L60 1 L66 6 M114 54 L119 60 L114 66 M54 114 L60 119 L66 114 M6 54 L1 60 L6 66"
              stroke={secondaryStroke}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.7"
            />
          </g>

          {/* Inner Geometric Octagon / Kente Lattice */}
          <g className="african-loader-inner-ring">
            <path
              d="M60 20 L88 32 L100 60 L88 88 L60 100 L32 88 L20 60 L32 32 Z"
              stroke={secondaryStroke}
              strokeWidth="1.2"
              strokeOpacity="0.28"
              strokeDasharray="6 4"
            />
            {/* 4 Diamond Nodes */}
            <path
              className="african-loader-node"
              d="M60 16 L64 20 L60 24 L56 20 Z"
              fill={primaryStroke}
            />
            <path
              className="african-loader-node"
              d="M100 56 L104 60 L100 64 L96 60 Z"
              fill={primaryStroke}
            />
            <path
              className="african-loader-node"
              d="M60 96 L64 100 L60 104 L56 100 Z"
              fill={primaryStroke}
            />
            <path
              className="african-loader-node"
              d="M20 56 L24 60 L20 64 L16 60 Z"
              fill={primaryStroke}
            />
          </g>

          {/* Central African Roots & Calabash Emblem (Animated Line Drawing) */}
          <path
            className="african-loader-draw"
            d="M60 34 V86 M60 48 L46 38 M60 48 L74 38 M60 66 L44 78 M60 66 L76 78"
            stroke={primaryStroke}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="120"
          />
          <path
            className="african-loader-draw"
            d="M46 58 Q60 44 74 58 Q60 72 46 58 Z"
            stroke={secondaryStroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="120"
          />
          <circle cx="60" cy="58" r="3.5" fill={primaryStroke} />
        </svg>
      </div>

      {label && (
        <div className="flex flex-col items-center gap-1 text-center">
          <p
            className={`text-xs font-semibold tracking-wide ${
              isDark ? "text-neutral-200" : "text-[#090E1A]"
            }`}
          >
            {label}
          </p>
          <div className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-sm bg-[#B17C27]" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#B17C27]" />
            <span className="h-1 w-4 rounded-sm bg-[#B17C27]" />
          </div>
        </div>
      )}
    </div>
  );
}
