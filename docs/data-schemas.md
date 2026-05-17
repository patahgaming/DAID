# Data Schemas

## MySQL Tables (Auth + Room System)

### `accounts`

```sql
CREATE TABLE accounts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50)  NOT NULL UNIQUE,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,          -- bcrypt hash
  role       ENUM('player','host','admin') DEFAULT 'player',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP NULL,
  INDEX idx_username (username),
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### `rooms`

```sql
CREATE TABLE rooms (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(8)  NOT NULL UNIQUE,   -- 8-char uppercase, no 0/O/I/L
  host_id     INT         NOT NULL,
  name        VARCHAR(100) NOT NULL,
  mode        ENUM('dm','autopilot') DEFAULT 'dm',
  status      ENUM('lobby','playing','finished') DEFAULT 'lobby',
  max_players TINYINT     DEFAULT 6,
  location    VARCHAR(100) DEFAULT 'ironholm_gate',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at  TIMESTAMP NULL,
  FOREIGN KEY (host_id) REFERENCES accounts(id) ON DELETE CASCADE,
  INDEX idx_code (code),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### `room_players`

```sql
CREATE TABLE room_players (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  room_id   INT NOT NULL,
  player_id INT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id)   REFERENCES rooms(id)    ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES accounts(id) ON DELETE CASCADE,
  UNIQUE KEY uq_room_player (room_id, player_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Room Code Generation

8 karakter uppercase, exclude ambiguous chars (`0`, `O`, `I`, `L`):

```javascript
const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ123456789';
function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}
```

Collision check: regenerate jika code sudah ada di DB.

## Player (`/data/players/player_N.json`)

```json
{
  "id": "player_1",
  "name": "Aric Stoneblade",
  "class": "Fighter",
  "level": 3,
  "stats": {
    "hp": { "current": 28, "max": 35 },
    "mana": { "current": 0, "max": 0 },
    "ac": 16,
    "str": 16, "dex": 12, "con": 14,
    "int": 10, "wis": 11, "cha": 8
  },
  "conditions": [],
  "conditionTimers": {},
  "inventory": [
    { "id": "longsword_plus1", "name": "Longsword +1", "qty": 1 }
  ],
  "gold": 45,
  "xp": 900
}
```

## Enemy/NPC (`/data/enemies/enemy_N.json`)

```json
{
  "id": "goblin_scout",
  "name": "Goblin Scout",
  "type": "enemy",
  "level": 1,
  "stats": {
    "hp": { "current": 8, "max": 8 },
    "ac": 13,
    "str": 8, "dex": 14, "con": 10, "int": 8, "wis": 8, "cha": 8
  },
  "actions": [
    {
      "id": "scimitar",
      "name": "Scimitar",
      "type": "melee",
      "attackBonus": 4,
      "damage": "1d6+2",
      "damageType": "slashing"
    }
  ],
  "conditions": [],
  "xpReward": 50,
  "loot": [{ "id": "gold", "qty": "1d6", "chance": 1.0 }]
}
```

## World Base (`/data/world/world_base.json`)

Azgaar FMG export — immutable.

```json
{
  "format": "azgaar_fmg",
  "features": [
    { "id": "ironholm", "name": "Ironholm", "type": "city", "population": 5000 }
  ]
}
```

## World State (`/data/world/world_state.json`)

Mutable delta story.

```json
{
  "lastUpdated": "ses_001",
  "locations": {
    "veldrath": { "status": "destroyed", "reason": "Dibakar Morghast", "session": 3 }
  },
  "npcs": {
    "aldric_merchant": { "status": "dead", "killedBy": "players", "session": 2 }
  },
  "factions": {
    "thieves_guild": { "playerRelation": "enemy", "changedSession": 4 }
  },
  "activeEvents": []
}
```

**Dua Layer Strategy**: `world_base.json` immutable + `world_state.json` delta. Merge saat query — `state.locations[id]` override `base.features[id]`.

## Session State (`/app/state/session/{id}/game.state.json`)

```json
{
  "sessionId": "ses_001",
  "roomId": 1,
  "roomCode": "ABCD1234",
  "mode": "dm",
  "phase": "combat",
  "round": 2,
  "turn": 4,
  "initiativeOrder": ["player_1", "goblin_a", "player_2"],
  "currentActor": "player_1",
  "location": "ironholm_gate",
  "hostId": 1
}
```

## Azgaar Export Strategy

| Step | Action | File |
|------|--------|------|
| 1 | Save → `.map` | `world.map` — backup untuk edit ulang |
| 2 | Export JSON | `data/world/world_base.json` — immutable |
| 3 | Export SVG | `data/world/world.svg` — Three.js |
