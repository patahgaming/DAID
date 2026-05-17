# SRD Rules Pipeline

Rules D&D 5e dari [sycarion/5e-2024-SRD](https://github.com/sycarion/5e-2024-SRD) (Markdown). Tidak perlu konversi PDF manual.

## Seeding Flow (first-time auto)

```
make setup → git clone SRD → data/srd-5e-2024/
make up
  → MySQL starts + init.sql (schema)
  → init-db container: seed.js scan 931 .md → INSERT ke MySQL
  → backend starts
```

## MySQL Schema

### `srd_entries`

| Kolom | Type | Deskripsi |
|-------|------|-----------|
| `id` | INT PK | Auto increment |
| `category` | VARCHAR(50) | Folder: Classes, Spells, Monsters, … |
| `entry_name` | VARCHAR(255) | Nama file tanpa `.md` |
| `title` | VARCHAR(255) | Heading `#` pertama |
| `content` | LONGTEXT | Seluruh isi markdown |
| `created_at` | TIMESTAMP | Waktu insert |

### `srd_seed_status`

| Kolom | Type | Deskripsi |
|-------|------|-----------|
| `id` | INT PK | Auto increment |
| `seed_key` | VARCHAR(100) UNIQUE | Key unik (e.g. `srd_5e_2024_md`) |
| `seeded_at` | TIMESTAMP | Waktu seed selesai |

## Query Contoh

```sql
-- Semua spell
SELECT id, entry_name, title FROM srd_entries WHERE category = 'Spells';

-- Full-text search
SELECT entry_name, title FROM srd_entries
WHERE MATCH(content) AGAINST('fireball' IN NATURAL LANGUAGE MODE);

-- Satu monster
SELECT * FROM srd_entries WHERE category = 'Monsters' AND entry_name = 'Goblin';
```

## Reset & Re-seed

```bash
make reset-db    # hapus volume MySQL
make up          # auto re-seed
```
