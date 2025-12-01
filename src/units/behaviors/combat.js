import { canAttackTarget, selectSecondTarget, selectTargetFromList } from './targeting.js';

export function getAttackHasteMultiplier(self) {
  if (self.unitType !== 'ARCHER') return 1;
  const now = Date.now();
  self._speedBuffs = (self._speedBuffs || []).filter(b => b.until > now);
  const stacks = self._speedBuffs.length;
  if (stacks <= 0) return 1;
  return 1 + 0.5 * stacks;
}

export function attack(self, target) {
  if (!target || !target.isAlive) return;
  const dmgBonus = (self.unitType === 'ARCHER' && self._sniperUntil && Date.now() < self._sniperUntil) ? 2 : 0;
  const baseDmg = self.damage + dmgBonus;
  target.takeDamage(baseDmg, self);
}

export function activateAbilities(self, primaryTarget) {
  const allUnits = self.board?.getAllUnits() || [];
  if (self.unitType === 'WARRIOR' && self.level >= 2 && primaryTarget?.isAlive) {
    if (Math.random() < 0.3) primaryTarget.takeDamage(self.damage, self);
  }
  if (self.unitType === 'ARCHER' && self.level >= 2 && primaryTarget) {
    const dx = Math.sign(primaryTarget.positionX - self.positionX);
    const dy = Math.sign(primaryTarget.positionY - self.positionY);
    let rx = primaryTarget.positionX + dx, ry = primaryTarget.positionY + dy;
    while (self.board?.inBounds(rx, ry)) {
      const u = self.board.getUnitAt(rx, ry);
      if (u && u.owner !== self.owner) { u.takeDamage(self.damage, self); break; }
      rx += dx; ry += dy;
    }
  }
  if (self.unitType === 'ARCHER' && self.level >= 3 && self.attackCount % 3 === 0) {
    const extras = allUnits.filter(u => u.owner !== self.owner && u.isAlive && canAttackTarget(self, u))
                           .filter(u => u !== primaryTarget).slice(0, 2);
    for (const u of extras) u.takeDamage(self.damage, self);
  }
  if (self.unitType === 'MAGE' && self.level >= 2 && primaryTarget) {
    const baseR = primaryTarget.positionX, baseC = primaryTarget.positionY;
    const cells = [[baseR, baseC], [baseR + 1, baseC], [baseR, baseC + 1], [baseR + 1, baseC + 1]];
    for (const [r, c] of cells) {
      if (!self.board?.inBounds(r, c)) continue;
      const u = self.board.getUnitAt(r, c);
      if (u && u.owner !== self.owner && u.isAlive) u.takeDamage(Math.round(self.damage * 0.6), self);
    }
  }
}

export function performAttack(self, targetUnit) {
  if (!targetUnit || !self.board || !self.isAlive) return;
  if (!targetUnit.isAlive) return;

  const now = Date.now();
  const haste = getAttackHasteMultiplier(self);
  if (now < self._nextAttackAt) return;
  self._nextAttackAt = now + Math.max(200, Math.round(self.attackCooldownMs / haste));

  self.currentTarget = targetUnit;
  self.attackCount++;

  const dmgBonus = (self.unitType === 'ARCHER' && self._sniperUntil && Date.now() < self._sniperUntil) ? 2 : 0;
  let primaryDamage = self.damage + dmgBonus;
  if (self.unitType === 'ASSASSIN' && (self._firstStrike)) { primaryDamage *= 2; self._firstStrike = false; }
  targetUnit.takeDamage(primaryDamage, self);
  if (self.board) {
    self.board.scheduleUpdate(self.positionX, self.positionY);
    self.board.scheduleUpdate(targetUnit.positionX, targetUnit.positionY);
  }
  if (self.unitType === 'ASSASSIN' && (self.augment?.key === 'ASSASSIN_POISON' || self.ability === 'Poison Blades')) {
    const now2 = Date.now();
    const dps = Math.max(1, Math.round(self.damage * 0.1));
    targetUnit._poison = { dps, until: now2 + 3000, nextTick: now2 + 1000 };
  }

  if (self.unitType === 'MAGE' && self.augment?.key === 'MAGE_GASOLINE') {
    targetUnit._burnUntil = Date.now() + 4000;
  }
  if (self.unitType === 'MAGE' && self.augment?.key === 'MAGE_ANTIHEAL') {
    targetUnit._antihealUntil = Date.now() + 5000;
  }

  // removed flash/target highlight effects
  // self._flashUntil = Date.now() + 200;
  // targetUnit._targetFlashUntil = Date.now() + 220;

  try {
    window.dispatchEvent(new CustomEvent('battle:attack', {
      detail: { attacker: { type: self.unitType, owner: self.owner, x: self.positionX, y: self.positionY, damage: primaryDamage },
                target: { type: targetUnit.unitType, owner: targetUnit.owner, x: targetUnit.positionX, y: targetUnit.positionY, health: targetUnit.health } }
    }));
  } catch {}

  activateAbilities(self, targetUnit);

  if (self.unitType === 'ARCHER' && self.augment?.key === 'ARCHER_TWO_ARROWS') {
    const allUnits = self.board?.getAllUnits() || [];
    const secondary = selectSecondTarget(self, allUnits, targetUnit);
    if (secondary) {
      setTimeout(() => {
        if (!self.isAlive || !secondary.isAlive) return;
        if (canAttackTarget(self, secondary)) {
          const dmg2 = self.damage + ((self._sniperUntil && Date.now() < self._sniperUntil) ? 2 : 0);
          secondary.takeDamage(Math.round(dmg2), self);
        }
      }, 1000);
    }
  }

  const targetDied = targetUnit.health <= 0 || !targetUnit.isAlive;
  if (targetDied && targetUnit.board) {
    const x = targetUnit.positionX, y = targetUnit.positionY;
    if (targetUnit.board.inBounds(x, y)) {
      if (!targetUnit.board.deathEffects) targetUnit.board.deathEffects = [];
      targetUnit.board.deathEffects.push({ r: x, c: y, until: Date.now() + 300 });
      targetUnit.board.removeUnitAt(x, y);
    }

    if (self.unitType === 'ARCHER' && self.augment?.key === 'ARCHER_SPEED') {
      const buff = { until: Date.now() + 5000 };
      self._speedBuffs = self._speedBuffs || [];
      self._speedBuffs.push(buff);
    }
    if (self.unitType === 'ASSASSIN' && (self.augment?.key === 'ASSASSIN_PHANTOM' || self.ability === 'Phantom Strike')) {
      const all = self.board.getAllUnits().filter(u => u.owner !== self.owner && u.isAlive);
      if (all.length) {
        let next = null, best = Infinity;
        for (const e of all) { const d = Math.abs(self.positionX - e.positionX) + Math.abs(self.positionY - e.positionY); if (d < best) { best = d; next = e; } }
        if (next) {
          const spots = [];
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            const r = next.positionX + dr, c = next.positionY + dc;
            if ((dr || dc) && self.board.inBounds(r, c) && self.board.isCellEmpty(r, c)) spots.push({ r, c });
          }
          if (spots.length) {
            const s = spots[Math.floor(Math.random() * spots.length)];
            self.board.forceMove(self, s.r, s.c);
            self.board.scheduleUpdate(s.r, s.c);
          }
        }
      }
    }
  }
}