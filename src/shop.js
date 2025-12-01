import { UNIT_TYPES } from 'constants';
import { Warrior, Archer, Mage, Assassin, Healer, Tank } from 'unit';
import { MAX_LEVEL } from 'constants';
import { AUGMENTS } from './ui/augments.js';
import { showUpgradeModal, getAbilityNames } from './ui/augments.js';

const TYPES = Object.values(UNIT_TYPES);

export class Shop {
  constructor() {
    this.availableSlots = 3;
    this.refreshTokens = 3;
    this.availableUnits = []; // array of type objects
    this.refreshShop();
  }

  refreshShop(game = null, owner = 'player') {
    if (this.refreshTokens <= 0) return;
    this.refreshTokens--;
    this.availableUnits = [];

    // base pool
    let availableTypes = TYPES.slice();

    // deck restriction
    if (game) {
      const deck = owner === 'player' ? (game.playerDeck || []) : (game.aiDeck || []);
      if (Array.isArray(deck) && deck.length) {
        availableTypes = availableTypes.filter(t => deck.includes(t.type));
      }
    }

    // filter out maxed types (for the specific owner)
    if (game) {
      const ownerUnits = game.gameBoard.getAllUnits().filter(u => u.owner === owner);
      availableTypes = availableTypes.filter(unitType => {
        const unitsOfType = ownerUnits.filter(u => u.unitType === unitType.type);
        const hasMaxLevel = unitsOfType.some(u => u.level >= 3);
        return !hasMaxLevel;
      });
    }

    for (let i = 0; i < this.availableSlots && availableTypes.length > 0; i++) {
      const randomIndex = Math.floor(Math.random() * availableTypes.length);
      this.availableUnits.push(availableTypes[randomIndex]);
      availableTypes.splice(randomIndex, 1);
    }
  }

  canAfford(elixir, cost) {
    return elixir >= cost;
  }

  canBuyUnit(game, owner, unitTypeObj) {
    const existingUnits = game.gameBoard.getAllUnits().filter(
      u => u.owner === owner && u.unitType === unitTypeObj.type
    );
    if (existingUnits.length === 0) return true;
    const anyBelowMax = existingUnits.some(u => u.level < MAX_LEVEL);
    return anyBelowMax;
  }

  buyUnit(unitTypeObj, owner, game) {
    const existing = game?.gameBoard.getAllUnits().filter(u => u.owner === owner && u.unitType === unitTypeObj.type) || [];
    const upgradable = existing.find(u => u.level < MAX_LEVEL);
    if (upgradable) {
      const idx = this.availableUnits.findIndex(u => u.type === unitTypeObj.type);
      if (idx === -1) return null;
      this.availableUnits.splice(idx, 1);
      if (owner === 'ai') {
        const choice = game?.opponentAI?.chooseRandomAbility(unitTypeObj.type) || (AUGMENTS[unitTypeObj.type] || [])[Math.floor(Math.random() * (AUGMENTS[unitTypeObj.type] || []).length)];
        if (choice) {
          upgradable.augment = { key: choice.key, name: choice.name, icon: choice.icon, desc: choice.desc };
          upgradable.appliedAugments = upgradable.appliedAugments || [];
          upgradable.appliedAugments.push({ key: choice.key, name: choice.name, icon: choice.icon, desc: choice.desc });
          upgradable.ability = choice.key;
          upgradable.chosenAbility = choice.key;
        }
        upgradable.upgrade();
        return { unit: upgradable, upgraded: true };
      }
      // player path: pending upgrade + show modal with ability names (if defined)
      upgradable.pendingUpgrade = true;
      const names = getAbilityNames(unitTypeObj.type);
      showUpgradeModal(upgradable, names);
      return { unit: upgradable, upgraded: false, pendingUpgrade: true };
    }
    const idx = this.availableUnits.findIndex(u => u.type === unitTypeObj.type);
    if (idx === -1) return null;
    let unitInstance = null;
    if (unitTypeObj.type === 'WARRIOR') unitInstance = new Warrior(owner);
    else if (unitTypeObj.type === 'ARCHER') unitInstance = new Archer(owner);
    else if (unitTypeObj.type === 'MAGE') unitInstance = new Mage(owner);
    else if (unitTypeObj.type === 'ASSASSIN') unitInstance = new Assassin(owner);
    else if (unitTypeObj.type === 'HEALER')   unitInstance = new Healer(owner);
    else if (unitTypeObj.type === 'TANK')     unitInstance = new Tank(owner);
    if (!unitInstance) return null;
    unitInstance.isNewUnit = owner === 'player';
    this.availableUnits.splice(idx, 1);
    return { unit: unitInstance, upgraded: false };
  }
}