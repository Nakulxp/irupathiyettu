'use client';

import React from 'react';
import { Rank, Suit } from '@/engine';

export function SuitIcon({
  suit,
  className = 'w-4 h-4',
}: {
  suit: Suit;
  className?: string;
}) {
  const isRed = suit === 'H' || suit === 'D';
  const fill = isRed ? '#B6332B' : '#183326';

  switch (suit) {
    case 'S':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
          <path d="M12 2C9 6.5 4 10.2 4 14.5C4 17.4 6.3 19.5 9 19.5C10.4 19.5 11.4 18.9 12 18C12.6 18.9 13.6 19.5 15 19.5C17.7 19.5 20 17.4 20 14.5C20 10.2 15 6.5 12 2ZM10.8 18.5L9.2 22H14.8L13.2 18.5H10.8Z" />
        </svg>
      );
    case 'H':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
          <path d="M12 21.35L10.55 20.03C5.4 15.36 2 12.27 2 8.5C2 5.41 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.08C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.41 22 8.5C22 12.27 18.6 15.36 13.45 20.03L12 21.35Z" />
        </svg>
      );
    case 'D':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
          <path d="M12 2L20.5 12L12 22L3.5 12L12 2Z" />
        </svg>
      );
    case 'C':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
          <path d="M12 2.5C9.6 2.5 7.7 4.4 7.7 6.8C7.7 8.1 8.3 9.3 9.2 10.1C8.5 9.8 7.7 9.6 6.8 9.6C4.4 9.6 2.5 11.5 2.5 13.9C2.5 16.3 4.4 18.2 6.8 18.2C8.6 18.2 10.1 17.1 10.8 15.5L9.3 21.5H14.7L13.2 15.5C13.9 17.1 15.4 18.2 17.2 18.2C19.6 18.2 21.5 16.3 21.5 13.9C21.5 11.5 19.6 9.6 17.2 9.6C16.3 9.6 15.5 9.8 14.8 10.1C15.7 9.3 16.3 8.1 16.3 6.8C16.3 4.4 14.4 2.5 12 2.5Z" />
        </svg>
      );
  }
}

/**
 * King (K): Kathakali Pacha (Noble Emerald Hero) with layered Kireedam halo,
 * crisp white Chutti jawline, and miniature brass Nilavilakku lamp.
 */
