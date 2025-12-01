import BaseUnit from './BaseUnit.js';

export default class Healer extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'HEALER';
    this.health = 80; this.maxHealth = 80;
    this.damage = 8;
    this.attackRange = 3;
    this.cost = 3;
    this.attackCooldownMs = 1200;
    this._nextHealAt = 0;
    this.abilities.level1 = 'Исцеляет союзника каждые 5с в радиусе 4';
  }

  updateBattle(allUnits) {
    super.updateBattle(allUnits);
    const now = Date.now();
    if (!this.board || !this.isAlive) return;
    const fast = (this.augment?.key === 'HEALER_FAST' || this.ability === 'Fast Heal');
    if (!this._nextHealAt) this._nextHealAt = now + (fast ? 3600 : 5000);
    if (now >= this._nextHealAt) {
      const antiheal = (u)=> u._antihealUntil && now < u._antihealUntil;
      const baseHeal = Math.round(this.damage * 0.25);
      const mass = (this.augment?.key === 'HEALER_MASS' || this.ability === 'Mass Heal');
      const shield = (this.augment?.key === 'HEALER_SHIELD' || this.ability === 'Health Shield');
      if (mass) {
        const allies = allUnits.filter(u => u.owner === this.owner && u.isAlive && u !== this);
        for (const u of allies) {
          const dist = Math.abs(this.positionX - u.positionX) + Math.abs(this.positionY - u.positionY);
          if (dist <= 2) {
            let healAmt = baseHeal; if (antiheal(u)) healAmt = Math.round(healAmt * 0.65);
            u.health = Math.min(u.maxHealth, u.health + healAmt);
            if (shield) u._healShield = (u._healShield || 0) + Math.round(healAmt * 0.2);
            // removed heal flash
            // u._flashUntil = now + 150;
            u._healedUntil = now + 600; // FX: healing particles/glow
          }
        }
      } else {
        const allies = allUnits.filter(u => u.owner === this.owner && u.isAlive && u !== this);
        let target = null, worst = 1;
        for (const u of allies) {
          const dist = Math.abs(this.positionX - u.positionX) + Math.abs(this.positionY - u.positionY);
          if (dist <= 4) { const ratio = u.health / u.maxHealth; if (ratio < worst) { worst = ratio; target = u; } }
        }
        if (target) {
          let healAmt = baseHeal; if (antiheal(target)) healAmt = Math.round(healAmt * 0.65);
          target.health = Math.min(target.maxHealth, target.health + healAmt);
          if (shield) target._healShield = (target._healShield || 0) + Math.round(healAmt * 0.2);
          // removed healer flash
          // this._flashUntil = now + 200;
          target._healedUntil = now + 600; // FX: healing particles/glow
        }
      }
      this._nextHealAt = now + (fast ? 3600 : 5000);
    }
  }
}

