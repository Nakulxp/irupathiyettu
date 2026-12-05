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
  const isCompact = size === 'xs' || size === 'sm';

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive3D) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const maxTilt = playable ? 24 : 12;
    const ry = (px - 0.5) * maxTilt * 2;
    const rx = (0.5 - py) * maxTilt * 1.6;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, hovered: true });
  };

  const handleMouseEnter = () => {
    if (interactive3D) {
      if (playable) soundEngine.playHoverTick();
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
      whileTap={playable ? { scale: 0.94, rotateX: 8 } : undefined}
      style={{
        transformStyle: 'preserve-3d',
      }}
      animate={{
        transformPerspective: 950,
        rotateX: tilt.rx,
        rotateY: showFront ? tilt.ry : 180 + tilt.ry,
        y: selected ? -24 : tilt.hovered && playable ? -22 : 0,
        z: selected ? 45 : tilt.hovered && playable ? 38 : 0,
        scale: selected ? 1.08 : tilt.hovered && playable ? 1.07 : 1,
      }}
      transition={{
        type: 'spring',
        stiffness: 340,
        damping: 22,
        mass: 0.68,
      }}
      className={`relative select-none text-left transition-opacity duration-200 ${SIZE_CLASSES[size]} ${
        playable ? 'cursor-pointer' : onClick ? 'cursor-pointer' : 'cursor-default'
      } ${
        dimmed ? 'opacity-55 brightness-[0.82] saturate-75' : 'opacity-100'
      } ${className}`}
    >
      {/* 3D Card Stock Thickness Edge */}
      <div
        aria-hidden="true"
        style={{ transform: 'translateZ(-3px)' }}
        className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-[#D4C3A1] to-[#9E8B67] translate-y-[2.5px] pointer-events-none"
      />

      {/* Golden Kasavu Aura when hovered or selected */}
      {(selected || (tilt.hovered && playable)) && (
        <div
          className="absolute -inset-2 rounded-[inherit] pointer-events-none transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(circle, rgba(246,227,166,0.72) 0%, rgba(223,184,88,0.32) 55%, transparent 78%)',
            filter: 'blur(8px)',
          }}
        />
      )}

      {/* Front Face */}
      <div
        style={{ backfaceVisibility: 'hidden' }}
        className={`absolute inset-0 rounded-[inherit] bg-[#FAF6EC] border ${
          selected || (tilt.hovered && playable)
            ? 'border-[#DFB858] shadow-[0_22px_38px_rgba(0,0,0,0.52),0_0_22px_rgba(223,184,88,0.5)]'
            : 'border-[#D9CEB6] shadow-[0_12px_24px_rgba(0,0,0,0.42)]'
        } overflow-hidden flex flex-col justify-between p-1.5 sm:p-2`}
      >
        {/* Dynamic Specular Glare + Diagonal Sheen (inspired by MascotCards) */}
        <div
          className="absolute inset-0 pointer-events-none z-20 transition-opacity duration-200"
          style={{
            mixBlendMode: 'screen',
            opacity: tilt.hovered ? 0.85 : 0.25,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,252,238,0.65), transparent 55%), linear-gradient(${
              115 + tilt.ry * 2
            }deg, transparent 28%, rgba(255,255,255,0.22) 48%, transparent 66%)`,
          }}
        />

        {info && (
          <>
            {/* Top-Left Corner Pip */}
            <div className="flex flex-col items-center leading-none w-4 sm:w-5 z-10 bg-[#FAF6EC]/85 rounded-md py-0.5">
              <span
                className={`font-extrabold tracking-tight ${
                  size === 'xs'
                    ? 'text-[10px]'
                    : size === 'sm'
                      ? 'text-xs'
                      : 'text-sm sm:text-base'
                } ${isRed ? 'text-[#C82323]' : 'text-[#153224]'}`}
              >
                {info.rank}
              </span>
              <SuitIcon
                suit={info.suit}
                className={
                  size === 'xs'
                    ? 'w-2.5 h-2.5 mt-0.5'
                    : size === 'sm'
                      ? 'w-3 h-3 mt-0.5'
                      : 'w-3.5 h-3.5 mt-0.5'
                }
              />
            </div>

            {/* Center Art Area */}
            <div
              className={`absolute pointer-events-none flex items-center justify-center ${
                isCompact ? 'inset-x-2.5 inset-y-4' : 'inset-x-3.5 inset-y-6'
              }`}
            >
              <CardCenterArt rank={info.rank} suit={info.suit} compact={isCompact} />
            </div>

            {/* Optional 28-point value pill in top-right */}
            {showPointsBadge && info.points > 0 && !isCompact && (
              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-full bg-[#DFB858]/28 border border-[#C89D3C]/55 text-[9px] font-mono font-bold text-[#6E4F0E] z-10">
                +{info.points}
              </span>
            )}

            {/* Bottom-Right Mirrored Corner Pip */}
            <div className="self-end flex flex-col items-center leading-none w-4 sm:w-5 rotate-180 z-10 bg-[#FAF6EC]/85 rounded-md py-0.5">
              <span
                className={`font-extrabold tracking-tight ${
                  size === 'xs'
                    ? 'text-[10px]'
                    : size === 'sm'
                      ? 'text-xs'
                      : 'text-sm sm:text-base'
                } ${isRed ? 'text-[#C82323]' : 'text-[#153224]'}`}
              >
                {info.rank}
              </span>
              <SuitIcon
                suit={info.suit}
                className={
                  size === 'xs'
                    ? 'w-2.5 h-2.5 mt-0.5'
                    : size === 'sm'
                      ? 'w-3 h-3 mt-0.5'
                      : 'w-3.5 h-3.5 mt-0.5'
                }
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
        className="absolute inset-0 rounded-[inherit] shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
      >
        <ChundanVallamBack isTrumpReserve={isTrumpReserve} />
      </div>
    </motion.button>
  );
}
