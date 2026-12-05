import { cardPointsSum, parseCard, partnerOf, seatTeam } from './deck';
import { getLegalActionSet } from './reducer';
import { resolveTrick } from './trick';
import { AuthoritativeState, BidValue, CardId, GameActionPayload, Seat, Suit, SUITS } from './types';

function evaluateSuitStrength(cards: CardId[], suit: Suit): { count: number; score: number } {
  const ofSuit = cards.filter((id) => parseCard(id).suit === suit);
  let score = ofSuit.length * 2.5;
  for (const id of ofSuit) {
    const info = parseCard(id);
    if (info.rank === 'J') score += 6;
    else if (info.rank === '9') score += 4;
    else if (info.rank === 'A') score += 2.2;
    else if (info.rank === '10') score += 1.5;
  }
  return { count: ofSuit.length, score };
}

function bestTrumpCardToReserve(hand: CardId[]): CardId {
  let bestSuit: Suit = parseCard(hand[0]).suit;
  let bestSuitScore = -1;

  for (const suit of SUITS) {
    const { count, score } = evaluateSuitStrength(hand, suit);
    if (count > 0 && score > bestSuitScore) {
      bestSuitScore = score;
      bestSuit = suit;
    }
  }

  const suitCards = hand
    .filter((id) => parseCard(id).suit === bestSuit)
    .sort((a, b) => parseCard(a).strength - parseCard(b).strength);

  // Reserve a low or medium card of our strongest suit so high trumps (J, 9) remain active in hand!
  return suitCards[0];
}

