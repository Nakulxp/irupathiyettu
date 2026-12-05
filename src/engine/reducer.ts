import { canPassInAuction, getAvailableBids, shouldEnterStageTwo } from './auction';
import {
  ALL_CARDS,
  assertDeckInvariant,
  cardPointsSum,
  isFourJacks,
  nextClockwise,
  parseCard,
  relativeCompass,
  seatTeam,
  shuffleCards,
  sortHand,
  SUIT_NAMES,
} from './deck';
import { evaluateRoundSettlement } from './scoring';
import { computeLegalPlays, resolveTrick } from './trick';
import {
  ActionReceipt,
  AuthoritativeState,
  CardId,
  CompletedTrick,
  DEFAULT_RULES_CONFIG,
  FilteredSeatView,
  GameActionEnvelope,
  LegalActionSet,
  RulesConfig,
  Seat,
  SEATS,
} from './types';

export interface CreateRoomOptions {
  roomId?: string;
  config?: Partial<RulesConfig>;
  initialDealer?: Seat;
  seatNames?: Partial<Record<Seat, string>>;
  seatBots?: Partial<Record<Seat, boolean>>;
}

export function createInitialState(options: CreateRoomOptions = {}): AuthoritativeState {
  const dealer = options.initialDealer ?? 'A';
  const firstRecipient = nextClockwise(dealer);
  const seatBots: Record<Seat, boolean> = {
    A: options.seatBots?.A ?? false,
    B: options.seatBots?.B ?? false,
    C: options.seatBots?.C ?? false,
    D: options.seatBots?.D ?? false,
  };

  return {
    roomId: options.roomId ?? 'room-local',
    version: 1,
    config: { ...DEFAULT_RULES_CONFIG, ...(options.config ?? {}) },
    phase: 'WAITING',
    biddingStage: null,
    roundNumber: 0,
    dealer,
    firstRecipient,
    redealCount: 0,

    undealt: [],
    hands: { A: [], B: [], C: [], D: [] },
    reservedCardId: null,
    secretSuit: null,
    lastReservedHistoryId: null,

    chooser: null,
    highBid: null,
    highBidder: null,
    bidderTeam: null,

    stage1HighBid: null,
    stage1HighBidder: null,
    consecutivePasses: 0,
    stage2OriginalBidderActed: false,
    stage2HasRaise: false,
    canKeepExistingReserve: false,
    auctionHistory: [],

    trumpRevealed: false,
    revealedTrumpSuit: null,
    revealedTrumpCardHistoryId: null,
    revealedBy: null,
    revealRequester: null,
    trickRevealEvent: null,

    currentTurn: null,
    trickNumber: 0,
    currentTrick: [],
    lastCompletedTrick: null,
    completedTricks: [],
    capturedCards: { AC: [], BD: [] },

    matchScores: { AC: 0, BD: 0 },
    roundHistory: [],
    matchWinner: null,

    seatNames: {
      A: options.seatNames?.A ?? 'You',
      B: options.seatNames?.B ?? 'Ravi',
      C: options.seatNames?.C ?? 'Meera',
      D: options.seatNames?.D ?? 'Arjun',
    },
    seatReady: {
      A: seatBots.A,
      B: seatBots.B,
      C: seatBots.C,
      D: seatBots.D,
    },
    seatBots,
    processedActions: {},
  };
}

