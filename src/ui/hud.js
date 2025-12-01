export function lockUI({ refreshBtn, startBattleBtn, shopSlotsEl, statusMsgEl }, locked) {
  refreshBtn.disabled = locked;
  startBattleBtn.disabled = locked;
  [...shopSlotsEl.querySelectorAll('button')].forEach(b => (b.disabled = locked ? true : b.disabled));
  if (locked) {
    startBattleBtn.textContent = 'Бой идет...';
    statusMsgEl.textContent = 'Бой идет...';
  } else {
    startBattleBtn.textContent = 'Start Battle';
  }
}

export function renderHUD(game, { roundEl, playerScoreEl, opponentScoreEl, playerElixirEl }) {
  roundEl.textContent = String(game.currentRound);
  playerScoreEl.textContent = String(game.playerScore);
  opponentScoreEl.textContent = String(game.opponentScore);
  playerElixirEl.textContent = String(game.playerElixir);
  const totalRounds = 6; // visual progress target
  const pct = Math.min(100, Math.round(((game.currentRound - 1) / totalRounds) * 100));
  const fill = document.getElementById('roundProgressFill');
  if (fill) fill.style.width = `${pct}%`;
}

export function setupGameEventHandlers(game, els, renderShopCb) {
  const { opponentGhostNote } = els;
  window.addEventListener('game:battleStart', () => {
    lockUI(els, true);
    if (opponentGhostNote) opponentGhostNote.style.visibility = 'hidden';
    renderHUD(game, els);
  });

  window.addEventListener('game:battleEnd', (e) => {
    const { winner, matchOver } = e.detail || {};
    lockUI(els, false);
    els.statusMsgEl.textContent = winner === 'player' ? 'Раунд выиграл Игрок.' : 'Раунд выиграл Бот.';
    renderHUD(game, els);
    renderShopCb();
    if (matchOver) {
      els.startBattleBtn.disabled = true;
      els.statusMsgEl.textContent += ' Матч завершён.';
    }
    if (opponentGhostNote) opponentGhostNote.style.visibility = 'visible';
  });

  window.addEventListener('game:gameOver', (e) => {
    const { winner } = e.detail || {};
    els.statusMsgEl.textContent = winner === 'player' ? 'Матч завершён: Победил Игрок.' : 'Матч завершён: Победил Бот.';
    if (els.resultOverlayEl) {
      els.resultTitleEl.textContent = 'Матч завершён';
      els.resultOverlayEl.classList.add('visible');
    }
  });

  window.addEventListener('game:gameReset', () => {
    if (els.resultOverlayEl) els.resultOverlayEl.classList.remove('visible');
    els.statusMsgEl.textContent = '';
    els.startBattleBtn.disabled = false;
    renderHUD(game, els);
    renderShopCb();
    game.gameBoard.renderBoard();
    const t = document.getElementById('toast'); if (t) t.remove();
  });
}