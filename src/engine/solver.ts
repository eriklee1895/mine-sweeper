import { getNeighbors } from './board';
import type { BoardState, ReasoningStep } from './types';

interface FrontierConstraint {
  clueIndex: number;
  clueNumber: number;
  flaggedCount: number;
  remainingMines: number;
  unknowns: number[];
}

const MAX_COMPONENT_SIZE = 24;
const MAX_BACKTRACK_NODES = 50_000;

function formatCoord(index: number, cols: number): string {
  const row = Math.floor(index / cols) + 1;
  const col = (index % cols) + 1;
  return `第 ${row} 行第 ${col} 列`;
}

function manhattanDistance(a: number, b: number, cols: number): number {
  const ar = Math.floor(a / cols);
  const ac = a % cols;
  const br = Math.floor(b / cols);
  const bc = b % cols;
  return Math.abs(ar - br) + Math.abs(ac - bc);
}

function collectFrontierConstraints(board: BoardState): {
  constraints: FrontierConstraint[];
  allUnknowns: number[];
  frontierUnknownSet: Set<number>;
} {
  const constraints: FrontierConstraint[] = [];
  const allUnknowns: number[] = [];
  const frontierUnknownSet = new Set<number>();

  for (let i = 0; i < board.cells.length; i++) {
    const cell = board.cells[i];
    if (!cell.revealed) {
      if (cell.mark !== 'flag') {
        allUnknowns.push(i);
      }
      continue;
    }
    if (cell.adjacentMines <= 0) continue;

    const neighbors = getNeighbors(i, board.cols, board.rows);
    let flaggedCount = 0;
    const unknowns: number[] = [];
    for (const n of neighbors) {
      const nb = board.cells[n];
      if (nb.mark === 'flag') {
        flaggedCount++;
      } else if (!nb.revealed) {
        unknowns.push(n);
      }
    }

    if (unknowns.length > 0) {
      constraints.push({
        clueIndex: i,
        clueNumber: cell.adjacentMines,
        flaggedCount,
        remainingMines: cell.adjacentMines - flaggedCount,
        unknowns,
      });
      for (const u of unknowns) {
        frontierUnknownSet.add(u);
      }
    }
  }

  return { constraints, allUnknowns, frontierUnknownSet };
}

function detectWrongFlagStep(
  board: BoardState,
  preferredAnchor?: number | null,
): ReasoningStep | null {
  const wrongFlags: number[] = [];
  for (const cell of board.cells) {
    if (cell.mark === 'flag' && !cell.isMine) {
      wrongFlags.push(cell.index);
    }
  }
  if (wrongFlags.length === 0) return null;

  // Prefer a wrong flag adjacent to a revealed number (especially over-flagged or near preferredAnchor)
  let bestFlag = wrongFlags[0];
  let bestClues: number[] = [];
  let bestScore = -Infinity;

  for (const flagIdx of wrongFlags) {
    const neighbors = getNeighbors(flagIdx, board.cols, board.rows);
    const adjClues: number[] = [];
    let overFlagged = false;
    for (const n of neighbors) {
      const nb = board.cells[n];
      if (nb.revealed && nb.adjacentMines > 0) {
        adjClues.push(n);
        const nbNeighbors = getNeighbors(n, board.cols, board.rows);
        let flagsAround = 0;
        for (const nn of nbNeighbors) {
          if (board.cells[nn].mark === 'flag') flagsAround++;
        }
        if (flagsAround > nb.adjacentMines) {
          overFlagged = true;
        }
      }
    }
    const basePriority = overFlagged ? 300 : adjClues.length > 0 ? 200 : 100;
    const distPenalty =
      preferredAnchor !== undefined && preferredAnchor !== null
        ? manhattanDistance(flagIdx, preferredAnchor, board.cols) * 4
        : 0;
    const score = basePriority - distPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestFlag = flagIdx;
      bestClues = adjClues;
    }
  }

  const primaryClue = bestClues[0];
  const focusFlags = new Set<number>([bestFlag]);
  if (primaryClue !== undefined) {
    for (const n of getNeighbors(primaryClue, board.cols, board.rows)) {
      if (board.cells[n].mark === 'flag') {
        focusFlags.add(n);
      }
    }
  }

  const targetCoord = formatCoord(bestFlag, board.cols);

  if (primaryClue !== undefined) {
    const clueCell = board.cells[primaryClue];
    const clueCoord = formatCoord(primaryClue, board.cols);
    return {
      level: 'L0',
      technique: 'wrong-flag',
      techniqueLabel: '核对小红旗',
      action: 'unflag',
      primaryClueCells: [primaryClue],
      secondaryClueCells: [],
      sharedCells: [],
      focusCells: Array.from(focusFlags),
      targetCells: [bestFlag],
      spotlightBadge: '雷达查旗',
      spotlightPrompt: `侦探雷达滴滴响！先瞄一眼亮起琥珀光圈的数字 ${clueCell.adjacentMines}（${clueCoord}），检查看看它旁边是不是有面小红旗站错队啦？`,
      guideSteps: [
        `看哪里：先看琥珀圈的数字 ${clueCell.adjacentMines}（${clueCoord}）附近插好的小红旗。`,
        `数一数：数字 ${clueCell.adjacentMines} 周围只能有 ${clueCell.adjacentMines} 颗雷，检查看看是不是有旗子标偏了。`,
        `想一想：结合旁边其他数字，哪一面小红旗其实下面没有雷？先把它取消掉吧！`,
      ],
      revealExplanation: `${targetCoord} 这一格其实没有雷，把这面小红旗取消掉，就能回到正确的推理轨道啦。`,
      quiz: {
        question: '发现有小红旗标错位置啦，我们下一步应该怎么做？',
        options: [
          { id: 'unflag', label: '🚩 先拔掉标错的小红旗' },
          { id: 'reveal', label: '⛏️ 不管红旗直接硬猜翻格' },
        ],
        correctId: 'unflag',
        correctFeedback: '太棒了！先把错误标记清理干净，后面的推理才不会跟着走偏！',
        wrongFeedback: '红旗标错会误导旁边的数字哦，先拔掉标错的小红旗再推才稳妥！',
      },
    };
  }

  return {
    level: 'L0',
    technique: 'wrong-flag',
    techniqueLabel: '核对小红旗',
    action: 'unflag',
    primaryClueCells: [],
    secondaryClueCells: [],
    sharedCells: [],
    focusCells: wrongFlags,
    targetCells: [bestFlag],
    spotlightBadge: '雷达查旗',
    spotlightPrompt: `侦探雷达滴滴响！先检查一下棋盘上已经插好的小红旗，好像有一面站错队啦～`,
    guideSteps: [
      `看哪里：先检查一下棋盘上已经插好的小红旗。`,
      `数一数：目前有小红旗插在了还没有证据证明是雷的格子里。`,
      `想一想：试着把靠猜插上的小红旗取消掉，只标记 100% 确定的雷。`,
    ],
    revealExplanation: `${targetCoord} 下方其实不是地雷，把它的小红旗取消掉再继续推理吧！`,
    quiz: {
      question: '有小红旗靠猜插错了，下一步应该做什么？',
      options: [
        { id: 'unflag', label: '🚩 先取消这面不确定的红旗' },
        { id: 'reveal', label: '⛏️ 留着红旗继续猜' },
      ],
      correctId: 'unflag',
      correctFeedback: '对啦！扫雷只给 100% 确定的雷插旗，把这面旗取消掉吧！',
      wrongFeedback: '不确定的红旗会干扰计数哦，先取消它再重新推理！',
    },
  };
}

