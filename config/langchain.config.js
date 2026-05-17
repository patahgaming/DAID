const { ChatOpenAI } = require('@langchain/openai');

let _llm = null;

/** Get or create the LLM instance (lazy init — won't crash on import) */
function getLLM() {
  if (!_llm) {
    _llm = new ChatOpenAI({
      modelName: process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash',
      openAIApiKey: process.env.DEEPSEEK_API_KEY,
      configuration: {
        baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
      },
      temperature: 0.7,
      streaming: true,
    });
  }
  return _llm;
}

module.exports = { getLLM };
