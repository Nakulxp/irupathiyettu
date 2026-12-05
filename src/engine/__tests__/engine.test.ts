import { describe, expect, it } from 'vitest';
import {
  ALL_CARDS,
  applyAction,
  assertDeckInvariant,
  AuthoritativeState,
  CardId,
  chooseBotAction,
  computeBidScoreDelta,
  createInitialState,
  evaluateRoundSettlement,
  GameActionPayload,
  getAvailableBids,
  getSeatView,
  parseCard,
  PlayedCard,
  resolveTrick,
  Seat,
} from '../index';

let seq = 1;
function act(
  state: AuthoritativeState,
  seat: Seat,
  payload: GameActionPayload,
  actionId = `act-${seq++}`
) {
  return applyAction(state, {
    roomId: state.roomId,
    actionId,
    seat,
    payload,
  });
}

function buildRemainingDeck(used: CardId[]): CardId[] {
  const set = new Set(used);
  return ALL_CARDS.filter((c) => !set.has(c));
}

function setupCustomPlayState(opts: {
  hands: Record<Seat, CardId[]>;
  chooser: Seat;
  reservedCardId: CardId | null;
  secretSuit: 'C' | 'D' | 'H' | 'S';
  trumpRevealed?: boolean;
  currentTurn: Seat;
  firstRecipient?: Seat;
  highBid?: 14 | 15 | 20 | 24 | 28;
  trickNumber?: number;
}): AuthoritativeState {
  const base = createInitialState({ initialDealer: 'D' });
  const inPlay = [
    ...opts.hands.A,
    ...opts.hands.B,
    ...opts.hands.C,
    ...opts.hands.D,
    ...(opts.reservedCardId ? [opts.reservedCardId] : []),
  ];
  const captured = buildRemainingDeck(inPlay);
  // Put remaining cards into AC/BD captured piles cleanly in groups of 4 to satisfy 32-card invariant
  base.phase = 'PLAY';
  base.roundNumber = 1;
  base.dealer = 'D';
  base.firstRecipient = opts.firstRecipient ?? 'A';
  base.hands = {
    A: [...opts.hands.A],
    B: [...opts.hands.B],
    C: [...opts.hands.C],
    D: [...opts.hands.D],
  };
  base.chooser = opts.chooser;
  base.highBidder = opts.chooser;
  base.bidderTeam = opts.chooser === 'A' || opts.chooser === 'C' ? 'AC' : 'BD';
  base.highBid = opts.highBid ?? 14;
  base.reservedCardId = opts.reservedCardId;
  base.lastReservedHistoryId = opts.reservedCardId ?? `7${opts.secretSuit}`;
  base.secretSuit = opts.secretSuit;
  base.trumpRevealed = opts.trumpRevealed ?? false;
  base.revealedTrumpSuit = opts.trumpRevealed ? opts.secretSuit : null;
  base.revealedTrumpCardHistoryId = opts.trumpRevealed ? `7${opts.secretSuit}` : null;
  base.currentTurn = opts.currentTurn;
  base.trickNumber = opts.trickNumber ?? 1;
  base.capturedCards.AC = captured;
  assertDeckInvariant(base);
  return base;
}

function makePlay(seat: Seat, cardId: CardId, trumpActiveAtPlay = false): PlayedCard {
  const c = parseCard(cardId);
  return { seat, cardId, rank: c.rank, suit: c.suit, trumpActiveAtPlay };
}

