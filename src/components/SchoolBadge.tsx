import React from "react";

interface SchoolBadgeProps {
  className?: string;
  showTextRing?: boolean;
}

/**
 * Clean inline SVG school badge for St Kieran's Primary School ("Obair agus Onóir").
 * Renders crisply on GitHub Pages, local dev, Projector mode, and A4 print PDFs
 * without relying on any external image path.
 */
export default function SchoolBadge({
  className = "w-10 h-10",
  showTextRing = true,
}: SchoolBadgeProps) {
  const uid = React.useId().replace(/:/g, "");
  const topArcId = `sk-top-arc-${uid}`;
  const bottomArcId = `sk-bottom-arc-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="St Kieran's Primary School crest"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <path id={topArcId} d="M 16,62 A 44,44 0 0,1 104,62" />
        <path id={bottomArcId} d="M 18,64 A 42,42 0 0,0 102,64" />
      </defs>

      {/* Cream Circular Crest Ground */}
      <circle cx="60" cy="60" r="57.5" fill="#F8F6EE" stroke="#184C2C" strokeWidth="3" />
      <circle
        cx="60"
        cy="60"
        r="53"
        fill="none"
        stroke="#184C2C"
        strokeWidth="0.9"
        strokeOpacity="0.35"
      />

      {/* Curved School Name & Motto */}
      {showTextRing && (
        <>
          <text
            fill="#144024"
            fontSize="9.6"
            fontWeight="800"
            fontFamily="Georgia, 'Times New Roman', serif"
            letterSpacing="0.35"
          >
            <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
              St. Kieran&apos;s Primary School
            </textPath>
          </text>
          <text
            fill="#144024"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="Georgia, 'Times New Roman', serif"
            letterSpacing="0.5"
          >
            <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
              Obair agus Onóir
            </textPath>
          </text>
        </>
      )}

      {/* Celtic High Cross Ring */}
      <circle cx="60" cy="60" r="29" fill="#F2EEDB" stroke="#184C2C" strokeWidth="4.2" />
      <circle cx="60" cy="60" r="23.5" fill="none" stroke="#184C2C" strokeWidth="1.5" />
      <circle
        cx="60"
        cy="60"
        r="26.2"
        fill="none"
        stroke="#276E41"
        strokeWidth="1.1"
        strokeDasharray="3.2 2.4"
      />

      {/* Celtic Cross Arms */}
      <g fill="#1D5B34" stroke="#133D22" strokeWidth="1.6" strokeLinejoin="round">
        {/* Vertical Shaft */}
        <rect x="51.5" y="21.5" width="17" height="77" rx="1.6" />
        {/* Horizontal Crossbar */}
        <rect x="21.5" y="51.5" width="77" height="17" rx="1.6" />
      </g>

      {/* Inner Cross Panel Trim */}
      <g fill="none" stroke="#DCE8D5" strokeWidth="1" strokeOpacity="0.85">
        <rect x="54.2" y="24.2" width="11.6" height="71.6" rx="0.8" />
        <rect x="24.2" y="54.2" width="71.6" height="11.6" rx="0.8" />
      </g>

      {/* Subtle Celtic Knotwork Medallions on the 4 Arms */}
      <g fill="#2C7847" stroke="#DCE8D5" strokeWidth="0.9">
        <circle cx="60" cy="34" r="4.2" />
        <circle cx="60" cy="86" r="4.2" />
        <circle cx="34" cy="60" r="4.2" />
        <circle cx="86" cy="60" r="4.2" />
      </g>

      {/* Centre Celtic Boss */}
      <circle cx="60" cy="60" r="8.2" fill="#184C2C" stroke="#DCE8D5" strokeWidth="1.5" />
      <polygon
        points="60,54 66,60 60,66 54,60"
        fill="#2C7847"
        stroke="#F8F6EE"
        strokeWidth="1.1"
      />
      <circle cx="60" cy="60" r="2.2" fill="#F8F6EE" />
    </svg>
  );
}
