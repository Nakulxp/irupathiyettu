'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  Eye,
  BookOpen,
  Settings2,
  Sparkles,
  Copy,
  Check,
  LogOut,
  Flame,
  Bot,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  BidValue,
  CardId,
  CompletedTrick,
  FilteredSeatView,
  GameActionPayload,
  parseCard,
  PlayedCard,
  Seat,
  seatTeam,
  SUIT_NAMES,
  SUIT_SYMBOLS,
} from '@/engine';
import { PlayingCard } from '@/components/cards/PlayingCard';
import { ChundanVallamBack, SuitIcon } from '@/components/cards/CardArt';
import { soundEngine } from '@/audio/soundEngine';

export interface GameTableProps {
  view: FilteredSeatView;
  isOnline: boolean;
  onAction: (payload: GameActionPayload | { type: 'FILL_OPEN_SEATS_WITH_BOTS' }) => void;
  onOpenShowcase: () => void;
  onOpenTracker: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
  onHoldStateChange?: (holdingTrick: boolean) => void;
}

type DirectionKey = 'bottom' | 'left' | 'top' | 'right';

interface ThrowVector {
  launchX: number;
  launchY: number;
  launchRotateX: number;
  launchRotateY: number;
  launchRotateZ: number;
  landX: number;
  landY: number;
  sweepX: number;
  sweepY: number;
}

const THROW_VECTORS: Record<DirectionKey, ThrowVector> = {
  bottom: {
    launchX: 0,
    launchY: 220,
    launchRotateX: 48,
    launchRotateY: -16,
    launchRotateZ: -12,
    landX: 0,
    landY: 42,
    sweepX: 0,
    sweepY: 230,
  },
  left: {
    launchX: -290,
    launchY: -10,
    launchRotateX: 24,
    launchRotateY: 52,
    launchRotateZ: -28,
    landX: -66,
    landY: -2,
    sweepX: -280,
    sweepY: 0,
  },
  top: {
    launchX: 0,
    launchY: -215,
    launchRotateX: -46,
    launchRotateY: 16,
    launchRotateZ: 15,
    landX: 0,
    landY: -46,
    sweepX: 0,
    sweepY: -230,
  },
  right: {
    launchX: 290,
    launchY: -10,
    launchRotateX: 24,
    launchRotateY: -52,
    launchRotateZ: 28,
    landX: 66,
    landY: -2,
    sweepX: 280,
    sweepY: 0,
  },
};

function deterministicRestingAngle(trickNum: number, seat: Seat): number {
  const seed = trickNum * 17 + seat.charCodeAt(0) * 13;
  const mod = (seed % 15) - 7; // -7deg to +7deg organic hand-thrown angle
  return mod === 0 ? 3.5 : mod;
}

function PlayerAvatar({ seat }: { seat: Seat }) {
  const palettes: Record<Seat, { bg: string; shirt: string; hair: string }> = {
    A: { bg: '#D7E8D4', shirt: '#1E563A', hair: '#1E1A18' },
    B: { bg: '#E5DFCE', shirt: '#2E5A44', hair: '#231C18' },
    C: { bg: '#F2DFCE', shirt: '#9E3728', hair: '#1E1614' },
    D: { bg: '#E4DEC9', shirt: '#2B4C3E', hair: '#221B17' },
  };
  const p = palettes[seat];
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 rounded-full shrink-0 border border-[#C89D3C]/45">
      <circle cx="18" cy="18" r="18" fill={p.bg} />
      <path d="M7 36 C8 26, 28 26, 29 36 Z" fill={p.shirt} />
      <circle cx="18" cy="14.5" r="6.2" fill="#C4875A" />
      <path d="M11.5 14 C11.5 8.5, 24.5 8.5, 24.5 14 C22 11.5, 14 11.5, 11.5 14 Z" fill={p.hair} />
    </svg>
  );
}

