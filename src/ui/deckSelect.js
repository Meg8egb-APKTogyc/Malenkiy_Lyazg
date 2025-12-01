export function setupDeckSelect(game, els, renderHUDCb, renderShopCb) {
  // Build modal dynamically once
  let modal = document.getElementById('deckModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'deckModal';
    modal.className = 'deck-modal';
    modal.innerHTML = `
      <div class="deck-card">
        <div class="deck-header">
          <div class="deck-title">Выберите колоду (5 юнитов)</div>
          <div id="deckCounter" class="deck-counter">0/5</div>
        </div>
        <div id="deckGrid" class="deck-grid"></div>
        <div class="deck-actions">
          <button id="deckStartBtn" class="deck-start-btn" disabled>Начать игру</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  const deckGrid = modal.querySelector('#deckGrid');
  const deckCounter = modal.querySelector('#deckCounter');
  const startBtn = modal.querySelector('#deckStartBtn');

  const ICONS = { WARRIOR: '⚔️', ARCHER: '🏹', MAGE: '🔮', ASSASSIN: '🗡️', HEALER: '➕', TANK: '🛡️' };
  const DESCS = {
    WARRIOR: 'Ближний бой, провокация и выживание',
    ARCHER: 'Дальний бой, бонусы к скорости/снайпер',
    MAGE: 'Средняя дистанция, эффекты огня/антихил',
    ASSASSIN: 'Высокий урон, телепорт к слабейшему',
    HEALER: 'Лечение союзников, щиты от исцеления',
    TANK: 'Высокое здоровье, поглощение урона'
  };
  const TYPES = ['WARRIOR', 'ARCHER', 'MAGE', 'ASSASSIN', 'HEALER', 'TANK'];

  function renderGrid(selected = []) {
    deckGrid.innerHTML = '';
    TYPES.forEach(type => {
      const item = document.createElement('div');
      item.className = 'deck-item';
      if (selected.includes(type)) item.classList.add('selected');
      if (selected.length >= 5 && !selected.includes(type)) item.classList.add('disabled');
      item.dataset.type = type;
      item.innerHTML = `
        <div class="deck-icon">${ICONS[type]}</div>
        <div class="deck-meta">
          <div class="deck-name">${type}</div>
          <div class="deck-desc">${DESCS[type]}</div>
        </div>
      `;
      item.addEventListener('click', () => {
        const idx = selected.indexOf(type);
        if (idx >= 0) selected.splice(idx, 1);
        else if (selected.length < 5) selected.push(type);
        deckCounter.textContent = `${selected.length}/5`;
        startBtn.disabled = selected.length !== 5;
        renderGrid(selected);
      });
      deckGrid.appendChild(item);
    });
    deckCounter.textContent = `${selected.length}/5`;
    startBtn.disabled = selected.length !== 5;
  }

  // AI preset decks
  const AI_DECKS = [
    // агрессивная
    ['ASSASSIN', 'ARCHER', 'MAGE', 'WARRIOR', 'ASSASSIN'],
    // защитная
    ['TANK', 'HEALER', 'WARRIOR', 'ARCHER', 'TANK'],
    // сбалансированная
    ['WARRIOR', 'ARCHER', 'MAGE', 'HEALER', 'TANK'],
  ];

  function open() {
    renderGrid([]);
    modal.classList.add('visible');
  }

  function close() {
    modal.classList.remove('visible');
  }

  startBtn.onclick = () => {
    // collect selected
    const selected = [];
    deckGrid.querySelectorAll('.deck-item.selected').forEach(el => selected.push(el.dataset.type));
    if (selected.length !== 5) return;
    game.playerDeck = selected.slice();

    // pick AI deck randomly and normalize to unique allowed types for shop filtering
    const aiPick = AI_DECKS[Math.floor(Math.random() * AI_DECKS.length)];
    game.aiDeck = aiPick.slice();

    close();

    // Refresh shops limited by decks and begin preparation
    game.playerShop.refreshTokens = 3;
    game.shopAI.refreshTokens = 3;
    game.playerShop.refreshShop(game, 'player');
    game.shopAI.refreshShop(game, 'ai');
    renderShopCb();
    renderHUDCb();
    game.startPreparation();
  };

  // open at app start and on game reset
  open();
  window.addEventListener('game:gameReset', () => {
    open();
  });
}