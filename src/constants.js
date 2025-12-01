export const UNIT_TYPES = {
  WARRIOR: { type: 'WARRIOR', health: 100, damage: 15, attackRange: 1, cost: 2 },
  ARCHER:  { type: 'ARCHER',  health: 60,  damage: 20, attackRange: 3, cost: 3 },
  MAGE:    { type: 'MAGE',    health: 50,  damage: 25, attackRange: 2, cost: 4 },
  ASSASSIN:{ type: 'ASSASSIN',health: 45,  damage: 35, attackRange: 1, cost: 4 },
  HEALER:  { type: 'HEALER',  health: 80,  damage: 8,  attackRange: 3, cost: 3 },
  TANK:    { type: 'TANK',    health: 150, damage: 12, attackRange: 1, cost: 4 }
};

export const ROWS = 10;
export const COLS = 5;

export const PHASE = {
  PREP: 'Подготовка',
  BATTLE: 'Бой'
};

export const MAX_LEVEL = 3;