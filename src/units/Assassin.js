import BaseUnit from './BaseUnit.js';

export default class Assassin extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'ASSASSIN';
    this.health = 45; this.maxHealth = 45;
    this.damage = 35;
    this.attackRange = 1;
    this.cost = 4;
    this.attackCooldownMs = 700;
    this.abilities.level1 = 'Телепорт к слабейшему врагу в начале боя';
  }
}

