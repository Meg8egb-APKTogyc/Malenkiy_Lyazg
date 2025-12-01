import { ROWS, COLS } from 'constants';

export function clearRange(board) {
  if (!board.container) return;
  board.container.querySelectorAll(
    '.cell.range-warrior, .cell.range-archer, .cell.range-mage, .cell.range-top, .cell.range-right, .cell.range-bottom, .cell.range-left, .cell.target-preview'
  ).forEach(el => {
    el.classList.remove('range-warrior','range-archer','range-mage','range-top','range-right','range-bottom','range-left','target-preview');
  });
}

export function highlightRange(board, unit) {
  if (!board.container || !unit) return;
  const typeClass = unit.unitType === 'WARRIOR' ? 'range-warrior' : (unit.unitType === 'ARCHER' ? 'range-archer' : 'range-mage');
  const inZone = (r, c) => {
    const dx = Math.abs(unit.positionX - r), dy = Math.abs(unit.positionY - c);
    return unit.unitType === 'WARRIOR' ? (dx <= 1 && dy <= 1 && (dx + dy > 0))
      : unit.unitType === 'ARCHER' ? (dx <= 8 && dy <= 3 && (dx + dy > 0))
      : ((dx + dy) > 0 && (dx + dy) <= 2);
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!inZone(r, c)) continue;
    const idx = r * COLS + c, cell = board.container.children[idx]; if (!cell) continue;
    cell.classList.add(typeClass);
    if (!board.inBounds(r-1, c) || !inZone(r-1, c)) cell.classList.add('range-top');
    if (!board.inBounds(r+1, c) || !inZone(r+1, c)) cell.classList.add('range-bottom');
    if (!board.inBounds(r, c-1) || !inZone(r, c-1)) cell.classList.add('range-left');
    if (!board.inBounds(r, c+1) || !inZone(r, c+1)) cell.classList.add('range-right');
  }
}

export function highlightTargetCell(board, row, col) {
  if (!board.container) return;
  if (!board.inBounds(row, col)) return;
  const idx = row * COLS + col;
  const cell = board.container.children[idx];
  if (cell) cell.classList.add('target-preview');
}