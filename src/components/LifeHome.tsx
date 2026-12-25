"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { GLYPH_HEIGHT, LifeGrid, wordWidth } from "@/lib/life";
import type { LocalizedProject } from "@/content/site";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "./LifeHome.module.css";

const WORD = "ALDN";
const WORD_WIDTH = wordWidth(WORD);
/** Matches `.headerInner` / `.content` max-width and side padding in the CSS module. */
const MAX_WIDTH = 1240;
const MAX_CELL = 20;
const HEADER_SPACE = 96;
const GENERATIONS_PER_SECOND = 10;
const MAX_STEPS_PER_FRAME = 3;
const RANDOM_DENSITY = 0.2;

type Layout = { cell: number; logoCol: number; logoRow: number };

type Palette = { ground: string; line: string; ink: string; accent: string };

type Sim = {
  grid: LifeGrid;
  layout: Layout;
  width: number;
  height: number;
  /** True until the visitor changes anything, so a resize can re-centre the logo. */
  pristine: boolean;
  running: boolean;
  carry: number;
  lastTime: number;
  paint: -1 | 0 | 1;
  /** Pointer or focus is on the logo before the first start: draw it in the accent colour. */
  logoHot: boolean;
};

function sidePadding(width: number): number {
  return Math.min(48, Math.max(16, width * 0.04));
}

function computeLayout(width: number): Layout {
  const pad = sidePadding(width);
  const cell = Math.max(6, Math.min(MAX_CELL, Math.floor((width - 2 * pad) / WORD_WIDTH)));
  const left = (width - Math.min(width, MAX_WIDTH)) / 2 + pad;
  return { cell, logoCol: Math.round(left / cell), logoRow: Math.ceil(HEADER_SPACE / cell) };
}

function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const pick = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    ground: pick("--ground", "#f4f4f1"),
    line: pick("--grid-line", "#e3e3dd"),
    ink: pick("--ink", "#121314"),
    accent: pick("--accent", "#ff4f1f"),
  };
}

/** The logo's clickable box: the word plus one cell of margin on every side. */
function logoBox({ logoCol, logoRow }: Layout) {
  return { col: logoCol - 1, row: logoRow - 1, cols: WORD_WIDTH + 2, rows: GLYPH_HEIGHT + 2 };
}

function inLogo(layout: Layout, col: number, row: number): boolean {
  const box = logoBox(layout);
  return col >= box.col && col < box.col + box.cols && row >= box.row && row < box.row + box.rows;
}

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("a, button, article") !== null;
}

/** GitHub's mark (Octicons mark-github, MIT). */
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
      />
    </svg>
  );
}

/**
 * A project: the whole card opens its site (the title link stretches over the card, so there are
 * no nested links), and the GitHub mark opens its repository. A project with only a repository
 * opens it from the card, and the mark is just a sign of where it goes.
 */
function ProjectCard({ project, githubLabel }: { project: LocalizedProject; githubLabel: string }) {
  const href = project.url ?? project.github;
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>
          {href ? (
            <a href={href} className={styles.cardLink}>
              {project.name}
            </a>
          ) : (
            project.name
          )}
        </h2>
        {project.github && project.url ? (
          <a
            href={project.github}
            className={styles.github}
            aria-label={githubLabel.replace("{name}", project.name)}
          >
            <GitHubMark />
          </a>
        ) : project.github ? (
          <span className={styles.github} aria-hidden="true">
            <GitHubMark />
          </span>
        ) : null}
      </div>
      {project.description ? <p className={styles.cardText}>{project.description}</p> : null}
    </article>
  );
}

function draw(ctx: CanvasRenderingContext2D, sim: Sim, colors: Palette): void {
  const { grid, layout, width, height } = sim;
  const { cell } = layout;
  const { cols, cells, age, fade } = grid;

  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= cols; c++) {
    ctx.moveTo(c * cell + 0.5, 0);
    ctx.lineTo(c * cell + 0.5, height);
  }
  for (let r = 0; r <= grid.rows; r++) {
    ctx.moveTo(0, r * cell + 0.5);
    ctx.lineTo(width, r * cell + 0.5);
  }
  ctx.stroke();

  // Trails left by cells that died recently.
  ctx.fillStyle = colors.ink;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] || fade[i] < 0.05) continue;
    const c = i % cols;
    ctx.globalAlpha = fade[i] * 0.2;
    ctx.fillRect(c * cell + 1, ((i - c) / cols) * cell + 1, cell - 1, cell - 1);
  }
  ctx.globalAlpha = 1;

  const highlightLogo = sim.logoHot && !sim.running;
  const inkCells = new Path2D();
  const accentCells = new Path2D();
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) continue;
    const c = i % cols;
    const r = (i - c) / cols;
    const lit = age[i] === 0 || (highlightLogo && inLogo(layout, c, r));
    (lit ? accentCells : inkCells).rect(c * cell + 1, r * cell + 1, cell - 1, cell - 1);
  }
  ctx.fillStyle = colors.ink;
  ctx.fill(inkCells);
  ctx.fillStyle = colors.accent;
  ctx.fill(accentCells);
}

