// Next card betting: bet on whether the next card is higher than, equal to or lower than the current one.
// The engine (createGame) holds the rules; mount() draws the Play panel on top of it
// and hands the same game to the live probabilities panel.

import { mountLive } from './next-card-betting-live';
import { mountFigures } from './next-card-betting-figures';

export type Side = 'higher' | 'equal' | 'lower';
export type Odds = Record<Side, number>; // net odds: a winning stake of 1 earns this much

export interface Card {
  rank: number; // 1 (Ace) to 13 (King)
  suit: 0 | 1 | 2 | 3; // spades, hearts, diamonds, clubs
}

export interface Round {
  from: Card;
  to: Card;
  side: Side | null; // null: no bet on this card
  stake: number;
  delta: number; // change in bankroll
  odds: Odds; // odds offered on that card
}

export interface GameState {
  bankroll: number;
  current: Card;
  deck: Card[]; // cards still to come, next one last
  seen: Card[]; // every card turned so far, current one included
  rounds: Round[];
  over: boolean;
  odds: Odds;
  stake: number; // stake currently typed in, not yet played
}

export const START_BANKROLL = 100;
export const DECK_SIZE = 52;
export const DEFAULT_ODDS: Odds = { higher: 1, equal: 12, lower: 1 };
export const SIDE_LABEL: Record<Side, string> = { higher: 'high', equal: 'equal', lower: 'low' };

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Has a bet on `side` won when the card goes from rank `from` to rank `to`? */
export const wins = (side: Side, from: number, to: number) => (side === 'higher' ? to > from : side === 'lower' ? to < from : to === from);

const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];

function shuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) deck.push({ rank, suit: suit as Card['suit'] });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function createGame() {
  let state!: GameState;
  let odds: Odds = { ...DEFAULT_ODDS };
  const listeners = new Set<(s: GameState) => void>();
  const emit = () => listeners.forEach((fn) => fn(state));

  function reset() {
    const deck = shuffledDeck();
    const current = deck.pop()!;
    state = { bankroll: START_BANKROLL, current, deck, seen: [current], rounds: [], over: false, odds, stake: state?.stake ?? 0 };
    emit();
  }

  /** Turn the next card. A stake of 0 (or no side) just reveals it. */
  function play(side: Side | null, stake: number) {
    if (state.over) return;
    stake = side ? Math.max(0, Math.min(Math.floor(stake), state.bankroll)) : 0;
    const from = state.current;
    const to = state.deck.pop()!;
    const won = side !== null && wins(side, from.rank, to.rank); // a tie loses the high and low bets
    const delta = stake === 0 ? 0 : won ? round2(stake * odds[side!]) : -stake;
    state.bankroll = round2(state.bankroll + delta);
    state.current = to;
    state.seen.push(to);
    state.rounds.push({ from, to, side: stake === 0 ? null : side, stake, delta, odds: { ...odds } });
    state.over = state.deck.length === 0 || state.bankroll < 1; // stakes are whole units
    emit();
  }

  /** Change the payout of the bets; applies from the next card. */
  function setOdds(next: Partial<Odds>) {
    odds = { ...odds, ...next };
    state.odds = odds;
    emit();
  }

  /** Tell the other panels which stake is being considered. */
  function setStake(stake: number) {
    if (stake === state.stake) return;
    state.stake = stake;
    emit();
  }

  reset();
  return {
    get state() { return state; },
    play,
    reset,
    setOdds,
    setStake,
    subscribe(fn: (s: GameState) => void) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
  };
}

export type Game = ReturnType<typeof createGame>;

// --------------------------------------------------------------------------- Play panel

const cardLabel = (c: Card) => `${RANKS[c.rank]}${SUITS[c.suit]}`;
const cardHtml = (c: Card, cls = '') =>
  `<div class="pcard ${c.suit === 1 || c.suit === 2 ? 'red' : ''} ${cls}"><span>${RANKS[c.rank]}</span><span>${SUITS[c.suit]}</span></div>`;

