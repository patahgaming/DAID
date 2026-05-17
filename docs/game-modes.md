# Game Modes

## DM Mode

- 1 human DM mengendalikan sesi
- AI bertindak **hanya saat DM trigger** (`/roll goblin_a atk`, `/npc react`)
- Pemain command → DM putuskan → DM trigger AI jika perlu

## Autopilot Mode

- AI menjalankan seluruh peran DM otomatis
- Host sebagai safety: bisa `/pause`, `/restart`, `/override`, boleh ikut main

## Command System

| Command | Permission | Fungsi |
|---------|-----------|--------|
| `/atk [target]` | Player | Serangan melee/ranged |
| `/spell [nama] [target]` | Player | Cast spell |
| `/ask [teks]` | Player | Tanya ke DM (human atau AI) |
| `/move [lokasi]` | Player | Pindah lokasi |
| `/check [skill]` | Player | Skill check |
| `/inv` | Player | Lihat inventory |
| `/roll [dice]` | Player | Manual roll, contoh `/roll d20+3` |
| `/rest [short\|long]` | Player | Rest untuk recover |
| `/roll [target] atk` | DM only | Roll serangan musuh/NPC |
| `/npc [id] react` | DM only | Trigger reaksi NPC via AI |
| `/event` | DM only | Generate random event |
| `/pause` | Host only | Pause autopilot |
| `/restart` | Host only | Reset AI state |
| `/override [teks]` | Host only | Override narasi AI |
