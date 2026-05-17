/**
 * Narrator Chain — agent/chains/narrator.chain.js
 *
 * Generates dramatic D&D narration from mechanical results, streaming token-by-token.
 */

const { getLLM } = require('../../../config/langchain.config');
const { ChatPromptTemplate } = require('@langchain/core/prompts');
const { StringOutputParser } = require('@langchain/core/output_parsers');
const { narratorPrompt } = require('../prompts/narrator.prompt');

/**
 * Stream narration tokens via callback
 * @param {Object} input - { worldContext, situation, mechanicsResult }
 * @param {Function} onToken - Callback for each token
 * @returns {Promise<string>} Full narration text
 */
async function streamNarration(input, onToken) {
  const llm = getLLM();
  const prompt = ChatPromptTemplate.fromTemplate(narratorPrompt);
  const chain = prompt.pipe(llm).pipe(new StringOutputParser());

  const stream = await chain.stream({
    worldContext: input.worldContext || 'Unknown realm',
    situation: input.situation || 'An adventurer acts.',
    mechanicsResult: JSON.stringify(input.mechanicsResult || {}, null, 2),
  });

  let full = '';
  for await (const chunk of stream) {
    full += chunk;
    if (onToken) onToken(chunk);
  }

  return full;
}

/**
 * Generate narration (non-streaming) for simple cases
 */
async function generateNarration(input) {
  const llm = getLLM();
  const prompt = ChatPromptTemplate.fromTemplate(narratorPrompt);
  const chain = prompt.pipe(llm).pipe(new StringOutputParser());

  const result = await chain.invoke({
    worldContext: input.worldContext || 'Unknown realm',
    situation: input.situation || 'An adventurer acts.',
    mechanicsResult: JSON.stringify(input.mechanicsResult || {}, null, 2),
  });

  return result;
}

module.exports = { streamNarration, generateNarration };
