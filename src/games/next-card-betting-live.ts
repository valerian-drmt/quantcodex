// Live probabilities for "Next card betting": display only, redrawn after every card.
import type { Game, GameState, Odds, Side } from './next-card-betting';

const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SIDES: { key: Side; label: string }[] = [
  { key: 'lower', label: 'Low' },
  { key: 'equal', label: 'Equal' },
  { key: 'higher', label: 'High' },
];
const START = 100;
const FLAT_STAKE = 10;

// --------------------------------------------------------------------------- model

/** Cards of each rank still in the deck (index 1 to 13), given the cards seen so far. */
export function remainingByRank(seen: { rank: number }[]): number[] {
  const left = Array(14).fill(4);
  left[0] = 0;
  for (const card of seen) left[card.rank]--;
  return left;
}

/** Number of cards that make each bet win, out of `total` cards to come. */
export function outcomes(left: number[], rank: number) {
  let lower = 0, higher = 0;
  for (let r = 1; r <= 13; r++) {
    if (r < rank) lower += left[r];
    else if (r > rank) higher += left[r];
  }
  return { lower, equal: left[rank], higher, total: lower + left[rank] + higher };
}

/** Expected log-growth of the bankroll when staking a fraction f at net odds b with win probability p. */
export function growth(p: number, b: number, f: number): number {
  const q = 1 - p;
  if (f <= 0) return 0;
  if (f >= 1 && q > 0) return -Infinity;
  return p * Math.log(1 + b * f) + (q > 0 ? q * Math.log(1 - f) : 0);
}

export interface BetStats {
  n: number; // winning cards
  p: number; // win probability
  b: number; // net odds offered
  edge: number; // expected gain per unit staked
  kelly: number; // growth-optimal fraction of the bankroll, 0 when the edge is not positive
  growth: number; // expected log-growth at the Kelly fraction
}

/** Probability, edge and Kelly stake of the three bets; `best` is the bet with the highest growth, if any is positive. */
export function analyse(left: number[], rank: number, odds: Odds) {
  const count = outcomes(left, rank);
  const sides = {} as Record<Side, BetStats>;
  let best: Side | null = null;
  for (const { key } of SIDES) {
    const p = count.total ? count[key] / count.total : 0;
    const b = odds[key];
    const edge = p * b - (1 - p);
    const kelly = Math.max(0, Math.min(1, edge / b));
    sides[key] = { n: count[key], p, b, edge, kelly, growth: growth(p, b, kelly) };
    if (sides[key].growth > 0 && (best === null || sides[key].growth > sides[best].growth)) best = key;
  }
  return { total: count.total, sides, best };
}

/** Replays the game: your bankroll, two benchmark players on the same cards, and your expected P&L. */
function replay(s: GameState) {
  const you = [START], kelly = [START], flat = [START];
  let expected = 0, decisions = 0, good = 0;
  s.rounds.forEach((round, i) => {
    const a = analyse(remainingByRank(s.seen.slice(0, i + 1)), round.from.rank, round.odds);
    const won = (side: Side) => (side === 'higher' ? round.to.rank > round.from.rank : side === 'lower' ? round.to.rank < round.from.rank : round.to.rank === round.from.rank);
    you.push(you[i] + round.delta);
    if (round.side) expected += round.stake * a.sides[round.side].edge;
    decisions++;
    if (round.side === a.best) good++;

    let k = kelly[i], f = flat[i];
    if (a.best) {
      const bet = a.sides[a.best];
      const kStake = k * bet.kelly, fStake = Math.min(FLAT_STAKE, f);
      k += won(a.best) ? kStake * bet.b : -kStake;
      f += won(a.best) ? fStake * bet.b : -fStake;
    }
    kelly.push(k);
    flat.push(f);
  });
  return { you, kelly, flat, expected, realised: you[you.length - 1] - START, decisions, good };
}

// --------------------------------------------------------------------------- formatting

