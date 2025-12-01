import { ROWS, COLS } from 'constants';

export function renderBoard(board) {
  const el = board.container; if (!el) return;
  if (el.children.length === ROWS * COLS) { board.flushUpdates(); return; }
  el.innerHTML = '';

  // cleanup expired death effects
  const now = Date.now();
  board.deathEffects = board.deathEffects.filter(e => e.until > now);

  // prepare ghost map
  const ghostKey = (r, c) => `${r},${c}`;
  const ghostMap = {};
  if (board.ghostsVisible && board.opponentGhosts?.length) {
    for (const g of board.opponentGhosts) ghostMap[ghostKey(g.r, g.c)] = g;
  }

  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = document.createElement('div');
    cell.className = `cell ${r < 5 ? 'player-cell' : 'ai-cell'}`;
    cell.dataset.row = r; cell.dataset.col = c;
    const u = board.grid[r][c];

    if (u) {
      // target hint
      if (u.currentTarget && u.currentTarget.positionX != null) {
        const dx = u.currentTarget.positionX - u.positionX;
        const dy = u.currentTarget.positionY - u.positionY;
        const arrow = dx !== 0 ? (dx > 0 ? '⬇️' : '⬆️') : (dy > 0 ? '➡️' : '⬅️');
        const hint = document.createElement('div');
        hint.className = 'unit-target';
        hint.textContent = arrow;
        cell.appendChild(hint);
      }

      const d = document.createElement('div');
      const iconMap = { WARRIOR: '⚔️', ARCHER: '🏹', MAGE: '🔥', ASSASSIN: '🗡️', HEALER: '❤️', TANK: '🛡️' };
      const ownerClass = u.owner === 'player' ? 'player-unit' : 'ai-unit';

      const teleportClass = (u._teleportUntil && now < u._teleportUntil) ? 'teleport' : '';
      const healFxClass = (u._healedUntil && now < u._healedUntil) ? 'heal-fx' : '';
      const shieldAuraClass = (u._shieldUntil && now < u._shieldUntil) ? 'aura-shield' : '';

      d.className = `unit ${ownerClass} ${u.unitType} ${teleportClass} ${healFxClass} ${shieldAuraClass}`;
      d.textContent = iconMap[u.unitType] || '●';
      d.dataset.owner = u.owner; d.dataset.type = u.unitType; d.dataset.level = String(u.level);
      d.dataset.row = String(u.positionX); d.dataset.col = String(u.positionY);

      // augment icon
      if (u.augment?.icon) {
        const aug = document.createElement('div');
        aug.className = `unit-augment ${u.owner === 'ai' ? 'ai' : 'player'}`;
        aug.textContent = u.augment.icon;
        aug.title = `${u.augment.name}${u.augment.desc ? `: ${u.augment.desc}` : ''}`;
        d.appendChild(aug);
      }

      // status badges
      const addBadge = (cls, icon, title) => {
        const b = document.createElement('div');
        b.className = `status-badge ${cls}`;
        b.textContent = icon; b.title = title; d.appendChild(b);
      };
      if (u._tauntUntil && now < u._tauntUntil) addBadge('status-taunt','🛡️',`Вызов: ${Math.ceil((u._tauntUntil - now)/1000)}с`);
      if (u._sniperUntil && now < u._sniperUntil) addBadge('status-sniper','🎯',`Снайпер: ${Math.ceil((u._sniperUntil - now)/1000)}с`);
      if (u._speedBuffs && u._speedBuffs.filter(b=>b.until>now).length) {
        const active = u._speedBuffs.filter(b=>b.until>now);
        addBadge('status-speed',`⚡x${active.length}`,`Скорость: ${Math.max(...active.map(b=>Math.ceil((b.until-now)/1000)))}с (стаки ${active.length})`);
      }
      if (u._shieldUntil && now < u._shieldUntil) addBadge('status-shield','🛡️',`Щит: ${Math.ceil((u._shieldUntil - now)/1000)}с`);
      if (u._wallShieldUntil && now < u._wallShieldUntil) addBadge('status-shield','🧱',`Защита стены: ${Math.ceil((u._wallShieldUntil - now)/1000)}с`);
      if (u._healShield && u._healShield > 0) addBadge('status-shield','🛡️+',`Щит лечения: ${u._healShield}`);
      if (u._poison && now < u._poison.until) addBadge('status-poison','☠️',`Яд: ${Math.ceil((u._poison.until - now)/1000)}с`);
      if (u._burnUntil && now < u._burnUntil) addBadge('status-burn','🔥',`Горение: ${Math.ceil((u._burnUntil - now)/1000)}с`);
      if (u._antihealUntil && now < u._antihealUntil) addBadge('status-antiheal','🚫❤️',`Антихил: ${Math.ceil((u._antihealUntil - now)/1000)}с`);

      // lock badge
      if (!u.isNewUnit && board.showLocks) {
        const lock = document.createElement('div'); lock.className = 'lock-badge'; lock.textContent = '🔒';
        d.appendChild(lock); d.title = 'Расстановка зафиксирована';
      }

      // health
      const healthWrap = document.createElement('div'); healthWrap.className = 'unit-health';
      const healthBar = document.createElement('div'); healthBar.className = 'health-bar';
      const hpPct = Math.max(0, Math.min(100, (u.health / u.maxHealth) * 100)); healthBar.style.width = `${hpPct}%`;
      healthWrap.appendChild(healthBar);

      // level stars
      const lvl = document.createElement('div');
      lvl.className = 'unit-level' + ((u._justUpgradedUntil && now < u._justUpgradedUntil) ? ' upgraded' : '');
      const stars = u.level >= 3 ? '★★★' : (u.level === 2 ? '★★☆' : (u.level === 1 ? '★☆☆' : '☆☆☆'));
      lvl.dataset.stars = stars;
      d.appendChild(lvl);

      // tooltip
      const tgt = u.currentTarget;
      const tgtInfo = tgt ? `; Цель: ${tgt.unitType} (${tgt.positionX},${tgt.positionY})` : '';
      const statsTitle = `Тип: ${u.unitType} Lv${u.level}; HP: ${Math.max(0, u.health)}/${u.maxHealth}; DMG: ${u.damage}; RNG: ${u.attackRange}${tgtInfo}`;
      const abilities = [u.abilities.level1, u.abilities.level2, u.abilities.level3].filter(Boolean).join(' • ');
      const effects = [];
      if (u._tauntUntil && now < u._tauntUntil) effects.push(`Вызов ${Math.ceil((u._tauntUntil - now)/1000)}с`);
      if (u._sniperUntil && now < u._sniperUntil) effects.push(`Снайпер ${Math.ceil((u._sniperUntil - now)/1000)}с`);
      const speedStacks = (u._speedBuffs || []).filter(bf => bf.until > now);
      if (speedStacks.length) effects.push(`Скорость x${speedStacks.length} до ${Math.max(...speedStacks.map(bf => Math.ceil((bf.until - now)/1000)))}с`);
      if (u._burnUntil && now < u._burnUntil) effects.push(`Горение ${Math.ceil((u._burnUntil - now)/1000)}с`);
      if (u._antihealUntil && now < u._antihealUntil) effects.push(`Антихил ${Math.ceil((u._antihealUntil - now)/1000)}с`);
      const effectStr = effects.length ? `; Эффекты: ${effects.join(', ')}` : '';
      const fullTitle = abilities ? `${statsTitle}; Способности: ${abilities}${effectStr}` : `${statsTitle}${effectStr}`;
      if (u.isNewUnit) d.title = fullTitle;
      if (!u.isNewUnit && board.showLocks) d.title = 'Расстановка зафиксирована';

      d.addEventListener('click', () => {
        try { window.dispatchEvent(new CustomEvent('ui:unitClick', { detail: { unit: u } })); } catch {}
      });
      d.addEventListener('mouseenter', () => {
        console.log('hover on', u.unitType, '@', u.positionX, u.positionY, 'lvl', u.level);
        try { window.dispatchEvent(new CustomEvent('ui:unitHover', { detail: { unit: u, on: true } })); } catch {}
      });
      d.addEventListener('mouseleave', () => {
        console.log('hover off', u.unitType, '@', u.positionX, u.positionY, 'lvl', u.level);
        try { window.dispatchEvent(new CustomEvent('ui:unitHover', { detail: { unit: u, on: false } })); } catch {}
      });

      cell.appendChild(d);
      cell.appendChild(healthWrap);
    } else {
      const eff = board.deathEffects.find(e => e.r === r && e.c === c);
      if (eff) { const fx = document.createElement('div'); fx.className = 'death-fx'; fx.textContent = '💥'; cell.appendChild(fx); }
    }

    // ghost
    const ghost = ghostMap[ghostKey(r, c)];
    if (ghost) {
      const ghostEl = document.createElement('div');
      ghostEl.className = 'ghost-unit';
      const iconMap = { WARRIOR: '⚔️', ARCHER: '🏹', MAGE: '🔥' };
      ghostEl.textContent = iconMap[ghost.type] || (ghost.type === 'WARRIOR' ? '⚔️' : ghost.type === 'ARCHER' ? '🏹' : '🔥');
      cell.appendChild(ghostEl);
    }

    el.appendChild(cell);
  }

  // Bind the updateCell method to the instance (thin wrapper delegates here)
  board.updateCell = (r, c, when = Date.now()) => updateCell(board, r, c, when);
}

