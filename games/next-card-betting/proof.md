### 1. The model

One card is face up. You bet on how the next one compares with it.

<div class="fig" data-fig="hand"></div>

Only ranks matter, from $1$ (Ace) to $13$ (King). Three numbers describe any moment of the game: how many remaining cards are **below** the current one ($N_L$), **equal** to it ($N_E$) and **above** it ($N_H$), out of $N$ cards still to come. Each of the three bets wins on one of those groups.

| Bet | Wins when the next card is | Pays by default |
|---|---|---|
| High | above the current one | $1 : 1$ |
| Equal | of the same rank | $12 : 1$ |
| Low | below the current one | $1 : 1$ |

A bet that **pays $b : 1$** returns $b$ times the stake when it wins and loses the stake otherwise. You may take one bet per card, or none.

### 2. The signal: what the cards seen tell you

**How likely is each bet to win?** Exactly as likely as its share of the remaining deck:

$$p_s = \frac{N_s}{N}, \qquad p_L + p_E + p_H = 1 .$$

With a 9 face up on a fresh deck, Low wins on $32$ cards out of $51$: $62.7\%$. Once four 2s and three 3s have gone, the same 9 has only $25$ cards below it out of $44$: $56.8\%$. Counting is nothing more than keeping $N_L$, $N_E$, $N_H$ up to date.

<details markdown="1">
<summary>Proof</summary>

#### The question

Some cards have been turned. Is every remaining card still equally likely to come next, whatever was seen before?

#### Claim

Call $B$ the event "the cards turned so far are the ones observed" and $A_c$ the event "the next card is $c$". For each of the $N$ remaining cards $c$:

$$\mathbb{P}(A_c \mid B) = \frac{1}{N}, \qquad\text{hence}\qquad p_s = \frac{N_s}{N} .$$

#### Theorems used

- *Equally likely outcomes* If all outcomes of $\Omega$ have the same probability, then $\mathbb{P}(A) = \dfrac{|A|}{|\Omega|}$.
- *Conditional probability* If $B$ is known to have happened, then $\mathbb{P}(A \mid B) = \dfrac{\mathbb{P}(A \cap B)}{\mathbb{P}(B)}$.
- *Additivity* If $A_1$ and $A_2$ cannot happen together, then $\mathbb{P}(A_1 \cup A_2) = \mathbb{P}(A_1) + \mathbb{P}(A_2)$.

#### Proof

**1.** Fair shuffle: $|\Omega| = 52!$, all orders equally likely.

**2.** Count the orders:

$$|B| = N!, \qquad |A_c \cap B| = (N - 1)! .$$

**3.** Divide:

$$\mathbb{P}(A_c \mid B) = \frac{(N - 1)! \,/\, 52!}{N! \,/\, 52!} = \frac{1}{N} .$$

**4.** Add over the $N_s$ cards that make bet $s$ win:

$$p_s = \sum_{c \,\in\, s} \mathbb{P}(A_c \mid B) = \frac{N_s}{N} . \qquad \blacksquare$$

</details>

This is the entire forecasting model of the game, and it is never wrong. What is left is the part of the problem that remains once a good signal exists: deciding what it is worth, and how much to put on it.

### 3. Expected value: when is a bet worth taking?

Stake $1$ on a bet won with probability $p$ at odds $b : 1$. You gain $b$ with probability $p$ and lose $1$ with probability $1 - p$, so the **expected value** of the bet, per unit staked, is

$$\mathrm{EV} = p \times b \;-\; (1 - p) \times 1 = p\,b - (1 - p) .$$

A bet is worth taking when its $\mathrm{EV}$ is positive. Traders call a positive expected value an *edge*.

**The break-even probability.** How often must a bet win for its expected value to be exactly zero? Solve $\mathrm{EV} = 0$:

$$p\,b = 1 - p \quad\Longrightarrow\quad p\,(1 + b) = 1 \quad\Longrightarrow\quad \pi = \frac{1}{1 + b} .$$

Below $\pi$ the bet loses money on average, above it the bet makes money. The better the bet pays, the less often it needs to win:

| Odds | Break-even probability $\pi$ | Meaning |
|---|---|---|
| $1 : 1$ (High, Low) | $\frac{1}{2} = 50\%$ | must win more than one time in two |
| $2 : 1$ | $\frac{1}{3} \approx 33.3\%$ | more than one time in three |
| $12 : 1$ (Equal) | $\frac{1}{13} \approx 7.7\%$ | more than one time in thirteen |

