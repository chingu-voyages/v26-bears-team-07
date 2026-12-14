import React from "react";

interface MaestroBearProps {
  className?: string;
  size?: number;
}

export function MaestroBear({ className, size = 38 }: MaestroBearProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      role="img"
      aria-label="Bear Class Maestro Bear"
    >
      <defs>
        <linearGradient
          id="mbFace"
          x1="18"
          y1="18"
          x2="78"
          y2="82"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3556B4" />
          <stop offset="100%" stopColor="#1E3577" />
        </linearGradient>
        <linearGradient
          id="mbBrass"
          x1="34"
          y1="74"
          x2="62"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#DFAA50" />
          <stop offset="100%" stopColor="#B8781E" />
        </linearGradient>
      </defs>
      <circle
        cx="48"
        cy="48"
        r="45"
        fill="#F5F0E6"
        stroke="#E6DFD3"
        strokeWidth="2.5"
      />
      <path
        d="M11 38H85M10 44H86M10 50H86M11 56H85"
        stroke="#26418F"
        strokeOpacity="0.09"
        strokeWidth="1"
      />
      <circle cx="24.5" cy="27" r="11.5" fill="url(#mbFace)" />
      <circle cx="71.5" cy="27" r="11.5" fill="url(#mbFace)" />
      <circle cx="24.5" cy="27" r="6.3" fill="#17285C" />
      <circle cx="71.5" cy="27" r="6.3" fill="#17285C" />
      <ellipse cx="48" cy="48.5" rx="30" ry="27.5" fill="url(#mbFace)" />
      <ellipse cx="48" cy="57.5" rx="14.5" ry="11.5" fill="#FDFBF7" />
      <circle cx="37.2" cy="43.5" r="3.4" fill="#151B29" />
      <circle cx="58.8" cy="43.5" r="3.4" fill="#151B29" />
      <circle cx="38.3" cy="42.3" r="1.1" fill="#FFFFFF" />
      <circle cx="59.9" cy="42.3" r="1.1" fill="#FFFFFF" />
      <ellipse cx="48" cy="52.5" rx="6.2" ry="3.7" fill="#1F367A" />
      <ellipse
        cx="46.4"
        cy="51.4"
        rx="1.8"
        ry="0.9"
        fill="#5D7FD6"
        fillOpacity="0.7"
      />
      <path
        d="M41.5 60.5C43.5 63.4 46 64.2 48 64.2C50 64.2 52.5 63.4 54.5 60.5"
        stroke="#1B1F2A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M48 56.2V63.6"
        stroke="#1B1F2A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M48 76.2L36.5 70.6V81.8L48 76.2Z" fill="url(#mbBrass)" />
      <path d="M48 76.2L59.5 70.6V81.8L48 76.2Z" fill="url(#mbBrass)" />
      <circle cx="48" cy="76.2" r="3.3" fill="#9A6315" />
      <path
        d="M77.5 14.5V23.2C76.7 22.8 75.7 22.7 74.8 23.1C73.4 23.6 72.7 24.9 73.1 26C73.5 27.1 75 27.5 76.4 27C77.6 26.5 78.4 25.5 78.5 24.5V17.4L84.2 15.8V13.1L77.5 14.5Z"
        fill="#C98A2C"
      />
    </svg>
  );
}