function cloneState(state: AuthoritativeState): AuthoritativeState {
  return {
    ...state,
    config: { ...state.config },
    undealt: [...state.undealt],
    hands: {
      A: [...state.hands.A],
      B: [...state.hands.B],
      C: [...state.hands.C],
      D: [...state.hands.D],
    },
    auctionHistory: state.auctionHistory.map((a) => ({ ...a })),
    currentTrick: state.currentTrick.map((p) => ({ ...p })),
    lastCompletedTrick: state.lastCompletedTrick
      ? {
          ...state.lastCompletedTrick,
          plays: state.lastCompletedTrick.plays.map((p) => ({ ...p })),
          revealedInTrick: state.lastCompletedTrick.revealedInTrick
            ? { ...state.lastCompletedTrick.revealedInTrick }
            : null,
        }
      : null,
    completedTricks: state.completedTricks.map((t) => ({
      ...t,
      plays: t.plays.map((p) => ({ ...p })),
      revealedInTrick: t.revealedInTrick ? { ...t.revealedInTrick } : null,
    })),
    capturedCards: {
      AC: [...state.capturedCards.AC],
      BD: [...state.capturedCards.BD],
    },
    matchScores: { ...state.matchScores },
    roundHistory: state.roundHistory.map((r) => ({
      ...r,
      teamPoints: { ...r.teamPoints },
      scoresAfter: { ...r.scoresAfter },
    })),
    seatNames: { ...state.seatNames },
    seatReady: { ...state.seatReady },
    seatBots: { ...state.seatBots },
    processedActions: { ...state.processedActions },
  };
}

export function dealRoundWithQueue(
  draft: AuthoritativeState,
  dealer: Seat,
  roundNumber: number,
  deckQueue?: CardId[][]
): void {
  const firstRecipient = nextClockwise(dealer);
  draft.roundNumber = roundNumber;
  draft.dealer = dealer;
  draft.firstRecipient = firstRecipient;
  draft.redealCount = 0;

  let attempt = 0;
  while (true) {
    const deck =
      deckQueue && attempt < deckQueue.length
        ? [...deckQueue[attempt]]
        : shuffleCards(ALL_CARDS);

    if (deck.length !== 32 || new Set(deck).size !== 32) {
      throw new Error('Provided seed deck must contain all 32 unique cards');
    }

    const s1 = firstRecipient;
    const s2 = nextClockwise(s1);
    const s3 = nextClockwise(s2);
    const s4 = nextClockwise(s3); // dealer

    draft.hands = { A: [], B: [], C: [], D: [] };
    draft.hands[s1] = deck.slice(0, 4);
    draft.hands[s2] = deck.slice(4, 8);
    draft.hands[s3] = deck.slice(8, 12);
    draft.hands[s4] = deck.slice(12, 16);
    draft.undealt = deck.slice(16, 32);

    attempt += 1;

    if (
      draft.config.redealOnFourJacksForFirstRecipient &&
      isFourJacks(draft.hands[firstRecipient])
    ) {
      draft.redealCount += 1;
      if (attempt > 50) {
        throw new Error('Exceeded maximum consecutive 4-Jack redeal attempts');
      }
      continue;
    }
    break;
  }

  draft.reservedCardId = null;
  draft.secretSuit = null;
  draft.lastReservedHistoryId = null;
  draft.chooser = null;
  draft.highBid = null;
  draft.highBidder = null;
  draft.bidderTeam = null;
  draft.stage1HighBid = null;
  draft.stage1HighBidder = null;
  draft.consecutivePasses = 0;
  draft.stage2OriginalBidderActed = false;
  draft.stage2HasRaise = false;
  draft.canKeepExistingReserve = false;
  draft.auctionHistory = [];

  draft.trumpRevealed = false;
  draft.revealedTrumpSuit = null;
  draft.revealedTrumpCardHistoryId = null;
  draft.revealedBy = null;
  draft.revealRequester = null;
  draft.trickRevealEvent = null;

  draft.trickNumber = 0;
  draft.currentTrick = [];
  draft.lastCompletedTrick = null;
  draft.completedTricks = [];
  draft.capturedCards = { AC: [], BD: [] };

  draft.phase = 'AUCTION_FIRST';
  draft.biddingStage = 1;
  draft.currentTurn = firstRecipient;
}

