'use client';

import Image from 'next/image';

interface ClubCrestProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showOrbit?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'h-8 w-8', px: 32 },
  sm: { box: 'h-10 w-10', px: 40 },
  md: { box: 'h-16 w-16', px: 64 },
  lg: { box: 'h-24 w-24', px: 96 },
  xl: { box: 'h-36 w-36 sm:h-44 sm:w-44', px: 176 },
};

export function ClubCrest({
  size = 'md',
  showOrbit = false,
  className = '',
}: ClubCrestProps) {
  const { box, px } = SIZE_MAP[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center ${box} ${className}`}
    >
      {showOrbit && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full border border-white/[0.08]"
        />
      )}

      <div className="relative h-full w-full overflow-hidden rounded-full border border-white/15 bg-[#07080b] shadow-[0_0_32px_-12px_rgba(79,139,255,0.35)]">
        <Image
          src="/images/interxi-crest.jpg"
          alt="Escudo oficial InterXI FC"
          width={px}
          height={px}
          priority={size === 'xl' || size === 'sm'}
          className="h-full w-full translate-y-[5%] scale-[1.12] object-cover"
        />
      </div>
    </div>
  );
}
