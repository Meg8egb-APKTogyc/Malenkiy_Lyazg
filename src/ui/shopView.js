import { MAX_LEVEL } from 'constants';
import { setSelectedShopUnit, clearSelectedShopUnit } from './uiState.js';

export function renderShop(game, { shopSlotsEl, refreshTokensEl, statusMsgEl }) {
  shopSlotsEl.innerHTML = '';
  refreshTokensEl.textContent = String(game.playerShop.refreshTokens);
  const displayUnits = game.playerShop.availableUnits.filter(t => {
    const playerUnitsOfType = game.gameBoard.getAllUnits().filter(u => u.owner === 'player' && u.unitType === t.type);
    if (playerUnitsOfType.length === 0) return true;
    return playerUnitsOfType.some(u => u.level < MAX_LEVEL);
  });
  displayUnits.forEach(unit => {
    const item = document.createElement('div');
    item.className = 'shop-item';
    const meta = document.createElement('div');
    meta.className = 'meta';
    const chip = document.createElement('span');
    chip.className = `chip ${unit.type}`;
    chip.textContent = unit.type;
    const cost = document.createElement('span');
    cost.className = 'chip';
    cost.textContent = `Cost: ${unit.cost}`;
    meta.append(chip, cost);
    const btn = document.createElement('button');
    btn.className = 'btn';

    const playerUnitsOfType = game.gameBoard.getAllUnits().filter(u => u.owner === 'player' && u.unitType === unit.type);
    const allMaxed = playerUnitsOfType.length > 0 && playerUnitsOfType.every(u => u.level >= MAX_LEVEL);
    const cantAfford = !game.playerShop.canAfford(game.playerElixir, unit.cost);

    btn.textContent = allMaxed ? 'Макс. уровень' : 'Выбрать';
    btn.disabled = game.isBattlePhase || allMaxed || cantAfford;
    if (allMaxed) item.classList.add('disabled');

    btn.addEventListener('click', () => {
      if (game.isBattlePhase) return;
      if (allMaxed) { statusMsgEl.textContent = 'Все юниты этого типа уже на максимальном уровне.'; return; }
      setSelectedShopUnit(unit);
      statusMsgEl.textContent = `Выбран ${unit.type}. Кликните на клетку игрока для размещения или улучшения.`;
    });

    item.append(meta, btn);
    shopSlotsEl.appendChild(item);
  });
}

export function setupShopControls(game, els, renderShopCb, renderHUDCb) {
  const { refreshBtn, statusMsgEl, startBattleBtn } = els;

  refreshBtn.addEventListener('click', () => {
    if (game.isBattlePhase) return;
    if (game.playerShop.refreshTokens <= 0) { statusMsgEl.textContent = 'Нет токенов обновления.'; return; }
    game.playerShop.refreshShop(game);
    renderShopCb();
  });

  startBattleBtn.addEventListener('click', () => {
    if (game.isBattlePhase) return;
    game.gameBoard.clearRange();
    game.gameBoard.toggleOpponentGhosts(false);
    game.startBattle();
    renderHUDCb();
    statusMsgEl.textContent = 'Бой идет...';
    // lock happens in battleStart event
  });

  // Overlay new game
  els.newGameBtn.addEventListener('click', () => {
    game.startNewGame();
    clearSelectedShopUnit();
  });
}