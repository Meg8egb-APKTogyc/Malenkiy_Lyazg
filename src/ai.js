import { UNIT_TYPES, MAX_LEVEL } from 'constants';
import { AUGMENTS } from './ui/augments.js';

export class AIPlayer {
  constructor(game) {
    this.game = game;
  }

  makeTurn() {
    // Buy random units until elixir runs out or shop empty
    let tries = 10;
    while (tries-- > 0 && this.game.opponentElixir > 0 && this.game.shopAI.availableUnits.length) {
      const unit = this.buyRandomUnit();
      if (!unit) break;
      const placed = this.placeRandomUnit(unit);
      if (!placed) break;
    }
    // reset attack timers when AI finishes placement (safety)
    this.game.gameBoard.getAllUnits().forEach(u => { u._nextAttackAt = Date.now(); });
  }

  makeHiddenTurn() {
    // Покупаем доступные типы, приоритет — апгрейд, если тип уже есть и ниже максимума.
    // Это соблюдает правило: у бота на поле по одному юниту каждого типа, но покупка дубликатов улучшает существующих.
    const pool = [...this.game.shopAI.availableUnits];
    // простая стратегия: пытаться покупать, пока хватает эликсира и есть варианты
    for (const type of pool) {
      if (this.game.opponentElixir < type.cost) continue;
      if (!this.game.shopAI.canBuyUnit(this.game, 'ai', type)) continue;

      const res = this.game.shopAI.buyUnit(type, 'ai', this.game);
      if (!res) continue;
      this.game.opponentElixir -= type.cost;

      // если это апгрейд — размещать не нужно
      if (res.upgraded) continue;

      // если это новый юнит (тип отсутствовал) — запланировать размещение
      this.placeUnitStrategically(res.unit);
    }
  }

  getMissingUnitTypes() {
    const have = new Set(
      this.game.gameBoard.getAllUnits()
        .filter(u => u.owner === 'ai')
        .map(u => u.unitType)
    );
    const maxed = new Set(
      this.game.gameBoard.getAllUnits()
        .filter(u => u.owner === 'ai' && u.level >= MAX_LEVEL)
        .map(u => u.unitType)
    );
    // also include pending placements
    for (const p of this.game.pendingAIUnits) have.add(p.unit.unitType);
    const list = [];
    for (const t of this.game.shopAI.availableUnits) {
      if (!have.has(t.type) && !maxed.has(t.type)) list.push(t);
    }
    return list;
  }

  placeUnitStrategically(unit) {
    const isBackline = unit.attackRange > 1;
    const targetCol = this.pickBestColumn(isBackline);
    if (isBackline) this.placeInRowFromBack(targetCol, 9, unit);
    else this.placeInRowFromFront(targetCol, 5, unit);
  }

  pickBestColumn(forBackline) {
    // analyze last known player layout (previous round start snapshot)
    const snap = this.game.roundStartSnapshot || [];
    const counts = Array(5).fill(0);
    for (const s of snap) {
      if (s.owner === 'player') counts[s.c] += 1;
    }
    // backline prefers columns with fewer enemies, frontline prefers more
    if (forBackline) {
      let best = 0, bestVal = Infinity;
      for (let c = 0; c < 5; c++) if (counts[c] < bestVal) { bestVal = counts[c]; best = c; }
      return best;
    } else {
      let best = 0, bestVal = -1;
      for (let c = 0; c < 5; c++) if (counts[c] > bestVal) { bestVal = counts[c]; best = c; }
      return best;
    }
  }

  placeInRowFromFront(col, startRow, unit) {
    for (let r = startRow; r < 10; r++) {
      if (this.tryPlace(unit, r, col)) return;
    }
    // fallback anywhere in AI half
    const spot = this.pickRandomAIEmptyCell();
    if (spot) this.game.pendingAIUnits.push({ unit, r: spot.r, c: spot.c });
  }

  placeInRowFromBack(col, startRow, unit) {
    for (let r = startRow; r >= 5; r--) {
      if (this.tryPlace(unit, r, col)) return;
    }
    const spot = this.pickRandomAIEmptyCell();
    if (spot) this.game.pendingAIUnits.push({ unit, r: spot.r, c: spot.c });
  }

  tryPlace(unit, r, c) {
    const key = `${r},${c}`;
    const used = new Set(this.game.pendingAIUnits.map(p => `${p.r},${p.c}`));
    if (r >= 5 && r < 10 && c >= 0 && c < 5 && this.game.gameBoard.isCellEmpty(r, c) && !used.has(key)) {
      this.game.pendingAIUnits.push({ unit, r, c });
      return true;
    }
    return false;
  }

  pickRandomAIEmptyCell() {
    const used = new Set(this.game.pendingAIUnits.map(p => `${p.r},${p.c}`));
    const cells = this.game.gameBoard.getAIHalf().filter(({ r, c }) => this.game.gameBoard.isCellEmpty(r, c) && !used.has(`${r},${c}`));
    if (!cells.length) return null;
    return cells[Math.floor(Math.random() * cells.length)];
  }

  buyRandomUnit() {
    const pool = this.game.shopAI.availableUnits;
    if (!pool.length) return null;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!this.game.shopAI.canAfford(this.game.opponentElixir, pick.cost)) return null;
    if (!this.game.shopAI.canBuyUnit(this.game, 'ai', pick)) return null;
    const unit = this.game.shopAI.buyUnit(pick, 'ai', this.game);
    if (unit) this.game.opponentElixir -= pick.cost;
    return unit && !unit.upgraded ? unit.unit : null;
  }

  placeRandomUnit(unit) {
    const cells = this.game.gameBoard.getAIHalf().slice();
    // shuffle
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    for (const { r, c } of cells) {
      if (this.game.gameBoard.isCellEmpty(r, c)) {
        return this.game.gameBoard.placeUnit(unit, r, c);
      }
    }
    return false;
  }

  chooseRandomAbility(unitType) {
    const set = AUGMENTS[unitType] || [];
    const taken = new Set((this.game.gameBoard.getAllUnits()
      .filter(u => u.unitType === unitType && u.owner === 'ai')
      .flatMap(u => u.appliedAugments || [])).map(a => a.key));
    const pool = set.filter(opt => !taken.has(opt.key));
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }
}