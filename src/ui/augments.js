import { clearSelectedShopUnit } from './uiState.js';

export const AUGMENTS = {
  WARRIOR: [
    { key: 'WARRIOR_TAUNT', name: 'Вызов', icon: '🛡️', desc: 'Враги в радиусе 3 атакуют его первые 5 сек.' },
    { key: 'WARRIOR_BANDAGE', name: 'Перевязка', icon: '➕', desc: 'Восстанавливает 30% от полученного урона.' },
    { key: 'WARRIOR_COUNTER', name: 'Контратака', icon: '↩️', desc: 'Возвращает 30% урона атакующему.' },
  ],
  ARCHER: [
    { key: 'ARCHER_SNIPER', name: 'Снайпер', icon: '🎯', desc: '+2 урона на 5 сек в начале раунда.' },
    { key: 'ARCHER_SPEED', name: 'Скорость', icon: '⚡', desc: '+50% к скорости после убийства (стаки).' },
    { key: 'ARCHER_TWO_ARROWS', name: 'Две стрелы', icon: '➹', desc: 'Атакует 2 цели; вторая слабее.' },
  ],
  MAGE: [
    { key: 'MAGE_FIREBALL', name: 'Огненный шар', icon: '🔥', desc: 'Раз в 10 сек урон по области 3x3.' },
    { key: 'MAGE_GASOLINE', name: 'Бензин', icon: '⛽', desc: 'Поджигает врагов на 4 сек, обновляется.' },
    { key: 'MAGE_ANTIHEAL', name: 'Антихил', icon: '🚫❤️', desc: 'Снижает исцеление врага на 35%.' },
  ],
  ASSASSIN: [
    { key: 'ASSASSIN_PHANTOM', name: 'Фантомный удар', icon: '🗡️✨', desc: 'После убийства телепортируется к следующей цели' },
    { key: 'ASSASSIN_POISON',  name: 'Отравленные клинки', icon: '☠️', desc: 'Атаки накладывают яд: 10%/сек в течение 3с' },
    { key: 'ASSASSIN_SHADOW',  name: 'Теневой клинок', icon: '🌑⚔️', desc: 'Первая атака в бою наносит двойной урон' },
  ],
  HEALER: [
    { key: 'HEALER_MASS',   name: 'Массовое исцеление', icon: '💚✨', desc: 'Лечит всех союзников в радиусе 2' },
    { key: 'HEALER_SHIELD', name: 'Щит здоровья', icon: '🛡️➕', desc: 'Лечение даёт щит на 20% от величины' },
    { key: 'HEALER_FAST',   name: 'Ускоренное лечение', icon: '⏩💊', desc: 'Скорость исцеления +40%' },
  ],
  TANK: [
    { key: 'TANK_WALL',        name: 'Живая стена', icon: '🧱🛡️', desc: 'Щит защищает союзников в радиусе 1' },
    { key: 'TANK_RIPOSTE',     name: 'Ответный удар', icon: '↩️🗡️', desc: 'Под щитом отражает 25% урона' },
    { key: 'TANK_UNBREAKABLE', name: 'Несокрушимый', icon: '🕒🛡️', desc: 'Щит длится на 3с дольше' },
  ],
};

// Map English ability names to augment keys per unit type (for new units)
const NAME_TO_KEY = {
  ASSASSIN: {
    'Phantom Strike': 'ASSASSIN_PHANTOM',
    'Poison Blades':  'ASSASSIN_POISON',
    'Shadow Blade':   'ASSASSIN_SHADOW',
  },
  HEALER: {
    'Mass Heal':     'HEALER_MASS',
    'Health Shield': 'HEALER_SHIELD',
    'Fast Heal':     'HEALER_FAST',
  },
  TANK: {
    'Living Wall': 'TANK_WALL',
    'Counter Blow': 'TANK_RIPOSTE',
    'Unbreakable': 'TANK_UNBREAKABLE',
  },
};

export function getAbilityNames(unitType) {
  if (unitType === 'ASSASSIN') return ['Phantom Strike', 'Poison Blades', 'Shadow Blade'];
  if (unitType === 'HEALER')   return ['Mass Heal', 'Health Shield', 'Fast Heal'];
  if (unitType === 'TANK')     return ['Living Wall', 'Counter Blow', 'Unbreakable'];
  // fallback: use augment display names for other types
  const set = AUGMENTS[unitType] || [];
  return set.map(opt => opt.name);
}

let _gameRef = null;
let _elsRef = null;

