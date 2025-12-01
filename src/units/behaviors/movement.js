import { ROWS, COLS } from 'constants';

export function moveTowards(self, targetUnit) {
  if (!targetUnit || !self.board || !self.isAlive) return;
  const targetX = targetUnit.positionX, targetY = targetUnit.positionY;
  let nextX = self.positionX, nextY = self.positionY;
  const dx = targetX - self.positionX, dy = targetY - self.positionY;
  if (Math.abs(dx) > Math.abs(dy)) nextX += Math.sign(dx); else if (dy !== 0) nextY += Math.sign(dy);
  nextX = Math.max(0, Math.min(ROWS - 1, nextX)); nextY = Math.max(0, Math.min(COLS - 1, nextY));
  if (self.board.isCellEmpty(nextX, nextY)) {
    self.board.grid[self.positionX][self.positionY] = null;
    const ox = self.positionX, oy = self.positionY;
    self.positionX = nextX; self.positionY = nextY;
    self.board.grid[self.positionX][self.positionY] = self;
    self.board.scheduleUpdate(ox, oy);
    self.board.scheduleUpdate(self.positionX, self.positionY);
  }
}