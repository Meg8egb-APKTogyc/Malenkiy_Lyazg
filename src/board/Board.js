import { ROWS, COLS } from 'constants';
import { renderBoard } from './renderer.js';
import { clearRange, highlightRange, highlightTargetCell } from './highlights.js';
import { scheduleUpdate, flushUpdates } from './updates.js';
import { tryMerge } from './merge.js';

export class Board {
  constructor(container = null) {
    this.grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
    this.container = container;
    this.deathEffects = [];
    this.opponentGhosts = []; // {type,r,c,level}
    this.ghostsVisible = false;
    this.showLocks = true; // show lock badges only in preparation phase
    this._updateQueue = new Set();
    this._rafScheduled = false;
    if (this.container) this.renderBoard();
  }

  // Core utils
  isCellEmpty(row, col) { return this.inBounds(row, col) && this.grid[row][col] === null; }
  inBounds(row, col) {
    return Number.isInteger(row) && Number.isInteger(col) && row >= 0 && row < ROWS && col >= 0 && col < COLS;
  }

  // Placement and movement
  placeUnit(unit, row, col) {
    if (!this.inBounds(row, col) || !this.isCellEmpty(row, col)) return false;
    unit.positionX = row;
    unit.positionY = col;
    unit.board = this;
    this.grid[row][col] = unit;
    this.tryMerge(unit);
    this.scheduleUpdate(row, col);
    return true;
  }

  moveUnit(unit, row, col) {
    if (!unit || !this.inBounds(row, col) || !this.isCellEmpty(row, col)) return false;
    if (unit.owner === 'player' && !(row >= 0 && row <= 4)) return false;
    if (unit.owner === 'ai' && !(row >= 5 && row < ROWS)) return false;
    const fromX = unit.positionX, fromY = unit.positionY;
    if (this.inBounds(fromX, fromY) && this.grid[fromX][fromY] === unit) this.grid[fromX][fromY] = null;
    unit.positionX = row; unit.positionY = col;
    this.grid[row][col] = unit;
    this.scheduleUpdate(fromX, fromY);
    this.scheduleUpdate(row, col);
    return true;
  }

  // Force move (used by abilities)
  forceMove(unit, row, col) {
    if (!unit || !this.inBounds(row, col) || !this.isCellEmpty(row, col)) return false;
    const fromX = unit.positionX, fromY = unit.positionY;
    if (this.inBounds(fromX, fromY) && this.grid[fromX][fromY] === unit) this.grid[fromX][fromY] = null;
    unit.positionX = row; unit.positionY = col;
    this.grid[row][col] = unit;
    this.scheduleUpdate(fromX, fromY);
    this.scheduleUpdate(row, col);
    return true;
  }

  // Queries
  getUnitAt(row, col) { return this.inBounds(row, col) ? this.grid[row][col] : null; }
  removeUnitAt(row, col) {
    if (!this.inBounds(row, col)) return;
    const u = this.grid[row][col];
    if (u) { u.positionX = null; u.positionY = null; }
    this.grid[row][col] = null;
    this.scheduleUpdate(row, col);
  }
  getAllUnits() {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = this.grid[r][c]; if (u) out.push(u); }
    return out;
  }
  getPlayerHalf() { const cells = []; for (let r = 0; r < 5; r++) for (let c = 0; c < COLS; c++) cells.push({ r, c }); return cells; }
  getAIHalf() { const cells = []; for (let r = 5; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ r, c }); return cells; }

  reset() {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.grid[r][c] = null;
    this.deathEffects = [];
  }

  // Merge logic (delegated)
  tryMerge(unit) { return tryMerge(this, unit); }

  // Highlights (delegated)
  clearRange() { return clearRange(this); }
  highlightRange(unit) { return highlightRange(this, unit); }
  highlightTargetCell(row, col) { return highlightTargetCell(this, row, col); }

  // Ghosts
  setContainer(el) { this.container = el; this.renderBoard(); }
  setOpponentGhosts(state) { this.opponentGhosts = Array.isArray(state) ? state.slice() : []; }
  toggleOpponentGhosts(on) { this.ghostsVisible = !!on; }

  // Rendering (delegated)
  renderBoard() { return renderBoard(this); }

  // Incremental updates (delegated)
  scheduleUpdate(r, c) { return scheduleUpdate(this, r, c); }
  flushUpdates() { return flushUpdates(this); }

  // Kept as an instance method for external calls (renderer imports it)
  updateCell(r, c, now = Date.now()) {
    // This method is intentionally thin; actual DOM building is in renderer.updateCell
    // It is overridden by binding in renderer to keep a single call site.
  }
}