function dealSecondFour(draft: AuthoritativeState, seedRemainder?: CardId[]): void {
  const remainder = seedRemainder ? [...seedRemainder] : shuffleCards(draft.undealt);
  if (remainder.length !== 16) {
    throw new Error(`Expected 16 undealt cards for second deal, got ${remainder.length}`);
  }
  const undealtSet = new Set(draft.undealt);
  for (const c of remainder) {
    if (!undealtSet.has(c)) {
      throw new Error(`Card ${c} in seedRemainder is not in undealt pile`);
    }
  }

  const s1 = draft.firstRecipient;
  const s2 = nextClockwise(s1);
  const s3 = nextClockwise(s2);
  const s4 = nextClockwise(s3);

  draft.hands[s1].push(...remainder.slice(0, 4));
  draft.hands[s2].push(...remainder.slice(4, 8));
  draft.hands[s3].push(...remainder.slice(8, 12));
  draft.hands[s4].push(...remainder.slice(12, 16));
  draft.undealt = [];
}

function enterPlayPhase(draft: AuthoritativeState): void {
  draft.phase = 'PLAY';
  draft.biddingStage = null;
  draft.canKeepExistingReserve = false;
  draft.trickNumber = 1;
  draft.currentTurn = draft.firstRecipient;
}

function finalizeStageTwo(draft: AuthoritativeState): void {
  draft.biddingStage = null;

  // No raises in Stage 2: keep existing reserve and start play
  if (!draft.stage2HasRaise) {
    enterPlayPhase(draft);
    return;
  }

  // Different player took over in Stage 2 (even if partner!)
  if (draft.highBidder !== draft.stage1HighBidder) {
    const oldChooser = draft.stage1HighBidder!;
    if (draft.reservedCardId) {
      draft.hands[oldChooser].push(draft.reservedCardId);
    }
    draft.reservedCardId = null;
    draft.secretSuit = null;
    draft.lastReservedHistoryId = null;
    draft.chooser = draft.highBidder;
    draft.canKeepExistingReserve = false;
    draft.phase = 'RESET_TRUMP';
    draft.currentTurn = draft.highBidder;
    return;
  }

  // Original bidder raised their own bid and remained highest
  if (draft.config.allowOriginalBidderReplaceOnSelfRaise) {
    draft.chooser = draft.highBidder;
    draft.canKeepExistingReserve = true;
    draft.phase = 'RESET_TRUMP';
    draft.currentTurn = draft.highBidder;
  } else {
    enterPlayPhase(draft);
  }
}

function completeCurrentTrick(draft: AuthoritativeState): void {
  const activeTrump = draft.trumpRevealed ? draft.revealedTrumpSuit : null;
  const { winner, points } = resolveTrick(draft.currentTrick, activeTrump);
  const winnerTeam = seatTeam(winner);

  draft.capturedCards[winnerTeam].push(...draft.currentTrick.map((p) => p.cardId));

  const completed: CompletedTrick = {
    trickNumber: draft.trickNumber,
    leader: draft.currentTrick[0].seat,
    plays: [...draft.currentTrick],
    winner,
    winnerTeam,
    points,
    revealedInTrick: draft.trickRevealEvent,
  };

  draft.completedTricks.push(completed);
  draft.lastCompletedTrick = completed;
  draft.currentTrick = [];
  draft.trickRevealEvent = null;

  if (draft.completedTricks.length < 8) {
    draft.phase = 'PLAY';
    draft.trickNumber += 1;
    draft.currentTurn = winner;
    return;
  }

  // Trick 8 finished -> settle round once
  const teamPoints = {
    AC: cardPointsSum(draft.capturedCards.AC),
    BD: cardPointsSum(draft.capturedCards.BD),
  };

  const trumpSuit = draft.revealedTrumpSuit ?? draft.secretSuit!;
  const historyCard = draft.revealedTrumpCardHistoryId ?? draft.lastReservedHistoryId!;

  const { summary, updatedScores, matchWinner } = evaluateRoundSettlement({
    roundNumber: draft.roundNumber,
    historyLength: draft.roundHistory.length,
    matchWinner: draft.matchWinner,
    tricksCompleted: draft.completedTricks.length,
    dealer: draft.dealer,
    firstRecipient: draft.firstRecipient,
    bid: draft.highBid!,
    bidder: draft.highBidder!,
    bidderTeam: draft.bidderTeam!,
    trumpRevealed: draft.trumpRevealed,
    trumpSuit,
    reservedCardHistoryId: historyCard,
    teamPoints,
    currentScores: draft.matchScores,
  });

  draft.matchScores = updatedScores;
  draft.roundHistory.push(summary);
  draft.currentTurn = null;

  if (matchWinner !== null) {
    draft.matchWinner = matchWinner;
    draft.phase = 'MATCH_RESULT';
  } else {
    draft.phase = 'ROUND_RESULT';
  }
}

