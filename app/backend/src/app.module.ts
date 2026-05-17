import { Module } from '@nestjs/common';
import { GameController } from './modules/game/game.controller';
import { GameService } from './modules/game/game.service';
import { GameGateway } from './modules/gateway/game.gateway';
import { AgentService } from './modules/agent/agent.service';
import { StateService } from './modules/state/state.service';
import { WorldService } from './modules/world/world.service';

@Module({
  imports: [],
  controllers: [GameController],
  providers: [
    GameService,
    GameGateway,
    AgentService,
    StateService,
    WorldService,
  ],
})
export class AppModule {}
