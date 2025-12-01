import { Game } from 'game';
import { renderShop, setupShopControls } from './ui/shopView.js';
import { setupBoardInteractions } from './ui/boardInteractions.js';
import { renderHUD, setupGameEventHandlers, lockUI } from './ui/hud.js';
import { setupAugmentModal } from './ui/augments.js';
import { setupDeckSelect } from './ui/deckSelect.js';

const game = new Game();
window.game = game;

// DOM refs
const boardEl = document.getElementById('board');
const roundEl = document.getElementById('round');
const playerScoreEl = document.getElementById('playerScore');
const opponentScoreEl = document.getElementById('opponentScore');
const playerElixirEl = document.getElementById('playerElixir');
const shopSlotsEl = document.getElementById('shopSlots');
const refreshBtn = document.getElementById('refreshBtn');
const refreshTokensEl = document.getElementById('refreshTokens');
const startBattleBtn = document.getElementById('startBattleBtn');
const statusMsgEl = document.getElementById('statusMsg');
const battleLogEl = document.getElementById('battleLog');
const unitPanelEl = document.getElementById('unitPanel');
const resultOverlayEl = document.getElementById('resultOverlay');
const resultTitleEl = document.getElementById('resultTitle');
const newGameBtn = document.getElementById('newGameBtn');
const opponentGhostNote = document.getElementById('opponentGhostNote');
const augmentModalEl = document.getElementById('augmentModal');

// Aggregate elements object for modules
const els = {
  boardEl,
  roundEl,
  playerScoreEl,
  opponentScoreEl,
  playerElixirEl,
  shopSlotsEl,
  refreshBtn,
  refreshTokensEl,
  startBattleBtn,
  statusMsgEl,
  battleLogEl,
  unitPanelEl,
  resultOverlayEl,
  resultTitleEl,
  newGameBtn,
  opponentGhostNote,
  augmentModalEl,
};

// Initial renders and wiring
renderHUD(game, els);
const renderShopCb = () => renderShop(game, els);
const renderHUDCb = () => renderHUD(game, els);

setupGameEventHandlers(game, els, renderShopCb);
setupShopControls(game, els, renderShopCb, renderHUDCb);
setupAugmentModal(game, els, renderHUDCb, renderShopCb);
setupBoardInteractions(game, els, renderHUDCb, renderShopCb);

// Start prep will be triggered after deck selection
game.gameBoard.setContainer(boardEl);
game.gameBoard.renderBoard();
renderShopCb();

// Deck selection setup (shows modal and starts game after selection)
setupDeckSelect(game, els, renderHUDCb, renderShopCb);