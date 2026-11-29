# AGENTS.md — 扫雷（Minesweeper）

Guidelines for AI coding agents and contributors working in this repository.

## 1. Product Purpose & Core Principles

**扫雷（MineSweeper For Kids!）** is a pure client-side Web Minesweeper built for **children (especially ages 6–10) learning logical deduction and family brain training**, while offering a crisp, distraction-free Standard Mode for classic players.

Preserve these product principles in every change:

- **Pure logic first**: Default to No-Guess (`no-guess`) boards with a guaranteed 3×3 safe first click; never force guessing in the default mode.
- **Teach thinking, don't spoil answers**: The Reasoning Coach uses a strict 3-stage graduated flow — Stage 1 (`spotlight`) ONLY highlights the starting clue number(s) with a spoiler-free detective nudge while keeping 3×3 hover active (and celebrates if the child solves it themselves); Stage 2 (`clue`) shows clue rings,「看哪里 → 数一数 → 想一想」, and an interactive 2-choice quiz; Stage 3 (`reveal`) reveals target cells + elementary math formula only on explicit follow-up click or quiz success, and always lets the player click/flag themselves.
- **Gentle, low-frustration UX**: Warm Montessori-ceramic aesthetic (light warm ceramic + dark deep slate), eye-friendly mineral number colors, soft muffled mine sound and gentle wobble (no harsh red flashes or startling alarms), and optional leak-free undo-on-mine.
- **Honest stats isolation**: Any game using hints or mine-undo is flagged `assisted = true`. Assisted wins still count toward `totalWins`, while `independentWins`, `currentStreak`, `bestTimeMs` (PB), and `best3BVs` only count strictly unassisted wins. Using Pencil Draft Mode (`draftMarks`) is pure player reasoning and MUST NOT set `assisted = true`.
- **Clean Kids ⇄ Standard separation**: `experienceMode: 'kids' | 'standard'` gates all learning scaffolds (3×3 neighborhood highlight, mental-math bar, resolved-number dimming, over-flag warning, interactive quiz coach, Reasoning Dojo, Pencil Draft Mode, mine-undo) without overwriting the user's saved Kids Mode preferences when toggling back and forth.

## 2. Tech Stack & Commands

- **Runtime / Package Manager**: Bun (`bun 1.4+`)
- **Frontend**: React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Zustand, `lucide-react`
- **Background Compute**: ES Module Web Worker (`src/workers/generator.worker.ts`) with automatic main-thread fallback
- **Audio**: Procedural Web Audio API synthesizer (`src/audio/soundEngine.ts`), zero external audio assets
- **Visual Assets**: Handcrafted transparent PNGs under `public/assets/` (3 owl expressions, ceramic flag, spiked graphite mine, 6 ceramic relief detective badges)
- **Persistence**: Versioned `localStorage` (`ceramic-sweeper:v1`) with graceful in-memory fallback

### Common Commands

```bash
bun install           # Install dependencies
bun run dev           # Start Vite dev server
bun run check         # Run Biome lint + format + import sorting checks
bun run check:fix     # Auto-fix formatting, imports, and safe lint fixes with Biome
bun run lint          # Run Biome lint rules only
bun test              # Run unit, Dojo puzzle, badge, and No-Guess solvability stress tests
bun run typecheck     # Run tsc --noEmit
bun run build         # Typecheck + production bundle to dist/
```

## 3. Repository Map & Module Boundaries