describe('§4 Worked Examples — resolveTrick', () => {
  it('Example 1: JC, 9C, AC, 10C -> A wins all 7 points', () => {
    const res = resolveTrick(
      [makePlay('A', 'JC'), makePlay('B', '9C'), makePlay('C', 'AC'), makePlay('D', '10C')],
      null
    );
    expect(res).toEqual({ winner: 'A', points: 7 });
  });

  it('Example 2: 9H led, B reveals spades & plays 7S, C JH, D AH -> B wins 6 points', () => {
    const res = resolveTrick(
      [
        makePlay('A', '9H', false),
        makePlay('B', '7S', true),
        makePlay('C', 'JH', true),
        makePlay('D', 'AH', true),
      ],
      'S'
    );
    expect(res).toEqual({ winner: 'B', points: 6 });
  });

  it('Example 3: Spades already open, 9H, 7S, JH, 8S -> D beats B cut and takes 5 points', () => {
    const res = resolveTrick(
      [
        makePlay('A', '9H', true),
        makePlay('B', '7S', true),
        makePlay('C', 'JH', true),
        makePlay('D', '8S', true),
      ],
      'S'
    );
    expect(res).toEqual({ winner: 'D', points: 5 });
  });

  it('Example 4: 10D, AD, KD, QD -> B wins 2 points (Ace outranks 10)', () => {
    const res = resolveTrick(
      [makePlay('A', '10D'), makePlay('B', 'AD'), makePlay('C', 'KD'), makePlay('D', 'QD')],
      null
    );
    expect(res).toEqual({ winner: 'B', points: 2 });
  });

  it('Example 5: 8C, 7C, QC, KC -> D wins 0 points', () => {
    const res = resolveTrick(
      [makePlay('A', '8C'), makePlay('B', '7C'), makePlay('C', 'QC'), makePlay('D', 'KC')],
      null
    );
    expect(res).toEqual({ winner: 'D', points: 0 });
  });
});