type Props = {
  locale: Locale;
  t: Dictionary;
  /** The other language, for the header switch. Its label is written in that language. */
  alternate: { locale: Locale; short: string; label: string };
  site: { domain: string; tagline: string; github: string; instagram: string; email?: string };
  projects: LocalizedProject[];
};

export function LifeHome({ locale, t, alternate, site, projects }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const simRef = useRef<Sim | null>(null);
  /** Mirrors `awake` for pointer handlers, which must not wait for a re-render. */
  const awakeRef = useRef(false);

  /** False until the visitor first clicks the logo. Then the controls appear and the logo is just cells. */
  const [awake, setAwake] = useState(false);
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState({ generation: 0, population: 0 });
  const [layout, setLayout] = useState<Layout | null>(null);

  const publish = useCallback(() => {
    const sim = simRef.current;
    if (sim) setStats({ generation: sim.grid.generation, population: sim.grid.population });
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;
    const colors = readPalette(root);
    let frame = 0;

    const resize = (width: number, height: number) => {
      const old = simRef.current;
      const next = computeLayout(width);
      const grid = new LifeGrid(Math.ceil(width / next.cell), Math.ceil(height / next.cell));
      // Once the visitor has touched the grid, keep it (and keep it running) through any resize,
      // even when the cell size changes, e.g. a phone rotating or a scrollbar appearing.
      const keep = old !== null && !old.pristine;
      if (keep) grid.copyFrom(old.grid);
      else grid.stamp(WORD, next.logoCol, next.logoRow);

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      simRef.current = {
        grid,
        layout: next,
        width,
        height,
        pristine: !keep,
        running: keep ? old.running : false,
        carry: 0,
        lastTime: old?.lastTime ?? 0,
        paint: -1,
        logoHot: false,
      };
      setLayout(next);
      setRunning(keep ? old.running : false);
      publish();
    };

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      let sim = simRef.current;
      if (!sim || sim.width !== width || sim.height !== height) {
        resize(width, height);
        sim = simRef.current!;
      }

      const dt = sim.lastTime ? Math.min(100, time - sim.lastTime) : 0;
      sim.lastTime = time;
      if (sim.running) {
        const interval = 1000 / GENERATIONS_PER_SECOND;
        sim.carry += dt;
        let steps = 0;
        while (sim.carry >= interval && steps < MAX_STEPS_PER_FRAME) {
          sim.carry -= interval;
          sim.grid.step();
          steps++;
        }
        if (steps) publish();
      }
      draw(ctx, sim, colors);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [publish]);

  // The logo button disappears on wake, so hand focus to the Play/Pause button that replaced it.
  useEffect(() => {
    if (awake) playRef.current?.focus({ preventScroll: true });
  }, [awake]);

  const setPlaying = useCallback((playing: boolean) => {
    const sim = simRef.current;
    if (!sim) return;
    sim.running = playing;
    sim.carry = 0;
    if (playing) sim.pristine = false;
    setRunning(playing);
  }, []);

  const setLogoHot = (hot: boolean) => {
    if (simRef.current) simRef.current.logoHot = hot;
  };

  const wake = () => {
    const sim = simRef.current;
    if (!sim) return;
    sim.logoHot = false;
    awakeRef.current = true;
    setAwake(true);
    setPlaying(true);
  };

  const cellAt = (event: PointerEvent<HTMLDivElement>) => {
    const sim = simRef.current;
    const canvas = canvasRef.current;
    if (!sim || !canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = sim.width / (rect.width || 1);
    const col = Math.floor(((event.clientX - rect.left) * scale) / sim.layout.cell);
    const row = Math.floor(((event.clientY - rect.top) * scale) / sim.layout.cell);
    if (!sim.grid.inBounds(col, row)) return null;
    // Before the first start the logo belongs to its button, so painting skips it.
    const locked = !awakeRef.current && inLogo(sim.layout, col, row);
    return { sim, col, row, locked };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const hit = cellAt(event);
    if (!hit || hit.sim.paint === -1 || hit.locked) return;
    if (hit.sim.grid.set(hit.col, hit.row, hit.sim.paint)) publish();
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isControl(event.target)) return;
    const hit = cellAt(event);
    if (!hit || hit.locked) return;
    hit.sim.pristine = false;
    hit.sim.paint = hit.sim.grid.get(hit.col, hit.row) ? 0 : 1;
    hit.sim.grid.set(hit.col, hit.row, hit.sim.paint);
    publish();
  };

  const stopPainting = () => {
    if (simRef.current) simRef.current.paint = -1;
  };

  const step = () => {
    const sim = simRef.current;
    if (!sim) return;
    setPlaying(false);
    sim.pristine = false;
    sim.grid.step();
    publish();
  };

  const reset = () => {
    const sim = simRef.current;
    if (!sim) return;
    setPlaying(false);
    sim.grid.clear();
    sim.grid.stamp(WORD, sim.layout.logoCol, sim.layout.logoRow);
    sim.pristine = true;
    publish();
  };

  const randomize = () => {
    const sim = simRef.current;
    if (!sim) return;
    sim.pristine = false;
    sim.grid.randomize(RANDOM_DENSITY);
    publish();
  };

  const shown = layout ?? { cell: MAX_CELL, logoCol: 0, logoRow: Math.ceil(HEADER_SPACE / MAX_CELL) };
  const heroTop = (shown.logoRow + GLYPH_HEIGHT) * shown.cell + 28;
  const box = layout ? logoBox(layout) : null;

  const hint = running ? t.life.hintRunning : t.life.hintPaused;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={stopPainting}
      onPointerCancel={stopPainting}
      onPointerLeave={stopPainting}
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      {!awake && box ? (
        <button
          type="button"
          className={styles.logoButton}
          aria-label={t.life.wake}
          style={{
            left: box.col * shown.cell,
            top: box.row * shown.cell,
            width: box.cols * shown.cell,
            height: box.rows * shown.cell,
          }}
          onClick={wake}
          onPointerEnter={() => setLogoHot(true)}
          onPointerLeave={() => setLogoHot(false)}
          onFocus={() => setLogoHot(true)}
          onBlur={() => setLogoHot(false)}
        />
      ) : null}

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href={`/${locale}`} className={styles.brand}>
            {site.domain}
          </Link>
          <nav aria-label={t.nav.label} className={styles.nav}>
            <a href={site.github}>{t.nav.github}</a>
            <a href={site.instagram}>{t.nav.instagram}</a>
            {site.email ? <a href={`mailto:${site.email}`}>{t.nav.contact}</a> : null}
            <Link
              href={`/${alternate.locale}`}
              hrefLang={alternate.locale}
              lang={alternate.locale}
              aria-label={alternate.label}
              className={styles.language}
            >
              {alternate.short}
            </Link>
          </nav>
        </div>
      </header>

      <div className={styles.content} style={{ "--hero-top": `${heroTop}px` } as CSSProperties}>
        <h1 className={styles.srOnly}>ALDN</h1>

        <section className={styles.intro}>
          <p className={styles.tagline}>{site.tagline}</p>
          {awake ? (
            <p className={styles.hint} aria-live="polite">
              {hint}
            </p>
          ) : null}
          {awake ? (
            <div className={styles.controls}>
              <div className={styles.buttons} role="group" aria-label={t.life.controls}>
                <button
                  ref={playRef}
                  type="button"
                  className={`${styles.button} ${styles.primary}`}
                  aria-pressed={running}
                  onClick={() => setPlaying(!running)}
                >
                  {running ? t.life.pause : t.life.play}
                </button>
                <button type="button" className={styles.button} onClick={step}>
                  {t.life.step}
                </button>
                <button type="button" className={styles.button} onClick={reset}>
                  {t.life.reset}
                </button>
                <button type="button" className={styles.button} onClick={randomize}>
                  {t.life.random}
                </button>
              </div>
              <span className={styles.counter}>
                {t.life.generation} {String(stats.generation).padStart(4, "0")} · {stats.population} {t.life.alive}
              </span>
            </div>
          ) : null}
        </section>

        <main aria-label={t.projects.label} className={styles.projects}>
          {projects.map((project) => (
            <ProjectCard key={project.name} project={project} githubLabel={t.projects.github} />
          ))}
        </main>
      </div>
    </div>
  );
}