export function updateCell(board, r, c, now = Date.now()) {
  const { COLS } = awaitConstants();
  const cell = board.container?.children[r * COLS + c]; if (!cell) return;
  cell.innerHTML = '';
  const u = board.grid[r][c];
  if (u) {
    const d = document.createElement('div');
    const iconMap = { WARRIOR:'⚔️', ARCHER:'🏹', MAGE:'🔥', ASSASSIN:'🗡️', HEALER:'❤️', TANK:'🛡️' };
    d.className = `unit ${u.owner === 'player' ? 'player-unit' : 'ai-unit'} ${u.unitType}`;
    d.textContent = iconMap[u.unitType] || '●';
    d.dataset.owner = u.owner; d.dataset.type = u.unitType; d.dataset.level = String(u.level);
    d.dataset.row = String(r); d.dataset.col = String(c);
    const lvl = document.createElement('div'); lvl.className = 'unit-level';
    const stars = (u.level>=3?'★★★':u.level===2?'★★☆':u.level===1?'★☆☆':'☆☆☆');
    lvl.dataset.stars = stars;
    d.appendChild(lvl);
    const healthWrap = document.createElement('div'); healthWrap.className = 'unit-health';
    const healthBar = document.createElement('div'); healthBar.className = 'health-bar';
    const hpPct = Math.max(0, Math.min(100, (u.health / u.maxHealth) * 100)); healthBar.style.width = `${hpPct}%`;
    healthWrap.appendChild(healthBar);
    cell.appendChild(d); cell.appendChild(healthWrap);
    // restore interactions for hover/info and range
    d.addEventListener('click', () => { window.dispatchEvent(new CustomEvent('ui:unitClick', { detail: { unit: u } })); });
    d.addEventListener('mouseenter', () => { window.dispatchEvent(new CustomEvent('ui:unitHover', { detail: { unit: u, on: true } })); });
    d.addEventListener('mouseleave', () => { window.dispatchEvent(new CustomEvent('ui:unitHover', { detail: { unit: u, on: false } })); });
  } else {
    const eff = board.deathEffects.find(e => e.r === r && e.c === c);
    if (eff) { const fx = document.createElement('div'); fx.className = 'death-fx'; fx.textContent = '💥'; cell.appendChild(fx); }
  }
}

// lightweight helper to access constants without import cycles in dynamic binding
function awaitConstants() {
  // constants are static; just return cached mapping
  return { ROWS: 10, COLS: 5 };
}