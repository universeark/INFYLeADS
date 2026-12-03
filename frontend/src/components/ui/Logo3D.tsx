import React, { useRef, useState } from 'react';
import { cn } from './Primitives';

interface Logo3DProps {
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  className?: string;
}

export const Logo3D: React.FC<Logo3DProps> = ({
  size = 'sm',
  interactive = true,
  className,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const dims = {
    sm: 'h-9 w-9 rounded-[12px]',
    md: 'h-11 w-11 rounded-[14px]',
    lg: 'h-16 w-16 rounded-[20px]',
  }[size];

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !ref.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = ref.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -ny * 22, ry: nx * 22 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      style={{ perspective: '420px' }}
      className={cn('relative inline-flex shrink-0 select-none', className)}
      aria-hidden="true"
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1f1f29] via-[#0c0c12] to-[#000000] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-2px_6px_rgba(0,0,0,0.75)] border border-white/15',
          dims
        )}
      >
        {/* Ambient inner 3D rim light */}
        <div
          className="pointer-events-none absolute -top-3 -left-3 h-8 w-8 rounded-full bg-[#E8FF1F]/25 blur-md"
          style={{ transform: 'translateZ(4px)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-3 -right-3 h-8 w-8 rounded-full bg-indigo-500/35 blur-md"
          style={{ transform: 'translateZ(4px)' }}
        />

        {/* Sculpted 3D Infinity-Lead Prism SVG */}
        <svg
          viewBox="0 0 64 64"
          className="relative z-10 h-[72%] w-[72%] drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
          style={{ transform: 'translateZ(10px)' }}
          fill="none"
        >
          <defs>
            <linearGradient id="infyFacetA" x1="8" y1="14" x2="56" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#A9B2FF" />
              <stop offset="100%" stopColor="#2E43FF" />
            </linearGradient>
            <linearGradient id="infyFacetB" x1="56" y1="14" x2="12" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F4FFB8" />
              <stop offset="50%" stopColor="#E8FF1F" />
              <stop offset="100%" stopColor="#7C9A00" />
            </linearGradient>
            <linearGradient id="infyShadow" x1="16" y1="20" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#09090f" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Back 3D extrusion bevel */}
          <path
            d="M19 42C12.373 42 7 36.627 7 30C7 23.373 12.373 18 19 18C25.5 18 29.5 23.5 32 30C34.5 36.5 38.5 42 45 42C51.627 42 57 36.627 57 30C57 23.373 51.627 18 45 18C38.5 18 34.5 23.5 32 30"
            stroke="url(#infyShadow)"
            strokeWidth="8"
            strokeLinecap="round"
            transform="translate(1.5, 2.5)"
          />

          {/* Left-to-right sculpted ribbon (Silver-Indigo Metallic) */}
          <path
            d="M19 42C12.373 42 7 36.627 7 30C7 23.373 12.373 18 19 18C25.5 18 29.5 23.5 32 30C34.5 36.5 38.5 42 45 42C51.627 42 57 36.627 57 30C57 23.373 51.627 18 45 18"
            stroke="url(#infyFacetA)"
            strokeWidth="6.5"
            strokeLinecap="round"
          />

          {/* Over-crossing Lead Vector Ribbon (Electric Lime 3D Bevel) */}
          <path
            d="M45 18C38.5 18 34.5 23.5 32 30C29.5 36.5 25.5 42 19 42"
            stroke="url(#infyFacetB)"
            strokeWidth="6.5"
            strokeLinecap="round"
          />

          {/* Specular top highlight edge */}
          <path
            d="M14 23.5C15.5 21.5 17.2 20.5 19 20.5C23 20.5 26 23 28.5 26.5"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Precision Forward Lead Node */}
          <circle cx="48.5" cy="18.5" r="3.2" fill="#E8FF1F" />
          <circle cx="48.5" cy="18.5" r="1.2" fill="#0b0b0c" />
        </svg>
      </div>
    </div>
  );
};
