import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  light?: boolean;
}

export const TawafEmblem: React.FC<LogoProps> = ({ className = '', size = 32, light = false }) => {
  const strokeMain = light ? '#F7F4EC' : 'currentColor';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill={light ? 'rgba(24, 61, 53, 0.9)' : '#183D35'}
        stroke={light ? 'rgba(247, 244, 236, 0.25)' : 'rgba(193, 138, 69, 0.35)'}
        strokeWidth="1.5"
      />
      <path
        d="M16 42C16 29.85 23.16 20 32 20C40.84 20 48 29.85 48 42"
        stroke={strokeMain === 'currentColor' ? '#F7F4EC' : strokeMain}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M23 42C23 34.27 27.03 28 32 28C36.97 28 41 34.27 41 42"
        stroke="#C18A45"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M13 46.5C19.5 43.5 25.5 49.5 32 46.5C38.5 43.5 44.5 49.5 51 46.5"
        stroke="#C18A45"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="14" r="3" fill="#C18A45" />
    </svg>
  );
};
