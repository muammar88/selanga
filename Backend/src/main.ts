import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { WinstonModule } from 'nest-winston';
import { AppModule } from './app.module';
import { setupSwagger } from './common/config/swagger.config';
import { winstonConfig } from './common/config/winston.config';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { useContainer } from 'class-validator';
import { CorsService } from './common/service/cors.service';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  app.use(cookieParser());

  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) {
    app.set(
      'trust proxy',
      /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === 'true',
    );
  }


  // ✅ TAMBAH INI (WAJIB)
  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  // RESPONSE FORMAT SUCCESS
  app.useGlobalInterceptors(new TransformInterceptor());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Tambah sebelum app.enableCors(...)
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Private-Network', 'true');
    next();
  });

  // RESPONSE FORMAT ERROR
  app.useGlobalFilters(new HttpExceptionFilter());

  // SET UP SWAGGER
  setupSwagger(app);

  const corsService = app.get(CorsService);

  // 🔥 load awal (WAJIB)
  await corsService.loadOrigins();

  // 🔁 auto refresh tiap 5 menit
  setInterval(() => {
    corsService.loadOrigins();
  }, 5 * 60 * 1000);

  // 🚀 CORS tanpa query DB
  app.enableCors({
    origin: (origin, callback) => {
      try {
        if (!origin) return callback(null, true);
        const normalizedOrigin = origin.replace(/^https?:\/\//, '');
        if (corsService.isAllowed(normalizedOrigin)) {
          return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'), false);
      } catch (err) {
        console.error('[CORS] Error saat pengecekan origin, request ditolak:', err);
        return callback(new Error('CORS validation failed'), false);
      }
    },
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Access-Control-Allow-Private-Network'
    ],
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
