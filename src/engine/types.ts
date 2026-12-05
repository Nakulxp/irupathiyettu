export const SUITS = ['C', 'D', 'H', 'S'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'] as const;
export type Rank = (typeof RANKS)[number];

export type CardId = `${Rank}${Suit}`;

export const SEATS = ['A', 'B', 'C', 'D'] as const;
export type Seat = (typeof SEATS)[number];

export type TeamId = 'AC' | 'BD';

export const BID_VALUES = [14, 15, 20, 24, 28] as const;
export type BidValue = (typeof BID_VALUES)[number];

export type Phase =
  | 'WAITING'
  | 'DEAL_FIRST'
  | 'AUCTION_FIRST'
  | 'SET_TRUMP'
  | 'DEAL_SECOND'
  | 'AUCTION_SECOND'
  | 'RESET_TRUMP'
  | 'PLAY'
  | 'RESOLVE'
  | 'ROUND_RESULT'
  | 'MATCH_RESULT';

export type GameMode = 'CLASSIC' | 'CASUAL';

export interface RulesConfig {
  openingMinBid: BidValue;
  redealOnFourJacksForFirstRecipient: boolean;
  stageTwoHighBid24: boolean;
  allowOriginalBidderReplaceOnSelfRaise: boolean;
  mode: GameMode;
  manualTrickResolve: boolean;
}

export const DEFAULT_RULES_CONFIG: RulesConfig = {
  openingMinBid: 14,
  redealOnFourJacksForFirstRecipient: true,
  stageTwoHighBid24: true,
  allowOriginalBidderReplaceOnSelfRaise: true,
  mode: 'CASUAL',
  manualTrickResolve: false,
};

export interface CardInfo {
  id: CardId;
  rank: Rank;
  suit: Suit;
  strength: number;
  points: number;
}

export interface PlayedCard {
  seat: Seat;
  cardId: CardId;
  rank: Rank;
  suit: Suit;
  trumpActiveAtPlay: boolean;
}

export interface CompletedTrick {
  trickNumber: number;
  leader: Seat;
  plays: PlayedCard[];
  winner: Seat;
  winnerTeam: TeamId;
  points: number;
  revealedInTrick?: {
    by: Seat;
    chooser: Seat;
    suit: Suit;
    cardId: CardId;
  } | null;
}

export interface AuctionEntry {
  stage: 1 | 2;
  seat: Seat;
  action: 'BID' | 'PASS';
  bid?: BidValue;
}

export type RoundNextStatus = 'NEXT_ROUND' | 'TIEBREAKER' | 'MATCH_RESULT';

export interface RoundSummary {
  roundNumber: number;
  isTiebreaker: boolean;
  dealer: Seat;
  firstRecipient: Seat;
  bid: BidValue;
  bidder: Seat;
  bidderTeam: TeamId;
  defendingTeam: TeamId;
  trumpRevealed: boolean;
  trumpSuit: Suit;
  reservedCardHistoryId: CardId;
  teamPoints: Record<TeamId, number>;
  madeBid: boolean;
  winnerTeam: TeamId;
  delta: number;
  scoresAfter: Record<TeamId, number>;
  nextStatus: RoundNextStatus;
}

export type GameActionPayload =
  | { type: 'JOIN_SEAT'; name: string; isBot?: boolean }
  | { type: 'SET_READY'; ready: boolean }
  | { type: 'UPDATE_CONFIG'; config: Partial<RulesConfig> }
  | { type: 'START_MATCH'; seedDeck?: CardId[] }
  | { type: 'BID'; bid: BidValue }
  | { type: 'PASS' }
  | { type: 'SELECT_TRUMP'; cardId: CardId; seedRemainder?: CardId[] }
  | { type: 'KEEP_TRUMP' }
  | { type: 'RETURN_TRUMP_FOR_REPLACE' }
  | { type: 'REVEAL_TRUMP' }
  | { type: 'PLAY_CARD'; cardId: CardId }
  | { type: 'COMPLETE_RESOLVE' }
  | { type: 'START_NEXT_ROUND'; seedDeck?: CardId[] }
  | { type: 'REMATCH'; seedDeck?: CardId[] };

export interface GameActionEnvelope {
  roomId: string;
  actionId: string;
  expectedVersion?: number;
  seat: Seat;
  payload: GameActionPayload;
}

export interface ActionReceipt {
  actionId: string;
  seat: Seat;
  ok: boolean;
  version: number;
  error?: string;
}

export interface AuthoritativeState {
  roomId: string;
  version: number;
  config: RulesConfig;
  phase: Phase;
  biddingStage: 1 | 2 | null;
  roundNumber: number;
  dealer: Seat;
  firstRecipient: Seat;
  redealCount: number;

  undealt: CardId[];
  hands: Record<Seat, CardId[]>;
  reservedCardId: CardId | null;
  secretSuit: Suit | null;
  lastReservedHistoryId: CardId | null;

  chooser: Seat | null;
  highBid: BidValue | null;
  highBidder: Seat | null;
  bidderTeam: TeamId | null;

  stage1HighBid: BidValue | null;
  stage1HighBidder: Seat | null;
  consecutivePasses: number;
  stage2OriginalBidderActed: boolean;
  stage2HasRaise: boolean;
  canKeepExistingReserve: boolean;
  auctionHistory: AuctionEntry[];

  trumpRevealed: boolean;
  revealedTrumpSuit: Suit | null;
  revealedTrumpCardHistoryId: CardId | null;
  revealedBy: Seat | null;
  revealRequester: Seat | null;
  trickRevealEvent: CompletedTrick['revealedInTrick'];

  currentTurn: Seat | null;
  trickNumber: number;
  currentTrick: PlayedCard[];
  lastCompletedTrick: CompletedTrick | null;
  completedTricks: CompletedTrick[];
  capturedCards: Record<TeamId, CardId[]>;

  matchScores: Record<TeamId, number>;
  roundHistory: RoundSummary[];
  matchWinner: TeamId | null;

  seatNames: Record<Seat, string>;
  seatReady: Record<Seat, boolean>;
  seatBots: Record<Seat, boolean>;
  processedActions: Record<string, ActionReceipt>;
}

export interface LegalActionSet {
  playableCards: CardId[];
  canReveal: boolean;
  mustPlayTrumpAfterReveal: boolean;
  allowedBids: BidValue[];
  canPass: boolean;
  selectableTrumpCards: CardId[];
  canKeepTrump: boolean;
  canReturnTrumpToReplace: boolean;
}

export interface RelativeCompass {
  bottom: Seat;
  left: Seat;
  top: Seat;
  right: Seat;
}

export interface FilteredSeatView {
  roomId: string;
  version: number;
  viewerSeat: Seat;
  compass: RelativeCompass;
  config: RulesConfig;
  phase: Phase;
  biddingStage: 1 | 2 | null;
  roundNumber: number;
  isTiebreaker: boolean;
  dealer: Seat;
  firstRecipient: Seat;
  redealCount: number;

  myHand: CardId[];
  myReservedCardId: CardId | null;
  handCounts: Record<Seat, number>;
  hasFaceDownReserve: boolean;

  chooser: Seat | null;
  highBid: BidValue | null;
  highBidder: Seat | null;
  bidderTeam: TeamId | null;
  auctionHistory: AuctionEntry[];

  trumpRevealed: boolean;
  revealedTrumpSuit: Suit | null;
  revealedTrumpCardHistoryId: CardId | null;
  revealedBy: Seat | null;
  revealRequester: Seat | null;

  currentTurn: Seat | null;
  trickNumber: number;
  currentTrick: PlayedCard[];
  lastCompletedTrick: CompletedTrick | null;
  completedTricks: CompletedTrick[];
  liveCapturedPoints: Record<TeamId, number> | null;
  capturedTrickCounts: Record<TeamId, number>;
  unseenCards: CardId[] | null;

  matchScores: Record<TeamId, number>;
  roundHistory: RoundSummary[];
  matchWinner: TeamId | null;

  seatNames: Record<Seat, string>;
  seatReady: Record<Seat, boolean>;
  seatBots: Record<Seat, boolean>;
  legal: LegalActionSet;
  forcedPrompt: string | null;
}
