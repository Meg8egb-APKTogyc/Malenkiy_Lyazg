import { MAX_LEVEL } from 'constants';
import { AUGMENTS } from '../ui/augments.js';
import { showUpgradeModal, getAbilityNames } from '../ui/augments.js';

export function tryMerge(board, unit) {
  const all = board.getAllUnits().filter(u => u.unitType === unit.unitType && u.owner === unit.owner);
  if (all.length >= 2 && unit.level < MAX_LEVEL) {
    const rem = all.find(u => u !== unit);
    if (rem && rem.positionX != null && rem.positionY != null) board.removeUnitAt(rem.positionX, rem.positionY);

    if (unit.owner === 'ai') {
      const choice = (AUGMENTS[unit.unitType] || [])[Math.floor(Math.random() * (AUGMENTS[unit.unitType] || []).length)];
      if (choice) {
        unit.augment = { key: choice.key, name: choice.name, icon: choice.icon, desc: choice.desc };
        unit.appliedAugments = unit.appliedAugments || [];
        unit.appliedAugments.push({ key: choice.key, name: choice.name, icon: choice.icon, desc: choice.desc });
        unit.ability = choice.key;
        unit.chosenAbility = choice.key;
      }
      unit.upgrade();
      console.log('Level updated:', unit.level);
      board.renderBoard();
    } else {
      // player: upgrade immediately, then choose augment
      unit.upgrade();
      console.log('Level updated:', unit.level);
      board.renderBoard();
      const names = getAbilityNames(unit.unitType);
      showUpgradeModal(unit, names);
    }
  }
}