/* Facade module after refactor:
   This file now simply re-exports the Board class from src/board/Board.js
   to preserve existing import paths ("board" in the import map).
   Tombstones below indicate what used to live here.
*/

export { Board } from './board/Board.js';

// removed class Board { ... }
// removed function renderBoard() {}
// removed function updateCell() {}
// removed function scheduleUpdate() {}
// removed function flushUpdates() {}
// removed function tryMerge() {}
// removed function clearRange() {}
// removed function highlightRange() {}
// removed function highlightTargetCell() {}
// removed function setOpponentGhosts() {}
// removed function toggleOpponentGhosts() {}