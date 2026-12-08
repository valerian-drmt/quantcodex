# How to write a notebook

A notebook is not an encyclopedia entry. A future alpha researcher does not need to recite a formula; they need to know when to use a tool and, above all, when not to trust it. Each notebook is therefore built around **a decision to make**, not around a concept.

For the file format (title, sections, metadata), see [CONTRIBUTING.md](../CONTRIBUTING.md).

## A notebook for a researcher, and a reminder

A topic such as an option pricing formula can easily turn into a course chapter: assumptions, derivation, formula, end. That is not what a researcher needs, yet the reminder must be there for the day it is looked up again. Three rules keep both:

- **The reminder is a reference section, at the top.** The first `##` section is `Reference`: the assumptions, the formulas and a table of symbols, readable in a minute, with no reasoning. Every symbol that appears in a formula of the card has its row in the table. It is what the reader comes back for.
- **Long proofs are folded.** A proof longer than a few lines goes in a folded block: the reader opens it to follow the argument, and the page reads without it. Inside, use the layout of the game proofs: the question in words, the claim, the theorems used, then numbered steps.
- **Section 1 asks a trading question, never "what is X?".** Not "what is the price of an option?" but "what am I betting on when I buy an option and hedge it?". The body of the notebook is about use: what the tool lets a researcher do, where its errors are, and what those errors say about the market.

A model that everyone knows to be wrong is still worth a notebook when it is used as a measuring tool. Say so, and treat each failure of the model as a place to look for a signal, not as a warning.

A folded block and the reference card are written in a Markdown cell as follows; `markdown="1"` keeps Markdown and formulas working inside:

```markdown
<div class="ref-card" markdown="1">

**Formula.** ...

</div>

<details markdown="1">
<summary>Proof</summary>

#### The question
...
#### Claim
...
#### Theorems used
- *Name.* If ..., then ...
#### Proof
**1.** Step in a few words:

$$...$$

</details>
```

## Three principles

- **The need before the tool.** Start from a problem where the naive approach fails. The formula then arrives as a solution, not as a definition to learn.
- **Break the tool on purpose.** This is the most useful part for a researcher. In practice the edge is estimated, not known; returns have fat tails; the market changes. Each notebook shows what happens to the tool in these cases.
- **Always put a number on the uncertainty.** The reflex of the job: "how much data is needed to believe this?" The question comes back in every notebook.

## Structure

Every notebook starts with a `## Reference` section (see above), followed by the same four sections, as `##` headings:

1. **The decision.** The concrete choice the researcher has to make, asked as a trading question, and where it sits in the pipeline (signal, validation, position sizing, execution).
2. **Building the tool.** Solve the problem step by step: intuition, then formula, then a calculation by hand. Long proofs are folded.
3. **Testing it in a known world.** A simulation where the truth is known: does the tool recover it, and after how many observations?
4. **Breaking it.** Violate the assumptions one by one, then move to real data.
5. **The algorithm.** For a notebook that explains a model: the whole computation again, one operation per step, with its code and its output. See below.

The limits are not a paragraph at the end of the page: section 4 takes about a third of the notebook.

A notebook is not a course with exercises: it does not put questions to the reader or ask for an answer before reading on. A surprising result is stated and then shown.

**The running example.** One example carries the whole notebook: three bets, one option on one currency pair. It is introduced once, with its numbers, in section 1 or at the place where it is first computed, and every later section reuses it. Do not send the reader back to an earlier section to find what "the call" or "bet A" is.

**Results in the open, proof below.** When a section needs a derived formula, the text gives the formula, what it means and a number computed with it; the derivation sits in a folded block right after.

**Model to follow.** `expected_value_of_a_bet_edge.ipynb` applies every rule of this guide: copy its layout for a new notebook.

The introduction, under the title, is two or three sentences and nothing else.

## The algorithm section

Every notebook that explains a model ends with a fifth section, `## 5. The algorithm`. It replays the whole computation on the running example, from the raw data to the final number, so that the reader sees what happens in order, as a program does it.

- **One operation per step.** Each step is a `###` heading: get the data, compute the returns, square them, and so on up to the result. The last step puts all of them in one function and checks that it gives the same number.
- **A diagram first.** The section opens with a row of boxes, one per step.
- **One block per step, in three parts.** Under the heading there is a single block: the text, then the code (`In`), then its raw output (`Out`). Nothing is written after the block: the reading of the result goes in the text part.
- **The text part** gives the input and the output of the step in one line (`**In:** ... **Out:** ...`), the formula, and one or two sentences.
- **The code part** holds the operation only, a few lines. Helpers that only format a table are defined in the cell of the diagram, whose code stays hidden. Variables carry the names used in the text.
- **The output part** is a table. While the steps work on rows of data, the same table gains one column per step; once they work on single numbers, a table of numbers gains one row per step.
- **Self-contained.** The first step loads its own data, so the section can be read alone.

