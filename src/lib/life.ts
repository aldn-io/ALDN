/**
 * Conway's Game of Life on a wrapping (toroidal) grid, plus a 5×7 pixel font
 * used to spell words in live cells.
 */

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;
export const GLYPH_GAP = 2;

/** Age given to cells that were placed by hand or by `stamp`, so they draw as settled, not newborn. */
export const SETTLED_AGE = 9;

const MAX_AGE = 250;
const FADE_PER_STEP = 0.8;

export const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
};

/** Width in cells of `word` when stamped with `GLYPHS`. */
export function wordWidth(word: string): number {
  if (word.length === 0) return 0;
  return word.length * GLYPH_WIDTH + (word.length - 1) * GLYPH_GAP;
}

export class LifeGrid {
  readonly cols: number;
  readonly rows: number;
  /** 1 = alive, 0 = dead. */
  cells: Uint8Array;
  /** Generations a live cell has survived; 0 means born on the last step. */
  readonly age: Uint8Array;
  /** 1 while alive, then decays towards 0 after death (used to draw trails). */
  readonly fade: Float32Array;
  generation = 0;
  population = 0;

  private scratch: Uint8Array;

  constructor(cols: number, rows: number) {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
      throw new RangeError(`Invalid grid size ${cols}×${rows}`);
    }
    this.cols = cols;
    this.rows = rows;
    const size = cols * rows;
    this.cells = new Uint8Array(size);
    this.scratch = new Uint8Array(size);
    this.age = new Uint8Array(size).fill(SETTLED_AGE);
    this.fade = new Float32Array(size);
  }

  inBounds(col: number, row: number): boolean {
    return col >= 0 && row >= 0 && col < this.cols && row < this.rows;
  }

  get(col: number, row: number): 0 | 1 {
    if (!this.inBounds(col, row)) return 0;
    return this.cells[row * this.cols + col] ? 1 : 0;
  }

  /** Sets one cell. Returns true when the cell changed. */
  set(col: number, row: number, alive: 0 | 1): boolean {
    if (!this.inBounds(col, row)) return false;
    const i = row * this.cols + col;
    if (this.cells[i] === alive) return false;
    this.cells[i] = alive;
    this.age[i] = SETTLED_AGE;
    this.fade[i] = 1;
    this.population += alive ? 1 : -1;
    return true;
  }

  clear(): void {
    this.cells.fill(0);
    this.age.fill(SETTLED_AGE);
    this.fade.fill(0);
    this.generation = 0;
    this.population = 0;
  }

  /** Writes `word` in live cells with its top-left corner at (col, row). Cells off the grid are skipped. */
  stamp(word: string, col: number, row: number): void {
    for (let k = 0; k < word.length; k++) {
      const glyph = GLYPHS[word[k].toUpperCase()];
      if (!glyph) continue;
      const left = col + k * (GLYPH_WIDTH + GLYPH_GAP);
      for (let y = 0; y < GLYPH_HEIGHT; y++) {
        for (let x = 0; x < GLYPH_WIDTH; x++) {
          if (glyph[y][x] === "#") this.set(left + x, row + y, 1);
        }
      }
    }
  }

  /** Fills the grid with random cells; `density` is the chance each cell is alive. */
  randomize(density: number, random: () => number = Math.random): void {
    this.clear();
    for (let i = 0; i < this.cells.length; i++) {
      if (random() < density) {
        this.cells[i] = 1;
        this.fade[i] = 1;
        this.population++;
      }
    }
  }

  /** Copies the overlapping top-left region of `other` into this grid. */
  copyFrom(other: LifeGrid): void {
    this.clear();
    const cols = Math.min(this.cols, other.cols);
    const rows = Math.min(this.rows, other.rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const from = r * other.cols + c;
        const to = r * this.cols + c;
        this.cells[to] = other.cells[from];
        this.age[to] = other.age[from];
        this.fade[to] = other.fade[from];
        this.population += other.cells[from];
      }
    }
    this.generation = other.generation;
  }

  /** Advances one generation (B3/S23) with edges wrapping around. */
  step(): void {
    const { cols: C, rows: R, cells: g, scratch: next, age, fade } = this;
    let population = 0;
    for (let r = 0; r < R; r++) {
      const up = ((r - 1 + R) % R) * C;
      const mid = r * C;
      const down = ((r + 1) % R) * C;
      for (let c = 0; c < C; c++) {
        const left = (c - 1 + C) % C;
        const right = (c + 1) % C;
        const i = mid + c;
        const neighbours =
          g[up + left] + g[up + c] + g[up + right] +
          g[mid + left] + g[mid + right] +
          g[down + left] + g[down + c] + g[down + right];
        const alive = neighbours === 3 || (neighbours === 2 && g[i] === 1) ? 1 : 0;
        next[i] = alive;
        if (alive) {
          age[i] = g[i] ? Math.min(age[i] + 1, MAX_AGE) : 0;
          fade[i] = 1;
          population++;
        } else {
          fade[i] *= FADE_PER_STEP;
        }
      }
    }
    this.scratch = g;
    this.cells = next;
    this.population = population;
    this.generation++;
  }
}