const pct = (x: number, digits = 1) => `${(100 * x).toFixed(digits)}%`;
const signedPct = (x: number, digits = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(100 * x).toFixed(digits)}%`;
const signed = (x: number, digits = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(digits)}`;
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const money = (x: number) => (x >= 10000 ? compact.format(x) : String(Math.round(x * 10) / 10));
const sideOf = (r: number, rank: number): Side => (r < rank ? 'lower' : r > rank ? 'higher' : 'equal');
const labelOf = (side: Side) => SIDES.find((x) => x.key === side)!.label;

// --------------------------------------------------------------------------- charts

const W = 400; // width of every chart, in SVG units

interface Hover { x0: number; x1: number; at: (t: number) => { x: number; html: string } }

function growthChart(bet: BetStats, userFraction: number) {
  const H = 176, x0 = 52, x1 = 392, y0 = 10, y1 = 146;
  // With an edge, the view is centred on zero; without one, it follows the curve down to a half-bankroll stake.
  const top = bet.kelly > 0 ? Math.max(bet.growth, 0.004) * 1.35 : 0.02;
  const bottom = bet.kelly > 0 ? -top : Math.max(growth(bet.p, bet.b, 0.5), -3);
  const x = (f: number) => x0 + f * (x1 - x0);
  const y = (g: number) => y0 + ((top - Math.max(bottom, Math.min(top, g))) / (top - bottom)) * (y1 - y0);
  const g = (f: number) => growth(bet.p, bet.b, f);

  let path = '';
  for (let i = 0; i <= 240; i++) {
    const f = i / 240, value = g(f);
    path += `${i === 0 ? 'M' : 'L'}${x(f).toFixed(1)} ${y(value).toFixed(1)}`;
    if (value < bottom) break;
  }
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => `<text x="${x(f)}" y="${y1 + 16}" text-anchor="middle">${pct(f, 0)}</text>`).join('');
  const rate = (value: number) => signedPct(Math.exp(value) - 1, 2);
  const marker = (f: number, cls: string) => `<circle class="${cls}" cx="${x(f)}" cy="${y(g(f))}" r="5"></circle>`;

  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Expected growth of the bankroll against the fraction staked">
    ${bet.kelly > 0 ? `<line class="grid" x1="${x0}" x2="${x1}" y1="${y(top / 1.35)}" y2="${y(top / 1.35)}"></line>` : ''}
    <line class="zero" x1="${x0}" x2="${x1}" y1="${y(0)}" y2="${y(0)}"></line>
    ${bet.kelly > 0 ? `<text x="${x0 - 6}" y="${y(top / 1.35) + 4}" text-anchor="end">${rate(top / 1.35)}</text>` : ''}
    <text x="${x0 - 6}" y="${y(0) + 4}" text-anchor="end">0</text>
    <text x="${x0 - 6}" y="${y1}" text-anchor="end">${bet.kelly > 0 ? 'loss' : rate(bottom)}</text>
    ${ticks}
    <text x="${(x0 + x1) / 2}" y="${H - 2}" text-anchor="middle">fraction of the bankroll staked</text>
    ${bet.kelly > 0 ? `<line class="guide" x1="${x(bet.kelly)}" x2="${x(bet.kelly)}" y1="${y(g(bet.kelly))}" y2="${y1}"></line>` : ''}
    <path class="curve" d="${path}"></path>
    <line class="cross" x1="0" x2="0" y1="${y0}" y2="${y1}" hidden></line>
    ${bet.kelly > 0 ? marker(bet.kelly, 'kelly') : ''}
    ${marker(Math.min(userFraction, 1), 'you')}
  </svg>`;
  const hover: Hover = {
    x0, x1,
    at: (t) => ({ x: x(t), html: `Stake <b>${pct(t, 0)}</b> of the bankroll<br>Growth <b>${g(t) === -Infinity ? 'ruin' : rate(g(t))}</b> per card` }),
  };
  return { svg, hover, rate, g };
}

function bankChart(series: { key: string; values: number[] }[], cards: number) {
  const H = 196, x0 = 52, x1 = 392, y0 = 10, y1 = 166;
  const all = series.flatMap((s) => s.values).map((v) => Math.max(v, 1));
  const lo = Math.min(1, Math.floor(Math.log10(Math.min(...all)))), hi = Math.max(3, Math.ceil(Math.log10(Math.max(...all))));
  const x = (i: number) => x0 + (i / cards) * (x1 - x0);
  const y = (v: number) => y0 + ((hi - Math.log10(Math.max(v, 10 ** lo))) / (hi - lo)) * (y1 - y0);
  const step = hi - lo > 6 ? 2 : 1;

  let grid = '';
  for (let d = lo; d <= hi; d += step) {
    grid += `<line class="${d === 2 ? 'zero' : 'grid'}" x1="${x0}" x2="${x1}" y1="${y(10 ** d)}" y2="${y(10 ** d)}"></line>
      <text x="${x0 - 6}" y="${y(10 ** d) + 4}" text-anchor="end">${compact.format(10 ** d)}</text>`;
  }
  const ticks = [0, 13, 26, 39, cards].map((i) => `<text x="${x(i)}" y="${y1 + 16}" text-anchor="middle">${i}</text>`).join('');
  const lines = series.map((s) => {
    const d = s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const last = s.values.length - 1;
    return `<path class="line ${s.key}" d="${d}"></path><circle class="${s.key}" cx="${x(last)}" cy="${y(s.values[last])}" r="4"></circle>`;
  }).join('');

  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bankroll after each card, logarithmic scale">
    ${grid}${ticks}
    <text x="${(x0 + x1) / 2}" y="${H - 2}" text-anchor="middle">cards turned</text>
    <line class="cross" x1="0" x2="0" y1="${y0}" y2="${y1}" hidden></line>
    ${lines}
  </svg>`;
  const played = series[0].values.length - 1;
  const hover: Hover = {
    x0, x1,
    at: (t) => {
      const i = Math.max(0, Math.min(played, Math.round(t * cards)));
      const rows = series.map((s) => `<span class="key ${s.key}"></span>${NAMES[s.key]} <b>${money(s.values[i])}</b>`).join('<br>');
      return { x: x(i), html: `After ${i} card${i === 1 ? '' : 's'}<br>${rows}` };
    },
  };
  return { svg, hover };
}

