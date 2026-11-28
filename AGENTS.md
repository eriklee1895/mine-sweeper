# AGENTS.md — 扫雷（Minesweeper）

Guidelines for AI coding agents and contributors working in this repository.

## 1. Product Purpose & Core Principles

**扫雷（Minesweeper）** is a pure client-side Web Minesweeper built for **children learning logical deduction and family brain training**, while remaining crisp and rewarding for classic players.

Preserve these product principles in every change:
- **Pure logic first**: Default to No-Guess (`no-guess`) boards with a guaranteed 3×3 safe first click; never force guessing in the default mode.
- **Teach thinking, don't spoil answers**: The Reasoning Coach uses a strict two-step flow — Step 1 highlights clue cells and walks through「看哪里 → 数一数 → 想一想」; Step 2 reveals target cells only on explicit follow-up click and encourages the player to click/flag themselves.
- **Gentle, low-frustration UX**: Warm Montessori-ceramic aesthetic (light warm ceramic + dark deep slate), eye-friendly mineral number colors, soft muffled mine sound and gentle wobble (no harsh red flashes or startling alarms), and optional undo-on-mine.
- **Honest stats isolation**: Any game using hints or mine-undo is flagged `assisted = true`. Assisted wins still count toward `totalWins`, while `independentWins`, `currentStreak`, `bestTimeMs` (PB), and `best3BVs` only count strictly unassisted wins.

## 2. Tech Stack & Commands

- **Runtime / Package Manager**: Bun (`bun 1.4+`)
- **Frontend**: React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Zustand, `lucide-react`
- **Background Compute**: ES Module Web Worker (`src/workers/generator.worker.ts`) with automatic main-thread fallback
- **Audio**: Procedural Web Audio API synthesizer (`src/audio/soundEngine.ts`), zero external audio assets
- **Persistence**: Versioned `localStorage` (`ceramic-sweeper:v1`) with graceful in-memory fallback

### Common Commands
```bash
bun install           # Install dependencies
bun run dev           # Start Vite dev server
bun test              # Run unit + No-Guess solvability stress tests
bun run typecheck     # Run tsc --noEmit
bun run build         # Typecheck + production bundle to dist/
```

## 3. Repository Map & Module Boundaries

```text
docs/superpowers/specs/          # Design specifications
src/
├── engine/                      # Pure TypeScript domain layer (ZERO React/DOM deps)
│   ├── types.ts                 # Shared domain, solver, settings, and stats types
│   ├── presets.ts               # 5 difficulty tiers (Starter 6x6 .. Expert 30x16 + Custom)
│   ├── board.ts                 # Pure state transitions: flood-fill waves, mark, chord, loss reveal
│   ├── solver.ts                # 4-tier deterministic solver (L0–L3) & fast No-Guess verifier
│   ├── generator.ts             # Classic & No-Guess mine layout generator (with local relocation)
│   ├── metrics.ts               # Exact 3BV, 3BV/s, and IOE calculations
│   └── __tests__/               # bun:test unit & solvability stress suites
├── workers/
│   ├── generator.worker.ts      # Off-thread No-Guess board generation
│   └── generatorClient.ts       # Request lifecycle, timeout, and main-thread fallback
├── audio/
│   └── soundEngine.ts           # Procedural Web Audio ceramic/pentatonic sound effects
├── storage/
│   └── persistence.ts           # Safe versioned LocalStorage load/save
├── state/
│   └── useGameStore.ts          # Zustand store coordinating engine, timer, hints, undo & stats
└── ui/
    ├── styles/theme.css         # Light/dark ceramic CSS tokens, bevel shadows, keyframes
    ├── components/              # TopBar, BoardViewport, BoardGrid, CellTile, ReasoningCoachBar, ActionDock, Modals
    └── App.tsx                  # Layout, theme sync, global keyboard shortcuts
```

## 4. Engineering Invariants (Do Not Break)

1. **Keep `src/engine/` framework-free**: Never import React, DOM globals, or browser-only APIs inside `src/engine/`. Every game rule and solver rule must remain directly testable in `bun test`.
2. **Maintain solver / generator parity**: `findReasoningStep()` (interactive coach) and `verifyBoardSolvableWithoutGuessing()` (generator verifier) in `src/engine/solver.ts` must keep matching deduction power (`L1` single-cell, `L2` subset/overlap difference, `L3` connected-component backtracking + global mine count). If you add a new deduction tier to one, update the other so certified No-Guess boards are always coachable.
3. **Preserve leak-free mine undo**: `revealCell()` and `chordCell()` must only reveal the exploded cell on a mine hit. Never expose other unflagged mines until `revealAllMinesOnLoss()` is called, so undoing a misclick reveals zero extra mine information.
4. **Prevent Worker race conditions**: Board generation in `useGameStore.ts` guards async results with a monotonic `generationRequestCounter`. Always preserve cancellation semantics when changing difficulty or restarting mid-generation.
5. **Keep tile rendering fast & theme-driven**:
   - `CellTile` must stay `React.memo`-wrapped with primitive/atomic props.
   - Define colors via semantic CSS custom properties in `src/ui/styles/theme.css` for both `[data-theme="light"]` and `[data-theme="dark"]` rather than hardcoded hex values in components.
   - Respect `@media (prefers-reduced-motion: reduce)`.
   - Never let the Reasoning Coach card overlap board tiles; keep it docked cleanly outside `BoardGrid`.

## 5. Verification Checklist

Before committing changes:
1. Run `bun test` — verify all board, metrics, solver, and No-Guess solvability stress tests pass.
2. Run `bun run build` — verify `tsc --noEmit` and `vite build` complete cleanly with zero errors.
3. For UI or interaction changes, verify in a live browser (`bun run dev`) across both **Warm Ceramic (light)** and **Deep Slate (dark)** themes, ensuring zero console errors, clean Starter/Intermediate layout fit, and working two-step Reasoning Coach highlights.
