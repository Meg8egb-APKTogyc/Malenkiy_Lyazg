import BaseUnit from './BaseUnit.js';

export class Warrior extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'WARRIOR';
    this.health = 100; this.maxHealth = 100;
    this.damage = 15;
    this.attackRange = 1;
    this.cost = 2;
    this.attackCooldownMs = 800;
    this.abilities.level1 = 'Базовая атака';
  }
}

export default Warrior;

