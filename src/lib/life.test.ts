import { describe, expect, it } from "vitest";
import { GLYPHS, GLYPH_HEIGHT, GLYPH_WIDTH, LifeGrid, SETTLED_AGE, wordWidth } from "./life";

function alive(grid: LifeGrid): string[] {
  const out: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) if (grid.get(c, r)) out.push(`${c},${r}`);
  }
  return out;
}

describe("glyphs", () => {
  it("are all 5×7", () => {
    for (const rows of Object.values(GLYPHS)) {
      expect(rows).toHaveLength(GLYPH_HEIGHT);
      for (const row of rows) expect(row).toHaveLength(GLYPH_WIDTH);
    }
  });

  it("spells ALDN 26 cells wide with 66 live cells", () => {
    expect(wordWidth("ALDN")).toBe(26);
    const grid = new LifeGrid(40, 12);
    grid.stamp("ALDN", 2, 2);
    expect(grid.population).toBe(66);
    expect(grid.get(2, 2)).toBe(0); // A's top-left corner is empty
    expect(grid.get(3, 2)).toBe(1);
    expect(grid.get(9, 8)).toBe(1); // bottom of L
  });

  it("skips cells that fall off the grid", () => {
    const grid = new LifeGrid(6, 4);
    grid.stamp("L", 0, 0);
    expect(grid.population).toBe(4);
  });
});

describe("LifeGrid", () => {
  it("keeps a block still", () => {
    const grid = new LifeGrid(6, 6);
    for (const [c, r] of [[2, 2], [3, 2], [2, 3], [3, 3]]) grid.set(c, r, 1);
    const before = alive(grid);
    grid.step();
    expect(alive(grid)).toEqual(before);
    expect(grid.generation).toBe(1);
    expect(grid.population).toBe(4);
  });

  it("flips a blinker every generation", () => {
    const grid = new LifeGrid(5, 5);
    for (const c of [1, 2, 3]) grid.set(c, 2, 1);
    grid.step();
    expect(alive(grid)).toEqual(["2,1", "2,2", "2,3"]);
    grid.step();
    expect(alive(grid)).toEqual(["1,2", "2,2", "3,2"]);
  });

  it("wraps a glider around the edges back to where it started", () => {
    const size = 8;
    const grid = new LifeGrid(size, size);
    for (const [c, r] of [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]) grid.set(c, r, 1);
    const start = alive(grid);
    for (let i = 0; i < 4 * size; i++) grid.step();
    expect(alive(grid)).toEqual(start);
    expect(grid.population).toBe(5);
  });

  it("marks newborn cells with age 0 and fades dead ones", () => {
    const grid = new LifeGrid(5, 5);
    for (const c of [1, 2, 3]) grid.set(c, 2, 1);
    grid.step();
    const born = 1 * 5 + 2; // (2, 1)
    const died = 2 * 5 + 1; // (1, 2)
    const survived = 2 * 5 + 2; // (2, 2)
    expect(grid.age[born]).toBe(0);
    expect(grid.age[survived]).toBe(SETTLED_AGE + 1);
    expect(grid.fade[died]).toBeCloseTo(0.8);
  });

  it("tracks population through set", () => {
    const grid = new LifeGrid(3, 3);
    expect(grid.set(1, 1, 1)).toBe(true);
    expect(grid.set(1, 1, 1)).toBe(false);
    expect(grid.population).toBe(1);
    grid.set(1, 1, 0);
    expect(grid.population).toBe(0);
    expect(grid.set(5, 5, 1)).toBe(false);
  });

  it("copies the overlapping region into a resized grid", () => {
    const small = new LifeGrid(4, 4);
    small.set(0, 0, 1);
    small.set(3, 3, 1);
    small.step();
    const big = new LifeGrid(6, 2);
    big.copyFrom(small);
    expect(big.generation).toBe(small.generation);
    expect(big.population).toBe(alive(big).length);
  });

  it("randomizes with the given density", () => {
    const grid = new LifeGrid(10, 10);
    let n = 0;
    grid.randomize(0.5, () => (n++ % 2 === 0 ? 0 : 0.9));
    expect(grid.population).toBe(50);
    expect(grid.generation).toBe(0);
  });

  it("rejects invalid sizes", () => {
    expect(() => new LifeGrid(0, 5)).toThrow(RangeError);
    expect(() => new LifeGrid(2.5, 5)).toThrow(RangeError);
  });
});
