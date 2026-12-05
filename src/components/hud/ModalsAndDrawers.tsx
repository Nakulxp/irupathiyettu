'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Trophy, Eye, ShieldAlert, Check } from 'lucide-react';
import {
  CardId,
  computeCasualUnseenCards,
  FilteredSeatView,
  parseCard,
  RulesConfig,
  SUIT_SYMBOLS,
  SUITS,
} from '@/engine';
import { PlayingCard } from '@/components/cards/PlayingCard';
import { MascotCards, MascotCard } from '@/components/ui/mascot-cards';

const KERALA_MASCOT_CARDS: MascotCard[] = [
  {
    name: 'pacha',
    tagline: 'Irupathiyettu\ncourt crew',
    description: 'Noble emerald spirit\nof the King card,\nguardian of the lamp.',
    shape: 'sprout',
    color: '#22c55e',
    colors: ['#166534', '#4ade80', '#eab308'],
  },
  {
    name: 'kasavu',
    tagline: 'Irupathiyettu\ncourt crew',
    description: 'Warm golden aura\nof the Minukku Queen\nand festive borders.',
    shape: 'pebble',
    color: '#eab308',
    colors: ['#b45309', '#facc15', '#fb7185'],
  },
  {
    name: 'thuru',
    tagline: 'Irupathiyettu\ncourt crew',
    description: 'The hidden trump\nwaiting beneath the\nsnake-boat card back.',
    shape: 'drop',
    color: '#38bdf8',
    colors: ['#0f766e', '#2dd4bf', '#3b82f6'],
  },
  {
    name: 'monsoon',
    tagline: 'Irupathiyettu\ncourt crew',
    description: 'Soft evening cloud\ndrifting over the\nbanana-leaf table.',
    shape: 'cloud',
    color: '#a855f7',
    colors: ['#6d28d9', '#ec4899', '#22d3ee'],
  },
];

