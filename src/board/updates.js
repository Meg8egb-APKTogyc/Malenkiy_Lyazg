import { COLS } from 'constants';
import { updateCell } from './renderer.js';

export function scheduleUpdate(board, r, c) {
  if (!board.container || !board.inBounds(r, c)) return;
  board._updateQueue.add(r * COLS + c);
  if (board._rafScheduled) return;
  board._rafScheduled = true;
  requestAnimationFrame(() => board.flushUpdates());
}

export function flushUpdates(board) {
  if (!board.container || !board._updateQueue.size) { board._rafScheduled = false; return; }
  const now = Date.now();
  for (const idx of board._updateQueue) {
    const r = Math.floor(idx / COLS), c = idx % COLS;
    updateCell(board, r, c, now);
  }
  board._updateQueue.clear();
  board._rafScheduled = false;
}

