'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CardId, parseCard } from '@/engine';
import { CardCenterArt, ChundanVallamBack, SuitIcon } from './CardArt';
import { soundEngine } from '@/audio/soundEngine';

export interface PlayingCardProps {
  cardId?: CardId;
  faceDown?: boolean;
  isTrumpReserve?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showPointsBadge?: boolean;
  interactive3D?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayingCardProps['size']>, string> = {
  xs: 'w-11 h-16 rounded-lg',
  sm: 'w-16 h-24 rounded-xl',
  md: 'w-22 h-32 sm:w-25 sm:h-36 rounded-xl',
  lg: 'w-26 h-38 sm:w-30 sm:h-43 rounded-2xl',
};

export function PlayingCard({
  cardId,
  faceDown = false,
  isTrumpReserve = false,
  playable = false,
  dimmed = false,
  selected = false,
  size = 'md',
  showPointsBadge = false,
  interactive3D = false,
  onClick,
  className = '',
}: PlayingCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const info = cardId ? parseCard(cardId) : null;
  const isRed = info ? info.suit === 'H' || info.suit === 'D' : false;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive3D || !playable) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 20;
    const rx = (0.5 - py) * 18;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, hovered: true });
  };

  const handleMouseEnter = () => {
    if (interactive3D && playable) {
      soundEngine.playHoverTick();
      setTilt((prev) => ({ ...prev, hovered: true }));
    }
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  const showFront = !faceDown && info !== null;

  return (
    <motion.button
      type="button"
      disabled={!onClick || (!playable && interactive3D)}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 900,
        transformStyle: 'preserve-3d',
      }}
      animate={{
        rotateX: tilt.rx,
        rotateY: showFront ? tilt.ry : 180,
        y: selected ? -22 : tilt.hovered && playable ? -18 : 0,
        scale: selected ? 1.07 : tilt.hovered && playable ? 1.05 : 1,
      }}
      transition={{
        type: 'spring',
        stiffness: 380,
        damping: 26,
        mass: 0.7,
      }}
      className={`relative select-none text-left transition-opacity duration-200 ${SIZE_CLASSES[size]} ${
        playable ? 'cursor-pointer' : onClick ? 'cursor-pointer' : 'cursor-default'
      } ${
        dimmed ? 'opacity-55 brightness-[0.82] saturate-75' : 'opacity-100'
      } ${className}`}
    >
      {/* Golden Kasavu Aura when hovered or selected */}
      {(selected || (tilt.hovered && playable)) && (
        <div
          className="absolute -inset-1.5 rounded-[inherit] pointer-events-none transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(circle, rgba(246,227,166,0.65) 0%, rgba(223,184,88,0.28) 55%, transparent 78%)',
            filter: 'blur(6px)',
          }}
        />
      )}

      {/* Front Face */}
      <div
        style={{ backfaceVisibility: 'hidden' }}
        className={`absolute inset-0 rounded-[inherit] bg-[#FAF6EC] border ${
          selected || (tilt.hovered && playable)
            ? 'border-[#DFB858] shadow-[0_18px_34px_rgba(0,0,0,0.48),0_0_20px_rgba(223,184,88,0.45)]'
            : 'border-[#DED4BE] shadow-[0_10px_22px_rgba(0,0,0,0.38)]'
        } overflow-hidden flex flex-col justify-between p-1.5 sm:p-2`}
      >
        {/* Dynamic specular glare on 3D tilt */}
        {tilt.hovered && playable && (
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,250,230,0.85), transparent 60%)`,
            }}
          />
        )}

        {info && (
          <>
            {/* Top-Left Corner Pip */}
            <div className="flex flex-col items-center leading-none w-5 sm:w-6 z-10">
              <span
                className={`font-bold tracking-tight ${
                  size === 'sm' ? 'text-xs' : 'text-sm sm:text-base'
                } ${isRed ? 'text-[#B6332B]' : 'text-[#183326]'}`}
              >
                {info.rank}
              </span>
              <SuitIcon
                suit={info.suit}
                className={size === 'sm' ? 'w-2.5 h-2.5 mt-0.5' : 'w-3 h-3 sm:w-3.5 sm:h-3.5 mt-0.5'}
              />
            </div>

            {/* Center Art Area */}
            <div className="absolute inset-x-3 inset-y-5 sm:inset-x-3.5 sm:inset-y-6 pointer-events-none flex items-center justify-center">
              <CardCenterArt rank={info.rank} suit={info.suit} />
            </div>

            {/* Optional 28-point value pill in top-right */}
            {showPointsBadge && info.points > 0 && size !== 'xs' && size !== 'sm' && (
              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-full bg-[#DFB858]/22 border border-[#C89D3C]/45 text-[9px] font-mono font-bold text-[#7A5912] z-10">
                +{info.points}
              </span>
            )}

            {/* Bottom-Right Mirrored Corner Pip */}
            <div className="self-end flex flex-col items-center leading-none w-5 sm:w-6 rotate-180 z-10">
              <span
                className={`font-bold tracking-tight ${
                  size === 'sm' ? 'text-xs' : 'text-sm sm:text-base'
                } ${isRed ? 'text-[#B6332B]' : 'text-[#183326]'}`}
              >
                {info.rank}
              </span>
              <SuitIcon
                suit={info.suit}
                className={size === 'sm' ? 'w-2.5 h-2.5 mt-0.5' : 'w-3 h-3 sm:w-3.5 sm:h-3.5 mt-0.5'}
              />
            </div>
          </>
        )}
      </div>

      {/* Back Face (Rotated 180deg in 3D space) */}
      <div
        style={{
          backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
        }}
        className="absolute inset-0 rounded-[inherit] shadow-[0_10px_22px_rgba(0,0,0,0.42)]"
      >
        <ChundanVallamBack isTrumpReserve={isTrumpReserve} />
      </div>
    </motion.button>
  );
}