function MiniCardCountIcon({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[#173023] font-mono font-bold text-xs sm:text-sm">
      <svg viewBox="0 0 20 18" className="w-4 h-4 text-[#C89D3C]" fill="none">
        <rect
          x="2"
          y="3"
          width="8"
          height="12"
          rx="1.5"
          transform="rotate(-12 6 9)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect
          x="7"
          y="2"
          width="8"
          height="12"
          rx="1.5"
          transform="rotate(6 11 8)"
          fill="#FAF6EC"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
      <span>{count}</span>
    </span>
  );
}

function SeatPill({
  seat,
  name,
  cardCount,
  isTurn,
  isPartner,
  isBidder,
  highBid,
  isDealer,
  lastActionLabel,
}: {
  seat: Seat;
  name: string;
  cardCount: number;
  isTurn: boolean;
  isPartner?: boolean;
  isBidder?: boolean;
  highBid?: BidValue | null;
  isDealer?: boolean;
  lastActionLabel?: string | null;
}) {
  return (
    <div className="relative flex flex-col items-center gap-1 select-none">
      <motion.div
        animate={
          isTurn
            ? {
                boxShadow: [
                  '0 0 0px rgba(223,184,88,0.0), 0 8px 20px rgba(0,0,0,0.35)',
                  '0 0 22px rgba(246,227,166,0.75), 0 8px 20px rgba(0,0,0,0.35)',
                  '0 0 0px rgba(223,184,88,0.0), 0 8px 20px rgba(0,0,0,0.35)',
                ],
              }
            : { boxShadow: '0 6px 18px rgba(0,0,0,0.34)' }
        }
        transition={isTurn ? { duration: 1.7, repeat: Infinity } : { duration: 0.2 }}
        className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#FAF6EC] text-[#152B20] border-2 ${
          isTurn ? 'border-[#DFB858] scale-[1.03]' : 'border-[#DFB858]/40'
        } transition-transform`}
      >
        <PlayerAvatar seat={seat} />
        <div className="leading-tight pr-1">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs sm:text-sm tracking-tight max-w-[96px] truncate">
              {name}
            </span>
            {isPartner && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#183828]/12 text-[#183828] text-[9px] font-bold uppercase">
                Partner
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#152B20]/65 font-medium">
            {isDealer && <span>Dealer</span>}
            {isBidder && highBid && (
              <span className="text-[#9C2B23] font-bold">Bid {highBid}</span>
            )}
          </div>
        </div>
        <MiniCardCountIcon count={cardCount} />
      </motion.div>

      <AnimatePresence>
        {lastActionLabel && (
          <motion.span
            initial={{ opacity: 0, y: -4, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            className="px-2.5 py-0.5 rounded-full bg-[#0E2118]/90 border border-[#DFB858]/45 text-[11px] font-semibold text-[#F6E3A6] shadow-md"
          >
            {lastActionLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function GameTable({
  view,
  isOnline,
  onAction,
  onOpenShowcase,
  onOpenTracker,
  onOpenSettings,
  onExit,
  onHoldStateChange,
}: GameTableProps) {
  const [muted, setMuted] = useState(false);
  const [peekingReserve, setPeekingReserve] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [heldTrick, setHeldTrick] = useState<CompletedTrick | null>(null);
  const [sweepingTrick, setSweepingTrick] = useState(false);
  const [toastBubble, setToastBubble] = useState<string | null>(null);
  const [revealBanner, setRevealBanner] = useState<{
    byName: string;
    suit: 'C' | 'D' | 'H' | 'S';
    cardId: CardId | null;
  } | null>(null);

  const prevTrickCountRef = useRef(view.currentTrick.length);
  const prevCompletedNumberRef = useRef(view.lastCompletedTrick?.trickNumber ?? 0);
  const prevRoundNumberRef = useRef(view.roundNumber);
  const prevRevealedRef = useRef(view.trumpRevealed);
  const onHoldStateChangeRef = useRef(onHoldStateChange);
  onHoldStateChangeRef.current = onHoldStateChange;
  const viewRef = useRef(view);
  viewRef.current = view;

  const seatToDirection = useMemo<Record<Seat, DirectionKey>>(
    () =>
      ({
        [view.compass.bottom]: 'bottom',
        [view.compass.left]: 'left',
        [view.compass.top]: 'top',
        [view.compass.right]: 'right',
      }) as Record<Seat, DirectionKey>,
    [view.compass]
  );

  // Reset refs cleanly when a new round starts
  useEffect(() => {
    if (view.roundNumber !== prevRoundNumberRef.current) {
      prevRoundNumberRef.current = view.roundNumber;
      prevCompletedNumberRef.current = 0;
      prevTrickCountRef.current = 0;
      prevRevealedRef.current = false;
      setHeldTrick(null);
      setSweepingTrick(false);
      onHoldStateChangeRef.current?.(false);
    }
  }, [view.roundNumber]);

  // Sound effect on every card thrown into currentTrick + reaction toast on Jack!
  useEffect(() => {
    const count = view.currentTrick.length;
    if (count > prevTrickCountRef.current) {
      prevTrickCountRef.current = count;
      const newest = view.currentTrick[count - 1];
      soundEngine.playCardThrow();
      const isPower = newest.rank === 'J' || newest.rank === '9' || newest.trumpActiveAtPlay;
      const landTimer = setTimeout(() => soundEngine.playCardLand(isPower), 180);

      if (newest.rank === 'J') {
        setToastBubble('Poli! ✨');
        const t = setTimeout(() => setToastBubble(null), 1500);
        return () => {
          clearTimeout(landTimer);
          clearTimeout(t);
        };
      }
      return () => clearTimeout(landTimer);
    }
    prevTrickCountRef.current = count;
  }, [view.currentTrick]);

  // Dramatic 3D Trump Reveal Notification + Nilavilakku Chime
  useEffect(() => {
    if (view.trumpRevealed && !prevRevealedRef.current && view.revealedTrumpSuit) {
      soundEngine.playTrumpReveal();
      setRevealBanner({
        byName: view.revealedBy ? view.seatNames[view.revealedBy] : 'Player',
        suit: view.revealedTrumpSuit,
        cardId: view.revealedTrumpCardHistoryId,
      });
      setToastBubble(`Thuru ${SUIT_SYMBOLS[view.revealedTrumpSuit]} Open!`);
      const t1 = setTimeout(() => setRevealBanner(null), 2400);
      const t2 = setTimeout(() => setToastBubble(null), 2000);
      prevRevealedRef.current = true;
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    prevRevealedRef.current = view.trumpRevealed;
  }, [
    view.trumpRevealed,
    view.revealedTrumpSuit,
    view.revealedBy,
    view.revealedTrumpCardHistoryId,
    view.seatNames,
  ]);

  // Hold completed 4-card trick on the center mat for 1.35s, then sweep toward winner!
  // Depend ONLY on primitive trickNumber/roundNumber so parent re-renders never cancel the timers.
  const latestCompletedTrickNumber = view.lastCompletedTrick?.trickNumber ?? 0;
  useEffect(() => {
    const latest = viewRef.current.lastCompletedTrick;
    if (!latest || latest.trickNumber <= prevCompletedNumberRef.current) return;

    prevCompletedNumberRef.current = latest.trickNumber;
    soundEngine.playCardThrow();
    const landTimer = setTimeout(() => soundEngine.playCardLand(true), 170);

    setHeldTrick(latest);
    setSweepingTrick(false);
    onHoldStateChangeRef.current?.(true);

    const v = viewRef.current;
    const myTeam = seatTeam(v.viewerSeat);
    const weWon = latest.winnerTeam === myTeam;
    if (latest.points >= 5) {
      setToastBubble(weWon ? `Poli! +${latest.points} ✨` : `Ayyo! +${latest.points}`);
    } else if (latest.points > 0) {
      setToastBubble(`${v.seatNames[latest.winner].split(' ')[0]} +${latest.points}`);
    } else {
      setToastBubble('Zero-pt Trick');
    }
    const winSoundTimer = setTimeout(() => soundEngine.playTrickWin(latest.points >= 5 && weWon), 340);

    const sweepTimer = setTimeout(() => {
      setSweepingTrick(true);
    }, 1050);

    const clearTimer = setTimeout(() => {
      setHeldTrick(null);
      setSweepingTrick(false);
      setToastBubble(null);
      onHoldStateChangeRef.current?.(false);
    }, 1450);

    return () => {
      clearTimeout(landTimer);
      clearTimeout(winSoundTimer);
      clearTimeout(sweepTimer);
      clearTimeout(clearTimer);
    };
  }, [latestCompletedTrickNumber, view.roundNumber]);

  // Celebratory confetti when our team wins the match or hits Full Throttle!
  useEffect(() => {
    if (view.phase === 'MATCH_RESULT') {
      const myTeam = seatTeam(view.viewerSeat);
      if (view.matchWinner === myTeam) {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#DFB858', '#F6E3A6', '#3E8E5A', '#FAF6EC'],
        });
      }
    }
  }, [view.phase, view.matchWinner, view.viewerSeat]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const copyInviteLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}?room=${encodeURIComponent(view.roomId)}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedRoom(true);
    setTimeout(() => setCopiedRoom(false), 1800);
  };

  const displayedPlays: PlayedCard[] = heldTrick ? heldTrick.plays : view.currentTrick;
  const activeTrickNumber = heldTrick ? heldTrick.trickNumber : Math.max(1, view.trickNumber);
  const sweepDirection: DirectionKey | null =
    heldTrick && sweepingTrick ? seatToDirection[heldTrick.winner] : null;

  const isMyTurn = view.currentTurn === view.viewerSeat && !heldTrick;
  const isSelectingTrump =
    (view.phase === 'SET_TRUMP' || view.phase === 'RESET_TRUMP') &&
    view.chooser === view.viewerSeat;

  // Latest auction call per seat for clean feedback badges during bidding
  const latestAuctionCallBySeat = useMemo(() => {
    const map: Partial<Record<Seat, string>> = {};
    if (view.phase !== 'AUCTION_FIRST' && view.phase !== 'AUCTION_SECOND') return map;
    for (const entry of view.auctionHistory) {
      if (entry.stage === view.biddingStage) {
        map[entry.seat] =
          entry.action === 'PASS'
            ? 'Pass'
            : entry.bid === 28
              ? '28 · Full Throttle!'
              : `Bid ${entry.bid}`;
      }
    }
    return map;
  }, [view.auctionHistory, view.phase, view.biddingStage]);

  const myTeam = seatTeam(view.viewerSeat);
  const oppTeam = myTeam === 'AC' ? 'BD' : 'AC';

  return (
    <div className="min-h-screen h-screen banana-leaf-surface kasavu-grid-lines relative flex flex-col justify-between overflow-hidden select-none">
      {/* TOP BAR: Title, Top Partner Seat Pill & Score/Controls */}
      <header className="relative z-20 px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2">
        {/* Top-Left Brand + Match Scoreboard Pill */}
        <div className="flex items-center gap-3">
          <div className="hidden md:block">
            <div className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#DFB858] leading-none">
              MONSOON
            </div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#FAF6EC]/70 mt-0.5">
              BANANA LEAF · 28
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-2xl bg-[#0B1B13]/85 border border-[#DFB858]/35 text-xs">
            <div>
              <span className="text-[#DFB858] font-semibold">Us:</span>{' '}
              <span className="font-mono font-bold text-sm text-[#FAF6EC]">
                {view.matchScores[myTeam]}
              </span>
              {view.liveCapturedPoints && (
                <span className="ml-1 text-[11px] font-mono text-emerald-300/85">
                  ({view.liveCapturedPoints[myTeam]}p)
                </span>
              )}
            </div>
            <span className="text-white/20">|</span>
            <div>
              <span className="text-[#FAF6EC]/70 font-semibold">Them:</span>{' '}
              <span className="font-mono font-bold text-sm text-[#FAF6EC]">
                {view.matchScores[oppTeam]}
              </span>
              {view.liveCapturedPoints && (
                <span className="ml-1 text-[11px] font-mono text-[#FAF6EC]/60">
                  ({view.liveCapturedPoints[oppTeam]}p)
                </span>
              )}
            </div>
            {view.roundNumber > 0 && (
              <>
                <span className="text-white/20 hidden sm:inline">|</span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#F6E3A6]">
                  R{view.roundNumber}/4
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center: Partner Pill (Opposite Seat!) */}
        <div className="flex-shrink-0">
          <SeatPill
            seat={view.compass.top}
            name={view.seatNames[view.compass.top]}
            cardCount={view.handCounts[view.compass.top]}
            isTurn={view.currentTurn === view.compass.top && !heldTrick}
            isPartner
            isBidder={view.highBidder === view.compass.top}
            highBid={view.highBid}
            isDealer={view.dealer === view.compass.top}
            lastActionLabel={latestAuctionCallBySeat[view.compass.top]}
          />
        </div>

        {/* Top-Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenTracker}
            title="Trick & Card Tracker"
            className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#0B1B13]/80 hover:bg-[#0B1B13] border border-[#DFB858]/35 text-xs font-medium text-[#FAF6EC] flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#DFB858]" />
            <span className="hidden lg:inline">
              {view.config.mode === 'CASUAL' ? 'Tracker' : 'Last Trick'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenShowcase}
            title="Cards & Rules"
            className="p-2 rounded-full bg-[#0B1B13]/80 hover:bg-[#0B1B13] border border-[#DFB858]/35 text-[#FAF6EC] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#DFB858]" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Household Rules Settings"
            className="p-2 rounded-full bg-[#0B1B13]/80 hover:bg-[#0B1B13] border border-[#DFB858]/35 text-[#FAF6EC] cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#DFB858]" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="p-2 rounded-full bg-[#0B1B13]/80 hover:bg-[#0B1B13] border border-[#DFB858]/35 text-[#FAF6EC] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-300" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#DFB858]" />
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            title="Leave Table"
            className="p-2 rounded-full bg-[#0B1B13]/80 hover:bg-rose-950/60 border border-white/15 text-[#FAF6EC]/80 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* MIDDLE ARENA: West Seat, Center 3D Brass Trick Ring, Hidden Thuru Stack & East Seat */}
      <div className="relative z-10 flex-1 flex items-center justify-between px-2 sm:px-6 lg:px-10">
        {/* Left Opponent (West) */}
        <div className="z-20">
          <SeatPill
            seat={view.compass.left}
            name={view.seatNames[view.compass.left]}
            cardCount={view.handCounts[view.compass.left]}
            isTurn={view.currentTurn === view.compass.left && !heldTrick}
            isBidder={view.highBidder === view.compass.left}
            highBid={view.highBid}
            isDealer={view.dealer === view.compass.left}
            lastActionLabel={latestAuctionCallBySeat[view.compass.left]}
          />
        </div>

        {/* Center 3D Brass Play Ring + Thuru Reserve Stack */}
        <div className="relative flex-1 flex items-center justify-center">
          {/* Brass Oval Trick Zone */}
          <div
            style={{ perspective: 1200 }}
            className="relative w-[290px] h-[215px] sm:w-[390px] sm:h-[265px] rounded-[999px] border border-[#DFB858]/50 bg-[#0F2419]/35 shadow-[inset_0_0_50px_rgba(0,0,0,0.35)] flex items-center justify-center"
          >
            {/* Subtle Inner Brass Ring & Standing Bid Watermark */}
            <div className="absolute inset-3 rounded-[999px] border border-[#DFB858]/16 pointer-events-none flex flex-col items-center justify-center">
              {view.highBid && displayedPlays.length === 0 && view.phase === 'PLAY' && (
                <div className="text-center opacity-55">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#DFB858]">
                    Trick {view.trickNumber} of 8
                  </div>
                  <div className="font-display text-xl font-bold text-[#FAF6EC]">
                    Target {view.highBid === 28 ? '28 · Full Throttle' : view.highBid}
                  </div>
                  <div className="text-[11px] text-[#FAF6EC]/75">
                    {view.seatNames[view.currentTurn ?? view.firstRecipient]} leads
                  </div>
                </div>
              )}
            </div>

            {/* 4-Seat 3D Thrown Cards Layer */}
            <div
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full h-full flex items-center justify-center"
            >
              <AnimatePresence>
                {displayedPlays.map((play, idx) => {
                  const dir = seatToDirection[play.seat];
                  const vec = THROW_VECTORS[dir];
                  const restingZAngle = deterministicRestingAngle(activeTrickNumber, play.seat);
                  const isWinningCard = heldTrick?.winner === play.seat;

                  const targetX = sweepDirection
                    ? THROW_VECTORS[sweepDirection].sweepX
                    : vec.landX;
                  const targetY = sweepDirection
                    ? THROW_VECTORS[sweepDirection].sweepY
                    : vec.landY;

                  return (
                    <motion.div
                      key={`${activeTrickNumber}-${play.seat}-${play.cardId}`}
                      initial={{
                        transformPerspective: 1000,
                        x: vec.launchX,
                        y: vec.launchY,
                        z: 220,
                        rotateX: vec.launchRotateX * 1.15,
                        rotateY: vec.launchRotateY * 1.15,
                        rotateZ: vec.launchRotateZ * 1.3,
                        scale: 1.42,
                        opacity: 0.75,
                      }}
                      animate={{
                        transformPerspective: 1000,
                        x: targetX,
                        y: targetY,
                        z: isWinningCard && !sweepingTrick ? 32 : 0,
                        rotateX: sweepingTrick ? 26 : 16, // Crisp 3D tabletop resting tilt
                        rotateY: sweepingTrick ? -14 : 0,
                        rotateZ: sweepingTrick ? restingZAngle * 2.2 : restingZAngle,
                        scale: sweepingTrick ? 0.52 : isWinningCard ? 1.08 : 1,
                        opacity: sweepingTrick ? 0 : 1,
                      }}
                      exit={{ opacity: 0, scale: 0.55 }}
                      transition={{
                        type: 'spring',
                        stiffness: 230,
                        damping: 20,
                        mass: 0.88,
                      }}
                      style={{
                        zIndex: isWinningCard ? 30 : 10 + idx,
                        transformStyle: 'preserve-3d',
                      }}
                      className="absolute pointer-events-none"
                    >
                      {/* Detached 3D Air-to-Table Ground Contact Shadow */}
                      <motion.div
                        initial={{
                          opacity: 0.16,
                          scale: 1.25,
                          x: 16,
                          y: 48,
                          filter: 'blur(18px)',
                        }}
                        animate={{
                          opacity: sweepingTrick ? 0 : 0.52,
                          scale: 1,
                          x: 4,
                          y: 10,
                          filter: 'blur(6px)',
                        }}
                        transition={{ duration: 0.34 }}
                        className="absolute inset-1 rounded-xl bg-black pointer-events-none"
                      />

                      <PlayingCard
                        cardId={play.cardId}
                        size="sm"
                        selected={isWinningCard}
                        showPointsBadge={view.config.mode === 'CASUAL'}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Playful Malayalam Reaction Speech-Bubble Toast ("Poli! ✨") */}
            <AnimatePresence>
              {toastBubble && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.78, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: -8 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className="absolute -bottom-5 right-6 sm:right-10 z-40 px-4 py-1.5 rounded-full bg-gradient-to-b from-[#FAF6EC] to-[#EFE5CE] text-[#172E22] font-bold text-xs sm:text-sm border-2 border-[#DFB858] shadow-[0_10px_24px_rgba(0,0,0,0.45)] flex items-center gap-1.5"
                >
                  <span>{toastBubble}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right-Side Chundan Vallam Trump Reserve / Thuru Status Slot */}
          <div className="hidden md:flex flex-col items-center ml-7 lg:ml-10">
            <div className="relative w-22 h-32 rounded-2xl border border-[#DFB858]/40 bg-[#0D2117]/65 p-1.5 flex items-center justify-center shadow-lg">
              {view.trumpRevealed && view.revealedTrumpSuit ? (
                <motion.div
                  initial={{ rotateY: 180, scale: 0.9 }}
                  animate={{ rotateY: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className="w-full h-full rounded-xl bg-[#FAF6EC] border-2 border-[#DFB858] flex flex-col items-center justify-center p-2 text-[#162D21] shadow-md"
                >
                  <span className="text-[9px] uppercase tracking-wider font-bold text-[#8A661B]">
                    Open Thuru
                  </span>
                  <SuitIcon suit={view.revealedTrumpSuit} className="w-8 h-8 my-1" />
                  <span className="text-[10px] font-mono font-bold text-[#162D21]/75">
                    {view.revealedTrumpCardHistoryId}
                  </span>
                </motion.div>
              ) : view.hasFaceDownReserve ? (
                <div
                  onClick={() => {
                    if (view.myReservedCardId) setPeekingReserve((p) => !p);
                  }}
                  title={
                    view.myReservedCardId
                      ? 'Click to privately peek at your reserved Thuru card'
                      : `Hidden Thuru chosen by ${view.chooser ? view.seatNames[view.chooser] : ''}`
                  }
                  className={`w-full h-full relative ${
                    view.myReservedCardId ? 'cursor-pointer' : ''
                  }`}
                >
                  {peekingReserve && view.myReservedCardId ? (
                    <PlayingCard cardId={view.myReservedCardId} size="xs" className="!w-full !h-full" />
                  ) : (
                    <ChundanVallamBack isTrumpReserve />
                  )}
                </div>
              ) : (
                <div className="text-center px-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#DFB858]/70 font-semibold">
                    Thuru Slot
                  </div>
                  <div className="text-[10px] text-[#FAF6EC]/45 mt-1">
                    {view.redealCount > 0 ? `${view.redealCount}x 4-Jack Redeal` : 'Awaiting Bid'}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-1.5 text-[11px] text-[#FAF6EC]/75 font-medium text-center">
              {view.trumpRevealed && view.revealedTrumpSuit ? (
                <span className="text-[#F6E3A6] font-semibold">
                  {SUIT_SYMBOLS[view.revealedTrumpSuit]} Trump Active
                </span>
              ) : view.hasFaceDownReserve && view.chooser ? (
                <span>
                  {view.chooser === view.viewerSeat
                    ? peekingReserve
                      ? 'Tap to hide peek'
                      : 'Your Thuru (tap to peek)'
                    : `${view.seatNames[view.chooser].split(' ')[0]}'s Thuru`}
                </span>
              ) : (
                <span className="text-[#FAF6EC]/45">32-Card Deck</span>
              )}
            </div>
          </div>
        </div>

        {/* Right Opponent (East) */}
        <div className="z-20">
          <SeatPill
            seat={view.compass.right}
            name={view.seatNames[view.compass.right]}
            cardCount={view.handCounts[view.compass.right]}
            isTurn={view.currentTurn === view.compass.right && !heldTrick}
            isBidder={view.highBidder === view.compass.right}
            highBid={view.highBid}
            isDealer={view.dealer === view.compass.right}
            lastActionLabel={latestAuctionCallBySeat[view.compass.right]}
          />
        </div>
      </div>

      {/* DRAMATIC 3D TRUMP REVEAL OVERLAY BANNER */}
      <AnimatePresence>
        {revealBanner && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.94 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-2xl bg-[#10251B]/95 border-2 border-[#DFB858] shadow-[0_18px_45px_rgba(0,0,0,0.65)] flex items-center gap-3.5"
          >
            {revealBanner.cardId && <PlayingCard cardId={revealBanner.cardId} size="xs" />}
            <div>
              <div className="text-[11px] uppercase tracking-widest text-[#DFB858] font-bold">
                Thuru Revealed!
              </div>
              <div className="text-sm sm:text-base font-bold text-[#FAF6EC]">
                {revealBanner.byName} opened{' '}
                <span className="text-[#F6E3A6] capitalize">
                  {SUIT_NAMES[revealBanner.suit]} ({SUIT_SYMBOLS[revealBanner.suit]})
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ONLINE WAITING LOBBY CONSOLE */}
      {view.phase === 'WAITING' && (
        <div className="relative z-30 mx-auto mb-4 max-w-xl w-[92%] rounded-3xl bg-[#0D2017]/92 backdrop-blur-md border border-[#DFB858]/45 p-5 shadow-2xl text-center">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#DFB858] font-bold">
            <span>Private 4-Seat Table</span>
            <span>·</span>
            <span className="font-mono text-sm text-[#FAF6EC]">{view.roomId}</span>
            {isOnline && (
              <button
                type="button"
                onClick={copyInviteLink}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DFB858]/20 hover:bg-[#DFB858]/30 text-[#F6E3A6] text-[11px] cursor-pointer"
              >
                {copiedRoom ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedRoom ? 'Copied Link!' : 'Copy Invite'}</span>
              </button>
            )}
          </div>

          <p className="text-xs text-[#FAF6EC]/75 mt-2">
            You are seated at <strong>Seat {view.viewerSeat}</strong> (Partner across:{' '}
            <strong>Seat {view.compass.top}</strong>). Invite friends with the link/code or fill open seats with smart bots!
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {isOnline && (
              <button
                type="button"
                onClick={() => onAction({ type: 'FILL_OPEN_SEATS_WITH_BOTS' })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-[#DFB858]/35 text-xs sm:text-sm font-semibold text-[#FAF6EC] cursor-pointer"
              >
                <Bot className="w-4 h-4 text-[#DFB858]" />
                <span>Fill Open Seats with Bots</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onAction({ type: 'START_MATCH' })}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#DFB858] to-[#C89B32] text-[#10241A] text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Deal Round 1</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1 & STAGE 2 AUCTION CONSOLE (Floating cleanly above player hand) */}
      {(view.phase === 'AUCTION_FIRST' || view.phase === 'AUCTION_SECOND') && (
        <div className="relative z-30 mx-auto mb-2 max-w-xl w-[94%] rounded-2xl bg-[#0D2017]/92 backdrop-blur-md border border-[#DFB858]/45 px-4 py-3 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#DFB858]/20 text-[#F6E3A6] font-semibold">
                {view.phase === 'AUCTION_FIRST' ? 'Stage 1 Bid (4 Cards)' : 'Stage 2 High-Bid Challenge (8 Cards)'}
              </span>
              {view.highBid ? (
                <span className="text-[#FAF6EC]/85">
                  Standing: <strong className="text-[#F6E3A6]">{view.highBid}</strong> by{' '}
                  {view.seatNames[view.highBidder!]}
                </span>
              ) : (
                <span className="text-[#FAF6EC]/75">
                  {view.seatNames[view.firstRecipient]} opens at 14+
                </span>
              )}
            </div>

            <span className="font-semibold text-[#DFB858]">
              {isMyTurn ? 'Your Bid Turn' : `${view.seatNames[view.currentTurn!]}'s Turn...`}
            </span>
          </div>

          {isMyTurn && (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
              {view.legal.allowedBids.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onAction({ type: 'BID', bid: b })}
                  className={`px-3.5 py-1.5 rounded-xl font-mono font-bold text-xs sm:text-sm transition cursor-pointer ${
                    b === 28
                      ? 'bg-gradient-to-r from-[#B6332B] to-[#D95338] text-white border border-[#F6E3A6]/60 shadow-md flex items-center gap-1'
                      : 'bg-[#FAF6EC] hover:bg-[#F6E3A6] text-[#132A1E]'
                  }`}
                >
                  {b === 28 && <Flame className="w-3.5 h-3.5" />}
                  <span>{b === 28 ? '28 · Full Throttle' : b}</span>
                </button>
              ))}

              {view.legal.canPass && (
                <button
                  type="button"
                  onClick={() => onAction({ type: 'PASS' })}
                  className="px-4 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-semibold text-[#FAF6EC] cursor-pointer"
                >
                  Pass
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TRUMP SELECTION PROMPT BAR (SET_TRUMP / RESET_TRUMP) */}
      {(view.phase === 'SET_TRUMP' || view.phase === 'RESET_TRUMP') && (
        <div className="relative z-30 mx-auto mb-2 max-w-xl w-[94%] rounded-2xl bg-[#0D2017]/92 backdrop-blur-md border border-[#DFB858]/55 px-4 py-2.5 text-center shadow-xl">
          {isSelectingTrump ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 text-xs sm:text-sm">
              <span className="text-[#F6E3A6] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#DFB858]" />
                {view.legal.canKeepTrump
                  ? 'You raised your own bid! Keep your current Thuru or pick a new card:'
                  : 'You won the bid! Tap one card in your hand to hide face-down as Thuru (Trump).'}
              </span>
              {view.legal.canKeepTrump && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAction({ type: 'KEEP_TRUMP' })}
                    className="px-3 py-1 rounded-lg bg-[#DFB858] text-[#10241A] font-bold text-xs cursor-pointer"
                  >
                    Keep Current ({view.myReservedCardId})
                  </button>
                  {view.legal.canReturnTrumpToReplace && (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'RETURN_TRUMP_FOR_REPLACE' })}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Return & View All 8
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs sm:text-sm text-[#FAF6EC]/80">
              {view.chooser ? view.seatNames[view.chooser] : 'Bidder'} is hiding a face-down Thuru card...
            </span>
          )}
        </div>
      )}

      {/* BOTTOM ZONE: Forced Obligation / Reveal Button + Fanned Interactive Hand */}
      <footer className="relative z-20 pb-3 sm:pb-5 pt-1 flex flex-col items-center">
        {/* Contextual Action Strip (Forced Trump Obligation or Reveal Thuru Button) */}
        <div className="min-h-9 mb-1 flex items-center justify-center gap-3 px-4">
          {view.forcedPrompt && (
            <span className="px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-300/50 text-xs sm:text-sm font-semibold text-[#F6E3A6]">
              {view.forcedPrompt}
            </span>
          )}

          {isMyTurn && view.phase === 'PLAY' && view.legal.canReveal && (
            <motion.button
              type="button"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onAction({ type: 'REVEAL_TRUMP' })}
              className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DFB858] via-[#F2D179] to-[#C89B32] text-[#10241A] font-bold text-xs sm:text-sm shadow-[0_6px_22px_rgba(223,184,88,0.45)] flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Reveal Thuru (Open Trump)</span>
            </motion.button>
          )}

          {view.phase === 'PLAY' && !view.forcedPrompt && !view.legal.canReveal && (
            <span className="text-xs font-medium text-[#FAF6EC]/75">
              {heldTrick
                ? `${view.seatNames[heldTrick.winner]} takes Trick #${heldTrick.trickNumber} (+${heldTrick.points} pts)`
                : isMyTurn
                  ? 'Your turn — tap or flick a highlighted card into the ring'
                  : `${view.seatNames[view.currentTurn ?? view.firstRecipient]}'s turn`}
            </span>
          )}
        </div>

        {/* Fanned Player Hand */}
        <div className="relative h-36 sm:h-42 flex items-end justify-center px-4">
          {view.myHand.map((cardId, idx) => {
            const total = view.myHand.length;
            const mid = (total - 1) / 2;
            const offset = idx - mid;
            const fanAngle = offset * (total > 6 ? 4.4 : 5.4);
            const fanY = Math.abs(offset) * Math.abs(offset) * 2.3;

            const canPlayThis =
              isMyTurn && view.phase === 'PLAY' && view.legal.playableCards.includes(cardId);
            const canSelectTrumpThis =
              isSelectingTrump && view.legal.selectableTrumpCards.includes(cardId);
            const isInteractive = canPlayThis || canSelectTrumpThis;

            const shouldDim =
              isMyTurn &&
              view.phase === 'PLAY' &&
              !canPlayThis;

            return (
              <motion.div
                key={cardId}
                layout
                drag={canPlayThis ? 'y' : false}
                dragSnapToOrigin
                dragElastic={0.28}
                onDragEnd={(_, info) => {
                  if (canPlayThis && info.offset.y < -60) {
                    onAction({ type: 'PLAY_CARD', cardId });
                  }
                }}
                style={{
                  rotate: fanAngle,
                  y: fanY,
                  zIndex: 10 + idx,
                }}
                className="-ml-6 sm:-ml-7 first:ml-0 hover:!z-40"
              >
                <PlayingCard
                  cardId={cardId}
                  size="md"
                  playable={isInteractive}
                  interactive3D={isInteractive}
                  dimmed={shouldDim}
                  showPointsBadge={view.config.mode === 'CASUAL'}
                  onClick={() => {
                    if (canSelectTrumpThis) {
                      soundEngine.playCardLand(false);
                      onAction({ type: 'SELECT_TRUMP', cardId });
                    } else if (canPlayThis) {
                      onAction({ type: 'PLAY_CARD', cardId });
                    }
                  }}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Local Seat Tag */}
        <div className="mt-1 flex items-center gap-2 text-xs text-[#FAF6EC]/80">
          <span
            className={`px-3 py-0.5 rounded-full border ${
              isMyTurn
                ? 'bg-[#DFB858]/20 border-[#DFB858] text-[#F6E3A6] font-semibold'
                : 'bg-black/30 border-white/15'
            }`}
          >
            {view.seatNames[view.viewerSeat]} (Seat {view.viewerSeat})
            {view.highBidder === view.viewerSeat && view.highBid ? ` · Bid ${view.highBid}` : ''}
            {view.dealer === view.viewerSeat ? ' · Dealer' : ''}
          </span>
        </div>
      </footer>
    </div>
  );
}
