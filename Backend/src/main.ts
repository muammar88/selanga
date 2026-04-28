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
// import { PrismaService } from './prisma/prisma.service';
import { CorsService } from './common/service/cors.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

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

  // const prisma = app.get(PrismaService);

  const corsService = app.get(CorsService);

  // 🔥 load awal (WAJIB)
  await corsService.loadOrigins();

  // 🔁 auto refresh tiap 30 detik
  setInterval(() => {
    corsService.loadOrigins();
  }, 30000);

  // 🚀 CORS tanpa query DB
  app.enableCors({
    origin: (origin, callback) => {
      console.log('ORIGIN------111111111:', origin);
      try {
        console.log('ORIGIN------222222:', origin);
        if (!origin) return callback(null, true);

        const normalizedOrigin = origin.replace(/^https?:\/\//, '');

        if (corsService.isAllowed(normalizedOrigin)) {
          console.log('ORIGIN------3333:');
          return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'), false);
      } catch {
        return callback(null, true);
      }
    },
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Access-Control-Allow-Private-Network', // ← TAMBAH INI
    ],
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
