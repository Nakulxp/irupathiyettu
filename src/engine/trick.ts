import { parseCard } from './deck';
import { AuthoritativeState, CardId, PlayedCard, Seat, Suit } from './types';

export interface LegalPlayResult {
  playableCards: CardId[];
  canReveal: boolean;
  mustPlayTrumpAfterReveal: boolean;
}

/**
 * Exact implementation of §5 legalActions(state, seat):
 * - Excludes reserved card (hands[seat] already excludes reservedCardId while face-down).
 * - When leading while trump is hidden and seat === chooser:
 *   exclude secretSuit cards. If empty, chooser MUST reveal before leading ([], canReveal = true).
 * - When responding and holding >= 1 card of led suit:
 *   must follow led suit; reveal is disabled.
 * - When unable to follow and revealRequester === seat:
 *   must play an open trump if holding >= 1; otherwise any card in hand. Reveal is false (already open).
 * - When unable to follow otherwise:
 *   any card in hand is playable; canReveal is true iff trump is still hidden.
 */
export function computeLegalPlays(state: AuthoritativeState, seat: Seat): LegalPlayResult {
  if (state.phase !== 'PLAY' || state.currentTurn !== seat) {
    return { playableCards: [], canReveal: false, mustPlayTrumpAfterReveal: false };
  }

  const hand = state.hands[seat];

  // Leading a trick
  if (state.currentTrick.length === 0) {
    if (!state.trumpRevealed && seat === state.chooser && state.secretSuit) {
      const nonSecret = hand.filter((id) => parseCard(id).suit !== state.secretSuit);
      if (nonSecret.length === 0) {
        // Required reveal before leading (either only secretSuit cards or only reserve remains)
        return { playableCards: [], canReveal: true, mustPlayTrumpAfterReveal: false };
      }
      return { playableCards: nonSecret, canReveal: false, mustPlayTrumpAfterReveal: false };
    }
    return { playableCards: [...hand], canReveal: false, mustPlayTrumpAfterReveal: false };
  }

  // Responding to a trick
  const ledSuit = state.currentTrick[0].suit;
  const matching = hand.filter((id) => parseCard(id).suit === ledSuit);
  if (matching.length > 0) {
    return { playableCards: matching, canReveal: false, mustPlayTrumpAfterReveal: false };
  }

  // Unable to follow suit
  if (state.revealRequester === seat && state.trumpRevealed && state.revealedTrumpSuit) {
    const trumps = hand.filter((id) => parseCard(id).suit === state.revealedTrumpSuit);
    if (trumps.length > 0) {
      return { playableCards: trumps, canReveal: false, mustPlayTrumpAfterReveal: true };
    }
    return { playableCards: [...hand], canReveal: false, mustPlayTrumpAfterReveal: false };
  }

  // If chooser has 0 cards in hand (only reserve left) and cannot follow while trump is hidden:
  // hand is [], canReveal is true (!state.trumpRevealed).
  return {
    playableCards: [...hand],
    canReveal: !state.trumpRevealed,
    mustPlayTrumpAfterReveal: false,
  };
}

/**
 * Exact implementation of §4 resolveTrick(plays, trumpSuit):
 * - While trump is hidden (or no play has trumpActiveAtPlay && suit === trumpSuit),
 *   strongest card of led suit wins.
 * - Any card with trumpActiveAtPlay && suit === trumpSuit is an eligible cut (or post-reveal trump);
 *   strongest among cuts wins, even if ledSuit === trumpSuit and an earlier pre-reveal card had higher rank!
 */
export function resolveTrick(
  plays: PlayedCard[],
  trumpSuit: Suit | null
): { winner: Seat; points: number } {
  if (plays.length !== 4) {
    throw new Error(`resolveTrick requires 4 plays, got ${plays.length}`);
  }
  const distinctSeats = new Set(plays.map((p) => p.seat));
  if (distinctSeats.size !== 4) {
    throw new Error('resolveTrick requires 4 distinct seats');
  }

  const ledSuit = plays[0].suit;
  const following = plays.filter((p) => p.suit === ledSuit);
  const cuts = trumpSuit
    ? plays.filter((p) => p.trumpActiveAtPlay && p.suit === trumpSuit)
    : [];

  const candidates = cuts.length > 0 ? cuts : following;
  let winnerPlay = candidates[0];
  for (const candidate of candidates.slice(1)) {
    if (parseCard(candidate.cardId).strength > parseCard(winnerPlay.cardId).strength) {
      winnerPlay = candidate;
    }
  }

  const points = plays.reduce((sum, p) => sum + parseCard(p.cardId).points, 0);
  return {
    winner: winnerPlay.seat,
    points,
  };
}
