import React from "react";

/**
 * Original geometric faceted prism + subtle Ξ architectural mark
 * using Ethereum Graphite (#1A1A1D) and Periwinkle (#627EEA).
 */
export function ForgeMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        fill="#1A1A1D"
        stroke="#1A1A1D"
        strokeWidth="1"
      />
      {/* Outer faceted octahedron prism */}
      <polygon points="16,5 25,16 16,19.5" fill="#627EEA" />
      <polygon points="16,5 7,16 16,19.5" fill="#8EA4FF" />
      <polygon points="16,21.5 25,18 16,27" fill="#4A63C9" />
      <polygon points="16,21.5 7,18 16,27" fill="#FAF9F5" fillOpacity="0.92" />
      {/* Architectural horizontal rule (subtle Xi echo) */}
      <line
        x1="11"
        y1="16"
        x2="21"
        y2="16"
        stroke="#1A1A1D"
        strokeWidth="1.2"
        strokeOpacity="0.45"
      />
    </svg>
  );
}
