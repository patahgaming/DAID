/**
 * StatPanel.js — Player stats display (HP, AC, conditions, abilities)
 */

export class StatPanel {
  constructor(panelEl, hpBarEl, hpTextEl, nameEl, acEl, levelEl, conditionsEl) {
    this.panel = panelEl;
    this.hpBar = hpBarEl;
    this.hpText = hpTextEl;
    this.nameEl = nameEl;
    this.acEl = acEl;
    this.levelEl = levelEl;
    this.conditionsEl = conditionsEl;
  }

  /** Update from a full player object */
  updatePlayer(player) {
    if (!player) return;

    this.nameEl.textContent = player.name || 'Unknown';
    this.levelEl.textContent = player.level || 1;
    this.acEl.textContent = player.stats?.ac || 10;
    this.updateHP(player.stats?.hp?.current || 0, player.stats?.hp?.max || 1);
    this.updateConditions(player.conditions || []);
  }

  /** Update HP display */
  updateHP(current, max) {
    const pct = Math.max(0, Math.min(100, (current / max) * 100));
    this.hpBar.style.width = `${pct}%`;

    // Color changes based on HP
    if (pct <= 25) {
      this.hpBar.style.background = 'linear-gradient(90deg, #c22, #e44)';
    } else if (pct <= 50) {
      this.hpBar.style.background = 'linear-gradient(90deg, #c82, #ea4)';
    } else {
      this.hpBar.style.background = 'linear-gradient(90deg, #c44, #e66)';
    }

    this.hpText.textContent = `${current}/${max}`;
  }

  /** Update conditions display */
  updateConditions(conditions) {
    this.conditionsEl.innerHTML = '';
    for (const cond of conditions || []) {
      const tag = document.createElement('span');
      tag.className = 'condition-tag';
      tag.textContent = cond;
      this.conditionsEl.appendChild(tag);
    }
  }

  /** Update from a state update (partial) */
  updateFromState(state) {
    // Handle state update from server
    if (state.stats?.hp) {
      this.updateHP(state.stats.hp.current, state.stats.hp.max);
    }
    if (state.conditions) {
      this.updateConditions(state.conditions);
    }
  }
}
