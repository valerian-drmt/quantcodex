// Figures of the "Model and proof" section of Next card betting.
// The text marks each spot with <div class="fig" data-fig="name"></div>; this module draws them.
import { DEFAULT_ODDS, type Side } from './next-card-betting';
import { growth } from './next-card-betting-live';

const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BETS: { key: Side; label: string }[] = [
  { key: 'lower', label: 'Low' },
  { key: 'equal', label: 'Equal' },
  { key: 'higher', label: 'High' },
];
const pct = (x: number, d = 1) => `${(100 * x).toFixed(d)}%`;
const signedPct = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(100 * x).toFixed(d)}%`;
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

// The example hand of sections 1 and 3: a fresh deck with one card turned. Picking a rank redraws both figures.
const hand = { rank: 9, listeners: [] as (() => void)[] };
const setRank = (rank: number) => { hand.rank = rank; hand.listeners.forEach((fn) => fn()); };
const handCounts = () => ({ lower: 4 * (hand.rank - 1), equal: 3, higher: 4 * (13 - hand.rank) });
const sideOf = (r: number): Side => (r < hand.rank ? 'lower' : r > hand.rank ? 'higher' : 'equal');

/** A labelled slider that calls `onChange` while it moves. */
function slider(label: string, min: number, max: number, step: number, value: number, format: (v: number) => string, onChange: (v: number) => void) {
  const wrap = document.createElement('label');
  wrap.className = 'fig-slider';
  wrap.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" /><output>${format(value)}</output>`;
  const input = wrap.querySelector('input')!, out = wrap.querySelector('output')!;
  input.addEventListener('input', () => { out.textContent = format(Number(input.value)); onChange(Number(input.value)); });
  return wrap;
}

// --------------------------------------------------------------------------- 1. the hand

function figHand(root: HTMLElement) {
  root.innerHTML = `
    <div class="fig-pick"><span>Current card</span><div data-pick></div></div>
    <div class="fig-hand">
      <div class="pcard red" data-card></div>
      <div class="fig-deck" data-deck></div>
    </div>
    <div class="fig-tiles" data-tiles></div>
    <p class="fig-caption">A fresh deck with one card turned: 51 cards to come. Each square is a card still in the deck, coloured by the bet it makes win. Pick another current card to see the split change.</p>`;
  const pick = root.querySelector('[data-pick]')!;
  pick.innerHTML = RANKS.slice(1).map((r, i) => `<button type="button" data-rank="${i + 1}">${r}</button>`).join('');
  pick.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => setRank(Number(b.dataset.rank))));

  const draw = () => {
    const n = handCounts();
    pick.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.rank) === hand.rank)));
    root.querySelector('[data-card]')!.innerHTML = `<span>${RANKS[hand.rank]}</span><span>♥</span>`;
    root.querySelector('[data-deck]')!.innerHTML = RANKS.slice(1).map((r, i) => {
      const rank = i + 1, left = rank === hand.rank ? 3 : 4;
      const cells = Array.from({ length: 4 }, (_, k) => `<i class="${k < left ? sideOf(rank) : 'gone'}"></i>`).join('');
      return `<div class="${rank === hand.rank ? 'current' : ''}">${cells}<b>${r}</b></div>`;
    }).join('');
    root.querySelector('[data-tiles]')!.innerHTML = BETS.map(({ key, label }) => `
      <div class="${key}"><span>${label} wins on</span><strong>${n[key]} cards</strong><span>${n[key]} / 51 = ${pct(n[key] / 51)}</span></div>`).join('');
  };
  hand.listeners.push(draw);
  draw();
}

// --------------------------------------------------------------------------- 3. break-even