describe('§7 Acceptance Tests — Dealing, Bidding & Trump Chooser Handover', () => {
  it('redeals twice when first recipient gets four Jacks twice in a row, keeping dealer and round', () => {
    const fourJacks: CardId[] = ['JC', 'JD', 'JH', 'JS'];
    const deck1 = [...fourJacks, ...buildRemainingDeck(fourJacks)];
    const deck2 = [...fourJacks.slice().reverse(), ...buildRemainingDeck(fourJacks)];
    const normalFirstFour: CardId[] = ['7C', '8D', 'QH', 'KS'];
    const deck3 = [...normalFirstFour, ...buildRemainingDeck(normalFirstFour)];

    const initial = createInitialState({ initialDealer: 'A' }); // firstRecipient is B
    const { state, receipt } = applyAction(
      initial,
      {
        roomId: initial.roomId,
        actionId: 'start-4j',
        seat: 'A',
        payload: { type: 'START_MATCH' },
      },
      [deck1, deck2, deck3]
    );

    expect(receipt.ok).toBe(true);
    expect(state.redealCount).toBe(2);
    expect(state.dealer).toBe('A');
    expect(state.firstRecipient).toBe('B');
    expect(state.roundNumber).toBe(1);
    expect(state.matchScores).toEqual({ AC: 0, BD: 0 });
    expect(state.hands.B).toEqual(normalFirstFour);

    // Zero-point hand for B must open at 14 or higher (cannot pass)
    const passAttempt = act(state, 'B', { type: 'PASS' });
    expect(passAttempt.receipt.ok).toBe(false);
    const openAttempt = act(state, 'B', { type: 'BID', bid: 14 });
    expect(openAttempt.receipt.ok).toBe(true);
  });

  it('shows A opposite C and B opposite D for all four seats', () => {
    const s = createInitialState();
    expect(getSeatView(s, 'A').compass).toEqual({ bottom: 'A', left: 'B', top: 'C', right: 'D' });
    expect(getSeatView(s, 'B').compass).toEqual({ bottom: 'B', left: 'C', top: 'D', right: 'A' });
    expect(getSeatView(s, 'C').compass).toEqual({ bottom: 'C', left: 'D', top: 'A', right: 'B' });
    expect(getSeatView(s, 'D').compass).toEqual({ bottom: 'D', left: 'A', top: 'B', right: 'C' });
  });

  it('enforces Stage 1 and Stage 2 bid ladders strictly', () => {
    const cfg = createInitialState().config;
    expect(getAvailableBids(1, 14, cfg)).toEqual([15, 20, 24, 28]);
    expect(getAvailableBids(1, 15, cfg)).toEqual([20, 24, 28]);
    expect(getAvailableBids(1, 20, cfg)).toEqual([24, 28]);
    expect(getAvailableBids(1, 24, cfg)).toEqual([28]);
    expect(getAvailableBids(1, 28, cfg)).toEqual([]);

    expect(getAvailableBids(2, 14, cfg)).toEqual([]);
    expect(getAvailableBids(2, 15, cfg)).toEqual([]);
    expect(getAvailableBids(2, 20, cfg)).toEqual([24, 28]);
    expect(getAvailableBids(2, 24, cfg)).toEqual([28]);
    expect(getAvailableBids(2, 28, cfg)).toEqual([]);
  });

  it('allows partner raises, direct jump 14->28 in Stage 1, and skips Stage 2 on 14/15/28', () => {
    // Dealer D -> firstRecipient A
    const deck = ALL_CARDS;
    let s = act(createInitialState({ initialDealer: 'D' }), 'A', {
      type: 'START_MATCH',
      seedDeck: deck,
    }).state;

    // A opens 14, B passes, partner C raises to 15, D passes, A passes, B passes -> C wins at 15
    s = act(s, 'A', { type: 'BID', bid: 14 }).state;
    s = act(s, 'B', { type: 'PASS' }).state;
    s = act(s, 'C', { type: 'BID', bid: 15 }).state;
    expect(s.highBidder).toBe('C');

    // Reject illegal bids (15 or 16..19 via TS/runtime check)
    expect(act(s, 'D', { type: 'BID', bid: 15 }).receipt.ok).toBe(false);

    s = act(s, 'D', { type: 'PASS' }).state;
    s = act(s, 'A', { type: 'PASS' }).state;
    s = act(s, 'B', { type: 'PASS' }).state;

    expect(s.phase).toBe('SET_TRUMP');
    expect(s.chooser).toBe('C');
    // A cannot reserve when C won
    expect(act(s, 'A', { type: 'SELECT_TRUMP', cardId: s.hands.A[0] }).receipt.ok).toBe(false);

    // C reserves a card -> Stage 2 is skipped on 15 -> straight to PLAY, and A leads!
    const cReserve = s.hands.C[0];
    s = act(s, 'C', { type: 'SELECT_TRUMP', cardId: cReserve }).state;
    expect(s.phase).toBe('PLAY');
    expect(s.currentTurn).toBe('A'); // A received first, C won bid -> A leads!
    expect(s.hands.C.length).toBe(7);
    expect(s.reservedCardId).toBe(cReserve);
    expect(s.hands.A.length).toBe(8);
    expect(s.hands.B.length).toBe(8);
    expect(s.hands.D.length).toBe(8);
    expect(s.undealt.length).toBe(0);
  });

  it('handles Stage 2 raises to 28 by A, B, C, or D and private reserve handover + reconnect privacy', () => {
    for (const raiser of ['A', 'B', 'C', 'D'] as Seat[]) {
      let s = act(createInitialState({ initialDealer: 'D' }), 'A', {
        type: 'START_MATCH',
        seedDeck: ALL_CARDS,
      }).state;

      // A sets 20 in Stage 1
      s = act(s, 'A', { type: 'BID', bid: 20 }).state;
      s = act(s, 'B', { type: 'PASS' }).state;
      s = act(s, 'C', { type: 'PASS' }).state;
      s = act(s, 'D', { type: 'PASS' }).state;
      expect(s.phase).toBe('SET_TRUMP');

      // Ensure A reserves a card from their hand
      const aOldReserve = s.hands.A[0];
      s = act(s, 'A', { type: 'SELECT_TRUMP', cardId: aOldReserve }).state;
      expect(s.phase).toBe('AUCTION_SECOND');
      expect(s.currentTurn).toBe('A'); // Stage 2 starts with standing bidder A

      // Pass clockwise until raiser's turn
      while (s.currentTurn !== raiser) {
        s = act(s, s.currentTurn!, { type: 'PASS' }).state;
      }
      s = act(s, raiser, { type: 'BID', bid: 28 }).state;
      expect(s.highBid).toBe(28);
      expect(s.highBidder).toBe(raiser);
      expect(s.bidderTeam).toBe(raiser === 'A' || raiser === 'C' ? 'AC' : 'BD');
      expect(s.phase).toBe('RESET_TRUMP');
      expect(s.chooser).toBe(raiser);

      if (raiser !== 'A') {
        // A privately regained old reserve (has 8 cards); raiser also has 8 cards before selecting
        expect(s.hands.A).toContain(aOldReserve);
        expect(s.hands.A.length).toBe(8);
        expect(s.hands[raiser].length).toBe(8);
        expect(s.reservedCardId).toBeNull();

        // Reconnect check for raiser during RESET_TRUMP: sees 8 cards, prompt, no leak of A's old reserve
        const raiserView = getSeatView(s, raiser);
        expect(raiserView.myHand.length).toBe(8);
        expect(raiserView.legal.selectableTrumpCards.length).toBe(8);
        expect(JSON.stringify(raiserView)).not.toContain(aOldReserve);

        const newReserve = s.hands[raiser][0];
        s = act(s, raiser, { type: 'SELECT_TRUMP', cardId: newReserve }).state;
        expect(s.phase).toBe('PLAY');
        expect(s.hands[raiser].length).toBe(7);
        expect(s.reservedCardId).toBe(newReserve);
        expect(s.currentTurn).toBe('A');
      } else {
        // A raised own 20 -> 28: may keep or replace
        expect(s.canKeepExistingReserve).toBe(true);
        const kept = act(s, 'A', { type: 'KEEP_TRUMP' }).state;
        expect(kept.phase).toBe('PLAY');
        expect(kept.reservedCardId).toBe(aOldReserve);

        // Or replace privately
        const unlocked = act(s, 'A', { type: 'RETURN_TRUMP_FOR_REPLACE' }).state;
        expect(unlocked.hands.A.length).toBe(8);
        const replacement = unlocked.hands.A.find((c) => c !== aOldReserve)!;
        const replaced = act(unlocked, 'A', { type: 'SELECT_TRUMP', cardId: replacement }).state;
        expect(replaced.phase).toBe('PLAY');
        expect(replaced.reservedCardId).toBe(replacement);
      }
    }
  });

  it('handles B raising 20->24 then C raising to 28 -> C is final chooser', () => {
    let s = act(createInitialState({ initialDealer: 'D' }), 'A', {
      type: 'START_MATCH',
      seedDeck: ALL_CARDS,
    }).state;
    s = act(s, 'A', { type: 'BID', bid: 20 }).state;
    s = act(s, 'B', { type: 'PASS' }).state;
    s = act(s, 'C', { type: 'PASS' }).state;
    s = act(s, 'D', { type: 'PASS' }).state;
    const aReserve = s.hands.A[0];
    s = act(s, 'A', { type: 'SELECT_TRUMP', cardId: aReserve }).state;

    s = act(s, 'A', { type: 'PASS' }).state;
    s = act(s, 'B', { type: 'BID', bid: 24 }).state;
    s = act(s, 'C', { type: 'BID', bid: 28 }).state;

    expect(s.phase).toBe('RESET_TRUMP');
    expect(s.chooser).toBe('C');
    expect(s.hands.A).toContain(aReserve);
    expect(s.hands.C.length).toBe(8);
  });
});