const NAMES: Record<string, string> = { you: 'You', kelly: 'Kelly', flat: `Flat ${FLAT_STAKE}` };

// --------------------------------------------------------------------------- panel

export function mountLive(root: HTMLElement, game: Game, bankSlot?: HTMLElement | null): void {
  root.innerHTML = `
    <div class="live">
      <section class="live-block">
        <h3>Cards left in the deck, by rank</h3>
        <div class="live-hist" data-hist></div>
      </section>
      <section class="live-block">
        <div class="live-legend" data-legend></div>
      </section>
      <section class="live-block">
        <h3>Expected value and best stake of each bet</h3>
        <div class="live-table" data-table></div>
        <p class="live-verdict" data-verdict></p>
      </section>
      <section class="live-block">
        <h3 data-growth-title>Growth of the bankroll against the stake</h3>
        <div class="live-chart" data-chart="growth"><div data-svg></div><div class="live-tip" hidden></div></div>
        <div class="live-keys" data-growth-keys></div>
      </section>
      <section class="live-block">
        <h3>Skill against luck</h3>
        <div class="live-tiles" data-tiles></div>
        <p class="live-note" data-quality></p>
      </section>
    </div>`;

  // The bankroll chart sits in the Play panel, under the cards seen, when that panel offers a slot for it.
  const history = bankSlot ?? root.appendChild(document.createElement('div'));
  history.innerHTML = `
    <div class="live">
      <section class="live-block">
        <h3>Bankroll against two benchmark players, same cards</h3>
        <div class="live-chart" data-chart="bank"><div data-svg></div><div class="live-tip" hidden></div></div>
        <div class="live-keys" data-bank-keys></div>
        <p class="live-note">Kelly and Flat ${FLAT_STAKE} take the best bet on every card and skip when there is none. Kelly stakes the growth-optimal fraction, Flat ${FLAT_STAKE} always stakes ${FLAT_STAKE}. Logarithmic scale.</p>
      </section>
    </div>`;

  const $ = (sel: string) => (root.querySelector<HTMLElement>(sel) ?? history.querySelector<HTMLElement>(sel))!;

  // Crosshair and tooltip: one handler per chart, fed by the latest drawing.
  const hovers: Record<string, Hover | null> = { growth: null, bank: null };
  [...root.querySelectorAll<HTMLElement>('[data-chart]'), ...history.querySelectorAll<HTMLElement>('[data-chart]')].forEach((chart) => {
    const tip = chart.querySelector<HTMLElement>('.live-tip')!;
    const hide = () => { tip.hidden = true; chart.querySelector('.cross')?.setAttribute('hidden', ''); };
    chart.addEventListener('pointerleave', hide);
    chart.addEventListener('pointermove', (e) => {
      const hover = hovers[chart.dataset.chart!];
      const box = chart.getBoundingClientRect();
      if (!hover || box.width === 0) return;
      const unit = ((e.clientX - box.left) / box.width) * W;
      const t = Math.max(0, Math.min(1, (unit - hover.x0) / (hover.x1 - hover.x0)));
      const { x, html } = hover.at(t);
      const cross = chart.querySelector('.cross');
      cross?.setAttribute('x1', String(x));
      cross?.setAttribute('x2', String(x));
      cross?.removeAttribute('hidden');
      tip.innerHTML = html;
      tip.hidden = false;
      const left = (x / W) * box.width;
      tip.style.left = `${Math.max(0, Math.min(box.width - tip.offsetWidth, left + (left > box.width / 2 ? -tip.offsetWidth - 10 : 10)))}px`;
    });
  });

  game.subscribe((s) => {
    const rank = s.current.rank;
    const left = remainingByRank(s.seen);
    const a = analyse(left, rank, s.odds);
    const count = { lower: a.sides.lower.n, equal: a.sides.equal.n, higher: a.sides.higher.n };

    // 1. Remaining deck
    $('[data-hist]').innerHTML = left.slice(1).map((n, i) => {
      const r = i + 1;
      return `<div class="col ${sideOf(r, rank)}${r === rank ? ' current' : ''}">
        <span class="count">${n}</span>
        <span class="track"><span class="fill" style="height: ${25 * n}%"></span></span>
        <span class="rank">${RANKS[r]}</span>
      </div>`;
    }).join('');

    // 2. Probabilities of the three outcomes
    $('[data-legend]').innerHTML = SIDES.map(({ key, label }) => `
      <div class="${key}">
        <span class="name">${label}</span>
        <strong>${a.total ? pct(a.sides[key].p) : '–'}</strong>
        <span class="frac">${a.total ? `${count[key]} / ${a.total}` : 'deck finished'}</span>
      </div>`).join('');

    // 3. Decision table
    const rows = SIDES.slice().reverse().map(({ key, label }) => {
      const bet = a.sides[key];
      if (!a.total) return `<div class="row ${key}"><span class="bet"><i></i>${label}</span><span>–</span><span>–</span><span>–</span><span>–</span></div>`;
      const fair = bet.p > 0 ? `${money((1 - bet.p) / bet.p)} : 1` : '–';
      return `<div class="row ${key}${key === a.best ? ' best' : ''}">
        <span class="bet"><i></i>${label}</span>
        <span>${pct(bet.p)}</span>
        <span>${money(bet.b)} : 1<small>fair ${fair}</small></span>
        <span class="${bet.edge > 0 ? 'pos' : 'neg'}">${signedPct(bet.edge)}</span>
        <span>${bet.kelly > 0 ? `${pct(bet.kelly)}<small>stake ${money(Math.floor(bet.kelly * s.bankroll))}</small>` : '0<small>no bet</small>'}</span>
      </div>`;
    }).join('');
    $('[data-table]').innerHTML = `<div class="row head"><span>Bet</span><span>Chance</span><span>Odds</span><span>EV</span><span>Kelly stake</span></div>${rows}`;
    const verdict = $('[data-verdict]');
    verdict.className = `live-verdict ${a.best ?? 'none'}`;
    verdict.innerHTML = !a.total ? 'Deck finished.'
      : a.best ? `Best bet: <b>${labelOf(a.best)}</b>, stake <b>${money(Math.floor(a.sides[a.best].kelly * s.bankroll))}</b> (${pct(a.sides[a.best].kelly)} of the bankroll).`
      : 'No bet has a positive expected value: <b>skip</b> this card.';

    // 4. Growth curve of the best bet (or of the least bad one)
    const focus = a.best ?? (['higher', 'equal', 'lower'] as Side[]).reduce((x, y) => (a.sides[y].edge > a.sides[x].edge ? y : x));
    const fraction = s.bankroll > 0 ? Math.min(1, s.stake / s.bankroll) : 0;
    if (a.total) {
      const chart = growthChart(a.sides[focus], fraction);
      $('[data-chart="growth"] [data-svg]').innerHTML = chart.svg;
      hovers.growth = chart.hover;
      $('[data-growth-title]').textContent = `Growth of the bankroll against the stake, bet ${labelOf(focus).toLowerCase()}`;
      const mine = chart.g(fraction);
      $('[data-growth-keys]').innerHTML = `
        <span><i class="key kelly"></i>Kelly stake <b>${pct(a.sides[focus].kelly)}</b> · growth <b>${chart.rate(a.sides[focus].growth)}</b> per card</span>
        <span><i class="key you"></i>Your stake <b>${pct(fraction)}</b> · growth <b>${mine === -Infinity ? 'ruin' : chart.rate(mine)}</b> per card</span>`;
    } else {
      $('[data-chart="growth"] [data-svg]').innerHTML = '<p class="live-empty">Deck finished.</p>';
      $('[data-growth-keys]').innerHTML = '';
      hovers.growth = null;
    }

    // 5. Bankroll against the benchmarks, 6. skill against luck
    const run = replay(s);
    const series = [{ key: 'you', values: run.you }, { key: 'kelly', values: run.kelly }, { key: 'flat', values: run.flat }];
    const bank = bankChart(series, 51);
    $('[data-chart="bank"] [data-svg]').innerHTML = bank.svg;
    hovers.bank = bank.hover;
    $('[data-bank-keys]').innerHTML = series.map((x) => `<span><i class="key ${x.key}"></i>${NAMES[x.key]} <b>${money(x.values[x.values.length - 1])}</b></span>`).join('');

    const luck = run.realised - run.expected;
    const tile = (name: string, value: number, hint: string) =>
      `<div><span class="name">${name}</span><strong class="${value > 0.05 ? 'pos' : value < -0.05 ? 'neg' : ''}">${signed(value)}</strong><span class="hint">${hint}</span></div>`;
    $('[data-tiles]').innerHTML =
      tile('Expected P&L', run.expected, 'what your bets were worth') +
      tile('Realised P&L', run.realised, 'what you actually won') +
      tile('Luck', luck, 'realised minus expected');
    $('[data-quality]').textContent = run.decisions
      ? `You made the best decision on ${run.good} of ${run.decisions} cards (${pct(run.good / run.decisions, 0)}): the best bet when there was one, a skip otherwise.`
      : 'Play a few cards to see how much of your result comes from your decisions.';
  });
}
