import React from "react";

interface AfricanRootsBackgroundProps {
  variant?: "light" | "dark" | "stone";
  className?: string;
}

/**
 * Subtle SVG African Roots & Mudcloth-inspired linework overlay.
 * Renders crisp geometric chevrons, diamond nodes, and branching root veins
 * on top of solid brand surfaces (#FFFFFF, #F7F6F3, #090E1A).
 */
export function AfricanRootsBackground({
  variant = "light",
  className = "",
}: AfricanRootsBackgroundProps) {
  const strokePrimary = variant === "dark" ? "#B17C27" : "#B17C27";
  const strokeSecondary = variant === "dark" ? "#FFFFFF" : "#090E1A";
  const opacity = variant === "dark" ? "opacity-[0.09]" : "opacity-[0.065]";
  const id = `african-roots-${variant}`;

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${opacity} ${className}`}
    >
      <defs>
        <pattern
          id={id}
          width="160"
          height="160"
          patternUnits="userSpaceOnUse"
        >
          {/* Vertical & branching root veins */}
          <path
            d="M20 0 V48 L8 68 M20 48 L34 72 M20 78 V160 M100 0 V36 L86 58 M100 36 L116 60 M100 92 V160"
            fill="none"
            stroke={strokePrimary}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          {/* Mudcloth geometric chevrons */}
          <path
            d="M44 24 L60 12 L76 24 M44 36 L60 24 L76 36 M124 116 L140 104 L156 116 M124 128 L140 116 L156 128"
            fill="none"
            stroke={strokeSecondary}
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Interlocking Adinkra diamond & cross-root nodes */}
          <path
            d="M60 88 L72 100 L60 112 L48 100 Z M60 94 L66 100 L60 106 L54 100 Z"
            fill="none"
            stroke={strokePrimary}
            strokeWidth="1.1"
          />
          <path
            d="M138 30 L148 40 L138 50 L128 40 Z M0 124 H36 M110 144 H160"
            fill="none"
            stroke={strokeSecondary}
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/**
 * Crisp horizontal African geometric root-line divider.
 */
export function AfricanRootDivider({
  dark = false,
  className = "",
}: {
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex w-full items-center gap-3 ${className}`}
    >
      <div
        className={`h-px flex-1 ${
          dark ? "bg-[#B17C27]/30" : "bg-[#090E1A]/15"
        }`}
      />
      <svg
        width="64"
        height="14"
        viewBox="0 0 64 14"
        fill="none"
        className="shrink-0 text-[#B17C27]"
      >
        <path
          d="M2 7 H18 L24 2 L32 12 L40 2 L46 7 H62"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 2 L36 7 L32 12 L28 7 Z"
          fill="currentColor"
          fillOpacity="0.85"
        />
      </svg>
      <div
        className={`h-px flex-1 ${
          dark ? "bg-[#B17C27]/30" : "bg-[#090E1A]/15"
        }`}
      />
    </div>
  );
}
