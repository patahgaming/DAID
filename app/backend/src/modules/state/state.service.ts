import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../../../../data');
const STATE_DIR = process.env.STATE_DIR || path.resolve(__dirname, '../../../../app/state/session');

@Injectable()
export class StateService {
  /** Load a session by ID */
  async loadSession(sessionId: string): Promise<any> {
    const filePath = path.join(STATE_DIR, sessionId, 'game.state.json');
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Save a session */
  async saveSession(session: any): Promise<void> {
    const dir = path.join(STATE_DIR, session.sessionId);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'game.state.json'),
      JSON.stringify(session, null, 2),
    );
  }

  /** Create a new session */
  async createSession(sessionData: any): Promise<any> {
    const sessionId = sessionData.sessionId || uuidv4();
    const session = {
      sessionId,
      mode: sessionData.mode || 'dm',
      phase: 'exploration',
      round: 0,
      turn: 0,
      initiativeOrder: [],
      currentActor: null,
      location: sessionData.location || 'unknown',
      createdAt: new Date().toISOString(),
      ...sessionData,
    };

    await this.saveSession(session);

    // Create empty encounter file
    const dir = path.join(STATE_DIR, sessionId);
    fs.writeFileSync(
      path.join(dir, 'encounter.json'),
      JSON.stringify({ enemies: [], active: false }, null, 2),
    );

    // Create empty chat log
    fs.writeFileSync(
      path.join(dir, 'chat_log.json'),
      JSON.stringify([], null, 2),
    );

    // Create empty events log
    fs.writeFileSync(
      path.join(dir, 'events.json'),
      JSON.stringify([], null, 2),
    );

    return session;
  }

  /** List all session folders */
  async listSessions(): Promise<string[]> {
    try {
      const entries = fs.readdirSync(STATE_DIR, { withFileTypes: true });
      return entries.filter(e => e.isDirectory()).map(e => e.name);
    } catch {
      return [];
    }
  }

  /** Load a player by ID */
  async loadPlayer(playerId: string): Promise<any> {
    const filePath = path.join(DATA_DIR, 'players', `${playerId}.json`);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Save a player */
  async savePlayer(player: any): Promise<void> {
    const filePath = path.join(DATA_DIR, 'players', `${player.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(player, null, 2));
  }

  /** Load all players for a session */
  async loadAllPlayers(sessionId: string): Promise<Record<string, any>> {
    const players: Record<string, any> = {};
    const playersDir = path.join(DATA_DIR, 'players');
    try {
      const files = fs.readdirSync(playersDir).filter(f => f.endsWith('.json'));
      for (const file of files) {
        const raw = fs.readFileSync(path.join(playersDir, file), 'utf-8');
        const player = JSON.parse(raw);
        players[player.id] = player;
      }
    } catch { /* no players yet */ }
    return players;
  }

  /** Load an enemy by ID */
  async loadEnemy(enemyId: string): Promise<any> {
    const filePath = path.join(DATA_DIR, 'enemies', `${enemyId}.json`);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Load enemies for a session from encounter file */
  async loadEnemies(sessionId: string): Promise<Record<string, any>> {
    const filePath = path.join(STATE_DIR, sessionId, 'encounter.json');
    const enemies: Record<string, any> = {};
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const encounter = JSON.parse(raw);
      for (const enemyRef of encounter.enemies || []) {
        const enemy = await this.loadEnemy(enemyRef.id);
        if (enemy) {
          // Apply encounter-specific overrides
          enemies[enemyRef.id] = { ...enemy, ...enemyRef.overrides };
        }
      }
    } catch { /* no encounter */ }
    return enemies;
  }

  /** Append to chat log */
  async appendChatLog(sessionId: string, entry: any): Promise<void> {
    const dir = path.join(STATE_DIR, sessionId);
    const filePath = path.join(dir, 'chat_log.json');
    fs.mkdirSync(dir, { recursive: true });

    let log: any[] = [];
    try {
      log = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch { /* file doesn't exist yet */ }

    log.push(entry);
    fs.writeFileSync(filePath, JSON.stringify(log, null, 2));
  }

  /** Append to events log */
  async appendEvent(sessionId: string, event: any): Promise<void> {
    const dir = path.join(STATE_DIR, sessionId);
    const filePath = path.join(dir, 'events.json');
    fs.mkdirSync(dir, { recursive: true });

    let events: any[] = [];
    try {
      events = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch { /* file doesn't exist yet */ }

    events.push(event);
    fs.writeFileSync(filePath, JSON.stringify(events, null, 2));
  }

  /** Roll initiative for all combatants */
  async rollInitiative(sessionId: string, combatants: Array<{ id: string; dexMod: number }>): Promise<string[]> {
    const { rollD20 } = require('../../../engine/utils/dice');
    const results = combatants.map(c => ({
      id: c.id,
      initiative: rollD20(c.dexMod).total,
    }));

    // Sort descending
    results.sort((a, b) => b.initiative - a.initiative);

    const order = results.map(r => r.id);

    // Update session
    const session = await this.loadSession(sessionId);
    if (session) {
      session.initiativeOrder = order;
      session.currentActor = order[0];
      session.round = 1;
      session.turn = 1;
      session.phase = 'combat';
      await this.saveSession(session);
    }

    return order;
  }

  /** Advance to next turn in initiative */
  async nextTurn(sessionId: string): Promise<string | null> {
    const session = await this.loadSession(sessionId);
    if (!session || session.phase !== 'combat') return null;

    const order = session.initiativeOrder || [];
    if (order.length === 0) return null;

    const currentIndex = order.indexOf(session.currentActor);
    const nextIndex = (currentIndex + 1) % order.length;

    if (nextIndex === 0) {
      session.round += 1;
    }
    session.turn += 1;
    session.currentActor = order[nextIndex];
    await this.saveSession(session);

    return order[nextIndex];
  }
}
