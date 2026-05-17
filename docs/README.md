# DAID — DnD AI System

Game DnD full-stack. AI membaca rules via RAG sebelum setiap action, narasi di-stream token-by-token ke semua client via WebSocket.

## Quick Start

```bash
make setup    # Clone 5e SRD (931 markdown files)
make up       # Start MySQL + Qdrant + auto-seed + backend
# Buka http://localhost:3000
```

## Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | Three.js + Vanilla HTML overlay |
| Realtime | Socket.io (NestJS Gateway) |
| Backend | NestJS |
| Agent | LangChain JS + DeepSeek `deepseek-v4-flash` |
| SQL DB | MySQL 8.0 (SRD entries) |
| Vector DB | Qdrant (RAG rules + world) |
| Infra | Docker Compose |

## Source of Truth

| File | Isi |
|------|-----|
| [architecture.md](architecture.md) | Struktur project, stack decisions |
| [game-modes.md](game-modes.md) | DM Mode, Autopilot, Command System |
| [srd-pipeline.md](srd-pipeline.md) | SRD → MySQL → Qdrant pipeline |
| [data-schemas.md](data-schemas.md) | Player, Enemy, World, Session JSON schemas |
| [combat-rules.md](combat-rules.md) | Initiative, HP=0, death saves, conditions |
| [agent.md](agent.md) | LangChain config, streaming, decision flow |
| [websocket.md](websocket.md) | WebSocket events, Gateway skeleton |
| [frontend.md](frontend.md) | HTML structure, Three.js MapScene, overlay |
| [rest-api.md](rest-api.md) | NestJS REST endpoints |
| [scripts.md](scripts.md) | ingest_rules, sync_world, seed-db |
