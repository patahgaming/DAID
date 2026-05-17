# Scripts

## `scripts/ingest_rules.js`

Ingests SRD markdown → Qdrant chunks.

```
source: MySQL srd_entries (via --from-mysql) or direct .md files (via --from-md)
  → chunk text (~500 tokens)
  → embed via embedding model
  → upsert ke Qdrant collection "dnd_rules"
  → simpan chunks ke /data/rules/chunks/*.json
```

```bash
node scripts/ingest_rules.js --from-mysql   # dari MySQL
node scripts/ingest_rules.js --from-md      # dari file langsung
```

## `scripts/sync_world.js`

Syncs world data ke Qdrant.

```
world_base.json + world_state.json
  → merge per location/NPC/faction
  → embed setiap entri
  → upsert ke Qdrant collection "dnd_world"
```

```bash
node scripts/sync_world.js   # jalankan ulang tiap world_state.json diupdate
```

## `scripts/seed-db/`

Auto-seed MySQL saat `docker compose up` pertama kali.

| File | Deskripsi |
|------|-----------|
| `Dockerfile` | Node 20 Alpine container |
| `package.json` | mysql2 dependency |
| `seed.js` | Scan 931 .md → INSERT ke srd_entries |
| `init.sql` | Schema: srd_entries + srd_seed_status |

Flow: MySQL starts → `init.sql` creates tables → `init-db` container runs `seed.js` → marks `srd_seed_status` → exits.

Tidak re-seed jika `srd_seed_status` sudah ada. Reset dengan `make reset-db`.
