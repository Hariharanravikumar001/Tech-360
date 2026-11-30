import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  invertText?: boolean;
}

const SIZE_MAP = {
  sm: 'w-8 h-8',
  md: 'w-9 h-9',
  lg: 'w-10 h-10'
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle = 'Enterprise ITSM',
  invertText = false
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 text-left">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${SIZE_MAP[size]} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tc360-icon-bg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="tc360-icon-ring" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#tc360-icon-bg)" />
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke="url(#tc360-icon-ring)"
          strokeWidth="3.2"
          strokeDasharray="94 18"
          strokeLinecap="round"
        />
        <path
          d="M32 16L44 21.5V31.5C44 39.2 38.9 45.9 32 48.2C25.1 45.9 20 39.2 20 31.5V21.5L32 16Z"
          fill="#0F172A"
          fillOpacity="0.35"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 32.5L30 37L39 27.5"
          stroke="#67E8F9"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48.5" cy="18" r="3" fill="#22D3EE" />
      </svg>
      {showText && (
        <span className="leading-none">
          <span
            className={`block text-sm sm:text-base font-extrabold tracking-tight ${
              invertText ? 'text-white' : 'text-slate-900 dark:text-white'
            }`}
          >
            TechCare 360
          </span>
          {subtitle && (
            <span
              className={`block text-[10px] font-semibold uppercase tracking-wide mt-0.5 ${
                invertText ? 'text-cyan-300' : 'text-blue-600 dark:text-cyan-400'
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
