---
name: dnd-ai-system
description: >
  Sistem game Dungeons & Dragons full-stack berbasis AI agent. Three.js frontend,
  NestJS backend + WebSocket, JWT auth + room system (host/player join via code),
  LangChain + DeepSeek streaming, MySQL + Qdrant RAG, combat engine, command system,
  DM/Autopilot mode. Aktifkan saat user menyebut rulebook, world.json, players stat,
  Qdrant, LangChain, WebSocket, combat engine, command system, narasi streaming,
  auth, room, login, register, join, host, atau komponen DnD apapun.
---

# DAID — DnD AI System

Game DnD full-stack. AI membaca rules via RAG, narasi streaming token-by-token via WebSocket.

## Source of Truth

Semua detail dipisah ke file terpisah di `/docs/`:

| File | Isi |
|------|-----|
| [docs/README.md](docs/README.md) | Overview, quick start, stack |
| [docs/architecture.md](docs/architecture.md) | Struktur project, stack decisions |
| [docs/game-modes.md](docs/game-modes.md) | DM Mode, Autopilot, Command System |
| [docs/srd-pipeline.md](docs/srd-pipeline.md) | SRD → MySQL → Qdrant pipeline |
| [docs/data-schemas.md](docs/data-schemas.md) | Player, Enemy, World, Session JSON |
| [docs/combat-rules.md](docs/combat-rules.md) | Initiative, HP=0, death saves, conditions |
| [docs/agent.md](docs/agent.md) | LangChain, tools, chains, prompts, streaming |
| [docs/websocket.md](docs/websocket.md) | WebSocket events, Gateway |
| [docs/frontend.md](docs/frontend.md) | HTML, Three.js MapScene, overlay panels |
| [docs/rest-api.md](docs/rest-api.md) | NestJS REST endpoints |
| [docs/scripts.md](docs/scripts.md) | ingest_rules, sync_world, seed-db |

## Quick Start

```bash
make setup    # Clone 5e SRD (931 markdown files)
make up       # MySQL + Qdrant + auto-seed + backend → http://localhost:3000
```

## Development Status

```
Phase 1 — Foundation                                    [✅ complete]
Phase 2 — Engine (combat, rules, initiative)            [✅ complete]
Phase 3 — Agent + Streaming (LangChain + DeepSeek)      [✅ complete]
Phase 4 — WebSocket Gateway (Socket.io)                 [✅ complete]
Phase 5 — Frontend (Three.js + vanilla overlay)         [✅ complete]
Phase 6 — Game Modes + Polish (world sync, events)      [✅ complete]
```

## File Referensi Cepat

| File | Baca saat |
|------|-----------|
| `config/langchain.config.js` | Setup agent/chains baru |
| `config/qdrant.config.js` | Retrieval atau ingest |
| `.env.example` | Setup environment |
| `docker-compose.yml` | Setup infra |
| `data/world/world_base.json` | Query world data |
| `data/world/world_state.json` | Override world |
| `Makefile` | CLI: setup, up, down, reset-db, clean |
