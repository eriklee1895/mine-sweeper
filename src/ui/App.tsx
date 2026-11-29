import { X } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { RANDOM_ENDGAME_ID } from '../engine/puzzles';
import { useGameStore } from '../state/useGameStore';
import { ActionDock } from './components/ActionDock';
import { BoardViewport } from './components/BoardViewport';
import { CustomDifficultyModal } from './components/CustomDifficultyModal';
import { GuideModal } from './components/GuideModal';
import { PuzzleModal } from './components/PuzzleModal';
import { ReasoningCoachBar } from './components/ReasoningCoachBar';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { TopBar } from './components/TopBar';

export const App: React.FC = () => {
  const theme = useGameStore((s) => s.settings.theme);
  const board = useGameStore((s) => s.board);
  const noticeToast = useGameStore((s) => s.noticeToast);
  const dismissNotice = useGameStore((s) => s.dismissNotice);
  const handleReveal = useGameStore((s) => s.handleReveal);
  const handleToggleMark = useGameStore((s) => s.handleToggleMark);
  const handleToggleDraft = useGameStore((s) => s.handleToggleDraft);
  const handleChord = useGameStore((s) => s.handleChord);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const touchMode = useGameStore((s) => s.touchMode);
  const setTouchMode = useGameStore((s) => s.setTouchMode);
  const isKidsMode = useGameStore((s) => s.settings.experienceMode === 'kids');
  const requestHint = useGameStore((s) => s.requestHint);
  const clearHint = useGameStore((s) => s.clearHint);
  const newGame = useGameStore((s) => s.newGame);
  const startPuzzle = useGameStore((s) => s.startPuzzle);
  const startRandomEndgame = useGameStore((s) => s.startRandomEndgame);

  const [dojoOpen, setDojoOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const anyModalOpen = dojoOpen || guideOpen || statsOpen || settingsOpen || customOpen;

  // Sync theme token attribute & browser theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#16181D' : '#F5F2EB');
    }
  }, [theme]);

  // Reset keyboard focus when board size changes
  useEffect(() => {
    if (board.cols > 0 && board.rows > 0) {
      setFocusedIndex(null);
    }
  }, [board.cols, board.rows]);

  // Global keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'Escape') {
        if (anyModalOpen) {
          setDojoOpen(false);
          setGuideOpen(false);
          setStatsOpen(false);
          setSettingsOpen(false);
          setCustomOpen(false);
        } else {
          clearHint();
          setFocusedIndex(null);
        }
        return;
      }

      if (anyModalOpen) return;

      const key = e.key.toLowerCase();
      if (key === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        if (activePuzzleId === RANDOM_ENDGAME_ID) {
          startRandomEndgame();
        } else if (activePuzzleId) {
          startPuzzle(activePuzzleId);
        } else {
          newGame();
        }
        return;
      }
      if (key === 'h') {
        e.preventDefault();
        requestHint(focusedIndex);
        return;
      }
      if (key === 'p' && isKidsMode) {
        e.preventDefault();
        setTouchMode(touchMode === 'draft' ? 'reveal' : 'draft');
        return;
      }

      // Grid navigation
      const moveMap: Record<string, [number, number]> = {
        arrowup: [-1, 0],
        w: [-1, 0],
        arrowdown: [1, 0],
        s: [1, 0],
        arrowleft: [0, -1],
        a: [0, -1],
        arrowright: [0, 1],
        d: [0, 1],
      };

      if (moveMap[key]) {
        e.preventDefault();
        const [dr, dc] = moveMap[key];
        setFocusedIndex((prev) => {
          const base =
            prev !== null
              ? prev
              : Math.floor(board.rows / 2) * board.cols + Math.floor(board.cols / 2);
          const r = Math.floor(base / board.cols);
          const c = base % board.cols;
          const nr = (r + dr + board.rows) % board.rows;
          const nc = (c + dc + board.cols) % board.cols;
          return nr * board.cols + nc;
        });
        return;
      }

      if (focusedIndex !== null) {
        if (key === ' ' || key === 'enter') {
          e.preventDefault();
          const cell = board.cells[focusedIndex];
          if (cell?.revealed && cell.adjacentMines > 0) {
            handleChord(focusedIndex);
          } else if (touchMode === 'draft' && isKidsMode) {
            handleToggleDraft(focusedIndex);
          } else {
            void handleReveal(focusedIndex);
          }
          return;
        }
        if (key === 'f') {
          e.preventDefault();
          handleToggleMark(focusedIndex);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePuzzleId,
    anyModalOpen,
    board.cells,
    board.cols,
    board.rows,
    clearHint,
    focusedIndex,
    handleChord,
    handleReveal,
    handleToggleDraft,
    handleToggleMark,
    isKidsMode,
    newGame,
    requestHint,
    setTouchMode,
    startPuzzle,
    startRandomEndgame,
    touchMode,
  ]);

  return (
    <div className="min-h-full flex flex-col justify-between">
      <TopBar
        onOpenDojo={() => setDojoOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenStats={() => setStatsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCustom={() => setCustomOpen(true)}
      />

      {/* Gentle Notice Toast */}
      {noticeToast && (
        <div className="w-full max-w-xl mx-auto px-3 sm:px-6 pt-1">
          <div
            className="rounded-xl px-3.5 py-2 text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--accent-amber-soft)',
              color: 'var(--text-primary)',
            }}
          >
            <span>{noticeToast}</span>
            <button
              type="button"
              onClick={dismissNotice}
              className="p-0.5 cursor-pointer"
              aria-label="关闭通知"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Center Stage: Board + Reasoning Coach */}
      <main className="flex-1 flex flex-col items-center justify-center gap-3 py-2">
        <BoardViewport focusedIndex={focusedIndex} onChangeFocusedIndex={setFocusedIndex} />
        <ReasoningCoachBar onOpenDojo={() => setDojoOpen(true)} />
      </main>

      {/* Tactile Bottom Control Dock */}
      <ActionDock onOpenDojo={() => setDojoOpen(true)} />

      {/* Modals */}
      <PuzzleModal open={dojoOpen} onClose={() => setDojoOpen(false)} />
      <GuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onOpenDojo={() => {
          setGuideOpen(false);
          setDojoOpen(true);
        }}
      />
      <StatsModal open={statsOpen} onClose={() => setStatsOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CustomDifficultyModal open={customOpen} onClose={() => setCustomOpen(false)} />
    </div>
  );
};
