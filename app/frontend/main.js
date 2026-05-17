/**
 * main.js — Entry point for DnD AI Frontend
 *
 * Initializes Three.js scene, socket.io connection, and overlay panels.
 */

import { MapScene } from './scenes/MapScene.js';
import { ChatLog } from './overlay/ChatLog.js';
import { StatPanel } from './overlay/StatPanel.js';
import { DiceRoller } from './overlay/DiceRoller.js';
import { CommandInput } from './overlay/CommandInput.js';
import { initSocket } from './socket/client.js';

// ── App State ──
const APP_STATE = {
  sessionId: 'ses_001',
  playerId: 'player_1',
  mode: 'dm', // 'dm' | 'autopilot'
  currentNarration: '',
};

// ── Initialize ──
document.addEventListener('DOMContentLoaded', () => {
  // Three.js map scene
  const mapScene = new MapScene(document.getElementById('canvas-container'));
  mapScene.render();

  // Overlay panels
  const chatLog = new ChatLog(document.getElementById('chat-log'));
  const statPanel = new StatPanel(
    document.getElementById('stat-panel'),
    document.getElementById('hp-bar'),
    document.getElementById('hp-text'),
    document.getElementById('player-name'),
    document.getElementById('ac-text'),
    document.getElementById('level-text'),
    document.getElementById('conditions-container')
  );
  const diceRoller = new DiceRoller(document.getElementById('dice-roller'));
  const commandInput = new CommandInput(
    document.getElementById('command-input'),
    document.getElementById('send-btn')
  );

  // Socket.io
  const socket = initSocket(APP_STATE);

  // Wire up socket events → UI
  socket.on('game:narration_token', ({ token }) => {
    APP_STATE.currentNarration += token;
    chatLog.appendNarrationToken(token);
  });

  socket.on('game:narration_end', ({ full }) => {
    chatLog.finalizeNarration();
    APP_STATE.currentNarration = '';
  });

  socket.on('game:state_update', ({ state }) => {
    if (state) {
      statPanel.updateFromState(state);
    }
  });

  socket.on('game:dice_result', ({ roller, notation, total, rolls }) => {
    chatLog.addMessage({
      type: 'system',
      text: `${roller} rolled ${notation}: ${total} [${rolls.join(', ')}]`,
    });
  });

  socket.on('game:player_update', ({ playerId, changes }) => {
    statPanel.updatePlayer(changes);
  });

  socket.on('chat:message', ({ from, text, type }) => {
    chatLog.addMessage({ from, text, type: type || 'chat' });
  });

  socket.on('game:event', ({ title, narration }) => {
    chatLog.addMessage({ type: 'system', text: `⚡ ${title}` });
    chatLog.addMessage({ type: 'narration', text: narration });
  });

  socket.on('game:error', ({ message }) => {
    chatLog.addMessage({ type: 'error', text: `⚠ ${message}` });
  });

  // Wire up command input → socket
  commandInput.onCommand((command) => {
    if (command.startsWith('/')) {
      socket.emit('game:command', {
        sessionId: APP_STATE.sessionId,
        playerId: APP_STATE.playerId,
        command,
      });
    } else {
      socket.emit('chat:message', {
        sessionId: APP_STATE.sessionId,
        playerId: APP_STATE.playerId,
        text: command,
      });
    }
  });

  // Wire up dice roller → socket
  diceRoller.onRoll((dice) => {
    socket.emit('game:roll', {
      sessionId: APP_STATE.sessionId,
      playerId: APP_STATE.playerId,
      dice,
    });
  });

  // Join session
  socket.emit('session:join', {
    sessionId: APP_STATE.sessionId,
    playerId: APP_STATE.playerId,
  });

  // Fetch initial player data
  fetchPlayerData(APP_STATE.playerId).then(player => {
    if (player) {
      statPanel.updatePlayer(player);
    }
  });

  chatLog.addMessage({ type: 'system', text: '⚔️ Welcome to DnD AI System. Type /help for commands.' });

  console.log('⚔️  DnD AI Frontend ready');
});

// ── Helpers ──
async function fetchPlayerData(playerId) {
  try {
    const res = await fetch(`http://localhost:3000/game/players/${playerId}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.log('Backend not available — using offline mode');
  }
  return null;
}

// Handle window resize
window.addEventListener('resize', () => {
  // Resize will be handled by MapScene
});
