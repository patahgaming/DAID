# Frontend: Vanilla HTML + Three.js

No framework, no build step — buka langsung di browser. File di `app/frontend/`.

## Structure (`index.html`)

```html
<div id="canvas-container"></div>   <!-- Three.js map layer -->
<div id="overlay">                   <!-- UI panels layer -->
  <div id="mode-indicator">DM Mode</div>
  <div id="stat-panel">...</div>     <!-- HP bar, AC, abilities -->
  <div id="chat-log">...</div>       <!-- Chat + narration stream -->
  <div id="command-bar">...</div>    <!-- Input + send button -->
  <div id="dice-roller">...</div>    <!-- Quick d4-d20 buttons -->
</div>
```

## Three.js: 2D Seamless Zoom

`scenes/MapScene.js`:
- Orthographic camera dengan wheel zoom (0.3x – 8x)
- Mouse pan (drag)
- Pinch zoom untuk touch devices
- Location markers (colored dots with glow rings)
- Grid helper sebagai fallback jika SVG belum ada
- Resize handler otomatis

## Overlay Panels

### ChatLog
- `appendNarrationToken(token)` — streaming render per-token
- `finalizeNarration()` — selesaikan stream
- `addMessage({ type, from, text })` — chat biasa
- Auto-scroll ke bawah

### StatPanel
- HP bar dengan color-coded percentage (red → orange → green)
- Conditions tags
- Ability scores display
- `updatePlayer(player)` / `updateHP(current, max)`

### DiceRoller
- Quick buttons: d4, d6, d8, d10, d12, d20
- Click animation
- Emit `game:roll` via WebSocket

### CommandInput
- Enter key to send
- Arrow up/down history navigation
- Tab autocomplete for `/commands`
- `/help` command

## Socket Client (`socket/client.js`)

```javascript
const socket = io('http://localhost:3000', {
  transports: ['websocket', 'polling'],
  reconnection: true,
});
```

Event listeners:
- `game:narration_token` → ChatLog.appendNarrationToken
- `game:narration_end` → ChatLog.finalizeNarration
- `game:state_update` → StatPanel.updateFromState
- `game:dice_result` → ChatLog.addMessage
- `game:player_update` → StatPanel.updatePlayer
- `chat:message` → ChatLog.addMessage
- `game:event` → ChatLog.addMessage
- `game:error` → ChatLog.addMessage (error)

## Future: Preact Migration

Kalau overlay makin kompleks (banyak reactive state), migrasi panel ke **Preact** (3kb, mirip React API):
```html
<script type="module">
  import { h, render, Component } from 'https://cdn.jsdelivr.net/npm/preact@10/dist/preact.module.js';
</script>
```
