import 'dotenv/config'; // Load .env before anything else
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Serve frontend static files
  app.useStaticAssets(join(__dirname, '../../frontend'), { prefix: '/' });

  // CORS for frontend
  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`⚔️  DnD AI Frontend → http://localhost:${port}`);
  console.log(`🔌 WebSocket ready on ws://localhost:${port}`);
}

bootstrap();