How to get this layout: give each code cell of the section the tag `show-code` (cell metadata, `"tags": ["show-code"]`), and put the text of the step in the markdown cell just above it, under the `###` heading. The site then keeps the code of that cell visible, shows its output as in a notebook, and moves the text under the heading into the block. Do not use the tag outside this section.

## Show it, then write it

A problem can be written or drawn. Solving a brain teaser takes two steps: reading the statement, then turning it into a model, with its objects, its quantities and the links between them. The second step is the one that matters. A diagram gives the model directly, so the reader spends less time reading and gets to the model sooner.

- **Draw the problem before describing it.** When a section introduces a setting, a mechanism or a chain of steps, a diagram comes first: the timeline of a trade, the tree of the outcomes of a bet, the flow from the data to a decision, the payoff of a position, the terms that add up to a result. The text then comments on the picture instead of replacing it.
- **Prefer a picture to a paragraph each time one can carry the idea.** A list of steps becomes a flow of boxes and arrows. A comparison becomes a table or two panels side by side. A formula with several terms becomes a bar for each term. A definition becomes a curve with the quantity marked on it.
- **A diagram is a model, not an illustration.** It names the objects with the symbols of the text and carries the numbers of the running example, so that the calculation by hand can be read on it.
- **The text stays, and stays short.** One sentence above a diagram says what it shows; a few sentences below say what to read in it. Definitions, derivations and proofs remain written: a picture does not prove.
- **One idea per diagram.** A diagram that needs a long legend to be read is two diagrams.

Schemas are drawn in the notebook with Matplotlib (boxes, arrows, annotated curves), so that they are saved with the outputs like any other chart.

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
- **Code is hidden by default.** A reader sees the text, the tables and the charts; the code appears only on request, except in the algorithm section, where it is always shown. The text must therefore stand on its own, and a chart needs a title, axis labels and a legend that do not rely on the code above it.

After each change, rebuild the content and read the page in the browser, not only in Jupyter.

## Interactive charts

A chart can carry a slider or play as an animation, both on the site and in the notebook opened in Jupyter or in an IDE. It is drawn with Plotly, which stores the whole figure in the notebook; the site redraws it in the browser.

- Use it when moving one variable, or watching a result build up over time, is the point of the chart. A chart that only shows a result stays a plain Matplotlib image.
- The site never runs Python, so every position of a slider and every step of an animation is computed in the notebook and stored as a frame. Keep the number of frames small (10 to 70) and the curves light.
- One variable per slider. Fix the axis ranges, so that the picture does not jump from one frame to the next.
- Do not tell the reader to press the button or move the slider: the controls are visible. The sentence above the chart says what the chart shows.
- The site loads the basic Plotly bundle: lines, markers and bars. Other chart types need the full bundle.

## Across notebooks

- **One thread.** The same playground everywhere: the card game for the known world, then a single real data series reused from one notebook to the next. The reader does not rediscover a new context each time.
- **A path, not a list.** A notebook only uses tools from earlier notebooks, and its last paragraph names the notebooks that follow from it.

## Thin topics

A topic that cannot be broken, because no assumption of it fails in practice, does not have enough material for a notebook of its own: merge it with a neighbouring topic.

Two topics also belong in one notebook when:

- they share the same formula under two names (the expected value of a bet and the expectancy of a strategy);
- one is a variant or an extension of the other (a model and its refinements, a test and the test with the opposite null hypothesis);
- one is a method and the other only applies it to a new dataset: the method gets the notebook, the application becomes an example in section 4.

When a topic is merged in, the notebook must actually cover it: a short paragraph that states the link and names the term is enough, but the term has to appear.

## Checklist before publishing

- The `Reference` section comes first and can be read alone; the four sections follow, in order.
- A notebook that explains a model ends with `## 5. The algorithm`: one block per step with its text, its code and its output, no text after a block, and the last step gives the same number as the rest of the notebook.
- Section 1 asks a trading question, and long proofs are folded.
- No section asks the reader to answer a question, and there is no "Needs / Unlocks" line.
- The running example is introduced once, with its numbers, and reused everywhere.
- Every claim in the text is backed by an output of the notebook.
- Each setting, mechanism or chain of steps is shown by a diagram before it is described, and no paragraph does the work a picture could do.
- Every formula is a labelled definition or is derived on the page, and every symbol is defined where it first appears.
- Events, random variables, numbers and estimates each keep their own notation from the first section to the last.
- Section 4 includes real data.
- The notebook has been run from top to bottom: the site shows the saved outputs and never executes code.
- The page has been read in the browser with the code hidden: no raw LaTeX, no mismatched parentheses, no formula cut on the right.
- The domain in the metadata is no longer `to do`.
- The notebook is moved from `notebooks/local/` to `notebooks/`: notebooks still to write stay in that folder, which git ignores, so that they are not committed.
