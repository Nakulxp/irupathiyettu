'use client';

import React from 'react';
import { Rank, Suit } from '@/engine';

/**
 * High-contrast, 3D-shaded suit emblems.
 * Diamonds & Hearts use vibrant vermilion-crimson (#D92D20 -> #9B1C1C) so they pop cleanly
 * against both ivory card stock and emerald tabletops.
 */
export function SuitIcon({
  suit,
  className = 'w-4 h-4',
}: {
  suit: Suit;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, '');
  const isRed = suit === 'H' || suit === 'D';
  const gradId = `suit-grad-${suit}-${uid}`;

  return (
    <svg viewBox="0 0 24 24" className={`${className} drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]`} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="20%" y1="10%" x2="80%" y2="95%">
          {isRed ? (
            <>
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="55%" stopColor="#C82323" />
              <stop offset="100%" stopColor="#8E1414" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#264E3B" />
              <stop offset="55%" stopColor="#153224" />
              <stop offset="100%" stopColor="#0B1C14" />
            </>
          )}
        </linearGradient>
      </defs>

      {suit === 'S' && (
        <path
          fill={`url(#${gradId})`}
          d="M12 1.8C8.8 6.4 3.6 10.1 3.6 14.6C3.6 17.6 6 19.8 8.8 19.8C10.3 19.8 11.4 19.1 12 18.2C12.6 19.1 13.7 19.8 15.2 19.8C18 19.8 20.4 17.6 20.4 14.6C20.4 10.1 15.2 6.4 12 1.8ZM10.7 18.6L9 22.2H15L13.3 18.6H10.7Z"
        />
      )}
      {suit === 'H' && (
        <path
          fill={`url(#${gradId})`}
          d="M12 21.6L10.5 20.2C5.1 15.3 1.8 12.1 1.8 8.3C1.8 5.1 4.3 2.6 7.5 2.6C9.3 2.6 11 3.5 12 4.8C13 3.5 14.7 2.6 16.5 2.6C19.7 2.6 22.2 5.1 22.2 8.3C22.2 12.1 18.9 15.3 13.5 20.2L12 21.6Z"
        />
      )}
      {suit === 'D' && (
        <path
          fill={`url(#${gradId})`}
          stroke="#7F1313"
          strokeWidth="0.6"
          d="M12 1.6L21.2 12L12 22.4L2.8 12L12 1.6Z"
        />
      )}
      {suit === 'C' && (
        <path
          fill={`url(#${gradId})`}
          d="M12 2.2C9.5 2.2 7.5 4.2 7.5 6.7C7.5 8 8.1 9.2 9 10C8.3 9.7 7.5 9.5 6.6 9.5C4.1 9.5 2.1 11.5 2.1 14C2.1 16.5 4.1 18.5 6.6 18.5C8.5 18.5 10.1 17.3 10.8 15.7L9.2 21.8H14.8L13.2 15.7C13.9 17.3 15.5 18.5 17.4 18.5C19.9 18.5 21.9 16.5 21.9 14C21.9 11.5 19.9 9.5 17.4 9.5C16.5 9.5 15.7 9.7 15 10C15.9 9.2 16.5 8 16.5 6.7C16.5 4.2 14.5 2.2 12 2.2Z"
        />
      )}
    </svg>
  );
}

/**
 * Gemini-generated high-res court illustrations blended seamlessly onto warm ivory card stock.
 */
function CourtArtwork({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-lg">
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-[108%] h-[108%] object-cover object-center mix-blend-multiply select-none pointer-events-none"
      />
    </div>
  );
}

type PipCoord = [number, number, boolean?];

const PIP_LAYOUTS: Partial<Record<Rank, PipCoord[]>> = {
  '7': [
    [30, 22],
    [70, 22],
    [50, 36],
    [30, 50],
    [70, 50],
    [30, 78, true],
    [70, 78, true],
  ],
  '8': [
    [30, 20],
    [70, 20],
    [50, 35],
    [30, 50],
    [70, 50],
    [50, 65, true],
    [30, 80, true],
    [70, 80, true],
  ],
  '9': [
    [30, 18],
    [70, 18],
    [30, 39],
    [70, 39],
    [50, 50],
    [30, 61, true],
    [70, 61, true],
    [30, 82, true],
    [70, 82, true],
  ],
  '10': [
    [30, 18],
    [70, 18],
    [50, 30],
    [30, 42],
    [70, 42],
    [30, 58, true],
    [70, 58, true],
    [50, 70, true],
    [30, 82, true],
    [70, 82, true],
  ],
};

export function CardCenterArt({
  rank,
  suit,
  compact = false,
}: {
  rank: Rank;
  suit: Suit;
  compact?: boolean;
}) {
  if (rank === 'K') {
    return <CourtArtwork src="/cards/king-kathakali.jpg" alt="Kathakali King" />;
  }
  if (rank === 'Q') {
    return <CourtArtwork src="/cards/queen-kathakali.jpg" alt="Kathakali Queen" />;
  }
  if (rank === 'J') {
    return <CourtArtwork src="/cards/jack-nettipattam.jpg" alt="Nettipattam Jack" />;
  }

  if (rank === 'A') {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <SuitIcon suit={suit} className={compact ? 'w-8 h-8' : 'w-11 h-11 sm:w-12 sm:h-12'} />
      </div>
    );
  }

  // On compact (`sm`) table cards, show a bold centered suit + numeral watermark so pips never crowd!
  if (compact) {
    const isRed = suit === 'H' || suit === 'D';
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-0.5">
        <SuitIcon suit={suit} className="w-7 h-7" />
        <span
          className={`text-[10px] font-mono font-bold opacity-60 ${
            isRed ? 'text-[#B6332B]' : 'text-[#183326]'
          }`}
        >
          {rank}
        </span>
      </div>
    );
  }

  const coords = PIP_LAYOUTS[rank] ?? [];
  return (
    <div className="relative w-full h-full">
      {coords.map(([x, y, flip], idx) => (
        <div
          key={idx}
          style={{ left: `${x}%`, top: `${y}%` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 ${flip ? 'rotate-180' : ''}`}
        >
          <SuitIcon suit={suit} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </div>
      ))}
    </div>
  );
}

/**
 * Gemini-generated embossed emerald & Kasavu gold Chundan Vallam card back.
 */
export function ChundanVallamBack({ isTrumpReserve = false }: { isTrumpReserve?: boolean }) {
  return (
    <div className="relative w-full h-full rounded-[inherit] bg-[#142E21] select-none overflow-hidden border border-[#DFB858]/55">
      <img
        src="/cards/card-back-vallam.jpg"
        alt="Chundan Vallam Card Back"
        draggable={false}
        className="w-full h-full object-cover select-none pointer-events-none"
      />
      {isTrumpReserve && (
        <div className="absolute bottom-1.5 inset-x-1.5 text-center">
          <span className="inline-block px-2 py-0.5 rounded-full bg-[#0D2017]/85 border border-[#DFB858]/70 text-[8px] font-bold tracking-wider uppercase text-[#F6E3A6] shadow">
            Thuru
          </span>
        </div>
      )}
    </div>
  );
}
