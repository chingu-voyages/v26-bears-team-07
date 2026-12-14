import React from "react";
import type { BannerTheme } from "@/db/schema";
import { BANNER_THEME_STYLES } from "@/lib/utils";

interface ClassBannerArtworkProps {
  theme: BannerTheme;
  compact?: boolean;
}

/**
 * Pure SVG conservatory musical-staff & harmonic artwork overlay
 * rendered directly over class cards and hero banners — zero external image URLs.
 */
export function ClassBannerArtwork({
  theme,
  compact = false,
}: ClassBannerArtworkProps) {
  const palette = BANNER_THEME_STYLES[theme] ?? BANNER_THEME_STYLES.indigo;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${palette.bg} 0%, ${palette.deep} 100%)`,
      }}
      aria-hidden="true"
    >
      <svg
        className="h-full w-full"
        viewBox={compact ? "0 0 420 140" : "0 0 960 200"}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Warm radial spotlight */}
        <circle
          cx={compact ? "360" : "820"}
          cy={compact ? "30" : "45"}
          r={compact ? "130" : "240"}
          fill={palette.accent}
          fillOpacity="0.16"
        />

        {/* Five-line Musical Staff */}
        {[0, 12, 24, 36, 48].map((offset) => (
          <line
            key={offset}
            x1="0"
            y1={(compact ? 44 : 62) + offset}
            x2={compact ? "420" : "960"}
            y2={(compact ? 44 : 62) + offset}
            stroke="#FDFBF7"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
        ))}

        {/* Bar lines */}
        {(compact ? [150, 295] : [260, 520, 760]).map((x) => (
          <line
            key={x}
            x1={x}
            y1={compact ? 44 : 62}
            x2={x}
            y2={compact ? 92 : 110}
            stroke="#FDFBF7"
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />
        ))}

        {/* Stylized sculptural beamed eighth notes & phrasing slur */}
        <g
          transform={
            compact ? "translate(275, 22) scale(0.95)" : "translate(680, 34) scale(1.15)"
          }
          opacity="0.26"
        >
          {/* Phrasing slur */}
          <path
            d="M12 68C38 42 86 40 116 58"
            stroke={palette.accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Beamed eighth notes */}
          <ellipse
            cx="28"
            cy="74"
            rx="7"
            ry="5.2"
            transform="rotate(-18 28 74)"
            fill="#FDFBF7"
          />
          <line x1="34" y1="72" x2="34" y2="34" stroke="#FDFBF7" strokeWidth="2.2" />

          <ellipse
            cx="62"
            cy="62"
            rx="7"
            ry="5.2"
            transform="rotate(-18 62 62)"
            fill="#FDFBF7"
          />
          <line x1="68" y1="60" x2="68" y2="26" stroke="#FDFBF7" strokeWidth="2.2" />

          <path
            d="M33 34L69 25V31L33 40V34Z"
            fill={palette.accent}
          />

          {/* Quarter note + sharp sign */}
          <ellipse
            cx="104"
            cy="68"
            rx="7"
            ry="5.2"
            transform="rotate(-18 104 68)"
            fill="#FDFBF7"
          />
          <line x1="110" y1="66" x2="110" y2="28" stroke="#FDFBF7" strokeWidth="2.2" />
          <path
            d="M84 56V74M90 54V72M81 62L93 59M81 69L93 66"
            stroke={palette.accent}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Crescendo hairpin near bottom right */}
        <path
          d={
            compact
              ? "M250 118L340 110M250 118L340 126"
              : "M640 156L790 144M640 156L790 168"
          }
          stroke={palette.accent}
          strokeOpacity="0.32"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