Read the other way, the formula turns any odds into a probability: odds of $b : 1$ are *fair* for an event that happens with probability $\frac{1}{1 + b}$. That is why $\pi$ is also called the probability **implied by the odds**.

<div class="fig" data-fig="breakeven"></div>

On a fresh deck Equal wins $5.9\%$ of the time, below its break-even: a losing bet for anyone who does not count. It turns profitable only when the deck is known to be rich in the current rank. Three cards of that rank among $20$ remaining give $p = 15\%$ and an expected value of $+95\%$ of the stake.

A positive expected value is therefore a disagreement between what you know, $p$, and what the price says, $\pi$.

### 4. The size: how much to stake?

A positive expected value says *which* bet to take. It does not say *how much* to put on it, and this is where most of the money is made or lost.

Staking everything on every good bet maximises the average bankroll and guarantees ruin: one loss ends the game. Staking almost nothing is safe and earns almost nothing. The right quantity to maximise is the **growth rate**, the average of the logarithm of the bankroll, because wealth compounds by multiplication. Staking a fraction $f$ of the bankroll gives a growth per bet of

$$g(f) = p\,\ln(1 + b f) + (1 - p)\,\ln(1 - f) .$$

<div class="fig" data-fig="kelly"></div>

**The Kelly stake.** The curve has a single summit, at

$$f^* = \frac{p\,b - (1 - p)}{b} = \frac{\mathrm{EV}}{b} ,$$

the expected value divided by the odds. When the expected value is zero or negative, the best stake is zero.

<details markdown="1">
<summary>Proof</summary>

#### The question

A stake is a fraction $f$ of the bankroll, between $0$ and $1$. Staking nothing earns nothing, and staking everything ends in ruin at the first loss. Somewhere in between, does the growth $g(f)$ reach a maximum, and if so, at which stake?

#### Claim

With $q = 1 - p$, the function $g(f) = p\,\ln(1 + b f) + q\,\ln(1 - f)$ has exactly one maximum on $[0, 1)$, at

$$f^* = \max\!\left(\frac{p\,b - q}{b},\; 0\right) .$$

#### Theorems used

- *Derivative of a logarithm* If $u > 0$ is differentiable, then $(\ln\,u)' = \dfrac{u'}{u}$.
- *Fermat's theorem* If $g$ is differentiable and reaches a maximum at a point $f_0$ strictly inside an interval, then $g'(f_0) = 0$.
- *Concavity* If $g'' < 0$ on an interval, then $g$ is strictly concave there.
- *Maximum of a concave function* If $g$ is strictly concave and $g'(f_0) = 0$, then $g(f_0) > g(f)$ for every $f \ne f_0$.

#### Proof

**1.** Ends of the range:

$$g(0) = 0, \qquad \lim_{f \to 1^-} g(f) = -\infty .$$

**2.** Slope:

$$g'(f) = \frac{p\,b}{1 + b f} - \frac{q}{1 - f} .$$

**3.** Shape:

$$g''(f) = -\frac{p\,b^2}{(1 + b f)^2} - \frac{q}{(1 - f)^2} < 0 .$$

**4.** Zero of the slope, using $p + q = 1$:

$$g'(f) = 0 \;\Longleftrightarrow\; p\,b\,(1 - f) = q\,(1 + b f) \;\Longleftrightarrow\; f = \frac{p\,b - q}{b\,(p + q)} = \frac{p\,b - q}{b} = \frac{\mathrm{EV}}{b} .$$

**5.** Allowed range:

$$\frac{p\,b - q}{b} = p - \frac{q}{b} < 1, \qquad \frac{p\,b - q}{b} > 0 \;\Longleftrightarrow\; \mathrm{EV} > 0 .$$

**6.** Two cases:

$$\mathrm{EV} > 0: \quad f^* \in (0, 1),\;\; g'(f^*) = 0,\;\; g'' < 0 \;\Longrightarrow\; g(f^*) = \max_{[0,1)} g .$$

$$\mathrm{EV} \le 0: \quad g'(0) = \mathrm{EV} \le 0,\;\; g'' < 0 \;\Longrightarrow\; g'(f) < 0 \;\; \forall f > 0 \;\Longrightarrow\; g(0) = \max_{[0,1)} g . \qquad \blacksquare$$

