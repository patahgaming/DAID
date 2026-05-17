import { Controller, Get, Post, Patch, Param, Body, HttpException, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import { GameService } from './game.service';

@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  /** Execute a command */
  @Post('command')
  async command(@Body() body: { sessionId: string; playerId: string; command: string }) {
    try {
      return await this.gameService.processCommand(body.sessionId, body.playerId, body.command);
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.BAD_REQUEST);
    }
  }

  /** Get session state */
  @Get('state/:sessionId')
  async getState(@Param('sessionId') sessionId: string) {
    const state = await this.gameService.getGameState(sessionId);
    if (!state) throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
    return state;
  }

  /** Update session state */
  @Patch('state/:sessionId')
  async updateState(@Param('sessionId') sessionId: string, @Body() updates: any) {
    return this.gameService.updateGameState(sessionId, updates);
  }

  /** Get player */
  @Get('players/:id')
  async getPlayer(@Param('id') id: string) {
    const player = await this.gameService.getPlayer(id);
    if (!player) throw new HttpException('Player not found', HttpStatus.NOT_FOUND);
    return player;
  }

  /** Update player */
  @Patch('players/:id')
  async updatePlayer(@Param('id') id: string, @Body() updates: any) {
    return this.gameService.updatePlayer(id, updates);
  }

  /** Get enemy */
  @Get('enemies/:id')
  async getEnemy(@Param('id') id: string) {
    const enemy = await this.gameService.getEnemy(id);
    if (!enemy) throw new HttpException('Enemy not found', HttpStatus.NOT_FOUND);
    return enemy;
  }

  /** List all sessions */
  @Get('session')
  async listSessions() {
    return this.gameService.listSessions();
  }

  /** Create new session */
  @Post('session')
  async createSession(@Body() body: any) {
    return this.gameService.createSession(body);
  }

  // ── World Endpoints ─────────────────────────────────────────────────

  /** Get location (merged base + state) */
  @Get('world/location/:id')
  async getLocation(@Param('id') id: string) {
    return this.gameService.getWorldContext(id);
  }

  /** Trigger random event */
  @Post('world/event')
  async triggerWorldEvent(@Body() body: { sessionId: string }) {
    return this.gameService.triggerWorldEvent(body.sessionId);
  }

  /** Serve world SVG */
  @Get('world/svg')
  async getWorldSVG(@Res() res: Response) {
    const svg = await this.gameService.getWorldSVG();
    if (!svg) throw new HttpException('World SVG not found', HttpStatus.NOT_FOUND);
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svg);
  }

  /** Update world state */
  @Patch('world/state')
  async updateWorldState(@Body() updates: any) {
    return this.gameService.updateWorldState(updates);
  }
}
