# REST API

Base URL: `http://localhost:3000`

All endpoints require JWT (`Authorization: Bearer <token>`) except `/auth/register` and `/auth/login`.

## Auth (`/auth`)

| Method | Path | Auth | Deskripsi |
|--------|------|------|-----------|
| `POST` | `/auth/register` | No | Register new account |
| `POST` | `/auth/login` | No | Login, returns JWT |
| `POST` | `/auth/logout` | Yes | Invalidate token |
| `GET` | `/auth/me` | Yes | Get current user profile |

### Register
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"aric","email":"aric@example.com","password":"secret123"}'
```

### Login (returns JWT)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"aric","password":"secret123"}'
# Response: { "token": "eyJhbG...", "user": { "id":1, "username":"aric", "role":"player" } }
```

### Me
```bash
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

## Rooms (`/rooms`)

| Method | Path | Permission | Deskripsi |
|--------|------|------------|-----------|
| `POST` | `/rooms` | host | Create room → returns `code` |
| `GET` | `/rooms/:code` | any | Get room by code (join screen) |
| `POST` | `/rooms/:code/join` | player | Join room by code |
| `POST` | `/rooms/:code/leave` | player | Leave room |
| `POST` | `/rooms/:code/start` | host | Start game (lobby → playing) |
| `PATCH` | `/rooms/:code/mode` | host | Switch mode (dm/autopilot) |
| `POST` | `/rooms/:code/kick/:userId` | host | Kick player |
| `DELETE` | `/rooms/:code` | host | Delete room |

### Create Room (Host)
```bash
curl -X POST http://localhost:3000/rooms \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Ironholm Siege","mode":"dm","maxPlayers":4}'
# Response: { "id":1, "code":"ABCD1234", "name":"Ironholm Siege", ... }
```

### Join Room (Player)
```bash
curl -X POST http://localhost:3000/rooms/ABCD1234/join \
  -H "Authorization: Bearer $TOKEN"
```

### Start Game (Host)
```bash
curl -X POST http://localhost:3000/rooms/ABCD1234/start \
  -H "Authorization: Bearer $TOKEN"
# → Creates session state → emits room:started via WebSocket
```

## Game (`/game`) — All require JWT

| Method | Path | Deskripsi |
|--------|------|-----------|
| `POST` | `/game/command` | Execute game command |
| `GET` | `/game/state/:sessionId` | Get session state |
| `PATCH` | `/game/state/:sessionId` | Update session state |
| `GET` | `/game/players/:id` | Get player by ID |
| `PATCH` | `/game/players/:id` | Update player |
| `GET` | `/game/enemies/:id` | Get enemy by ID |
| `GET` | `/game/session` | List all sessions |
| `POST` | `/game/session` | Create new session |
| `GET` | `/game/world/location/:id` | Get location (merged base + state) |
| `POST` | `/game/world/event` | Trigger random event |
| `GET` | `/game/world/svg` | Serve world.svg |
| `PATCH` | `/game/world/state` | Update world state |

### Execute Command (with JWT)
```bash
curl -X POST http://localhost:3000/game/command \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"ses_001","playerId":"player_1","command":"/atk goblin_scout"}'
```
