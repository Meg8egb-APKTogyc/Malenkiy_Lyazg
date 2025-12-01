export function takeDamage(self, amount, attacker = null) {
  if (self.unitType === 'WARRIOR' && self.level >= 3 && (self.health / self.maxHealth) < 0.3) {
    amount = Math.round(amount * 0.5);
  }

  const antihealActive = self._antihealUntil && Date.now() < self._antihealUntil;

  if (self._healShield && self._healShield > 0) {
    const absorb = Math.min(self._healShield, amount);
    amount -= absorb; self._healShield -= absorb;
    if (self._healShield <= 0) self._healShield = 0;
  }

  self.health -= amount;
  if (self.board) self.board.scheduleUpdate(self.positionX, self.positionY);

  if (self.unitType === 'WARRIOR' && self.augment?.key === 'WARRIOR_BANDAGE') {
    let heal = Math.round(amount * 0.3);
    if (antihealActive) heal = Math.round(heal * 0.65);
    self.health = Math.min(self.maxHealth, self.health + heal);
  }

  if (self.unitType === 'WARRIOR' && self.augment?.key === 'WARRIOR_COUNTER' && attacker) {
    attacker.takeDamage(Math.round(amount * 0.3), self);
  }

  if (self.health <= 0) {
    if (self.unitType === 'MAGE' && self.level >= 3 && !self._revivedOnce && Math.random() < 0.25) {
      self._revivedOnce = true;
      let heal = Math.round(self.maxHealth * 0.5);
      if (antihealActive) heal = Math.round(heal * 0.65);
      self.health = heal;
      return;
    }
    if (self.board) {
      const x = self.positionX, y = self.positionY;
      if (self.board.inBounds(x, y)) {
        if (!self.board.deathEffects) self.board.deathEffects = [];
        self.board.deathEffects.push({ r: x, c: y, until: Date.now() + 300 });
        self.board.removeUnitAt(x, y);
        self.board.scheduleUpdate(x, y);
      }
    }
  }
}