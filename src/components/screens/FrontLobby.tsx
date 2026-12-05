'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Users, Bot, BookOpen, Settings2, ArrowRight } from 'lucide-react';
import { CardId, GameMode } from '@/engine';
import { PlayingCard } from '@/components/cards/PlayingCard';

export interface FrontLobbyProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  initialRoomCode?: string;
  busy?: boolean;
  error?: string | null;
  onStartSolo: () => void;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: (roomCode: string) => void;
  onOpenShowcase: () => void;
  onOpenSettings: () => void;
}

const HERO_HAND: { cardId?: CardId; faceDown?: boolean; angle: number; y: number }[] = [
  { cardId: '9D', angle: -15, y: 18 },
  { cardId: 'QH', angle: -7.5, y: 5 },
  { cardId: 'KS', angle: 0, y: -6 },
  { cardId: 'JD', angle: 7.5, y: 5 },
  { faceDown: true, angle: 15, y: 18 },
];

export function FrontLobby({
  playerName,
  onPlayerNameChange,
  mode,
  onModeChange,
  initialRoomCode = '',
  busy = false,
  error,
  onStartSolo,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onOpenShowcase,
  onOpenSettings,
}: FrontLobbyProps) {
  const [joinCode, setJoinCode] = useState(initialRoomCode);

  return (
    <div className="min-h-screen banana-leaf-surface kasavu-grid-lines relative flex flex-col justify-between overflow-hidden px-4 py-6 sm:px-8 sm:py-8">
      {/* Subtle Golden Ambient Glow */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[340px] rounded-full pointer-events-none opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(223,184,88,0.42) 0%, transparent 72%)',
          filter: 'blur(40px)',
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
        <div>
          <div className="text-[11px] sm:text-xs uppercase tracking-[0.28em] text-[#DFB858] font-semibold">
            Monsoon Banana Leaf Edition
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#FAF6EC]">
            IRUPATHIYETTU · 28
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenShowcase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF6EC]/10 hover:bg-[#FAF6EC]/16 border border-[#DFB858]/35 text-xs sm:text-sm font-medium text-[#FAF6EC] transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#DFB858]" />
            <span>Cards & Rules</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF6EC]/10 hover:bg-[#FAF6EC]/16 border border-[#DFB858]/35 text-xs sm:text-sm font-medium text-[#FAF6EC] transition cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#DFB858]" />
            <span className="hidden sm:inline">Family Config</span>
          </button>
        </div>
      </header>

      {/* Main Center Stage */}
      <main className="relative z-10 max-w-5xl w-full mx-auto my-auto py-8 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Column: Title + Interactive Kathakali Card Fan */}
        <div className="lg:col-span-7 text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFB858]/16 border border-[#DFB858]/40 text-xs font-medium text-[#F6E3A6]">
              <Sparkles className="w-3.5 h-3.5" /> Traditional Kerala 4-Player Trick-Taking Game
            </span>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.02] mt-4 text-[#FAF6EC]">
              Hide the <span className="text-[#DFB858] italic">Thuru.</span>
              <br />
              Chase 28 Points.
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#FAF6EC]/78 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Four seats, two partnerships, 32 cards, and one face-down trump card waiting for the exact moment to cut the table. Crafted with Kathakali court cards and 3D tabletop throw physics.
            </p>
          </motion.div>

          {/* Interactive 3D Fanned Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="mt-9 flex items-center justify-center lg:justify-start pl-4 sm:pl-8 py-4"
          >
            <div className="relative flex items-center justify-center h-44">
              {HERO_HAND.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    transform: `rotate(${item.angle}deg) translateY(${item.y}px)`,
                    zIndex: idx === 2 ? 20 : 10 + idx,
                  }}
                  className="-ml-6 first:ml-0 transition-transform duration-300"
                >
                  <PlayingCard
                    cardId={item.cardId}
                    faceDown={item.faceDown}
                    isTrumpReserve={item.faceDown}
                    playable
                    interactive3D
                    selected={idx === 2}
                    showPointsBadge
                    size="md"
                  />
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Column: Play Setup & Online Room Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16 }}
          className="lg:col-span-5 rounded-3xl bg-[#0D2017]/88 backdrop-blur-md border border-[#DFB858]/40 shadow-[0_24px_60px_rgba(0,0,0,0.55)] p-6 sm:p-7"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#DFB858] font-semibold mb-1.5">
                Your Seat Name
              </label>
              <input
                type="text"
                value={playerName}
                maxLength={18}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="Enter your name..."
                className="w-full px-4 py-2.5 rounded-xl bg-black/35 border border-[#DFB858]/30 focus:border-[#DFB858] focus:outline-none text-sm text-[#FAF6EC]"
              />
            </div>

            {/* Classic vs Casual Toggle */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#DFB858] font-semibold mb-1.5">
                Table Visibility Mode
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/35 border border-white/10">
                {(['CASUAL', 'CLASSIC'] as GameMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onModeChange(m)}
                    className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      mode === m
                        ? 'bg-[#DFB858] text-[#10241A] shadow-sm'
                        : 'text-[#FAF6EC]/70 hover:text-[#FAF6EC]'
                    }`}
                  >
                    {m === 'CASUAL' ? 'Casual (Live Pts)' : 'Classic (Memory)'}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            {/* Primary Solo vs Smart Bots Button */}
            <button
              type="button"
              disabled={busy}
              onClick={onStartSolo}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#E5C162] via-[#DFB858] to-[#C89B32] text-[#0E2218] font-bold text-sm sm:text-base shadow-[0_10px_28px_rgba(223,184,88,0.3)] hover:brightness-105 active:scale-[0.99] transition flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Bot className="w-5 h-5" />
                <span>Play Household Table (vs Bots)</span>
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="relative py-1 flex items-center justify-center">
              <div className="inset-x-0 h-px bg-white/10 w-full" />
              <span className="px-3 text-[11px] uppercase tracking-widest text-[#FAF6EC]/45 bg-[#0D2017]">
                4-Player Private Room
              </span>
              <div className="inset-x-0 h-px bg-white/10 w-full" />
            </div>

            {/* Host Private Room */}
            <button
              type="button"
              disabled={busy}
              onClick={onCreateOnlineRoom}
              className="w-full py-3 px-4 rounded-xl bg-[#FAF6EC]/10 hover:bg-[#FAF6EC]/15 border border-[#DFB858]/35 text-sm font-semibold text-[#FAF6EC] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#DFB858]" />
              <span>Create 4-Player Online Room</span>
            </button>

            {/* Join Existing Room */}
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room code (e.g. THURU-42)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/35 border border-white/15 focus:border-[#DFB858] focus:outline-none text-xs sm:text-sm font-mono uppercase text-[#FAF6EC]"
              />
              <button
                type="button"
                disabled={busy || !joinCode.trim()}
                onClick={() => onJoinOnlineRoom(joinCode.trim())}
                className="px-4 py-2.5 rounded-xl bg-[#DFB858]/20 hover:bg-[#DFB858]/30 border border-[#DFB858]/45 text-xs sm:text-sm font-semibold text-[#F6E3A6] disabled:opacity-40 transition cursor-pointer"
              >
                Join
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF6EC]/45">
        <span>Partners sit opposite (A+C vs B+D) · 4-Round Match + Sudden-Death Tiebreaker</span>
        <span>Household Spec v0.8 · Kathakali Court Edition</span>
      </footer>
    </div>
  );
}
