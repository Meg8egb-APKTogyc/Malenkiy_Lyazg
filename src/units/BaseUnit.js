import { ROWS, COLS } from 'constants';
import { canAttackTarget, selectSecondTarget, selectTargetFromList } from './behaviors/targeting.js';
import { attack as doAttack, performAttack as doPerformAttack, getAttackHasteMultiplier as hasteMul, activateAbilities as doActivate } from './behaviors/combat.js';
import { moveTowards as doMoveTowards } from './behaviors/movement.js';
import { takeDamage as doTakeDamage } from './behaviors/damage.js';
import { updateBattle as doUpdateBattle } from './behaviors/update.js';

export class BaseUnit {
  constructor(owner) {
    this.owner = owner;
    this.level = 0;
    this.abilities = {};
    this.attackCount = 0;
    this._revivedOnce = false;
    this.health = 1;
    this.maxHealth = 1;
    this.damage = 1;
    this.attackRange = 1;
    this.cost = 1;
    this.unitType = 'UNIT';
    this.positionX = null;
    this.positionY = null;
    this.board = null;
    this.currentTarget = null;
    this._flashUntil = 0;
    this._targetFlashUntil = 0;
    this.isNewUnit = false;
    this.ability = null;
    this.chosenAbility = null;
    this.appliedAugments = [];
    this.attackCooldownMs = 1000;
    this._nextAttackAt = 0;
  }

  get isAlive() { return this.health > 0; }

  distanceTo(target) {
    return Math.abs(this.positionX - target.positionX) + Math.abs(this.positionY - target.positionY);
  }

  chebyshevDistanceTo(target) {
    return Math.max(Math.abs(this.positionX - target.positionX), Math.abs(this.positionY - target.positionY));
  }

  attack(target) { return doAttack(this, target); }

  moveTowards(targetUnit) { return doMoveTowards(this, targetUnit); }

  canAttackTarget(targetUnit) { return canAttackTarget(this, targetUnit); }

  performAttack(targetUnit) { return doPerformAttack(this, targetUnit); }

  getAttackHasteMultiplier() { return hasteMul(this); }

  selectSecondTarget(allUnits, primary) { return selectSecondTarget(this, allUnits, primary); }

  selectTargetFromList(allUnits) { return selectTargetFromList(this, allUnits); }

  updateBattle(allUnits) { return doUpdateBattle(this, allUnits); }

  takeDamage(amount, attacker = null) { return doTakeDamage(this, amount, attacker); }

  activateAbilities(primaryTarget) { return doActivate(this, primaryTarget); }

  upgrade() {
    if (this.level >= 3) return;
    this.level += 1;
    this.maxHealth = Math.round(this.maxHealth * 1.4);
    this.health = this.maxHealth;
    this.damage = Math.round(this.damage * 1.3);
    /* tombstone: set level-specific ability descriptions previously inline */
    // removed abilities.level2/level3 assignment duplication
    if (this.level === 1) {
      // no special unlocks at level 1 beyond stat growth
    }
    if (this.level === 2) {
      if (this.unitType === 'WARRIOR') this.abilities.level2 = 'Щит возмездия: 30% шанс двойного урона';
      if (this.unitType === 'ARCHER')  this.abilities.level2 = 'Сквозной выстрел: поражает второго за целью';
      if (this.unitType === 'MAGE')    this.abilities.level2 = 'Огненный шар: урон по области 2x2';
    }
    if (this.level === 3) {
      if (this.unitType === 'WARRIOR') this.abilities.level3 = 'Несокрушимость: при HP<30% защита +50%';
      if (this.unitType === 'ARCHER')  this.abilities.level3 = 'Шквальный огонь: каждые 3 атаки 3 стрелы';
      if (this.unitType === 'MAGE')    this.abilities.level3 = 'Воскрешение: 25% шанс, 50% HP';
    }
    this._justUpgradedUntil = Date.now() + 600;
  }
}

export default BaseUnit;