export function chooseBotAction(state: AuthoritativeState, seat: Seat): GameActionPayload | null {
  if (state.currentTurn !== seat) return null;
  const legal = getLegalActionSet(state, seat);

  // 1. Auction decisions
  if (state.phase === 'AUCTION_FIRST' || state.phase === 'AUCTION_SECOND') {
    const fullOwned = [
      ...state.hands[seat],
      ...(state.chooser === seat && state.reservedCardId ? [state.reservedCardId] : []),
    ];

    let maxSuitScore = 0;
    for (const suit of SUITS) {
      const { score } = evaluateSuitStrength(fullOwned, suit);
      if (score > maxSuitScore) maxSuitScore = score;
    }

    const highPointCards = fullOwned.filter((c) => parseCard(c).points >= 2).length;
    let targetBid: BidValue | null = null;

    if (state.phase === 'AUCTION_FIRST') {
      if (maxSuitScore >= 14.5 && highPointCards >= 2) targetBid = 20;
      else if (maxSuitScore >= 10.5) targetBid = 15;
      else if (!legal.canPass) targetBid = legal.allowedBids[0]; // Forced opening at 14
    } else {
      // Stage 2 with all 8 cards
      if (maxSuitScore >= 24 && highPointCards >= 4) targetBid = 28;
      else if (maxSuitScore >= 19.5 && highPointCards >= 3) targetBid = 24;
    }

    // Avoid needlessly outbidding partner unless we have a monster hand
    const partner = partnerOf(seat);
    if (state.highBidder === partner && targetBid !== null && targetBid < 24 && legal.canPass) {
      return { type: 'PASS' };
    }

    if (targetBid !== null) {
      const valid = legal.allowedBids.find((b) => b <= targetBid!);
      if (valid) return { type: 'BID', bid: valid };
    }

    if (legal.canPass) return { type: 'PASS' };
    return { type: 'BID', bid: legal.allowedBids[0] };
  }

  // 2. Trump selection
  if (state.phase === 'SET_TRUMP' || state.phase === 'RESET_TRUMP') {
    if (legal.canKeepTrump && state.reservedCardId && state.secretSuit) {
      const { count } = evaluateSuitStrength(
        [...state.hands[seat], state.reservedCardId],
        state.secretSuit
      );
      if (count >= 3) return { type: 'KEEP_TRUMP' };
    }
    const pick = bestTrumpCardToReserve(legal.selectableTrumpCards);
    return { type: 'SELECT_TRUMP', cardId: pick };
  }

  // 3. Trick Play & Reveal
  if (state.phase === 'PLAY') {
    if (legal.playableCards.length === 0 && legal.canReveal) {
      return { type: 'REVEAL_TRUMP' };
    }

    const trick = state.currentTrick;
    const myTeam = seatTeam(seat);

    // Leading a trick
    if (trick.length === 0) {
      // Lead Jacks or high cards to pull suits
      const sorted = [...legal.playableCards].sort(
        (a, b) => parseCard(b).strength - parseCard(a).strength
      );
      return { type: 'PLAY_CARD', cardId: sorted[0] };
    }

    const activeTrump = state.trumpRevealed ? state.revealedTrumpSuit : null;
    const trickPointsSoFar = cardPointsSum(trick.map((p) => p.cardId));

    // Check who is currently winning the partial trick
    const ledSuit = trick[0].suit;
    const partialCuts = activeTrump
      ? trick.filter((p) => p.trumpActiveAtPlay && p.suit === activeTrump)
      : [];
    const partialCandidates =
      partialCuts.length > 0 ? partialCuts : trick.filter((p) => p.suit === ledSuit);
    const currentLeaderPlay = partialCandidates.reduce((best, p) =>
      parseCard(p.cardId).strength > parseCard(best.cardId).strength ? p : best
    );
    const partnerWinning = seatTeam(currentLeaderPlay.seat) === myTeam;

    // Consider revealing trump if unable to follow, opponent is winning valuable points, and we likely hold trumps or aren't partner-winning
    if (legal.canReveal && !partnerWinning && trickPointsSoFar >= 3) {
      if (state.chooser === seat) {
        return { type: 'REVEAL_TRUMP' };
      }
      // Non-chooser reveals if trick is juicy (4+ pts)
      if (trickPointsSoFar >= 4) {
        return { type: 'REVEAL_TRUMP' };
      }
    }

    // If last to play (4th seat in trick), test exact outcome with resolveTrick!
    if (trick.length === 3) {
      const winningMoves = legal.playableCards.filter((cardId) => {
        const info = parseCard(cardId);
        const sim = [
          ...trick,
          {
            seat,
            cardId,
            rank: info.rank,
            suit: info.suit,
            trumpActiveAtPlay: state.trumpRevealed,
          },
        ];
        const res = resolveTrick(sim, activeTrump);
        return seatTeam(res.winner) === myTeam;
      });

      if (winningMoves.length > 0) {
        if (partnerWinning) {
          // Partner already wins -> fatten the trick with points (10/A/9) without wasting J if possible!
          const fatten = [...winningMoves].sort((a, b) => {
            const pa = parseCard(a);
            const pb = parseCard(b);
            if (pa.rank === 'J') return 1;
            if (pb.rank === 'J') return -1;
            return pb.points - pa.points;
          });
          return { type: 'PLAY_CARD', cardId: fatten[0] };
        }
        // Win with the cheapest card that still wins
        const cheapestWin = [...winningMoves].sort(
          (a, b) => parseCard(a).strength - parseCard(b).strength
        );
        return { type: 'PLAY_CARD', cardId: cheapestWin[0] };
      }
    }

    if (partnerWinning && trick.length >= 2) {
      // Throw point card (10 or A) to partner, else lowest zero-point card
      const tenOrAce = legal.playableCards.find((id) => {
        const r = parseCard(id).rank;
        return r === '10' || r === 'A';
      });
      if (tenOrAce) return { type: 'PLAY_CARD', cardId: tenOrAce };
    }

    // Try to beat current leader if following suit or cutting
    const beaters = legal.playableCards.filter((id) => {
      const info = parseCard(id);
      if (activeTrump && info.suit === activeTrump) {
        if (partialCuts.length === 0) return true;
        return info.strength > parseCard(currentLeaderPlay.cardId).strength;
      }
      if (partialCuts.length === 0 && info.suit === ledSuit) {
        return info.strength > parseCard(currentLeaderPlay.cardId).strength;
      }
      return false;
    });

    if (!partnerWinning && beaters.length > 0) {
      const strongest = [...beaters].sort(
        (a, b) => parseCard(b).strength - parseCard(a).strength
      );
      return { type: 'PLAY_CARD', cardId: strongest[0] };
    }

    // Otherwise shed lowest point, lowest strength card
    const safestDiscard = [...legal.playableCards].sort((a, b) => {
      const ca = parseCard(a);
      const cb = parseCard(b);
      if (ca.points !== cb.points) return ca.points - cb.points;
      return ca.strength - cb.strength;
    });
    return { type: 'PLAY_CARD', cardId: safestDiscard[0] };
  }

  return null;
}