export function mount(root: HTMLElement, live?: HTMLElement | null, tracking?: HTMLElement | null): Game {
  const game = createGame();

  root.innerHTML = `
    <div class="ncb">
      <div class="ncb-stats">
        <div class="ncb-top">
          <button type="button" class="btn" data-restart>New game</button>
          <div class="ncb-settings">
            <button type="button" class="btn" data-settings aria-expanded="false" title="Change the odds">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"></path><circle cx="16" cy="6" r="2"></circle><circle cx="10" cy="12" r="2"></circle><circle cx="18" cy="18" r="2"></circle></svg>
              <span>Odds</span>
            </button>
            <div class="ncb-popover" data-popover hidden>
              <p>A winning bet of 1 pays</p>
              <label><span class="dot high"></span>High<input type="number" min="0.1" step="0.1" data-odds="higher" /></label>
              <label><span class="dot equal"></span>Equal<input type="number" min="0.1" step="0.5" data-odds="equal" /></label>
              <label><span class="dot low"></span>Low<input type="number" min="0.1" step="0.1" data-odds="lower" /></label>
              <button type="button" class="link-btn" data-odds-reset>Reset to default</button>
            </div>
          </div>
        </div>
        <p class="ncb-message" data-message aria-live="polite"></p>
      </div>

      <div class="ncb-table">
        <div class="bank"><span>Bankroll</span><strong><span data-bankroll></span> <em data-change></em></strong></div>
        <div class="ncb-left"><span>Cards left</span><strong data-left></strong></div>
        <div class="ncb-slot"><span>Previous</span><div data-previous></div></div>
        <div class="ncb-slot main"><span>Current card</span><div data-current></div></div>
        <div class="ncb-slot"><span>Next</span><div class="pcard back"><span>?</span></div></div>
      </div>

      <div class="ncb-history" data-history aria-label="Bankroll change after each card"></div>

      <div class="ncb-controls">
        <div class="ncb-actions">
          <button type="button" class="high" data-side="higher">
            <span class="head">Bet high ↑</span>
            <span class="slip"><span>Stake <b data-slip-stake></b></span><span>Win <b data-slip-win></b></span></span>
          </button>
          <button type="button" class="equal" data-side="equal">
            <span class="head">Bet equal =</span>
            <span class="slip"><span>Stake <b data-slip-stake></b></span><span>Win <b data-slip-win></b></span></span>
          </button>
          <button type="button" class="low" data-side="lower">
            <span class="head">Bet low ↓</span>
            <span class="slip"><span>Stake <b data-slip-stake></b></span><span>Win <b data-slip-win></b></span></span>
          </button>
          <button type="button" class="skip" data-skip>Skip this card</button>
        </div>
        <div class="ncb-row">
          <label class="label" for="ncb-stake">Stake</label>
          <div class="ncb-stepper">
            <button type="button" data-step="-1" aria-label="Decrease stake">−</button>
            <input id="ncb-stake" type="number" min="0" step="1" value="10" inputmode="numeric" data-stake />
            <button type="button" data-step="1" aria-label="Increase stake">+</button>
          </div>
          <div class="chips">
            <button type="button" data-frac="0.1">10%</button>
            <button type="button" data-frac="0.25">25%</button>
            <button type="button" data-frac="0.5">50%</button>
            <button type="button" data-frac="1">Max</button>
          </div>
        </div>
      </div>

      <div class="ncb-divider" role="separator" data-split></div>

      <div class="ncb-seen is-collapsed">
        <div class="ncb-seen-head">
          <span class="label">Cards seen</span>
          <button type="button" class="icon-btn small" data-seen-toggle aria-pressed="true" aria-label="Show the cards seen" title="Hide or show the cards seen">
            <svg data-eye-open hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            <svg data-eye-closed width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"></path><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.3 4.2"></path><path d="M6.4 6.5A17.3 17.3 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 4.7-1.1"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></svg>
          </button>
        </div>
        <div class="ncb-seen-grid" data-seen></div>
      </div>

      <div class="ncb-divider" role="separator"></div>

      <div data-bank-slot></div>
    </div>`;

  // When the page offers a second panel, the cards seen and the bankroll chart move into it.
  if (tracking) {
    const box = document.createElement('div');
    box.className = 'ncb';
    const split = root.querySelector('[data-split]')!;
    const moved: Element[] = [];
    for (let el = split.nextElementSibling; el; el = el.nextElementSibling) moved.push(el);
    box.append(...moved);
    split.remove();
    tracking.replaceChildren(box);
  }
  const $ = <T extends HTMLElement>(sel: string) => (root.querySelector<T>(sel) ?? tracking?.querySelector<T>(sel))!;
  const stakeInput = $<HTMLInputElement>('[data-stake]');
  const sideButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-side]'));
  const skipButton = $<HTMLButtonElement>('[data-skip]');
  const message = $('[data-message]');
  const history = $('[data-history]');
  const oddsInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-odds]'));
  const settingsButton = $<HTMLButtonElement>('[data-settings]');
  const popover = $('[data-popover]');
  let drawn = 0; // number of rounds already shown, to animate only new cards

  const stake = () => Math.max(0, Math.min(Math.floor(Number(stakeInput.value) || 0), game.state.bankroll));

  function refreshControls() {
    const s = game.state;
    stakeInput.max = String(s.bankroll);
    stakeInput.disabled = s.over;
    sideButtons.forEach((b) => (b.disabled = s.over || stake() <= 0));
    root.querySelectorAll<HTMLButtonElement>('[data-frac], [data-step]').forEach((b) => (b.disabled = s.over));
    skipButton.disabled = s.over;
    root.querySelectorAll('[data-slip-stake]').forEach((el) => (el.textContent = String(stake())));
    sideButtons.forEach((b) => {
      b.querySelector('[data-slip-win]')!.textContent = `+${round2(stake() * s.odds[b.dataset.side as Side])}`;
    });
    oddsInputs.forEach((input) => {
      if (document.activeElement !== input) input.value = String(s.odds[input.dataset.odds as Side]);
    });
    game.setStake(stake());
  }

  function render(s: GameState) {
    const last = s.rounds[s.rounds.length - 1];
    $('[data-bankroll]').textContent = String(s.bankroll);
    const change = $('[data-change]');
    const delta = last?.delta ?? 0;
    change.textContent = delta === 0 ? '' : `(${delta > 0 ? '+' : '−'}${Math.abs(delta)})`;
    change.className = delta > 0 ? 'win' : 'loss';

    // Replay the win / loss effect each time a new card has been turned.
    const table = $('.ncb-table'), bank = $('.bank');
    const effect = s.rounds.length === 0 || s.rounds.length === drawn ? '' : delta > 0 ? 'fx-win' : delta < 0 ? 'fx-loss' : 'fx-skip';
    drawn = s.rounds.length;
    for (const el of [table, bank]) {
      el.classList.remove('fx-win', 'fx-loss', 'fx-skip');
      if (effect) { void el.offsetWidth; el.classList.add(effect); }
    }
    $('[data-left]').textContent = String(s.deck.length);
    $('[data-current]').innerHTML = cardHtml(s.current);
    $('[data-previous]').innerHTML = last ? cardHtml(last.from, 'small') : '<div class="pcard small blank"></div>';
    // One row per suit, one column per rank: a cell is filled once its card has been seen.
    const seen = new Set(s.seen.map((c) => c.suit * 13 + c.rank));
    $('[data-seen]').innerHTML = Array.from({ length: DECK_SIZE }, (_, i) => {
      const suit = Math.floor(i / 13), rank = (i % 13) + 1;
      if (!seen.has(suit * 13 + rank)) return '<span class="blank"></span>';
      return `<span class="${suit === 1 || suit === 2 ? 'red' : ''}"><b>${RANKS[rank]}</b>${SUITS[suit]}</span>`;
    }).join('');

    // One small cell per card turned: green for a win, red for a loss, grey for a skipped card.
    history.innerHTML = s.rounds.length === 0
      ? '<span class="hint">Your results will line up here.</span>'
      : s.rounds.map((r) => {
          const kind = r.delta > 0 ? 'win' : r.delta < 0 ? 'loss' : 'skip';
          const text = r.delta > 0 ? `+${r.delta}` : r.delta < 0 ? `−${-r.delta}` : '0';
          const bet = r.side === null ? 'no bet' : `bet ${SIDE_LABEL[r.side]}`;
          return `<span class="${kind}" title="${cardLabel(r.from)} → ${cardLabel(r.to)}, ${bet}">${text}</span>`;
        }).join('');
    history.scrollLeft = history.scrollWidth;

    // Status line under "New game": what the last card did, or how the game ended.
    const signed = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
    const result = s.bankroll - START_BANKROLL;
    let tone = 'neutral', text = 'Choose a stake, then bet high, equal or low, or skip the card.';
    if (s.over && s.bankroll < 1) {
      tone = 'loss'; text = 'Out of money. Game over.';
    } else if (s.over) {
      tone = result > 0 ? 'win' : result < 0 ? 'loss' : 'neutral';
      text = `Deck finished. Final bankroll ${s.bankroll} (${signed(result)}).`;
    } else if (last) {
      const move = `${cardLabel(last.from)} → ${cardLabel(last.to)}`;
      const tie = last.to.rank === last.from.rank && last.side !== 'equal' ? ' (tie)' : '';
      if (last.side === null) text = `${move}. Card skipped, no bet.`;
      else if (last.delta > 0) { tone = 'win'; text = `${move}. Bet ${SIDE_LABEL[last.side]} won ${signed(last.delta)}.`; }
      else { tone = 'loss'; text = `${move}${tie}. Bet ${SIDE_LABEL[last.side]} lost ${signed(last.delta)}.`; }
    }
    message.className = `ncb-message ${tone}`;
    message.textContent = text;
    if (Number(stakeInput.value) > s.bankroll) stakeInput.value = String(s.bankroll);
    refreshControls();
  }

  sideButtons.forEach((b) => b.addEventListener('click', () => game.play(b.dataset.side as Side, stake())));
  stakeInput.addEventListener('input', refreshControls);
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const next = (Math.floor(Number(stakeInput.value)) || 0) + Number(b.dataset.step);
      stakeInput.value = String(Math.max(0, Math.min(next, game.state.bankroll)));
      refreshControls();
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-frac]').forEach((b) =>
    b.addEventListener('click', () => {
      stakeInput.value = String(Math.max(1, Math.floor(game.state.bankroll * Number(b.dataset.frac))));
      refreshControls();
    }),
  );
  skipButton.addEventListener('click', () => game.play(null, 0));

  // The eye button hides the cards seen, to practise counting from memory.
  const seenToggle = $<HTMLButtonElement>('[data-seen-toggle]');
  seenToggle.addEventListener('click', () => {
    const hidden = seenToggle.getAttribute('aria-pressed') !== 'true';
    seenToggle.setAttribute('aria-pressed', String(hidden));
    seenToggle.setAttribute('aria-label', hidden ? 'Show the cards seen' : 'Hide the cards seen');
    $('.ncb-seen').classList.toggle('is-collapsed', hidden);
    seenToggle.querySelector('[data-eye-open]')!.toggleAttribute('hidden', hidden);
    seenToggle.querySelector('[data-eye-closed]')!.toggleAttribute('hidden', !hidden);
  });

  // Odds settings: a small popover next to "New game".
  const togglePopover = (open: boolean) => { popover.hidden = !open; settingsButton.setAttribute('aria-expanded', String(open)); };
  settingsButton.addEventListener('click', () => togglePopover(popover.hidden));
  document.addEventListener('click', (e) => { if (!popover.hidden && !(e.target as Element).closest('.ncb-settings')) togglePopover(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') togglePopover(false); });
  oddsInputs.forEach((input) =>
    input.addEventListener('input', () => {
      const value = Number(input.value);
      if (value > 0) game.setOdds({ [input.dataset.odds as Side]: round2(value) });
    }),
  );
  $('[data-odds-reset]').addEventListener('click', () => game.setOdds({ ...DEFAULT_ODDS }));
  $('[data-restart]').addEventListener('click', () => { stakeInput.value = '10'; game.reset(); });

  game.subscribe(render);
  if (live) mountLive(live, game, $('[data-bank-slot]'));
  mountFigures(document);
  return game;
}
