import { Injectable } from '@nestjs/common';
const { parseCommand, executeAction } = require('../../../../agent/chains/action.chain');
const { streamNarration } = require('../../../../agent/chains/narrator.chain');

@Injectable()
export class AgentService {
  /**
   * Execute a command string and return the result with narration.
   * Supports streaming narration tokens via callback.
   */
  async executeCommand(command: string, context: any, onToken?: (token: string) => void) {
    // Parse the command
    const parsed = parseCommand(command);

    // Execute the action
    const result = await executeAction(parsed, context);

    // If successful and has narrative context, generate narration
    if (result.success && result.narrativeContext) {
      try {
        const narration = await streamNarration(
          {
            worldContext: context.worldContext
              ? JSON.stringify(context.worldContext).substring(0, 1000)
              : 'A world of magic and danger.',
            situation: `${context.player?.name || 'Adventurer'} uses command: ${command}`,
            mechanicsResult: result.narrativeContext,
          },
          onToken || (() => {}),
        );
        result.narration = narration;
      } catch (err) {
        // If LLM fails, use a fallback narration
        result.narration = `The action was ${result.narrativeContext?.hit ? 'successful' : 'attempted'}.`;
      }
    }

    return result;
  }

  /** Generate narration for a given context (used by gateway) */
  async generateNarration(context: any, onToken?: (token: string) => void) {
    return streamNarration(context, onToken || (() => {}));
  }
}