function figBreakeven(root: HTMLElement) {
  const draw = () => {
    const n = handCounts();
    root.innerHTML = `<div class="fig-even">${BETS.map(({ key, label }) => {
      const p = n[key] / 51, b = DEFAULT_ODDS[key], even = 1 / (1 + b), edge = p * b - (1 - p);
      return `<div class="row ${key}">
        <span class="name">${label}<small>pays ${b} : 1</small></span>
        <span class="track"><span class="fill" style="width: ${100 * p}%"></span><span class="tick" style="left: ${100 * even}%"><em>break-even ${pct(even)}</em></span></span>
        <span class="value"><b>${pct(p)}</b><small class="${edge > 0 ? 'pos' : 'neg'}">EV ${signedPct(edge)}</small></span>
      </div>`;
    }).join('')}</div>
    <p class="fig-caption">Current card ${RANKS[hand.rank]}, fresh deck. The bar is the chance of winning; the tick is the chance needed to break even at those odds. A bet is worth taking only when the bar passes the tick. Change the current card in the first figure.</p>`;
  };
  hand.listeners.push(draw);
  draw();
}

// --------------------------------------------------------------------------- 4. Kelly

function figKelly(root: HTMLElement) {
  let p = 0.6, b = 1, flips: boolean[] = [];
  const N = 300;
  const deal = () => { flips = Array.from({ length: N }, () => Math.random() < p); };
  root.innerHTML = `
    <div class="fig-controls" data-controls></div>
    <div class="fig-two">
      <div><h4>Growth per bet against the fraction staked</h4><div data-curve></div></div>
      <div><h4>Three players, the same ${N} bets</h4><div data-paths></div></div>
    </div>
    <div class="fig-keys" data-keys></div>
    <p class="fig-caption" data-caption></p>`;
  const controls = root.querySelector('[data-controls]')!;
  controls.append(
    slider('Chance of winning', 0.5, 0.95, 0.01, p, (v) => pct(v, 0), (v) => { p = v; deal(); draw(); }),
    slider('Odds', 0.5, 5, 0.1, b, (v) => `${v.toFixed(1)} : 1`, (v) => { b = v; draw(); }),
  );
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'btn';
  again.textContent = 'Deal again';
  again.addEventListener('click', () => { deal(); draw(); });
  controls.append(again);

  const draw = () => {
    const kelly = Math.max(0, (p * b - (1 - p)) / b);
    const players = [
      { key: 'flat', name: 'Half Kelly', f: kelly / 2 },
      { key: 'kelly', name: 'Kelly', f: kelly },
      { key: 'you', name: 'Double Kelly', f: Math.min(0.999, 2 * kelly) },
    ];
    const g = (f: number) => growth(p, b, f);

    // growth curve
    const W = 300, H = 190, x0 = 46, x1 = 290, y0 = 10, y1 = 150;
    const top = Math.max(g(kelly), 0.002) * 1.3, bottom = -top;
    const x = (f: number) => x0 + f * (x1 - x0);
    const y = (v: number) => y0 + ((top - Math.max(bottom, Math.min(top, v))) / (top - bottom)) * (y1 - y0);
    let d = '';
    for (let i = 0; i <= 200; i++) { const f = i / 200, v = g(f); d += `${i ? 'L' : 'M'}${x(f).toFixed(1)} ${y(v).toFixed(1)}`; if (v < bottom) break; }
    root.querySelector('[data-curve]')!.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Growth per bet against the fraction staked">
      <line class="zero" x1="${x0}" x2="${x1}" y1="${y(0)}" y2="${y(0)}"></line>
      <text x="${x0 - 6}" y="${y(0) + 4}" text-anchor="end">0</text>
      <text x="${x0 - 6}" y="${y(g(kelly)) + 4}" text-anchor="end">${signedPct(Math.exp(g(kelly)) - 1, 1)}</text>
      ${[0, 0.5, 1].map((f) => `<text x="${x(f)}" y="${y1 + 16}" text-anchor="middle">${pct(f, 0)}</text>`).join('')}
      <text x="${(x0 + x1) / 2}" y="${H - 4}" text-anchor="middle">fraction of the bankroll staked</text>
      <path class="curve" d="${d}"></path>
      ${players.map((pl) => `<line class="drop ${pl.key}" x1="${x(pl.f)}" x2="${x(pl.f)}" y1="${y(g(pl.f))}" y2="${y1}"></line><circle class="${pl.key}" cx="${x(pl.f)}" cy="${y(g(pl.f))}" r="5"></circle>`).join('')}
    </svg>`;

    // bankroll paths, log scale
    const paths = players.map((pl) => {
      const values = [1];
      for (const win of flips) values.push(values[values.length - 1] * (win ? 1 + b * pl.f : 1 - pl.f));
      return { ...pl, values };
    });
    const logs = paths.flatMap((pl) => pl.values.map((v) => Math.log10(Math.max(v, 1e-12))));
    const lo = Math.min(-1, Math.floor(Math.min(...logs))), hi = Math.max(1, Math.ceil(Math.max(...logs)));
    const px = (i: number) => x0 + (i / N) * (x1 - x0);
    const py = (v: number) => y0 + ((hi - Math.log10(Math.max(v, 10 ** lo))) / (hi - lo)) * (y1 - y0);
    const step = Math.max(1, Math.ceil((hi - lo) / 5));
    let grid = '';
    for (let e = lo; e <= hi; e += step) grid += `<line class="${e === 0 ? 'zero' : 'grid'}" x1="${x0}" x2="${x1}" y1="${py(10 ** e)}" y2="${py(10 ** e)}"></line><text x="${x0 - 6}" y="${py(10 ** e) + 4}" text-anchor="end">×${e < 0 ? `1/${compact.format(10 ** -e)}` : compact.format(10 ** e)}</text>`;
    root.querySelector('[data-paths]')!.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bankroll of three players over the same bets, logarithmic scale">
      ${grid}
      ${[0, 100, 200, 300].map((i) => `<text x="${px(i)}" y="${y1 + 16}" text-anchor="middle">${i}</text>`).join('')}
      <text x="${(x0 + x1) / 2}" y="${H - 4}" text-anchor="middle">bets</text>
      ${paths.map((pl) => `<path class="line ${pl.key}" d="${pl.values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join('')}"></path><circle class="${pl.key}" cx="${px(N)}" cy="${py(pl.values[N])}" r="4"></circle>`).join('')}
    </svg>`;

    const times = (v: number) => (v >= 1 ? `×${compact.format(v)}` : v > 0.001 ? `×${v.toFixed(3)}` : 'wiped out');
    root.querySelector('[data-keys]')!.innerHTML = paths.map((pl) =>
      `<span><i class="key ${pl.key}"></i>${pl.name}: stakes <b>${pct(pl.f)}</b>, grows <b>${signedPct(Math.exp(g(pl.f)) - 1, 2)}</b> per bet, ends at <b>${times(pl.values[N])}</b></span>`).join('');
    root.querySelector('[data-caption]')!.textContent = kelly > 0
      ? 'The three players win and lose the same bets; only the size differs. Half Kelly gives up a little growth for a smoother ride. Double Kelly takes the same winning bet and turns it into nothing. Move the sliders, or deal again to see another run of luck.'
      : 'At these odds the expected value is not positive: the best stake is zero and every player stays flat.';
  };
  deal();
  draw();
}

