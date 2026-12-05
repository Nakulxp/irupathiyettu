# 28 — Household rules and online game logic

**Working specification · Four-player edition · v0.8**

The bidding team wins the round by collecting at least its bid. Otherwise the defending team wins. The deck contains 28 points. A bid decides who hides a trump card. The player who received the first card leads, even when someone else won the bid.

**Reading this document.** Household rules are stated directly. “Proposed” marks an implementation choice to playtest. “Open” marks a question that can change the outcome. Keep those choices in a rules configuration so the family can adjust them without rewriting the game.

## 1. The table and the deck

A **round** (one deal) runs from the first shuffle through all eight tricks. A **trick** is one card from each player, played clockwise. A **cut** is playing a trump when unable to follow the suit led. A **match** lasts four rounds, with a fifth round only if the cumulative scoreboard is tied after four.

Use four players in two teams of two for the first release. Partners sit directly opposite each other. In clockwise order A → B → C → D, A partners C and B partners D. Rotate the view for each player so their partner always appears across the table. The same partnership wins the points regardless of which partner took the trick. Other player counts need separate deal rules.

Use clubs ♣, diamonds ♦, hearts ♥ and spades ♠. Each suit has exactly one of each rank below. Higher strength wins among eligible cards. Points measure what the winning team collects.

| Rank | Strength | Points per card | Points across four suits |
|---|---:|---:|---:|
| Jack | 8 | 3 | 12 |
| 9 | 7 | 2 | 8 |
| Ace | 6 | 1 | 4 |
| 10 | 5 | 1 | 4 |
| King | 4 | 0 | 0 |
| Queen | 3 | 0 | 0 |
| 8 | 2 | 0 | 0 |
| 7 | 1 | 0 | 0 |
| **Total** | | **7 per suit** | **28** |

An Ace beats a 10 even though each scores one point. A 7 of active trump can win a trick while contributing zero points itself.

## 2. From shuffle to first play

1. Move the dealer one seat clockwise after each completed round, including before a fifth round. Record the dealer and first recipient separately. Proposed default is to deal first to the next clockwise seat.
2. Shuffle the 32 unique cards. Deal four private cards to each seat. Leave 16 undealt. Before bidding, check the first recipient’s four cards. If they are all four Jacks, collect all 32 cards, shuffle and deal again with the same dealer. Repeat the check after every redeal. Only a valid deal starts the auction. A poor or zero-point hand plays normally.
3. **First bidding stage.** Players bid with four cards each. The highest bidder places one of their four cards face down as the trump reserve. Only the chooser knows its suit and rank.
4. Shuffle the remaining 16 cards and deal four more to each seat. The chooser owns eight cards, seven in hand and one in reserve. Everyone else holds eight.
5. **Second bidding stage.** With all cards dealt, any of the four players may raise 20 to 24 or 28, or raise 24 to 28, including the original bidder, their partner or an opponent. These are the second-stage raises under the working interpretation that 24 follows the high-bid rules. If the standing bid is 14, 15 or 28, proceed directly to play. Record the final bid and bidding team before the first trick.
6. The first recipient leads, regardless of who won the auction.

### Bidding and scoreboard values

Partners may outbid each other. The first stage allows a direct jump from 14 to 28 by any player on their bidding turn. In stage two, a player cannot jump from 14 or 15 to 20, 24 or 28.

| Standing bid | Raises after four cards | Raises after all eight cards | Match points for making the bid |
|---:|---|---|---:|
| 14 | 15, 20, 24 or 28 | None | 1 |
| 15 | 20, 24 or 28 | None | 1 |
| 20 | 24 or 28 | 24 or 28 | 2 |
| 24 | 28 | 28 | 2 |
| 28 (Full Throttle) | None | None | 3 |

### Auction order and passes

The first recipient must open with a listed bid of at least 14. Proceed clockwise. Every raise resets the consecutive pass count to zero. Three consecutive passes after a bid close that auction. A bid of 28 closes it immediately. At the first stage, the winning player reserves trump before the second deal, even on a bid of 28.

**Implementation defaults for turn order.** A pass skips the current opportunity. A player can bid again if the auction reaches them. For stage two, start with the standing bidder so they can raise their own bid. If they keep it, the other three seats each get a chance clockwise. Count the three challengers’ passes to close. After any raise, resume the ordinary three-pass rule. Skip stage two when the table lists no available raise.

### Changing the trump chooser

**The final highest bidder sets trump.** When a different player raises to 24 or 28 in the second stage, follow these steps even if the two bidders are partners.

1. Return A’s face-down card privately to A. Clear the old reserve and secret suit. All four players now have eight cards. This is a return, not a public reveal.
2. After bidding closes, set B as the final bidder and chooser. Only B can select a new card from their eight. Wait for B’s selection before starting play.
3. B puts one card face down. Its suit is now the sole hidden trump suit. B holds seven cards plus the reserve. A has eight cards and no special restrictions.
4. Apply the hidden-suit lead restriction to B. The first recipient still leads, even if that player is A.

If the original bidder raises their own bid during the second stage and remains the highest bidder, they may keep or replace the reserve. To replace it, privately return the original card and let them select from all eight cards. Without a raise, keep the existing reserve.

## 3. Turn logic

The first card of a trick sets the led suit for all four turns. A cut never changes which suit others must follow.

Revealing is a separate action. Keep the same player on turn, show the trump card to all four seats, immediately return the face-down card to the chooser’s playable hand and recompute legal plays. Advance clockwise only after a legal card is played. The player who wins each of tricks 1–7 leads the next trick, even after a zero-point trick. After trick 8, settle the round. The next round starts with a fresh deal and auction.

## 4. Resolving a trick

While trump is hidden, the highest card of the led suit wins. After reveal, the strongest eligible trump wins if any were played. Otherwise the strongest card of the led suit wins. A card from another suit can still add points to the trick.

Trump power begins at the reveal. Earlier plays keep their ordinary suit and rank. Record whether trump was active when each card was played. Never reopen completed tricks.

## 5. Reveal policy and legal cards

The chooser may reveal trump when responding to a suit they cannot follow. The hidden-suit restriction applies only when the chooser leads a trick. The face-down card stays out of hand until reveal. All other cards of that suit remain available when responding to another player.

Any player who cannot follow suit may discard any playable card while trump is hidden or ask to open trump. Only asking to reveal creates the confirmed obligation to cut. If the requester has a trump, they must play one. If they have none, allow any playable card. The act of discarding must never reveal the hidden suit automatically.

Once trump is already open, a player unable to follow may discard or cut, even when holding a trump.

## 6. Online implementation

Use a private room with four seats. Keep a single authoritative game state on the server. A client requests a move and renders the server’s response. Compute legal cards on the server for both highlighting and enforcement.

## 7. Acceptance tests

At every transition, the undealt pile, hands, reserve, current trick and captured piles must partition the original 32 cards. Count each card once. The combined value of those zones must remain 28. Award points only from captured piles. A zero-point trick still advances the trick counter.

## 8. Irupathiyettu scoring and match results

| Final bid | Bidders meet or exceed target | Bidders miss target |
|---:|---:|---:|
| 14 | +1 | −2 |
| 15 | +1 | −2 |
| 20 | +2 | −3 |
| 24 | +2 | −3 |
| 28 · Full Throttle | +3 | −4 |

Play four rounds. If the cumulative totals tie after four, play one deciding round. Compare the signed totals after the last round.
