/**
 * Event Chain — agent/chains/event.chain.js
 *
 * Generates random D&D events (weather, encounters, NPC actions, world changes).
 */

const { getLLM } = require('../../../config/langchain.config');
const { ChatPromptTemplate } = require('@langchain/core/prompts');
const { StringOutputParser } = require('@langchain/core/output_parsers');
const { eventPrompt } = require('../prompts/event.prompt');

/**
 * Generate a random event
 * @param {Object} context - { location, worldContext, recentEvents, partyLevel }
 * @param {Function} onToken - Streaming callback
 * @returns {Promise<{ title: string, narration: string }>}
 */
async function generateEvent(context = {}, onToken) {
  const llm = getLLM();
  const prompt = ChatPromptTemplate.fromTemplate(eventPrompt);
  const chain = prompt.pipe(llm).pipe(new StringOutputParser());

  const stream = await chain.stream({
    location: context.location || 'a mysterious land',
    worldContext: context.worldContext || 'A world of magic and danger.',
    recentEvents: (context.recentEvents || []).join(', ') || 'none',
    partyLevel: context.partyLevel || 1,
  });

  let full = '';
  for await (const chunk of stream) {
    full += chunk;
    if (onToken) onToken(chunk);
  }

  // Try to extract title from first line
  const lines = full.split('\n').filter(Boolean);
  const title = lines[0]?.replace(/^#+\s*/, '').trim() || 'Random Event';

  return { title, narration: full };
}

module.exports = { generateEvent };
