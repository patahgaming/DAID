# Agent: LangChain + DeepSeek

## Config (`config/langchain.config.js`)

```javascript
const { ChatOpenAI } = require('@langchain/openai');

function getLLM() {
  return new ChatOpenAI({
    modelName: 'deepseek-v4-flash',
    openAIApiKey: process.env.DEEPSEEK_API_KEY,
    configuration: { baseURL: 'https://api.deepseek.com/v1' },
    temperature: 0.7,
    streaming: true,
  });
}
```

## Decision Flow

```
Command: "/atk goblin_a"
    │
    ▼
action.chain.js
    ├─ Parse → { action: "melee_attack", target: "goblin_a" }
    ├─ Search Qdrant "dnd_rules" (threshold 0.75)
    │
    ├─ Rules found?
    │   ├─ YES → attack.tool.js → engine/combat/attack.js
    │   │         → rollDice(20) + STR mod vs target AC
    │   │         → update encounter.json + player JSON
    │   │         → streamNarration(result) → WS tokens
    │   │
    │   └─ NO  → unexpected.prompt → DeepSeek stream
    │             → log ke events.json
    │
    ▼
WS emit: narration_token (stream) → narration_end → state_update
```

## Tools

| Tool | File | Fungsi |
|------|------|--------|
| `attackTool` | `tools/attack.tool.js` | Resolve melee/ranged/spell attack |
| `spellTool` | `tools/spell.tool.js` | Cast spell (damage/heal/condition) |
| `skillCheckTool` | `tools/skill_check.tool.js` | Ability check vs DC |
| `restTool` | `tools/rest.tool.js` | Short/long rest recovery |
| `worldQueryTool` | `tools/world_query.tool.js` | Query world base + state |

## Chains

| Chain | File | Fungsi |
|-------|------|--------|
| `action.chain` | `chains/action.chain.js` | Command parser + router → tools |
| `narrator.chain` | `chains/narrator.chain.js` | Streaming narration via DeepSeek |
| `event.chain` | `chains/event.chain.js` | Random event generator |

## Prompt Templates

| Prompt | File | Deskripsi |
|--------|------|-----------|
| Narrator | `prompts/narrator.prompt.js` | Narasi dramatis 2-4 kalimat, detail sensorik |
| Event | `prompts/event.prompt.js` | Random event dengan judul + deskripsi |
| Unexpected | `prompts/unexpected.prompt.js` | Fallback saat rules tidak ditemukan |

## Streaming

```javascript
const { getLLM } = require('../../../config/langchain.config');
const { ChatPromptTemplate } = require('@langchain/core/prompts');

async function streamNarration(input, onToken) {
  const llm = getLLM();
  const prompt = ChatPromptTemplate.fromTemplate(narratorPrompt);
  const chain = prompt.pipe(llm);
  const stream = await chain.stream(input);
  let full = '';
  for await (const chunk of stream) {
    full += chunk;
    if (onToken) onToken(chunk);
  }
  return full;
}
```
