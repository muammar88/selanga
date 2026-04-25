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

  const origins = [
    'http://selanga.local:5173',
    'https://selanga.local:5173',

    'http://selanga.local:3000',
    'https://selanga.local:3000',

    'http://selanga.com',
    'https://selanga.com',

    'http://api.selanga.com',
    'https://api.selanga.com',

    'http://demo.selanga.com',
    'https://demo.selanga.com',

    'http://sman9abdya.local:5173',
    'https://sman9abdya.local:5173',

    'http://sman2bandaaceh.local:5173',
    'https://sman2bandaaceh.local:5173',

    'http://sman3bandaaceh.local:5173',
    'https://sman3bandaaceh.local:5173',

    'http://smalabschoolunsyiah.local:5173',
    'https://smalabschoolunsyiah.local:5173',

    'http://sma10fajarharapan.local',
    'https://sma10fajarharapan.local',
  ];

  app.enableCors({
    origin: origins,
    credentials: true,
  });
  // app.enableCors({
  //   origin: (origin, callback) => {
  //     console.log('ORIGIN------111111111:', origin);
  //     void (async () => {
  //       console.log('ORIGIN------:', origin);
  //       try {
  //         if (!origin) return callback(null, true);

  //         console.log('CORS check origin:', origin);
  //         console.log('CORS check origin:', origin);
  //         console.log('CORS check origin:', origin);

  //         const site = await prisma.site.findFirst({
  //           where: {
  //             OR: [
  //               {
  //                 url: origin,
  //               },
  //               {
  //                 ssl: origin,
  //               },
  //             ],
  //           },
  //         });
  //         console.log('1');
  //         console.log(site);
  //         console.log('1');
  //         if (site) {
  //           return callback(null, true);
  //         }

  //         return callback(new Error('Not allowed by CORS'), false);
  //       } catch (err) {
  //         console.log('2');
  //         console.log(err);
  //         console.log('2');
  //         return callback(new Error('CORS error'), false);
  //       }
  //     })();
  //   },
  //   credentials: true,
  // });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
