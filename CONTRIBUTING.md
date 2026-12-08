# Maintaining QuantCodex

How the site is built and how content is added. For what the site offers, see [README.md](README.md).

## Adding content

You only add files and push. The GitHub Actions workflow renders them and redeploys the site.

### A notebook

Add a Jupyter notebook to `notebooks/`, write it and run it. How to structure it and how to write its formulas: [notebooks/README.md](notebooks/README.md).

- **Run it before committing.** The site shows the outputs saved in the file; it never executes code.
- The first `# Title` becomes the page title; every `## Heading` becomes an entry of the contents sidebar.
- The file name becomes the page address, with underscores turned into hyphens (`notebooks/kelly_criterion.ipynb` → `/notebooks/kelly-criterion/`).
- Domain (used by the filter) and one-line summary go in the notebook metadata (Jupyter: *Edit → Notebook metadata*):
  ```json
  "quantcodex": { "domain": "pricing", "summary": "Characteristic-function pricing and least-squares fit to a smile" }
  ```
  Without a domain the notebook is filed under `general`; without a summary the first paragraph is used.
- A notebook still to write stays in `notebooks/local/`, a folder that git ignores, so that it is not published empty. Move it to `notebooks/` when it is ready.
- The packages needed to run the notebooks are in `requirements-notebooks.txt`. They are not needed to build the site.

### A game

Each game has a folder `games/<slug>/` with `game.json` (title, family, summary, order) and optional `rules.md` and `proof.md`. Its interactive code lives in `src/games/<slug>.ts` and is registered in `src/games/index.ts`.

## Running locally

Requires Python 3.10+ and Node 22+. Run the commands inside a Python virtual environment, so that `python` is the interpreter where the packages are installed.

```bash
pip install -r requirements.txt
npm install
npm run content   # notebooks and games -> src/data/*.json
npm run dev       # http://localhost:4321/quantcodex/
```

`npm run build` produces the static site in `dist/`.

## How it works

```
notebooks/*.ipynb ─┬─ scripts/build_content.py ─→ src/data/*.json ─→ Astro pages ─→ dist/ ─→ GitHub Pages
games/<slug>/ ─────┘    (Markdown, LaTeX → MathML,                    (src/pages)
                         code highlighting, images)
```

- `scripts/build_content.py` — renders Markdown + LaTeX (MathML, no client-side math library), highlights code, extracts notebook images to `public/nb-assets/`, and dates each file from its last commit. It then runs any `scripts/local_*.py`: these files are git-ignored and build content kept on one machine only.
- `src/pages/` — home, then a list and a page template for notebooks and games.
- `src/games/` — the interactive code of each game.
- `src/scripts/table.ts` — client-side search, filters, sorting and pagination for the lists.
- `src/lib/site.ts` — name, author and social links.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes the site. One-time setup: in the repository **Settings → Pages**, set **Source** to **GitHub Actions**.