export interface DispatchResult {
  state: AuthoritativeState;
  receipt: ActionReceipt;
}

export function applyAction(
  state: AuthoritativeState,
  envelope: GameActionEnvelope,
  deckQueueOverride?: CardId[][]
): DispatchResult {
  const dedupeKey = `${envelope.seat}:${envelope.actionId}`;
  const previous = state.processedActions[dedupeKey];
  if (previous) {
    return { state, receipt: previous };
  }

  const reject = (error: string): DispatchResult => {
    const receipt: ActionReceipt = {
      actionId: envelope.actionId,
      seat: envelope.seat,
      ok: false,
      version: state.version,
      error,
    };
    return { state, receipt };
  };

  if (
    envelope.expectedVersion !== undefined &&
    envelope.expectedVersion !== state.version
  ) {
    return reject(
      `Stale state version: expected ${envelope.expectedVersion}, actual ${state.version}`
    );
  }

  const draft = cloneState(state);
  const { seat, payload } = envelope;

  try {
    switch (payload.type) {
      case 'JOIN_SEAT': {
        draft.seatNames[seat] = payload.name.trim() || draft.seatNames[seat];
        if (payload.isBot !== undefined) {
          draft.seatBots[seat] = payload.isBot;
        }
        draft.seatReady[seat] = true;
        break;
      }

      case 'SET_READY': {
        if (draft.phase !== 'WAITING') return reject('Cannot change ready state during match');
        draft.seatReady[seat] = payload.ready;
        break;
      }

      case 'UPDATE_CONFIG': {
        if (draft.phase !== 'WAITING') return reject('Rules can only be changed before match starts');
        draft.config = { ...draft.config, ...payload.config };
        break;
      }

      case 'START_MATCH': {
        if (draft.phase !== 'WAITING') return reject('Match already started');
        const queue = deckQueueOverride ?? (payload.seedDeck ? [payload.seedDeck] : undefined);
        dealRoundWithQueue(draft, draft.dealer, 1, queue);
        break;
      }

      case 'BID': {
        if (draft.phase !== 'AUCTION_FIRST' && draft.phase !== 'AUCTION_SECOND') {
          return reject('Not in an auction phase');
        }
        if (draft.currentTurn !== seat) return reject('Out of turn');
        const stage = draft.phase === 'AUCTION_FIRST' ? 1 : 2;
        const available = getAvailableBids(stage, draft.highBid, draft.config);
        if (!available.includes(payload.bid)) {
          return reject(`Illegal bid ${payload.bid} at stage ${stage}`);
        }

        draft.auctionHistory.push({ stage, seat, action: 'BID', bid: payload.bid });
        draft.highBid = payload.bid;
        draft.highBidder = seat;
        draft.bidderTeam = seatTeam(seat);
        draft.consecutivePasses = 0;

        if (stage === 1) {
          if (payload.bid === 28) {
            draft.stage1HighBid = 28;
            draft.stage1HighBidder = seat;
            draft.chooser = seat;
            draft.phase = 'SET_TRUMP';
            draft.biddingStage = null;
            draft.currentTurn = seat;
          } else {
            draft.currentTurn = nextClockwise(seat);
          }
        } else {
          draft.stage2HasRaise = true;
          draft.stage2OriginalBidderActed = true;
          if (payload.bid === 28) {
            finalizeStageTwo(draft);
          } else {
            draft.currentTurn = nextClockwise(seat);
          }
        }
        break;
      }

      case 'PASS': {
        if (draft.phase !== 'AUCTION_FIRST' && draft.phase !== 'AUCTION_SECOND') {
          return reject('Not in an auction phase');
        }
        if (!canPassInAuction(draft, seat)) {
          return reject('Cannot pass right now');
        }

        const stage = draft.phase === 'AUCTION_FIRST' ? 1 : 2;
        draft.auctionHistory.push({ stage, seat, action: 'PASS' });

        if (stage === 1) {
          draft.consecutivePasses += 1;
          if (draft.consecutivePasses === 3) {
            draft.stage1HighBid = draft.highBid;
            draft.stage1HighBidder = draft.highBidder;
            draft.chooser = draft.highBidder;
            draft.phase = 'SET_TRUMP';
            draft.biddingStage = null;
            draft.currentTurn = draft.highBidder;
          } else {
            draft.currentTurn = nextClockwise(seat);
          }
        } else {
          if (!draft.stage2HasRaise) {
            if (!draft.stage2OriginalBidderActed) {
              draft.stage2OriginalBidderActed = true;
              draft.consecutivePasses = 0;
              draft.currentTurn = nextClockwise(seat);
            } else {
              draft.consecutivePasses += 1;
              if (draft.consecutivePasses === 3) {
                finalizeStageTwo(draft);
              } else {
                draft.currentTurn = nextClockwise(seat);
              }
            }
          } else {
            draft.consecutivePasses += 1;
            if (draft.consecutivePasses === 3) {
              finalizeStageTwo(draft);
            } else {
              draft.currentTurn = nextClockwise(seat);
            }
          }
        }
        break;
      }

      case 'SELECT_TRUMP': {
        if (draft.phase !== 'SET_TRUMP' && draft.phase !== 'RESET_TRUMP') {
          return reject('Not in trump selection phase');
        }
        if (draft.chooser !== seat || draft.currentTurn !== seat) {
          return reject('Only the final bidder may select trump');
        }

        if (draft.phase === 'SET_TRUMP') {
          const idx = draft.hands[seat].indexOf(payload.cardId);
          if (idx === -1) return reject('Selected card is not in your hand');
          draft.hands[seat].splice(idx, 1);
          draft.reservedCardId = payload.cardId;
          draft.lastReservedHistoryId = payload.cardId;
          draft.secretSuit = parseCard(payload.cardId).suit;

          dealSecondFour(draft, payload.seedRemainder);

          if (shouldEnterStageTwo(draft.highBid, draft.config)) {
            draft.phase = 'AUCTION_SECOND';
            draft.biddingStage = 2;
            draft.currentTurn = draft.highBidder;
            draft.consecutivePasses = 0;
            draft.stage2OriginalBidderActed = false;
            draft.stage2HasRaise = false;
          } else {
            enterPlayPhase(draft);
          }
        } else {
          // RESET_TRUMP
          if (draft.canKeepExistingReserve && payload.cardId === draft.reservedCardId) {
            enterPlayPhase(draft);
          } else {
            const idx = draft.hands[seat].indexOf(payload.cardId);
            if (idx === -1) return reject('Selected card is not in your hand');
            if (draft.reservedCardId) {
              draft.hands[seat].push(draft.reservedCardId);
            }
            const freshIdx = draft.hands[seat].indexOf(payload.cardId);
            draft.hands[seat].splice(freshIdx, 1);
            draft.reservedCardId = payload.cardId;
            draft.lastReservedHistoryId = payload.cardId;
            draft.secretSuit = parseCard(payload.cardId).suit;
            enterPlayPhase(draft);
          }
        }
        break;
      }

      case 'KEEP_TRUMP': {
        if (
          draft.phase !== 'RESET_TRUMP' ||
          draft.chooser !== seat ||
          !draft.canKeepExistingReserve ||
          !draft.reservedCardId
        ) {
          return reject('Cannot keep existing trump reserve');
        }
        enterPlayPhase(draft);
        break;
      }

      case 'RETURN_TRUMP_FOR_REPLACE': {
        if (
          draft.phase !== 'RESET_TRUMP' ||
          draft.chooser !== seat ||
          !draft.canKeepExistingReserve ||
          !draft.reservedCardId
        ) {
          return reject('Cannot return reserve right now');
        }
        draft.hands[seat].push(draft.reservedCardId);
        draft.reservedCardId = null;
        draft.secretSuit = null;
        draft.lastReservedHistoryId = null;
        draft.canKeepExistingReserve = false;
        break;
      }

      case 'REVEAL_TRUMP': {
        if (draft.phase !== 'PLAY' || draft.currentTurn !== seat) {
          return reject('Cannot reveal out of turn');
        }
        const legal = computeLegalPlays(draft, seat);
        if (!legal.canReveal) {
          return reject('Reveal is not permitted on this turn');
        }
        if (!draft.reservedCardId || !draft.secretSuit || !draft.chooser) {
          return reject('Trump is already open or missing');
        }

        const revealedCard = draft.reservedCardId;
        const revealedSuit = draft.secretSuit;

        draft.trumpRevealed = true;
        draft.revealedTrumpSuit = revealedSuit;
        draft.revealedTrumpCardHistoryId = revealedCard;
        draft.revealedBy = seat;
        draft.revealRequester = seat;
        draft.trickRevealEvent = {
          by: seat,
          chooser: draft.chooser,
          suit: revealedSuit,
          cardId: revealedCard,
        };

        // Return reserve card to chooser's playable hand exactly once
        draft.hands[draft.chooser].push(revealedCard);
        draft.reservedCardId = null;
        // Same player remains on turn
        break;
      }

      case 'PLAY_CARD': {
        if (draft.phase !== 'PLAY' || draft.currentTurn !== seat) {
          return reject('Out of turn or not in PLAY phase');
        }
        const legal = computeLegalPlays(draft, seat);
        if (!legal.playableCards.includes(payload.cardId)) {
          return reject(`Card ${payload.cardId} is not a legal play`);
        }

        const idx = draft.hands[seat].indexOf(payload.cardId);
        if (idx === -1) return reject('Card not in hand');
        draft.hands[seat].splice(idx, 1);

        const info = parseCard(payload.cardId);
        draft.currentTrick.push({
          seat,
          cardId: payload.cardId,
          rank: info.rank,
          suit: info.suit,
          trumpActiveAtPlay: draft.trumpRevealed,
        });
        draft.revealRequester = null;

        if (draft.currentTrick.length < 4) {
          draft.currentTurn = nextClockwise(seat);
        } else if (draft.config.manualTrickResolve) {
          draft.phase = 'RESOLVE';
          draft.currentTurn = null;
        } else {
          completeCurrentTrick(draft);
        }
        break;
      }

      case 'COMPLETE_RESOLVE': {
        if (draft.phase !== 'RESOLVE' || draft.currentTrick.length !== 4) {
          return reject('No completed trick waiting to resolve');
        }
        completeCurrentTrick(draft);
        break;
      }

      case 'START_NEXT_ROUND': {
        if (draft.phase !== 'ROUND_RESULT') {
          return reject('Round is not ready to advance');
        }
        const nextDealer = nextClockwise(draft.dealer);
        const queue = deckQueueOverride ?? (payload.seedDeck ? [payload.seedDeck] : undefined);
        dealRoundWithQueue(draft, nextDealer, draft.roundNumber + 1, queue);
        break;
      }

      case 'REMATCH': {
        if (draft.phase !== 'MATCH_RESULT') {
          return reject('Match is still in progress');
        }
        const nextDealer = nextClockwise(draft.dealer);
        draft.matchScores = { AC: 0, BD: 0 };
        draft.roundHistory = [];
        draft.matchWinner = null;
        const queue = deckQueueOverride ?? (payload.seedDeck ? [payload.seedDeck] : undefined);
        dealRoundWithQueue(draft, nextDealer, 1, queue);
        break;
      }
    }

    assertDeckInvariant(draft);

    draft.version = state.version + 1;
    const receipt: ActionReceipt = {
      actionId: envelope.actionId,
      seat,
      ok: true,
      version: draft.version,
    };
    draft.processedActions[dedupeKey] = receipt;
    return { state: draft, receipt };
  } catch (err) {
    return reject(err instanceof Error ? err.message : 'Unexpected engine error');
  }
}