export function showUpgradeModal(unit, abilityNames) {
  // Close any previous upgrade modal
  document.querySelectorAll('.upgrade-modal').forEach(m => m.remove());

  // filter out already taken abilities
  const takenKeys = new Set((unit.appliedAugments || []).map(a => a.key));
  const takenNames = new Set((unit.appliedAugments || []).map(a => a.name));
  const availableNames = (abilityNames || []).filter(n => {
    const key = (NAME_TO_KEY[unit.unitType] || {})[n];
    return key ? !takenKeys.has(key) : !takenNames.has(n);
  });
  if (!availableNames.length) { unit.pendingUpgrade = false; unit.upgrade(); try { window.game?.gameBoard?.renderBoard(); window.game && window.dispatchEvent(new CustomEvent('ui:postUpgrade')); } catch {} clearSelectedShopUnit(); return; }

  const modal = document.createElement('div');
  modal.className = 'upgrade-modal';
  modal.innerHTML = `
    <div class="modal-content">
      <h3>Выберите усиление для ${unit.unitType}</h3>
      ${(availableNames || []).map(a => `
        <button class="ability-btn" data-ability="${a}">
          ${a}
        </button>
      `).join('')}
    </div>
  `;

  // Apply chosen ability: map English name -> augment key -> attach augment, then upgrade
  modal.querySelectorAll('.ability-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const chosenName = btn.dataset.ability;
      const map = NAME_TO_KEY[unit.unitType] || {};
      const key = map[chosenName];
      if (key) {
        const opt = (AUGMENTS[unit.unitType] || []).find(o => o.key === key);
        if (opt && !(unit.appliedAugments || []).some(a => a.key === opt.key)) {
          unit.augment = { key: opt.key, name: opt.name, icon: opt.icon, desc: opt.desc };
          unit.appliedAugments = unit.appliedAugments || [];
          unit.appliedAugments.push({ key: opt.key, name: opt.name, icon: opt.icon, desc: opt.desc });
        }
      }

      // Store ability name (used by combat logic) and finalize upgrade
      unit.ability = chosenName;
      unit.chosenAbility = chosenName;
      unit.pendingUpgrade = false;
      unit.upgrade(); // ensures stats/level animation are applied

      // Update UI and close
      try {
        window.game?.gameBoard?.renderBoard();
        window.game && window.dispatchEvent(new CustomEvent('ui:postUpgrade'));
      } catch {}
      modal.remove();
      clearSelectedShopUnit();
    });
  });

  // Close on outside click
  modal.addEventListener('click', (e) => {
    if (!e.target.closest('.modal-content')) modal.remove();
  });

  document.body.appendChild(modal);
}

export function setupAugmentModal(game, els, renderHUDCb, renderShopCb) {
  const { augmentModalEl, statusMsgEl } = els;
  _gameRef = game;
  _elsRef = els;

  function openAugmentModal(unit) {
    if (!augmentModalEl) return;
    const optionsWrap = augmentModalEl.querySelector('.am-options');
    const btns = [...optionsWrap.querySelectorAll('.am-btn')];
    const fullSet = AUGMENTS[unit.unitType] || [];
    const takenKeys = new Set((unit.appliedAugments || []).map(a => a.key));
    const set = fullSet.filter(opt => !takenKeys.has(opt.key));
    const titleEl = augmentModalEl.querySelector('.am-title');
    if (titleEl) titleEl.textContent = `Выберите улучшение для ${unit.unitType}`;

    // Если выбирать нечего — просто апгрейдим
    if (!set.length) {
      // No available augments; just refresh UI without changing level (already upgraded on merge)
      statusMsgEl.textContent = 'Доступных усилений нет.';
      game.gameBoard.renderBoard();
      renderHUDCb();
      renderShopCb();
      try { window.dispatchEvent(new CustomEvent('ui:postUpgrade')); } catch {}
      return;
    }

    btns.forEach((btn, i) => {
      const opt = set[i];
      if (!opt) { btn.style.display = 'none'; btn.onclick = null; return; }
      btn.disabled = false;
      btn.style.display = '';
      btn.dataset.key = opt.key;
      btn.textContent = `${opt.icon} ${opt.name}`;
      btn.title = opt.desc;
      btn.onclick = () => {
        if ((unit.appliedAugments || []).some(a => a.key === opt.key)) return; // prevent duplicate
        // Apply chosen augment to the exact unit being upgraded
        unit.augment = { key: opt.key, name: opt.name, icon: opt.icon, desc: opt.desc };
        unit.appliedAugments = unit.appliedAugments || [];
        unit.appliedAugments.push({ key: opt.key, name: opt.name, icon: opt.icon, desc: opt.desc });
        // map to simple ability keys for Warrior; otherwise keep original key
        const simpleAbilityKey = unit.unitType === 'WARRIOR'
          ? (opt.key === 'WARRIOR_TAUNT' ? 'taunt' :
             opt.key === 'WARRIOR_BANDAGE' ? 'healing' :
             opt.key === 'WARRIOR_COUNTER' ? 'counterattack' : opt.key)
          : opt.key;
        unit.ability = simpleAbilityKey;
        unit.chosenAbility = simpleAbilityKey;

        // If merge already upgraded level, do not upgrade again
        if (unit.pendingUpgrade) {
          unit.pendingUpgrade = false;
          unit.upgrade();
        }

        // Close modal, update UI, and continue game
        closeAugmentModal();
        statusMsgEl.textContent = `Выбрано усиление: ${opt.name}.`;
        game.gameBoard.renderBoard();
        renderHUDCb();
        renderShopCb();
        try { window.dispatchEvent(new CustomEvent('ui:postUpgrade')); } catch {}
      };
    });
    augmentModalEl.classList.add('visible');
  }

  function closeAugmentModal() {
    if (augmentModalEl) augmentModalEl.classList.remove('visible');
  }

  window.addEventListener('ui:chooseAugment', (e) => {
    const unit = e.detail?.unit;
    if (!unit) return;
    if (!game.isBattlePhase && unit.owner === 'player') {
      openAugmentModal(unit);
    }
  });

  document.addEventListener('click', (e) => {
    const inside = e.target.closest('.augment-modal .am-card');
    if (!inside && augmentModalEl?.classList.contains('visible')) closeAugmentModal();
  });
}