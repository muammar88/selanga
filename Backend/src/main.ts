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

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  // ✅ WAJIB untuk class-validator DI
  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  // ✅ DEBUG: cek apakah request masuk ke NestJS
  app.use((req, res, next) => {
    console.log('MASUK:', req.method, req.url, req.headers.origin);
    next();
  });

  // RESPONSE FORMAT SUCCESS
  app.useGlobalInterceptors(new TransformInterceptor());

  // VALIDATION
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
    }),
  );

  // RESPONSE FORMAT ERROR
  app.useGlobalFilters(new HttpExceptionFilter());

  // SWAGGER
  setupSwagger(app);

  // ✅ CORS (mode debug - paling longgar)
  app.enableCors({
    origin: '*',
  });

  await app.listen(process.env.PORT ?? 3000);

  console.log(`🚀 Server running on port ${process.env.PORT ?? 3000}`);
}

bootstrap();
