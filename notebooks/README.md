# How to write a notebook

A notebook is not an encyclopedia entry. A future alpha researcher does not need to recite a formula; they need to know when to use a tool and, above all, when not to trust it. Each notebook is therefore built around **a decision to make**, not around a concept.

For the file format (title, sections, metadata), see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Four principles

- **The need before the tool.** Start from a problem where the naive approach fails. The formula then arrives as a solution, not as a definition to learn.
- **Guess before seeing.** Before each result, the reader commits to an answer ("which stake grows the bankroll fastest: 10%, 30% or 60%?"). People remember what surprised them.
- **Break the tool on purpose.** This is the most useful part for a researcher. In practice the edge is estimated, not known; returns have fat tails; the market changes. Each notebook shows what happens to the tool in these cases.
- **Always put a number on the uncertainty.** The reflex of the job: "how much data is needed to believe this?" The question comes back in every notebook.

## Structure

Every notebook has the same five sections, as `##` headings:

1. **The decision.** The concrete choice the researcher has to make, and where it sits in the pipeline (signal, validation, position sizing, execution).
2. **Your guess.** A small problem put to the reader, who commits to an answer before reading on.
3. **Building the tool.** Solve the problem step by step: intuition, then formula, then a calculation by hand.
4. **Testing it in a known world.** A simulation where the truth is known: does the tool recover it, and after how many observations?
5. **Breaking it.** Violate the assumptions one by one, then move to real data.

The limits are not a paragraph at the end of the page: section 5 takes about a third of the notebook.

The introduction, under the title, is two or three sentences, followed by one line stating what the notebook assumes and what it unlocks:

```markdown
**Needs:** nothing. **Unlocks:** Law of large numbers, Kelly criterion.
```

## Mathematics

The text must be as rigorous as a textbook. A reader who checks every line should never have to guess where a formula comes from or what a letter means.

**No formula from nowhere.** Each formula is either a definition, labelled as such, or the result of a derivation shown on the page. A derivation names the rule used at each step (definition of the expected value, variance of a sum of independent variables, central limit theorem) and ends with a numerical example taken from the notebook.

**Every symbol is defined before it is used**, in a sentence, at the place where it first appears. This includes the names traders use: write `EV := E[X]` once, then use either form. A symbol that is no longer defined after an edit must go.

**Events, random variables and numbers are three different things.** Keep one kind of letter for each:

| Object | Notation | Example |
|---|---|---|
| Event | capital letter, inside a probability | $W$ "the bet is won", $\mathbb{P}(W) = p$ |
| Random variable | capital letter, inside an expectation | $X$, the gain of the bet, $\mathbb{E}[X]$ |
| Number (amount, parameter) | lowercase letter | $w > 0$ won, $\ell > 0$ lost, win rate $p$ |
| Estimate from a sample | hat or bar | $\hat p$, $\hat w$, $\bar X_n$ |

A probability takes an event, never an amount and never a sign: write $\mathbb{P}(L)$, not $\mathbb{P}(X = -L)$ with $L$ an amount. The sign belongs to the value of the random variable ($X = -\ell$ on the event $L$), and it is what produces the minus in $\mathbb{E}[X] = w\,\mathbb{P}(W) - \ell\,\mathbb{P}(L)$.

**True value and estimate are never confused.** On real data the true quantities are unknown: say so, and write the estimates with a hat. The estimate comes with its standard error.

**Text first, in few words.** A sentence states the question or names the step; the formula does the work. Do not write in words what a formula says better, and do not leave a formula without the sentence that says what it is for.

**Same notation everywhere.** A notebook reuses the notation of the notebooks it builds on. When a topic has several names (expected value, edge, expectancy), give them all once and keep one.

## Formulas on the site

The site converts LaTeX itself and supports less than a Jupyter viewer. A formula that looks right in Jupyter can be wrong on the page.

- **Parentheses:** write plain `( )`. Sized parentheses (`\bigl(`, `\Bigr)`, `\left(`) come out with two different heights. Sized square brackets (`\bigl[ … \bigr]`) are fine, and are the way to enclose a tall expression such as a sum.
- **Braces:** `\Bigl\{ … \Bigr\}` is printed literally; use parentheses or brackets.
- **Equivalence:** `\iff` has no spacing; write `\;\Longleftrightarrow\;`.
- **Long formulas:** a display formula wider than the text column is cut on the right. Split it into two formulas rather than chaining three results with `\qquad`.
- **Delimiters:** every `$$` must be closed. One missing `$$` prints the rest of the cell as raw LaTeX.
- **Code is hidden by default.** A reader sees the text, the tables and the charts; the code appears only on request. The text must therefore stand on its own, and a chart needs a title, axis labels and a legend that do not rely on the code above it.

After each change, rebuild the content and read the page in the browser, not only in Jupyter.

## Across notebooks

- **One thread.** The same playground everywhere: the card game for the known world, then a single real data series reused from one notebook to the next. The reader does not rediscover a new context each time.
- **A path, not a list.** Each notebook states what it assumes and what it unlocks.

## Thin topics

A topic that allows neither a guess nor a break does not have enough material for a notebook of its own: merge it with a neighbouring topic.

Two topics also belong in one notebook when:

- they share the same formula under two names (the expected value of a bet and the expectancy of a strategy);
- one is a variant or an extension of the other (a model and its refinements, a test and the test with the opposite null hypothesis);
- one is a method and the other only applies it to a new dataset: the method gets the notebook, the application becomes an example in section 5.

When a topic is merged in, the notebook must actually cover it: a short paragraph that states the link and names the term is enough, but the term has to appear.

## Checklist before publishing

- The five sections are there, in order.
- Section 2 asks a question the reader can answer wrongly.
- Every claim in the text is backed by an output of the notebook.
- Every formula is a labelled definition or is derived on the page, and every symbol is defined where it first appears.
- Events, random variables, numbers and estimates each keep their own notation from the first section to the last.
- Section 5 includes real data.
- The notebook has been run from top to bottom: the site shows the saved outputs and never executes code.
- The page has been read in the browser with the code hidden: no raw LaTeX, no mismatched parentheses, no formula cut on the right.
- The domain in the metadata is no longer `to do`.
- The notebook's line is removed from `.gitignore`: notebooks still to write are listed there so that they are not committed.