// --------------------------------------------------------------------------- 5. one card at a time

function figMyopic(root: HTMLElement) {
  const box = (x: number, y: number, w: number, title: string, sub: string, cls = '') =>
    `<g class="node ${cls}"><rect x="${x}" y="${y}" width="${w}" height="46" rx="12"></rect><text class="t" x="${x + w / 2}" y="${y + 20}" text-anchor="middle">${title}</text><text x="${x + w / 2}" y="${y + 35}" text-anchor="middle">${sub}</text></g>`;
  root.innerHTML = `<svg viewBox="0 0 600 190" role="img" aria-label="The bet changes the bankroll but not the next card">
    <defs><marker id="fig-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"></path></marker></defs>
    ${box(10, 18, 150, 'Deck now', 'cards left, current card')}
    ${box(225, 18, 150, 'Next card', 'drawn from the deck', 'card')}
    ${box(440, 18, 150, 'Deck after', 'one card fewer')}
    ${box(10, 124, 150, 'Bankroll now', 'B')}
    ${box(225, 124, 150, 'Your bet', 'which bet, what fraction', 'bet')}
    ${box(440, 124, 150, 'Bankroll after', 'B × (1 + return)')}
    <path class="arrow" d="M160 41H223"></path><path class="arrow" d="M375 41H438"></path>
    <path class="arrow" d="M160 147H223"></path><path class="arrow" d="M375 147H438"></path>
    <path class="arrow" d="M85 64V90Q85 100 95 100H250Q260 100 260 110V122"></path>
    <path class="arrow" d="M340 64V90Q340 100 350 100H505Q515 100 515 110V122"></path>
    <text class="note" x="98" y="93">the deck informs the bet</text>
    <text class="note" x="352" y="93">the card decides win or lose</text>
  </svg>
  <p class="fig-caption">No arrow goes from your bet to the next card or to the deck after it: whatever you stake, the same card is turned. The bet only changes the bankroll, so today's stake cannot make tomorrow's opportunities better or worse.</p>`;
}

