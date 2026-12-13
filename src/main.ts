import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { CustomOrigin } from '@nestjs/common/interfaces/external/cors-options.interface.js';
import { AppModule, ObserveInstrument } from './app.module.js';
import { HttpExceptionFormatter } from './http-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.setGlobalPrefix('api/v1');
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
  const corsOrigin: CustomOrigin = (origin, callback) => {
    if (!origin) return callback(null, true);

    // `*` is configured in some local .env files. Reflect the requesting origin
    // so it remains compatible with credentialed CORS requests.
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Next.js may use another port when its default port is already occupied.
    const isLocalDevOrigin = process.env.NODE_ENV !== 'production'
      && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
    return callback(null, isLocalDevOrigin);
  };
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new HttpExceptionFormatter());
  await app.listen(process.env.PORT ?? 8080);
}
await bootstrap();
