// Typed access to the JSON produced by scripts/build_content.py
import notebooksData from '../data/notebooks.json';
import gamesData from '../data/games.json';

export interface NotebookSection {
  id: string;
  title: string;
  html: string;
}

export interface Notebook {
  slug: string;
  path: string;
  title: string;
  summary: string;
  domain: string;
  cells: number;
  updated: string;
  sections: NotebookSection[];
}

export interface Game {
  slug: string;
  order: number;
  title: string;
  family: string;
  summary: string;
  concepts: string[];
  status: string;
  rules: string;
  proof: string;
}

export const games = gamesData as Game[];

// Numbered by order of addition (oldest = 1), listed newest first.
export const notebooks = (notebooksData as Notebook[]).map((nb, i, all) => ({ ...nb, num: all.length - i }));