export function KathakaliKingArt({ suit }: { suit: Suit }) {
  const accent = suit === 'H' || suit === 'D' ? '#B6332B' : '#1E4631';
  return (
    <svg viewBox="0 0 100 110" className="w-full h-full" aria-hidden="true">
      {/* Outer Kireedam Prabha (Halo Crown) */}
      <circle cx="46" cy="48" r="33" fill="#FAF6EC" stroke="#C89D3C" strokeWidth="2.2" />
      <circle cx="46" cy="48" r="28" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="46" cy="48" r="23.5" fill="#C89D3C" opacity="0.2" />

      {/* Top Crown Finial */}
      <path d="M36 22 L46 8 L56 22 Z" fill="#C89D3C" stroke="#7D5D18" strokeWidth="1.2" />
      <circle cx="46" cy="8" r="3" fill={accent} />

      {/* Tiered Kireedam Dome */}
      <path
        d="M25 46 C25 28, 67 28, 67 46 Z"
        fill={accent}
        stroke="#C89D3C"
        strokeWidth="1.8"
      />
      <path
        d="M29 43 C34 34, 58 34, 63 43"
        fill="none"
        stroke="#F4DC96"
        strokeWidth="1.8"
      />

      {/* Side Thoda Ear Discs */}
      <circle cx="22" cy="57" r="6.5" fill="#C89D3C" stroke="#7D5D18" strokeWidth="1.2" />
      <circle cx="22" cy="57" r="2.8" fill={accent} />
      <circle cx="70" cy="57" r="6.5" fill="#C89D3C" stroke="#7D5D18" strokeWidth="1.2" />
      <circle cx="70" cy="57" r="2.8" fill={accent} />

      {/* White Chutti Frame (Signature Kathakali Paper-Rice Beard Ridge) */}
      <path
        d="M25 54 C24 76, 35 88, 46 89 C57 88, 68 76, 67 54 L62 54 C62 71, 54 81, 46 82 C38 81, 30 71, 30 54 Z"
        fill="#FFFFFF"
        stroke="#2C2418"
        strokeWidth="1.4"
      />

      {/* Pacha Green Noble Face */}
      <path
        d="M30 46 C30 70, 38 80, 46 80 C54 80, 62 70, 62 46 Z"
        fill="#3E8E5A"
        stroke="#183326"
        strokeWidth="1.3"
      />

      {/* Forehead Namam / Tilakam */}
      <path d="M42 46 L46 53 L50 46" fill="none" stroke="#F6E3A6" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="46" cy="49" r="1.6" fill="#B6332B" />

      {/* Dramatic Kajal Brows & Eyes */}
      <path d="M33 55 Q39 50 44 55" fill="none" stroke="#121A15" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M48 55 Q53 50 59 55" fill="none" stroke="#121A15" strokeWidth="2.1" strokeLinecap="round" />
      <ellipse cx="39" cy="58.5" rx="4.2" ry="2.2" fill="#FFFDF8" stroke="#121A15" strokeWidth="1.2" />
      <circle cx="39" cy="58.5" r="1.4" fill="#121A15" />
      <ellipse cx="53" cy="58.5" rx="4.2" ry="2.2" fill="#FFFDF8" stroke="#121A15" strokeWidth="1.2" />
      <circle cx="53" cy="58.5" r="1.4" fill="#121A15" />

      {/* Coral Lips */}
      <path d="M40 70 Q46 67 52 70 Q46 74 40 70 Z" fill="#C4382F" />

      {/* Miniature Brass Nilavilakku Lamp on Right (matching chosen concept!) */}
      <g transform="translate(73, 56)">
        {/* Flame */}
        <path d="M11 2 C8 7, 9 11, 11 12 C13 11, 14 7, 11 2 Z" fill="#E8A938" />
        {/* Stem & Oil Bowl */}
        <ellipse cx="11" cy="15" rx="8" ry="2.4" fill="#C89D3C" stroke="#7D5D18" strokeWidth="1" />
        <rect x="9.6" y="17" width="2.8" height="14" fill="#C89D3C" />
        <ellipse cx="11" cy="24" rx="4.5" ry="1.4" fill="#C89D3C" />
        <path d="M4 34 L18 34 L15 30 L7 30 Z" fill="#C89D3C" stroke="#7D5D18" strokeWidth="1" />
      </g>
    </svg>
  );
}

/**
 * Queen (Q): Minimalist Kasavu-gold Kathakali Minukku line-art portrait
 * (matching the graceful gold line-art Queen in the Monsoon Banana Leaf concept).
 */