export function getLegalActionSet(state: AuthoritativeState, seat: Seat): LegalActionSet {
  const empty: LegalActionSet = {
    playableCards: [],
    canReveal: false,
    mustPlayTrumpAfterReveal: false,
    allowedBids: [],
    canPass: false,
    selectableTrumpCards: [],
    canKeepTrump: false,
    canReturnTrumpToReplace: false,
  };

  if (state.currentTurn !== seat) return empty;

  if (state.phase === 'AUCTION_FIRST' || state.phase === 'AUCTION_SECOND') {
    const stage = state.phase === 'AUCTION_FIRST' ? 1 : 2;
    return {
      ...empty,
      allowedBids: getAvailableBids(stage, state.highBid, state.config),
      canPass: canPassInAuction(state, seat),
    };
  }

  if (state.phase === 'SET_TRUMP' && state.chooser === seat) {
    return {
      ...empty,
      selectableTrumpCards: [...state.hands[seat]],
    };
  }

  if (state.phase === 'RESET_TRUMP' && state.chooser === seat) {
    const selectable = [
      ...state.hands[seat],
      ...(state.canKeepExistingReserve && state.reservedCardId ? [state.reservedCardId] : []),
    ];
    return {
      ...empty,
      selectableTrumpCards: selectable,
      canKeepTrump: state.canKeepExistingReserve && state.reservedCardId !== null,
      canReturnTrumpToReplace: state.canKeepExistingReserve && state.reservedCardId !== null,
    };
  }

  if (state.phase === 'PLAY') {
    const play = computeLegalPlays(state, seat);
    return {
      ...empty,
      playableCards: play.playableCards,
      canReveal: play.canReveal,
      mustPlayTrumpAfterReveal: play.mustPlayTrumpAfterReveal,
    };
  }

  return empty;
}

