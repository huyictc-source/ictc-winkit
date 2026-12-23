import React from 'react';

interface IctcLogoProps {
  size?: number;
  className?: string;
}

export const IctcLogo: React.FC<IctcLogoProps> = ({ size = 36, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="ICTC Tech Suite Logo"
  >
    <rect width="64" height="64" rx="14" fill="#0052CC" />
    <rect x="2" y="2" width="60" height="60" rx="12" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
    <rect x="40" y="9" width="15" height="4.5" rx="2.25" fill="#06B6D4" />
    <circle cx="35.5" cy="11.25" r="2.25" fill="#7DD3FC" />
    <text
      x="32"
      y="37"
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily="Segoe UI, Inter, sans-serif"
      fontWeight="800"
      fontSize="19"
      letterSpacing="0.8"
    >
      ICTC
    </text>
    <rect x="9" y="48" width="22" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.3" />
    <rect x="9" y="53" width="13" height="2.5" rx="1.25" fill="#06B6D4" />
  </svg>
);
