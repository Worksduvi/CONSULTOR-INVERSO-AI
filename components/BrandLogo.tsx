import React, { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `logoBg_${uid}`;
  const cyanId = `logoCyan_${uid}`;

  return (
    <div
      className={`group relative inline-flex items-center justify-center shrink-0 rounded-xl transition-transform duration-300 hover:scale-105 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Luminous cyan halo on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-2xl bg-cyan-400/0 blur-md transition-all duration-300 group-hover:bg-cyan-400/45"
      />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        width={size}
        height={size}
        className="relative z-10 rounded-xl drop-shadow-[0_0_0_rgba(34,211,238,0)] transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(34,211,238,0.85)]"
      >
        <defs>
          <radialGradient id={bgId} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#112240" />
            <stop offset="100%" stopColor="#070d19" />
          </radialGradient>
          <linearGradient id={cyanId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="112" fill={`url(#${bgId})`} />
        <rect
          x="20"
          y="20"
          width="472"
          height="472"
          rx="96"
          fill="none"
          stroke={`url(#${cyanId})`}
          strokeOpacity="0.38"
          strokeWidth="6"
        />
        <circle
          cx="256"
          cy="256"
          r="168"
          fill="none"
          stroke={`url(#${cyanId})`}
          strokeWidth="7"
          strokeOpacity="0.3"
          strokeDasharray="16 14"
          className="origin-center transition-transform duration-700 group-hover:rotate-45"
        />
        <polygon
          points="256,112 384,328 128,328"
          fill="rgba(165,243,252,0.14)"
          stroke={`url(#${cyanId})`}
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <polygon
          points="256,400 162,216 350,216"
          fill="none"
          stroke="#67e8f9"
          strokeWidth="9"
          strokeLinejoin="round"
          strokeOpacity="0.88"
        />
        <circle cx="256" cy="256" r="28" fill="#070d19" stroke={`url(#${cyanId})`} strokeWidth="11" />
        <circle cx="256" cy="256" r="10" fill="#a5f3fc" />
        <circle cx="256" cy="112" r="14" fill="#67e8f9" />
        <circle cx="128" cy="328" r="14" fill="#38bdf8" />
        <circle cx="384" cy="328" r="14" fill="#06b6d4" />
        <circle cx="256" cy="400" r="12" fill="#a5f3fc" />
      </svg>
    </div>
  );
};

export default BrandLogo;
