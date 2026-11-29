import { Maximize2, Minus, Plus } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../state/useGameStore';
import { BoardGrid } from './BoardGrid';

interface BoardViewportProps {
  focusedIndex: number | null;
  onChangeFocusedIndex: (idx: number | null) => void;
}

export const BoardViewport: React.FC<BoardViewportProps> = ({
  focusedIndex,
  onChangeFocusedIndex,
}) => {
  const cols = useGameStore((s) => s.board.cols);
  const rows = useGameStore((s) => s.board.rows);
  const isKidsMode = useGameStore((s) => s.settings.experienceMode === 'kids');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1024,
  );
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 840,
  );
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Pinch & drag tracking
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
  }>({ active: false, startDist: 0, startScale: 1 });

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setViewportWidth(containerRef.current.clientWidth);
      } else if (typeof window !== 'undefined') {
        setViewportWidth(window.innerWidth);
      }
      if (typeof window !== 'undefined') {
        setViewportHeight(window.innerHeight);
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Reset pan/zoom when board dimensions change
  useEffect(() => {
    if (cols > 0 && rows > 0) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [cols, rows]);

  // Compute comfortable tactile cell size respecting both viewport width and height
  const heightReserve = isKidsMode ? 316 : 288;
  const cellSize = useMemo(() => {
    const usableW = Math.max(280, viewportWidth - 36);
    const usableH = Math.max(250, viewportHeight - heightReserve);
    const gapAllowanceW = cols * 4 + 24;
    const gapAllowanceH = rows * 4 + 24;
    const byWidth = Math.floor((usableW - gapAllowanceW) / cols);
    const byHeight = Math.floor((usableH - gapAllowanceH) / rows);
    const fitted = Math.min(byWidth, byHeight);

    if (cols <= 6 && rows <= 6) {
      return Math.min(56, Math.max(40, fitted));
    }
    if (cols <= 9 && rows <= 9) {
      return Math.min(46, Math.max(32, fitted));
    }
    if (cols <= 16 && rows <= 16) {
      return Math.min(35, Math.max(24, fitted));
    }
    return Math.min(31, Math.max(24, byWidth));
  }, [cols, rows, viewportWidth, viewportHeight, heightReserve]);

  const gapPx = cellSize >= 42 ? 6 : cellSize >= 32 ? 4 : 3;
  const padPx = cellSize >= 42 ? 12 : 8;
  const boardNaturalWidth = cols * cellSize + (cols - 1) * gapPx + padPx * 2;
  const boardNaturalHeight = rows * cellSize + (rows - 1) * gapPx + padPx * 2;
  const overflows = boardNaturalWidth * scale > viewportWidth - 16;
  const showZoomBar = overflows || scale !== 1 || cols >= 16;

  const clampScale = (next: number) => Math.min(1.85, Math.max(0.6, Number(next.toFixed(2))));

  const handleFitScreen = () => {
    const availableW = Math.max(260, viewportWidth - 28);
    const availableH = Math.max(250, viewportHeight - heightReserve);
    const ratio = Math.min(availableW / boardNaturalWidth, availableH / boardNaturalHeight, 1);
    setScale(clampScale(ratio));
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setScale((prev) => clampScale(prev + delta));
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        active: true,
        startDist: Math.hypot(dx, dy),
        startScale: scale,
      };
      dragRef.current.active = false;
    } else if (e.touches.length === 1 && (overflows || scale > 1)) {
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        originX: offset.x,
        originY: offset.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current.active) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current.startDist > 0) {
        const ratio = dist / pinchRef.current.startDist;
        setScale(clampScale(pinchRef.current.startScale * ratio));
      }
      return;
    }

    if (e.touches.length === 1 && dragRef.current.active) {
      const dx = e.touches[0].clientX - dragRef.current.startX;
      const dy = e.touches[0].clientY - dragRef.current.startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        dragRef.current.moved = true;
        setOffset({
          x: dragRef.current.originX + dx,
          y: dragRef.current.originY + dy,
        });
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current.active = false;
    dragRef.current.active = false;
  };

  // Middle-click or space/overflow mouse drag on background
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button === 1 || (e.button === 0 && e.altKey && (overflows || scale > 1))) {
      e.preventDefault();
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        originX: offset.x,
        originY: offset.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.moved = true;
    setOffset({
      x: dragRef.current.originX + dx,
      y: dragRef.current.originY + dy,
    });
  };

  const handleMouseUp = () => {
    dragRef.current.active = false;
  };

  // Suppress accidental tile clicks right after a touch/mouse pan gesture
  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.moved = false;
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 flex flex-col items-center gap-2">
      <div
        ref={containerRef}
        role="application"
        aria-label="可缩放拖拽的扫雷棋盘视口"
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClickCapture={handleClickCapture}
        className={`w-full relative flex justify-center py-2 ${
          overflows ? 'overflow-auto' : 'overflow-visible'
        }`}
        style={{
          touchAction: overflows || scale > 1 ? 'none' : 'manipulation',
        }}
      >
        <div
          className="transition-transform duration-75 ease-out origin-top"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
        >
          <BoardGrid
            cellSize={cellSize}
            focusedIndex={focusedIndex}
            onChangeFocusedIndex={onChangeFocusedIndex}
          />
        </div>
      </div>

      {showZoomBar && (
        <div
          className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <button
            type="button"
            onClick={() => setScale((s) => clampScale(s - 0.15))}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            title="缩小棋盘"
            aria-label="缩小棋盘"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 font-semibold tabular-nums min-w-[44px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => clampScale(s + 0.15))}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            title="放大棋盘"
            aria-label="放大棋盘"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 mx-0.5" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <button
            type="button"
            onClick={handleFitScreen}
            className="px-2 h-7 rounded-lg flex items-center gap-1 font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            title="居中并适应屏幕宽度"
          >
            <Maximize2 className="w-3 h-3" />
            <span>适应</span>
          </button>
        </div>
      )}
    </div>
  );
};
