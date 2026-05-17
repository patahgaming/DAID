/**
 * ChatLog.js — Chat + narration overlay panel
 */

export class ChatLog {
  constructor(container) {
    this.container = container;
    this.currentNarrationEl = null;
  }

  /**
   * Add a message to the chat log
   * @param {{ type?: string, from?: string, text: string }} msg
   */
  addMessage(msg) {
    const div = document.createElement('div');
    div.className = `msg ${msg.type || 'chat'}`;

    const prefix = msg.from && msg.from !== 'system' && msg.from !== 'you'
      ? `${msg.from}: `
      : '';

    div.textContent = `${prefix}${msg.text}`;
    this.container.appendChild(div);
    this._scrollToBottom();
  }

  /**
   * Append a narration token (streaming)
   */
  appendNarrationToken(token) {
    if (!this.currentNarrationEl) {
      this.currentNarrationEl = document.createElement('div');
      this.currentNarrationEl.className = 'msg narration';
      this.container.appendChild(this.currentNarrationEl);
    }
    this.currentNarrationEl.textContent += token;
    this._scrollToBottom();
  }

  /**
   * Finalize the current streaming narration
   */
  finalizeNarration() {
    this.currentNarrationEl = null;
  }

  /**
   * Clear all messages
   */
  clear() {
    this.container.innerHTML = '';
    this.currentNarrationEl = null;
  }

  _scrollToBottom() {
    this.container.scrollTop = this.container.scrollHeight;
  }
}
