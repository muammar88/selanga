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
import { PrismaService } from './prisma/prisma.service';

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

  // RESPONSE FORMAT ERROR
  app.useGlobalFilters(new HttpExceptionFilter());

  // SET UP SWAGGER
  setupSwagger(app);

  const prisma = app.get(PrismaService);

  app.enableCors({
    origin: async (origin, callback) => {
      try {
        if (!origin) return callback(null, true);

        console.log('[CORS] Checking origin:', origin);

        const site = await prisma.site.findFirst({
          where: {
            OR: [{ url: origin }, { ssl: origin }],
          },
        });

        if (site) {
          console.log('[CORS] ✓ Origin allowed:', origin);
          return callback(null, true);
        }

        console.log('[CORS] ✗ Origin NOT allowed:', origin);
        return callback(new Error('Not allowed by CORS'), false);
      } catch (err) {
        console.error('[CORS] Error:', err);
        return callback(new Error('CORS error'), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
