import React from "react";

interface ClassroomBackdropProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Playful soft-sky & pastel classroom frame with low-opacity maths doodles
 * (rulers, stars, geometric shapes, symbols, and numbers) used exclusively on
 * pupil-facing screens (Lesson Projector & Pupil Check-In Kiosk).
 */
export default function ClassroomBackdrop({
  children,
  className = "",
}: ClassroomBackdropProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-2 border-sky-200/90 bg-gradient-to-br from-[#E6F4FE] via-[#F0F9FF] to-[#FEF9E7] shadow-sm ${className}`}
    >
      {/* Subtle low-opacity tiled pastel maths doodles */}
      <svg
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.18]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="st-kierans-maths-doodles"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            {/* Mini Ruler with tick marks */}
            <g transform="translate(18, 22) rotate(-14)" stroke="#0284C7" fill="none" strokeWidth="2">
              <rect x="0" y="0" width="66" height="18" rx="4" fill="#BAE6FD" fillOpacity="0.45" />
              <line x1="11" y1="0" x2="11" y2="8" />
              <line x1="22" y1="0" x2="22" y2="11" />
              <line x1="33" y1="0" x2="33" y2="8" />
              <line x1="44" y1="0" x2="44" y2="11" />
              <line x1="55" y1="0" x2="55" y2="8" />
            </g>

            {/* Friendly 5-point Star */}
            <path
              d="M150 22 L155 34 L168 35 L158 43 L161 56 L150 49 L139 56 L142 43 L132 35 L145 34 Z"
              fill="#FDE68A"
              stroke="#D97706"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            {/* Triangle (Shape & Space) */}
            <polygon
              points="210,74 230,108 190,108"
              fill="#FFEDD5"
              stroke="#EA580C"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Soft Circle + Right Angle Square */}
            <circle cx="42" cy="128" r="16" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
            <rect
              x="108"
              y="98"
              width="24"
              height="24"
              rx="4"
              transform="rotate(15 120 110)"
              fill="#EDE9FE"
              stroke="#7C3AED"
              strokeWidth="2"
            />

            {/* Playful Maths Symbols & Numbers */}
            <text
              x="176"
              y="164"
              fill="#0D9488"
              fontSize="22"
              fontWeight="800"
              fontFamily="ui-rounded, system-ui, sans-serif"
            >
              +
            </text>
            <text
              x="82"
              y="188"
              fill="#D97706"
              fontSize="20"
              fontWeight="800"
              fontFamily="ui-rounded, system-ui, sans-serif"
            >
              1 2 3
            </text>
            <text
              x="16"
              y="214"
              fill="#7C3AED"
              fontSize="20"
              fontWeight="800"
              fontFamily="ui-rounded, system-ui, sans-serif"
            >
              ½
            </text>
            <text
              x="204"
              y="218"
              fill="#EA580C"
              fontSize="20"
              fontWeight="800"
              fontFamily="ui-rounded, system-ui, sans-serif"
            >
              ×
            </text>

            {/* Mini Bar Chart Doodle (Handling Data) */}
            <g transform="translate(136, 178)" stroke="#7C3AED" strokeWidth="1.8" fill="#DDD6FE">
              <rect x="0" y="16" width="8" height="16" rx="1.5" />
              <rect x="12" y="8" width="8" height="24" rx="1.5" />
              <rect x="24" y="2" width="8" height="30" rx="1.5" />
            </g>

            {/* Small Sparkle Star */}
            <path
              d="M84 62 L87 70 L95 73 L87 76 L84 84 L81 76 L73 73 L81 70 Z"
              fill="#BAE6FD"
              stroke="#0284C7"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#st-kierans-maths-doodles)" />
      </svg>

      {/* Foreground Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
