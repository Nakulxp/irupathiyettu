import {
  AuthoritativeState,
  CardId,
  CardInfo,
  FilteredSeatView,
  Rank,
  RANKS,
  RelativeCompass,
  Seat,
  SEATS,
  Suit,
  SUITS,
  TeamId,
} from './types';

export const CARD_STRENGTH: Record<Rank, number> = {
  J: 8,
  '9': 7,
  A: 6,
  '10': 5,
  K: 4,
  Q: 3,
  '8': 2,
  '7': 1,
};

export const CARD_POINTS: Record<Rank, number> = {
  J: 3,
  '9': 2,
  A: 1,
  '10': 1,
  K: 0,
  Q: 0,
  '8': 0,
  '7': 0,
};

export const SUIT_NAMES: Record<Suit, string> = {
  C: 'clubs',
  D: 'diamonds',
  H: 'hearts',
  S: 'spades',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  C: '♣',
  D: '♦',
  H: '♥',
  S: '♠',
};

export const ALL_CARDS: CardId[] = SUITS.flatMap((suit) =>
  RANKS.map((rank) => `${rank}${suit}` as CardId)
);

const CARD_MAP: Record<CardId, CardInfo> = Object.fromEntries(
  ALL_CARDS.map((id) => {
    const suit = id.slice(-1) as Suit;
    const rank = id.slice(0, -1) as Rank;
    return [
      id,
      {
        id,
        rank,
        suit,
        strength: CARD_STRENGTH[rank],
        points: CARD_POINTS[rank],
      },
    ];
  })
) as Record<CardId, CardInfo>;

export function parseCard(cardId: CardId): CardInfo {
  const info = CARD_MAP[cardId];
  if (!info) {
    throw new Error(`Invalid card ID: ${cardId}`);
  }
  return info;
}

export function cardPointsSum(cards: CardId[]): number {
  return cards.reduce((sum, id) => sum + parseCard(id).points, 0);
}

export function nextClockwise(seat: Seat): Seat {
  const idx = SEATS.indexOf(seat);
  return SEATS[(idx + 1) % 4];
}

export function partnerOf(seat: Seat): Seat {
  const idx = SEATS.indexOf(seat);
  return SEATS[(idx + 2) % 4];
}

export function seatTeam(seat: Seat): TeamId {
  return seat === 'A' || seat === 'C' ? 'AC' : 'BD';
}

export function opposingTeam(team: TeamId): TeamId {
  return team === 'AC' ? 'BD' : 'AC';
}

export function relativeCompass(viewer: Seat): RelativeCompass {
  const left = nextClockwise(viewer);
  const top = nextClockwise(left);
  const right = nextClockwise(top);
  return {
    bottom: viewer,
    left,
    top,
    right,
  };
}

export function shuffleCards<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isFourJacks(cards: CardId[]): boolean {
  if (cards.length !== 4) return false;
  return cards.every((id) => parseCard(id).rank === 'J');
}

export function sortHand(cards: CardId[]): CardId[] {
  const suitOrder: Record<Suit, number> = { S: 0, H: 1, C: 2, D: 3 };
  return [...cards].sort((a, b) => {
    const ca = parseCard(a);
    const cb = parseCard(b);
    if (ca.suit !== cb.suit) return suitOrder[ca.suit] - suitOrder[cb.suit];
    return cb.strength - ca.strength;
  });
}

/**
 * Verifies the strict §7 partition invariant:
 * At every transition (once a round is active), undealt + hands + reserve + currentTrick + capturedCards
 * must partition the exact 32 unique cards and total 28 points.
 */
export function assertDeckInvariant(state: AuthoritativeState): void {
  if (state.phase === 'WAITING') return;

  const zoneCards: CardId[] = [
    ...state.undealt,
    ...state.hands.A,
    ...state.hands.B,
    ...state.hands.C,
    ...state.hands.D,
    ...(state.reservedCardId ? [state.reservedCardId] : []),
    ...state.currentTrick.map((p) => p.cardId),
    ...state.capturedCards.AC,
    ...state.capturedCards.BD,
  ];

  if (zoneCards.length !== 32) {
    throw new Error(
      `Invariant violation in phase ${state.phase}: expected 32 cards across zones, found ${zoneCards.length}`
    );
  }

  const unique = new Set(zoneCards);
  if (unique.size !== 32) {
    throw new Error(
      `Invariant violation in phase ${state.phase}: duplicate cards detected (${unique.size} unique of 32)`
    );
  }

  for (const c of ALL_CARDS) {
    if (!unique.has(c)) {
      throw new Error(`Invariant violation: missing card ${c}`);
    }
  }

  const totalPoints = cardPointsSum(zoneCards);
  if (totalPoints !== 28) {
    throw new Error(`Invariant violation: expected 28 total points, found ${totalPoints}`);
  }
}

/**
 * Pure client-side Casual tracker helper: derives unseen possibilities strictly from
 * the viewer's own cards and publicly played tricks, never touching server secrets.
 */
export function computeCasualUnseenCards(view: FilteredSeatView): CardId[] {
  const seen = new Set<CardId>([
    ...view.myHand,
    ...(view.myReservedCardId ? [view.myReservedCardId] : []),
    ...view.currentTrick.map((p) => p.cardId),
    ...view.completedTricks.flatMap((t) => t.plays.map((p) => p.cardId)),
  ]);
  return ALL_CARDS.filter((c) => !seen.has(c));
}
