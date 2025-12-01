import { ROWS, COLS, PHASE } from 'constants';
import { MAX_LEVEL } from 'constants';
import { selectedShopUnit, selectedUnitForMove, setSelectedUnitForMove, clearSelectedUnitForMove, clearSelectedShopUnit } from './uiState.js';
import { AUGMENTS } from './augments.js';

export function setupBoardInteractions(game, els, renderHUDCb, renderShopCb) {
  const { boardEl, statusMsgEl, unitPanelEl } = els;

  boardEl.addEventListener('click', (e) => {
    const cell = e.target.closest('.cell'); if (!cell) return;
    onCellClick(game, els, parseInt(cell.dataset.row, 10), parseInt(cell.dataset.col, 10), renderHUDCb, renderShopCb);
  });

  window.addEventListener('ui:unitClick', (e) => {
    const unit = e.detail?.unit;
    if (!unit) return;
    if (!game.isBattlePhase && unit.owner === 'player' && unit.isNewUnit) {
      setSelectedUnitForMove(unit);
      statusMsgEl.textContent = `Выбран для перемещения: ${unit.unitType}. Переместите на свободную клетку.`;
    } else if (!game.isBattlePhase && unit.owner === 'player' && !unit.isNewUnit) {
      statusMsgEl.textContent = 'Расстановка зафиксирована';
    }
    showUnitPanel(unitPanelEl, unit);
  });

  window.addEventListener('ui:unitHover', (e) => {
    const { unit, on } = e.detail || {};
    if (!unit) return;
    console.log('ui:unitHover event', unit.unitType, 'lvl', unit.level, 'on=', on);
    if (game.isBattlePhase) return;
    if (on) {
      game.gameBoard.highlightRange(unit);
      showUnitPanel(unitPanelEl, unit);

      const ghosts = game.lastOpponentLayout || [];
      if (ghosts.length) {
        const mockUnits = ghosts.map(g => ({
          owner: 'ai',
          unitType: g.type,
          positionX: g.r,
          positionY: g.c,
          isAlive: true
        }));
        const targetInfo = unit.selectTargetFromList(mockUnits);
        if (targetInfo?.unit) {
          game.gameBoard.highlightTargetCell(targetInfo.unit.positionX, targetInfo.unit.positionY);
        }
      }
    } else {
      game.gameBoard.clearRange();
      // optionally hide panel on leave
      // hideUnitPanel(unitPanelEl);
    }
  });

  document.addEventListener('click', (e) => {
    const panelClicked = e.target.closest('#unitPanel');
    const unitClicked = e.target.closest('.unit');
    if (!panelClicked && !unitClicked) hideUnitPanel(unitPanelEl);
  });

  game.gameBoard.setContainer(boardEl);
  game.gameBoard.renderBoard();
}

function onCellClick(game, els, r, c, renderHUDCb, renderShopCb) {
  const { statusMsgEl } = els;
  if (game.isBattlePhase) return;

  if (selectedUnitForMove) {
    if (!selectedUnitForMove.isNewUnit) { statusMsgEl.textContent = 'Расстановка зафиксирована'; return; }
    if (r >= 5) { statusMsgEl.textContent = 'Перемещение только в верхней половине.'; return; }
    if (!game.gameBoard.isCellEmpty(r, c)) { statusMsgEl.textContent = 'Клетка занята.'; return; }
    const ok = game.gameBoard.moveUnit(selectedUnitForMove, r, c);
    if (ok) {
      statusMsgEl.textContent = 'Юнит перемещён.';
      clearSelectedUnitForMove();
      game.gameBoard.clearRange();
      // game.gameBoard.renderBoard();
      game.gameBoard.scheduleUpdate(r, c);
    }
    return;
  }

  if (r >= 5) return;
  if (!selectedShopUnit) return;

  const existingUnitsOfType = game.gameBoard.getAllUnits().filter(
    u => u.owner === 'player' && u.unitType === selectedShopUnit.type
  );
  const willUpgrade = existingUnitsOfType.some(u => u.level < MAX_LEVEL);

  if (!willUpgrade) {
    if (!game.gameBoard.isCellEmpty(r, c)) {
      statusMsgEl.textContent = 'Клетка занята.';
      return;
    }
  }

  if (!game.playerShop.canAfford(game.playerElixir, selectedShopUnit.cost)) {
    statusMsgEl.textContent = 'Недостаточно эликсира.';
    return;
  }

  const result = game.playerShop.buyUnit(selectedShopUnit, 'player', game);
  if (result) {
    game.playerElixir -= selectedShopUnit.cost;
    if (result.pendingUpgrade) {
      // Unified augment modal is already triggered by the shop/merge logic.
      clearSelectedShopUnit();
      statusMsgEl.textContent = 'Выберите усиление для слияния.';
      renderHUDCb();
      renderShopCb();
      return;
    }

    if (result.upgraded) {
      statusMsgEl.textContent = 'Улучшение +1 уровень';
      clearSelectedShopUnit();
      // game.gameBoard.renderBoard();
      game.gameBoard.scheduleUpdate(result.unit.positionX, result.unit.positionY);
      renderHUDCb();
      renderShopCb();
      return;
    }

    game.gameBoard.placeUnit(result.unit, r, c);
    clearSelectedShopUnit();
    statusMsgEl.textContent = 'Юнит размещён.';
    // game.gameBoard.renderBoard();
    game.gameBoard.scheduleUpdate(r, c);
    renderHUDCb();
    renderShopCb();
  }
}

function showUnitPanel(unitPanelEl, unit) {
  if (!unitPanelEl) return;
  unitPanelEl.querySelector('.u-type').textContent = unit.unitType;
  unitPanelEl.querySelector('.u-owner').textContent = unit.owner === 'player' ? 'Игрок' : 'Бот';
  unitPanelEl.querySelector('.u-hp').textContent = `${Math.max(0, unit.health)}/${unit.maxHealth}`;
  unitPanelEl.querySelector('.u-dmg').textContent = `${unit.damage}`;
  unitPanelEl.querySelector('.u-rng').textContent = `${unit.attackRange}`;
  unitPanelEl.querySelector('.u-lvl').textContent = `${unit.level}`;
  const abEl = unitPanelEl.querySelector('.u-ability');
  if (abEl) {
    const augList = (unit.appliedAugments || []).map(a => (a.icon ? `${a.icon} ${a.name}` : a.name));
    if (augList.length) {
      abEl.textContent = augList.join(', ');
    } else if (unit.ability) {
      const set = (AUGMENTS[unit.unitType] || []);
      const found = set.find(o => o.key === unit.ability);
      const warriorMap = { taunt: 'Вызов', healing: 'Перевязка', counterattack: 'Контратака' };
      const display = found ? `${found.icon ? found.icon + ' ' : ''}${found.name}` : (unit.unitType === 'WARRIOR' && warriorMap[unit.ability] ? warriorMap[unit.ability] : unit.ability);
      abEl.textContent = display;
    } else {
      abEl.textContent = '—';
    }
  }
  unitPanelEl.classList.add('visible');
}

function hideUnitPanel(unitPanelEl) {
  if (unitPanelEl) unitPanelEl.classList.remove('visible');
}