// --------------------------------------------------------------------------- 6. information along the deck

// Average growth of the best bet at its Kelly stake, by card, default odds (30 000 simulated decks).
const COUNTING = [0.163, 0.163, 0.162, 0.164, 0.163, 0.165, 0.165, 0.165, 0.165, 0.164, 0.166, 0.165, 0.166, 0.167, 0.166, 0.168, 0.168, 0.169, 0.168, 0.169, 0.169, 0.171, 0.172, 0.169, 0.172, 0.173, 0.176, 0.174, 0.175, 0.179, 0.178, 0.18, 0.183, 0.182, 0.186, 0.188, 0.19, 0.193, 0.196, 0.199, 0.205, 0.211, 0.219, 0.227, 0.238, 0.257, 0.278, 0.313, 0.38, 0.498, 0.803];
const NO_MEMORY = 0.163;

function figInformation(root: HTMLElement) {
  const W = 600, H = 250, x0 = 46, x1 = 580, y0 = 14, y1 = 206, max = 0.85;
  const x = (i: number) => x0 + (i / 50) * (x1 - x0);
  const y = (v: number) => y1 - (v / max) * (y1 - y0);
  const line = COUNTING.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const area = `${line}L${x(50)} ${y(NO_MEMORY)}L${x(0)} ${y(NO_MEMORY)}Z`;
  root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Expected growth per card along the deck, with and without counting">
    ${[0, 0.2, 0.4, 0.6, 0.8].map((v) => `<line class="${v ? 'grid' : 'zero'}" x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}"></line><text x="${x0 - 6}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(1)}</text>`).join('')}
    ${[1, 13, 26, 39, 51].map((n) => `<text x="${x(n - 1)}" y="${y1 + 16}" text-anchor="middle">${n}</text>`).join('')}
    <text x="${(x0 + x1) / 2}" y="${H - 4}" text-anchor="middle">bet number (cards turned)</text>
    <path class="area" d="${area}"></path>
    <line class="line flat" x1="${x(0)}" x2="${x(50)}" y1="${y(NO_MEMORY)}" y2="${y(NO_MEMORY)}"></line>
    <path class="line kelly" d="${line}"></path>
    <text class="lab" x="${x(30)}" y="${y(NO_MEMORY) + 16}">no memory: 0.163 on every card</text>
    <text class="lab" x="${x(47.2)}" y="${y(0.47)}" text-anchor="end">counting</text>
    <text class="lab" x="${x(42)}" y="${y(0.27)}" text-anchor="end">the gap is information</text>
  </svg>
  <div class="fig-keys"><span><i class="key kelly"></i>Kelly, counting the cards</span><span><i class="key flat"></i>Kelly, no memory</span></div>
  <p class="fig-caption">Expected log-growth of the best bet, card by card, at the default odds. The two players start equal; the gap opens as the deck thins, and most of it is earned on the last ten cards, when the remaining deck is nearly known.</p>`;
}

// --------------------------------------------------------------------------- 7. skill and luck

function figLuck(root: HTMLElement) {
  let p = 0.55;
  const N = 1000;
  root.innerHTML = `<div class="fig-controls" data-controls></div><div data-chart></div><div class="fig-keys" data-keys></div><p class="fig-caption" data-caption></p>`;
  root.querySelector('[data-controls]')!.append(slider('Share of bets won, at even odds', 0.51, 0.65, 0.005, p, (v) => pct(v, 1), (v) => { p = v; draw(); }));
  const draw = () => {
    const e = 2 * p - 1, sigma = 2 * Math.sqrt(p * (1 - p)), need = (2 * sigma / e) ** 2;
    const W = 600, H = 250, x0 = 46, x1 = 580, y0 = 14, y1 = 206;
    const top = e * N + 2 * sigma * Math.sqrt(N), bottom = -2 * sigma * Math.sqrt(N) * 0.55;
    const x = (n: number) => x0 + (n / N) * (x1 - x0);
    const y = (v: number) => y0 + ((top - v) / (top - bottom)) * (y1 - y0);
    const pts = Array.from({ length: 101 }, (_, i) => (i * N) / 100);
    const upper = pts.map((n, i) => `${i ? 'L' : 'M'}${x(n).toFixed(1)} ${y(e * n + 2 * sigma * Math.sqrt(n)).toFixed(1)}`).join('');
    const lower = pts.slice().reverse().map((n) => `L${x(n).toFixed(1)} ${y(e * n - 2 * sigma * Math.sqrt(n)).toFixed(1)}`).join('');
    const mark = need <= N ? `<line class="drop kelly" x1="${x(need)}" x2="${x(need)}" y1="${y0}" y2="${y1}"></line><circle class="kelly" cx="${x(need)}" cy="${y(0)}" r="5"></circle><text class="lab" x="${x(need) + (need > N * 0.7 ? -8 : 8)}" y="${y0 + 12}" text-anchor="${need > N * 0.7 ? 'end' : 'start'}">${Math.round(need)} bets</text>` : '';
    root.querySelector('[data-chart]')!.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Expected profit and the range of luck against the number of bets">
      <line class="zero" x1="${x0}" x2="${x1}" y1="${y(0)}" y2="${y(0)}"></line>
      <text x="${x0 - 6}" y="${y(0) + 4}" text-anchor="end">0</text>
      <text x="${x0 - 6}" y="${y(e * N) + 4}" text-anchor="end">+${Math.round(e * N)}</text>
      ${[0, 250, 500, 750, 1000].map((n) => `<text x="${x(n)}" y="${y1 + 16}" text-anchor="middle">${n}</text>`).join('')}
      <text x="${(x0 + x1) / 2}" y="${H - 4}" text-anchor="middle">number of bets, stake 1</text>
      <path class="area you" d="${upper}${lower}Z"></path>
      <line class="line you" x1="${x(0)}" x2="${x(N)}" y1="${y(0)}" y2="${y(e * N)}"></line>
      ${mark}
    </svg>`;
    root.querySelector('[data-keys]')!.innerHTML = `<span><i class="key you"></i>Line: the skill term, ${e.toFixed(2)} per bet. Band: where luck puts the profit 19 times out of 20.</span>`;
    root.querySelector('[data-caption]')!.textContent = need <= N
      ? `Until the band leaves zero, a result this good could still be luck. A bettor who wins ${pct(p, 1)} of even-odds bets needs about ${Math.round(need)} of them before a loss becomes unlikely. Slide towards 51% to see how long a small advantage takes to show.`
      : `A bettor who wins ${pct(p, 1)} of even-odds bets needs about ${Math.round(need).toLocaleString('en')} of them, more than this chart shows, before his profit can be told apart from luck.`;
  };
  draw();
}

// --------------------------------------------------------------------------- mount

const FIGURES: Record<string, (root: HTMLElement) => void> = {
  hand: figHand,
  breakeven: figBreakeven,
  kelly: figKelly,
  myopic: figMyopic,
  information: figInformation,
  luck: figLuck,
};

export function mountFigures(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-fig]').forEach((el) => FIGURES[el.dataset.fig ?? '']?.(el));
}