describe('§7 Acceptance Tests — Play, Hidden Trump, Reveal & Privacy', () => {
  it('A leads JS, B discards JH (hidden hearts!), C reveals hearts & plays 7H, D plays 9S -> C wins 8 pts', () => {
    let s = setupCustomPlayState({
      hands: {
        A: ['JS', '8C'],
        B: ['JH', '8D'],
        C: ['7H', '9D'],
        D: ['9S', '7D'],
      },
      chooser: 'A',
      reservedCardId: 'KH',
      secretSuit: 'H',
      currentTurn: 'A',
    });
    // Adjust A's hand size since chooser has 1 card in reserve: give A 1 in hand + 1 reserve = 2 cards like others
    s = setupCustomPlayState({
      hands: {
        A: ['JS'],
        B: ['JH', '8D'],
        C: ['7H', '9D'],
        D: ['9S', '7D'],
      },
      chooser: 'A',
      reservedCardId: 'KH',
      secretSuit: 'H',
      currentTurn: 'A',
    });

    // Privacy check before reveal: B's view never contains KH, H secretSuit, or other hands
    const bViewJson = JSON.stringify(getSeatView(s, 'B'));
    expect(bViewJson).not.toContain('KH');
    expect(bViewJson).not.toContain('JS');
    expect(getSeatView(s, 'B').revealedTrumpSuit).toBeNull();

    s = act(s, 'A', { type: 'PLAY_CARD', cardId: 'JS' }).state;
    // B has no spades, discards JH WITHOUT revealing -> hearts remain hidden!
    s = act(s, 'B', { type: 'PLAY_CARD', cardId: 'JH' }).state;
    expect(s.trumpRevealed).toBe(false);

    // C has no spades, reveals hearts (A immediately regains KH!) and plays 7H
    s = act(s, 'C', { type: 'REVEAL_TRUMP' }).state;
    expect(s.trumpRevealed).toBe(true);
    expect(s.hands.A).toContain('KH');
    s = act(s, 'C', { type: 'PLAY_CARD', cardId: '7H' }).state;
    s = act(s, 'D', { type: 'PLAY_CARD', cardId: '9S' }).state;

    expect(s.lastCompletedTrick?.winner).toBe('C');
    expect(s.lastCompletedTrick?.points).toBe(8); // JS(3) + JH(3) + 7H(0) + 9S(2) = 8
    expect(s.currentTurn).toBe('C');
  });

  it('A leads JH (hidden hearts!), B reveals hearts & discards off-suit, C plays 7H, D plays 8H -> D wins', () => {
    let s = setupCustomPlayState({
      hands: {
        A: ['JH', '7C'],
        B: ['8C', '9C'],
        C: ['7H'],
        D: ['8H', '7D'],
      },
      chooser: 'C',
      reservedCardId: 'KH',
      secretSuit: 'H',
      currentTurn: 'A',
    });

    s = act(s, 'A', { type: 'PLAY_CARD', cardId: 'JH' }).state; // played BEFORE reveal!
    s = act(s, 'B', { type: 'REVEAL_TRUMP' }).state; // B has no hearts or led suit -> allowed to play any card
    expect(getSeatView(s, 'B').legal.playableCards.sort()).toEqual(['8C', '9C']);
    s = act(s, 'B', { type: 'PLAY_CARD', cardId: '8C' }).state;
    s = act(s, 'C', { type: 'PLAY_CARD', cardId: '7H' }).state; // active trump
    s = act(s, 'D', { type: 'PLAY_CARD', cardId: '8H' }).state; // higher active trump

    expect(s.lastCompletedTrick?.winner).toBe('D');
  });

  it('enforces chooser C (hearts hidden, holding JH and 8C) lead/follow/discard rules', () => {
    // 1. C must lead -> allow only 8C, reject reveal
    const cLeads = setupCustomPlayState({
      hands: { A: ['7S', '8S'], B: ['9S', '10S'], C: ['JH', '8C'], D: ['KS', 'QS'] },
      chooser: 'C',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'C',
    });
    const cLeadView = getSeatView(cLeads, 'C');
    expect(cLeadView.legal.playableCards).toEqual(['8C']);
    expect(cLeadView.legal.canReveal).toBe(false);
    expect(act(cLeads, 'C', { type: 'REVEAL_TRUMP' }).receipt.ok).toBe(false);
    expect(act(cLeads, 'C', { type: 'PLAY_CARD', cardId: 'JH' }).receipt.ok).toBe(false);

    // 2. A leads hearts -> C must play JH, trump stays hidden!
    let aLeadsH = setupCustomPlayState({
      hands: { A: ['AH', '8S'], B: ['9H', '10S'], C: ['JH', '8C'], D: ['KH', 'QS'] },
      chooser: 'C',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'A',
    });
    aLeadsH = act(aLeadsH, 'A', { type: 'PLAY_CARD', cardId: 'AH' }).state;
    aLeadsH = act(aLeadsH, 'B', { type: 'PLAY_CARD', cardId: '9H' }).state;
    expect(getSeatView(aLeadsH, 'C').legal.playableCards).toEqual(['JH']);
    expect(getSeatView(aLeadsH, 'C').legal.canReveal).toBe(false);
    aLeadsH = act(aLeadsH, 'C', { type: 'PLAY_CARD', cardId: 'JH' }).state;
    expect(aLeadsH.trumpRevealed).toBe(false);

    // 3. A leads diamonds -> C can discard either card without revealing, OR reveal and must play a heart
    let aLeadsD = setupCustomPlayState({
      hands: { A: ['AD', '8S'], B: ['9D', '10S'], C: ['JH', '8C'], D: ['KD', 'QS'] },
      chooser: 'C',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'A',
    });
    aLeadsD = act(aLeadsD, 'A', { type: 'PLAY_CARD', cardId: 'AD' }).state;
    aLeadsD = act(aLeadsD, 'B', { type: 'PLAY_CARD', cardId: '9D' }).state;
    expect(getSeatView(aLeadsD, 'C').legal.playableCards.sort()).toEqual(['8C', 'JH']);
    expect(getSeatView(aLeadsD, 'C').legal.canReveal).toBe(true);

    const revealed = act(aLeadsD, 'C', { type: 'REVEAL_TRUMP' }).state;
    expect(getSeatView(revealed, 'C').legal.playableCards.sort()).toEqual(['7H', 'JH']);
    expect(getSeatView(revealed, 'C').forcedPrompt).toBe('You opened trump. Play a heart.');
    expect(act(revealed, 'C', { type: 'PLAY_CARD', cardId: '8C' }).receipt.ok).toBe(false);
  });

  it('handles chooser retrieving and immediately playing reserved 7H on spade lead, and responding with ONLY reserve left', () => {
    // Spades led, chooser B has no spades and reserved 7H
    let s = setupCustomPlayState({
      hands: { A: ['9S', '8C'], B: ['8D'], C: ['JS', '7C'], D: ['AS', 'KC'] },
      chooser: 'B',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'A',
    });
    s = act(s, 'A', { type: 'PLAY_CARD', cardId: '9S' }).state;
    s = act(s, 'B', { type: 'REVEAL_TRUMP' }).state;
    expect(getSeatView(s, 'B').legal.playableCards).toEqual(['7H']);
    s = act(s, 'B', { type: 'PLAY_CARD', cardId: '7H' }).state;
    s = act(s, 'C', { type: 'PLAY_CARD', cardId: 'JS' }).state;
    s = act(s, 'D', { type: 'PLAY_CARD', cardId: 'AS' }).state;
    expect(s.lastCompletedTrick?.winner).toBe('B');
    expect(s.lastCompletedTrick?.points).toBe(6);

    // Chooser responding with ONLY the reserve remaining (0 cards in hand!)
    let onlyRes = setupCustomPlayState({
      hands: { A: ['9S'], B: [], C: ['JS'], D: ['AS'] },
      chooser: 'B',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'A',
    });
    onlyRes = act(onlyRes, 'A', { type: 'PLAY_CARD', cardId: '9S' }).state;
    expect(getSeatView(onlyRes, 'B').legal.playableCards).toEqual([]);
    expect(getSeatView(onlyRes, 'B').legal.canReveal).toBe(true);
    onlyRes = act(onlyRes, 'B', { type: 'REVEAL_TRUMP' }).state;
    expect(getSeatView(onlyRes, 'B').legal.playableCards).toEqual(['7H']);

    // Chooser holds only hidden-suit cards and must lead -> required Reveal first
    let mustRevealLead = setupCustomPlayState({
      hands: { A: ['9S', 'AS'], B: ['JH'], C: ['JS', 'KS'], D: ['10S', 'QS'] },
      chooser: 'B',
      reservedCardId: '7H',
      secretSuit: 'H',
      currentTurn: 'B',
    });
    expect(getSeatView(mustRevealLead, 'B').legal.playableCards).toEqual([]);
    expect(getSeatView(mustRevealLead, 'B').legal.canReveal).toBe(true);
    mustRevealLead = act(mustRevealLead, 'B', { type: 'REVEAL_TRUMP' }).state;
    expect(getSeatView(mustRevealLead, 'B').legal.playableCards.sort()).toEqual(['7H', 'JH']);
  });

  it('enforces follow-suit over cutting, free discard when trump already open, and duplicate 4th play idempotency', () => {
    // Hearts led, B holds 8H and JS with spades already open -> must play 8H
    let s = setupCustomPlayState({
      hands: { A: ['9H'], B: ['8H', 'JS'], C: ['KH'], D: ['QH'] },
      chooser: 'B',
      reservedCardId: null,
      secretSuit: 'S',
      trumpRevealed: true,
      currentTurn: 'A',
    });
    // Fix hand sizes so total = 5, remaining 27 in AC
    s = act(s, 'A', { type: 'PLAY_CARD', cardId: '9H' }).state;
    expect(getSeatView(s, 'B').legal.playableCards).toEqual(['8H']);
    expect(act(s, 'B', { type: 'PLAY_CARD', cardId: 'JS' }).receipt.ok).toBe(false);

    // Spades already open, hearts led, B holds JS and 7D -> accepts either!
    let openChoice = setupCustomPlayState({
      hands: { A: ['9H'], B: ['JS', '7D'], C: ['KH'], D: ['9S'] },
      chooser: 'B',
      reservedCardId: null,
      secretSuit: 'S',
      trumpRevealed: true,
      currentTurn: 'A',
    });
    openChoice = act(openChoice, 'A', { type: 'PLAY_CARD', cardId: '9H' }).state;
    expect(getSeatView(openChoice, 'B').legal.playableCards.sort()).toEqual(['7D', 'JS']);
    openChoice = act(openChoice, 'B', { type: 'PLAY_CARD', cardId: 'JS' }).state;
    openChoice = act(openChoice, 'C', { type: 'PLAY_CARD', cardId: 'KH' }).state;

    // Duplicate 4th play with same actionId -> awards trick once!
    const fourth1 = applyAction(openChoice, {
      roomId: openChoice.roomId,
      actionId: 'dup-4th',
      seat: 'D',
      payload: { type: 'PLAY_CARD', cardId: '9S' },
    });
    const fourth2 = applyAction(fourth1.state, {
      roomId: openChoice.roomId,
      actionId: 'dup-4th',
      seat: 'D',
      payload: { type: 'PLAY_CARD', cardId: '9S' },
    });
    expect(fourth2.state.version).toBe(fourth1.state.version);
    expect(fourth2.state.completedTricks.length).toBe(1);
    expect(fourth2.state.lastCompletedTrick?.winner).toBe('B');
  });

  it('completes full 8-trick rounds with bots while maintaining 32-card and 28-point invariants at every step', () => {
    let s = act(
      createInitialState({
        seatBots: { A: true, B: true, C: true, D: true },
      }),
      'A',
      { type: 'START_MATCH' }
    ).state;

    let guard = 0;
    while (s.phase !== 'ROUND_RESULT' && s.phase !== 'MATCH_RESULT' && guard < 200) {
      guard += 1;
      const turn = s.currentTurn!;
      const botMove = chooseBotAction(s, turn);
      expect(botMove).not.toBeNull();
      const res = act(s, turn, botMove!);
      expect(res.receipt.ok).toBe(true);
      assertDeckInvariant(res.state);
      s = res.state;
    }

    expect(s.completedTricks.length).toBe(8);
    expect(s.capturedCards.AC.length + s.capturedCards.BD.length).toBe(32);
    expect(s.roundHistory[0].teamPoints.AC + s.roundHistory[0].teamPoints.BD).toBe(28);
  });
});

