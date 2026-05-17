# Architecture

## Stack Decisions

| Layer | Teknologi | Alasan |
|-------|-----------|--------|
| Frontend | Three.js + Vanilla HTML overlay | Ringan, semua device, no build step |
| Realtime | Socket.io (NestJS Gateway) | WebSocket — chat antar player + command streaming |
| Backend | NestJS | API + WS Gateway + state |
| Auth | JWT + bcrypt | Stateless auth via Bearer token, password hashing |
| Agent | LangChain JS | Orchestrator: tools, chains, streaming |
| LLM | DeepSeek `deepseek-v4-flash` | Narasi + random event, lebih murah dari GPT-4 |
| SQL DB | MySQL 8.0 | accounts, rooms, room_players, srd_entries |
| Vector DB | Qdrant | Rules RAG + world data |
| World | Azgaar FMG | One-time JSON export, immutable |
| Infra | Docker Compose | MySQL + Qdrant + backend di container |

## MySQL Tables

```
accounts          rooms              room_players       srd_entries
├─ id             ├─ id              ├─ id              ├─ id
├─ username       ├─ code (8-char)   ├─ room_id ───┐   ├─ category
├─ email          ├─ host_id ─────┐  ├─ player_id ─┐│   ├─ entry_name
├─ password       ├─ name         │  └─ joined_at   ││   ├─ title
├─ role           ├─ mode         │                 ││   └─ content
├─ created_at     ├─ status       │  FK: room_id ───┘│
└─ last_login     ├─ max_players  │  FK: player_id ──┘
                  ├─ location     │
                  ├─ created_at   │  FK: host_id ─────┘
                  └─ started_at   │
```

## Auth Flow

```
Register          Login               Authenticated
───────          ─────              ──────────────
POST /auth       POST /auth         All subsequent
/register         /login             requests carry
  │                 │                Authorization:
  ▼                 ▼                Bearer <token>
bcrypt hash      Verify password
  │               │
  ▼               ▼
INSERT INTO      Sign JWT           Gateway:
accounts         { userId,          client.handshake
                 username, role }     .auth.token
                   │                  → verify →
                   ▼                  client.data.user
                 Return token
                 + user profile
```

## Room Flow

```
Host                          Player
────                          ──────
POST /rooms → code ABCD1234
                              GET /rooms/ABCD1234 (lihat room info)
                              POST /rooms/ABCD1234/join
                                → INSERT room_players
                                → WS emit room:player_joined
                              (repeat untuk tiap player)

POST /rooms/ABCD1234/start
  → status = 'playing'
  → create session state
  → WS emit room:started { roomCode, sessionId }

Semua player sekarang kirim
command via WS room:join → room
  game:command { sessionId, command }
```

## Project Structure

```
/project-root
├── /app
│   ├── /frontend          # Three.js + vanilla HTML
│   │   ├── index.html
│   │   ├── main.js
│   │   ├── scenes/        # MapScene.js (2D ortho zoom)
│   │   ├── overlay/       # ChatLog, StatPanel, DiceRoller, CommandInput
│   │   └── socket/        # client.js
│   ├── /backend           # NestJS
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── src/
│   │       ├── main.ts
│   │       ├── app.module.ts
│   │       └── modules/
│   │           ├── auth/       # AuthController, AuthService, JwtGuard
│   │           ├── rooms/      # RoomsController, RoomsService
│   │           ├── game/       # GameController, GameService
│   │           ├── gateway/    # GameGateway (Socket.io)
│   │           ├── agent/      # AgentService → LangChain
│   │           ├── state/      # StateService (session baca/tulis)
│   │           └── world/      # WorldService
│   ├── /agent             # LangChain tools, chains, prompts
│   │   ├── tools/         # attack, spell, skill_check, rest, world_query
│   │   ├── chains/        # action, narrator, event
│   │   └── prompts/       # narrator, event, unexpected
│   ├── /engine            # Game mechanics
│   │   ├── combat/        # attack, defense, conditions
│   │   ├── rules/         # parser (Qdrant), validator
│   │   └── utils/         # dice, modifiers
│   └── /state
│       └── session/{sessionId}/
├── /config                # qdrant, langchain, app
├── /data
│   ├── /srd-5e-2024/      # 5e SRD markdown (931 files)
│   ├── /players/
│   ├── /enemies/
│   ├── /world/
│   └── /rules/chunks/
├── /scripts
│   ├── /seed-db/          # Dockerfile, seed.js, init.sql
│   ├── ingest_rules.js
│   └── sync_world.js
├── /docs                  # Source of truth
├── .env / .env.example
├── Makefile
└── docker-compose.yml
```