export function KathakaliQueenArt({ suit }: { suit: Suit }) {
  const accent = suit === 'H' || suit === 'D' ? '#B6332B' : '#183326';
  return (
    <svg viewBox="0 0 100 110" className="w-full h-full" aria-hidden="true">
      {/* Delicate Concentric Golden Halo */}
      <circle cx="50" cy="52" r="34" fill="none" stroke="#C89D3C" strokeWidth="1.8" />
      <circle cx="50" cy="52" r="29" fill="none" stroke="#C89D3C" strokeWidth="1" strokeDasharray="2.5 2.5" />

      {/* Lotus Crown Silhouette */}
      <path
        d="M28 48 C30 28, 42 22, 50 18 C58 22, 70 28, 72 48"
        fill="#F5E9C9"
        fillOpacity="0.45"
        stroke="#C89D3C"
        strokeWidth="1.8"
      />
      <path d="M35 45 C40 32, 60 32, 65 45" fill="none" stroke="#C89D3C" strokeWidth="1.4" />
      <circle cx="50" cy="18" r="2.8" fill={accent} />

      {/* Ornamental Thoda Ear Rings */}
      <circle cx="25" cy="58" r="5.5" fill="#FAF6EC" stroke="#C89D3C" strokeWidth="1.6" />
      <circle cx="25" cy="58" r="2" fill={accent} />
      <circle cx="75" cy="58" r="5.5" fill="#FAF6EC" stroke="#C89D3C" strokeWidth="1.6" />
      <circle cx="75" cy="58" r="2" fill={accent} />

      {/* Minukku Warm Golden-Ivory Face */}
      <path
        d="M31 48 C31 72, 40 84, 50 85 C60 84, 69 72, 69 48 Z"
        fill="#FBF3DF"
        stroke="#B98B2D"
        strokeWidth="1.8"
      />

      {/* Vermilion Tilakam */}
      <path d="M50 49 L52.2 54 L50 57 L47.8 54 Z" fill={accent} />

      {/* Sweeping Graceful Brows & Lotus Eyes */}
      <path d="M35 57 Q42 52 47 57" fill="none" stroke="#8C6518" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M53 57 Q58 52 65 57" fill="none" stroke="#8C6518" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M36 61 Q42 58 46 61 Q42 64 36 61 Z" fill="#FFFFFF" stroke="#8C6518" strokeWidth="1.3" />
      <circle cx="41.5" cy="61" r="1.3" fill="#2A2118" />
      <path d="M54 61 Q58 58 64 61 Q58 64 54 61 Z" fill="#FFFFFF" stroke="#8C6518" strokeWidth="1.3" />
      <circle cx="58.5" cy="61" r="1.3" fill="#2A2118" />

      {/* Gentle Smile & Kasavu Neck Curve */}
      <path d="M44 73 Q50 76.5 56 73" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M36 86 Q50 94 64 86" fill="none" stroke="#C89D3C" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Jack (J): The 3-Point Boss Card of Irupathiyettu!
 * Styled with a royal Kerala Nettipattam (golden elephant caparison) emblem + 3 point stars.
 */
export function NettipattamJackArt({ suit }: { suit: Suit }) {
  const accent = suit === 'H' || suit === 'D' ? '#B6332B' : '#183326';
  return (
    <svg viewBox="0 0 100 110" className="w-full h-full" aria-hidden="true">
      {/* Golden Nettipattam Shield Silhouette */}
      <path
        d="M50 10 C68 16, 78 32, 76 54 C74 75, 62 91, 50 98 C38 91, 26 75, 24 54 C22 32, 32 16, 50 10 Z"
        fill="#F8EBCB"
        stroke="#C89D3C"
        strokeWidth="2.2"
      />
      <path
        d="M50 16 C64 21, 71 34, 70 53 C68 70, 59 84, 50 91 C41 84, 32 70, 30 53 C29 34, 36 21, 50 16 Z"
        fill="none"
        stroke={accent}
        strokeWidth="1.4"
        strokeDasharray="3 2"
      />

      {/* Beaded Chandra-Surya Bosses */}
      <circle cx="50" cy="27" r="4.2" fill="#C89D3C" />
      <circle cx="38" cy="36" r="3" fill="#C89D3C" />
      <circle cx="62" cy="36" r="3" fill="#C89D3C" />

      {/* Center Bold Suit Medallion */}
      <circle cx="50" cy="54" r="16" fill="#FAF6EC" stroke="#C89D3C" strokeWidth="2" />
      <foreignObject x="37" y="41" width="26" height="26">
        <div className="w-full h-full flex items-center justify-center">
          <SuitIcon suit={suit} className="w-6 h-6" />
        </div>
      </foreignObject>

      {/* Three 28-Point Boss Gems at Bottom of Crest */}
      <circle cx="41" cy="78" r="2.6" fill={accent} />
      <circle cx="50" cy="81" r="3.1" fill={accent} />
      <circle cx="59" cy="78" r="2.6" fill={accent} />
    </svg>
  );
}

type PipCoord = [number, number, boolean?]; // x%, y%, inverted?

const PIP_LAYOUTS: Partial<Record<Rank, PipCoord[]>> = {
  A: [[50, 50]],
  '7': [
    [32, 24],
    [68, 24],
    [50, 37],
    [32, 50],
    [68, 50],
    [32, 76, true],
    [68, 76, true],
  ],
  '8': [
    [32, 22],
    [68, 22],
    [50, 36],
    [32, 50],
    [68, 50],
    [50, 64, true],
    [32, 78, true],
    [68, 78, true],
  ],
  '9': [
    [32, 20],
    [68, 20],
    [32, 40],
    [68, 40],
    [50, 50],
    [32, 60, true],
    [68, 60, true],
    [32, 80, true],
    [68, 80, true],
  ],
  '10': [
    [32, 20],
    [68, 20],
    [50, 31],
    [32, 42],
    [68, 42],
    [32, 58, true],
    [68, 58, true],
    [50, 69, true],
    [32, 80, true],
    [68, 80, true],
  ],
};

export function CardCenterArt({ rank, suit }: { rank: Rank; suit: Suit }) {
  if (rank === 'K') return <KathakaliKingArt suit={suit} />;
  if (rank === 'Q') return <KathakaliQueenArt suit={suit} />;
  if (rank === 'J') return <NettipattamJackArt suit={suit} />;

  if (rank === 'A') {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <SuitIcon suit={suit} className="w-11 h-11 sm:w-12 sm:h-12 drop-shadow-xs" />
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
 * Minimalist Kerala Chundan Vallam (Snake Boat) & river waves back in emerald & Kasavu brass gold.
 */
export function ChundanVallamBack({ isTrumpReserve = false }: { isTrumpReserve?: boolean }) {
  return (
    <div className="relative w-full h-full rounded-[inherit] bg-[#142E21] p-1.5 select-none overflow-hidden">
      {/* Subtle leaf vein sheen */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(125deg, rgba(223,184,88,0.16) 0px, rgba(223,184,88,0.16) 1px, transparent 1px, transparent 11px)',
        }}
      />
      {/* Crisp double Kasavu gold border */}
      <div className="relative w-full h-full rounded-[9px] border border-[#DFB858]/70 flex flex-col items-center justify-center p-1.5">
        <div className="w-full h-full rounded-[6px] border border-[#DFB858]/30 flex flex-col items-center justify-center relative">
          <svg viewBox="0 0 100 120" className="w-4/5 h-4/5" aria-hidden="true">
            {/* Minimalist Chundan Vallam Snake Boat */}
            <path
              d="M12 64 Q46 72 82 58 Q88 53 85 32 Q83 28 80 31 Q82 48 75 54 Q45 64 16 58 L10 53 L12 64 Z"
              fill="none"
              stroke="#DFB858"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Ceremonial Muthukkuda (parasol) near stern */}
            <line x1="25" y1="58" x2="25" y2="44" stroke="#DFB858" strokeWidth="1.4" />
            <path d="M18 45 Q25 39 32 45 Z" fill="none" stroke="#DFB858" strokeWidth="1.4" />
            {/* Minimalist rowers & oars */}
            {[36, 46, 56, 66].map((x) => (
              <g key={x}>
                <circle cx={x} cy={54} r="1.7" fill="#DFB858" />
                <line x1={x} y1="56" x2={x - 4} y2="69" stroke="#DFB858" strokeWidth="1.1" />
              </g>
            ))}
            {/* Triple sinusoidal Kerala backwater waves */}
            <path
              d="M10 74 Q20 70 30 74 T50 74 T70 74 T90 74"
              fill="none"
              stroke="#DFB858"
              strokeWidth="1.3"
              opacity="0.85"
            />
            <path
              d="M14 81 Q24 77 34 81 T54 81 T74 81 T88 81"
              fill="none"
              stroke="#DFB858"
              strokeWidth="1.1"
              opacity="0.55"
            />
          </svg>

          {isTrumpReserve && (
            <div className="absolute bottom-1.5 inset-x-1.5 text-center">
              <span className="inline-block px-1.5 py-0.5 rounded-full bg-[#DFB858]/20 border border-[#DFB858]/60 text-[8px] font-semibold tracking-wider uppercase text-[#F6E3A6]">
                Thuru
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