```text
docs/
├── kids-gameplay-guide.md       # Detailed child-cognition pedagogy & gameplay guide
└── superpowers/specs/           # Core architecture and visual design specifications
public/assets/                   # Handcrafted owl coach, flag, spiked mine, and 6 ceramic badges
src/
├── engine/                      # Pure TypeScript domain layer (ZERO React/DOM deps)
│   ├── types.ts                 # Shared domain, solver, puzzle, draft, settings, and stats types
│   ├── presets.ts               # 5 difficulty tiers (Starter 6x6 .. Expert 30x16 + Custom)
│   ├── board.ts                 # Pure state transitions: flood-fill waves, mark, chord, loss reveal, analyzeDraftConflicts
│   ├── solver.ts                # 4-tier deterministic solver (L0–L3), quiz/mathFormula builder & fast No-Guess verifier
│   ├── generator.ts             # Classic & No-Guess mine layout generator (with local relocation)
│   ├── puzzles.ts               # 3-Belt 10-stage curated Reasoning Dojo + infinite random 30s endgame generator
│   ├── badges.ts                # 6 ceramic detective badges definition & progress evaluator
│   ├── metrics.ts               # Exact 3BV, 3BV/s, and IOE calculations
│   └── __tests__/               # bun:test unit, Dojo puzzle, draft conflict, and No-Guess stress suites
├── workers/
│   ├── generator.worker.ts      # Off-thread No-Guess board generation
│   └── generatorClient.ts       # Request lifecycle, timeout, and main-thread fallback
├── audio/
│   └── soundEngine.ts           # Procedural Web Audio ceramic/pentatonic sound effects
├── storage/
│   └── persistence.ts           # Safe versioned LocalStorage load/save
├── state/
│   └── useGameStore.ts          # Zustand store coordinating engine, timer, hints, undo, Dojo, drafts, badges & stats
└── ui/
    ├── styles/theme.css         # Light/dark ceramic CSS tokens, bevel shadows, keyframes
    ├── components/              # TopBar, BoardViewport, BoardGrid, CellTile, ReasoningCoachBar, ActionDock, PuzzleModal, GuideModal, StatsModal, SettingsModal, CustomDifficultyModal
    └── App.tsx                  # Layout, theme sync, global keyboard shortcuts
```

## 4. Engineering Invariants (Do Not Break)

1. **Keep `src/engine/` framework-free**: Never import React, DOM globals, or browser-only APIs inside `src/engine/`. Every game rule, solver rule, draft check, puzzle, and badge calculation must remain directly testable in `bun test`.
2. **Maintain solver / generator parity**: `findReasoningStep()` (interactive coach) and `verifyBoardSolvableWithoutGuessing()` (generator verifier) in `src/engine/solver.ts` must keep matching deduction power (`L1` single-cell, `L2` subset/overlap difference, `L3` connected-component backtracking + global mine count). If you add a new deduction tier to one, update the other so certified No-Guess boards are always coachable.
3. **Preserve zero-leak fairness**:
   - `revealCell()` and `chordCell()` must only reveal the exploded cell on a mine hit; never expose other unflagged mines until `revealAllMinesOnLoss()` is called, so undoing a misclick reveals zero extra mine information.
   - `analyzeDraftConflicts()` in `src/engine/board.ts` MUST remain 100% blind to `cell.isMine` — it may only inspect publicly revealed numbers, placed flags, total mine count, and player draft marks.
4. **Keep Dojo puzzles deterministically verified**: Every curated puzzle in `src/engine/puzzles.ts` and the random endgame generator must remain 100% deterministically solvable without guessing and match their intended deduction tier as enforced by `src/engine/__tests__/puzzles.test.ts`.
5. **Prevent Worker race conditions**: Board generation in `useGameStore.ts` guards async results with a monotonic `generationRequestCounter`. Always preserve cancellation semantics when changing difficulty, entering a Dojo puzzle, or restarting mid-generation.
6. **Keep touch, pan, and draft interactions accident-proof**:
   - Long-press timers on `CellTile` must stay disabled when `touchMode === 'draft'` so tablet/mobile users cannot accidentally reveal/explode tiles while sketching hypotheses.
   - `BoardViewport` must suppress trailing tile clicks immediately after a drag/pan gesture.
7. **Keep tile rendering fast & theme-driven**:
   - `CellTile` must stay `React.memo`-wrapped with primitive/atomic props.
   - Avoid recomputing derived stats/badges on every 100ms timer tick in `TopBar` or board components (memoize on stable slices).
   - Define colors via semantic CSS custom properties in `src/ui/styles/theme.css` for both `[data-theme="light"]` and `[data-theme="dark"]` rather than hardcoded hex values in components.
   - Respect `@media (prefers-reduced-motion: reduce)`.
   - Never let the Reasoning Coach card overlap board tiles; keep it docked cleanly outside `BoardGrid`.

## 5. Verification Checklist

Before committing changes:

1. Run `bun run check` — verify Biome lint, formatting, and import order pass with zero errors and zero warnings.
2. Run `bun test` — verify all board, metrics, solver, draft conflict, Dojo puzzle, and No-Guess solvability stress tests pass.
3. Run `bun run build` — verify `tsc --noEmit` and `vite build` complete cleanly with zero errors.
4. For UI or interaction changes, verify in a live browser (`bun run dev`) across both **Warm Ceramic (light)** and **Deep Slate (dark)** themes, ensuring zero console errors, clean Starter/Intermediate layout fit, working Kids ⇄ Standard mode toggle, and working 3-stage Reasoning Coach highlights.
