/**
 * CommandInput.js — Command input bar with autocomplete
 */

const COMMANDS = [
  { cmd: '/atk', desc: 'Serang target', usage: '/atk [target]' },
  { cmd: '/spell', desc: 'Cast spell', usage: '/spell [nama] [target]' },
  { cmd: '/ask', desc: 'Tanya DM', usage: '/ask [pertanyaan]' },
  { cmd: '/check', desc: 'Skill check', usage: '/check [skill]' },
  { cmd: '/move', desc: 'Pindah lokasi', usage: '/move [lokasi]' },
  { cmd: '/inv', desc: 'Lihat inventory', usage: '/inv' },
  { cmd: '/roll', desc: 'Roll dadu manual', usage: '/roll [dice]' },
  { cmd: '/rest', desc: 'Istirahat', usage: '/rest [short|long]' },
  { cmd: '/event', desc: 'Random event (DM)', usage: '/event' },
  { cmd: '/pause', desc: 'Pause autopilot (Host)', usage: '/pause' },
  { cmd: '/help', desc: 'Tampilkan bantuan', usage: '/help' },
];

const SKILLS = [
  'acrobatics', 'animal_handling', 'arcana', 'athletics',
  'deception', 'history', 'insight', 'intimidation',
  'investigation', 'medicine', 'nature', 'perception',
  'performance', 'persuasion', 'religion', 'sleight_of_hand',
  'stealth', 'survival',
];

export class CommandInput {
  constructor(inputEl, sendBtn) {
    this.input = inputEl;
    this.sendBtn = sendBtn;
    this._onCommand = null;
    this._commandHistory = [];
    this._historyIndex = -1;
    this._init();
  }

  _init() {
    // Send button
    this.sendBtn.addEventListener('click', () => this._send());

    // Enter key
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._send();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._navigateHistory(-1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._navigateHistory(1);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this._autocomplete();
      }
    });

    // Focus input on click anywhere
    document.addEventListener('click', (e) => {
      if (e.target === this.input || e.target === this.sendBtn) return;
      if (e.target.closest('#chat-log') || e.target.closest('#stat-panel') || e.target.closest('#dice-roller')) return;
      // Only auto-focus if not typing in something else
    });
  }

  _send() {
    const text = this.input.value.trim();
    if (!text) return;

    // Handle /help
    if (text === '/help') {
      this._showHelp();
      this.input.value = '';
      return;
    }

    // Add to history
    this._commandHistory.push(text);
    this._historyIndex = this._commandHistory.length;

    if (this._onCommand) {
      this._onCommand(text);
    }

    this.input.value = '';
    this.input.focus();
  }

  _navigateHistory(direction) {
    if (this._commandHistory.length === 0) return;

    this._historyIndex += direction;
    this._historyIndex = Math.max(0, Math.min(this._commandHistory.length - 1, this._historyIndex));

    this.input.value = this._commandHistory[this._historyIndex];
  }

  _autocomplete() {
    const text = this.input.value.trim();
    if (!text.startsWith('/')) return;

    const matching = COMMANDS.filter(c => c.cmd.startsWith(text));
    if (matching.length === 1) {
      this.input.value = matching[0].cmd + ' ';
    }
  }

  _showHelp() {
    // Dispatch a custom event that ChatLog can pick up,
    // or just use the system message pattern
    const helpText = COMMANDS.map(c => `  ${c.cmd.padEnd(12)} ${c.desc}`).join('\n');
    if (this._onCommand) {
      // Send as system message via a special convention
      this._onCommand(`/ask Show available commands:\n${helpText}`);
    }
  }

  /** Register command callback */
  onCommand(callback) {
    this._onCommand = callback;
  }
}
