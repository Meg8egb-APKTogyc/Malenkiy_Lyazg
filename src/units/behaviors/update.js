import { canAttackTarget, selectTargetFromList } from './targeting.js';
import { performAttack } from './combat.js';
import { moveTowards } from './movement.js';

export function updateBattle(self, allUnits) {
  if (!self.isAlive) {
    if (self.board && self.positionX != null && self.positionY != null) {
      self.board.removeUnitAt(self.positionX, self.positionY);
    }
    return;
  }

  if (self._burnUntil && Date.now() < self._burnUntil) {
    self.takeDamage(2, null);
  }

  if (self.unitType === 'MAGE' && self.augment?.key === 'MAGE_FIREBALL') {
    const now = Date.now();
    if (!self._nextFireballAt) self._nextFireballAt = now + 10000;
    if (now >= self._nextFireballAt) {
      const tgtInfo = selectTargetFromList(self, allUnits);
      if (tgtInfo?.unit) {
        const baseR = tgtInfo.unit.positionX;
        const baseC = tgtInfo.unit.positionY;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const r = baseR + dr, c = baseC + dc;
            if (!self.board?.inBounds(r, c)) continue;
            const u = self.board.getUnitAt(r, c);
            if (u && u.owner !== self.owner && u.isAlive) u.takeDamage(Math.round(self.damage * 0.6), self);
          }
        }
      }
      self._nextFireballAt = now + 10000;
    }
  }

  if (self._poison && Date.now() < self._poison.until) {
    if (!self._poison.nextTick) self._poison.nextTick = Date.now() + 1000;
    if (Date.now() >= self._poison.nextTick) {
      self.takeDamage(self._poison.dps, null);
      self._poison.nextTick += 1000;
    }
  } else if (self._poison && Date.now() >= self._poison.until) {
    self._poison = null;
  }

  const targetInfo = selectTargetFromList(self, allUnits);
  if (!targetInfo) return;
  self.currentTarget = targetInfo.unit;
  if (canAttackTarget(self, targetInfo.unit)) performAttack(self, targetInfo.unit);
  else moveTowards(self, targetInfo.unit);
}

