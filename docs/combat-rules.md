# Combat Rules

Default D&D 5e rules. Override via Qdrant jika rules ditemukan di SRD.

## Initiative

- Saat combat dimulai, **semua peserta roll d20 + DEX modifier** otomatis
- Hasilnya diurutkan descending → `initiativeOrder`
- Tie: player menang vs enemy

## HP = 0

### Player

- Masuk kondisi `unconscious`, mulai **Death Saving Throws**
- Tiap turn: roll d20. 10+ = success, <10 = failure
- 3 success → stabil (HP = 1), 3 failure → mati
- Damage saat unconscious = 1 failure (critical = 2 failures)

### Enemy/NPC

- Langsung mati, trigger loot + XP

## Conditions

| Kondisi | Efek |
|---------|------|
| `blinded` | Disadvantage attack, enemy advantage vs kamu |
| `charmed` | Tidak bisa attack charmer |
| `deafened` | Auto-fail perception (hearing) |
| `frightened` | Disadvantage attack + ability check |
| `grappled` | Speed = 0 |
| `incapacitated` | No actions/reactions |
| `invisible` | Advantage on attacks, enemy disadvantage |
| `paralyzed` | Incapacitated + auto-fail STR/DEX save, adjacent attacks = crit |
| `petrified` | Incapacitated + resistance all damage |
| `poisoned` | Disadvantage attack + ability check |
| `prone` | Disadvantage attacks, melee vs you = advantage, ranged = disadvantage |
| `restrained` | Speed = 0, disadvantage attack + DEX save |
| `stunned` | Incapacitated + auto-fail STR/DEX save + enemy advantage |
| `unconscious` | Incapacitated + prone + auto-fail STR/DEX save, adjacent attacks = crit |

## Damage Types

| Type | Contoh |
|------|--------|
| `slashing` | Longsword, scimitar |
| `piercing` | Shortsword, arrow |
| `bludgeoning` | Mace, unarmed |
| `fire` | Fireball, burning hands |
| `cold` | Ice storm, frostbite |
| `lightning` | Lightning bolt |
| `force` | Magic missile |
| `necrotic` | Inflict wounds |
| `radiant` | Guiding bolt |
| `acid` | Acid arrow |
| `poison` | Poison spray |
| `psychic` | Vicious mockery |
| `thunder` | Thunderwave |
