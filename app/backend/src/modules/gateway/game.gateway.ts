import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from '../game/game.service';

interface ClientInfo {
  sessionId: string;
  playerId: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private clients = new Map<string, ClientInfo>();

  constructor(private readonly gameService: GameService) {}

  handleConnection(client: Socket) {
    console.log(`🔌 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const info = this.clients.get(client.id);
    if (info) {
      client.leave(info.sessionId);
      this.server.to(info.sessionId).emit('chat:message', {
        from: 'system',
        text: `Player ${info.playerId} disconnected`,
        type: 'system',
      });
    }
    this.clients.delete(client.id);
    console.log(`🔌 Client disconnected: ${client.id}`);
  }

  /** Join a session room */
  @SubscribeMessage('session:join')
  handleJoinSession(
    @MessageBody() data: { sessionId: string; playerId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(data.sessionId);
    this.clients.set(client.id, { sessionId: data.sessionId, playerId: data.playerId });

    this.server.to(data.sessionId).emit('chat:message', {
      from: 'system',
      text: `Player ${data.playerId} joined the session`,
      type: 'system',
    });

    return { success: true, sessionId: data.sessionId };
  }

  /** Handle game commands */
  @SubscribeMessage('game:command')
  async handleCommand(
    @MessageBody() data: { sessionId: string; playerId: string; command: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const result = await this.gameService.processCommand(data.sessionId, data.playerId, data.command);

      // If the result has narrative context, stream narration
      if (result.narrativeContext) {
        // For now, emit narration as a single chunk
        // In production: stream token-by-token via AgentService
        const narration = result.narration || JSON.stringify(result.narrativeContext);

        // Simulate streaming by splitting into tokens
        const tokens = narration.split(/(?<=\s)/);
        for (const token of tokens) {
          client.emit('game:narration_token', { token });
          // In production: real streaming via LangChain
        }
        client.emit('game:narration_end', { full: narration });
      }

      // Emit state update to all clients in the session
      if (result.success) {
        const gameState = await this.gameService.getGameState(data.sessionId);
        this.server.to(data.sessionId).emit('game:state_update', { state: gameState });
      }

      // Emit dice result if applicable
      if (result.diceResult) {
        this.server.to(data.sessionId).emit('game:dice_result', {
          roller: data.playerId,
          ...result.diceResult,
        });
      }

      return { success: true, result };
    } catch (err) {
      client.emit('game:error', { message: err.message });
      return { success: false, error: err.message };
    }
  }

  /** Handle chat messages */
  @SubscribeMessage('chat:message')
  handleChat(
    @MessageBody() data: { sessionId: string; playerId: string; text: string },
    @ConnectedSocket() client: Socket,
  ) {
    const message = {
      from: data.playerId,
      text: data.text,
      type: 'chat',
      timestamp: new Date().toISOString(),
    };

    // Broadcast to all clients in the session EXCEPT sender
    client.to(data.sessionId).emit('chat:message', message);
    // Also send back to sender for confirmation
    client.emit('chat:message', { ...message, from: 'you' });

    return { success: true };
  }

  /** Handle manual dice rolls */
  @SubscribeMessage('game:roll')
  handleRoll(
    @MessageBody() data: { sessionId: string; playerId: string; dice: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { rollDice } = require('../../../engine/utils/dice');
    const result = rollDice(data.dice || 'd20');

    const diceResult = {
      roller: data.playerId,
      notation: result.notation,
      total: result.total,
      rolls: result.rolls,
    };

    // Emit to all clients
    this.server.to(data.sessionId).emit('game:dice_result', diceResult);

    return { success: true, result: diceResult };
  }

  /** Generate a random event (DM only) */
  @SubscribeMessage('game:event')
  async handleEvent(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      // Delegate to AgentService for event generation
      const { generateEvent } = require('../../../agent/chains/event.chain');
      const eventResult = await generateEvent(
        { location: 'the current location', worldContext: 'A world of adventure' },
        (token) => client.emit('game:narration_token', { token }),
      );

      this.server.to(data.sessionId).emit('game:event', eventResult);
      return { success: true, event: eventResult };
    } catch (err) {
      client.emit('game:error', { message: err.message });
      return { success: false, error: err.message };
    }
  }
}