describe('§8 Irupathiyettu Scoring & 4-Round + Tiebreaker Match Checks', () => {
  it('verifies all score bands and edge cases from §8', () => {
    // At 14-14, bid 14 earns +1 and bid 15 costs 2
    expect(computeBidScoreDelta(14, true)).toBe(1);
    expect(computeBidScoreDelta(15, false)).toBe(-2);

    // Capturing 23 on 24 costs -3; capturing 24 earns +2
    expect(computeBidScoreDelta(24, false)).toBe(-3);
    expect(computeBidScoreDelta(24, true)).toBe(2);

    // Leading 4-2, bidding 28 and capturing 27 -> finishes round trailing 0-2
    const overbid = evaluateRoundSettlement({
      roundNumber: 3,
      historyLength: 2,
      matchWinner: null,
      tricksCompleted: 8,
      dealer: 'C',
      firstRecipient: 'D',
      bid: 28,
      bidder: 'A',
      bidderTeam: 'AC',
      trumpRevealed: true,
      trumpSuit: 'S',
      reservedCardHistoryId: '7S',
      teamPoints: { AC: 27, BD: 1 },
      currentScores: { AC: 4, BD: 2 },
    });
    expect(overbid.updatedScores).toEqual({ AC: 0, BD: 2 });
    expect(overbid.summary.nextStatus).toBe('NEXT_ROUND');

    // Tied 3-3 after Round 4 -> triggers TIEBREAKER; failed bid of 20 by AC gives BD a 3-0 match win
    const round4Tie = evaluateRoundSettlement({
      roundNumber: 4,
      historyLength: 3,
      matchWinner: null,
      tricksCompleted: 8,
      dealer: 'D',
      firstRecipient: 'A',
      bid: 14,
      bidder: 'B',
      bidderTeam: 'BD',
      trumpRevealed: true,
      trumpSuit: 'H',
      reservedCardHistoryId: '7H',
      teamPoints: { AC: 12, BD: 16 },
      currentScores: { AC: 3, BD: 2 },
    });
    expect(round4Tie.updatedScores).toEqual({ AC: 3, BD: 3 });
    expect(round4Tie.summary.nextStatus).toBe('TIEBREAKER');
    expect(round4Tie.matchWinner).toBeNull();

    const round5Decider = evaluateRoundSettlement({
      roundNumber: 5,
      historyLength: 4,
      matchWinner: null,
      tricksCompleted: 8,
      dealer: 'A',
      firstRecipient: 'B',
      bid: 20,
      bidder: 'A',
      bidderTeam: 'AC',
      trumpRevealed: true,
      trumpSuit: 'C',
      reservedCardHistoryId: '7C',
      teamPoints: { AC: 18, BD: 10 },
      currentScores: round4Tie.updatedScores,
    });
    expect(round5Decider.updatedScores).toEqual({ AC: 0, BD: 3 });
    expect(round5Decider.summary.nextStatus).toBe('MATCH_RESULT');
    expect(round5Decider.matchWinner).toBe('BD');
  });
});
