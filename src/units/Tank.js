import BaseUnit from './BaseUnit.js';

export default class Tank extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'TANK';
    this.health = 150; this.maxHealth = 150;
    this.damage = 12;
    this.attackRange = 1;
    this.cost = 4;
    this.attackCooldownMs = 900;
    this._shieldUntil = 0;
    this.abilities.level1 = 'Щит: 5с поглощает 50% урона на старте боя';
  }

  takeDamage(amount, attacker = null) {
    const now = Date.now();
    const shieldActive = this._shieldUntil && now < this._shieldUntil;
    const riposte = (this.augment?.key === 'TANK_RIPOSTE' || this.ability === 'Counter Blow');
    if (shieldActive && riposte && attacker) {
      try { attacker.takeDamage(Math.round(amount * 0.25), this); } catch {}
    }
    if (shieldActive) { amount = Math.round(amount * 0.5); }
    return super.takeDamage(amount, attacker);
  }
}

