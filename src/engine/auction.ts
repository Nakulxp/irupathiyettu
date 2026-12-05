import { AuthoritativeState, BID_VALUES, BidValue, RulesConfig, Seat } from './types';

/**
 * Computes legal bids for the active seat in AUCTION_FIRST or AUCTION_SECOND.
 * Follows §2 table strictly:
 * Stage 1:
 *  - No bid yet (opening): [14, 15, 20, 24, 28] filtered by >= config.openingMinBid
 *  - Standing 14 -> [15, 20, 24, 28]
 *  - Standing 15 -> [20, 24, 28]
 *  - Standing 20 -> [24, 28]
 *  - Standing 24 -> [28]
 *  - Standing 28 -> []
 * Stage 2:
 *  - Standing 14 or 15 or 28 -> [] (Stage 2 is skipped)
 *  - Standing 20 -> [24, 28] (if stageTwoHighBid24, else [28])
 *  - Standing 24 -> [28]
 */
export function getAvailableBids(
  stage: 1 | 2,
  standingBid: BidValue | null,
  config: RulesConfig
): BidValue[] {
  if (stage === 1) {
    if (standingBid === null) {
      return BID_VALUES.filter((b) => b >= config.openingMinBid);
    }
    switch (standingBid) {
      case 14:
        return [15, 20, 24, 28];
      case 15:
        return [20, 24, 28];
      case 20:
        return [24, 28];
      case 24:
        return [28];
      case 28:
        return [];
    }
  }

  // Stage 2
  if (standingBid === 20) {
    return config.stageTwoHighBid24 ? [24, 28] : [28];
  }
  if (standingBid === 24 && config.stageTwoHighBid24) {
    return [28];
  }
  return [];
}

export function canPassInAuction(state: AuthoritativeState, seat: Seat): boolean {
  if (state.currentTurn !== seat) return false;
  if (state.phase === 'AUCTION_FIRST') {
    // First recipient must open with at least 14; cannot pass when no bid has been made
    return state.highBid !== null;
  }
  if (state.phase === 'AUCTION_SECOND') {
    return true;
  }
  return false;
}

export function shouldEnterStageTwo(standingBid: BidValue | null, config: RulesConfig): boolean {
  if (standingBid === null) return false;
  return getAvailableBids(2, standingBid, config).length > 0;
}