</details>

**Betting too much is worse than betting too little.** Near zero the curve is a parabola that peaks at $f^*$ and returns to zero at about $2 f^*$. Twice the Kelly stake earns nothing in the long run; more than that loses money *with a winning bet*. Half the Kelly stake still keeps about three quarters of the growth. Win $60\%$ of even-odds bets: Kelly stakes $20\%$ and grows $2.0\%$ per bet, half Kelly grows $1.5\%$, double Kelly shrinks by $0.25\%$.

**Which of the three bets?** Only one may be taken, so the best is the one that grows the bankroll fastest at its own Kelly stake. That is usually, but not always, the one with the largest expected value: a long shot with a big expected value can grow the bankroll more slowly than a near-certain bet with a small one.

### 5. Why one card at a time is enough

Should you hold back now because the end of the deck will be richer in opportunities? It sounds prudent. It is wrong.

<div class="fig" data-fig="myopic"></div>

**Theorem.** To maximise the expected logarithm of the final bankroll, take on every card the bet with the highest growth, at its Kelly stake, and ignore the future. The total growth is then the sum of the best growth available on each card:

$$\mathbb{E}\!\left[\ln \frac{B_{\text{end}}}{B_{\text{start}}}\right] = \sum_{\text{cards}} \mathbb{E}\bigl[G\bigr], \qquad G = \max_s \; g_s\bigl(f_s^*\bigr) .$$

<details markdown="1">
<summary>Proof</summary>

#### The question

Decisions are taken card after card, and only the final bankroll counts. Could a bet that looks worse now pay off later, for example by keeping money aside for a richer end of deck?

#### Notation

$V(x, B)$ is the best expected $\ln$ of the final bankroll starting from deck $x$ with bankroll $B$. A bet $(s, f)$ gives a return $R \in \{b_s f,\; -f\}$ and leaves a new deck $x'$.

#### Claim

The bankroll and the deck separate:

$$V(x, B) = \ln B + C(x), \qquad C(x) = G(x) + \mathbb{E}\bigl[C(x')\bigr], \qquad G(x) = \max_{s,\,f}\; g_s(f) .$$

#### Theorems used

- *Bellman's principle of optimality* If the decisions after the next card are optimal, then the best decision now is the one that maximises the expected value of what follows: $V(x, B) = \max\limits_{s,\,f}\; \mathbb{E}\bigl[V\bigl(x',\, B\,(1 + R)\bigr)\bigr]$.
- *Backward induction* If a property holds with no card left, and holds with $n + 1$ cards left whenever it holds with $n$, then it holds for every deck.
- *Logarithm of a product* If $x, y > 0$, then $\ln(x\,y) = \ln x + \ln y$.
- *Linearity of expectation* For any $X$ and $Y$, $\mathbb{E}[X + Y] = \mathbb{E}[X] + \mathbb{E}[Y]$.

#### Proof

**1.** No card left:

$$V(x, B) = \ln B \;\Longrightarrow\; C(x) = 0 .$$

**2.** Induction step, Bellman then the hypothesis on $x'$:

$$V(x, B) = \max_{s,\,f}\; \mathbb{E}\bigl[\ln\bigl(B\,(1 + R)\bigr) + C(x')\bigr] .$$

**3.** Product and linearity:

$$V(x, B) = \ln B + \max_{s,\,f}\; \Bigl( \mathbb{E}\bigl[\ln(1 + R)\bigr] + \mathbb{E}\bigl[C(x')\bigr] \Bigr) .$$

**4.** The next card is turned whatever is bet, so the law of $x'$ does not depend on $(s, f)$:

$$V(x, B) = \ln B + \underbrace{\max_{s,\,f}\; g_s(f)}_{G(x)} + \mathbb{E}\bigl[C(x')\bigr] .$$

**5.** Unroll from the first card:

$$\mathbb{E}\!\left[\ln \frac{B_{\text{end}}}{B_{\text{start}}}\right] = C(x_{\text{start}}) = \sum_{\text{cards}} \mathbb{E}\bigl[G\bigr] . \qquad \blacksquare$$

</details>

Two things make this true, and both are worth recognising elsewhere. The logarithm turns a product of returns into a sum. And **your bet does not change what you will learn next**. In a market where trading moves the price, or where a position decides what information you get, the second point fails and planning ahead starts to matter.

### 6. The value of information

How much is counting worth? There is an exact answer, and it is a quantity of information.

**The growth of a well-sized bet is the distance between what you know and what the price says:**

$$g(f^*) = p\,\ln\frac{p}{\pi} + q\,\ln\frac{q}{1 - \pi} = D\bigl(p \parallel \pi\bigr) ,$$

the Kullback–Leibler divergence between the true probability and the probability implied by the odds. No disagreement with the price, no growth.

<details markdown="1">
<summary>Proof</summary>

#### The question

The Kelly stake gives the best growth. How large is that growth, and what does it measure?

#### Claim

$g(f^*) = D(p \parallel \pi)$.

#### Theorems used

- *Definition of the divergence* For two probabilities $p$ and $\pi$ of the same event, $D(p \parallel \pi) = p\,\ln\dfrac{p}{\pi} + q\,\ln\dfrac{q}{1 - \pi}$.
- *Gibbs' inequality* For any $p$ and $\pi$, $D(p \parallel \pi) \ge 0$, and if $D(p \parallel \pi) = 0$ then $p = \pi$.
- *Break-even probability (section 3)* If the odds are $b : 1$, then $\pi = \dfrac{1}{1 + b}$ and $1 - \pi = \dfrac{b}{1 + b}$.

#### Proof

**1.** After a win:

$$1 + b f^* = 1 + p\,b - q = p\,(1 + b) = \frac{p}{\pi} .$$

**2.** After a loss:

$$1 - f^* = \frac{b - p\,b + q}{b} = \frac{q\,(1 + b)}{b} = \frac{q}{1 - \pi} .$$

**3.** Substitute:

$$g(f^*) = p\,\ln(1 + b f^*) + q\,\ln(1 - f^*) = p\,\ln\frac{p}{\pi} + q\,\ln\frac{q}{1 - \pi} = D(p \parallel \pi) \ge 0 . \qquad \blacksquare$$

</details>

**A wrong model costs exactly its distance to the truth.** A player who believes $\tilde p$ when the truth is $p$, and sizes the same bet with his own belief, grows at

$$D\bigl(p \parallel \pi\bigr) - D\bigl(p \parallel \tilde p\bigr) .$$

<details markdown="1">
<summary>Proof</summary>

#### The question

A player sizes his bet with a wrong probability $\tilde p$ while the cards follow the true probability $p$. How much growth does his mistake cost?

#### Claim

If he stakes $\tilde f = \dfrac{\tilde p\,b - \tilde q}{b}$, then his growth is $D(p \parallel \pi) - D(p \parallel \tilde p)$.

#### Theorems used

- *Previous proof* If the stake is the Kelly stake of a belief $\tilde p$, then $1 + b \tilde f = \dfrac{\tilde p}{\pi}$ and $1 - \tilde f = \dfrac{\tilde q}{1 - \pi}$.
- *Logarithm of a ratio* If $a, b, c > 0$, then $\ln\dfrac{a}{c} = \ln\dfrac{b}{c} - \ln\dfrac{b}{a}$.
- *Gibbs' inequality* For any $p$ and $\tilde p$, $D(p \parallel \tilde p) \ge 0$, and if $D(p \parallel \tilde p) = 0$ then $\tilde p = p$.

#### Proof

**1.** His growth, with the true probabilities:

$$g(\tilde f) = p\,\ln\frac{\tilde p}{\pi} + q\,\ln\frac{\tilde q}{1 - \pi} .$$

**2.** Split each logarithm:

$$g(\tilde f) = \underbrace{p\,\ln\frac{p}{\pi} + q\,\ln\frac{q}{1 - \pi}}_{D(p \,\parallel\, \pi)} \;-\; \underbrace{\Bigl(p\,\ln\frac{p}{\tilde p} + q\,\ln\frac{q}{\tilde q}\Bigr)}_{D(p \,\parallel\, \tilde p) \;\ge\; 0} . \qquad \blacksquare$$

</details>

Take $\tilde p$ to be the fresh-deck probability, the belief of a player with no memory. On every card where he and the counting player take the same bet, he gives up $D(p \parallel \tilde p)$: precisely what the cards seen say about the next one.

<div class="fig" data-fig="information"></div>

**The player with no memory earns the same on every card.** Any two consecutive cards of a shuffled deck behave like the first two, and his bet depends only on the card in front of him. His expected growth is therefore the fresh-deck value on all $51$ bets: $0.163$ per card at the default odds (High below a 7, Low above, nothing on a 7).

**Against a market that prices the current card.** Fixed odds of $1 : 1$ are generous: betting High on a 2 wins $86\%$ of the time, memory or not. To isolate what counting is worth, let the odds be *fair for a fresh deck*, $b_s = (1 - \tilde p_s)/\tilde p_s$. The price now contains everything the current card says. The player with no memory sees no bet with a positive expected value and never bets; everything the counting player earns is information. Section 9 measures it.

### 7. Skill and luck

You finish a deck at $+190$. How much of that did you earn?

Every bet has an expected value known when it is placed: the stake times the EV per unit. Add those up and you get what your *decisions* were worth. The rest is what the cards happened to do.

$$\text{profit} = \underbrace{\sum \text{stake} \times \mathrm{EV}}_{\text{skill}} \;+\; \underbrace{\text{everything else}}_{\text{luck}}, \qquad \mathbb{E}[\text{luck}] = 0 .$$

<details markdown="1">
<summary>Proof, and the size of the luck term</summary>

#### The question

The profit of a deck is split into a skill term and a luck term. Is the luck term really pure chance, with mean zero whatever the player does, and how large can it be?

#### Notation

$\mathcal{F}_{t-1}$ is everything known before card $t$. The stake $S_t$ is chosen before the card, so it is known given $\mathcal{F}_{t-1}$. The bankroll changes by $\Delta_t \in \{b_t S_t,\; -S_t\}$, and the luck on card $t$ is $L_t = \Delta_t - S_t\,\mathrm{EV}_t$.

**Claim.**

$$\mathbb{E}\Bigl[\sum_t L_t\Bigr] = 0, \qquad \operatorname{Var}\Bigl(\sum_t L_t\Bigr) = \mathbb{E}\Bigl[\sum_t S_t^2\, p_t\, q_t\, (1 + b_t)^2\Bigr] .$$

#### Theorems used

- *Tower property* For any $X$, $\mathbb{E}[X] = \mathbb{E}\bigl[\mathbb{E}[X \mid \mathcal{F}_{t-1}]\bigr]$.
- *Martingale* If $\mathbb{E}[L_t \mid \mathcal{F}_{t-1}] = 0$ for every $t$, then the running sum of the $L_t$ is a martingale: a fair game.
- *Variance of a sum* If $\mathbb{E}[L_s L_t] = 0$ for all $s \ne t$, then $\operatorname{Var}\Bigl(\sum_t L_t\Bigr) = \sum_t \mathbb{E}\bigl[L_t^2\bigr]$.

#### Proof

**1.** One bet, given the past:

$$\mathbb{E}[\Delta_t \mid \mathcal{F}_{t-1}] = p_t\,b_t\,S_t - q_t\,S_t = S_t\,\mathrm{EV}_t \;\Longrightarrow\; \mathbb{E}[L_t \mid \mathcal{F}_{t-1}] = 0 .$$

**2.** Tower property:

$$\mathbb{E}[L_t] = \mathbb{E}\bigl[\mathbb{E}[L_t \mid \mathcal{F}_{t-1}]\bigr] = 0 \;\Longrightarrow\; \mathbb{E}\Bigl[\sum_t L_t\Bigr] = 0 .$$

**3.** Variance of one bet:

$$\mathbb{E}\bigl[L_t^2 \mid \mathcal{F}_{t-1}\bigr] = S_t^2\,\bigl(p_t\,b_t^2 + q_t - (p_t\,b_t - q_t)^2\bigr) = S_t^2\, p_t\, q_t\, (1 + b_t)^2 .$$

**4.** Uncorrelated terms, for $s < t$:

$$\mathbb{E}[L_s L_t] = \mathbb{E}\bigl[L_s\, \mathbb{E}[L_t \mid \mathcal{F}_{t-1}]\bigr] = 0 .$$

**5.** Add up:

$$\operatorname{Var}\Bigl(\sum_t L_t\Bigr) = \sum_t \mathbb{E}\bigl[L_t^2\bigr] = \mathbb{E}\Bigl[\sum_t S_t^2\, p_t\, q_t\, (1 + b_t)^2\Bigr] . \qquad \blacksquare$$

</details>

The skill term is positive for anyone who only takes bets with a positive expected value, whatever the cards then do. Judging a player on his profit mixes the two terms; judging him on the skill term does not.

**How long before skill shows?** Over $n$ similar bets the skill term grows like $n$ and luck only like $\sqrt{n}$, so skill always wins in the end. The question is when.

<div class="fig" data-fig="luck"></div>

With an expected value $\mathrm{EV}$ and a standard deviation $\sigma = (1 + b)\sqrt{p\,q}$ per unit staked, skill stands at $t = \frac{\mathrm{EV}}{\sigma}\sqrt{n}$ standard deviations of luck: the Sharpe ratio of one bet times $\sqrt{n}$. Reaching $t = 2$ takes $n = (2\sigma / \mathrm{EV})^2$ bets. This is why a short track record says little, and the same arithmetic decides whether a backtest means anything.

### 8. Risk and limits

**Kelly cannot go broke.** The Kelly fraction $f^* = p - q/b$ is below $p$, so it is below $1$ whenever the bet can lose, and equal to $1$ only when it cannot. The bankroll is multiplied by a positive number on every card.

**Why professionals stake less than Kelly.** A fraction $\lambda$ of the Kelly stake gives, when the expected value is small, about $2\lambda - \lambda^2$ of the growth with $\lambda$ times the swings: half Kelly keeps three quarters of the growth for half the volatility. And in real life $p$ is estimated, not known. An estimate that is too high leads to over-betting, which section 4 shows to be the expensive mistake. Staking a fraction of Kelly is insurance against one's own model.

**What this model leaves out.** Stakes in the game are whole units, so the stake played is the Kelly stake rounded down, while the Kelly player drawn on the page stakes exact fractions. Only one bet per card is allowed. And the odds are fixed by rule, not set by a counterparty who also counts.

### 9. Check by simulation

A proof you can test is better than a proof you have to trust. $40\,000$ decks were dealt and played by the same four players, with exact fractional stakes and a starting bankroll of $100$.

**Default odds** ($1 : 1$, $12 : 1$, $1 : 1$)

| Player | Log-growth per deck | Per card | Median final bankroll | Ends below $100$ |
|---|---|---|---|---|
| Kelly, counting | $10.53 \pm 0.02$ | $0.207$ | $4.1$ million | $0.05\%$ |
| Half Kelly, counting | $7.02 \pm 0.01$ | $0.138$ | $108\,000$ | $0\%$ |
| Kelly, no memory | $8.31 \pm 0.02$ | $0.163$ | $472\,000$ | $0.56\%$ |
| Flat stake of $10$, counting | – | – | $380$ | $0\%$ |

Each claim of the note can be read off the table.

- **Section 5.** The theorem says the growth of the Kelly player is the sum of the best growth on each card. Along the decks dealt that sum averages $10.54 \pm 0.01$; the growth realised is $10.53 \pm 0.02$.
- **Section 6.** The player with no memory grows by $0.163$ per card, the exact fresh-deck value. Counting adds $2.22$ per deck, which multiplies the median final bankroll by about $9$.
- **Section 7.** For the flat-stake player the skill term averages $+290.3$ and the profit $+290.4$: luck averages $0.1 \pm 0.5$, zero as predicted. His skill already stands at $3.1$ standard deviations of luck after one deck, because expected values at fixed odds are very large.
- **Section 8.** Half Kelly keeps $67\%$ of the growth, less than the $75\%$ of the rule above because these expected values are not small, and halves the swings of the log-bankroll (standard deviation $1.4$ against $2.9$).

**Odds that are fair for a fresh deck** (the market prices the current card)

| Player | Log-growth per deck | Median final bankroll | Ends below $100$ |
|---|---|---|---|
| Kelly, counting | $2.44 \pm 0.01$ | $1\,012$ | $5.9\%$ |
| Half Kelly, counting | $1.68 \pm 0.01$ | $463$ | $3.0\%$ |
| Kelly, no memory | $0$ | $100$ | – |

Against a market that already prices the current card, the player with no memory never bets, and the counting player still multiplies his bankroll by ten on a median deck. Those $2.44$ units of log-growth are the information carried by the cards seen, and nothing else. A flat-stake player's skill is now only $0.7$ standard deviations of luck per deck: it takes about nine decks to tell him from a lucky one.