function findL1Step(
  board: BoardState,
  constraints: FrontierConstraint[],
  preferredAnchor?: number | null,
): ReasoningStep | null {
  const candidates: Array<{ constraint: FrontierConstraint; kind: 'all-safe' | 'all-mines'; score: number }> = [];
  const anchor = preferredAnchor ?? board.lastActionIndex ?? Math.floor(board.cells.length / 2);

  for (const c of constraints) {
    if (c.remainingMines === 0 && c.unknowns.length > 0) {
      const dist = manhattanDistance(c.clueIndex, anchor, board.cols);
      candidates.push({
        constraint: c,
        kind: 'all-safe',
        score: c.unknowns.length * 6 + dist * (preferredAnchor != null ? 8 : 3),
      });
    } else if (c.remainingMines === c.unknowns.length && c.remainingMines > 0) {
      const dist = manhattanDistance(c.clueIndex, anchor, board.cols);
      candidates.push({
        constraint: c,
        kind: 'all-mines',
        score: c.unknowns.length * 6 + dist * (preferredAnchor != null ? 8 : 3) + 2,
      });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.score - b.score);
  const chosen = candidates[0];
  const c = chosen.constraint;
  const coord = formatCoord(c.clueIndex, board.cols);
  const l1SpotlightPrompt = `探照灯锁定线索！试试从亮起琥珀光圈的数字 ${c.clueNumber}（${coord}）入手——把鼠标移上去（或轻点它）看看它的 3×3 小圈，秘密就藏在它身边！`;

  if (chosen.kind === 'all-safe') {
    return {
      level: 'L1',
      technique: 'all-safe',
      techniqueLabel: '标满安全',
      action: 'reveal',
      primaryClueCells: [c.clueIndex],
      secondaryClueCells: [],
      sharedCells: [],
      focusCells: c.unknowns,
      targetCells: c.unknowns,
      spotlightBadge: '探照灯指路',
      spotlightPrompt: l1SpotlightPrompt,
      guideSteps: [
        `看哪里：找到亮起琥珀圈的数字 ${c.clueNumber}（${coord}）。`,
        `数一数：它周围 8 格里已经插好了 ${c.flaggedCount} 面小红旗，刚好凑满 ${c.clueNumber} 颗雷。`,
        `想一想：既然雷已经找齐了，剩下的 ${c.unknowns.length} 个未翻开格子还能藏雷吗？`,
      ],
      revealExplanation: `数字 ${c.clueNumber} 周围的 ${c.clueNumber} 颗雷已经全部标出，所以亮起绿圈的 ${c.unknowns.length} 个格子 100% 安全，放心翻开吧！`,
      mathFormula: {
        leftLabel: `数字 ${c.clueNumber}`,
        leftTone: 'amber',
        operator: '−',
        rightLabel: `已插 ${c.flaggedCount} 旗`,
        rightTone: 'muted',
        resultLabel: `剩 0 雷 → 其余 ${c.unknowns.length} 格全安全`,
        resultTone: 'safe',
      },
      quiz: {
        question: `琥珀圈的 ${c.clueNumber} 周围已经找齐 ${c.flaggedCount} 颗雷了，亮起的这 ${c.unknowns.length} 格是？`,
        options: [
          { id: 'reveal', label: '⛏️ 全都安全，可以翻开' },
          { id: 'flag', label: '🚩 全都是雷，需要插旗' },
        ],
        correctId: 'reveal',
        correctFeedback: '推理完全正确！数字的雷已经找齐，剩下的格子 100% 安全，快去点开吧！',
        wrongFeedback: `再数一数哦：数字 ${c.clueNumber} 周围最多只有 ${c.clueNumber} 颗雷，现在已经插满 ${c.flaggedCount} 面旗啦，所以剩下的格里一颗雷都没有！`,
      },
    };
  }

  return {
    level: 'L1',
    technique: 'all-mines',
    techniqueLabel: '数满必雷',
    action: 'flag',
    primaryClueCells: [c.clueIndex],
    secondaryClueCells: [],
    sharedCells: [],
    focusCells: c.unknowns,
    targetCells: c.unknowns,
    spotlightBadge: '探照灯指路',
    spotlightPrompt: l1SpotlightPrompt,
    guideSteps: [
      `看哪里：找到亮起琥珀圈的数字 ${c.clueNumber}（${coord}）。`,
      `数一数：它还差 ${c.remainingMines} 颗雷没标出，而周围刚好只剩 ${c.unknowns.length} 个未翻开的格子。`,
      `想一想：剩下的格子数量和缺少的雷数一样多，它们里面一定是什么？`,
    ],
    revealExplanation: `数字 ${c.clueNumber} 还差 ${c.remainingMines} 颗雷，周边恰好只剩这 ${c.unknowns.length} 个格子，所以亮起红标的格子全部都是地雷，插上小红旗吧！`,
    mathFormula: {
      leftLabel: `还差 ${c.remainingMines} 颗雷`,
      leftTone: 'amber',
      operator: '=',
      rightLabel: `周围只剩 ${c.unknowns.length} 格`,
      rightTone: 'muted',
      resultLabel: `这 ${c.unknowns.length} 格全都是雷`,
      resultTone: 'mine',
    },
    quiz: {
      question: `琥珀圈的 ${c.clueNumber} 还差 ${c.remainingMines} 颗雷，周围刚好只剩 ${c.unknowns.length} 格，它们一定是？`,
      options: [
        { id: 'flag', label: '🚩 全都是雷，快插小红旗' },
        { id: 'reveal', label: '⛏️ 全都安全，可以翻开' },
      ],
      correctId: 'flag',
      correctFeedback: '太厉害了！格子数刚好等于缺少的雷数，一格都不能少，快给它们插上小红旗吧！',
      wrongFeedback: `想想看：如果少了一颗雷，数字 ${c.clueNumber} 周围就凑不够 ${c.clueNumber} 颗雷啦，所以剩下的每一格都必须是雷！`,
    },
  };
}

function findL2Step(
  board: BoardState,
  constraints: FrontierConstraint[],
  preferredAnchor?: number | null,
): ReasoningStep | null {
  const anchor = preferredAnchor ?? board.lastActionIndex ?? Math.floor(board.cells.length / 2);

  interface PairCandidate {
    a: FrontierConstraint;
    b: FrontierConstraint;
    shared: number[];
    diffA: number[];
    diffB: number[];
    mode: 'subset-safe' | 'subset-mine' | 'overlap-mine';
    score: number;
  }

  const candidates: PairCandidate[] = [];

  for (let i = 0; i < constraints.length; i++) {
    const a = constraints[i];
    if (a.remainingMines <= 0 || a.remainingMines >= a.unknowns.length) continue;
    const setA = new Set(a.unknowns);

    for (let j = i + 1; j < constraints.length; j++) {
      const b = constraints[j];
      if (b.remainingMines <= 0 || b.remainingMines >= b.unknowns.length) continue;

      const shared: number[] = [];
      const diffB: number[] = [];
      for (const u of b.unknowns) {
        if (setA.has(u)) {
          shared.push(u);
        } else {
          diffB.push(u);
        }
      }
      if (shared.length === 0) continue;

      const setB = new Set(b.unknowns);
      const diffA: number[] = [];
      for (const u of a.unknowns) {
        if (!setB.has(u)) {
          diffA.push(u);
        }
      }

      const dist =
        (manhattanDistance(a.clueIndex, anchor, board.cols) +
          manhattanDistance(b.clueIndex, anchor, board.cols)) *
        (preferredAnchor != null ? 4 : 2);

      // Check A relative to B (B has >= mines)
      const evaluateOrdered = (
        small: FrontierConstraint,
        big: FrontierConstraint,
        dSmall: number[],
        dBig: number[],
      ) => {
        const delta = big.remainingMines - small.remainingMines;
        if (dSmall.length === 0 && dBig.length > 0 && delta === 0) {
          candidates.push({
            a: small,
            b: big,
            shared,
            diffA: dSmall,
            diffB: dBig,
            mode: 'subset-safe',
            score: dBig.length * 8 + dist,
          });
        } else if (dSmall.length === 0 && dBig.length > 0 && delta === dBig.length) {
          candidates.push({
            a: small,
            b: big,
            shared,
            diffA: dSmall,
            diffB: dBig,
            mode: 'subset-mine',
            score: dBig.length * 8 + dist + 4,
          });
        } else if (dSmall.length > 0 && dBig.length > 0 && delta === dBig.length) {
          candidates.push({
            a: small,
            b: big,
            shared,
            diffA: dSmall,
            diffB: dBig,
            mode: 'overlap-mine',
            score: (dBig.length + dSmall.length) * 10 + dist + 15,
          });
        }
      };

      evaluateOrdered(a, b, diffA, diffB);
      evaluateOrdered(b, a, diffB, diffA);
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((x, y) => x.score - y.score);
  const best = candidates[0];
  const coordA = formatCoord(best.a.clueIndex, board.cols);
  const coordB = formatCoord(best.b.clueIndex, board.cols);
  const focus = Array.from(new Set([...best.shared, ...best.diffA, ...best.diffB]));
  const l2SpotlightPrompt = `发现一对“黄金搭档”！琥珀圈 A（数字 ${best.a.clueNumber}，${coordA}）和青蓝圈 B（数字 ${best.b.clueNumber}，${coordB}）紧挨着，把它们俩放在一起比一比，马上就能找到突破口！`;

  if (best.mode === 'subset-safe') {
    return {
      level: 'L2',
      technique: 'subset-diff',
      techniqueLabel: '对比减法',
      action: 'reveal',
      primaryClueCells: [best.a.clueIndex],
      secondaryClueCells: [best.b.clueIndex],
      sharedCells: best.shared,
      focusCells: focus,
      targetCells: best.diffB,
      spotlightBadge: '黄金搭档',
      spotlightPrompt: l2SpotlightPrompt,
      guideSteps: [
        `看哪里：同时比较琥珀圈的 ${best.a.clueNumber}（${coordA}，还差 ${best.a.remainingMines} 雷）和青蓝圈的 ${best.b.clueNumber}（${coordB}，还差 ${best.b.remainingMines} 雷）。`,
        `数一数：琥珀圈的未知格全都被青蓝圈包在虚线公共区里，所以公共区里恰好藏着 ${best.a.remainingMines} 颗雷。`,
        `想一想：公共区已经把青蓝圈需要的雷凑满了，青蓝圈外面多出来的 ${best.diffB.length} 个格子还会有雷吗？`,
      ],
      revealExplanation: `琥珀圈的 ${best.a.clueNumber} 决定了虚线公共区里恰好有 ${best.a.remainingMines} 颗雷，正好满足青蓝圈 ${best.b.clueNumber} 的全部需求，因此青蓝圈多出来的 ${best.diffB.length} 个绿圈格一定安全！`,
      mathFormula: {
        leftLabel: `青蓝 ${best.b.clueNumber}（差 ${best.b.remainingMines} 雷）`,
        leftTone: 'teal',
        operator: '−',
        rightLabel: `公共区 ${best.a.remainingMines} 雷`,
        rightTone: 'amber',
        resultLabel: `多出的 ${best.diffB.length} 格剩 0 雷（全安全）`,
        resultTone: 'safe',
      },
      quiz: {
        question: `公共区已经装满 ${best.a.remainingMines} 颗雷了，青蓝圈多出来的 ${best.diffB.length} 个独有格是？`,
        options: [
          { id: 'reveal', label: '⛏️ 全都安全，可以翻开' },
          { id: 'flag', label: '🚩 全都是雷，需要插旗' },
        ],
        correctId: 'reveal',
        correctFeedback: '哇，你学会集合减法推理啦！公共区已经凑齐全部雷数，独有格 100% 安全！',
        wrongFeedback: `用减法算一下：青蓝圈只要 ${best.b.remainingMines} 颗雷，公共区里已经占了 ${best.a.remainingMines} 颗，${best.b.remainingMines} − ${best.a.remainingMines} = 0，所以多出来的格子全安全！`,
      },
    };
  }

  if (best.mode === 'subset-mine') {
    const needed = best.b.remainingMines - best.a.remainingMines;
    return {
      level: 'L2',
      technique: 'subset-diff',
      techniqueLabel: '对比减法',
      action: 'flag',
      primaryClueCells: [best.a.clueIndex],
      secondaryClueCells: [best.b.clueIndex],
      sharedCells: best.shared,
      focusCells: focus,
      targetCells: best.diffB,
      spotlightBadge: '黄金搭档',
      spotlightPrompt: l2SpotlightPrompt,
      guideSteps: [
        `看哪里：对比琥珀圈的 ${best.a.clueNumber}（${coordA}，还差 ${best.a.remainingMines} 雷）和青蓝圈的 ${best.b.clueNumber}（${coordB}，还差 ${best.b.remainingMines} 雷）。`,
        `数一数：虚线公共区里恰好有 ${best.a.remainingMines} 颗雷，减掉它后，青蓝圈在独有的 ${best.diffB.length} 个格里还差 ${needed} 颗雷。`,
        `想一想：独有格数量和还差的雷数正好相等，青蓝圈多出来的这些格子一定是什么？`,
      ],
      revealExplanation: `公共区里有 ${best.a.remainingMines} 颗雷，所以青蓝圈 ${best.b.clueNumber} 独有的 ${best.diffB.length} 个格里必须装下剩下的 ${needed} 颗雷——亮起红标的格子全部必是地雷！`,
      mathFormula: {
        leftLabel: `青蓝 ${best.b.clueNumber}（差 ${best.b.remainingMines} 雷）`,
        leftTone: 'teal',
        operator: '−',
        rightLabel: `公共区 ${best.a.remainingMines} 雷`,
        rightTone: 'amber',
        resultLabel: `独有 ${best.diffB.length} 格必有 ${needed} 雷`,
        resultTone: 'mine',
      },
      quiz: {
        question: `减掉公共区的 ${best.a.remainingMines} 颗雷，青蓝圈独有的 ${best.diffB.length} 格还差 ${needed} 颗雷，它们一定是？`,
        options: [
          { id: 'flag', label: '🚩 全都是雷，插上小红旗' },
          { id: 'reveal', label: '⛏️ 全都安全，可以翻开' },
        ],
        correctId: 'flag',
        correctFeedback: '超棒！1-2 对比减法一学就会！快给亮起红标的格子插上小红旗吧！',
        wrongFeedback: `用减法算一算：${best.b.remainingMines} − ${best.a.remainingMines} = ${needed}，独有格刚好只有 ${best.diffB.length} 个，所以每一格都必须是雷！`,
      },
    };
  }

  const needed = best.b.remainingMines - best.a.remainingMines;
  return {
    level: 'L2',
    technique: 'subset-diff',
    techniqueLabel: '对比减法',
    action: 'flag',
    primaryClueCells: [best.a.clueIndex],
    secondaryClueCells: [best.b.clueIndex],
    sharedCells: best.shared,
    focusCells: focus,
    targetCells: best.diffB,
    spotlightBadge: '黄金搭档',
    spotlightPrompt: l2SpotlightPrompt,
    guideSteps: [
      `看哪里：把琥珀圈的 ${best.a.clueNumber}（${coordA}，还差 ${best.a.remainingMines} 雷）和青蓝圈的 ${best.b.clueNumber}（${coordB}，还差 ${best.b.remainingMines} 雷）放一起比。`,
      `数一数：虚线公共区最多只能藏 ${best.a.remainingMines} 颗雷（否则琥珀圈会超标），所以青蓝圈独有的 ${best.diffB.length} 格里至少得放 ${needed} 颗雷。`,
      `想一想：青蓝圈独有的格子恰好只有 ${best.diffB.length} 个，它们是不是每一格都必有雷？`,
    ],
    revealExplanation: `公共区最多只能放 ${best.a.remainingMines} 颗雷，因此青蓝圈 ${best.b.clueNumber} 独有的 ${best.diffB.length} 个红标格必须全是雷（同时也说明琥珀圈独有的格全部安全）！`,
    mathFormula: {
      leftLabel: `青蓝 ${best.b.clueNumber}（差 ${best.b.remainingMines} 雷）`,
      leftTone: 'teal',
      operator: '−',
      rightLabel: `公共区最多 ${best.a.remainingMines} 雷`,
      rightTone: 'amber',
      resultLabel: `独有 ${best.diffB.length} 格必有 ${needed} 雷`,
      resultTone: 'mine',
    },
    quiz: {
      question: `公共区最多装 ${best.a.remainingMines} 颗雷，青蓝圈独有的 ${best.diffB.length} 个格子一定是？`,
      options: [
        { id: 'flag', label: '🚩 全都是雷，插上小红旗' },
        { id: 'reveal', label: '⛏️ 全都安全，可以翻开' },
      ],
      correctId: 'flag',
      correctFeedback: '太强了！连重叠对比减法都被你轻松看破啦！',
      wrongFeedback: `哪怕公共区塞满 ${best.a.remainingMines} 颗雷，青蓝圈还是少 ${needed} 颗雷，刚好塞满独有的 ${best.diffB.length} 格哦！`,
    },
  };
}

interface ComponentSolutionSummary {
  vars: number[];
  clues: number[];
  complete: boolean;
  solutionCount: number;
  alwaysMine: number[];
  alwaysSafe: number[];
  minMines: number;
  maxMines: number;
  /** Maps total mine count in this component to per-variable mine frequency */
  mineCountsByTotal: Map<number, { count: number; varMineCount: number[] }>;
}

function solveComponent(
  vars: number[],
  componentConstraints: FrontierConstraint[],
): ComponentSolutionSummary {
  const varToLocal = new Map<number, number>();
  for (let i = 0; i < vars.length; i++) {
    varToLocal.set(vars[i], i);
  }

  const clues = componentConstraints.map((c) => c.clueIndex);

  if (vars.length > MAX_COMPONENT_SIZE) {
    return {
      vars,
      clues,
      complete: false,
      solutionCount: 0,
      alwaysMine: [],
      alwaysSafe: [],
      minMines: 0,
      maxMines: vars.length,
      mineCountsByTotal: new Map(),
    };
  }

  // Order variables by highest constraint degree for faster pruning
  const localConstraints = componentConstraints.map((c) => ({
    target: c.remainingMines,
    vars: c.unknowns.map((u) => varToLocal.get(u)!),
  }));

  const degree = new Int32Array(vars.length);
  for (const lc of localConstraints) {
    for (const v of lc.vars) degree[v]++;
  }

  const order = Array.from({ length: vars.length }, (_, i) => i).sort(
    (a, b) => degree[b] - degree[a],
  );
  const reorderedVars = order.map((idx) => vars[idx]);
  const oldToNew = new Int32Array(vars.length);
  for (let i = 0; i < order.length; i++) {
    oldToNew[order[i]] = i;
  }

  const cTargets = new Int32Array(localConstraints.length);
  const cAssignedMines = new Int32Array(localConstraints.length);
  const cUnassigned = new Int32Array(localConstraints.length);
  const varConstraints: number[][] = Array.from({ length: vars.length }, () => []);

  for (let ci = 0; ci < localConstraints.length; ci++) {
    const lc = localConstraints[ci];
    cTargets[ci] = lc.target;
    cUnassigned[ci] = lc.vars.length;
    for (const oldV of lc.vars) {
      const nv = oldToNew[oldV];
      varConstraints[nv].push(ci);
    }
  }

  const assignment = new Int8Array(vars.length);
  const varMineHits = new Int32Array(vars.length);
  const mineCountsByTotal = new Map<number, { count: number; varMineCount: number[] }>();
  let solutionCount = 0;
  let minMines = vars.length + 1;
  let maxMines = -1;
  let visitedNodes = 0;
  let aborted = false;

  const backtrack = (pos: number, minesSoFar: number) => {
    if (aborted) return;
    if (++visitedNodes > MAX_BACKTRACK_NODES) {
      aborted = true;
      return;
    }

    if (pos === vars.length) {
      solutionCount++;
      if (minesSoFar < minMines) minMines = minesSoFar;
      if (minesSoFar > maxMines) maxMines = minesSoFar;

      let bucket = mineCountsByTotal.get(minesSoFar);
      if (!bucket) {
        bucket = { count: 0, varMineCount: new Array(vars.length).fill(0) };
        mineCountsByTotal.set(minesSoFar, bucket);
      }
      bucket.count++;
      for (let i = 0; i < vars.length; i++) {
        if (assignment[i] === 1) {
          varMineHits[i]++;
          bucket.varMineCount[i]++;
        }
      }
      return;
    }

    const touched = varConstraints[pos];
    for (let val = 0; val <= 1; val++) {
      let feasible = true;
      for (let k = 0; k < touched.length; k++) {
        const ci = touched[k];
        const nextMines = cAssignedMines[ci] + val;
        const nextUnassigned = cUnassigned[ci] - 1;
        if (nextMines > cTargets[ci] || nextMines + nextUnassigned < cTargets[ci]) {
          feasible = false;
          break;
        }
      }
      if (!feasible) continue;

      assignment[pos] = val;
      for (let k = 0; k < touched.length; k++) {
        const ci = touched[k];
        cAssignedMines[ci] += val;
        cUnassigned[ci]--;
      }

      backtrack(pos + 1, minesSoFar + val);

      for (let k = 0; k < touched.length; k++) {
        const ci = touched[k];
        cAssignedMines[ci] -= val;
        cUnassigned[ci]++;
      }
    }
  };

  backtrack(0, 0);

  if (aborted || solutionCount === 0) {
    return {
      vars: reorderedVars,
      clues,
      complete: false,
      solutionCount: 0,
      alwaysMine: [],
      alwaysSafe: [],
      minMines: 0,
      maxMines: vars.length,
      mineCountsByTotal: new Map(),
    };
  }

  const alwaysMine: number[] = [];
  const alwaysSafe: number[] = [];
  for (let i = 0; i < reorderedVars.length; i++) {
    if (varMineHits[i] === solutionCount) {
      alwaysMine.push(reorderedVars[i]);
    } else if (varMineHits[i] === 0) {
      alwaysSafe.push(reorderedVars[i]);
    }
  }

  return {
    vars: reorderedVars,
    clues,
    complete: true,
    solutionCount,
    alwaysMine,
    alwaysSafe,
    minMines,
    maxMines,
    mineCountsByTotal,
  };
}

function buildConnectedComponents(
  constraints: FrontierConstraint[],
): Array<{ vars: number[]; constraints: FrontierConstraint[] }> {
  const varToConstraints = new Map<number, number[]>();
  for (let ci = 0; ci < constraints.length; ci++) {
    for (const u of constraints[ci].unknowns) {
      let list = varToConstraints.get(u);
      if (!list) {
        list = [];
        varToConstraints.set(u, list);
      }
      list.push(ci);
    }
  }

  const visitedConstraint = new Uint8Array(constraints.length);
  const components: Array<{ vars: number[]; constraints: FrontierConstraint[] }> = [];

  for (let ci = 0; ci < constraints.length; ci++) {
    if (visitedConstraint[ci] === 1) continue;
    const queue = [ci];
    visitedConstraint[ci] = 1;
    const compConstraints: FrontierConstraint[] = [];
    const compVarSet = new Set<number>();
    let head = 0;

    while (head < queue.length) {
      const cur = queue[head++];
      const constraint = constraints[cur];
      compConstraints.push(constraint);
      for (const u of constraint.unknowns) {
        compVarSet.add(u);
        const linked = varToConstraints.get(u);
        if (!linked) continue;
        for (const nextCi of linked) {
          if (visitedConstraint[nextCi] === 0) {
            visitedConstraint[nextCi] = 1;
            queue.push(nextCi);
          }
        }
      }
    }

    components.push({
      vars: Array.from(compVarSet),
      constraints: compConstraints,
    });
  }

  return components;
}

function findL3AndGlobalStep(
  board: BoardState,
  constraints: FrontierConstraint[],
  allUnknowns: number[],
  frontierUnknownSet: Set<number>,
): ReasoningStep | null {
  const remainingTotalMines = board.totalMines - board.flaggedCount;

  // Trivial global check: 0 mines remaining across entire board, or all unknowns are mines
  if (allUnknowns.length > 0 && remainingTotalMines === 0) {
    return {
      level: 'L3',
      technique: 'global-count',
      techniqueLabel: '全局数雷',
      action: 'reveal',
      primaryClueCells: [],
      secondaryClueCells: [],
      sharedCells: [],
      focusCells: allUnknowns,
      targetCells: allUnknowns,
      spotlightBadge: '全局望远镜',
      spotlightPrompt:
        '这次不用只盯着小格子啦！快抬头看看顶部大大的「剩余雷数」，再数数棋盘还剩几个未翻开格子，答案马上蹦出来！',
      guideSteps: [
        `看哪里：抬头看看顶部的剩余雷数显示，现在还剩 0 颗雷！`,
        `数一数：整盘的 ${board.totalMines} 颗雷已经全部插满小红旗了。`,
        `想一想：既然一颗雷都不剩了，剩下的 ${allUnknowns.length} 个未翻开格子会是什么？`,
      ],
      revealExplanation: `棋盘上所有的 ${board.totalMines} 颗地雷都已经标完，剩下的 ${allUnknowns.length} 个绿圈格子全部 100% 安全，直接翻开就能过关啦！`,
      mathFormula: {
        leftLabel: `总雷数 ${board.totalMines}`,
        leftTone: 'amber',
        operator: '−',
        rightLabel: `已插 ${board.flaggedCount} 旗`,
        rightTone: 'muted',
        resultLabel: `剩 0 雷 → 其余 ${allUnknowns.length} 格全安全`,
        resultTone: 'safe',
      },
      quiz: {
        question: `顶部剩余雷数已经变成 0 啦，剩下的 ${allUnknowns.length} 个未翻开格子是？`,
        options: [
          { id: 'reveal', label: '⛏️ 全都安全，直接翻开过关' },
          { id: 'flag', label: '🚩 里面还藏着地雷' },
        ],
        correctId: 'reveal',
        correctFeedback: '全局数雷用得太漂亮了！快把剩下的安全格全翻开过关吧！',
        wrongFeedback: '顶部剩余雷数已经归零，说明所有雷都插上小红旗啦，剩下的格子全都安全！',
      },
    };
  }

  if (allUnknowns.length > 0 && remainingTotalMines === allUnknowns.length) {
    return {
      level: 'L3',
      technique: 'global-count',
      techniqueLabel: '全局数雷',
      action: 'flag',
      primaryClueCells: [],
      secondaryClueCells: [],
      sharedCells: [],
      focusCells: allUnknowns,
      targetCells: allUnknowns,
      spotlightBadge: '全局望远镜',
      spotlightPrompt:
        '这次不用只盯着小格子啦！快抬头看看顶部大大的「剩余雷数」，再数数棋盘还剩几个未翻开格子，答案马上蹦出来！',
      guideSteps: [
        `看哪里：抬头看看顶部的剩余雷数，还剩 ${remainingTotalMines} 颗雷。`,
        `数一数：整个棋盘没翻开的格子也刚好只剩下 ${allUnknowns.length} 个了。`,
        `想一想：剩下的格子数和剩余雷数完全一样，它们一定都是什么？`,
      ],
      revealExplanation: `全盘还差 ${remainingTotalMines} 颗雷，且只剩这 ${allUnknowns.length} 个未知格，所以亮起红标的格子全部都是地雷！`,
      mathFormula: {
        leftLabel: `全盘还剩 ${remainingTotalMines} 雷`,
        leftTone: 'amber',
        operator: '=',
        rightLabel: `全盘只剩 ${allUnknowns.length} 格`,
        rightTone: 'muted',
        resultLabel: `全部都是地雷`,
        resultTone: 'mine',
      },
      quiz: {
        question: `全盘还剩 ${remainingTotalMines} 颗雷，且只剩 ${allUnknowns.length} 个格子，它们一定是？`,
        options: [
          { id: 'flag', label: '🚩 全都是雷，插上小红旗' },
          { id: 'reveal', label: '⛏️ 全都安全' },
        ],
        correctId: 'flag',
        correctFeedback: '太敏锐了！用总雷数直接锁定最后的地雷！',
        wrongFeedback: `剩下 ${allUnknowns.length} 个格子刚好装下剩余的 ${remainingTotalMines} 颗雷，所以它们全都是雷哦！`,
      },
    };
  }

  const components = buildConnectedComponents(constraints);
  const summaries: ComponentSolutionSummary[] = [];
  let allComplete = true;

  for (const comp of components) {
    const summary = solveComponent(comp.vars, comp.constraints);
    summaries.push(summary);
    if (!summary.complete) {
      allComplete = false;
    } else if (summary.alwaysSafe.length > 0 || summary.alwaysMine.length > 0) {
      const preferSafe = summary.alwaysSafe.length > 0;
      const targets = preferSafe ? summary.alwaysSafe : summary.alwaysMine;
      const clueCoords = summary.clues
        .slice(0, 3)
        .map((idx) => `${board.cells[idx].adjacentMines}`)
        .join('、');

      return {
        level: 'L3',
        technique: 'coupled-constraints',
        techniqueLabel: '联合推理（反证试演）',
        action: preferSafe ? 'reveal' : 'flag',
        primaryClueCells: summary.clues,
        secondaryClueCells: [],
        sharedCells: [],
        focusCells: summary.vars,
        targetCells: targets,
        spotlightBadge: '连环侦探',
        spotlightPrompt: `高手侦探关卡！亮起光圈的这串相连数字（${clueCoords} 等）手拉手藏着连环秘密，可以试试切到 ✏️ 草稿模式做个小假设，看会不会“撞车”！`,
        guideSteps: [
          `看哪里：把亮起琥珀圈的这组相连数字（${clueCoords} 等）放在一起整体观察。`,
          `试一试假设：假如目标格是相反的情况，顺着旁边相连的数字一步步往下推，看看会不会撞车（矛盾）？`,
          `想一想：把会撞车的摆法全部划掉后，哪些格子的结果在所有合法摆法里都完全一样？`,
        ],
        revealExplanation: preferSafe
          ? `反证结果：如果亮起绿圈的格子放了雷，相连数字一定会互相矛盾凑不齐！所以这 ${targets.length} 个格子在所有合法摆法里都 100% 安全，放心翻开吧！`
          : `反证结果：如果亮起红标的格子没有雷，相连数字一定会互相矛盾凑不够雷！所以这 ${targets.length} 个格子在所有合法摆法里都必是地雷！`,
        mathFormula: {
          leftLabel: `联立 ${summary.clues.length} 个数字`,
          leftTone: 'amber',
          operator: '=',
          rightLabel: `排除所有矛盾摆法`,
          rightTone: 'muted',
          resultLabel: preferSafe
            ? `锁定 ${targets.length} 格必安全`
            : `锁定 ${targets.length} 格必是雷`,
          resultTone: preferSafe ? 'safe' : 'mine',
        },
        quiz: {
          question: `用「假设反证法」排除会矛盾的摆法后，这组区域里能确定出来的 ${targets.length} 个格子是？`,
          options: preferSafe
            ? [
                { id: 'reveal', label: '⛏️ 100% 安全（放雷会矛盾）' },
                { id: 'flag', label: '🚩 100% 是雷（不放雷会矛盾）' },
              ]
            : [
                { id: 'flag', label: '🚩 100% 是雷（不放雷会矛盾）' },
                { id: 'reveal', label: '⛏️ 100% 安全（放雷会矛盾）' },
              ],
          correctId: preferSafe ? 'reveal' : 'flag',
          correctFeedback: '太牛了！你已经会用数学里的「反证法」破案啦！',
          wrongFeedback: preferSafe
            ? '试试假设那里有雷，顺着相邻数字一推就会发现雷数超标撞车哦，所以它们一定是安全的！'
            : '试试假设那里没有雷，顺着相邻数字一推就会发现凑不够雷数哦，所以它们一定是地雷！',
        },
      };
    }
  }

  // Global remaining-mine coupling across all solved frontier components
  if (allComplete && summaries.length > 0) {
    const outsideUnknowns = allUnknowns.filter((u) => !frontierUnknownSet.has(u));
    let sumMin = 0;
    let sumMax = 0;
    for (const s of summaries) {
      sumMin += s.minMines;
      sumMax += s.maxMines;
    }

    // Outside unknowns are all safe if frontier must hold at least remainingTotalMines
    if (outsideUnknowns.length > 0 && sumMin === remainingTotalMines) {
      return {
        level: 'L3',
        technique: 'global-count',
        techniqueLabel: '全局数雷',
        action: 'reveal',
        primaryClueCells: summaries.flatMap((s) => s.clues),
        secondaryClueCells: [],
        sharedCells: [],
        focusCells: outsideUnknowns,
        targetCells: outsideUnknowns,
        spotlightBadge: '全局望远镜',
        spotlightPrompt: `拿出侦探望远镜！先抬头看看顶部还剩 ${remainingTotalMines} 颗雷，再看看亮起光圈的这片数字边缘，用总数算笔账吧！`,
        guideSteps: [
          `看哪里：先看顶部剩余雷数（还剩 ${remainingTotalMines} 颗），再看已翻开数字边缘这一圈。`,
          `数一数：数字边缘的未知格里，至少已经占满了 ${sumMin} 颗雷。`,
          `想一想：既然剩下的雷全都在边缘数字旁边了，外围远离数字的 ${outsideUnknowns.length} 个格子还会藏雷吗？`,
        ],
        revealExplanation: `数字边缘至少包含 ${sumMin} 颗雷，已经把全盘剩余的 ${remainingTotalMines} 颗雷全占满了，所以外围亮起绿圈的 ${outsideUnknowns.length} 个格子 100% 安全！`,
      };
    }

    // Outside unknowns are all mines if even putting max mines on frontier leaves outside full
    if (
      outsideUnknowns.length > 0 &&
      remainingTotalMines - sumMax === outsideUnknowns.length
    ) {
      return {
        level: 'L3',
        technique: 'global-count',
        techniqueLabel: '全局数雷',
        action: 'flag',
        primaryClueCells: summaries.flatMap((s) => s.clues),
        secondaryClueCells: [],
        sharedCells: [],
        focusCells: outsideUnknowns,
        targetCells: outsideUnknowns,
        spotlightBadge: '全局望远镜',
        spotlightPrompt: `拿出侦探望远镜！先抬头看看顶部还剩 ${remainingTotalMines} 颗雷，再看看亮起光圈的这片数字边缘，用总数算笔账吧！`,
        guideSteps: [
          `看哪里：抬头看剩余雷数（还剩 ${remainingTotalMines} 颗），对比边缘区域最多能放的雷数（${sumMax} 颗）。`,
          `数一数：把边缘最多能放的 ${sumMax} 颗雷扣掉，外围至少还要放 ${remainingTotalMines - sumMax} 颗雷。`,
          `想一想：外围刚好只剩 ${outsideUnknowns.length} 个格子，它们是不是全都是雷？`,
        ],
        revealExplanation: `边缘区域最多只容得下 ${sumMax} 颗雷，剩余的 ${outsideUnknowns.length} 颗雷必须全部放在外围这 ${outsideUnknowns.length} 个红标格子里！`,
      };
    }

    // If no outside unknowns exist, combine global mine count to constrain a specific component
    if (outsideUnknowns.length === 0) {
      for (let i = 0; i < summaries.length; i++) {
        const s = summaries[i];
        let otherMin = 0;
        let otherMax = 0;
        for (let j = 0; j < summaries.length; j++) {
          if (i === j) continue;
          otherMin += summaries[j].minMines;
          otherMax += summaries[j].maxMines;
        }
        const allowedMin = remainingTotalMines - otherMax;
        const allowedMax = remainingTotalMines - otherMin;

        let filteredTotal = 0;
        const filteredHits = new Int32Array(s.vars.length);
        for (const [m, bucket] of s.mineCountsByTotal.entries()) {
          if (m >= allowedMin && m <= allowedMax) {
            filteredTotal += bucket.count;
            for (let k = 0; k < s.vars.length; k++) {
              filteredHits[k] += bucket.varMineCount[k];
            }
          }
        }
        if (filteredTotal > 0) {
          const forcedSafe: number[] = [];
          const forcedMine: number[] = [];
          for (let k = 0; k < s.vars.length; k++) {
            if (filteredHits[k] === 0) forcedSafe.push(s.vars[k]);
            else if (filteredHits[k] === filteredTotal) forcedMine.push(s.vars[k]);
          }
          if (forcedSafe.length > 0 || forcedMine.length > 0) {
            const preferSafe = forcedSafe.length > 0;
            const targets = preferSafe ? forcedSafe : forcedMine;
            return {
              level: 'L3',
              technique: 'global-count',
              techniqueLabel: '全局数雷',
              action: preferSafe ? 'reveal' : 'flag',
              primaryClueCells: s.clues,
              secondaryClueCells: [],
              sharedCells: [],
              focusCells: s.vars,
              targetCells: targets,
              spotlightBadge: '全局望远镜',
              spotlightPrompt: `拿出侦探望远镜！先抬头看看顶部还剩 ${remainingTotalMines} 颗雷，再结合亮起光圈的这一片数字算算总账吧！`,
              guideSteps: [
                `看哪里：结合顶部剩余雷数（还剩 ${remainingTotalMines} 颗）和亮起琥珀圈的这一片区域。`,
                `数一数：把整盘剩下的雷数分配到各个区域里，看看这片区域到底能分到几颗雷。`,
                `想一想：在总雷数刚好对得上的摆法中，哪些格子的结果是唯一确定的？`,
              ],
              revealExplanation: preferSafe
                ? `结合全盘剩余 ${remainingTotalMines} 颗雷的总数限制后，只有一种合法分布范围，其中亮起绿圈的格子一定安全！`
                : `结合全盘剩余 ${remainingTotalMines} 颗雷的总数限制后，亮起红标的格子在所有合法排布里都必须是地雷！`,
            };
          }
        }
      }
    }
  }

  return null;
}

export function findReasoningStep(
  board: BoardState,
  options: { checkWrongFlags?: boolean; preferredAnchor?: number | null } = {},
): ReasoningStep | null {
  if (board.status !== 'playing') return null;

  if (options.checkWrongFlags !== false) {
    const wrongFlagStep = detectWrongFlagStep(board, options.preferredAnchor);
    if (wrongFlagStep) return wrongFlagStep;
  }

  const { constraints, allUnknowns, frontierUnknownSet } = collectFrontierConstraints(board);
  if (allUnknowns.length === 0) return null;

  const l1 = findL1Step(board, constraints, options.preferredAnchor);
  if (l1) return l1;

  const l2 = findL2Step(board, constraints, options.preferredAnchor);
  if (l2) return l2;

  return findL3AndGlobalStep(board, constraints, allUnknowns, frontierUnknownSet);
}

/**
 * Fast, allocation-light deterministic solver used by the No-Guess generator.
 * Mirrors the exact L1 + L2 + L3 + Global deduction power of findReasoningStep.
 */
export interface GeneratorSolveResult {
  solved: boolean;
  /** Unrevealed frontier unknown cells where the solver stalled (useful for local mine relocation) */
  stalledFrontier: number[];
  /** Unrevealed cells completely outside the current frontier */
  unexploredOutside: number[];
}

export function verifyBoardSolvableWithoutGuessing(
  cols: number,
  rows: number,
  mineMask: Uint8Array,
  adjacentCounts: Uint8Array,
  totalMines: number,
  firstClickIndex: number,
): GeneratorSolveResult {
  const total = cols * rows;
  const safeTotal = total - totalMines;
  const revealed = new Uint8Array(total);
  const flagged = new Uint8Array(total);
  let revealedCount = 0;
  let flaggedCount = 0;

  // Precompute neighbor lists for speed
  const neighborTable: number[][] = new Array(total);
  for (let i = 0; i < total; i++) {
    neighborTable[i] = getNeighbors(i, cols, rows);
  }

  const revealSafe = (startIdx: number) => {
    if (revealed[startIdx] === 1 || flagged[startIdx] === 1) return;
    const queue = [startIdx];
    revealed[startIdx] = 1;
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      revealedCount++;
      if (adjacentCounts[cur] === 0) {
        const nbs = neighborTable[cur];
        for (let k = 0; k < nbs.length; k++) {
          const n = nbs[k];
          if (revealed[n] === 0 && flagged[n] === 0 && mineMask[n] === 0) {
            revealed[n] = 1;
            queue.push(n);
          }
        }
      }
    }
  };

  const flagMine = (idx: number) => {
    if (flagged[idx] === 1 || revealed[idx] === 1) return;
    flagged[idx] = 1;
    flaggedCount++;
  };

  // Start by revealing first click
  revealSafe(firstClickIndex);

  while (revealedCount < safeTotal) {
    let madeProgress = false;

    // Build active frontier constraints
    const constraints: FrontierConstraint[] = [];
    const frontierUnknownSet = new Set<number>();
    const allUnknowns: number[] = [];

    for (let i = 0; i < total; i++) {
      if (revealed[i] === 0) {
        if (flagged[i] === 0) {
          allUnknowns.push(i);
        }
        continue;
      }
      const adj = adjacentCounts[i];
      if (adj === 0) continue;

      const nbs = neighborTable[i];
      let fCount = 0;
      const unknowns: number[] = [];
      for (let k = 0; k < nbs.length; k++) {
        const n = nbs[k];
        if (flagged[n] === 1) fCount++;
        else if (revealed[n] === 0) unknowns.push(n);
      }

      if (unknowns.length === 0) continue;
      const rem = adj - fCount;

      // L1 immediate deduction
      if (rem === 0) {
        for (let k = 0; k < unknowns.length; k++) {
          revealSafe(unknowns[k]);
        }
        madeProgress = true;
      } else if (rem === unknowns.length) {
        for (let k = 0; k < unknowns.length; k++) {
          flagMine(unknowns[k]);
        }
        madeProgress = true;
      } else {
        constraints.push({
          clueIndex: i,
          clueNumber: adj,
          flaggedCount: fCount,
          remainingMines: rem,
          unknowns,
        });
        for (let k = 0; k < unknowns.length; k++) {
          frontierUnknownSet.add(unknowns[k]);
        }
      }
    }

    if (madeProgress) continue;

    // Trivial global check
    const remainingTotal = totalMines - flaggedCount;
    if (remainingTotal === 0) {
      for (let k = 0; k < allUnknowns.length; k++) {
        revealSafe(allUnknowns[k]);
      }
      continue;
    }
    if (remainingTotal === allUnknowns.length) {
      for (let k = 0; k < allUnknowns.length; k++) {
        flagMine(allUnknowns[k]);
      }
      break;
    }

    // L2 pairwise subset / overlap difference
    for (let i = 0; i < constraints.length && !madeProgress; i++) {
      const a = constraints[i];
      const setA = new Set(a.unknowns);

      for (let j = i + 1; j < constraints.length; j++) {
        const b = constraints[j];
        let sharedCount = 0;
        const diffB: number[] = [];
        for (let k = 0; k < b.unknowns.length; k++) {
          const u = b.unknowns[k];
          if (setA.has(u)) sharedCount++;
          else diffB.push(u);
        }
        if (sharedCount === 0) continue;

        const setB = new Set(b.unknowns);
        const diffA: number[] = [];
        for (let k = 0; k < a.unknowns.length; k++) {
          const u = a.unknowns[k];
          if (!setB.has(u)) diffA.push(u);
        }

        const deltaBA = b.remainingMines - a.remainingMines;
        if (deltaBA === diffB.length && (diffB.length > 0 || diffA.length > 0)) {
          for (const u of diffB) flagMine(u);
          for (const u of diffA) revealSafe(u);
          madeProgress = true;
          break;
        }
        const deltaAB = a.remainingMines - b.remainingMines;
        if (deltaAB === diffA.length && (diffA.length > 0 || diffB.length > 0)) {
          for (const u of diffA) flagMine(u);
          for (const u of diffB) revealSafe(u);
          madeProgress = true;
          break;
        }
      }
    }

    if (madeProgress) continue;

    // L3 connected-component backtracking + global mine coupling
    const components = buildConnectedComponents(constraints);
    const summaries: ComponentSolutionSummary[] = [];
    let allComplete = true;

    for (let ci = 0; ci < components.length; ci++) {
      const summary = solveComponent(components[ci].vars, components[ci].constraints);
      summaries.push(summary);
      if (!summary.complete) {
        allComplete = false;
      } else {
        for (const u of summary.alwaysSafe) {
          revealSafe(u);
          madeProgress = true;
        }
        for (const u of summary.alwaysMine) {
          flagMine(u);
          madeProgress = true;
        }
      }
    }

    if (madeProgress) continue;

    if (allComplete && summaries.length > 0) {
      const outsideUnknowns = allUnknowns.filter((u) => !frontierUnknownSet.has(u));
      let sumMin = 0;
      let sumMax = 0;
      for (const s of summaries) {
        sumMin += s.minMines;
        sumMax += s.maxMines;
      }

      if (outsideUnknowns.length > 0 && sumMin === remainingTotal) {
        for (const u of outsideUnknowns) revealSafe(u);
        madeProgress = true;
      } else if (
        outsideUnknowns.length > 0 &&
        remainingTotal - sumMax === outsideUnknowns.length
      ) {
        for (const u of outsideUnknowns) flagMine(u);
        madeProgress = true;
      } else if (outsideUnknowns.length === 0) {
        for (let i = 0; i < summaries.length; i++) {
          const s = summaries[i];
          let otherMin = 0;
          let otherMax = 0;
          for (let j = 0; j < summaries.length; j++) {
            if (i === j) continue;
            otherMin += summaries[j].minMines;
            otherMax += summaries[j].maxMines;
          }
          const allowedMin = remainingTotal - otherMax;
          const allowedMax = remainingTotal - otherMin;
          let filteredTotal = 0;
          const filteredHits = new Int32Array(s.vars.length);
          for (const [m, bucket] of s.mineCountsByTotal.entries()) {
            if (m >= allowedMin && m <= allowedMax) {
              filteredTotal += bucket.count;
              for (let k = 0; k < s.vars.length; k++) {
                filteredHits[k] += bucket.varMineCount[k];
              }
            }
          }
          if (filteredTotal > 0) {
            for (let k = 0; k < s.vars.length; k++) {
              if (filteredHits[k] === 0) {
                revealSafe(s.vars[k]);
                madeProgress = true;
              } else if (filteredHits[k] === filteredTotal) {
                flagMine(s.vars[k]);
                madeProgress = true;
              }
            }
          }
        }
      }
    }

    if (!madeProgress) {
      const outsideUnknowns = allUnknowns.filter((u) => !frontierUnknownSet.has(u));
      return {
        solved: false,
        stalledFrontier: Array.from(frontierUnknownSet),
        unexploredOutside: outsideUnknowns,
      };
    }
  }

  return {
    solved: true,
    stalledFrontier: [],
    unexploredOutside: [],
  };
}
