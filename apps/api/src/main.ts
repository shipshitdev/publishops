import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, type Request, urlencoded } from 'express';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';

type RequestWithRawBody = Request & { rawBody?: Buffer };

function captureRawBody(request: RequestWithRawBody, _response: unknown, buffer: Buffer) {
  if (buffer.length > 0) request.rawBody = Buffer.from(buffer);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001').split(','),
    credentials: true,
  });

  const auth = app.get(AuthService);
  if (auth.isEnabled) {
    app.use('/api/auth', auth.nodeHandler);
  }
  app.use(json({ verify: captureRawBody }));
  app.use(urlencoded({ extended: true, verify: captureRawBody }));

  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  const port = Number(process.env.PORT ?? 3002);
  await app.listen(port);
}

bootstrap();
