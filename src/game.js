import { Board } from 'board';
import { Shop } from 'shop';
import { PHASE } from 'constants';
import { AIPlayer } from 'ai';
import { Warrior, Archer, Mage, Assassin, Healer, Tank } from 'unit';

export class Game {
  constructor() {
    this.playerScore = 0;
    this.opponentScore = 0;
    this.playerElixir = 10;
    this.opponentElixir = 10;
    this.currentRound = 1;
    this.isBattlePhase = false;

    this.playerDeck = [];
    this.aiDeck = [];

    this.gameBoard = new Board();
    this.playerShop = new Shop();
    this.shopAI = new Shop(); // separate shop for AI
    this.opponentAI = new AIPlayer(this);

    this.phase = PHASE.PREP;
    this.tickHandle = null;
    this.battleInterval = null;
    this.lastOpponentLayout = [];
    this.pendingAIUnits = [];
    this.roundStartSnapshot = [];
    this.playerPurchasesThisRound = new Set();
    this.aiPurchasesThisRound = new Set();
  }

  startPreparation() {
    this.isBattlePhase = false;
    this.phase = PHASE.PREP;
    this.playerShop.refreshTokens = Math.max(this.playerShop.refreshTokens, 1);
    this.shopAI.refreshTokens = Math.max(this.shopAI.refreshTokens, 1);
    // Lock all existing units: they are not "new" anymore
    this.gameBoard.getAllUnits().forEach(u => { u.isNewUnit = false; });
    this.playerPurchasesThisRound.clear();
    this.aiPurchasesThisRound.clear();
    // show last opponent ghosts
    this.gameBoard.setOpponentGhosts(this.lastOpponentLayout || []);
    this.gameBoard.toggleOpponentGhosts(true);
    this.gameBoard.showLocks = true;
    this.gameBoard.renderBoard();
    // Bot auto hidden turn at prep start
    this.aiPreparation();
  }

  aiPreparation() {
    // hidden preparation
    this.pendingAIUnits = [];
    this.opponentAI.makeHiddenTurn();
  }

  endPreparationAndStartBattle() {
    this.startBattle();
  }

  startBattle() {
    // place AI pending units onto the board now (reveal)
    for (const p of this.pendingAIUnits) {
      const u = p.unit;
      u.isNewUnit = false;
      this.gameBoard.placeUnit(u, p.r, p.c);
    }
    // snapshot start positions for resurrection next round
    this.roundStartSnapshot = this.makeSnapshot();
    // hide ghosts on battle start
    this.gameBoard.toggleOpponentGhosts(false);
    this.gameBoard.showLocks = false;

    // Apply start-of-battle augment effects
    this.gameBoard.getAllUnits().forEach(u => {
      // Warrior Taunt: enemies in radius 3 attack him for first 5s
      if (u.unitType === 'WARRIOR' && u.augment?.key === 'WARRIOR_TAUNT') {
        u._tauntUntil = Date.now() + 5000;
        // Immediately force nearby enemies to set him as target (preview of behavior)
        const enemies = this.gameBoard.getAllUnits().filter(e => e.owner !== u.owner && e.isAlive);
        for (const e of enemies) {
          const dist = Math.abs(e.positionX - u.positionX) + Math.abs(e.positionY - u.positionY);
          if (dist <= 3) e.currentTarget = u;
        }
      }
      // Archer Sniper: +2 damage for 5 seconds
      if (u.unitType === 'ARCHER' && u.augment?.key === 'ARCHER_SNIPER') {
        u._sniperUntil = Date.now() + 5000;
      }
      // Tank: start shield for 5s (+3s if unbreakable)
      if (u.unitType === 'TANK') {
        const unbreakable = (u.augment?.key === 'TANK_UNBREAKABLE' || u.ability === 'Unbreakable');
        const extra = unbreakable ? 3000 : 0;
        u._shieldUntil = Date.now() + 5000 + extra;
        const wall = (u.augment?.key === 'TANK_WALL' || u.ability === 'Living Wall');
        if (wall) {
          const allies = this.gameBoard.getAllUnits().filter(a => a.owner === u.owner && a !== u);
          for (const a of allies) {
            const d = Math.abs(a.positionX - u.positionX) + Math.abs(a.positionY - u.positionY);
            if (d <= 1) a._wallShieldUntil = u._shieldUntil;
          }
        }
      }
      // Assassin: mark first strike if Shadow Blade
      if (u.unitType === 'ASSASSIN' && (u.augment?.key === 'ASSASSIN_SHADOW' || u.ability === 'Shadow Blade')) {
        u._firstStrike = true;
      }
      // Reset attack timers for all units at battle start
      u._nextAttackAt = Date.now();
    });

    // Assassin: teleport to weakest enemy at battle start (adjacent free cell)
    const unitsNow = this.gameBoard.getAllUnits();
    const assassins = unitsNow.filter(u => u.unitType === 'ASSASSIN' && u.isAlive);
    const enemiesAll = unitsNow.filter(u => u.isAlive);
    for (const a of assassins) {
      const enemies = enemiesAll.filter(e => e.owner !== a.owner && e.isAlive);
      if (!enemies.length) continue;
      let weakest = enemies[0];
      for (const e of enemies) if (e.health < weakest.health) weakest = e;
      const candidates = [];
      const baseR = weakest.positionX, baseC = weakest.positionY;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r = baseR + dr, c = baseC + dc;
        if (!this.gameBoard.inBounds(r, c)) continue;
        if (dr === 0 && dc === 0) continue;
        if (this.gameBoard.isCellEmpty(r, c)) candidates.push({ r, c });
      }
      if (candidates.length) {
        const spot = candidates[Math.floor(Math.random() * candidates.length)];
        a._teleportUntil = Date.now() + 500; // FX: blink
        this.gameBoard.forceMove(a, spot.r, spot.c);
      }
    }

