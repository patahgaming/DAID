/**
 * DiceRoller.js — Quick dice buttons (d4-d20)
 */

export class DiceRoller {
  constructor(container) {
    this.container = container;
    this._onRoll = null;
    this._init();
  }

  _init() {
    this.container.addEventListener('click', (e) => {
      const btn = e.target.closest('.dice-btn');
      if (!btn) return;
      const dice = btn.dataset.dice;
      if (dice && this._onRoll) {
        this._onRoll(dice);
        this._animateButton(btn);
      }
    });
  }

  /** Register roll callback */
  onRoll(callback) {
    this._onRoll = callback;
  }

  _animateButton(btn) {
    btn.style.transform = 'scale(0.9)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 100);
  }
}
