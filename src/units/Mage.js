import BaseUnit from './BaseUnit.js';

export class Mage extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'MAGE';
    this.health = 50; this.maxHealth = 50;
    this.damage = 25;
    this.attackRange = 2;
    this.cost = 4;
    this.attackCooldownMs = 1500;
    this.abilities.level1 = 'Базовая атака';
  }
}

export default Mage;

