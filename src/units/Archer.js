import BaseUnit from './BaseUnit.js';

export class Archer extends BaseUnit {
  constructor(owner) {
    super(owner);
    this.unitType = 'ARCHER';
    this.health = 60; this.maxHealth = 60;
    this.damage = 20;
    this.attackRange = 3;
    this.cost = 3;
    this.attackCooldownMs = 1200;
    this.abilities.level1 = 'Базовая атака';
  }

  // Archer: farthest target within 7x17 zone (dx<=8, dy<=3). Fallback to farthest overall.
  selectTargetFromList(allUnits) {
    const enemies = allUnits.filter(u => u.owner !== this.owner && u.isAlive);
    if (!enemies.length) return null;

    let farthestInZone = null;
    let maxCheb = -1;

    for (const e of enemies) {
      if (this.canAttackTarget(e)) {
        const d = this.chebyshevDistanceTo(e);
        if (d > maxCheb) { maxCheb = d; farthestInZone = e; }
      }
    }
    if (farthestInZone) return { unit: farthestInZone, distance: maxCheb };

    // fallback: farthest overall by Chebyshev
    for (const e of enemies) {
      const d = this.chebyshevDistanceTo(e);
      if (d > maxCheb) { maxCheb = d; farthestInZone = e; }
    }
    return farthestInZone ? { unit: farthestInZone, distance: maxCheb } : null;
  }
}

export default Archer;