/**
 * Produces a strictly filtered private snapshot for `viewerSeat` per §6:
 * - Never leaks other players' hands, secretSuit, or reservedCardId before reveal.
 * - Rotates relative compass so partner always appears opposite (top).
 */
export function getSeatView(state: AuthoritativeState, viewerSeat: Seat): FilteredSeatView {
  const legal = getLegalActionSet(state, viewerSeat);
  const myHand = sortHand(state.hands[viewerSeat]);
  const isChooser = state.chooser === viewerSeat;
  const myReservedCardId = isChooser ? state.reservedCardId : null;

  const handCounts: Record<Seat, number> = {
    A: state.hands.A.length,
    B: state.hands.B.length,
    C: state.hands.C.length,
    D: state.hands.D.length,
  };

  const isSettled = state.phase === 'ROUND_RESULT' || state.phase === 'MATCH_RESULT';
  const showLivePoints = state.config.mode === 'CASUAL' || isSettled;

  const liveCapturedPoints = showLivePoints
    ? {
        AC: cardPointsSum(state.capturedCards.AC),
        BD: cardPointsSum(state.capturedCards.BD),
      }
    : null;

  const capturedTrickCounts = {
    AC: state.completedTricks.filter((t) => t.winnerTeam === 'AC').length,
    BD: state.completedTricks.filter((t) => t.winnerTeam === 'BD').length,
  };

  let unseenCards: CardId[] | null = null;
  if (state.config.mode === 'CASUAL' && state.phase === 'PLAY') {
    const known = new Set<CardId>([
      ...myHand,
      ...(myReservedCardId ? [myReservedCardId] : []),
      ...state.currentTrick.map((p) => p.cardId),
      ...state.capturedCards.AC,
      ...state.capturedCards.BD,
    ]);
    unseenCards = ALL_CARDS.filter((c) => !known.has(c));
  }

  let forcedPrompt: string | null = null;
  if (
    state.phase === 'PLAY' &&
    state.currentTurn === viewerSeat &&
    state.revealRequester === viewerSeat &&
    legal.mustPlayTrumpAfterReveal &&
    state.revealedTrumpSuit
  ) {
    const singular = SUIT_NAMES[state.revealedTrumpSuit].slice(0, -1);
    forcedPrompt = `You opened trump. Play a ${singular}.`;
  } else if (
    state.phase === 'PLAY' &&
    state.currentTurn === viewerSeat &&
    state.currentTrick.length === 0 &&
    !state.trumpRevealed &&
    isChooser &&
    legal.canReveal &&
    legal.playableCards.length === 0
  ) {
    forcedPrompt = 'Only hidden trump cards remain. Reveal trump to lead.';
  }

  return {
    roomId: state.roomId,
    version: state.version,
    viewerSeat,
    compass: relativeCompass(viewerSeat),
    config: { ...state.config },
    phase: state.phase,
    biddingStage: state.biddingStage,
    roundNumber: state.roundNumber,
    isTiebreaker: state.roundNumber === 5,
    dealer: state.dealer,
    firstRecipient: state.firstRecipient,
    redealCount: state.redealCount,

    myHand,
    myReservedCardId,
    handCounts,
    hasFaceDownReserve: state.reservedCardId !== null,

    chooser: state.chooser,
    highBid: state.highBid,
    highBidder: state.highBidder,
    bidderTeam: state.bidderTeam,
    auctionHistory: state.auctionHistory.map((a) => ({ ...a })),

    trumpRevealed: state.trumpRevealed,
    revealedTrumpSuit: state.trumpRevealed || isSettled ? (state.revealedTrumpSuit ?? state.secretSuit) : null,
    revealedTrumpCardHistoryId:
      state.trumpRevealed || isSettled
        ? (state.revealedTrumpCardHistoryId ?? state.lastReservedHistoryId)
        : null,
    revealedBy: state.revealedBy,
    revealRequester: state.revealRequester,

    currentTurn: state.currentTurn,
    trickNumber: state.trickNumber,
    currentTrick: state.currentTrick.map((p) => ({ ...p })),
    lastCompletedTrick: state.lastCompletedTrick
      ? {
          ...state.lastCompletedTrick,
          plays: state.lastCompletedTrick.plays.map((p) => ({ ...p })),
        }
      : null,
    completedTricks:
      state.config.mode === 'CASUAL' || isSettled
        ? state.completedTricks.map((t) => ({ ...t, plays: t.plays.map((p) => ({ ...p })) }))
        : state.lastCompletedTrick
          ? [{ ...state.lastCompletedTrick, plays: state.lastCompletedTrick.plays.map((p) => ({ ...p })) }]
          : [],
    liveCapturedPoints,
    capturedTrickCounts,
    unseenCards,

    matchScores: { ...state.matchScores },
    roundHistory: state.roundHistory.map((r) => ({ ...r })),
    matchWinner: state.matchWinner,

    seatNames: { ...state.seatNames },
    seatReady: { ...state.seatReady },
    seatBots: { ...state.seatBots },
    legal,
    forcedPrompt,
  };
}

export function getAllSeats(): readonly Seat[] {
  return SEATS;
}
