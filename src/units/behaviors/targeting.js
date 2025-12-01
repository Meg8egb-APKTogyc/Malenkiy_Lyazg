import { ROWS, COLS } from 'constants';

export function canAttackTarget(self, targetUnit) {
  if (!targetUnit || !targetUnit.isAlive) return false;
  const dx = Math.abs(self.positionX - targetUnit.positionX);
  const dy = Math.abs(self.positionY - targetUnit.positionY);

  switch (self.unitType) {
    case 'WARRIOR':
      return dx <= 1 && dy <= 1 && (dx > 0 || dy > 0);
    case 'ARCHER':
      return dx <= 8 && dy <= 3 && (dx + dy > 0);
    case 'MAGE': {
      const manhattanMage = dx + dy;
      return manhattanMage > 0 && manhattanMage <= 2;
    }
    case 'ASSASSIN':
      // melee adjacent like Warrior
      return dx <= 1 && dy <= 1 && (dx > 0 || dy > 0);
    case 'HEALER': {
      // support unit: modest range by Manhattan (attackRange=3 -> <=4 feels fair)
      const manhattanHealer = dx + dy;
      return manhattanHealer > 0 && manhattanHealer <= 4;
    }
    case 'TANK':
      // melee adjacent like Warrior
      return dx <= 1 && dy <= 1 && (dx > 0 || dy > 0);
    default: {
      // generic fallback by Manhattan using attackRange when available
      const manhattan = dx + dy;
      const range = (typeof self.attackRange === 'number' ? self.attackRange : 1);
      return manhattan > 0 && manhattan <= Math.max(1, range);
    }
  }
}

export function selectSecondTarget(self, allUnits, primary) {
  const enemies = allUnits.filter(u => u.owner !== self.owner && u.isAlive && u !== primary);
  if (!enemies.length) return null;
  if (self.unitType === 'ARCHER') {
    let farthest = null, maxCheb = -1;
    for (const e of enemies) {
      if (canAttackTarget(self, e)) {
        const d = Math.max(Math.abs(self.positionX - e.positionX), Math.abs(self.positionY - e.positionY));
        if (d > maxCheb) { maxCheb = d; farthest = e; }
      }
    }
    if (farthest) return farthest;
    for (const e of enemies) {
      const d = Math.max(Math.abs(self.positionX - e.positionX), Math.abs(self.positionY - e.positionY));
      if (d > maxCheb) { maxCheb = d; farthest = e; }
    }
    return farthest;
  }
  return null;
}

export function selectTargetFromList(self, allUnits) {
  const enemies = allUnits.filter(u => u.owner !== self.owner && u.isAlive);
  if (!enemies.length) return null;

  const now = Date.now();
  const taunts = enemies.filter(u =>
    u.unitType === 'WARRIOR' &&
    u._tauntUntil && now < u._tauntUntil &&
    Math.abs(self.positionX - u.positionX) + Math.abs(self.positionY - u.positionY) <= 3
  );
  if (taunts.length) {
    let bestT = null, bestD = Infinity;
    for (const t of taunts) {
      const d = Math.abs(self.positionX - t.positionX) + Math.abs(self.positionY - t.positionY);
      if (d < bestD) { bestD = d; bestT = t; }
    }
    return { unit: bestT, distance: bestD };
  }

  // ARCHER: farthest target within attack zone (dx<=8, dy<=3), fallback to farthest overall
  if (self.unitType === 'ARCHER') {
    let farthestInZone = null;
    let maxCheb = -1;
    for (const e of enemies) {
      if (canAttackTarget(self, e)) {
        const d = Math.max(Math.abs(self.positionX - e.positionX), Math.abs(self.positionY - e.positionY));
        if (d > maxCheb) { maxCheb = d; farthestInZone = e; }
      }
    }
    if (farthestInZone) return { unit: farthestInZone, distance: maxCheb };
    // fallback: farthest overall by Chebyshev
    for (const e of enemies) {
      const d = Math.max(Math.abs(self.positionX - e.positionX), Math.abs(self.positionY - e.positionY));
      if (d > maxCheb) { maxCheb = d; farthestInZone = e; }
    }
    return farthestInZone ? { unit: farthestInZone, distance: maxCheb } : null;
  }

  if (self.unitType !== 'ARCHER') {
    let best = null;
    let bestDist = Infinity;
    for (const e of enemies) {
      const inZone = canAttackTarget(self, e);
      const dist = Math.abs(self.positionX - e.positionX) + Math.abs(self.positionY - e.positionY);
      if (inZone && dist < bestDist) { bestDist = dist; best = e; }
    }
    if (best) return { unit: best, distance: bestDist };
    for (const e of enemies) {
      const dist = Math.abs(self.positionX - e.positionX) + Math.abs(self.positionY - e.positionY);
      if (dist < bestDist) { bestDist = dist; best = e; }
    }
    return best ? { unit: best, distance: bestDist } : null;
  }
  return null;
}

