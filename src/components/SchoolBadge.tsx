import React, { useState } from "react";

interface SchoolBadgeProps {
  className?: string;
}

const CREST_SRC = `${import.meta.env.BASE_URL}st-kierans-crest.png`;

/**
 * St Kieran's Primary School crest logo ("Obair agus Onóir").
 * Loads from public/st-kierans-crest.png via import.meta.env.BASE_URL so it resolves
 * reliably on localhost and GitHub Pages (/StKieransMathapp/), with an inline SVG
 * crest fallback if the PNG is ever unavailable.
 */
export default function SchoolBadge({ className = "w-10 h-10" }: SchoolBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src={CREST_SRC}
        alt="St Kieran's Primary School crest"
        onError={() => setImgFailed(true)}
        className={`${className} rounded-full object-contain bg-[#F8F6EE]`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="St Kieran's Primary School crest"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="60" cy="60" r="57.5" fill="#F8F6EE" stroke="#184C2C" strokeWidth="3" />
      <circle cx="60" cy="60" r="32" fill="#F2EEDB" stroke="#184C2C" strokeWidth="4.2" />
      <g fill="#1D5B34" stroke="#133D22" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="51" y="18" width="18" height="84" rx="2" />
        <rect x="18" y="51" width="84" height="18" rx="2" />
      </g>
      <circle cx="60" cy="60" r="9" fill="#184C2C" stroke="#DCE8D5" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="3" fill="#F8F6EE" />
    </svg>
  );
}
