import { mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  if (process.env.DB_TYPE === 'sqlite' && process.env.DB_PATH) {
    const dir = dirname(process.env.DB_PATH);
    if (dir && !existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Sales Brain API')
    .setDescription('B2B SaaS — AI sales workflow orchestration')
    .setVersion('0.1')
    .addBearerAuth()
    .addApiKey({ name: 'X-API-Key', in: 'header', type: 'apiKey' }, 'api-key')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Sales Brain API listening on http://localhost:${port}`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