    this.isBattlePhase = true;
    this.phase = PHASE.BATTLE;
    this.emit('battleStart', {});
    this.battleInterval = setInterval(() => this.updateBattle(), 500);
  }

  updateBattle() {
    const allUnits = this.gameBoard.getAllUnits().filter(u => u.isAlive && u.health > 0);
    allUnits.forEach(u => u.updateBattle(allUnits));
    const result = this.checkBattleEnd();
    if (result) {
      clearInterval(this.battleInterval);
      this.endBattle(result);
      return;
    }
    // this.gameBoard.renderBoard();
    this.gameBoard.flushUpdates();
  }

  checkBattleEnd() {
    const units = this.gameBoard.getAllUnits().filter(u => u.isAlive && u.health > 0);
    const playerUnits = units.filter(u => u.owner === 'player');
    const aiUnits = units.filter(u => u.owner === 'ai');
    if (playerUnits.length === 0 && aiUnits.length === 0) return 'ai';
    if (playerUnits.length === 0) return 'ai';
    if (aiUnits.length === 0) return 'player';
    return null;
  }

  endBattle(winner) {
    this.isBattlePhase = false;

    // Save opponent layout from this finished battle (use snapshot AI positions)
    this.saveOpponentLayoutFromSnapshot();

    // Scoring and elixir rewards
    if (winner === 'player') {
      this.playerScore++;
      this.playerElixir += 8;
      this.opponentElixir += 10;
    } else if (winner === 'ai') {
      this.opponentScore++;
      this.opponentElixir += 8;
      this.playerElixir += 10;
    }

    const matchOver = this.playerScore >= 3 || this.opponentScore >= 3;
    if (matchOver) {
      this.phase = PHASE.PREP;
      this.emit('battleEnd', { winner, matchOver: true });
      this.endGame(winner);
      return;
    }

    this.currentRound++;
    this.resetForNextRound();
    this.gameBoard.renderBoard();
    this.emit('battleEnd', { winner, matchOver: false });
  }

  saveOpponentLayout() {
    // remove: replaced by snapshot-based saver
  }

  resetForNextRound() {
    // Fixed placement: keep all surviving units exactly where they are
    // No grid reset, no repositioning. Only refresh shops/tokens and lock existing units.
    this.isBattlePhase = false;
    this.phase = PHASE.PREP;

    // Remove truly dead units from grid (safety)
    this.gameBoard.getAllUnits().forEach(u => {
      if (!u.isAlive && u.positionX != null && u.positionY != null) {
        this.gameBoard.removeUnitAt(u.positionX, u.positionY);
      }
    });

    // Mark all currently on board as not new (locked for this prep)
    this.gameBoard.getAllUnits().forEach(u => { u.isNewUnit = false; });

    // Rebuild board from round start snapshot, full heal, locked, same positions
    this.gameBoard.reset();
    for (const s of this.roundStartSnapshot) {
      const unit = this.spawnByType(s.type, s.owner);
      this.applyLevel(unit, s.level);
      unit.appliedAugments = (s.appliedAugments || []).slice();
      unit.augment = unit.appliedAugments.length ? unit.appliedAugments[unit.appliedAugments.length - 1] : unit.augment;
      unit.ability = s.ability; unit.chosenAbility = s.chosenAbility;
      unit.isNewUnit = false;
      this.gameBoard.placeUnit(unit, s.r, s.c);
    }

    // token bonus & refresh shops
    this.playerShop.refreshTokens += 3;
    this.shopAI.refreshTokens += 3;
    this.playerShop.refreshShop(this, 'player');
    this.shopAI.refreshShop(this, 'ai');

    // show ghosts of last round (opponent) in prep
    this.gameBoard.setOpponentGhosts(this.lastOpponentLayout || []);
    this.gameBoard.toggleOpponentGhosts(true);
    this.gameBoard.showLocks = true;
    // Bot auto hidden turn for the new prep
    this.aiPreparation();
  }

  newGame() {
    // Stop timers and reset everything
    if (this.battleInterval) clearInterval(this.battleInterval);
    this.playerScore = 0;
    this.opponentScore = 0;
    this.playerElixir = 10;
    this.opponentElixir = 10;
    this.currentRound = 1;
    this.isBattlePhase = false;
    this.phase = PHASE.PREP;
    this.gameBoard.reset();
    this.playerShop.refreshTokens = 3;
    this.shopAI.refreshTokens = 3;
    this.playerShop.refreshShop(this);
    this.shopAI.refreshShop();
    this.pendingAIUnits = [];
    this.roundStartSnapshot = [];
    this.lastOpponentLayout = [];
    this.gameBoard.toggleOpponentGhosts(false);
    this.playerDeck = [];
    this.aiDeck = [];
    this.emit('gameReset', {});
    // enter prep after deck is chosen by UI
    // deckSelect will call startPreparation()
  }

  endGame(winner) {
    if (this.battleInterval) clearInterval(this.battleInterval);
    this.isBattlePhase = false;
    this.emit('gameOver', { winner });
  }

  emit(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent(`game:${name}`, { detail }));
    } catch {}
  }

  // helpers
  makeSnapshot() {
    const snap = [];
    // include all player units currently on board
    this.gameBoard.getAllUnits().forEach(u => {
      snap.push({
        owner: u.owner, type: u.unitType, r: u.positionX, c: u.positionY, level: u.level,
        appliedAugments: (u.appliedAugments || []).slice(),
        ability: u.ability, chosenAbility: u.chosenAbility
      });
    });
    // include AI units that were pending but not yet placed when snapshot taken (safety)
    for (const p of this.pendingAIUnits) {
      if (!snap.find(s => s.owner === 'ai' && s.r === p.r && s.c === p.c)) {
        snap.push({ owner: 'ai', type: p.unit.unitType, r: p.r, c: p.c, level: p.unit.level });
      }
    }
    return snap;
  }

  saveOpponentLayoutFromSnapshot() {
    const ai = this.roundStartSnapshot.filter(s => s.owner === 'ai');
    this.lastOpponentLayout = ai.map(s => ({ type: s.type, r: s.r, c: s.c, level: s.level }));
  }

  spawnByType(type, owner) {
    if (type === 'WARRIOR') return new Warrior(owner);
    if (type === 'ARCHER') return new Archer(owner);
    if (type === 'MAGE') return new Mage(owner);
    if (type === 'ASSASSIN') return new Assassin(owner);
    if (type === 'HEALER')   return new Healer(owner);
    if (type === 'TANK')     return new Tank(owner);
    return null;
  }

  applyLevel(unit, level) {
    if (!unit) return;
    for (let i = 0; i < level; i++) {
      unit.level += 1;
      unit.maxHealth = Math.round(unit.maxHealth * 1.5);
      unit.health = unit.maxHealth;
      unit.damage = Math.round(unit.damage * 1.5);
    }
    unit.health = unit.maxHealth;
  }

  startNewGame() {
    this.newGame();
  }
}