export function CardShowcaseModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'cards' | 'mascot'>('cards');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#11271C] border border-[#DFB858]/40 shadow-2xl p-6 sm:p-8 text-[#FAF6EC]"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/8 hover:bg-white/15 border border-[#DFB858]/30 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 text-[#F6E3A6]" />
            </button>

            <p className="text-xs uppercase tracking-[0.25em] text-[#DFB858] font-semibold">
              Kerala Card Craft & Household Rules
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6EC]">
                Irupathiyettu (28) Deck & Scoring
              </h2>

              <div className="inline-flex rounded-full bg-black/35 border border-[#DFB858]/30 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTab('cards')}
                  className={`px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                    tab === 'cards' ? 'bg-[#DFB858] text-[#10241A]' : 'text-[#FAF6EC]/75'
                  }`}
                >
                  28 Cards & Rules
                </button>
                <button
                  type="button"
                  onClick={() => setTab('mascot')}
                  className={`px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                    tab === 'mascot' ? 'bg-[#DFB858] text-[#10241A]' : 'text-[#FAF6EC]/75'
                  }`}
                >
                  3D Mascot Deck
                </button>
              </div>
            </div>

            {tab === 'mascot' ? (
              <div className="mt-5 h-[520px] rounded-2xl overflow-hidden border border-[#DFB858]/25">
                <MascotCards
                  cards={KERALA_MASCOT_CARDS}
                  label={'KERALA\n28 CREW'}
                  background="#0C1D14"
                  cardColor="#132B1F"
                  dockColor="#163526"
                  inactiveColor="#274E3B"
                  textColor="#FAF6EC"
                  mutedColor="#DFB858"
                  demo
                  onAction={onClose}
                />
              </div>
            ) : (
              <>
                {/* Card Art Showcase */}
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#0C1D14]/80 rounded-2xl p-5 border border-[#DFB858]/20">
                  <div className="flex flex-col items-center text-center gap-2.5">
                    <PlayingCard cardId="JD" size="md" playable interactive3D showPointsBadge />
                    <div>
                      <div className="text-sm font-semibold text-[#F6E3A6]">Jack ♦ · 3 Points</div>
                      <div className="text-xs text-[#FAF6EC]/65">Nettipattam Boss Crest (Rank #1)</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center gap-2.5">
                    <PlayingCard cardId="KS" size="md" playable interactive3D />
                    <div>
                      <div className="text-sm font-semibold text-[#F6E3A6]">King · Kathakali Pacha</div>
                      <div className="text-xs text-[#FAF6EC]/65">Noble Hero + Nilavilakku</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center gap-2.5">
                    <PlayingCard cardId="QH" size="md" playable interactive3D />
                    <div>
                      <div className="text-sm font-semibold text-[#F6E3A6]">Queen · Kathakali Minukku</div>
                      <div className="text-xs text-[#FAF6EC]/65">Kasavu Gold Line-Art</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center gap-2.5">
                    <PlayingCard faceDown isTrumpReserve size="md" />
                    <div>
                      <div className="text-sm font-semibold text-[#F6E3A6]">Chundan Vallam Back</div>
                      <div className="text-xs text-[#FAF6EC]/65">Embossed Snake Boat & Waves</div>
                    </div>
                  </div>
                </div>

            {/* Rules Summary Grid */}
            <div className="mt-6 grid sm:grid-cols-2 gap-5 text-sm">
              <div className="rounded-2xl bg-white/[0.03] border border-[#DFB858]/20 p-4">
                <h3 className="font-semibold text-[#F6E3A6] mb-2">Card Strength & 28 Total Points</h3>
                <div className="space-y-1.5 text-xs sm:text-sm text-[#FAF6EC]/85">
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>1. Jack (J)</span>
                    <span className="font-mono text-[#F6E3A6]">3 pts · Strongest</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>2. Nine (9 · Nani)</span>
                    <span className="font-mono text-[#F6E3A6]">2 pts</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>3. Ace (A) — beats 10!</span>
                    <span className="font-mono text-[#F6E3A6]">1 pt</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>4. Ten (10)</span>
                    <span className="font-mono text-[#F6E3A6]">1 pt</span>
                  </div>
                  <div className="flex justify-between py-1 text-[#FAF6EC]/60">
                    <span>5–8. K, Q, 8, 7</span>
                    <span className="font-mono">0 pts</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-[#DFB858]/20 p-4">
                <h3 className="font-semibold text-[#F6E3A6] mb-2">Match Bids & Scoreboard Bands</h3>
                <div className="space-y-1.5 text-xs sm:text-sm text-[#FAF6EC]/85">
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>14 or 15</span>
                    <span className="font-mono text-emerald-300">+1 made · −2 missed</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>20 or 24 (Stage 2 eligible)</span>
                    <span className="font-mono text-emerald-300">+2 made · −3 missed</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/8">
                    <span>28 · Full Throttle</span>
                    <span className="font-mono text-[#F6E3A6]">+3 made · −4 missed</span>
                  </div>
                  <p className="pt-2 text-xs text-[#FAF6EC]/70 leading-relaxed">
                    First recipient always leads Trick 1. Chooser hides 1 trump card face-down and cannot lead the hidden suit until trump opens (unless only trump remains). Asking to reveal obligates playing a trump!
                  </p>
                </div>
              </div>
            </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CasualTrackerDrawer({
  open,
  onClose,
  view,
}: {
  open: boolean;
  onClose: () => void;
  view: FilteredSeatView;
}) {
  const unseen: CardId[] = view.config.mode === 'CASUAL' ? computeCasualUnseenCards(view) : [];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#10251B] border-l border-[#DFB858]/35 p-6 overflow-y-auto text-[#FAF6EC]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#DFB858]" />
                <h3 className="font-display text-2xl font-bold">
                  {view.config.mode === 'CASUAL' ? 'Casual Table Tracker' : 'Last Trick View'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {view.config.mode === 'CLASSIC' ? (
              <div className="mt-4 rounded-xl bg-amber-500/10 border border-amber-400/30 p-3.5 text-xs text-amber-100 flex gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                <span>
                  Classic Mode is active: live captured point totals and unseen-card counting are hidden from memory, showing only the most recent trick.
                </span>
              </div>
            ) : (
              <div className="mt-5">
                <h4 className="text-xs uppercase tracking-wider text-[#DFB858] font-semibold mb-2.5">
                  Unseen Cards Outside Your Hand ({unseen.length})
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {SUITS.map((suit) => {
                    const suitCards = unseen.filter((c) => parseCard(c).suit === suit);
                    const isRed = suit === 'H' || suit === 'D';
                    return (
                      <div
                        key={suit}
                        className="rounded-xl bg-black/25 border border-white/10 p-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                          <span className={isRed ? 'text-[#FF857D]' : 'text-[#FAF6EC]'}>
                            {SUIT_SYMBOLS[suit]} Suit
                          </span>
                          <span className="text-[#FAF6EC]/50 font-mono">{suitCards.length}</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {suitCards.length === 0 ? (
                            <span className="text-[11px] text-[#FAF6EC]/35">All seen</span>
                          ) : (
                            suitCards.map((cid) => (
                              <span
                                key={cid}
                                className="px-1.5 py-0.5 rounded bg-[#FAF6EC]/10 text-[11px] font-mono"
                              >
                                {parseCard(cid).rank}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-6">
              <h4 className="text-xs uppercase tracking-wider text-[#DFB858] font-semibold mb-2.5">
                Completed Tricks ({view.completedTricks.length})
              </h4>
              {view.completedTricks.length === 0 ? (
                <p className="text-xs text-[#FAF6EC]/50">No tricks completed yet this round.</p>
              ) : (
                <div className="space-y-2.5">
                  {[...view.completedTricks].reverse().map((t) => (
                    <div
                      key={t.trickNumber}
                      className="rounded-xl bg-black/25 border border-white/10 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-[#F6E3A6]">
                          Trick #{t.trickNumber} · Won by {view.seatNames[t.winner]}
                        </span>
                        <span className="font-mono text-emerald-300">+{t.points} pts</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {t.plays.map((p) => (
                          <span
                            key={p.cardId}
                            className={`px-2 py-0.5 rounded-md font-mono ${
                              p.seat === t.winner
                                ? 'bg-[#DFB858]/25 border border-[#DFB858]/60 text-[#F6E3A6]'
                                : 'bg-white/8 text-[#FAF6EC]/80'
                            }`}
                          >
                            {view.seatNames[p.seat].split(' ')[0]}: {p.rank}
                            {SUIT_SYMBOLS[p.suit]}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RulesConfigModal({
  open,
  onClose,
  config,
  canEdit,
  onUpdate,
}: {
  open: boolean;
  onClose: () => void;
  config: RulesConfig;
  canEdit: boolean;
  onUpdate: (patch: Partial<RulesConfig>) => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-[#11271C] border border-[#DFB858]/40 p-6 text-[#FAF6EC] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#DFB858]">
                  v0.8 Household Configuration
                </p>
                <h3 className="font-display text-2xl font-bold">Family Rules Settings</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!canEdit && (
              <p className="mb-4 text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
                Match is underway — rule switches lock at deal start so all 4 seats share identical table rules.
              </p>
            )}

            <div className="space-y-3 text-sm">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onUpdate({ mode: config.mode === 'CASUAL' ? 'CLASSIC' : 'CASUAL' })
                }
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-black/25 border border-white/10 hover:border-[#DFB858]/40 disabled:opacity-60 cursor-pointer text-left"
              >
                <div>
                  <div className="font-semibold text-[#F6E3A6]">Table Mode: {config.mode}</div>
                  <div className="text-xs text-[#FAF6EC]/65">
                    Casual shows live captured points & card tracker; Classic hides live counts.
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-[#DFB858]/20 text-[#F6E3A6]">
                  {config.mode}
                </span>
              </button>

              {[
                {
                  key: 'redealOnFourJacksForFirstRecipient' as const,
                  title: 'Auto-Redeal on First Recipient 4 Jacks',
                  desc: 'Reshuffles with same dealer if seat receiving first 4 cards holds all 4 Jacks.',
                },
                {
                  key: 'stageTwoHighBid24' as const,
                  title: 'Stage 2 High-Bid 24 Rules',
                  desc: 'Allows raising 20 → 24/28 and 24 → 28 after all 8 cards are dealt.',
                },
                {
                  key: 'allowOriginalBidderReplaceOnSelfRaise' as const,
                  title: 'Replace Reserve on Self-Raise',
                  desc: 'Original bidder raising own bid in Stage 2 may keep or swap hidden trump.',
                },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onUpdate({ [item.key]: !config[item.key] })}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-black/25 border border-white/10 hover:border-[#DFB858]/40 disabled:opacity-60 cursor-pointer text-left gap-3"
                >
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-xs text-[#FAF6EC]/65">{item.desc}</div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      config[item.key]
                        ? 'bg-[#DFB858] text-[#10251B]'
                        : 'bg-white/10 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RoundAndMatchModal({
  view,
  onNextRound,
  onRematch,
  onExitToLobby,
}: {
  view: FilteredSeatView;
  onNextRound: () => void;
  onRematch: () => void;
  onExitToLobby: () => void;
}) {
  const isOpen = view.phase === 'ROUND_RESULT' || view.phase === 'MATCH_RESULT';
  const latest = view.roundHistory[view.roundHistory.length - 1];
  if (!isOpen || !latest) return null;

  const myTeam = view.viewerSeat === 'A' || view.viewerSeat === 'C' ? 'AC' : 'BD';
  const oppTeam = myTeam === 'AC' ? 'BD' : 'AC';
  const weWonRound = latest.winnerTeam === myTeam;
  const weWonMatch = view.matchWinner === myTeam;

  return (
    <div className="fixed inset-0 z-40 bg-black/72 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl rounded-3xl bg-[#122A1E] border border-[#DFB858]/50 shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-6 sm:p-7 text-[#FAF6EC]"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFB858]/18 border border-[#DFB858]/40 text-xs font-semibold text-[#F6E3A6]">
            {view.phase === 'MATCH_RESULT' ? (
              <>
                <Trophy className="w-3.5 h-3.5" /> Match Complete
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" /> Round {latest.roundNumber}{' '}
                {latest.isTiebreaker ? '(Tiebreaker)' : 'of 4'}
              </>
            )}
          </span>
          <span className="text-xs font-mono text-[#FAF6EC]/65">
            Trump: {SUIT_SYMBOLS[latest.trumpSuit]} ({latest.reservedCardHistoryId})
          </span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 text-[#FAF6EC]">
          {view.phase === 'MATCH_RESULT'
            ? weWonMatch
              ? 'Poli! Your Partnership Wins the Match!'
              : 'Opponents Take the Match!'
            : weWonRound
              ? latest.madeBid
                ? 'Kidu! Bid Made Cleanly!'
                : 'Defense Holds! Bidders Set Back!'
              : 'Ayyo! Opponents Take the Round'}
        </h2>

        <p className="text-sm text-[#FAF6EC]/75 mt-1">
          {view.seatNames[latest.bidder]} bid{' '}
          <span className="font-semibold text-[#F6E3A6]">
            {latest.bid === 28 ? '28 (Full Throttle)' : latest.bid}
          </span>{' '}
          and captured{' '}
          <span className="font-mono font-semibold text-[#FAF6EC]">
            {latest.teamPoints[latest.bidderTeam]} / 28
          </span>{' '}
          card points ({latest.delta > 0 ? `+${latest.delta}` : latest.delta} match pts).
        </p>

        {/* Cumulative Match Scoreboard */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-black/30 border border-[#DFB858]/35 p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-[#DFB858]">
              Your Team ({view.seatNames[view.compass.bottom]} & {view.seatNames[view.compass.top]})
            </div>
            <div className="font-mono text-3xl font-bold mt-1 text-[#FAF6EC]">
              {view.matchScores[myTeam]}
            </div>
            <div className="text-xs text-[#FAF6EC]/60 mt-0.5">
              Round card pts: {latest.teamPoints[myTeam]}
            </div>
          </div>

          <div className="rounded-2xl bg-black/30 border border-white/12 p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-[#FAF6EC]/70">
              Opponents ({view.seatNames[view.compass.left]} & {view.seatNames[view.compass.right]})
            </div>
            <div className="font-mono text-3xl font-bold mt-1 text-[#FAF6EC]">
              {view.matchScores[oppTeam]}
            </div>
            <div className="text-xs text-[#FAF6EC]/60 mt-0.5">
              Round card pts: {latest.teamPoints[oppTeam]}
            </div>
          </div>
        </div>

        {/* Round-by-Round History Mini Table */}
        <div className="mt-4 rounded-2xl bg-black/20 border border-white/10 p-3 max-h-36 overflow-y-auto">
          <div className="text-[11px] uppercase tracking-wider text-[#FAF6EC]/50 mb-1.5">
            Match Log
          </div>
          <div className="space-y-1 text-xs">
            {view.roundHistory.map((r) => (
              <div key={r.roundNumber} className="flex items-center justify-between py-0.5">
                <span>
                  R{r.roundNumber}
                  {r.isTiebreaker ? ' (TB)' : ''}: {view.seatNames[r.bidder].split(' ')[0]} bid{' '}
                  {r.bid} ({SUIT_SYMBOLS[r.trumpSuit]})
                </span>
                <span className="font-mono">
                  {r.teamPoints[r.bidderTeam]} pts →{' '}
                  <strong className={r.delta > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                    {r.delta > 0 ? `+${r.delta}` : r.delta}
                  </strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {latest.nextStatus === 'TIEBREAKER' && view.phase === 'ROUND_RESULT' && (
          <div className="mt-4 rounded-xl bg-[#DFB858]/15 border border-[#DFB858]/45 px-3.5 py-2 text-xs text-[#F6E3A6] font-medium">
            Scores are tied after 4 rounds — Round 5 Sudden-Death Tiebreaker decides the match!
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onExitToLobby}
            className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-sm font-medium cursor-pointer"
          >
            Front Menu
          </button>

          {view.phase === 'ROUND_RESULT' ? (
            <button
              type="button"
              onClick={onNextRound}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#DFB858] to-[#C89B32] text-[#10241A] font-semibold text-sm shadow-lg hover:brightness-105 cursor-pointer"
            >
              {latest.nextStatus === 'TIEBREAKER'
                ? 'Deal Round 5 Tiebreaker →'
                : `Deal Round ${latest.roundNumber + 1} →`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRematch}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#DFB858] to-[#C89B32] text-[#10241A] font-semibold text-sm shadow-lg hover:brightness-105 cursor-pointer"
            >
              Play Rematch →
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
