import { Injectable } from '@nestjs/common';
import { AgentService } from '../agent/agent.service';
import { StateService } from '../state/state.service';
import { WorldService } from '../world/world.service';

@Injectable()
export class GameService {
  constructor(
    private readonly agentService: AgentService,
    private readonly stateService: StateService,
    private readonly worldService: WorldService,
  ) {}

  /** Process a game command */
  async processCommand(sessionId: string, playerId: string, command: string) {
    const session = await this.stateService.loadSession(sessionId);
    if (!session) throw new Error(`Session ${sessionId} not found`);

    const player = await this.stateService.loadPlayer(playerId);
    if (!player) throw new Error(`Player ${playerId} not found`);

    const enemies = await this.stateService.loadEnemies(sessionId);
    const players = await this.stateService.loadAllPlayers(sessionId);

    const worldContext = await this.worldService.getWorldContext(session.location || 'unknown');

    const result = await this.agentService.executeCommand(command, {
      session,
      player,
      enemies,
      players,
      worldContext,
    });

    // Update state after action
    if (result.success) {
      await this.stateService.savePlayer(player);
      await this.stateService.saveSession(session);
      await this.stateService.appendChatLog(sessionId, {
        from: playerId,
        type: 'command',
        command,
        timestamp: new Date().toISOString(),
      });
    }

    return result;
  }

  /** Get game state for a session */
  async getGameState(sessionId: string) {
    return this.stateService.loadSession(sessionId);
  }

  /** Update game state */
  async updateGameState(sessionId: string, updates: any) {
    const session = await this.stateService.loadSession(sessionId);
    Object.assign(session, updates);
    await this.stateService.saveSession(session);
    return session;
  }

  /** Get player by ID */
  async getPlayer(playerId: string) {
    return this.stateService.loadPlayer(playerId);
  }

  /** Update player */
  async updatePlayer(playerId: string, updates: any) {
    const player = await this.stateService.loadPlayer(playerId);
    Object.assign(player, updates);
    await this.stateService.savePlayer(player);
    return player;
  }

  /** Get enemy by ID */
  async getEnemy(enemyId: string) {
    return this.stateService.loadEnemy(enemyId);
  }

  /** Get all sessions */
  async listSessions() {
    return this.stateService.listSessions();
  }

  /** Create new session */
  async createSession(sessionData: any) {
    return this.stateService.createSession(sessionData);
  }
  // ── World Methods ──────────────────────────────────────────────────────

  /** Get world context for a location */
  async getWorldContext(locationId: string) {
    return this.worldService.getWorldContext(locationId);
  }

  /** Trigger a random world event */
  async triggerWorldEvent(sessionId: string) {
    const session = await this.stateService.loadSession(sessionId);
    const worldContext = await this.worldService.getWorldContext(session?.location || 'unknown');

    // Generate event via agent
    const { generateEvent } = require('../../../agent/chains/event.chain');
    const event = await generateEvent({
      location: session?.location || 'unknown',
      worldContext: JSON.stringify(worldContext).substring(0, 500),
      partyLevel: 3,
    });

    // Log event
    await this.stateService.appendEvent(sessionId, {
      title: event.title,
      narration: event.narration,
      timestamp: new Date().toISOString(),
    });

    return event;
  }

  /** Get world SVG */
  async getWorldSVG() {
    return this.worldService.serveWorldSVG();
  }

  /** Update world state */
  async updateWorldState(updates: any) {
    return this.worldService.updateWorldState(updates);
  }}
