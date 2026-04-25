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
    }),
  );

  // RESPONSE FORMAT ERROR
  app.useGlobalFilters(new HttpExceptionFilter());

  // SET UP SWAGGER
  setupSwagger(app);

  // const corsService = app.get(CorsService);

  // // 🔥 load awal (WAJIB)
  // await corsService.loadOrigins();

  // // 🔁 auto refresh tiap 30 detik
  // setInterval(() => {
  //   corsService.loadOrigins();
  // }, 30000);

  app.enableCors({
    origin: '*',
    // credentials: true,
  });
  // 🚀 CORS tanpa query DB
  // app.enableCors({
  //   // origin: (origin, callback) => {
  //   //   console.log('ORIGIN------111111111:', origin);
  //   //   try {
  //   //     console.log('ORIGIN------222222:', origin);
  //   //     if (corsService.isAllowed(origin)) {
  //   //       console.log('ORIGIN------3333:');
  //   //       return callback(null, true);
  //   //     }
  //   //     console.log('ORIGIN------4444:');
  //   //     return callback(new Error('Not allowed by CORS'), false);
  //   //   } catch {
  //   //     // 🔥 fallback biar tidak mati total
  //   //     return callback(null, true);
  //   //   }
  //   // },
  //   origin: (origin, callback) => {
  //     console.log('ORIGIN------111111111:', origin);
  //     try {
  //       console.log('ORIGIN------222222:', origin);
  //       if (!origin) return callback(null, true);

  //       const normalizedOrigin = origin.replace(/^https?:\/\//, '');

  //       if (corsService.isAllowed(normalizedOrigin)) {
  //         console.log('ORIGIN------3333:');
  //         return callback(null, true);
  //       }

  //       return callback(new Error('Not allowed by CORS'), false);
  //     } catch {
  //       return callback(null, true);
  //     }
  //   },
  //   credentials: true,
  // });

  // const prisma = app.get(PrismaService);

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
