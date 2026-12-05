import { opposingTeam } from './deck';
import { BidValue, RoundNextStatus, RoundSummary, Seat, Suit, TeamId, CardId } from './types';

export const BID_REWARDS: Record<BidValue, number> = {
  14: 1,
  15: 1,
  20: 2,
  24: 2,
  28: 3,
};

export function computeBidScoreDelta(bid: BidValue, madeBid: boolean): number {
  const reward = BID_REWARDS[bid];
  return madeBid ? reward : -(reward + 1);
}

export interface FinishRoundInput {
  roundNumber: number;
  historyLength: number;
  matchWinner: TeamId | null;
  tricksCompleted: number;
  dealer: Seat;
  firstRecipient: Seat;
  bid: BidValue;
  bidder: Seat;
  bidderTeam: TeamId;
  trumpRevealed: boolean;
  trumpSuit: Suit;
  reservedCardHistoryId: CardId;
  teamPoints: Record<TeamId, number>;
  currentScores: Record<TeamId, number>;
}

export function evaluateRoundSettlement(input: FinishRoundInput): {
  summary: RoundSummary;
  updatedScores: Record<TeamId, number>;
  matchWinner: TeamId | null;
} {
  if (input.roundNumber !== input.historyLength + 1) {
    throw new Error(`Invalid round number ${input.roundNumber} for history length ${input.historyLength}`);
  }
  if (input.matchWinner !== null) {
    throw new Error('Match already has a winner');
  }
  if (input.tricksCompleted !== 8) {
    throw new Error(`Cannot finish round with ${input.tricksCompleted} tricks`);
  }
  const sumPoints = input.teamPoints.AC + input.teamPoints.BD;
  if (sumPoints !== 28) {
    throw new Error(`Expected 28 total card points, got ${sumPoints}`);
  }

  const defendingTeam = opposingTeam(input.bidderTeam);
  const madeBid = input.teamPoints[input.bidderTeam] >= input.bid;
  const winnerTeam = madeBid ? input.bidderTeam : defendingTeam;
  const delta = computeBidScoreDelta(input.bid, madeBid);

  const updatedScores: Record<TeamId, number> = {
    ...input.currentScores,
    [input.bidderTeam]: input.currentScores[input.bidderTeam] + delta,
  };

  let nextStatus: RoundNextStatus;
  let matchWinner: TeamId | null = null;

  if (input.roundNumber < 4) {
    nextStatus = 'NEXT_ROUND';
  } else if (input.roundNumber === 4 && updatedScores.AC === updatedScores.BD) {
    nextStatus = 'TIEBREAKER';
  } else {
    nextStatus = 'MATCH_RESULT';
    matchWinner = updatedScores.AC > updatedScores.BD ? 'AC' : 'BD';
  }

  const summary: RoundSummary = {
    roundNumber: input.roundNumber,
    isTiebreaker: input.roundNumber === 5,
    dealer: input.dealer,
    firstRecipient: input.firstRecipient,
    bid: input.bid,
    bidder: input.bidder,
    bidderTeam: input.bidderTeam,
    defendingTeam,
    trumpRevealed: input.trumpRevealed,
    trumpSuit: input.trumpSuit,
    reservedCardHistoryId: input.reservedCardHistoryId,
    teamPoints: { ...input.teamPoints },
    madeBid,
    winnerTeam,
    delta,
    scoresAfter: updatedScores,
    nextStatus,
  };

  return {
    summary,
    updatedScores,
    matchWinner,
  };
}
